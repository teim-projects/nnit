from rest_framework import serializers
from django.db import transaction
import random
from datetime import datetime

from .models import (
    Quotation,
    QuotationVersion,
    QuotationHighSideItem,
    QuotationLowSideItem,
)
from .models import ServiceMaster, QuotationServiceItem
from .terms_models import TermsMaster, QuotationTerms

# =====================================================
# HIGH SIDE SERIALIZER - Decoupled
# =====================================================
class QuotationHighSideItemSerializer(serializers.ModelSerializer):
    # Read from product_data JSON
    product_id = serializers.IntegerField(source="product_data.id", read_only=True)
    product_name = serializers.CharField(source="product_data.name", read_only=True)
    product_sku = serializers.CharField(source="product_data.sku", read_only=True)
    product_category = serializers.CharField(source="product_data.category", read_only=True)

    class Meta:
        model = QuotationHighSideItem
        fields = "__all__"
        read_only_fields = ("quotation_version", "base_amount", "gst_amount", "total_with_gst")


# =====================================================
# LOW SIDE SERIALIZER - Decoupled
# =====================================================
class QuotationLowSideItemSerializer(serializers.ModelSerializer):
    # Read from item_data JSON
    item_code = serializers.CharField(source="item_data.item_code", read_only=True)
    item_name = serializers.CharField(source="item_data.name", read_only=True)

    class Meta:
        model = QuotationLowSideItem
        fields = "__all__"
        read_only_fields = ("quotation_version", "base_amount", "gst_amount", "total_with_gst")


# =====================================================
# VERSION SERIALIZER
# =====================================================
class QuotationVersionSerializer(serializers.ModelSerializer):
    high_side_items = QuotationHighSideItemSerializer(many=True)
    low_side_items = QuotationLowSideItemSerializer(many=True)
    version_label = serializers.SerializerMethodField()
    version_number = serializers.SerializerMethodField()

    class Meta:
        model = QuotationVersion
        fields = "__all__"
        read_only_fields = (
            "quotation",
            "version_no",
            "is_active",
            "created_by",
            "subtotal",
            "cgst_amount",
            "sgst_amount",
            "igst_amount",
            "gst_amount",
            "total_amount",
            "grand_total",
        )

    def get_version_label(self, obj):
        return f"{obj.quotation.quotation_no}-R{obj.version_no}"

    def get_version_number(self, obj):
        """Return the integer version number for easy frontend display"""
        try:
            return int(obj.version_no.split("-R")[-1])
        except (ValueError, AttributeError):
            return 1


