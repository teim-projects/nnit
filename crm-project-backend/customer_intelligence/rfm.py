from math import ceil


def _assign_quintile_scores(customers, metric, reverse=False):
    """
    Assign scores from 1 to 5 using quintile ranking.
    """
    ordered = sorted(
        customers.items(),
        key=lambda item: (item[1][metric], item[0]),
        reverse=reverse,
    )

    total = len(ordered)

    for position, (customer_id, data) in enumerate(ordered, start=1):
        data[metric[0].upper()] = min(5, ceil(position * 5 / total))


def calculate_rfm(transaction_features, analysis_date):
    rfm_customers = {}

    for customer_id, data in transaction_features.items():
        transaction_count = int(data.get("transaction_count", 0) or 0)
        latest_quotation = data.get("latest_quotation")
        monetary = float(data.get("monetary", 0) or 0)

        if transaction_count <= 0 or not latest_quotation:
            continue

        rfm_customers[customer_id] = {
            "recency": max(
                0,
                (analysis_date - latest_quotation).days
            ),
            "frequency": transaction_count,
            "monetary": monetary,
        }

    if not rfm_customers:
        return {}

    # Recent quotations receive higher R scores.
    _assign_quintile_scores(
        rfm_customers,
        "recency",
        reverse=True,
    )

    # Higher frequency receives higher F scores.
    _assign_quintile_scores(
        rfm_customers,
        "frequency",
    )

    # Higher quoted amounts receive higher M scores.
    _assign_quintile_scores(
        rfm_customers,
        "monetary",
    )

    for data in rfm_customers.values():
        data["rfm_score"] = (
            f'{data["R"]}{data["F"]}{data["M"]}'
        )

        total_score = data["R"] + data["F"] + data["M"]
        data["total_score"] = total_score

        if total_score >= 12:
            data["customer_value"] = "High Value"
        elif total_score >= 9:
            data["customer_value"] = "Medium Value"
        else:
            data["customer_value"] = "Low Value"

    return rfm_customers