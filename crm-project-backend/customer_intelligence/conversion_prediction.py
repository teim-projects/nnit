"""Rule-based Customer Intelligence scores for the NNIT CRM.

The current backup does not contain enough verified historical outcomes to
train or validate a predictive ML model. Scores in this module are transparent
operational readiness indicators, NOT calibrated conversion probabilities.
No database writes or synthetic training labels are created.
"""
from datetime import date

from django.db.models import Prefetch
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from lead_management.models import lead_management, LeadFollowUp
from quotation.models import Quotation, QuotationVersion


def _clean(value):
    return str(value).strip()[:160] if value is not None and str(value).strip() else ""


def _lead_activity(lead, today):
    followups = list(lead.followups.all())
    dated = [f for f in followups if f.followup_date]
    latest = max(dated, key=lambda f: (f.followup_date, f.created_at), default=None)
    positive = sum((f.client_response or "").lower() in {"positive", "very_positive"} for f in followups)
    negative = sum((f.client_response or "").lower() in {"negative", "very_negative", "no_response"} for f in followups)
    days_since = (today - latest.followup_date).days if latest else None
    return followups, latest, positive, negative, days_since


def _lead_readiness_score(lead, activity):
    followups, latest, positive, negative, days_since = activity
    # Engagement/readiness index, deliberately not represented as a probability.
    followup_points = min(len(followups) * 5, 20)
    positive_points = min(positive * 10, 25)
    recency_points = (20 if days_since is not None and days_since <= 7 else
                      15 if days_since is not None and days_since <= 14 else
                      8 if days_since is not None and days_since <= 30 else 0)
    qualification_points = 5 if lead.is_qualified else 0
    stage = _clean(latest.current_stage if latest else "").lower()
    stage_points = 10 if any(word in stage for word in ("proposal", "quotation", "negotiat")) else 0
    negative_penalty = min(negative * 5, 15)
    score = max(0, min(100, followup_points + positive_points + recency_points + qualification_points + stage_points - negative_penalty))
    reasons = []
    if followups:
        reasons.append(f"{len(followups)} follow-up(s) recorded")
    else:
        reasons.append("No follow-up recorded")
    if positive:
        reasons.append(f"{positive} positive customer response(s)")
    if negative:
        reasons.append(f"{negative} negative or no-response interaction(s)")
    if days_since is not None:
        reasons.append(f"Last recorded follow-up was {days_since} day(s) ago")
    else:
        reasons.append("No dated follow-up available")
    if lead.is_qualified:
        reasons.append("Lead marked qualified")
    if stage:
        reasons.append(f"Latest recorded stage: {stage}")
    return score, reasons


class LeadConversionPredictionView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        today = timezone.localdate()
        leads = list(
            lead_management.objects.select_related("customer")
            .prefetch_related(Prefetch("followups", queryset=LeadFollowUp.objects.order_by("followup_date", "created_at")))
            .order_by("-created_at")
        )
        results = []
        conflicts = 0
        for lead in leads:
            activity = _lead_activity(lead, today)
            score, reasons = _lead_readiness_score(lead, activity)
            status = (lead.status or "").lower()
            converted_flag = bool(lead.is_converted)
            conflict = (converted_flag and status == "close_loss") or (converted_flag and status in {"open", "in_process"}) or (not converted_flag and status == "close_win")
            conflicts += int(conflict)
            if converted_flag and status in {"close_loss", "open", "in_process"}:
                outcome = "Converted flag/status conflict"
            elif converted_flag:
                outcome = "Marked converted"
            elif status == "close_loss":
                outcome = "Closed lost"
            elif status == "close_win":
                outcome = "Won status; conversion flag conflict"
            else:
                outcome = "Open / not marked converted"
            score_band = "High engagement" if score >= 65 else "Medium engagement" if score >= 35 else "Low engagement"
            followups, latest, positive, negative, days_since = activity
            lead_date = lead.enquiry_date or lead.date or lead.created_at.date()
            results.append({
                "id": lead.id,
                "lead": lead.contact_person_name or lead.customer.name or f"Lead #{lead.id}",
                "customer": lead.customer.name,
                "source": lead.lead_source or "Not recorded",
                "segment": lead.lead_type or "Not recorded",
                "status": lead.status,
                "date": lead_date.isoformat() if lead_date else None,
                "is_converted": converted_flag,
                "converted_at": lead.converted_at.isoformat() if lead.converted_at else None,
                "readiness_score": score,
                "readiness_band": score_band,
                "score_type": "Rule-based engagement/readiness index; not a probability",
                "outcome_data_quality_warning": conflict,
                "reasons": reasons,
                "followup_count": len(followups),
                "positive_responses": positive,
                "negative_or_no_responses": negative,
                "days_since_last_followup": days_since,
            })
        converted = sum(bool(x["is_converted"]) for x in results)
        return Response({
            "algorithm": "Transparent rule-based lead engagement/readiness score",
            "model_status": "ML_not_recommended_yet",
            "model_status_reason": "Only 24 Close Win and 5 Close Loss status records are present; lead status also conflicts with is_converted for some records. No calibrated ML probability is returned.",
            "summary": {
                "total_leads": len(results),
                "marked_converted": converted,
                "not_marked_converted": len(results) - converted,
                "recorded_conversion_rate_percent": round(converted / len(results) * 100, 1) if results else 0,
                "status_flag_conflicts": conflicts,
                "high_engagement": sum(x["readiness_band"] == "High engagement" for x in results),
                "medium_engagement": sum(x["readiness_band"] == "Medium engagement" for x in results),
                "low_engagement": sum(x["readiness_band"] == "Low engagement" for x in results),
            },
            "score_explanation": {
                "followup_activity": "Up to 20 points",
                "positive_responses": "Up to 25 points",
                "followup_recency": "Up to 20 points",
                "qualification": "Up to 5 points",
                "proposal_or_negotiation_stage": "Up to 10 points",
                "negative_or_no_response_penalty": "Up to 15 points deducted",
                "note": "The score ranks recorded engagement signals; it is not the statistical probability of winning a lead.",
            },
            "results": results,
        })


