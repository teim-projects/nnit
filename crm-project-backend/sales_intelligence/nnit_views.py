from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .crm_adapters.nnit import (
    get_nnit_lead_features,
)
from .lead_scoring.scoring_engine import score_leads
from .lead_scoring.scoring_report import create_scoring_report
from .recommendation_engine.engine import (
    recommend_leads,
    bucket_leads,
)
from .development_data.synthetic.model_training import (
    train_development_model,
)
from .development_data.synthetic.lead_conversion_training_data import (
    SYNTHETIC_LEAD_CONVERSION_DATA,
)
from .conversion_prediction.pipeline import (
    train_conversion_pipeline,
    predict_conversion_pipeline,
)


class LeadScoringView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        features = get_nnit_lead_features()
        model = train_development_model()
        scored = score_leads(features, model)

        report = create_scoring_report(scored)
        report["crm"] = "NNIT CRM"
        report["scoring_notice"] = (
            "Experimental Random Forest scores trained on synthetic "
            "development data and applied to NNIT leads. "
            "Not validated for production use."
        )
        return Response(report)


class LeadConversionView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        training_features = []
        training_outcomes = []

        for record in SYNTHETIC_LEAD_CONVERSION_DATA:
            training_features.append({
                key: value
                for key, value in record.items()
                if key != "converted"
            })
            training_outcomes.append({
                "converted": record["converted"]
            })

        model = train_conversion_pipeline(
            training_features,
            training_outcomes,
        )

        features = get_nnit_lead_features()
        predictions = predict_conversion_pipeline(
            model,
            features,
        )

        return Response({
            "crm": "NNIT CRM",
            "model": "Logistic Regression",
            "model_type": "development",
            "training_data": "synthetic",
            "production_ready": False,
            "prediction_notice": (
                "Experimental predictions trained on synthetic "
                "development data and applied to NNIT leads. "
                "Not validated for production use."
            ),
            "total_leads": len(predictions),
            "predictions": predictions,
        })


class LeadRecommendationsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        features = get_nnit_lead_features()
        model = train_development_model()
        scored = score_leads(features, model)

        recommendations = recommend_leads(scored)
        buckets = bucket_leads(recommendations)

        return Response({
            "crm": "NNIT CRM",
            "model": "Random Forest Classifier",
            "model_type": "development",
            "production_ready": False,
            "total_leads": len(recommendations),
            "buckets": buckets,
            "recommendations": recommendations,
        })

