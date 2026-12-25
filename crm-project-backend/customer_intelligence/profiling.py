def _classify_cluster(profile):
    """
    Assign a behaviour-based name and recommendation.
    Classification uses cluster averages, never the cluster ID.
    """

    leads = profile.get("avg_lead_count", 0)
    active_leads = profile.get("avg_active_leads", 0)
    converted_leads = profile.get("avg_converted_leads", 0)
    followups = profile.get("avg_followup_count", 0)
    calls = profile.get("avg_call_count", 0)
    emails = profile.get("avg_email_count", 0)
    site_visits = profile.get("avg_site_visit_count", 0)
    in_person = profile.get("avg_in_person_count", 0)

    engagement = (
        leads + active_leads + converted_leads
        + followups + calls + emails + site_visits + in_person
    )

    if engagement == 0:
        return {
            "cluster_name": "Dormant Customers",
            "description": (
                "Customers with no recorded leads or completed "
                "follow-up interactions."
            ),
            "recommendation": (
                "Verify customer details and initiate contact "
                "to understand their current requirements."
            ),
        }

    if converted_leads >= 0.75 and converted_leads > active_leads:
        return {
            "cluster_name": "Converted Customers",
            "description": (
                "Customers with a strong history of converted leads."
            ),
            "recommendation": (
                "Maintain the relationship and explore repeat "
                "business and additional requirements."
            ),
        }

    if site_visits >= 0.5:
        return {
            "cluster_name": "Site-Visit Engaged Prospects",
            "description": (
                "Customers showing engagement through site visits "
                "and lead follow-up activity."
            ),
            "recommendation": (
                "Follow up on site visits, understand customer "
                "feedback and work towards conversion."
            ),
        }

    if followups >= 2 or calls >= 1 or in_person >= 0.5:
        return {
            "cluster_name": "High-Touch Prospects",
            "description": (
                "Customers receiving frequent follow-ups, calls "
                "or in-person interactions."
            ),
            "recommendation": (
                "Review ongoing discussions, address pending "
                "requirements and prioritize conversion."
            ),
        }

    return {
        "cluster_name": "Active Lead Pipeline",
        "description": (
            "Customers with active lead activity and some "
            "recorded follow-up engagement."
        ),
        "recommendation": (
            "Monitor pending opportunities and maintain regular "
            "follow-ups to progress leads."
        ),
    }


def profile_clusters(customer_features, labels, feature_names):
    if len(customer_features) != len(labels):
        raise ValueError(
            "Customer features and cluster labels must have the same length."
        )

    clusters = {}

    for customer, label in zip(customer_features, labels):
        cluster = int(label)

        if cluster not in clusters:
            clusters[cluster] = []

        clusters[cluster].append(customer)

    profiles = []

    for cluster in sorted(clusters):
        cluster_customers = clusters[cluster]

        profile = {
            "cluster": cluster,
            "customer_count": len(cluster_customers),
        }

        for feature in feature_names:
            values = [
                float(customer.get(feature, 0) or 0)
                for customer in cluster_customers
            ]

            average = sum(values) / len(values)
            profile[f"avg_{feature}"] = round(average, 2)

        profile.update(_classify_cluster(profile))
        profiles.append(profile)

    return profiles