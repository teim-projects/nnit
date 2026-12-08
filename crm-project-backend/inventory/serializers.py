import random
from decimal import Decimal
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers
from .models import (
    Category, SubCategory, Brand, UnitOfMeasure, Warehouse,
    InventoryProduct, WarehouseStock, Vendor,
    PurchaseOrder, PurchaseOrderItem,
    GoodsReceiptNote, GoodsReceiptNoteItem,
    MaterialRequisition, MaterialRequisitionItem,
    MaterialTransferNote, MaterialTransferNoteItem,
    DeliveryChallan, DeliveryChallanItem,
    MaterialReturn, MaterialReturnItem,
    StockAdjustment, StockAdjustmentItem,
    BillOfMaterials, BOMComponent,
    PriceRevision,
)


def _gen_doc_number(prefix):
    year = timezone.now().year
    return f"{prefix}-{year}-{random.randint(1000, 9999)}"


def _resolve_product(item_data):
    product_id = item_data.get('product')
    if product_id:
        prod = InventoryProduct.objects.filter(pk=product_id).first()
        if prod:
            return prod
    sku = item_data.get('sku') or item_data.get('product_sku') or item_data.get('component_sku')
    if sku:
        return InventoryProduct.objects.filter(sku=sku).first()
    return None


def _resolve_warehouse(wh_id=None, wh_name=None):
    if wh_id:
        wh = Warehouse.objects.filter(pk=wh_id).first()
        if wh:
            return wh
    if wh_name:
        wh = Warehouse.objects.filter(name=wh_name).first()
        if wh:
            return wh
    return Warehouse.objects.filter(is_primary=True).first() or Warehouse.objects.first()


def _adjust_warehouse_stock(product, warehouse, *, on_hand_delta=0, set_on_hand=None,
                            receipt_delta=0, sent_delta=0, reserved_delta=0, set_opening=None):
    if not product or not warehouse:
        return None
    stock, _ = WarehouseStock.objects.get_or_create(product=product, warehouse=warehouse)
    if set_opening is not None:
        stock.opening_quantity = Decimal(str(set_opening))
    if receipt_delta:
        stock.receipt_quantity = Decimal(str(stock.receipt_quantity)) + Decimal(str(receipt_delta))
    if sent_delta:
        stock.sent_quantity = Decimal(str(stock.sent_quantity)) + Decimal(str(sent_delta))

    if set_on_hand is not None:
        stock.on_hand_quantity = max(Decimal('0.00'), Decimal(str(set_on_hand)))
    elif on_hand_delta:
        stock.on_hand_quantity = max(Decimal('0.00'), Decimal(str(stock.on_hand_quantity)) + Decimal(str(on_hand_delta)))
    elif set_opening is not None or receipt_delta or sent_delta:
        # Keep on_hand in sync as Opening + Receipt - Sent
        calc_closing = Decimal(str(stock.opening_quantity)) + Decimal(str(stock.receipt_quantity)) - Decimal(str(stock.sent_quantity))
        stock.on_hand_quantity = max(Decimal('0.00'), calc_closing)

    stock.allocated_quantity = Decimal('0.00')
    stock.approved_quantity = stock.on_hand_quantity
    stock.save()
    return stock


class CategorySerializer(serializers.ModelSerializer):
    subcategories_count = serializers.IntegerField(source='subcategories.count', read_only=True)
    code = serializers.CharField(max_length=50, required=False, allow_blank=True)

    class Meta:
        model = Category
        fields = '__all__'

    def validate(self, attrs):
        name = attrs.get('name')
        if name is not None:
            name = name.strip()
            if not name:
                raise serializers.ValidationError({'name': 'Category name cannot be blank.'})
            attrs['name'] = name

        code = attrs.get('code')
        if code is not None:
            code = code.strip().upper()
        if not code and not self.instance and name:
            import re
            code = re.sub(r'[^A-Z0-9]+', '_', name.upper()).strip('_')[:20] or 'CAT'
        if code is not None:
            if not code:
                raise serializers.ValidationError({'code': 'Category code cannot be blank.'})
            attrs['code'] = code

        # Clear duplicate validation messages
        if name:
            qs = Category.objects.filter(name__iexact=name)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError({'name': f'Category "{name}" already exists.'})
        if code:
            qs = Category.objects.filter(code__iexact=code)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError({'code': f'Category code "{code}" already exists.'})

        return attrs


class SubCategorySerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    code = serializers.CharField(max_length=50, required=False, allow_blank=True)

    class Meta:
        model = SubCategory
        fields = '__all__'

    def validate(self, attrs):
        name = attrs.get('name')
        if name is not None:
            name = name.strip()
            if not name:
                raise serializers.ValidationError({'name': 'Subcategory name cannot be blank.'})
            attrs['name'] = name
        code = attrs.get('code')
        if code is not None:
            code = code.strip().upper()
        if not code and not self.instance and name:
            import re
            code = re.sub(r'[^A-Z0-9]+', '_', name.upper()).strip('_')[:20] or 'SUB'
        if code is not None:
            attrs['code'] = code
        return attrs


class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = '__all__'

    def validate(self, attrs):
        name = attrs.get('name')
        if name is not None:
            name = name.strip()
            if not name:
                raise serializers.ValidationError({'name': 'Brand name cannot be blank.'})
            attrs['name'] = name
            qs = Brand.objects.filter(name__iexact=name)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError({'name': f'Brand "{name}" already exists.'})
        return attrs


class UnitOfMeasureSerializer(serializers.ModelSerializer):
    class Meta:
        model = UnitOfMeasure
        fields = '__all__'

    def validate(self, attrs):
        name = attrs.get('name')
        if name is not None:
            attrs['name'] = name.strip()
        code = attrs.get('code')
        if code is not None:
            attrs['code'] = code.strip().upper()
        return attrs


class WarehouseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Warehouse
        fields = '__all__'

    def validate(self, attrs):
        name = attrs.get('name')
        if name is not None:
            attrs['name'] = name.strip()
        code = attrs.get('code')
        if code is not None:
            attrs['code'] = code.strip().upper()
        return attrs


class WarehouseStockSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)
    category_name = serializers.CharField(source='product.category.name', read_only=True)
    min_stock_level = serializers.DecimalField(source='product.min_stock_level', max_digits=10, decimal_places=2, read_only=True)
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)
    closing_quantity = serializers.SerializerMethodField()

    class Meta:
        model = WarehouseStock
        fields = '__all__'

    def get_closing_quantity(self, obj):
        return float(obj.on_hand_quantity)


class PriceRevisionSerializer(serializers.ModelSerializer):
    product_sku = serializers.CharField(source='product.sku', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)

    class Meta:
        model = PriceRevision
        fields = '__all__'


class InventoryProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    sub_category_name = serializers.CharField(source='sub_category.name', read_only=True)
    brand_name = serializers.CharField(source='brand.name', read_only=True)
    uom_code = serializers.CharField(source='uom.code', read_only=True)
    warehouse_stocks = WarehouseStockSerializer(many=True, read_only=True)
    price_revisions = PriceRevisionSerializer(many=True, read_only=True)
    total_available_stock = serializers.SerializerMethodField()

    # Optional name-based lookup inputs for frontend convenience
    category_label = serializers.CharField(write_only=True, required=False, allow_blank=True)
    sub_category_label = serializers.CharField(write_only=True, required=False, allow_blank=True)
    brand_label = serializers.CharField(write_only=True, required=False, allow_blank=True)
    uom_label = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = InventoryProduct
        fields = '__all__'

    def get_total_available_stock(self, obj):
        return sum([float(s.available_quantity) for s in obj.warehouse_stocks.all()])

    def _resolve_relations(self, validated_data):
        cat_label = validated_data.pop('category_label', None)
        sub_label = validated_data.pop('sub_category_label', None)
        brand_label = validated_data.pop('brand_label', None)
        uom_label = validated_data.pop('uom_label', None)

        if cat_label and not validated_data.get('category'):
            validated_data['category'] = Category.objects.filter(name=cat_label).first()
        if sub_label and not validated_data.get('sub_category'):
            validated_data['sub_category'] = SubCategory.objects.filter(name=sub_label).first()
        if brand_label and not validated_data.get('brand'):
            validated_data['brand'] = Brand.objects.filter(name=brand_label).first()
        if uom_label and not validated_data.get('uom'):
            validated_data['uom'] = UnitOfMeasure.objects.filter(code=uom_label).first() or UnitOfMeasure.objects.filter(name=uom_label).first()
        return validated_data

    def validate(self, attrs):
        sku = attrs.get('sku')
        if sku is not None:
            sku = sku.strip().upper()
            if not sku:
                raise serializers.ValidationError({'sku': 'SKU / Item Code cannot be blank.'})
            attrs['sku'] = sku
            qs = InventoryProduct.objects.filter(sku__iexact=sku)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError({'sku': f'Product with SKU "{sku}" already exists.'})
        name = attrs.get('name')
        if name is not None:
            name = name.strip()
            if not name:
                raise serializers.ValidationError({'name': 'Product name cannot be blank.'})
            attrs['name'] = name
        return attrs

    def create(self, validated_data):
        validated_data = self._resolve_relations(validated_data)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        validated_data = self._resolve_relations(validated_data)
        return super().update(instance, validated_data)


class VendorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vendor
        fields = '__all__'


class PurchaseOrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)

    class Meta:
        model = PurchaseOrderItem
        fields = '__all__'
        read_only_fields = ('po',)


class PurchaseOrderSerializer(serializers.ModelSerializer):
    items = PurchaseOrderItemSerializer(many=True, read_only=True)
    items_payload = serializers.ListField(child=serializers.DictField(), write_only=True, required=False)
    vendor_name = serializers.CharField(source='vendor.name', read_only=True)
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)
    po_number = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = PurchaseOrder
        fields = '__all__'

    def _save_items(self, po, items_data):
        po.items.all().delete()
        for item in items_data:
            prod = _resolve_product(item)
            if not prod:
                continue
            PurchaseOrderItem.objects.create(
                po=po,
                product=prod,
                uom=item.get('uom') or (prod.uom.code if prod.uom else 'NOS'),
                ordered_quantity=Decimal(str(item.get('ordered_quantity') or item.get('orderedQty') or 1)),
                received_quantity=Decimal(str(item.get('received_quantity') or 0)),
                unit_price=Decimal(str(item.get('unit_price') or item.get('unitPrice') or 0)),
                discount_percent=Decimal(str(item.get('discount_percent') or item.get('discountPercent') or 0)),
                taxable_amount=Decimal(str(item.get('taxable_amount') or item.get('taxableAmount') or 0)),
                tax_rate=Decimal(str(item.get('tax_rate') if item.get('tax_rate') is not None else item.get('taxRate', 18))),
                gst_amount=Decimal(str(item.get('gst_amount') or item.get('gstAmount') or 0)),
                total_price=Decimal(str(item.get('total_price') or item.get('lineTotal') or 0)),
            )

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop('items_payload', [])
        if not validated_data.get('po_number'):
            validated_data['po_number'] = _gen_doc_number('PO')
        po = super().create(validated_data)
        if items_data:
            self._save_items(po, items_data)
        return po

    @transaction.atomic
    def update(self, instance, validated_data):
        items_data = validated_data.pop('items_payload', None)
        po = super().update(instance, validated_data)
        if items_data is not None:
            self._save_items(po, items_data)
        return po


class GoodsReceiptNoteItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)

    class Meta:
        model = GoodsReceiptNoteItem
        fields = '__all__'
        read_only_fields = ('grn',)


