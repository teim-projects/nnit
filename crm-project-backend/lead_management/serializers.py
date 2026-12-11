from rest_framework import serializers
from rest_framework.exceptions import ValidationError
from .models import Customer, lead_management, LeadFollowUp, LeadFAQ, LeadFollowUpFAQAnswer
from api.serializers import CustomUserDetailsSerializer
from django.contrib.auth import get_user_model
from django.db import transaction

User = get_user_model()


class CustomerSerializer(serializers.ModelSerializer):
    total_leads = serializers.SerializerMethodField()
    active_leads = serializers.SerializerMethodField()
    
    class Meta:
        model = Customer
        fields = "__all__"
        read_only_fields = ('id', 'created_at', 'updated_at')

    def get_total_leads(self, obj):
        annotated = getattr(obj, 'total_leads_count', None)
        if annotated is not None:
            return annotated
        cache = getattr(obj, '_prefetched_objects_cache', None)
        if cache and 'leads' in cache:
            return len(cache['leads'])
        return obj.leads.count()

    def get_active_leads(self, obj):
        annotated = getattr(obj, 'active_leads_count', None)
        if annotated is not None:
            return annotated
        cache = getattr(obj, '_prefetched_objects_cache', None)
        if cache and 'leads' in cache:
            return sum(1 for lead in cache['leads'] if lead.status not in ('closed', 'close_win', 'close_loss'))
        return obj.leads.exclude(status__in=['closed', 'close_win', 'close_loss']).count()

    def validate_contact_number(self, value):
        value = value.strip()
        qs = Customer.objects.filter(contact_number=value)
        if self.instance:
            qs = qs.exclude(id=self.instance.id)
        if qs.exists():
            raise serializers.ValidationError(
                "Customer with this contact number already exists."
            )
        return value


class LeadFAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = LeadFAQ
        fields = ["id", "question", "is_active", "sort_order"]


class LeadFollowUpFAQAnswerSerializer(serializers.ModelSerializer):
    faq_question = serializers.CharField(source="faq.question", read_only=True)

    class Meta:
        model = LeadFollowUpFAQAnswer
        fields = ["id", "faq", "faq_question", "answer"]
        read_only_fields = ["id", "faq_question"]


# ❌ REMOVED: LeadProductSerializer
# ❌ REMOVED: LeadProductReadSerializer
# ❌ REMOVED: LeadFollowUpProductSerializer


