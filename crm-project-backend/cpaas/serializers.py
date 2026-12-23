import re
from rest_framework import serializers
from .models import (
    CpaasApiLog,
    CpaasCallLog,
    CpaasCampaign,
    CpaasConfig,
    CpaasWebhookEvent,
)

SUPPORTED_DYNAMIC_VOICE_LANGUAGES = {
    "en-IN",
    "hi-IN",
    "bn-IN",
    "ta-IN",
    "te-IN",
    "gu-IN",
    "kn-IN",
    "ml-IN",
    "pa-IN",
    "mr-IN",
}

VOICE_FILE_TYPES = {"W", "C", "R", "T", "N", "O"}


class CpaasConfigSerializer(serializers.ModelSerializer):
    ctc_password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    obd_password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    schema_password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    report_password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    streaming_password = serializers.CharField(write_only=True, required=False, allow_blank=True)

    has_ctc_password = serializers.SerializerMethodField()
    has_obd_password = serializers.SerializerMethodField()
    has_schema_password = serializers.SerializerMethodField()
    has_report_password = serializers.SerializerMethodField()
    has_streaming_password = serializers.SerializerMethodField()

    class Meta:
        model = CpaasConfig
        fields = [
            "id",
            "name",
            "base_url",
            "default_cli",
            "default_dni",
            "default_flow_id",
            "default_pingback_url",
            "ctc_username",
            "ctc_password",
            "has_ctc_password",
            "obd_username",
            "obd_password",
            "has_obd_password",
            "schema_username",
            "schema_password",
            "has_schema_password",
            "report_username",
            "report_password",
            "has_report_password",
            "streaming_username",
            "streaming_password",
            "has_streaming_password",
            "mock_mode",
            "verify_ssl",
            "timeout_seconds",
            "webhook_secret",
            "updated_at",
        ]
        read_only_fields = ["id", "name", "updated_at"]

    def _has_secret(self, obj, service: str) -> bool:
        _, pwd, _ = obj.get_credentials(service)
        return bool(pwd)

    def get_has_ctc_password(self, obj):
        return self._has_secret(obj, "ctc")

    def get_has_obd_password(self, obj):
        return self._has_secret(obj, "obd")

    def get_has_schema_password(self, obj):
        return self._has_secret(obj, "schema")

    def get_has_report_password(self, obj):
        return self._has_secret(obj, "report")

    def get_has_streaming_password(self, obj):
        return self._has_secret(obj, "streaming")

    def update(self, instance, validated_data):
        # Only overwrite a password field if a non-empty value was explicitly submitted
        for pwd_field in CpaasConfig.PASSWORD_FIELDS:
            if pwd_field in validated_data:
                val = validated_data.get(pwd_field)
                if val == "" or val is None:
                    validated_data.pop(pwd_field)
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
        return full or obj.initiated_by.email or obj.initiated_by.mobile_no


class CpaasCampaignSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = CpaasCampaign
        fields = "__all__"

    def get_created_by_name(self, obj):
        if not obj.created_by:
            return None
        full = f"{obj.created_by.first_name or ''} {obj.created_by.last_name or ''}".strip()
        return full or obj.created_by.email or obj.created_by.mobile_no


class CpaasApiLogSerializer(serializers.ModelSerializer):
    user_email = serializers.SerializerMethodField()

    class Meta:
        model = CpaasApiLog
        fields = "__all__"

    def get_user_email(self, obj):
        return obj.user.email if obj.user else None


class CpaasWebhookEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = CpaasWebhookEvent
        fields = "__all__"


# ---------------------------------------------------------------------------
# Request Payload Serializers (Strict Validation Matching CPaaS Docs 1.0.211)
# ---------------------------------------------------------------------------

class AuthTokenRequestSerializer(serializers.Serializer):
    username = serializers.CharField(required=False, allow_blank=True, max_length=50)
    password = serializers.CharField(required=False, allow_blank=True, max_length=50)
    dni = serializers.CharField(required=False, allow_blank=True, max_length=50)
    force_refresh = serializers.BooleanField(required=False, default=True)


class InitiateCallSerializer(serializers.Serializer):
    cli = serializers.CharField(required=False, allow_blank=True, max_length=50)
    apartyno = serializers.CharField(required=True, max_length=50)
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


