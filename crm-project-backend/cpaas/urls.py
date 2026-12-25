from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    CpaasCallLogViewSet,
    CpaasConfigView,
    CtcCallConferenceView,
    CtcCallDisconnectionView,
    CtcHoldMusicUploadView,
    CtcHoldOrResumeView,
    CtcInitiateCallView,
    PendingCallRouteViewSet,
    RouteLookupView,
    RoutePrepareStatusView,
    RoutePrepareView,
)

router = DefaultRouter()
router.register(r"ctc/logs", CpaasCallLogViewSet, basename="cpaas-call-logs")
router.register(r"route/logs", PendingCallRouteViewSet, basename="cpaas-route-logs")

urlpatterns = [
    # Internal config read/update for Click-to-Call (CLI, VMN/DNI, Agent Numbers, Credentials)
    path("config/", CpaasConfigView.as_view(), name="cpaas-config"),

    # CTC API (Click-to-Call)
    path("ctc/initiate-call/", CtcInitiateCallView.as_view(), name="cpaas-ctc-initiate"),
    path("ctc/hold-music-upload/", CtcHoldMusicUploadView.as_view(), name="cpaas-ctc-hold-music"),
    path("ctc/hold-or-resume/", CtcHoldOrResumeView.as_view(), name="cpaas-ctc-hold-resume"),
    path("ctc/call-conference/", CtcCallConferenceView.as_view(), name="cpaas-ctc-conference"),
    path("ctc/call-disconnection/", CtcCallDisconnectionView.as_view(), name="cpaas-ctc-disconnect"),

    # VMN Outbound Call Patching & Route Lookup
    path("route/prepare/", RoutePrepareView.as_view(), name="cpaas-route-prepare"),
    path("route/status/<int:pk>/", RoutePrepareStatusView.as_view(), name="cpaas-route-status"),
    path("route/lookup", RouteLookupView.as_view(), name="cpaas-route-lookup"),
    path("route/lookup/", RouteLookupView.as_view(), name="cpaas-route-lookup-slash"),

    path("", include(router.urls)),
]

