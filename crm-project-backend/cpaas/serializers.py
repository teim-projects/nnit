import re
from rest_framework import serializers
from .models import CpaasCallLog, CpaasConfig, PendingCallRoute


class CpaasConfigSerializer(serializers.ModelSerializer):
    ctc_password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    webhook_secret = serializers.CharField(write_only=True, required=False, allow_blank=True)
    has_ctc_password = serializers.SerializerMethodField()
    has_webhook_secret = serializers.SerializerMethodField()
    ctc_agent_numbers = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        allow_empty=True,
    )

    class Meta:
        model = CpaasConfig
        fields = [
            "id",
            "name",
            "base_url",
            "default_cli",
            "default_dni",
            "ctc_agent_numbers",
            "ctc_username",
            "ctc_password",
            "has_ctc_password",
            "webhook_secret",
            "has_webhook_secret",
            "mock_mode",
            "verify_ssl",
            "timeout_seconds",
            "updated_at",
        ]
        read_only_fields = ["id", "name", "updated_at"]

    def get_has_ctc_password(self, obj):
        _, pwd, _ = obj.get_credentials("ctc")
        return bool(pwd)

    def get_has_webhook_secret(self, obj):
        return bool(obj.webhook_secret)

    def to_internal_value(self, data):
        if isinstance(data, dict) and isinstance(data.get("ctc_agent_numbers"), str):
            data = data.copy()
            data["ctc_agent_numbers"] = [
                part.strip() for part in data["ctc_agent_numbers"].split(",") if part.strip()
            ]
        return super().to_internal_value(data)

    def validate_ctc_agent_numbers(self, value):
        cleaned = []
        seen = set()
        for item in value or []:
            num = str(item or "").strip().replace(" ", "")
            if not num:
                continue
            if not re.match(r"^\+?\d{7,15}$", num):
                raise serializers.ValidationError(f"Invalid agent phone number: {num}")
            if num not in seen:
                seen.add(num)
                cleaned.append(num)
        return cleaned

    def update(self, instance, validated_data):
        if "ctc_password" in validated_data and not validated_data.get("ctc_password"):
            validated_data.pop("ctc_password")
        if "webhook_secret" in validated_data and not validated_data.get("webhook_secret"):
            validated_data.pop("webhook_secret")
        return super().update(instance, validated_data)


class CpaasCallLogSerializer(serializers.ModelSerializer):
    lead_name = serializers.SerializerMethodField()
    customer_name = serializers.SerializerMethodField()
    initiated_by_name = serializers.SerializerMethodField()

    class Meta:
        model = CpaasCallLog
        fields = "__all__"

    def get_lead_name(self, obj):
        if obj.lead and obj.lead.customer:
            return obj.lead.customer.name
        return None

    def get_customer_name(self, obj):
        return obj.customer.name if obj.customer else None

    def get_initiated_by_name(self, obj):
        if not obj.initiated_by:
            return None
        full = f"{obj.initiated_by.first_name or ''} {obj.initiated_by.last_name or ''}".strip()
        return full or obj.initiated_by.email


# ---------------------------------------------------------------------------
# Click-to-Call Request Payload Serializers
# ---------------------------------------------------------------------------

class InitiateCallSerializer(serializers.Serializer):
    cli = serializers.CharField(required=False, allow_blank=True, max_length=50)
    apartyno = serializers.CharField(required=False, allow_blank=True, max_length=50)
    bpartyno = serializers.CharField(required=True, max_length=50)
    reference_id = serializers.CharField(required=False, allow_blank=True, max_length=100)
    channelflag = serializers.IntegerField(required=False, default=0, min_value=0, max_value=1)
    dtmfflag = serializers.IntegerField(required=False, default=0, min_value=0, max_value=2)
    recordingflag = serializers.IntegerField(required=False, default=0, min_value=0, max_value=3)

    # Optional CRM bindings
    lead_id = serializers.IntegerField(required=False, allow_null=True)
    customer_id = serializers.IntegerField(required=False, allow_null=True)
    notes = serializers.CharField(required=False, allow_blank=True, default="")

    def validate(self, attrs):
        channelflag = int(attrs.get("channelflag", 0))
        recordingflag = int(attrs.get("recordingflag", 0))
        if channelflag == 1 and recordingflag == 2:
            raise serializers.ValidationError({
                "recordingflag": "When channelflag is 1, recordingflag only accepts 0, 1, or 3 (2 is only allowed when channelflag is 0)."
            })
        return attrs


class HoldOrResumeSerializer(serializers.Serializer):
    cli = serializers.CharField(required=False, allow_blank=True, max_length=50)
    call_id = serializers.CharField(required=True, max_length=50)
    HoldorResume = serializers.ChoiceField(choices=["0", "1", 0, 1], required=True)


class CallConferenceSerializer(serializers.Serializer):
    cli = serializers.CharField(required=False, allow_blank=True, max_length=50)
    call_id = serializers.CharField(required=True, max_length=50)
    cparty_number = serializers.CharField(required=True, max_length=50)


class CallDisconnectionSerializer(serializers.Serializer):
    cli = serializers.CharField(required=False, allow_blank=True, max_length=50)
    call_id = serializers.CharField(required=True, max_length=50)


# ---------------------------------------------------------------------------
# VMN Route Prepare & Customer Route Lookup Serializers
# ---------------------------------------------------------------------------

class RoutePrepareSerializer(serializers.Serializer):
    customer_number = serializers.CharField(required=True, max_length=25)
    agent_number = serializers.CharField(required=False, allow_blank=True, max_length=25)
    vmn = serializers.CharField(required=False, allow_blank=True, max_length=25)
    lead_id = serializers.IntegerField(required=False, allow_null=True)
    customer_id = serializers.IntegerField(required=False, allow_null=True)
    ttl_seconds = serializers.IntegerField(required=False, default=300, min_value=60, max_value=1800)
    notes = serializers.CharField(required=False, allow_blank=True, default="")


class RouteLookupSerializer(serializers.Serializer):
    caller_number = serializers.CharField(required=True, max_length=25)
    vmn = serializers.CharField(required=True, max_length=25)
    call_id = serializers.CharField(required=False, allow_blank=True, default="", max_length=100)


class PendingCallRouteSerializer(serializers.ModelSerializer):
    lead_name = serializers.SerializerMethodField()
    customer_name = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    dial_uri = serializers.SerializerMethodField()

    class Meta:
        model = PendingCallRoute
        fields = [
            "id",
            "caller_number",
            "vmn",
            "display_vmn",
            "dial_uri",
            "b_party",
            "call_id",
            "lead",
            "lead_name",
            "customer",
            "customer_name",
            "created_by",
            "created_by_name",
            "status",
            "notes",
            "expires_at",
            "matched_at",
            "created_at",
            "updated_at",
        ]

    def get_lead_name(self, obj):
        if obj.lead and obj.lead.customer:
            return obj.lead.customer.name
        if obj.lead and obj.lead.project_name:
            return obj.lead.project_name
        return None

    def get_customer_name(self, obj):
        return obj.customer.name if obj.customer else None

    def get_created_by_name(self, obj):
        if not obj.created_by:
            return None
        full = f"{obj.created_by.first_name or ''} {obj.created_by.last_name or ''}".strip()
        return full or obj.created_by.email

    def get_dial_uri(self, obj):
        num = obj.display_vmn or obj.vmn
        return f"tel:{num}" if num else ""
