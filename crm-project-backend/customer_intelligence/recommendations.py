
from django.utils import timezone


def build_customer_recommendation(
    leads,
    transaction_count=0,
    followups=None,
    quotations=None,
    amc_contracts=None,
    service_requests=None,
):
    """
    Generate transparent, rule-based NNIT CRM recommendations.

    Uses actual CRM operational records.
    Does not infer customer satisfaction, sentiment or revenue.
    """

    today = timezone.localdate()

    followups = followups or []
    quotations = quotations or []
    amc_contracts = amc_contracts or []
    service_requests = service_requests or []

    active_leads = [
        lead for lead in leads
        if lead.get("status") in ("open", "in_process")
    ]

    scheduled_followups = [
        item for item in followups
        if item.get("followup_status") == "completed"
        and item.get("next_followup_date")
    ]

    overdue_followups = [
        item for item in scheduled_followups
        if item["next_followup_date"] < today
    ]

    if overdue_followups:
        item = min(
            overdue_followups,
            key=lambda x: x["next_followup_date"],
        )

        return {
            "recommended_action": "Review overdue scheduled follow-up",
            "recommendation_reason": (
                f"Follow-up #{item['id']} has a scheduled next "
                f"follow-up date of {item['next_followup_date']}. "
                "Verify whether contact is still required."
            ),
            "priority": "High",
        }

    unassigned_services = [
        service for service in service_requests
        if service.get("status") == "unassigned"
    ]

    if unassigned_services:
        service = unassigned_services[0]

        return {
            "recommended_action": "Assign service request",
            "recommendation_reason": (
                f"Service request #{service['id']} is currently "
                "unassigned. Allocate it to an appropriate technician."
            ),
            "priority": "High",
        }

    due_today = [
        item for item in scheduled_followups
        if item["next_followup_date"] == today
    ]

    if due_today:
        item = due_today[0]

        return {
            "recommended_action": "Complete scheduled follow-up",
            "recommendation_reason": (
                f"Follow-up #{item['id']} has a scheduled "
                f"next follow-up date of {today}."
            ),
            "priority": "Medium",
        }

    upcoming_followups = [
        item for item in scheduled_followups
        if today < item["next_followup_date"]
        <= today.replace(day=today.day)
    ]

    # Upcoming follow-up dates are evaluated separately below.
    # This avoids treating future dates as overdue.

    upcoming_followups = [
        item for item in scheduled_followups
        if today < item["next_followup_date"]
    ]

    if upcoming_followups:
        item = min(
            upcoming_followups,
            key=lambda x: x["next_followup_date"],
        )

        return {
            "recommended_action": "Prepare upcoming follow-up",
            "recommendation_reason": (
                f"Follow-up #{item['id']} is scheduled for "
                f"{item['next_followup_date']}."
            ),
            "priority": "Medium",
        }

    active_quotations = [
        quotation for quotation in quotations
        if quotation.get("is_active")
    ]

    if active_quotations:
        quotation = active_quotations[0]

        return {
            "recommended_action": "Review active quotation",
            "recommendation_reason": (
                f"Quotation version #{quotation['id']} is marked "
                "active. Review its current status and next steps."
            ),
            "priority": "Medium",
        }

    for contract in amc_contracts:
        end_date = contract.get("end_date")

        if (
            contract.get("status") == "active"
            and end_date
            and today < end_date
            and (end_date - today).days <= 60
        ):
            return {
                "recommended_action": "Review upcoming AMC expiry",
                "recommendation_reason": (
                    f"AMC contract #{contract['id']} expires "
                    f"on {end_date}."
                ),
                "priority": "Medium",
            }

    if active_leads:
        lead = active_leads[0]

        return {
            "recommended_action": "Review active lead progress",
            "recommendation_reason": (
                f"Lead #{lead['id']} is currently "
                f"{lead['status']}. Review its progress and next steps."
            ),
            "priority": "Low",
        }

    if leads:
        return {
            "recommended_action": "Review completed lead history",
            "recommendation_reason": (
                "No active leads were found. Review previous "
                "lead activity before initiating further contact."
            ),
            "priority": "Low",
        }

    return {
        "recommended_action": "Assess customer requirements",
        "recommendation_reason": (
            "No lead history or current actionable CRM activity "
            "was found."
        ),
        "priority": "Low",
    }