class LeadFollowUpSerializer(serializers.ModelSerializer):
    faq_answers = LeadFollowUpFAQAnswerSerializer(many=True, required=False)
    lead_customer_name = serializers.CharField(
        source="lead.customer.name",
        read_only=True
    )
    created_by_name = serializers.CharField(
        source="created_by.first_name",
        read_only=True
    )
    created_by_full_name = serializers.SerializerMethodField()

    class Meta:
        model = LeadFollowUp
        fields = [
            "id",
            "lead",
            "lead_customer_name",
            "followup_date",
            "followup_time",
            "next_followup_date",
            "remarks",
            "discussion_notes",
            # Interaction details
            "site_name",
            "site_photo",
            "followup_question",
            "interaction_type",
            "client_response",
            "followup_status",
            # People
            "conducted_by",
            "contacted_person",
            # Summary and commitments
            "followup_summary",
            "client_commitment",
            "our_commitment",
            # Stage
            "previous_stage",
            "current_stage",
            # Status and solutions
            "status",
            "suggested_solution",
            "qualifying_info",
            "requirement_info",
            # Meta
            "created_by",
            "created_by_name",
            "created_by_full_name",
            "created_at",
            "updated_at",
            "faq_answers",
        ]
        read_only_fields = ["id", "created_by", "created_at", "updated_at"]

    def get_created_by_full_name(self, obj):
        if obj.created_by:
            return f"{obj.created_by.first_name} {obj.created_by.last_name}".strip() or obj.created_by.username
        return None

    def to_internal_value(self, data):
        import json
        if hasattr(data, 'dict'):
            data = data.dict()
        elif hasattr(data, 'copy'):
            data = data.copy()
        else:
            data = dict(data)
        for json_field in ['faq_answers', 'suggested_solution', 'qualifying_info', 'requirement_info']:
            val = data.get(json_field)
            if isinstance(val, str):
                try:
                    data[json_field] = json.loads(val)
                except (ValueError, TypeError):
                    pass
        return super().to_internal_value(data)

    @transaction.atomic
    def create(self, validated_data):
        request = self.context.get("request")
        faq_data = validated_data.pop("faq_answers", [])

        if request and request.user.is_authenticated:
            validated_data["created_by"] = request.user

        followup = LeadFollowUp.objects.create(**validated_data)

        for item in faq_data:
            LeadFollowUpFAQAnswer.objects.create(followup=followup, **item)

        return followup

    @transaction.atomic
    def update(self, instance, validated_data):
        faq_data = validated_data.pop("faq_answers", None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        if faq_data is not None:
            instance.faq_answers.all().delete()
            for item in faq_data:
                LeadFollowUpFAQAnswer.objects.create(followup=instance, **item)

        return instance


class LeadSerializer(serializers.ModelSerializer):
    FIXED_SOURCES = [
        'google_ads', 'indiamart', 'bni', 'justdial', 'reference',
        'architect/interior_designer', 'builder', 'existing_customer',
        'scgt', 'ka_staff', 'other',
    ]

    customer_name = serializers.CharField(source="customer.name", read_only=True)
    customer_contact = serializers.CharField(source="customer.contact_number", read_only=True)
    customer_secondary_contact = serializers.CharField(source="customer.secondary_contact_number", read_only=True)
    customer_email = serializers.EmailField(source="customer.email", read_only=True)
    customer_secondary_email = serializers.EmailField(source="customer.secondary_email", read_only=True)
    customer_address = serializers.CharField(source="customer.address", read_only=True)
    customer_city = serializers.CharField(source="customer.city", read_only=True)
    customer_state = serializers.CharField(source="customer.state", read_only=True)
    customer_pincode = serializers.CharField(source="customer.pin_code", read_only=True)
    assign_to_details = CustomUserDetailsSerializer(source="assign_to", read_only=True)
    creatd_by_details = CustomUserDetailsSerializer(source="creatd_by", read_only=True)
    followups = LeadFollowUpSerializer(many=True, read_only=True)
    total_followups = serializers.SerializerMethodField()
    latest_followup = serializers.SerializerMethodField()

    class Meta:
        model = lead_management
        fields = [
            "id",
            "requirements_details",
            "lead_source",
            "lead_source_input",
            "status",
            "lead_type",
            "is_service_lead",
            "company_name",
            "project_name",
            "project_adderess",
            "date",
            "enquiry_date",
            "followup_date",
            "last_followup_date",
            "remarks",
            "customer",
            "customer_name",
            "customer_contact",
            "customer_secondary_contact",
            "customer_email",
            "customer_secondary_email",
            "customer_address",
            "customer_city",
            "customer_state",
            "customer_pincode",
            "assign_to",
            "assign_to_details",
            "creatd_by",
            "creatd_by_details",
            "contact_person_name",
            "contact_person_number",
            "service_type",
            "is_qualified",
            "qualifying_answers",
            "is_converted",
            "converted_at",
            "cad_file",
            "cad_file_name",
            "site_location",
            "site_requirement",
            "customer_layout",
            "customer_layout_name",
            "customer_layout_url",
            "is_sent",
            "is_received",
            "followups",
            "total_followups",
            "latest_followup",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "date", "creatd_by", "created_at", "updated_at", "is_converted", "converted_at"]
    
    def get_total_followups(self, obj):
        if hasattr(obj, '_prefetched_objects_cache') and 'followups' in obj._prefetched_objects_cache:
            return len(obj._prefetched_objects_cache['followups'])
        return obj.followups.count()
    
    def get_latest_followup(self, obj):
        if hasattr(obj, '_prefetched_objects_cache') and 'followups' in obj._prefetched_objects_cache:
            followups = obj._prefetched_objects_cache['followups']
            latest = followups[0] if followups else None
        else:
            latest = obj.followups.first()
        if latest:
            return {
                "id": latest.id,
                "followup_date": latest.followup_date,
                "status": latest.status,
                "remarks": latest.remarks
            }
        return None

    @transaction.atomic
    def create(self, validated_data):
        lead = lead_management.objects.create(**validated_data)
        return lead

    @transaction.atomic
    def update(self, instance, validated_data):
        from django.core.exceptions import ValidationError as DjangoValidationError
        from rest_framework.exceptions import ValidationError as DRFValidationError

        changed_fields = []
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
            changed_fields.append(attr)

        # Always include updated_at
        changed_fields.append('updated_at')

        try:
            instance.save(update_fields=changed_fields)
        except DjangoValidationError as exc:
            raise DRFValidationError(
                detail=exc.message_dict if hasattr(exc, 'message_dict') else exc.messages
            )
        return instance

    def validate_lead_source(self, value):
        value = value.strip().lower()
        if value in self.FIXED_SOURCES:
            return value
        if value and value not in self.FIXED_SOURCES:
            return value
        raise serializers.ValidationError("Invalid lead source")


class DesignRequestUserSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ("id", "email", "first_name", "last_name", "full_name", "role")

    def get_full_name(self, obj):
        name = f"{obj.first_name or ''} {obj.last_name or ''}".strip()
        if not name and obj.email:
            name = obj.email.split("@")[0].replace(".", " ").replace("_", " ").title()
        return name or getattr(obj, "mobile_no", "") or f"User #{obj.id}"


class DesignRequestFollowUpSerializer(serializers.ModelSerializer):
    class Meta:
        model = LeadFollowUp
        fields = (
            "id",
            "requirement_info",
            "qualifying_info",
            "followup_summary",
            "discussion_notes",
            "remarks",
        )


class DesignRequestLeadSerializer(serializers.ModelSerializer):
    """Lightweight serializer for Design Send / Design Drawings / Designer Queue."""
    customer_name = serializers.CharField(source="customer.name", read_only=True)
    customer_contact = serializers.CharField(source="customer.contact_number", read_only=True)
    customer_address = serializers.CharField(source="customer.address", read_only=True)
    assign_to_details = DesignRequestUserSerializer(source="assign_to", read_only=True)
    creatd_by_details = DesignRequestUserSerializer(source="creatd_by", read_only=True)
    followups = DesignRequestFollowUpSerializer(many=True, read_only=True)
    customer_layout_url = serializers.SerializerMethodField()

    class Meta:
        model = lead_management
        fields = [
            "id",
            "customer",
            "customer_name",
            "customer_contact",
            "customer_address",
            "company_name",
            "project_name",
            "project_adderess",
            "site_location",
            "site_requirement",
            "requirements_details",
            "remarks",
            "date",
            "contact_person_name",
            "contact_person_number",
            "assign_to",
            "assign_to_details",
            "creatd_by",
            "creatd_by_details",
            "cad_file",
            "cad_file_name",
            "customer_layout",
            "customer_layout_name",
            "customer_layout_url",
            "is_sent",
            "is_received",
            "followups",
            "created_at",
            "updated_at",
        ]

    def get_customer_layout_url(self, obj):
        val = obj.customer_layout_url or ""
        if val.startswith("data:") and len(val) > 16384:
            request = self.context.get("request")
            rel = f"/lead/lead/{obj.id}/customer-layout/"
            return request.build_absolute_uri(rel) if request else rel
        return val