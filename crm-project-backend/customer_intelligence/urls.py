
from django.urls import path

from .views import (
    CustomerIntelligenceDashboardView,
    CustomerIntelligenceCustomersView,
    CustomerIntelligenceClustersView,
    CustomerIntelligenceRecommendationsView,
)

urlpatterns = [
    path("dashboard/", CustomerIntelligenceDashboardView.as_view(), name="ci-dashboard"),
    path("customers/", CustomerIntelligenceCustomersView.as_view(), name="ci-customers"),
    path("clusters/", CustomerIntelligenceClustersView.as_view(), name="ci-clusters"),
    path("recommendations/", CustomerIntelligenceRecommendationsView.as_view(), name="ci-recommendations"),
]
