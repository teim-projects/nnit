from django.contrib import admin
from .models import (
    CpaasApiLog,
    CpaasCallLog,
    CpaasCampaign,
    CpaasConfig,
    CpaasTokenCache,
    CpaasWebhookEvent,
    PendingCallRoute,
)


@admin.register(CpaasConfig)
class CpaasConfigAdmin(admin.ModelAdmin):
    list_display = ("name", "base_url", "default_cli", "default_dni", "mock_mode", "updated_at")


@admin.register(CpaasTokenCache)
class CpaasTokenCacheAdmin(admin.ModelAdmin):
    list_display = ("service", "dni", "circle", "expires_at", "updated_at")


@admin.register(CpaasCallLog)
class CpaasCallLogAdmin(admin.ModelAdmin):
    list_display = ("call_id", "cli", "apartyno", "bpartyno", "status", "lead", "customer", "created_at")
    list_filter = ("status", "is_on_hold", "is_conference")
    search_fields = ("call_id", "reference_id", "apartyno", "bpartyno")


@admin.register(CpaasCampaign)
class CpaasCampaignAdmin(admin.ModelAdmin):
    list_display = ("name", "mode", "campaign_key", "campaign_ref_id", "dni", "status", "created_at")
    list_filter = ("mode", "status")
    search_fields = ("name", "campaign_key", "campaign_ref_id")


@admin.register(CpaasApiLog)
class CpaasApiLogAdmin(admin.ModelAdmin):
    list_display = ("service", "endpoint", "http_status", "success", "is_mock", "created_at")
    list_filter = ("service", "success", "is_mock")


@admin.register(CpaasWebhookEvent)
class CpaasWebhookEventAdmin(admin.ModelAdmin):
    list_display = ("event_type", "source_ip", "received_at")


@admin.register(PendingCallRoute)
class PendingCallRouteAdmin(admin.ModelAdmin):
    list_display = ("id", "caller_number", "vmn", "b_party", "status", "call_id", "lead", "expires_at", "matched_at", "created_at")
    list_filter = ("status",)
    search_fields = ("caller_number", "vmn", "b_party", "call_id")