class GoodsReceiptNoteSerializer(serializers.ModelSerializer):
    items = GoodsReceiptNoteItemSerializer(many=True, read_only=True)
    items_payload = serializers.ListField(child=serializers.DictField(), write_only=True, required=False)
    vendor_name = serializers.CharField(source='vendor.name', read_only=True)
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)
    po_number = serializers.CharField(source='po.po_number', read_only=True)
    grn_number = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = GoodsReceiptNote
        fields = '__all__'

    def _save_items_and_maybe_post(self, grn, items_data):
        if items_data is not None:
            grn.items.all().delete()
            for item in items_data:
                prod = _resolve_product(item)
                if not prod:
                    continue
                rec = Decimal(str(item.get('received_quantity') or item.get('receivedQty') or 0))
                acc = Decimal(str(item.get('accepted_quantity') or item.get('acceptedQty') or 0))
                rej = Decimal(str(item.get('rejected_quantity') if item.get('rejected_quantity') is not None else item.get('rejectedQty', max(Decimal('0'), rec - acc))))
                rate = Decimal(str(item.get('rate') or 0))
                amt = Decimal(str(item.get('amount') if item.get('amount') is not None else (acc * rate)))
                GoodsReceiptNoteItem.objects.create(
                    grn=grn,
                    product=prod,
                    uom=item.get('uom') or (prod.uom.code if prod.uom else 'NOS'),
                    po_quantity=Decimal(str(item.get('po_quantity') or item.get('poQty') or rec)),
                    received_quantity=rec,
                    accepted_quantity=acc,
                    rejected_quantity=rej,
                    rate=rate,
                    amount=amt,
                    remarks=item.get('remarks') or '',
                )

        # Post stock IN only if not draft and not already posted
        if grn.status != 'draft' and not grn.stock_posted:
            wh = grn.warehouse or _resolve_warehouse()
            for line in grn.items.select_related('product').all():
                qty = line.accepted_quantity or line.received_quantity or Decimal('0')
                if qty > 0 and wh:
                    _adjust_warehouse_stock(line.product, wh, on_hand_delta=qty, receipt_delta=qty)
            grn.stock_posted = True
            grn.save(update_fields=['stock_posted'])
            if grn.po:
                grn.po.status = 'completed'
                grn.po.save(update_fields=['status'])

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop('items_payload', [])
        if not validated_data.get('grn_number'):
            validated_data['grn_number'] = _gen_doc_number('GRN')
        if not validated_data.get('vendor') and validated_data.get('po'):
            validated_data['vendor'] = validated_data['po'].vendor
        # Ensure stock_posted starts False until items are saved & posted
        validated_data['stock_posted'] = False
        grn = super().create(validated_data)
        self._save_items_and_maybe_post(grn, items_data)
        return grn

    @transaction.atomic
    def update(self, instance, validated_data):
        items_data = validated_data.pop('items_payload', None)
        # Preserve existing stock_posted flag so already-posted GRNs don't double-increment
        validated_data.pop('stock_posted', None)
        if not validated_data.get('vendor') and validated_data.get('po'):
            validated_data['vendor'] = validated_data['po'].vendor
        grn = super().update(instance, validated_data)
        self._save_items_and_maybe_post(grn, items_data)
        return grn


class MaterialRequisitionItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)

    class Meta:
        model = MaterialRequisitionItem
        fields = '__all__'
        read_only_fields = ('mr',)


class MaterialRequisitionSerializer(serializers.ModelSerializer):
    items = MaterialRequisitionItemSerializer(many=True, read_only=True)
    items_payload = serializers.ListField(child=serializers.DictField(), write_only=True, required=False)
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)
    mr_number = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = MaterialRequisition
        fields = '__all__'

    def _save_items(self, mr, items_data):
        mr.items.all().delete()
        total_val = Decimal('0.00')
        for item in items_data:
            prod = _resolve_product(item)
            if not prod:
                continue
            qty = Decimal(str(item.get('quantity') or item.get('qty') or 1))
            rate = Decimal(str(item.get('rate') if item.get('rate') is not None else (prod.cost_price or 0)))
            val = Decimal(str(item.get('value') if item.get('value') is not None else (qty * rate)))
            total_val += val
            MaterialRequisitionItem.objects.create(
                mr=mr,
                product=prod,
                uom=item.get('uom') or (prod.uom.code if prod.uom else 'NOS'),
                quantity=qty,
                rate=rate,
                value=val,
                notes=item.get('notes') or '',
            )
        if not mr.total_value and total_val:
            mr.total_value = total_val
            mr.save(update_fields=['total_value'])

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop('items_payload', [])
        if not validated_data.get('mr_number'):
            validated_data['mr_number'] = _gen_doc_number('MR')
        mr = super().create(validated_data)
        if items_data:
            self._save_items(mr, items_data)
        return mr

    @transaction.atomic
    def update(self, instance, validated_data):
        items_data = validated_data.pop('items_payload', None)
        mr = super().update(instance, validated_data)
        if items_data is not None:
            self._save_items(mr, items_data)
        return mr


class MaterialTransferNoteItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)

    class Meta:
        model = MaterialTransferNoteItem
        fields = '__all__'
        read_only_fields = ('mtn',)


class MaterialTransferNoteSerializer(serializers.ModelSerializer):
    items = MaterialTransferNoteItemSerializer(many=True, read_only=True)
    items_payload = serializers.ListField(child=serializers.DictField(), write_only=True, required=False)
    source_warehouse_name = serializers.CharField(source='source_warehouse.name', read_only=True)
    destination_warehouse_name = serializers.CharField(source='destination_warehouse.name', read_only=True)
    mtn_number = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = MaterialTransferNote
        fields = '__all__'

    def _save_items_and_maybe_post(self, mtn, items_data):
        if items_data is not None:
            mtn.items.all().delete()
            total_val = Decimal('0.00')
            for item in items_data:
                prod = _resolve_product(item)
                if not prod:
                    continue
                qty = Decimal(str(item.get('quantity') or item.get('qty') or 1))
                rate = Decimal(str(item.get('rate') if item.get('rate') is not None else (prod.cost_price or 0)))
                val = Decimal(str(item.get('value') if item.get('value') is not None else (qty * rate)))
                total_val += val
                MaterialTransferNoteItem.objects.create(
                    mtn=mtn,
                    product=prod,
                    uom=item.get('uom') or (prod.uom.code if prod.uom else 'NOS'),
                    quantity=qty,
                    rate=rate,
                    value=val,
                )
            if not mtn.total_value and total_val:
                mtn.total_value = total_val
                mtn.save(update_fields=['total_value'])

        is_draft = str(mtn.status or '').lower() == 'draft'
        if not is_draft and not mtn.stock_posted:
            src_wh = mtn.source_warehouse or _resolve_warehouse()
            dst_wh = mtn.destination_warehouse
            for line in mtn.items.select_related('product').all():
                qty = line.quantity or Decimal('0')
                if qty > 0 and src_wh:
                    _adjust_warehouse_stock(line.product, src_wh, on_hand_delta=-qty, sent_delta=qty)
                    if mtn.transfer_type == 'transfer' and dst_wh and dst_wh.id != src_wh.id:
                        _adjust_warehouse_stock(line.product, dst_wh, on_hand_delta=qty, receipt_delta=qty)
            mtn.stock_posted = True
            mtn.save(update_fields=['stock_posted'])

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop('items_payload', [])
        if not validated_data.get('mtn_number'):
            prefix = 'TRF' if validated_data.get('transfer_type') == 'transfer' else 'MTN'
            validated_data['mtn_number'] = _gen_doc_number(prefix)
        validated_data['stock_posted'] = False
        mtn = super().create(validated_data)
        self._save_items_and_maybe_post(mtn, items_data)
        return mtn

    @transaction.atomic
    def update(self, instance, validated_data):
        items_data = validated_data.pop('items_payload', None)
        validated_data.pop('stock_posted', None)
        mtn = super().update(instance, validated_data)
        self._save_items_and_maybe_post(mtn, items_data)
        return mtn


class DeliveryChallanItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)

    class Meta:
        model = DeliveryChallanItem
        fields = '__all__'
        read_only_fields = ('dc',)