class CreateFlowCampaignSerializer(serializers.Serializer):
    flowid = serializers.CharField(required=True, max_length=50)
    fromdate = serializers.RegexField(regex=r"^\d{4}-\d{2}-\d{2}$", required=True)
    todate = serializers.RegexField(regex=r"^\d{4}-\d{2}-\d{2}$", required=True)
    fromtime = serializers.RegexField(regex=r"^\d{2}:\d{2}:\d{2}$", required=True)
    totime = serializers.RegexField(regex=r"^\d{2}:\d{2}:\d{2}$", required=True)
    dialtimeout = serializers.IntegerField(required=True, min_value=1, max_value=300)
    name = serializers.CharField(required=True, max_length=50)
    description = serializers.CharField(required=True, max_length=50)
    retryintervaltype = serializers.ChoiceField(choices=["0", "1", 0, 1], required=True)
    retryintervalvalue = serializers.IntegerField(required=True, min_value=0)
    retrycount = serializers.IntegerField(required=True, min_value=0)


class CampaignIdSerializer(serializers.Serializer):
    campaign_ID = serializers.CharField(required=True, max_length=50)


class ActiveDniListSerializer(serializers.Serializer):
    flowId = serializers.CharField(required=True, max_length=50)


class ModifyCampaignSerializer(serializers.Serializer):
    campaign_ID = serializers.CharField(required=True, max_length=50)
    from_Date = serializers.RegexField(regex=r"^\d{4}-\d{2}-\d{2}$", required=True)
    to_Date = serializers.RegexField(regex=r"^\d{4}-\d{2}-\d{2}$", required=True)
    from_Time = serializers.RegexField(regex=r"^\d{2}:\d{2}:\d{2}$", required=True)
    to_Time = serializers.RegexField(regex=r"^\d{2}:\d{2}:\d{2}$", required=True)


class CampaignDataIngestionSerializer(serializers.Serializer):
    campaign_ID = serializers.CharField(required=True, max_length=50)
    dni = serializers.CharField(required=False, allow_blank=True, max_length=50)
    msisdn = serializers.CharField(required=False, allow_blank=True, max_length=50)
    Records = serializers.ListField(child=serializers.DictField(), required=True, allow_empty=False)


class CreateOBDCampaignWithoutFlowSerializer(serializers.Serializer):
    campaign_Name = serializers.CharField(required=True, max_length=50)
    description = serializers.CharField(required=True, max_length=50)
    campaign_Type = serializers.ChoiceField(choices=["3", "5", 3, 5], required=True)
    dni = serializers.CharField(required=False, allow_blank=True, max_length=20)
    from_Date = serializers.RegexField(regex=r"^\d{4}-\d{2}-\d{2}$", required=True)
    to_Date = serializers.RegexField(regex=r"^\d{4}-\d{2}-\d{2}$", required=True)
    from_Time = serializers.RegexField(regex=r"^\d{2}:\d{2}:\d{2}$", required=True)
    to_Time = serializers.RegexField(regex=r"^\d{2}:\d{2}:\d{2}$", required=True)
    dial_Timeout = serializers.CharField(required=True, max_length=5)
    retry_Interval_Type = serializers.ChoiceField(choices=["0", "1", 0, 1], required=True)
    retry_Interval_Value = serializers.IntegerField(required=True, min_value=0)
    retry_Count = serializers.IntegerField(required=True, min_value=0)
    api_Req = serializers.ChoiceField(choices=["Y", "N", "y", "n"], required=True)
    ring_Req = serializers.ChoiceField(choices=["Y", "N", "y", "n"], required=False, default="n")
    pingback_URL = serializers.CharField(required=False, allow_blank=True, max_length=255, default="")
    welcome_Prompt = serializers.ChoiceField(choices=["Y", "N", "y", "n"], required=True)
    IsWelcomeWithDynamicVoice = serializers.ChoiceField(choices=["Y", "N", "y", "n"], required=True)
    IsCampaignWithDynamicVoice = serializers.ChoiceField(choices=["Y", "N", "y", "n"], required=True)
    dtmf_Req = serializers.ChoiceField(choices=["Y", "N", "y", "n"], required=True)
    dtmf_Length = serializers.CharField(required=True, max_length=50)
    dtmf_Retry = serializers.IntegerField(required=True, min_value=0)
    invalid_input_prompt = serializers.ChoiceField(choices=["Y", "N", "y", "n"], required=True)
    no_input_prompt = serializers.ChoiceField(choices=["Y", "N", "y", "n"], required=True)
    retry_Limit_Exceeded_Prompt = serializers.ChoiceField(choices=["Y", "N", "y", "n"], required=True)
    thanks_Prompt = serializers.ChoiceField(choices=["Y", "N", "y", "n"], required=True)
    dtmf_Expect_Type = serializers.ChoiceField(choices=["f", "r", "v", "a"], required=True)
    Dtmf_Values = serializers.ListField(required=True)
    connection = serializers.DictField(required=False, default=dict)

    def validate(self, attrs):
        if str(attrs.get("campaign_Type")) == "5":
            # Per doc: "For instant obd retry_Count will be always 0"
            attrs["retry_Count"] = 0
        if str(attrs.get("api_Req", "")).lower() == "y" and not attrs.get("pingback_URL"):
            raise serializers.ValidationError({
                "pingback_URL": "pingback_URL is required when api_Req is 'Y'."
            })
        return attrs


