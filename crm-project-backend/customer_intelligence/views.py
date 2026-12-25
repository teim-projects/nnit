
from collections import Counter
from decimal import Decimal
from django.db.models import Prefetch

from quotation.models import Quotation, QuotationVersion

from .rfm import calculate_rfm
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.authentication import JWTAuthentication

from api.permissions import HasModulePermission

from lead_management.models import Customer, lead_management, LeadFollowUp
from amc.models import AMCContract
from service_management.models import ServiceRequest

from .feature_engineering import build_customer_features
from .rule_segmentation import segment_customers
from .preprocessing import prepare_customer_features
from .segmentation import evaluate_kmeans, fit_kmeans
from .profiling import profile_clusters
from .comparison import compare_rule_and_ml_segments
from .recommendations import build_customer_recommendation


CLUSTER_FEATURES = [
    "lead_count",
    "active_leads",
    "converted_leads",
    "followup_count",
    "call_count",
    "email_count",
    "site_visit_count",
    "in_person_count",
]

N_CLUSTERS = 5

def build_quotation_rfm_data():
    """
    Build quotation-based RFM data.

    Recency:
        Latest eligible quotation date.

    Frequency:
        Number of distinct quotations with an active version.

    Monetary:
        Sum of the latest active version's grand_total
        for each eligible quotation.
    """

    quotations = Quotation.objects.select_related(
        "customer"
    ).prefetch_related(
        Prefetch(
            "versions",
            queryset=QuotationVersion.objects.filter(
                is_active=True
            ).order_by("-created_at", "-id"),
            to_attr="active_versions",
        )
    )

    transaction_features = {}
    customer_names = {}

    for quotation in quotations:
        active_versions = quotation.active_versions

        # Exclude quotations without an active version.
        if not active_versions:
            continue

        # First result is the latest active version.
        latest_version = active_versions[0]

        quotation_datetime = quotation.created_at

        if timezone.is_aware(quotation_datetime):
            quotation_date = timezone.localtime(
                quotation_datetime
            ).date()
        else:
            quotation_date = quotation_datetime.date()

        customer_id = quotation.customer_id

        if customer_id not in transaction_features:
            transaction_features[customer_id] = {
                "transaction_count": 0,
                "latest_quotation": None,
                "monetary": Decimal("0"),
            }

        customer_data = transaction_features[customer_id]

        # One count per quotation, not per version.
        customer_data["transaction_count"] += 1

        if (
            customer_data["latest_quotation"] is None
            or quotation_date > customer_data["latest_quotation"]
        ):
            customer_data["latest_quotation"] = quotation_date

        customer_data["monetary"] += Decimal(
            str(latest_version.grand_total or 0)
        )

        customer_names[customer_id] = quotation.customer.name

    rfm_results = calculate_rfm(
        transaction_features,
        timezone.localdate(),
    )

    rfm_customers = []

    for customer_id, metrics in rfm_results.items():
        rfm_customers.append({
            "customer_id": customer_id,
            "customer_name": customer_names.get(
                customer_id,
                "Unknown Customer",
            ),
            "recency": metrics["recency"],
            "frequency": metrics["frequency"],
            "monetary": float(metrics["monetary"]),
            "R": metrics["R"],
            "F": metrics["F"],
            "M": metrics["M"],
            "rfm_score": metrics["rfm_score"],
            "total_score": metrics["total_score"],
            "customer_value": metrics["customer_value"],
        })

    value_distribution = dict(
        Counter(
            customer["customer_value"]
            for customer in rfm_customers
        )
    )

    return {
        "label": "Quotation-Based RFM",
        "basis": "quotation_versions",
        "description": (
            "Customer value is estimated using quotation activity "
            "and quoted amounts. These amounts are not realized revenue."
        ),
        "total_eligible_customers": len(rfm_customers),
        "value_distribution": value_distribution,
        "customers": rfm_customers,
    }

