"""Reusable CRM-independent Lead Conversion Prediction Output Builder."""


def build_conversion_output(
    feature_records,
    probabilities,
    predictions,
):
    """
    Build standardized output using Logistic Regression results.

    conversion_probability: predicted probability from predict_proba().
    conversion_prediction: binary prediction from predict() (0 or 1).
    """

    if len(feature_records) != len(probabilities):
        raise ValueError(
            "Number of feature records must match "
            "number of probabilities."
        )

    if len(feature_records) != len(predictions):
        raise ValueError(
            "Number of feature records must match "
            "number of predictions."
        )

    output = []

    for index, record in enumerate(feature_records):
        output.append({
            "lead_id": record.get("lead_id"),
            "conversion_probability": round(
                float(probabilities[index]), 4
            ),
            "conversion_prediction": int(predictions[index]),
        })

    return output
