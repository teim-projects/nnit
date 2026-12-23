import re
from rest_framework import serializers
from .models import CpaasCallLog, CpaasConfig


class CpaasConfigSerializer(serializers.ModelSerializer):
    ctc_password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    has_ctc_password = serializers.SerializerMethodField()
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
            "ctc_agent_numbers",
            "ctc_username",
            "ctc_password",
            "has_ctc_password",
            "mock_mode",
            "verify_ssl",
            "timeout_seconds",
            "updated_at",
        ]
        read_only_fields = ["id", "name", "updated_at"]

    def get_has_ctc_password(self, obj):
        _, pwd, _ = obj.get_credentials("ctc")
        return bool(pwd)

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