class DeliveryChallanSerializer(serializers.ModelSerializer):
    items = DeliveryChallanItemSerializer(many=True, read_only=True)
    items_payload = serializers.ListField(child=serializers.DictField(), write_only=True, required=False)
    dispatch_warehouse_name = serializers.CharField(source='dispatch_warehouse.name', read_only=True)
    dc_number = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = DeliveryChallan
        fields = '__all__'

    def _save_items_and_post(self, dc, items_data):
        if items_data is not None:
            dc.items.all().delete()
            total_val = Decimal('0.00')
            for item in items_data:
                prod = _resolve_product(item)
                if not prod:
                    continue
                qty = Decimal(str(item.get('quantity') or item.get('qty') or 1))
                rate = Decimal(str(item.get('rate') if item.get('rate') is not None else (prod.cost_price or 0)))
                val = Decimal(str(item.get('value') if item.get('value') is not None else (qty * rate)))
                total_val += val
                DeliveryChallanItem.objects.create(
                    dc=dc,
                    product=prod,
                    uom=item.get('uom') or (prod.uom.code if prod.uom else 'NOS'),
                    quantity=qty,
                    rate=rate,
                    value=val,
                )
            if not dc.total_value and total_val:
                dc.total_value = total_val
                dc.save(update_fields=['total_value'])
        is_draft = str(dc.status or '').lower() == 'draft'
        if not is_draft and not dc.stock_posted:
            wh = dc.dispatch_warehouse or _resolve_warehouse()
            for line in dc.items.select_related('product').all():
                qty = line.quantity or Decimal('0')
                if qty > 0 and wh:
                    _adjust_warehouse_stock(line.product, wh, on_hand_delta=-qty, sent_delta=qty)
            dc.stock_posted = True
            dc.save(update_fields=['stock_posted'])

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop('items_payload', [])
        if not validated_data.get('dc_number'):
            validated_data['dc_number'] = _gen_doc_number('DC')
        validated_data['stock_posted'] = False
        dc = super().create(validated_data)
        self._save_items_and_post(dc, items_data)
        return dc

    @transaction.atomic
    def update(self, instance, validated_data):
        items_data = validated_data.pop('items_payload', None)
        validated_data.pop('stock_posted', None)
        dc = super().update(instance, validated_data)
        self._save_items_and_post(dc, items_data)
        return dc


class MaterialReturnItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)

    class Meta:
        model = MaterialReturnItem
        fields = '__all__'
        read_only_fields = ('material_return',)


class MaterialReturnSerializer(serializers.ModelSerializer):
    items = MaterialReturnItemSerializer(many=True, read_only=True)
    items_payload = serializers.ListField(child=serializers.DictField(), write_only=True, required=False)
    receiving_warehouse_name = serializers.CharField(source='receiving_warehouse.name', read_only=True)
    return_number = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = MaterialReturn
        fields = '__all__'

    def _save_items_and_post(self, ret, items_data):
        if items_data is not None:
            ret.items.all().delete()
            total_val = Decimal('0.00')
            for item in items_data:
                prod = _resolve_product(item)
                if not prod:
                    continue
                qty = Decimal(str(item.get('quantity') or item.get('qty') or 1))
                rate = Decimal(str(item.get('rate') if item.get('rate') is not None else (prod.cost_price or 0)))
                val = Decimal(str(item.get('value') if item.get('value') is not None else (qty * rate)))
                total_val += val
                MaterialReturnItem.objects.create(
                    material_return=ret,
                    product=prod,
                    uom=item.get('uom') or (prod.uom.code if prod.uom else 'NOS'),
                    quantity=qty,
                    rate=rate,
                    value=val,
                )
            if not ret.total_value and total_val:
                ret.total_value = total_val
                ret.save(update_fields=['total_value'])
        is_draft = str(ret.status or '').lower() == 'draft'
        if not is_draft and not ret.stock_posted:
            wh = ret.receiving_warehouse or _resolve_warehouse()
            for line in ret.items.select_related('product').all():
                qty = line.quantity or Decimal('0')
                if qty > 0 and wh:
                    _adjust_warehouse_stock(line.product, wh, on_hand_delta=qty, receipt_delta=qty)
            ret.stock_posted = True
            ret.save(update_fields=['stock_posted'])

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop('items_payload', [])
        if not validated_data.get('return_number'):
            validated_data['return_number'] = _gen_doc_number('MRN')
        validated_data['stock_posted'] = False
        ret = super().create(validated_data)
        self._save_items_and_post(ret, items_data)
        return ret

    @transaction.atomic
    def update(self, instance, validated_data):
        items_data = validated_data.pop('items_payload', None)
        validated_data.pop('stock_posted', None)
        ret = super().update(instance, validated_data)
        self._save_items_and_post(ret, items_data)
        return ret


class StockAdjustmentItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)

    class Meta:
        model = StockAdjustmentItem
        fields = '__all__'
        read_only_fields = ('adjustment',)


