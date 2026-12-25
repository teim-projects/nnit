from django.urls import path

from .views import (
    CustomerIntelligenceDashboardView,
    CustomerIntelligenceCustomersView,
    CustomerIntelligenceClustersView,
    CustomerIntelligenceRecommendationsView,
    OverviewView,
    CLVView,
    RuleChurnView,
    ChurnPredictionReadinessView,
)

from .conversion_prediction import (
    LeadConversionPredictionView,
    QuotationConversionPredictionView,
)

urlpatterns = [
    # Customer Intelligence dashboard and operational APIs
    path("dashboard/", CustomerIntelligenceDashboardView.as_view(), name="ci-dashboard"),
    path("customers/", CustomerIntelligenceCustomersView.as_view(), name="ci-customers"),
    path("clusters/", CustomerIntelligenceClustersView.as_view(), name="ci-clusters"),
    path("recommendations/", CustomerIntelligenceRecommendationsView.as_view(), name="ci-recommendations"),

    # AI Analytics APIs
    path("overview/", OverviewView.as_view(), name="ci-overview"),
    path("clv/", CLVView.as_view(), name="ci-clv"),
    path("churn/rules/", RuleChurnView.as_view(), name="ci-rule-churn"),
    path("churn/prediction/", ChurnPredictionReadinessView.as_view(), name="ci-churn-prediction"),
    path("lead-conversion/", LeadConversionPredictionView.as_view(), name="ci-lead-conversion"),
    path("quotation-conversion/", QuotationConversionPredictionView.as_view(), name="ci-quotation-conversion"),
]