from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    C2CStreamingControlView,
    C2CStreamingSettingsView,
    CpaasApiLogViewSet,
    CpaasAuthTestView,
    CpaasCallLogViewSet,
    CpaasCampaignViewSet,
    CpaasConfigView,
    CpaasWebhookEventViewSet,
    CtcCallConferenceView,
    CtcCallDisconnectionView,
    CtcHoldMusicUploadView,
    CtcHoldOrResumeView,
    CtcInitiateCallView,
    LoadSchemaVariablesView,
    ObdActiveDniListView,
    ObdApiCampaignBaseLoadView,
    ObdCampaignBaseLoadView,
    ObdCampaignStatusView,
    ObdCreateCampaignWithFlowView,
    ObdCreateCampaignWithoutFlowView,
    ObdDynamicDataIngestionView,
    ObdDynamicEncryptedIngestionView,
    ObdInstantDataIngestionView,
    ObdModifyCampaignView,
    ObdPingbackWebhookView,
    ObdSampleBaseHeadsView,
    ObdStartOrStopCampaignView,
    ObdStaticDataIngestionView,
    ObdStaticEncryptedIngestionView,
    ObdVoiceUploadDynamicView,
    PullReportByTimestampView,
    PullReportView,
    SchemaDataView,
    StreamingStartView,
    StreamingStopView,
)

router = DefaultRouter()
router.register(r"ctc/logs", CpaasCallLogViewSet, basename="cpaas-call-logs")
router.register(r"obd/campaigns", CpaasCampaignViewSet, basename="cpaas-campaigns")
router.register(r"logs", CpaasApiLogViewSet, basename="cpaas-api-logs")
router.register(r"webhooks/events", CpaasWebhookEventViewSet, basename="cpaas-webhook-events")

urlpatterns = [
    # Configuration & Auth
    path("config/", CpaasConfigView.as_view(), name="cpaas-config"),
    path("auth/<str:service>/", CpaasAuthTestView.as_view(), name="cpaas-auth"),

    # 1. CTC API (Click-to-Call)
    path("ctc/auth-token/", CpaasAuthTestView.as_view(), {"service": "ctc"}, name="cpaas-ctc-auth"),
    path("ctc/initiate-call/", CtcInitiateCallView.as_view(), name="cpaas-ctc-initiate"),
    path("ctc/hold-music-upload/", CtcHoldMusicUploadView.as_view(), name="cpaas-ctc-hold-music"),
    path("ctc/hold-or-resume/", CtcHoldOrResumeView.as_view(), name="cpaas-ctc-hold-resume"),
    path("ctc/call-conference/", CtcCallConferenceView.as_view(), name="cpaas-ctc-conference"),
    path("ctc/call-disconnection/", CtcCallDisconnectionView.as_view(), name="cpaas-ctc-disconnect"),

    # 2 & 3. OBD Campaign API (With Flow & Without Flow)
    path("obd/auth-token/", CpaasAuthTestView.as_view(), {"service": "obd"}, name="cpaas-obd-auth"),
    path("obd/create-campaign/", ObdCreateCampaignWithFlowView.as_view(), name="cpaas-obd-create-flow"),
    path("obd/create-obd-campaign/", ObdCreateCampaignWithoutFlowView.as_view(), name="cpaas-obd-create-noflow"),
    path("obd/voice-upload-dynamic/", ObdVoiceUploadDynamicView.as_view(), name="cpaas-obd-voice-upload"),
    path("obd/sample-base-heads/", ObdSampleBaseHeadsView.as_view(), name="cpaas-obd-sample-heads"),
    path("obd/campaign-base-load/", ObdCampaignBaseLoadView.as_view(), name="cpaas-obd-base-load"),
    path("obd/api-campaign-base-load/", ObdApiCampaignBaseLoadView.as_view(), name="cpaas-obd-api-base-load"),
    path("obd/active-dni-list/", ObdActiveDniListView.as_view(), name="cpaas-obd-active-dni"),
    path("obd/campaign-status/", ObdCampaignStatusView.as_view(), name="cpaas-obd-status"),
    path("obd/static-data-ingestion/", ObdStaticDataIngestionView.as_view(), name="cpaas-obd-static-json"),
    path("obd/static-base-encrypted/", ObdStaticEncryptedIngestionView.as_view(), name="cpaas-obd-static-enc"),
    path("obd/dynamic-data-ingestion/", ObdDynamicDataIngestionView.as_view(), name="cpaas-obd-dynamic-json"),
    path("obd/dynamic-base-encrypted/", ObdDynamicEncryptedIngestionView.as_view(), name="cpaas-obd-dynamic-enc"),
    path("obd/instant-data-ingestion/", ObdInstantDataIngestionView.as_view(), name="cpaas-obd-instant-json"),
    path("obd/modify-campaign/", ObdModifyCampaignView.as_view(), name="cpaas-obd-modify"),
    path("obd/start-or-stop/", ObdStartOrStopCampaignView.as_view(), name="cpaas-obd-start-stop"),

    # 4. Schema API
    path("schema/auth-token/", CpaasAuthTestView.as_view(), {"service": "schema"}, name="cpaas-schema-auth"),
    path("schema/data/", SchemaDataView.as_view(), name="cpaas-schema-data"),
    path("schema/load-variables/", LoadSchemaVariablesView.as_view(), name="cpaas-schema-load"),

    # 5. Pull Report API
    path("reports/auth-token/", CpaasAuthTestView.as_view(), {"service": "report"}, name="cpaas-report-auth"),
    path("reports/pull/", PullReportView.as_view(), name="cpaas-report-pull"),
    path("reports/pull-by-timestamp/", PullReportByTimestampView.as_view(), name="cpaas-report-pull-ts"),

    # 6. Streaming API
    path("streaming/request-token/", CpaasAuthTestView.as_view(), {"service": "streaming"}, name="cpaas-streaming-auth"),
    path("streaming/start/", StreamingStartView.as_view(), name="cpaas-streaming-start"),
    path("streaming/stop/", StreamingStopView.as_view(), name="cpaas-streaming-stop"),
    path("streaming/c2c-settings/", C2CStreamingSettingsView.as_view(), name="cpaas-streaming-c2c-settings"),
    path("streaming/c2c-control/", C2CStreamingControlView.as_view(), name="cpaas-streaming-c2c-control"),

    # Public OBD Pingback Webhook
    path("webhooks/obd-pingback/", ObdPingbackWebhookView.as_view(), name="cpaas-obd-pingback"),

    path("", include(router.urls)),
]