# =====================================================
# MAIN QUOTATION SERIALIZER
# =====================================================
class QuotationSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(
        source="customer.name", read_only=True
    )
    customer_contact = serializers.CharField(
        source="customer.contact_number", read_only=True
    )
    customer_email = serializers.CharField(
        source="customer.email", read_only=True, default=""
    )
    
    branch_name = serializers.CharField(
        source="branch.name", read_only=True
    )
    branch_address = serializers.CharField(
        source="branch.address", read_only=True
    )
    branch_email = serializers.CharField(
        source="branch.email", read_only=True
    )
    
    site_name_detail = serializers.SerializerMethodField()
    site_address = serializers.SerializerMethodField()
    site_city = serializers.CharField(
        source="site.city", read_only=True
    )

    def get_site_name_detail(self, obj):
        return obj.site_name or (obj.site.name if obj.site else "")

    def get_site_address(self, obj):
        return obj.site_address or (obj.site.address if obj.site else "")

    versions = QuotationVersionSerializer(many=True)
    terms = serializers.SerializerMethodField()

    class Meta:
        model = Quotation
        fields = "__all__"
        read_only_fields = ("quotation_no",)

    def get_terms(self, obj):
        """Return terms for this quotation without N+1 queries when prefetched."""
        cache = getattr(obj, '_prefetched_objects_cache', None)
        if cache and 'terms' in cache:
            terms = sorted(cache['terms'], key=lambda t: t.sequence)
        else:
            terms = QuotationTerms.objects.filter(quotation=obj).order_by('sequence')
        return QuotationTermsSerializer(terms, many=True).data

    # =====================================================
    # 🔥 CORE CALCULATION ENGINE
    # =====================================================
    def calculate_totals(self, version, high_items, low_items):
        version_subtotal = 0
        version_gst_total = 0
    
        # =============================
        # HIGH SIDE
        # =============================
        for item in high_items:
            qty = item["quantity"]
            price = item["unit_price"]
            gst_percent = item.get("gst_percent", 0)
            mathadi = item.get("mathadi_charges", 0)
            transport = item.get("transportation_charges", 0)
    
            base_amount = qty * price
            gst_value = (base_amount * gst_percent) / 100
            total_with_gst = base_amount + gst_value + mathadi + transport
    
            version_subtotal += base_amount + mathadi + transport
            version_gst_total += gst_value
    
            QuotationHighSideItem.objects.create(
                quotation_version=version,
                base_amount=base_amount,
                gst_amount=gst_value,
                total_with_gst=total_with_gst,
                **item
            )
    
        # =============================
        # LOW SIDE
        # =============================
        for item in low_items:
            qty = item["quantity"]
            price = item["unit_price"]
            gst_percent = item.get("gst_percent", 0)
            mathadi = item.get("mathadi_charges", 0)
    
            base_amount = qty * price
            gst_value = (base_amount * gst_percent) / 100
            total_with_gst = base_amount + gst_value + mathadi
    
            version_subtotal += base_amount + mathadi
            version_gst_total += gst_value
    
            QuotationLowSideItem.objects.create(
                quotation_version=version,
                base_amount=base_amount,
                gst_amount=gst_value,
                total_with_gst=total_with_gst,
                **item
            )
    
        # =============================
        # GST SPLIT
        # =============================
        if version.gst_type == "CGST_SGST":
            version.cgst_amount = version_gst_total / 2
            version.sgst_amount = version_gst_total / 2
            version.igst_amount = 0
        else:
            version.igst_amount = version_gst_total
            version.cgst_amount = 0
            version.sgst_amount = 0
    
        version.subtotal = version_subtotal
        version.gst_amount = version_gst_total
        version.total_amount = version_subtotal + version_gst_total
        add_charges = (
            float(version.transportation_charges or 0) +
            float(version.packing_forwarding_charges or 0) +
            float(version.loading_unloading_charges or 0) +
            float(version.insurance_charges or 0) +
            float(version.miscellaneous_charges or 0)
        )
        version.grand_total = version.total_amount + add_charges
    
        version.save()

    # =====================================================
    # CREATE
    # =====================================================
    @transaction.atomic
    def create(self, validated_data):
        request = self.context.get("request")
        versions_data = validated_data.pop("versions")
    
        version_data = versions_data[0]
        high_items = version_data.pop("high_side_items")
        low_items = version_data.pop("low_side_items")
        
        # Validate that we have at least one item
        if not high_items and not low_items:
            raise serializers.ValidationError("At least one item is required")
    
        # ======================================
        # STEP 1️⃣ CREATE QUOTATION FIRST
        # ======================================
        quotation = Quotation.objects.create(
            quotation_no="TEMP",
            **validated_data
        )
    
        # ======================================
        # STEP 2️⃣ BUILD NUMBER USING DB ID
        # ======================================
        now = datetime.now()
        year = now.strftime("%Y")
        month = now.strftime("%m")
        seq = f"{quotation.id:03d}"
        
        quotation_no = f"NNIT/{month}-{year}/{seq}"
        quotation.quotation_no = quotation_no
        quotation.save(update_fields=["quotation_no"])
    
        # ======================================
        # CREATE VERSION
        # ======================================
        version_no = f"{quotation.quotation_no}-RV1"
        
        version = QuotationVersion.objects.create(
            quotation=quotation,
            version_no=version_no,
            is_active=True,
            created_by=request.user if request else None,
            **version_data
        )        
        
        self.calculate_totals(version, high_items, low_items)
    
        return quotation
    
    # =====================================================
    # UPDATE (CREATE NEW VERSION)
    # =====================================================
    @transaction.atomic
    def update(self, instance, validated_data):
        request = self.context.get("request")
        versions_data = validated_data.pop("versions")
        
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        old_version = instance.versions.filter(is_active=True).first()
        
        if old_version:
            old_version.is_active = False
            old_version.save()
            
            current_r = int(old_version.version_no.split("-R")[-1])
            next_r = current_r + 1
        else:
            next_r = 1
        
        new_version_no = f"{instance.quotation_no}-R{next_r}"

        version_data = versions_data[0]
        high_items = version_data.pop("high_side_items")
        low_items = version_data.pop("low_side_items")

        new_version = QuotationVersion.objects.create(
            quotation=instance,
            version_no=new_version_no,
            is_active=True,
            created_by=request.user if request else None,
            **version_data
        )

        self.calculate_totals(new_version, high_items, low_items)

        return instance


class ServiceMasterSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceMaster
        fields = '__all__'