class QuotationConversionPredictionView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        today = timezone.localdate()
        quotations = list(
            Quotation.objects.select_related("customer")
            .prefetch_related(
                Prefetch("versions", queryset=QuotationVersion.objects.order_by("-is_active", "-created_at")),
                "customer__leads__followups",
            ).order_by("-created_at")
        )
        results = []
        for quote in quotations:
            versions = list(quote.versions.all())
            active_version = next((v for v in versions if v.is_active), versions[0] if versions else None)
            quote_date = quote.created_at.date()
            eligible_leads = [
                lead for lead in quote.customer.leads.all()
                if (lead.enquiry_date or lead.date or lead.created_at.date()) <= quote_date
            ]
            eligible_leads.sort(
                key=lambda lead: (lead.enquiry_date or lead.date or lead.created_at.date(), lead.id),
                reverse=True,
            )
            lead = eligible_leads[0] if eligible_leads else None
            followups = list(lead.followups.all()) if lead else []
            dated_followups = [f for f in followups if f.followup_date]
            latest = max(dated_followups, key=lambda f: (f.followup_date, f.created_at), default=None)
            days_since = (today - latest.followup_date).days if latest else None
            amount = float((active_version.grand_total or active_version.total_amount or active_version.subtotal) if active_version else 0)
            followup_points = min(len(followups) * 5, 25)
            recency_points = (20 if days_since is not None and days_since <= 7 else
                              12 if days_since is not None and days_since <= 14 else
                              5 if days_since is not None and days_since <= 30 else 0)
            lead_points = 20 if lead and lead.status in {"in_process", "close_win"} else 10 if lead else 0
            version_points = 10 if len(versions) > 1 else 0
            positive = sum((f.client_response or "").lower() in {"positive", "very_positive"} for f in followups)
            negative = sum((f.client_response or "").lower() in {"negative", "very_negative", "no_response"} for f in followups)
            engagement_points = min(positive * 5, 15)
            penalty = min(negative * 5, 15)
            score = max(0, min(100, followup_points + recency_points + lead_points + version_points + engagement_points - penalty))
            if lead and lead.is_converted and lead.converted_at and lead.converted_at.date() >= quote_date:
                outcome = "Associated lead marked converted after quotation (proxy, not confirmed quote outcome)"
            elif lead and lead.status == "close_loss":
                outcome = "Associated lead currently marked close_loss (proxy, verify status)"
            else:
                outcome = "No verified quotation outcome"
            results.append({
                "id": quote.id,
                "quotation_no": quote.quotation_no,
                "customer": quote.customer.name,
                "date": quote_date.isoformat(),
                "age_days": max((today - quote_date).days, 0),
                "amount": round(amount, 2),
                "version_count": len(versions),
                "associated_lead_id": lead.id if lead else None,
                "associated_lead_status": lead.status if lead else None,
                "followup_count": len(followups),
                "days_since_last_followup": days_since,
                "readiness_score": score,
                "readiness_band": "High engagement" if score >= 65 else "Medium engagement" if score >= 35 else "Low engagement",
                "score_type": "Rule-based quotation follow-up/readiness index; not a conversion probability",
                "outcome_note": outcome,
                "recommended_action": "Contact customer and record outcome" if days_since is None or days_since > 14 else "Continue scheduled follow-up",
            })
        return Response({
            "algorithm": "Transparent rule-based quotation engagement/readiness score",
            "model_status": "ML_not_recommended_yet",
            "model_status_reason": "Only 9 quotations and 12 versions exist. There is no direct quotation-to-lead foreign key or verified quotation outcome field.",
            "summary": {
                "total_quotations": len(results),
                "total_quoted_value": round(sum(r["amount"] for r in results), 2),
                "high_engagement": sum(r["readiness_band"] == "High engagement" for r in results),
                "medium_engagement": sum(r["readiness_band"] == "Medium engagement" for r in results),
                "low_engagement": sum(r["readiness_band"] == "Low engagement" for r in results),
                "verified_quotation_outcomes": 0,
            },
            "limitations": [
                "Quotation value is pipeline value, not realized revenue.",
                "Quotation outcomes are not directly stored; lead association is inferred from the customer's latest lead on/before the quotation date.",
                "Scores are operational engagement indicators, not calibrated conversion probabilities.",
            ],
            "results": results,
        })
