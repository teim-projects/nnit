
DEFAULT_SEGMENT_PRIORITY = [
    "Converted Customer",
    "Follow-up Required",
    "Active Prospect",
    "Previously Engaged",
    "No Recorded Activity",
]


def assign_customer_segment(
    customer,
    segment_priority=None,
):
    """
    Assign an operational customer segment using
    configurable, priority-based NNIT CRM rules.
    """

    lead_count = customer.get("lead_count", 0)
    active_leads = customer.get("active_leads", 0)
    converted_leads = customer.get("converted_leads", 0)
    followup_count = customer.get("followup_count", 0)

    rules = {
        "Converted Customer": converted_leads > 0,

        "Active Prospect": active_leads > 0,

        "Follow-up Required": (
            active_leads > 0
            and followup_count == 0
        ),

        "Previously Engaged": (
            lead_count > 0
            and followup_count > 0
            and active_leads == 0
            and converted_leads == 0
        ),

        "No Recorded Activity": (
            lead_count == 0
            and followup_count == 0
        ),
    }

    priority = segment_priority or DEFAULT_SEGMENT_PRIORITY

    for segment in priority:
        if rules.get(segment, False):
            return segment

    return "Unclassified"


def segment_customers(
    customer_features,
    rfm_results=None,
    segment_priority=None,
):
    """
    Apply NNIT rule-based segmentation.

    RFM is accepted for interface compatibility but is
    not used because confirmed transaction data is unavailable.
    """

    segmented_customers = []

    for customer in customer_features:
        customer_data = customer.copy()

        customer_data["customer_value"] = None
        customer_data["rfm"] = None
        customer_data["has_transaction"] = False

        customer_data["segment"] = assign_customer_segment(
            customer_data,
            segment_priority=segment_priority,
        )

        segmented_customers.append(customer_data)

    return segmented_customers