class QuotationServiceItemSerializer(serializers.ModelSerializer):
    service_name = serializers.CharField(source='service.name', read_only=True)
    service_type = serializers.CharField(source='service.service_type', read_only=True)
    category_name = serializers.CharField(source='service.category', read_only=True)
    subcategory_name = serializers.CharField(source='service.subcategory', read_only=True)
    
    class Meta:
        model = QuotationServiceItem
        fields = '__all__'
        read_only_fields = ['base_amount', 'gst_amount', 'total_with_gst']


class QuotationServiceItemCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuotationServiceItem
        fields = ['quotation_version', 'service', 'quantity', 'unit_price', 'description', 'gst_percentage', 'mathadi_charges', 'transportation_charges']
    
    def create(self, validated_data):
        service = validated_data['service']
        validated_data['unit'] = service.unit
        return super().create(validated_data)


# =====================================================
# SIMPLE QUOTATION SERIALIZER
# For the simple form: customer + parking product + qty + unit_price
# =====================================================
class SimpleQuotationItemSerializer(serializers.Serializer):
    parking_product_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1, default=1)
    unit_price = serializers.DecimalField(max_digits=12, decimal_places=2)
    description = serializers.CharField(required=False, allow_blank=True, default="")
    installation_charges = serializers.DecimalField(max_digits=12, decimal_places=2, required=False, default=0, allow_null=True)
    cars = serializers.IntegerField(required=False, allow_null=True)
    car_capacity = serializers.IntegerField(required=False, allow_null=True)
    calc_basis = serializers.ChoiceField(choices=["unit", "car"], required=False, default="unit")


