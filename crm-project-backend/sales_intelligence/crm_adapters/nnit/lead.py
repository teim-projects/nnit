from datetime import date, datetime

from django.utils import timezone

from lead_management.models import lead_management


SOURCE_QUALITY = {
    "reference": 1.0,
    "existing_customer": 1.0,
    "bni": 0.8,
    "indiamart": 0.7,
    "google_ads": 0.6,
    "other": 0.5,
}

# Terminal statuses are deliberately neutral to reduce
# the risk of encoding the conversion outcome in a feature.
STAGE_STRENGTH = {
    "in_process": 0.8,
    "open": 0.5,
    "close_win": 0.5,
    "closed": 0.5,
    "close_loss": 0.5,
}


def _as_date(value):
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    return None


def _days_since(value, today):
    activity_date = _as_date(value)
    if activity_date is None:
        return 0
    return max((today - activity_date).days, 0)


def _quotation_features(customer):
    quotations = getattr(customer, "quotations", None)

    if quotations is None:
        return False, 0.0

    has_quotation = False
    quote_value = 0.0

    for quotation in quotations.all():
        has_quotation = True

        for version in quotation.versions.filter(is_active=True):
            quote_value += float(version.grand_total or 0)

    return has_quotation, round(quote_value, 2)


def _latest_followup_activity(lead):
    latest = None

    for followup in lead.followups.all():
        activity_date = _as_date(followup.created_at)

        if activity_date and (
            latest is None or activity_date > latest
        ):
            latest = activity_date

    return latest


def get_nnit_lead_features():
    today = timezone.localdate()

    leads = (
        lead_management.objects
        .select_related("customer")
        .prefetch_related("followups", "customer__quotations__versions")
        .order_by("id")
    )

    records = []

    for lead in leads:
        followups = list(lead.followups.all())
        followup_count = len(followups)

        if followup_count >= 3:
            engagement_level = 1.0
        elif followup_count == 2:
            engagement_level = 0.7
        elif followup_count == 1:
            engagement_level = 0.4
        else:
            engagement_level = 0.0

        latest_activity = _latest_followup_activity(lead)

        if latest_activity is None:
            latest_activity = (
                _as_date(lead.created_at)
                or _as_date(lead.enquiry_date)
                or _as_date(lead.date)
            )

        lead_start_date = (
            _as_date(lead.enquiry_date)
            or _as_date(lead.date)
            or _as_date(lead.created_at)
        )

        has_quotation, quote_value = _quotation_features(
            lead.customer
        )

        source = str(lead.lead_source or "other").strip().lower()
        status = str(lead.status or "open").strip().lower()

        service_value = str(
            lead.is_service_lead or ""
        ).strip().lower()

        records.append({
            "lead_id": lead.id,
            "customer": str(lead.customer),
            "source_quality": SOURCE_QUALITY.get(source, 0.5),
            "stage_strength": STAGE_STRENGTH.get(status, 0.5),
            "followup_count": followup_count,
            "engagement_level": engagement_level,
            "has_quotation": int(has_quotation),
            "quote_value": quote_value,
            "activity_age_days": _days_since(latest_activity, today),
            "lead_age_days": _days_since(lead_start_date, today),
            "is_qualified": int(bool(lead.is_qualified)),
            "is_service_lead": int(service_value in {
                "service", "both", "yes", "true", "1"
            }),
            "lead_type": str(lead.lead_type or "unknown"),
        })

    return records
