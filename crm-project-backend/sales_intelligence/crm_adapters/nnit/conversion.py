from lead_management.models import lead_management


def get_nnit_conversion_outcomes():
    """
    Return actual NNIT conversion labels.

    is_converted is the outcome source. Status is not used
    to infer whether a lead converted.
    """
    leads = lead_management.objects.order_by("id").only(
        "id",
        "is_converted",
        "converted_at",
    )

    return [
        {
            "lead_id": lead.id,
            "converted": bool(lead.is_converted),
            "outcome_date": lead.converted_at,
        }
        for lead in leads
    ]
