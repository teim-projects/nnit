import os
from django.conf import settings
from django.db import models
from django.utils import timezone

from .crypto import decrypt_secret, encrypt_secret


class CpaasConfig(models.Model):
    """Stores Vi/MyVi CPaaS API configuration and encrypted service credentials."""

    name = models.CharField(max_length=100, default="default", unique=True)
    base_url = models.URLField(
        max_length=255,
        default="https://cts.myvi.in:8443/Cpaas/api/v1",
        help_text="Base URL for MyVi CPaaS API v1",
    )
    default_cli = models.CharField(max_length=50, blank=True, default="")
    default_dni = models.CharField(max_length=50, blank=True, default="")
    default_flow_id = models.CharField(max_length=100, blank=True, default="")
    default_pingback_url = models.URLField(max_length=500, blank=True, default="")
    ctc_agent_numbers = models.JSONField(
        default=list,
        blank=True,
        help_text="Configured agent numbers allowed as Click-to-Call A-Party.",
    )

    # Per-module credentials (falls back to environment variables if empty)
    ctc_username = models.CharField(max_length=100, blank=True, default="")
    ctc_password = models.TextField(blank=True, default="")

    obd_username = models.CharField(max_length=100, blank=True, default="")
    obd_password = models.TextField(blank=True, default="")

    schema_username = models.CharField(max_length=100, blank=True, default="")
    schema_password = models.TextField(blank=True, default="")

    report_username = models.CharField(max_length=100, blank=True, default="")
    report_password = models.TextField(blank=True, default="")

    streaming_username = models.CharField(max_length=100, blank=True, default="")
    streaming_password = models.TextField(blank=True, default="")

    mock_mode = models.BooleanField(
        default=False,
        help_text="When enabled, returns realistic simulated CPaaS responses without calling cts.myvi.in.",
    )
    verify_ssl = models.BooleanField(default=True)
    timeout_seconds = models.PositiveIntegerField(default=30)
    webhook_secret = models.CharField(max_length=255, blank=True, default="")
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    PASSWORD_FIELDS = (
        "ctc_password",
        "obd_password",
        "schema_password",
        "report_password",
        "streaming_password",
    )

    def save(self, *args, **kwargs):
        for field in self.PASSWORD_FIELDS:
            val = getattr(self, field, "") or ""
            if val and not val.startswith("enc::"):
                setattr(self, field, encrypt_secret(val))
        super().save(*args, **kwargs)

    @classmethod
    def get_active(cls):
        obj = cls.objects.filter(is_active=True).order_by("id").first()
        if obj:
            return obj
        return cls.objects.create(
            name="default",
            base_url=os.getenv("CPAAS_BASE_URL", "https://cts.myvi.in:8443/Cpaas/api/v1"),
            default_cli=os.getenv("CPAAS_DEFAULT_CLI", ""),
            default_dni=os.getenv("CPAAS_DEFAULT_DNI", ""),
            default_flow_id=os.getenv("CPAAS_DEFAULT_FLOW_ID", ""),
            default_pingback_url=os.getenv("CPAAS_DEFAULT_PINGBACK_URL", ""),
            mock_mode=os.getenv("CPAAS_MOCK_MODE", "false").lower() == "true",
            verify_ssl=os.getenv("CPAAS_VERIFY_SSL", "true").lower() == "true",
        )

    def get_agent_numbers(self):
        """Return cleaned unique list of configured CTC agent numbers."""
        raw = self.ctc_agent_numbers or []
        if isinstance(raw, str):
            raw = [part.strip() for part in raw.split(",")]
        result = []
        seen = set()
        for item in raw:
            num = str(item or "").strip().replace(" ", "")
            if num and num not in seen:
                seen.add(num)
                result.append(num)
        return result

    def get_credentials(self, service: str, dni_override: str = ""):
        """Resolve (username, password, dni) from DB config or env fallbacks."""
        env_prefix = f"CPAAS_{service.upper()}"
        db_user = getattr(self, f"{service}_username", "") or ""
        db_pass_enc = getattr(self, f"{service}_password", "") or ""
        db_pass = decrypt_secret(db_pass_enc)

        username = (
            db_user
            or os.getenv(f"{env_prefix}_USERNAME", "")
            or os.getenv("CPAAS_USERNAME", "")
        )
        password = (
            db_pass
            or os.getenv(f"{env_prefix}_PASSWORD", "")
            or os.getenv("CPAAS_PASSWORD", "")
        )
        dni = dni_override or self.default_dni or os.getenv("CPAAS_DEFAULT_DNI", "")
        return username, password, dni

    def __str__(self):
        return f"CpaasConfig({self.name}, mock={self.mock_mode})"


class CpaasTokenCache(models.Model):
    """Cached upstream JWT token per CPaaS module."""

    SERVICE_CHOICES = [
        ("ctc", "CTC API"),
        ("obd", "OBD Campaign API"),
        ("schema", "Schema API"),
        ("report", "Pull Report API"),
        ("streaming", "Streaming API"),
    ]

    service = models.CharField(max_length=20, choices=SERVICE_CHOICES)
    dni = models.CharField(max_length=50, blank=True, default="")
    token = models.TextField()
    circle = models.CharField(max_length=50, blank=True, default="")
    expires_at = models.DateTimeField()
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("service", "dni")

    def is_valid(self, buffer_seconds: int = 120) -> bool:
        if not self.token or not self.expires_at:
            return False
        return self.expires_at > timezone.now() + timezone.timedelta(seconds=buffer_seconds)