class StartOrStopCampaignSerializer(serializers.Serializer):
    campaign_ID = serializers.CharField(required=True, max_length=50)
    status = serializers.ChoiceField(choices=["S", "P"], required=True)


class SchemaDataSerializer(serializers.Serializer):
    flowid = serializers.CharField(required=True, max_length=50)
    schemauid = serializers.CharField(required=True, max_length=15)


class LoadSchemaVariablesSerializer(serializers.Serializer):
    flowid = serializers.CharField(required=True, max_length=50)
    schemauid = serializers.CharField(required=True, max_length=15)
    append = serializers.BooleanField(required=True)
    data = serializers.ListField(child=serializers.DictField(), required=True, allow_empty=False)


class PullReportSerializer(serializers.Serializer):
    dni = serializers.CharField(required=False, allow_blank=True, max_length=50)
    fromdate = serializers.RegexField(regex=r"^\d{2}/\d{2}/\d{4}$", required=False, allow_blank=True)
    todate = serializers.RegexField(regex=r"^\d{2}/\d{2}/\d{4}$", required=False, allow_blank=True)
    calltype = serializers.ChoiceField(choices=["1", "2", "3", "4", 1, 2, 3, 4], required=True)
    campaignid = serializers.CharField(required=False, allow_blank=True, max_length=50, default="")
    call_id = serializers.CharField(required=False, allow_blank=True, max_length=50, default="")

    def validate(self, attrs):
        ct = str(attrs.get("calltype"))
        if ct != "4":
            if not attrs.get("fromdate") or not attrs.get("todate"):
                raise serializers.ValidationError({
                    "fromdate": "fromdate and todate (DD/MM/YYYY) are required for calltype 1, 2, and 3."
                })
        if ct in ("2", "4") and not attrs.get("campaignid"):
            raise serializers.ValidationError({
                "campaignid": "campaignid is required for calltype 2 (outbound) and 4 (outbound summary)."
            })
        return attrs


class PullReportByTimestampSerializer(serializers.Serializer):
    dni = serializers.CharField(required=False, allow_blank=True, max_length=50)
    fromdatetime = serializers.RegexField(regex=r"^\d{2}/\d{2}/\d{4} \d{2}:\d{2}:\d{2}$", required=True)
    todatetime = serializers.RegexField(regex=r"^\d{2}/\d{2}/\d{4} \d{2}:\d{2}:\d{2}$", required=True)
    calltype = serializers.ChoiceField(choices=["1", "2", "3", 1, 2, 3], required=True)
    campaignid = serializers.CharField(required=False, allow_blank=True, max_length=50, default="")
    call_id = serializers.CharField(required=False, allow_blank=True, max_length=50, default="")

    def validate(self, attrs):
        if str(attrs.get("calltype")) == "2" and not attrs.get("campaignid"):
            raise serializers.ValidationError({
                "campaignid": "campaignid is required for calltype 2 (outbound)."
            })
        return attrs


class StartStreamingSerializer(serializers.Serializer):
    call_id = serializers.CharField(required=True, max_length=50)
    dni = serializers.CharField(required=False, allow_blank=True, max_length=50)
    streaming = serializers.DictField(required=True)
    custombody = serializers.DictField(required=False, default=dict)
    headers = serializers.DictField(required=False, default=dict)


class StopStreamingSerializer(serializers.Serializer):
    roomid = serializers.CharField(required=True, max_length=50)
    dni = serializers.CharField(required=False, allow_blank=True, max_length=50)


class C2CStreamingSettingsSerializer(serializers.Serializer):
    dni = serializers.CharField(required=False, allow_blank=True, max_length=50)
    streaming = serializers.DictField(required=False, default=dict)
    custombody = serializers.DictField(required=False, default=dict)
    headers = serializers.DictField(required=False, default=dict)


class C2CStreamingControlSerializer(serializers.Serializer):
    dni = serializers.CharField(required=False, allow_blank=True, max_length=50)
    Action = serializers.ChoiceField(choices=[0, 1, "0", "1"], required=False)
    action = serializers.ChoiceField(choices=[0, 1, "0", "1"], required=False)

    def validate(self, attrs):
        act = attrs.get("Action") if "Action" in attrs else attrs.get("action")
        if act is None:
            raise serializers.ValidationError({"Action": "Action (1=Start, 0=Stop) is required."})
        attrs["resolved_action"] = int(act)
        return attrs