class SimpleQuotationSerializer(serializers.Serializer):
    customer = serializers.IntegerField(required=False, allow_null=True)
    contact_number = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    company_name = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    email = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    site_name = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    project_name = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    site_address = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    project_address = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    items = SimpleQuotationItemSerializer(many=True, required=False)

    sales_person = serializers.IntegerField(required=False, allow_null=True)
    sales_person_name = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    sales_person_phone = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    transportation_charges = serializers.DecimalField(max_digits=12, decimal_places=2, required=False, default=0, allow_null=True)
    packing_forwarding_charges = serializers.DecimalField(max_digits=12, decimal_places=2, required=False, default=0, allow_null=True)
    loading_unloading_charges = serializers.DecimalField(max_digits=12, decimal_places=2, required=False, default=0, allow_null=True)
    insurance_charges = serializers.DecimalField(max_digits=12, decimal_places=2, required=False, default=0, allow_null=True)
    miscellaneous_charges = serializers.DecimalField(max_digits=12, decimal_places=2, required=False, default=0, allow_null=True)

    transportation_charges_type = serializers.CharField(required=False, default="custom", allow_blank=True, allow_null=True)
    packing_forwarding_charges_type = serializers.CharField(required=False, default="custom", allow_blank=True, allow_null=True)
    loading_unloading_charges_type = serializers.CharField(required=False, default="custom", allow_blank=True, allow_null=True)
    insurance_charges_type = serializers.CharField(required=False, default="custom", allow_blank=True, allow_null=True)
    miscellaneous_charges_type = serializers.CharField(required=False, default="custom", allow_blank=True, allow_null=True)

    # Legacy fields for backward compatibility
    parking_product_id = serializers.IntegerField(required=False)
    quantity = serializers.IntegerField(min_value=1, required=False, default=1)
    unit_price = serializers.DecimalField(max_digits=12, decimal_places=2, required=False)
    gst_percent = serializers.DecimalField(max_digits=5, decimal_places=2, default=18)
    terms_ids = serializers.ListField(
        child=serializers.IntegerField(),
        required=False,
        allow_empty=True,
        help_text="List of term IDs to attach to quotation"
    )

    @transaction.atomic
    def create(self, validated_data):
        from parking_products.models import ParkingProduct
        from lead_management.models import Customer
        from django.contrib.auth import get_user_model
        from django.db import models
        User = get_user_model()

        request = self.context.get("request")

        cust_id = validated_data.get("customer")
        customer = None
        if cust_id:
            customer = Customer.objects.filter(pk=cust_id).first()

        if not customer:
            mob = (validated_data.get("contact_number") or "").strip()
            if mob:
                customer = Customer.objects.filter(
                    models.Q(contact_number__icontains=mob) |
                    models.Q(secondary_contact_number__icontains=mob)
                ).first()

        if not customer:
            cust_name = validated_data.get("company_name") or "New Customer"
            customer = Customer.objects.create(
                name=cust_name,
                contact_number=validated_data.get("contact_number") or None,
                email=validated_data.get("email") or None,
                is_lead_only=False
            )
        items_input = validated_data.get("items")
        gst_percent = float(validated_data.get("gst_percent", 18))

        # Build items array from either multi-item array or legacy single fields
        raw_items = []
        if items_input and len(items_input) > 0:
            raw_items = items_input
        elif validated_data.get("parking_product_id"):
            raw_items = [{
                "parking_product_id": validated_data["parking_product_id"],
                "quantity": validated_data.get("quantity", 1),
                "unit_price": validated_data.get("unit_price", 0),
                "description": "",
                "installation_charges": 0
            }]
        else:
            raise serializers.ValidationError("At least one product item is required")

        # Fetch first product to build subject & quotation code
        first_product_id = raw_items[0]["parking_product_id"]
        first_product = ParkingProduct.objects.get(pk=first_product_id)
        subject = f"{first_product.product_name} - {first_product.category.display_name}"

        # Resolve sales person
        sp_id = validated_data.get("sales_person")
        sp_obj = User.objects.filter(pk=sp_id).first() if sp_id else None
        sp_name = validated_data.get("sales_person_name")
        if not sp_name and sp_obj:
            sp_name = f"{sp_obj.first_name or ''} {sp_obj.last_name or ''}".strip() or sp_obj.username
        sp_phone = validated_data.get("sales_person_phone")
        if not sp_phone and sp_obj:
            sp_phone = getattr(sp_obj, 'mobile_no', '') or getattr(sp_obj, 'phone', '')

        # Resolve site / project name and address
        resolved_site_name = (validated_data.get("site_name") or validated_data.get("project_name") or "").strip()
        resolved_site_address = (validated_data.get("site_address") or validated_data.get("project_address") or "").strip()
        if not resolved_site_address and customer:
            resolved_site_address = (getattr(customer, 'site_address', None) or getattr(customer, 'address', '') or '').strip()

        # Create quotation
        quotation = Quotation.objects.create(
            quotation_no="TEMP",
            customer=customer,
            subject=subject,
            site_name=resolved_site_name,
            site_address=resolved_site_address,
            thank_you_note="Thank you for choosing us. We look forward to serving you.",
            sales_person=sp_obj,
            sales_person_name=sp_name,
            sales_person_phone=sp_phone,
        )

        from datetime import datetime as dt
        now = dt.now()
        year = now.strftime("%Y")
        month = now.strftime("%m")
        seq = f"{quotation.id:03d}"
        quotation.quotation_no = f"NNIT/{month}-{year}/{seq}"
        quotation.save(update_fields=["quotation_no"])

        # Extract 5 additional charges & types
        trans_chg = float(validated_data.get("transportation_charges") or validated_data.get("transport_charges") or 0)
        pack_chg = float(validated_data.get("packing_forwarding_charges") or validated_data.get("packing_charges") or 0)
        load_chg = float(validated_data.get("loading_unloading_charges") or validated_data.get("loading_charges") or 0)
        ins_chg = float(validated_data.get("insurance_charges") or validated_data.get("insurance") or 0)
        misc_chg = float(validated_data.get("miscellaneous_charges") or validated_data.get("miscellaneous") or 0)

        trans_type = validated_data.get("transportation_charges_type") or "custom"
        pack_type = validated_data.get("packing_forwarding_charges_type") or "custom"
        load_type = validated_data.get("loading_unloading_charges_type") or "custom"
        ins_type = validated_data.get("insurance_charges_type") or "custom"
        misc_type = validated_data.get("miscellaneous_charges_type") or "custom"

        # Create version
        version = QuotationVersion.objects.create(
            quotation=quotation,
            version_no=f"{quotation.quotation_no}-RV1",
            is_active=True,
            gst_type="CGST_SGST",
            created_by=request.user if request else None,
            transportation_charges=trans_chg,
            packing_forwarding_charges=pack_chg,
            loading_unloading_charges=load_chg,
            insurance_charges=ins_chg,
            miscellaneous_charges=misc_chg,
            transportation_charges_type=trans_type,
            packing_forwarding_charges_type=pack_type,
            loading_unloading_charges_type=load_type,
            insurance_charges_type=ins_type,
            miscellaneous_charges_type=misc_type,
        )

        total_subtotal = 0.0
        total_gst_amount = 0.0

        for item_data in raw_items:
            product = ParkingProduct.objects.get(pk=item_data["parking_product_id"])
            qty = int(item_data.get("quantity") or 1)
            u_price = float(item_data.get("unit_price") or 0)
            inst_charges = float(item_data.get("installation_charges") or 0)
            desc = item_data.get("description") or f"{product.product_name} ({product.category.display_name})"

            custom_cars = item_data.get("cars") if item_data.get("cars") is not None else item_data.get("car_capacity")
            if custom_cars is not None and str(custom_cars).isdigit() and int(custom_cars) > 0:
                car_cap_val = int(custom_cars)
            else:
                car_cap_val = getattr(product, 'car_capacity', 2) or 2

            calc_basis = (item_data.get("calc_basis") or "unit").lower()
            if calc_basis not in ("unit", "car"):
                calc_basis = "unit"
            multiplier = car_cap_val if calc_basis == "car" else qty

            product_data_snapshot = {
                "id": product.id,
                "name": product.product_name,
                "sku": product.product_code or product.product_name,
                "category": product.category.display_name,
                "car_capacity": car_cap_val,
                "total_cars": car_cap_val,
                "calc_basis": calc_basis,
                "load_capacity": float(getattr(product, 'load_capacity', 0) or 0),
            }

            base_amount = multiplier * u_price
            inst_total = multiplier * inst_charges
            line_subtotal = base_amount + inst_total
            gst_value = (line_subtotal * gst_percent) / 100
            total_with_gst = line_subtotal + gst_value

            QuotationHighSideItem.objects.create(
                quotation_version=version,
                product_data=product_data_snapshot,
                quantity=qty,
                unit_price=u_price,
                unit="CARS" if calc_basis == "car" else "NOS",
                gst_percent=gst_percent,
                mathadi_charges=inst_total,
                transportation_charges=0,
                description=desc,
                hsn_sac="",
                base_amount=line_subtotal,
                gst_amount=gst_value,
                total_with_gst=total_with_gst,
            )

            total_subtotal += line_subtotal
            total_gst_amount += gst_value

        # Update version totals
        half_gst = total_gst_amount / 2.0
        version.subtotal = total_subtotal
        version.gst_amount = total_gst_amount
        version.cgst_amount = half_gst
        version.sgst_amount = half_gst
        version.igst_amount = 0
        version.total_amount = total_subtotal + total_gst_amount
        version.grand_total = total_subtotal + total_gst_amount + trans_chg + pack_chg + load_chg + ins_chg + misc_chg
        version.save()

        # Create Terms & Conditions for quotation
        terms_ids = validated_data.get('terms_ids', [])
        if terms_ids:
            for idx, term_id in enumerate(terms_ids, start=1):
                try:
                    master_term = TermsMaster.objects.get(pk=term_id, is_active=True)
                    QuotationTerms.objects.create(
                        quotation=quotation,
                        master_term=master_term,
                        title=master_term.title,
                        content=master_term.content,
                        sequence=idx,
                        is_customized=False
                    )
                except TermsMaster.DoesNotExist:
                    pass  # Skip invalid term IDs

        return quotation