def get_customer_intelligence_data():
    """Build customer features and reusable segmentation results."""

    features = build_customer_features()

    if not features:
        return {
            "features": [],
            "segmented": [],
            "cluster_results": None,
            "profiles": [],
            "comparison": [],
            "evaluations": [],
        }

    segmented = segment_customers(features)

    prepared = prepare_customer_features(
        segmented,
        feature_names=CLUSTER_FEATURES,
        log_transform_features=[],
    )

    X_scaled = prepared["X_scaled"]
    customer_count = len(segmented)

    if customer_count <= N_CLUSTERS:
        return {
            "features": features,
            "segmented": segmented,
            "cluster_results": None,
            "profiles": [],
            "comparison": [],
            "evaluations": [],
        }

    evaluations = evaluate_kmeans(
        X_scaled,
        k_range=range(2, min(7, customer_count)),
    )

    cluster_results = fit_kmeans(
        X_scaled,
        n_clusters=N_CLUSTERS,
    )

    labels = cluster_results["labels"]

    profiles = profile_clusters(
        segmented,
        labels,
        CLUSTER_FEATURES,
    )

    comparison = compare_rule_and_ml_segments(
        segmented,
        labels,
    )

    for index, customer in enumerate(segmented):
        customer["cluster"] = int(labels[index])

    return {
        "features": features,
        "segmented": segmented,
        "cluster_results": cluster_results,
        "profiles": profiles,
        "comparison": comparison,
        "evaluations": evaluations,
    }


class CustomerIntelligenceDashboardView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "customer_intelligence"

    def get(self, request):
        data = get_customer_intelligence_data()

        # Build quotation-based RFM analysis
        rfm_analysis = build_quotation_rfm_data()

        customers = data["segmented"]

        segment_counts = dict(
            Counter(customer["segment"] for customer in customers)
        )

        return Response({
            "total_customers": len(customers),
            "segment_distribution": segment_counts,
            "total_clusters": (
                data["cluster_results"]["n_clusters"]
                if data["cluster_results"] else 0
            ),
            "cluster_profiles": data["profiles"],
            "rule_ml_comparison": data["comparison"],
            "rfm_analysis": rfm_analysis,
        })


class CustomerIntelligenceCustomersView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "customer_intelligence"

    def get(self, request):
        data = get_customer_intelligence_data()

        customers = []

        for customer in data["segmented"]:
            customers.append({
                "customer_id": customer["customer_id"],
                "customer_name": customer["customer_name"],
                "segment": customer["segment"],
                "cluster": customer.get("cluster"),
                "lead_count": customer["lead_count"],
                "active_leads": customer["active_leads"],
                "converted_leads": customer["converted_leads"],
                "followup_count": customer["followup_count"],
                "call_count": customer["call_count"],
                "email_count": customer["email_count"],
                "site_visit_count": customer["site_visit_count"],
                "in_person_count": customer["in_person_count"],
            })

        return Response({
            "total": len(customers),
            "customers": customers,
        })


class CustomerIntelligenceClustersView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "customer_intelligence"

    def get(self, request):
        data = get_customer_intelligence_data()

        return Response({
            "total_clusters": (
                data["cluster_results"]["n_clusters"]
                if data["cluster_results"] else 0
            ),
            "evaluations": data["evaluations"],
            "profiles": data["profiles"],
            "comparison": data["comparison"],
        })


class CustomerIntelligenceRecommendationsView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "customer_intelligence"

    def get(self, request):
        recommendations = []

        customers = Customer.objects.prefetch_related(
            "leads__followups",
            "quotations__versions",
            "amc_contracts",
            "service_requests",
        )

        for customer in customers:
            leads = list(customer.leads.all())

            lead_data = [
                {
                    "id": lead.id,
                    "status": lead.status,
                }
                for lead in leads
            ]

            followup_data = [
                {
                    "id": followup.id,
                    "followup_status": followup.followup_status,
                    "followup_date": followup.followup_date,
                    "next_followup_date": followup.next_followup_date,
                }
                for lead in leads
                for followup in lead.followups.all()
            ]

            quotation_data = [
                {
                    "id": version.id,
                    "is_active": version.is_active,
                }
                for quotation in customer.quotations.all()
                for version in quotation.versions.all()
            ]

            amc_data = [
                {
                    "id": contract.id,
                    "status": contract.status,
                    "end_date": contract.end_date,
                }
                for contract in customer.amc_contracts.all()
            ]

            service_data = [
                {
                    "id": service.id,
                    "status": service.status,
                }
                for service in customer.service_requests.all()
            ]

            result = build_customer_recommendation(
                leads=lead_data,
                followups=followup_data,
                quotations=quotation_data,
                amc_contracts=amc_data,
                service_requests=service_data,
            )

            recommendations.append({
                "customer_id": customer.id,
                "customer_name": customer.name,
                **result,
            })

        return Response({
            "total_customers": len(recommendations),
            "recommendations": recommendations,
        })