class CpaasCallLog(models.Model):
    """Click-to-Call (CTC) call session tracking linked to CRM leads/customers."""

    STATUS_CHOICES = [
        ("INITIATED", "Initiated"),
        ("ON_HOLD", "On Hold"),
        ("CONFERENCE", "Conference"),
        ("DISCONNECTED", "Disconnected"),
        ("FAILED", "Failed"),
    ]

    call_id = models.CharField(max_length=100, blank=True, default="", db_index=True)
    request_id = models.CharField(max_length=100, blank=True, default="")
    reference_id = models.CharField(max_length=100, blank=True, default="")
    cli = models.CharField(max_length=50)
    apartyno = models.CharField(max_length=50)
    bpartyno = models.CharField(max_length=50)
    cparty_number = models.CharField(max_length=50, blank=True, default="")
    channelflag = models.IntegerField(default=0)
    dtmfflag = models.IntegerField(default=0)
    recordingflag = models.IntegerField(default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="INITIATED")
    is_on_hold = models.BooleanField(default=False)
    is_conference = models.BooleanField(default=False)

    lead = models.ForeignKey(
        "lead_management.lead_management",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="cpaas_calls",
    )
    customer = models.ForeignKey(
        "lead_management.Customer",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="cpaas_calls",
    )
    initiated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="cpaas_calls",
    )
    raw_response = models.JSONField(default=dict, blank=True)
    notes = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Call {self.call_id or self.reference_id} ({self.apartyno} -> {self.bpartyno})"


class CpaasCampaign(models.Model):
    """Local CRM registry of OBD Campaigns created via Flow or API-without-Flow."""

    MODE_CHOICES = [
        ("with_flow", "With Flow"),
        ("without_flow", "Without Flow"),
    ]

    mode = models.CharField(max_length=20, choices=MODE_CHOICES, default="with_flow")
    name = models.CharField(max_length=100)
    description = models.CharField(max_length=255, blank=True, default="")
    campaign_key = models.CharField(max_length=100, blank=True, default="", db_index=True)
    campaign_ref_id = models.CharField(max_length=100, blank=True, default="")
    flow_id = models.CharField(max_length=100, blank=True, default="")
    dni = models.CharField(max_length=50, blank=True, default="")
    campaign_type = models.CharField(max_length=20, blank=True, default="")
    from_date = models.CharField(max_length=30, blank=True, default="")
    to_date = models.CharField(max_length=30, blank=True, default="")
    from_time = models.CharField(max_length=30, blank=True, default="")
    to_time = models.CharField(max_length=30, blank=True, default="")
    status = models.CharField(max_length=50, default="CREATED")
    request_payload = models.JSONField(default=dict, blank=True)
    response_payload = models.JSONField(default=dict, blank=True)
    last_status_payload = models.JSONField(default=dict, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="cpaas_campaigns",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} ({self.campaign_key or 'pending'})"


class CpaasApiLog(models.Model):
    """Audit trail of CPaaS API calls made by the CRM backend."""

    service = models.CharField(max_length=30, db_index=True)
    endpoint = models.CharField(max_length=255)
    method = models.CharField(max_length=10, default="POST")
    http_status = models.IntegerField(null=True, blank=True)
    success = models.BooleanField(default=False)
    is_mock = models.BooleanField(default=False)
    request_payload = models.JSONField(default=dict, blank=True)
    response_payload = models.JSONField(default=dict, blank=True)
    error_message = models.TextField(blank=True, default="")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="cpaas_api_logs",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class CpaasWebhookEvent(models.Model):
    """Incoming OBD pingback / callback payloads pushed by Vi CPaaS."""

    event_type = models.CharField(max_length=100, default="obd_pingback")
    headers = models.JSONField(default=dict, blank=True)
    payload = models.JSONField(default=dict, blank=True)
    source_ip = models.GenericIPAddressField(null=True, blank=True)
    received_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-received_at"]


class PendingCallRoute(models.Model):
    """
    Temporary routing entry created when an agent clicks the dialer button on a Lead/Customer.
    Matched by POST /route/lookup when the agent dials the VMN so the platform can patch
    the call to the customer's mobile number (b_party).
    """

    STATUS_CHOICES = [
        ("PENDING", "Pending Dial"),
        ("MATCHED", "Matched by Route Lookup"),
        ("EXPIRED", "Expired / Superseded"),
        ("FAILED", "Failed"),
    ]

    caller_number = models.CharField(max_length=20, db_index=True, help_text="Agent mobile (last 10 digits)")
    vmn = models.CharField(max_length=20, db_index=True, help_text="Enterprise VMN (last 10 digits)")
    display_vmn = models.CharField(max_length=30, blank=True, default="", help_text="VMN formatted for dialer")
    b_party = models.CharField(max_length=20, help_text="Customer destination mobile (last 10 digits)")
    call_id = models.CharField(max_length=100, blank=True, default="", db_index=True)

    lead = models.ForeignKey(
        "lead_management.lead_management",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="pending_routes",
    )
    customer = models.ForeignKey(
        "lead_management.Customer",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="pending_routes",
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="pending_routes",
    )

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="PENDING", db_index=True)
    notes = models.TextField(blank=True, default="")
    expires_at = models.DateTimeField(db_index=True)
    matched_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["caller_number", "vmn", "status"]),
        ]

    def __str__(self):
        return f"{self.caller_number} via {self.vmn} -> {self.b_party} [{self.status}]"

