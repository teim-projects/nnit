from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import (
    AMCContractViewSet,
    AMCServiceScheduleViewSet,
    AMCServiceVisitViewSet,
    AMCRenewalViewSet,
    AMCDashboardView,
    AMCCalendarEventsView,
    AMCTermsMasterViewSet,
    AMCContractTermsViewSet,
    amc_pdf_view,
)

router = DefaultRouter()
router.register(r'contracts', AMCContractViewSet, basename='amc-contract')
router.register(r'schedules', AMCServiceScheduleViewSet, basename='amc-schedule')
router.register(r'visits', AMCServiceVisitViewSet, basename='amc-visit')
router.register(r'renewals', AMCRenewalViewSet, basename='amc-renewal')
router.register(r'terms', AMCTermsMasterViewSet, basename='amc-terms-master')
router.register(r'amc-terms', AMCContractTermsViewSet, basename='amc-contract-terms')

urlpatterns = [
    path('contracts/<int:amc_id>/pdf/', amc_pdf_view, name='amc-contract-pdf'),
    path('dashboard/', AMCDashboardView.as_view(), name='amc-dashboard'),
    path('calendar-events/', AMCCalendarEventsView.as_view(), name='amc-calendar-events'),
    path('calendar/', AMCCalendarEventsView.as_view(), name='amc-calendar'),  # Alias for backward compatibility
] + router.urls