class StockAdjustmentSerializer(serializers.ModelSerializer):
    items = StockAdjustmentItemSerializer(many=True, read_only=True)
    items_payload = serializers.ListField(child=serializers.DictField(), write_only=True, required=False)
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)
    adjustment_number = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = StockAdjustment
        fields = '__all__'

    def _save_items_and_post(self, adj, items_data):
        if items_data is not None:
            adj.items.all().delete()
            total_val = Decimal('0.00')
            for item in items_data:
                prod = _resolve_product(item)
                if not prod:
                    continue
                sys_qty = Decimal(str(item.get('system_quantity') or item.get('systemQty') or 0))
                phys_qty = Decimal(str(item.get('physical_quantity') or item.get('physicalQty') or 0))
                diff = Decimal(str(item.get('difference_quantity') if item.get('difference_quantity') is not None else item.get('diff', phys_qty - sys_qty)))
                rate = Decimal(str(item.get('rate') if item.get('rate') is not None else (prod.cost_price or 0)))
                val = Decimal(str(item.get('value') if item.get('value') is not None else (diff * rate)))
                total_val += val
                StockAdjustmentItem.objects.create(
                    adjustment=adj,
                    product=prod,
                    uom=item.get('uom') or (prod.uom.code if prod.uom else 'NOS'),
                    system_quantity=sys_qty,
                    physical_quantity=phys_qty,
                    difference_quantity=diff,
                    rate=rate,
                    value=val,
                    reason=item.get('reason') or '',
                )
            if not adj.total_value and total_val:
                adj.total_value = total_val
                adj.save(update_fields=['total_value'])
        if not adj.stock_posted:
            wh = adj.warehouse or _resolve_warehouse()
            for line in adj.items.select_related('product').all():
                if wh:
                    _adjust_warehouse_stock(line.product, wh, set_on_hand=line.physical_quantity)
            adj.stock_posted = True
            adj.save(update_fields=['stock_posted'])

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop('items_payload', [])
        if not validated_data.get('adjustment_number'):
            validated_data['adjustment_number'] = _gen_doc_number('ADJ')
        validated_data['stock_posted'] = False
        adj = super().create(validated_data)
        self._save_items_and_post(adj, items_data)
        return adj

    @transaction.atomic
    def update(self, instance, validated_data):
        items_data = validated_data.pop('items_payload', None)
        validated_data.pop('stock_posted', None)
        adj = super().update(instance, validated_data)
        self._save_items_and_post(adj, items_data)
        return adj


class BOMComponentSerializer(serializers.ModelSerializer):
    component_name = serializers.SerializerMethodField()
    component_sku = serializers.SerializerMethodField()
    uom_code = serializers.SerializerMethodField()

    class Meta:
        model = BOMComponent
        fields = '__all__'
        read_only_fields = ('bom',)

    def get_component_name(self, obj):
        return obj.component_name or (obj.component_product.name if obj.component_product else '')

    def get_component_sku(self, obj):
        return obj.component_sku or (obj.component_product.sku if obj.component_product else '')

    def get_uom_code(self, obj):
        return obj.uom_code or (obj.uom.code if obj.uom else 'PCS')