# =====================================================
# TERMS & CONDITIONS SERIALIZERS
# =====================================================
class TermsMasterSerializer(serializers.ModelSerializer):
    class Meta:
        model = TermsMaster
        fields = '__all__'
        read_only_fields = ('created_by', 'created_at', 'updated_at')

    def create(self, validated_data):
        request = self.context.get('request')
        if request and request.user:
            validated_data['created_by'] = request.user
        return super().create(validated_data)


class QuotationTermsSerializer(serializers.ModelSerializer):
    master_term_title = serializers.CharField(source='master_term.title', read_only=True)
    
    class Meta:
        model = QuotationTerms
        fields = '__all__'
        read_only_fields = ('created_at', 'updated_at')


class QuotationTermsBulkCreateSerializer(serializers.Serializer):
    """
    Serializer for bulk-creating quotation terms
    """
    quotation = serializers.IntegerField()
    terms = serializers.ListField(
        child=serializers.DictField(),
        help_text="List of {master_term: id, sequence: int}"
    )

    def create(self, validated_data):
        quotation_id = validated_data['quotation']
        terms_data = validated_data['terms']
        
        # Delete existing terms for this quotation
        QuotationTerms.objects.filter(quotation_id=quotation_id).delete()
        
        # Created new terms
        created_terms = []
        for term_data in terms_data:
            master_term_id = term_data.get('master_term')
            sequence = term_data.get('sequence', 1)
            
            if master_term_id:
                master_term = TermsMaster.objects.get(pk=master_term_id)
                qt = QuotationTerms.objects.create(
                    quotation_id=quotation_id,
                    master_term=master_term,
                    title=master_term.title,
                    content=master_term.content,
                    sequence=sequence,
                    is_customized=False
                )
                created_terms.append(qt)
        
        return created_terms
