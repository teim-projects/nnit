from collections import defaultdict
from datetime import date, timedelta
from statistics import median

from django.conf import settings
from django.db.models import Count, Max, Sum
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from lead_management.models import Customer, lead_management, LeadFollowUp
from amc.models import AMCContract, AMCCycle, AMCServiceVisit, AMCRenewal
from service_management.models import ServiceRequest
from quotation.models import Quotation


def _money(value):
    return round(float(value or 0), 2)


def _activity_index():
    """Build customer-level activity from real CRM event dates; no writes are performed."""
    events = defaultdict(list)
    followup_counts = defaultdict(int)
    negative_followups = defaultdict(int)
    overdue_followups = defaultdict(int)

    for row in LeadFollowUp.objects.values(
        'lead__customer_id', 'followup_date', 'client_response', 'next_followup_date'
    ).iterator():
        cid = row['lead__customer_id']
        if not cid:
            continue
        if row['followup_date']:
            events[cid].append(row['followup_date'])
        followup_counts[cid] += 1
        if (row.get('client_response') or '').lower() in {'negative', 'very_negative'}:
            negative_followups[cid] += 1
        if row.get('next_followup_date') and row['next_followup_date'] < timezone.localdate():
            overdue_followups[cid] += 1

    for row in ServiceRequest.objects.values('customer_id', 'created_at', 'completion_date').iterator():
        cid = row['customer_id']
        if row['created_at']:
            events[cid].append(row['created_at'].date())
        if row['completion_date']:
            events[cid].append(row['completion_date'].date())

    for row in AMCContract.objects.values('customer_id', 'created_at', 'start_date', 'end_date').iterator():
        cid = row['customer_id']
        if row['created_at']:
            events[cid].append(row['created_at'].date())
        if row['start_date']:
            events[cid].append(row['start_date'])
        if row['end_date'] and row['end_date'] <= timezone.localdate():
            events[cid].append(row['end_date'])

    return events, followup_counts, negative_followups, overdue_followups


def _expected_intervals(events_by_customer):
    gaps = []
    per_customer = {}
    for cid, dates in events_by_customer.items():
        ordered = sorted(set(dates))
        customer_gaps = [(ordered[i] - ordered[i - 1]).days for i in range(1, len(ordered))]
        customer_gaps = [g for g in customer_gaps if g > 0]
        if customer_gaps:
            per_customer[cid] = median(customer_gaps)
            gaps.extend(customer_gaps)
    cohort = median(gaps) if gaps else None
    return per_customer, cohort


class OverviewView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({
            'customers': Customer.objects.count(),
            'amc_contracts': AMCContract.objects.count(),
            'amc_cycles': AMCCycle.objects.count(),
            'amc_renewals': AMCRenewal.objects.count(),
            'amc_service_visits': AMCServiceVisit.objects.count(),
            'service_requests': ServiceRequest.objects.count(),
            'lead_followups': LeadFollowUp.objects.count(),
            'quotations': Quotation.objects.count(),
            'quotation_values_are_not_treated_as_realized_revenue': True,
        })