class BillOfMaterialsSerializer(serializers.ModelSerializer):
    components = BOMComponentSerializer(many=True, read_only=True)
    components_payload = serializers.ListField(child=serializers.DictField(), write_only=True, required=False)
    finished_product_name = serializers.SerializerMethodField()
    finished_product_sku = serializers.SerializerMethodField()
    components_count = serializers.IntegerField(source='components.count', read_only=True)
    bom_number = serializers.CharField(required=False, allow_blank=True)
    changed_by = serializers.CharField(write_only=True, required=False, allow_blank=True)
    change_reason = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = BillOfMaterials
        fields = '__all__'

    def get_finished_product_name(self, obj):
        return obj.finished_product_name or (obj.finished_product.name if obj.finished_product else '')

    def get_finished_product_sku(self, obj):
        return obj.finished_product_sku or (obj.finished_product.sku if obj.finished_product else '')

    def _save_components(self, bom, components_data):
        bom.components.all().delete()
        normalized = []
        for comp in components_data:
            prod = _resolve_product({'sku': comp.get('sku') or comp.get('component_sku'), 'product': comp.get('component_product')})
            qty = Decimal(str(comp.get('qty') or comp.get('required_quantity') or 1))
            unit_cost = Decimal(str(comp.get('unitCost') or comp.get('unit_cost') or (prod.cost_price if prod else 0) or 0))
            uom_code = comp.get('uom') or comp.get('uom_code') or (prod.uom.code if prod and prod.uom else 'PCS')
            sku = comp.get('sku') or comp.get('component_sku') or (prod.sku if prod else '')
            name = comp.get('name') or comp.get('component_name') or (prod.name if prod else sku)
            BOMComponent.objects.create(
                bom=bom,
                component_product=prod,
                component_sku=sku,
                component_name=name,
                required_quantity=qty,
                uom_code=uom_code,
                unit_cost=unit_cost,
                scrap_percentage=Decimal(str(comp.get('scrap_percentage') or 0)),
                notes=comp.get('notes') or '',
            )
            normalized.append({
                'sku': sku,
                'name': name,
                'qty': float(qty),
                'uom': uom_code,
                'unitCost': float(unit_cost),
            })
        return normalized

    @transaction.atomic
    def create(self, validated_data):
        components_data = validated_data.pop('components_payload', [])
        changed_by = validated_data.pop('changed_by', '') or 'Engineering Team'
        change_reason = validated_data.pop('change_reason', '') or 'Initial production BOM release'

        if not validated_data.get('bom_number'):
            validated_data['bom_number'] = f"BOM-ABB-{random.randint(100, 999)}"
        if not validated_data.get('finished_product') and validated_data.get('finished_product_sku'):
            validated_data['finished_product'] = InventoryProduct.objects.filter(sku=validated_data['finished_product_sku']).first()
        validated_data['version'] = 'V1'

        bom = super().create(validated_data)
        normalized = self._save_components(bom, components_data)
        mat_cost = sum(c['qty'] * c['unitCost'] for c in normalized)
        lab_cost = float(bom.labor_cost or 0)
        bom.versions_json = [{
            'id': int(timezone.now().timestamp() * 1000),
            'versionNo': 'V1',
            'is_active': True,
            'createdAt': timezone.now().date().isoformat(),
            'changedBy': changed_by,
            'changeReason': change_reason,
            'laborCost': lab_cost,
            'materialCost': mat_cost,
            'totalCost': mat_cost + lab_cost,
            'componentsCount': len(normalized),
            'components': normalized,
        }]
        bom.save(update_fields=['versions_json'])
        return bom

    @transaction.atomic
    def update(self, instance, validated_data):
        components_data = validated_data.pop('components_payload', None)
        changed_by = validated_data.pop('changed_by', '') or 'Engineering Team'
        change_reason = validated_data.pop('change_reason', '')

        if not validated_data.get('finished_product') and validated_data.get('finished_product_sku'):
            validated_data['finished_product'] = InventoryProduct.objects.filter(sku=validated_data['finished_product_sku']).first()

        bom = super().update(instance, validated_data)
        if components_data is not None:
            normalized = self._save_components(bom, components_data)
        else:
            normalized = [
                {
                    'sku': c.component_sku or (c.component_product.sku if c.component_product else ''),
                    'name': c.component_name or (c.component_product.name if c.component_product else ''),
                    'qty': float(c.required_quantity),
                    'uom': c.uom_code or 'PCS',
                    'unitCost': float(c.unit_cost or 0),
                }
                for c in bom.components.all()
            ]

        existing_versions = list(bom.versions_json or [])
        next_num = len(existing_versions) + 1
        new_ver = f"V{next_num}"
        for v in existing_versions:
            v['is_active'] = False

        mat_cost = sum(c['qty'] * c['unitCost'] for c in normalized)
        lab_cost = float(bom.labor_cost or 0)
        new_entry = {
            'id': int(timezone.now().timestamp() * 1000),
            'versionNo': new_ver,
            'is_active': True,
            'createdAt': timezone.now().date().isoformat(),
            'changedBy': changed_by,
            'changeReason': change_reason or f"Revision {new_ver} - Updated BOM specifications & components",
            'laborCost': lab_cost,
            'materialCost': mat_cost,
            'totalCost': mat_cost + lab_cost,
            'componentsCount': len(normalized),
            'components': normalized,
        }
        bom.version = new_ver
        bom.versions_json = [new_entry] + existing_versions
        bom.save(update_fields=['version', 'versions_json'])
        return bom
