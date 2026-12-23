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
)

router = DefaultRouter()
router.register(r"ctc/logs", CpaasCallLogViewSet, basename="cpaas-call-logs")

urlpatterns = [
    # Internal config read/update for Click-to-Call (CLI, Agent Numbers, Credentials)
    path("config/", CpaasConfigView.as_view(), name="cpaas-config"),

    # CTC API (Click-to-Call)
    path("ctc/initiate-call/", CtcInitiateCallView.as_view(), name="cpaas-ctc-initiate"),
    path("ctc/hold-music-upload/", CtcHoldMusicUploadView.as_view(), name="cpaas-ctc-hold-music"),
    path("ctc/hold-or-resume/", CtcHoldOrResumeView.as_view(), name="cpaas-ctc-hold-resume"),
    path("ctc/call-conference/", CtcCallConferenceView.as_view(), name="cpaas-ctc-conference"),
    path("ctc/call-disconnection/", CtcCallDisconnectionView.as_view(), name="cpaas-ctc-disconnect"),

    path("", include(router.urls)),
]