class CLVView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Baseline CLV from AMC contracted value only. Quotes/service costs are not revenue."""
        margin = float(getattr(settings, 'CUSTOMER_INTELLIGENCE_GROSS_MARGIN', 0.30))
        contracts = AMCContract.objects.select_related('customer').prefetch_related('cycles').order_by('customer_id', '-created_at')
        by_customer = {}
        for contract in contracts:
            row = by_customer.setdefault(contract.customer_id, {
                'customer_id': contract.customer_id,
                'customer_name': contract.customer.name,
                'annual_values': [], 'frequencies': [], 'durations': [], 'contract_count': 0,
                'revenue_source': 'AMC annual contract value (contracted, not verified collected revenue)',
            })
            annual = _money(contract.annual_value)
            if annual > 0:
                row['annual_values'].append(annual)
            freq = (contract.payment_frequency or '').lower()
            frequency_map = {'monthly': 12, 'quarterly': 4, 'half_yearly': 2, 'annual': 1}
            if freq in frequency_map:
                row['frequencies'].append(frequency_map[freq])
            starts = [c.start_date for c in contract.cycles.all() if c.start_date]
            ends = [c.end_date for c in contract.cycles.all() if c.end_date]
            start = min(starts) if starts else contract.start_date
            end = max(ends) if ends else contract.end_date
            if start and end and end >= start:
                row['durations'].append(max((end - start).days / 365.25, 1 / 12))
            row['contract_count'] += 1

        results = []
        for row in by_customer.values():
            if not row['annual_values'] or not row['frequencies'] or not row['durations']:
                continue
            annual_value = sum(row['annual_values']) / len(row['annual_values'])
            purchase_frequency = sum(row['frequencies']) / len(row['frequencies'])
            atv = annual_value / purchase_frequency
            duration = sum(row['durations']) / len(row['durations'])
            # Apply the requested baseline formula: per-payment ATV × annual payment frequency × duration × margin.
            clv = atv * purchase_frequency * duration * margin
            results.append({
                'customer_id': row['customer_id'], 'customer_name': row['customer_name'],
                'average_transaction_value': round(atv, 2),
                'expected_payment_frequency_per_year': round(purchase_frequency, 2),
                'expected_relationship_duration_years': round(duration, 2),
                'gross_margin_percent': round(margin * 100, 2),
                'gross_margin_is_assumption': True,
                'clv': round(clv, 2), 'contract_count': row['contract_count'],
                'value_band': 'Provisional' if len(by_customer) < 5 else None,
                'data_basis': row['revenue_source'],
            })
        # Percentile bands are only meaningful with a minimally-sized cohort.
        if len(results) >= 5:
            vals = sorted(x['clv'] for x in results)
            for x in results:
                rank = sum(v <= x['clv'] for v in vals) / len(vals)
                x['value_band'] = 'High' if rank > .75 else ('Medium' if rank > .35 else 'Low')
        results.sort(key=lambda x: x['clv'], reverse=True)
        return Response({
            'algorithm': 'Baseline CLV = average transaction value × expected purchase frequency × expected relationship duration × gross margin',
            'gross_margin_percent': round(margin * 100, 2),
            'gross_margin_note': 'Configured assumption; replace with verified margin data when available.',
            'frequency_note': 'Payment frequency is used as a proxy for purchase frequency because invoice-level purchase history is not present in this backup.',
            'customers_with_calculable_clv': len(results),
            'customers_without_sufficient_transaction_data': max(Customer.objects.count() - len(results), 0),
            'value_bands_note': 'Bands are provisional when fewer than five customers have calculable CLV.',
            'results': results,
        })


class RuleChurnView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        today = timezone.localdate()
        # Only established customers participate in churn-risk scoring.
        customers = list(
            Customer.objects.filter(is_lead_only=False).order_by('id')
        )
        # Keep prospects visible, but do not assign them customer churn scores.
        lead_only_customers = list(
            Customer.objects.filter(is_lead_only=True)
            .values('id', 'name')
            .order_by('id')
        )
        events, followups, negative, overdue = _activity_index()
        per_customer, cohort_interval = _expected_intervals(events)
        recent_start = today - timedelta(days=90)
        previous_start = today - timedelta(days=180)
        results = []
        for customer in customers:
            dates = sorted(set(events.get(customer.id, [])))
            last_activity = dates[-1] if dates else None
            recency = (today - last_activity).days if last_activity else None
            expected = per_customer.get(customer.id) or cohort_interval
            reasons, components = [], {}

            # Recency is relative to observed customer cadence, with cohort cadence only as fallback.
            if recency is None:
                recency_score = None
                reasons.append('No recorded customer activity; insufficient evidence to infer churn risk')
            elif expected and expected > 0:
                ratio = recency / expected
                recency_score = 0 if ratio <= 1.25 else (10 if ratio <= 2 else (20 if ratio <= 3 else 30))
                if recency_score:
                    reasons.append(f'No activity for {recency} days versus expected interval of about {round(expected)} days')
            else:
                recency_score = 0
                reasons.append('Insufficient activity history to establish an expected cadence')
            components['recency'] = {'score': recency_score, 'max_score': 30, 'days_since_activity': recency, 'expected_interval_days': round(expected, 1) if expected else None}

            recent_count = sum(1 for d in dates if d >= recent_start)
            previous_count = sum(1 for d in dates if previous_start <= d < recent_start)
            if previous_count >= 2:
                drop = max(0, (previous_count - recent_count) / previous_count)
                frequency_score = round(20 * min(drop, 1), 1)
                if frequency_score >= 5:
                    reasons.append('Customer activity frequency has declined versus the previous 90 days')
            else:
                frequency_score = None
            components['frequency'] = {'score': frequency_score, 'max_score': 20, 'recent_90_day_events': recent_count, 'previous_90_day_events': previous_count}

            # Revenue trend is deliberately unavailable: this backup has no invoice ledger and one AMC contract only.
            components['revenue_trend'] = {'score': None, 'max_score': 15, 'available': False, 'reason': 'Insufficient historical realized-revenue records'}

            fcount = followups.get(customer.id, 0)
            neg_count = negative.get(customer.id, 0)
            overdue_count = overdue.get(customer.id, 0)
            engagement_score = min(15, neg_count * 5)
            followup_score = min(10, overdue_count * 2)
            if neg_count:
                reasons.append(f'{neg_count} negative customer response(s) recorded')
            if overdue_count:
                reasons.append(f'{overdue_count} follow-up commitment(s) are overdue')
            components['engagement'] = {'score': engagement_score, 'max_score': 15, 'negative_responses': neg_count}
            components['follow_up_activity'] = {'score': followup_score, 'max_score': 10, 'followups_recorded': fcount, 'overdue_next_followups': overdue_count}

            tenure = max((today - customer.created_at.date()).days, 0) if customer.created_at else None
            tenure_score = 5 if tenure is not None and tenure < 60 and len(dates) == 0 else 0
            if tenure_score:
                reasons.append('New customer with no recorded engagement yet')
            components['tenure'] = {'score': tenure_score, 'max_score': 5, 'tenure_days': tenure}

            available_max = sum(v['max_score'] for v in components.values() if v['score'] is not None)
            raw_score = sum(v['score'] or 0 for v in components.values() if v['score'] is not None)
            if not dates or not expected:
                score = None
                risk = 'Insufficient Data'
            else:
                score = round((raw_score / available_max) * 100) if available_max else 0
                risk = 'High' if score >= 65 else ('Medium' if score >= 35 else 'Low')
            results.append({
                'customer_id': customer.id, 'customer_name': customer.name,
                'is_lead_only': customer.is_lead_only,
                'risk_score': score, 'risk_classification': risk,
                'last_activity_date': last_activity.isoformat() if last_activity else None,
                'reasons': reasons or ['No material churn-risk signals detected in available records'],
                'features': components,
                'data_quality': 'limited' if not expected or not dates else 'activity_observed',
            })
        results.sort(
            key=lambda x: (
                x['risk_score'] is not None,
                x['risk_score'] if x['risk_score'] is not None else -1,
                x['customer_name'] or '',
            ),
            reverse=True,
        )
        return Response({
            'algorithm': 'Cadence-relative rule-based churn risk; available feature weights are normalized when data is missing.',
            'customer_count': len(results),
            'existing_customer_count': len(results),
            'lead_only_count': len(lead_only_customers),
            'lead_only_customers': lead_only_customers,
            'risk_counts': {k: sum(1 for x in results if x['risk_classification'] == k) for k in ['High', 'Medium', 'Low', 'Insufficient Data']},
            'feature_availability': {'recency': True, 'frequency': True, 'revenue_trend': False, 'engagement': True, 'follow_up_activity': True, 'tenure': True},
            'limitations': ['Revenue trend is not scored because there is no invoice ledger and only one AMC contract.', 'Customers with sparse activity have lower-confidence cadence estimates.', 'Lead-only customers are excluded from churn scoring and reported separately as prospects.', 'Activity cadence uses follow-ups, service requests and AMC contract dates; quotation creation is excluded.'],
            'results': results,
        })


class ChurnPredictionReadinessView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        renewal_count = AMCRenewal.objects.count()
        contract_count = AMCContract.objects.count()
        # Lead won/lost is a sales opportunity outcome, not a customer churn label.
        return Response({
            'model': 'Logistic Regression',
            'status': 'not_trainable_with_current_verified_data',
            'training_available': False,
            'verified_churn_labels': 0,
            'amc_renewal_records': renewal_count,
            'amc_contract_records': contract_count,
            'reason': 'The current NNIT backup has no historical AMC renewal rows and only one AMC contract. Lead close-win/close-loss outcomes describe opportunity conversion, not customer churn, so they must not be relabelled as churn.',
            'required_next_data': ['Historical customer-level churn/retained outcome with observation date', 'Multiple dated customer transactions or contract renewals', 'Features captured before the churn outcome window'],
            'candidate_features': ['recency_days', 'frequency_90d', 'revenue_trend', 'engagement_count_90d', 'followup_count_90d', 'tenure_days'],
            'evaluation_plan': ['Chronological train/test split', 'Precision', 'Recall', 'F1-score', 'ROC-AUC'],
            'no_synthetic_labels_created': True,
        })
