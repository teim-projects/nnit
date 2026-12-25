
from collections import Counter

from django.utils import timezone

from lead_management.models import (
    Customer,
    LeadFollowUp,
)


ACTIVE_LEAD_STATUSES = {"open", "in_process"}


def build_customer_features():
    """
    Build customer-level behavioral and operational features
    using NNIT CRM models.

    Historical engagement includes only completed follow-ups
    dated on or before the analysis date.

    Quotation values, AMC contract values and service costs
    are deliberately not treated as realized revenue.
    """

    today = timezone.localdate()
    customer_features = []

    customers = Customer.objects.prefetch_related(
        "leads__followups",
        "quotations",
        "amc_contracts",
        "service_requests",
    )

    for customer in customers:
        leads = list(customer.leads.all())

        lead_count = len(leads)

        active_leads = [
            lead for lead in leads
            if lead.status in ACTIVE_LEAD_STATUSES
        ]

        converted_leads = [
            lead for lead in leads
            if lead.is_converted
        ]

        qualified_leads = [
            lead for lead in leads
            if lead.is_qualified
        ]

        completed_followups = []

        for lead in leads:
            for followup in lead.followups.all():
                if (
                    followup.followup_status == "completed"
                    and followup.followup_date <= today
                ):
                    completed_followups.append(followup)

        interaction_counts = Counter(
            followup.interaction_type
            for followup in completed_followups
        )

        followup_dates = [
            followup.followup_date
            for followup in completed_followups
        ]

        latest_followup = (
            max(followup_dates) if followup_dates else None
        )

        quotations = list(customer.quotations.all())
        amc_contracts = list(customer.amc_contracts.all())
        service_requests = list(customer.service_requests.all())

        amc_status_counts = Counter(
            contract.status for contract in amc_contracts
        )

        service_status_counts = Counter(
            service.status for service in service_requests
        )

        active_amc_contracts = [
            contract for contract in amc_contracts
            if contract.status == "active"
        ]

        unassigned_services = [
            service for service in service_requests
            if service.status == "unassigned"
        ]

        customer_features.append({
            "customer_id": customer.id,
            "customer_name": customer.name,

            # Lead features
            "lead_count": lead_count,
            "active_leads": len(active_leads),
            "converted_leads": len(converted_leads),
            "qualified_leads": len(qualified_leads),

            # Engagement features
            "followup_count": len(completed_followups),
            "latest_followup": latest_followup,
            "call_count": interaction_counts.get("call", 0),
            "email_count": interaction_counts.get("email", 0),
            "whatsapp_count": interaction_counts.get("whatsapp", 0),
            "site_visit_count": interaction_counts.get("site_visit", 0),
            "in_person_count": interaction_counts.get("in_person", 0),

            # Business activity features
            "quotation_count": len(quotations),
            "amc_contract_count": len(amc_contracts),
            "active_amc_count": len(active_amc_contracts),
            "service_request_count": len(service_requests),
            "unassigned_service_count": len(unassigned_services),

            # Status distributions
            "amc_status_counts": dict(amc_status_counts),
            "service_status_counts": dict(service_status_counts),
        })

    return customer_features
