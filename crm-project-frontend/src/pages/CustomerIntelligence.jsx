
import React, { useEffect, useMemo, useState } from "react";
import api from "../utils/axios";

const PAGE_SIZE = 10;

const number = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatLabel = (value) =>
  String(value)
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const formatValue = (value) => {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "number") return Number.isInteger(value) ? value : value.toFixed(2);
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.length ? value.join(", ") : "-";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

const MetricCard = ({ label, value, subtitle, color = "blue" }) => {
  const colors = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-green-50 text-green-700",
    amber: "bg-amber-50 text-amber-700",
    purple: "bg-purple-50 text-purple-700",
    rose: "bg-rose-50 text-rose-700",
    slate: "bg-slate-100 text-slate-700",
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className={`mb-3 inline-flex rounded-lg px-3 py-1 text-xs font-semibold ${colors[color]}`}>
        {label}
      </div>
      <div className="text-3xl font-bold text-slate-800">{value}</div>
      {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
    </div>
  );
};

const Section = ({ title, subtitle, children, action }) => (
  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
);

const EmptyState = ({ children }) => (
  <div className="rounded-lg bg-slate-50 p-5 text-center text-sm text-slate-500">
    {children}
  </div>
);

const PriorityBadge = ({ priority }) => {
  const value = String(priority || "Low").toLowerCase();

  const styles = {
    high: "bg-red-100 text-red-700",
    medium: "bg-amber-100 text-amber-700",
    low: "bg-green-100 text-green-700",
  };

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[value] || styles.low}`}>
      {priority || "Low"}
    </span>
  );
};

const DataDetails = ({ data }) => {
  if (!data || (typeof data === "object" && Object.keys(data).length === 0)) {
    return <EmptyState>No evaluation details available.</EmptyState>;
  }

  const entries = Array.isArray(data)
    ? data.map((item, index) => [item?.name || item?.metric || `Item ${index + 1}`, item])
    : typeof data === "object"
      ? Object.entries(data)
      : [["Result", data]];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {entries.map(([key, value]) => (
        <div key={key} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {formatLabel(key)}
          </p>
          {typeof value === "object" && value !== null ? (
            <div className="mt-2 space-y-1">
              {Object.entries(value).map(([nestedKey, nestedValue]) => (
                <div key={nestedKey} className="flex justify-between gap-3 text-sm">
                  <span className="text-slate-500">{formatLabel(nestedKey)}</span>
                  <span className="break-all text-right font-medium text-slate-700">
                    {formatValue(nestedValue)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-1 break-all text-lg font-semibold text-slate-800">
              {formatValue(value)}
            </p>
          )}
        </div>
      ))}
    </div>
  );
};

const CustomerIntelligence = () => {
  const [dashboard, setDashboard] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [clusters, setClusters] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [customerSearch, setCustomerSearch] = useState("");
  const [segmentFilter, setSegmentFilter] = useState("All");
  const [clusterFilter, setClusterFilter] = useState("All");
  const [customerPage, setCustomerPage] = useState(1);

  const [recommendationSearch, setRecommendationSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [recommendationPage, setRecommendationPage] = useState(1);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const [
          dashboardRes,
          customersRes,
          clustersRes,
          recommendationsRes,
        ] = await Promise.all([
          api.get("/api/customer-intelligence/dashboard/"),
          api.get("/api/customer-intelligence/customers/"),
          api.get("/api/customer-intelligence/clusters/"),
          api.get("/api/customer-intelligence/recommendations/"),
        ]);

        setDashboard(dashboardRes.data);

        const customerData = customersRes.data;
        setCustomers(
          Array.isArray(customerData)
            ? customerData
            : customerData?.results || customerData?.customers || []
        );

        setClusters(clustersRes.data);

        const recommendationData = recommendationsRes.data;
        setRecommendations(
          Array.isArray(recommendationData)
            ? recommendationData
            : recommendationData?.results ||
                recommendationData?.recommendations ||
                []
        );
      } catch (err) {
        console.error("Customer Intelligence API error:", err);
        setError(
          err.response?.data?.detail ||
            "Unable to load Customer Intelligence data. Please check your login and backend."
        );
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const segmentData =
    dashboard?.segment_distribution || dashboard?.segments || {};

  const totalCustomers = number(
    dashboard?.total_customers ?? dashboard?.total ?? customers.length
  );

  const totalClusters = number(
    clusters?.total_clusters ?? dashboard?.total_clusters
  );

  const clusterProfiles =
    clusters?.profiles || clusters?.cluster_profiles || dashboard?.cluster_profiles || [];

  const evaluations = clusters?.evaluations || [];
  const comparison = clusters?.comparison || dashboard?.rule_ml_comparison || {};
  const rfmAnalysis = dashboard?.rfm_analysis || {};
  const rfmCustomers = rfmAnalysis.customers || [];
  const rfmDistribution = rfmAnalysis.value_distribution || {};

  const formatCurrency = (value) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(number(value));

  const segmentCount = (name) => number(segmentData[name]);

  const activeProspects = segmentCount("Active Prospect");
  const convertedCustomers = segmentCount("Converted Customer");
  const followUpRequired = segmentCount("Follow-up Required");

  const filteredCustomers = useMemo(() => {
    const query = customerSearch.trim().toLowerCase();

    return customers.filter((customer) => {
      const name = String(customer.customer_name || "").toLowerCase();
      const id = String(customer.customer_id ?? "");
      const segment = customer.segment || "";
      const cluster = String(customer.cluster ?? "");

      const matchesSearch = !query || name.includes(query) || id.includes(query);
      const matchesSegment = segmentFilter === "All" || segment === segmentFilter;
      const matchesCluster = clusterFilter === "All" || cluster === clusterFilter;

      return matchesSearch && matchesSegment && matchesCluster;
    });
  }, [customers, customerSearch, segmentFilter, clusterFilter]);

  const customerPageCount = Math.max(1, Math.ceil(filteredCustomers.length / PAGE_SIZE));
  const visibleCustomers = filteredCustomers.slice(
    (customerPage - 1) * PAGE_SIZE,
    customerPage * PAGE_SIZE
  );

  const filteredRecommendations = useMemo(() => {
    const query = recommendationSearch.trim().toLowerCase();

    return recommendations.filter((item) => {
      const name = String(item.customer_name || "").toLowerCase();
      const action = String(item.recommended_action || "").toLowerCase();
      const reason = String(item.recommendation_reason || "").toLowerCase();
      const priority = String(item.priority || "Low");

      const matchesSearch =
        !query ||
        name.includes(query) ||
        action.includes(query) ||
        reason.includes(query);

      const matchesPriority =
        priorityFilter === "All" ||
        priority.toLowerCase() === priorityFilter.toLowerCase();

      return matchesSearch && matchesPriority;
    });
  }, [recommendations, recommendationSearch, priorityFilter]);

  const recommendationPageCount = Math.max(
    1,
    Math.ceil(filteredRecommendations.length / PAGE_SIZE)
  );

  const visibleRecommendations = filteredRecommendations.slice(
    (recommendationPage - 1) * PAGE_SIZE,
    recommendationPage * PAGE_SIZE
  );

    const recommendationSummary = useMemo(() => {
    const groups = new Map();

    recommendations.forEach((item) => {
      const action = item.recommended_action || "No action specified";
      const priority = item.priority || "Low";
      const key = `${priority}::${action}`;

      const current = groups.get(key) || {
        action,
        priority,
        customerCount: 0,
      };

      current.customerCount += 1;
      groups.set(key, current);
    });

    const priorityRank = { High: 1, Medium: 2, Low: 3 };

    return [...groups.values()].sort(
      (a, b) =>
        (priorityRank[a.priority] || 4) - (priorityRank[b.priority] || 4) ||
        a.action.localeCompare(b.action)
    );
  }, [recommendations]);

  const uniqueSegments = [...new Set(customers.map((item) => item.segment).filter(Boolean))];
  const uniqueClusters = [
    ...new Set(customers.map((item) => item.cluster).filter((value) => value !== null && value !== undefined)),
  ].sort((a, b) => Number(a) - Number(b));

  const segmentColors = [
    "bg-blue-600",
    "bg-emerald-600",
    "bg-amber-500",
    "bg-purple-600",
    "bg-rose-500",
    "bg-cyan-600",
  ];

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center text-slate-600">
        Loading Customer Intelligence...
      </div>
    );
  }

  if (error) {
    return (
      <div className="m-6 rounded-xl border border-red-200 bg-red-50 p-6">
        <h2 className="text-lg font-semibold text-red-700">Unable to load data</h2>
        <p className="mt-2 text-sm text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-6 bg-slate-50 p-4 md:p-6">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 md:text-3xl">
            Customer Intelligence
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Customer segmentation, machine learning insights and actionable recommendations
          </p>
        </div>
        <div className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">
          NNIT CRM Analytics
        </div>
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          label="Total Customers"
          value={totalCustomers}
          subtitle="Customers evaluated by the intelligence engine"
          color="blue"
        />
        <MetricCard
          label="Active Prospects"
          value={activeProspects}
          subtitle="Customers with active prospect activity"
          color="green"
        />
        <MetricCard
          label="Converted Customers"
          value={convertedCustomers}
          subtitle="Customers with converted lead history"
          color="purple"
        />
        <MetricCard
          label="Follow-up Required"
          value={followUpRequired}
          subtitle="Customers requiring follow-up attention"
          color="amber"
        />
        <MetricCard
          label="ML Clusters"
          value={totalClusters}
          subtitle="Customer groups identified by clustering"
          color="rose"
        />
        <MetricCard
          label="Recommendations"
          value={recommendations.length}
          subtitle="Customer-level recommended actions"
          color="slate"
        />
      </div>

      {/* Segment distribution */}
            {/* Rule-based segmentation guide */}
      <Section
        title="Rule-Based Customer Segmentation"
        subtitle="Business meaning and suggested actions for each segment, based on NNIT's segmentation rules"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[
            {
              name: "Converted Customer",
              description:
                "Has at least one converted lead recorded in the CRM.",
              rule: "converted_leads > 0",
              action:
                "Maintain the relationship, identify repeat requirements and explore relevant services.",
              color: "border-emerald-200 bg-emerald-50",
            },
            {
              name: "Follow-up Required",
              description:
                "Has active leads but no completed follow-up recorded.",
              rule: "active_leads > 0 and followup_count = 0",
              action:
                "Schedule and complete the first follow-up to progress the opportunity.",
              color: "border-amber-200 bg-amber-50",
            },
            {
              name: "Active Prospect",
              description:
                "Has active lead activity and does not qualify for a higher-priority segment.",
              rule: "active_leads > 0",
              action:
                "Continue engagement and progress the active opportunity.",
              color: "border-blue-200 bg-blue-50",
            },
            {
              name: "Previously Engaged",
              description:
                "Has lead and completed follow-up history, but no active or converted leads.",
              rule:
                "lead_count > 0 and followup_count > 0 and active_leads = 0 and converted_leads = 0",
              action:
                "Reconnect with the customer and check for new requirements.",
              color: "border-purple-200 bg-purple-50",
            },
            {
              name: "No Recorded Activity",
              description:
                "Has no recorded leads or follow-ups in the available CRM data.",
              rule: "lead_count = 0 and followup_count = 0",
              action:
                "Review the customer profile and initiate contact where appropriate.",
              color: "border-slate-200 bg-slate-50",
            },
          ].map((segment) => (
            <div
              key={segment.name}
              className={`rounded-xl border p-4 ${segment.color}`}
            >
              <h3 className="font-semibold text-slate-800">
                {segment.name}
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                {segment.description}
              </p>
              <p className="mt-3 text-xs font-medium text-slate-500">
                Classification rule
              </p>
              <p className="mt-1 break-words font-mono text-xs text-slate-700">
                {segment.rule}
              </p>
              <p className="mt-3 text-xs font-medium text-slate-500">
                Suggested action
              </p>
              <p className="mt-1 text-sm font-medium text-slate-700">
                {segment.action}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-slate-500">
          When multiple rules match, the backend's segment priority determines
          the assigned segment. Follow-up counts are based on completed
          follow-up records.
        </p>
      </Section>
      <Section
        title="Customer Segment Distribution"
        subtitle="Distribution of customers across rule-based engagement segments"
      >
        {Object.keys(segmentData).length === 0 ? (
          <EmptyState>No segment data available.</EmptyState>
        ) : (
          <div className="space-y-5">
            {Object.entries(segmentData).map(([segment, rawCount], index) => {
              const count = number(rawCount);
              const percentage = totalCustomers
                ? (count / totalCustomers) * 100
                : 0;

              return (
                <div key={segment}>
                  <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-700">{segment}</span>
                    <span className="font-semibold text-slate-800">
                      {count} <span className="font-normal text-slate-500">({percentage.toFixed(1)}%)</span>
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${segmentColors[index % segmentColors.length]}`}
                      style={{ width: `${Math.min(100, percentage)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Section>

      {/* Cluster profiles */}
      <Section
        title="ML Cluster Profiles"
        subtitle="Customer groups identified by K-Means based on their CRM engagement patterns"
      >
        {clusterProfiles.length === 0 ? (
          <EmptyState>No cluster profiles available.</EmptyState>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {clusterProfiles.map((profile) => (
              <div
                key={profile.cluster}
                className="rounded-xl border border-slate-200 bg-slate-50 p-5"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-slate-800">
                    {profile.cluster_name || `Cluster ${profile.cluster}`}
                  </h3>

                  <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                    {number(profile.customer_count)} customers
                  </span>
                </div>

                <p className="text-sm leading-6 text-slate-600">
                  {profile.description ||
                    "This group represents customers with similar CRM engagement patterns."}
                </p>

                <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                    Recommended action
                  </p>
                  <p className="mt-1 text-sm leading-5 text-blue-900">
                    {profile.recommendation ||
                      "Review the customer group's engagement history and decide on an appropriate next step."}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Quotation-Based RFM Analysis */}
      <Section
        title="Quotation-Based RFM Analysis"
        subtitle="Customer value analysis using quotation recency, quotation frequency and quoted amounts"
      >
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-900">
            Important: Monetary value represents quoted amounts, not realized revenue.
          </p>
          <p className="mt-1 text-sm leading-5 text-amber-800">
            This analysis uses quotations with at least one active version.
            Each quotation is counted once, using its latest active version.
            The quoted amount should not be interpreted as confirmed sales or
            collected revenue.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Eligible Customers"
            value={number(rfmAnalysis.total_eligible_customers)}
            subtitle="Customers with qualifying quotations"
            color="blue"
          />
          <MetricCard
            label="High Value"
            value={number(rfmDistribution["High Value"])}
            subtitle="RFM total score: 12–15"
            color="green"
          />
          <MetricCard
            label="Medium Value"
            value={number(rfmDistribution["Medium Value"])}
            subtitle="RFM total score: 9–11"
            color="amber"
          />
          <MetricCard
            label="Low Value"
            value={number(rfmDistribution["Low Value"])}
            subtitle="RFM total score: 3–8"
            color="rose"
          />
        </div>

        <div className="mt-6">
          <h3 className="mb-3 font-semibold text-slate-800">
            RFM Customer Details
          </h3>

          {rfmCustomers.length === 0 ? (
            <EmptyState>
              No eligible customers with quotations containing active versions
              were returned by the API.
            </EmptyState>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="min-w-[900px] w-full text-left text-sm">
                <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Recency (Days)</th>
                    <th className="px-4 py-3 font-semibold">Frequency</th>
                    <th className="px-4 py-3 font-semibold">Monetary Value</th>
                    <th className="px-4 py-3 font-semibold">RFM Score</th>
                    <th className="px-4 py-3 font-semibold">Total Score</th>
                    <th className="px-4 py-3 font-semibold">Customer Value</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {rfmCustomers.map((customer) => {
                    const category = customer.customer_value || "Unclassified";

                    const categoryStyle =
                      category === "High Value"
                        ? "bg-green-100 text-green-700"
                        : category === "Medium Value"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-rose-100 text-rose-700";

                    return (
                      <tr
                        key={customer.customer_id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-4 py-3 font-medium text-slate-800">
                          {customer.customer_name ||
                            `Customer ${customer.customer_id}`}
                          <span className="mt-1 block text-xs text-slate-400">
                            ID: {customer.customer_id}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-slate-600">
                          {formatValue(customer.recency)}
                        </td>

                        <td className="px-4 py-3 text-slate-600">
                          {formatValue(customer.frequency)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {formatCurrency(customer.monetary)}
                        </td>

                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {customer.rfm_score || "-"}
                        </td>

                        <td className="px-4 py-3 text-slate-600">
                          {formatValue(customer.total_score)}
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${categoryStyle}`}
                          >
                            {category}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <h3 className="font-semibold text-slate-800">
            How the RFM scores work
          </h3>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <p className="text-sm font-semibold text-blue-700">
                R – Recency
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Number of days since the customer's latest qualifying
                quotation. More recent quotations receive higher scores.
              </p>
            </div>

            <div>
              <p className="text-sm font-semibold text-blue-700">
                F – Frequency
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Number of distinct qualifying quotations. More quotations
                receive higher scores.
              </p>
            </div>

            <div>
              <p className="text-sm font-semibold text-blue-700">
                M – Monetary
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Sum of the latest active version's quoted amount for each
                qualifying quotation. Higher quoted amounts receive higher
                scores.
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            Each R, F and M component is scored from 1 to 5 using quintiles.
            The total score ranges from 3 to 15. These categories describe
            quotation-based customer value, not confirmed financial value.
          </p>
        </div>
      </Section>

      {/* Recommendations */}

      {/* Recommended next actions summary */}
      <Section
        title="Recommended Next Actions"
        subtitle="Priority-wise summary of actions generated from actual NNIT CRM records"
      >
        {recommendationSummary.length === 0 ? (
          <EmptyState>No recommended actions available.</EmptyState>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Recommended Action</th>
                  <th className="px-4 py-3 font-semibold">Priority</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Customers
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recommendationSummary.map((item) => (
                  <tr key={`${item.priority}-${item.action}`}>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {item.action}
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={item.priority} />
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800">
                      {item.customerCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
      <Section
        title="Customer Recommendations"
        subtitle={`${filteredRecommendations.length} matching recommendations`}
        action={
          <span className="text-xs text-slate-500">
            {recommendations.length} total
          </span>
        }
      >
        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <input
            type="text"
            value={recommendationSearch}
            onChange={(event) => {
              setRecommendationSearch(event.target.value);
              setRecommendationPage(1);
            }}
            placeholder="Search customer, action or reason..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 md:col-span-2"
          />
          <select
            value={priorityFilter}
            onChange={(event) => {
              setPriorityFilter(event.target.value);
              setRecommendationPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="All">All priorities</option>
            <option value="High">High priority</option>
            <option value="Medium">Medium priority</option>
            <option value="Low">Low priority</option>
          </select>
        </div>

        {visibleRecommendations.length === 0 ? (
          <EmptyState>No recommendations match the selected filters.</EmptyState>
        ) : (
          <div className="space-y-3">
            {visibleRecommendations.map((item) => (
              <div
                key={item.customer_id}
                className="rounded-lg border border-slate-200 p-4 transition hover:border-blue-200"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-800">
                      {item.customer_name || `Customer ${item.customer_id}`}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-blue-700">
                      {item.recommended_action || "No action specified"}
                    </p>
                  </div>
                  <PriorityBadge priority={item.priority} />
                </div>
                <p className="mt-3 text-sm leading-5 text-slate-600">
                  {item.recommendation_reason || "No recommendation reason provided."}
                </p>
              </div>
            ))}
          </div>
        )}

        {filteredRecommendations.length > PAGE_SIZE && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Page {recommendationPage} of {recommendationPageCount}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setRecommendationPage((page) => Math.max(1, page - 1))}
                disabled={recommendationPage === 1}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                onClick={() =>
                  setRecommendationPage((page) =>
                    Math.min(recommendationPageCount, page + 1)
                  )
                }
                disabled={recommendationPage === recommendationPageCount}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </Section>

      {/* Customer records */}
      <Section
        title="Customer Intelligence Records"
        subtitle={`${filteredCustomers.length} matching customers`}
      >
        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <input
            type="text"
            value={customerSearch}
            onChange={(event) => {
              setCustomerSearch(event.target.value);
              setCustomerPage(1);
            }}
            placeholder="Search customer name or ID..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
          />

          <select
            value={segmentFilter}
            onChange={(event) => {
              setSegmentFilter(event.target.value);
              setCustomerPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="All">All segments</option>
            {uniqueSegments.map((segment) => (
              <option key={segment} value={segment}>{segment}</option>
            ))}
          </select>

          <select
            value={clusterFilter}
            onChange={(event) => {
              setClusterFilter(event.target.value);
              setCustomerPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="All">All clusters</option>
            {uniqueClusters.map((cluster) => (
              <option key={cluster} value={String(cluster)}>
                Cluster {cluster}
              </option>
            ))}
          </select>
        </div>

        {visibleCustomers.length === 0 ? (
          <EmptyState>No customer records match the selected filters.</EmptyState>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-[1100px] w-full text-left text-sm">
              <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
                <tr>
                  {[
                    "Customer",
                    "Segment",
                    "Cluster",
                    "Leads",
                    "Active Leads",
                    "Converted Leads",
                    "Follow-ups",
                    "Calls",
                    "Emails",
                    "Site Visits",
                    "In-person",
                  ].map((heading) => (
                    <th key={heading} className="whitespace-nowrap px-4 py-3 font-semibold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleCustomers.map((customer) => (
                  <tr
                    key={customer.customer_id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">
                      {customer.customer_name || `Customer ${customer.customer_id}`}
                      <span className="mt-1 block text-xs text-slate-400">
                        ID: {customer.customer_id}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {customer.segment || "-"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {customer.cluster ?? "-"}
                    </td>
                    <td className="px-4 py-3">{formatValue(customer.lead_count)}</td>
                    <td className="px-4 py-3">{formatValue(customer.active_leads)}</td>
                    <td className="px-4 py-3">{formatValue(customer.converted_leads)}</td>
                    <td className="px-4 py-3">{formatValue(customer.followup_count)}</td>
                    <td className="px-4 py-3">{formatValue(customer.call_count)}</td>
                    <td className="px-4 py-3">{formatValue(customer.email_count)}</td>
                    <td className="px-4 py-3">{formatValue(customer.site_visit_count)}</td>
                    <td className="px-4 py-3">{formatValue(customer.in_person_count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filteredCustomers.length > PAGE_SIZE && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Showing {(customerPage - 1) * PAGE_SIZE + 1}–
              {Math.min(customerPage * PAGE_SIZE, filteredCustomers.length)} of{" "}
              {filteredCustomers.length} customers
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setCustomerPage((page) => Math.max(1, page - 1))}
                disabled={customerPage === 1}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                onClick={() =>
                  setCustomerPage((page) => Math.min(customerPageCount, page + 1))
                }
                disabled={customerPage === customerPageCount}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </Section>

      <p className="pb-2 text-center text-xs text-slate-400">
        Customer Intelligence is based on available CRM engagement, lead and
        quotation data. RFM monetary values represent quoted amounts and do
        not indicate realized revenue.
      </p>
    </div>
  );
};

export default CustomerIntelligence;
