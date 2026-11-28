
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle, BarChart3, Brain, RefreshCw, Search,
  Target, TrendingUp, Users, CheckCircle2, XCircle,
} from "lucide-react";
import api from "../utils/axios";

const TABS = [
  { id: "scoring", label: "Lead Scoring", icon: Target },
  { id: "conversion", label: "Conversion Prediction", icon: TrendingUp },
  { id: "recommendations", label: "Lead Recommendations", icon: Brain },
];

const number = (value) => Number(value || 0);
const percent = (value) => `${(number(value) * 100).toFixed(1)}%`;

export default function SalesIntelligence() {
  const [activeTab, setActiveTab] = useState("scoring");
  const [scoring, setScoring] = useState(null);
  const [conversion, setConversion] = useState(null);
  const [recommendation, setRecommendation] = useState(null);
  const [search, setSearch] = useState("");
  const [bucketFilter, setBucketFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [scoreRes, conversionRes, recommendationRes] = await Promise.all([
        api.get("/api/sales-intelligence/lead-scoring/"),
        api.get("/api/sales-intelligence/lead-conversion/"),
        api.get("/api/sales-intelligence/lead-recommendations/"),
      ]);
      setScoring(scoreRes.data);
      setConversion(conversionRes.data);
      setRecommendation(recommendationRes.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        "Unable to load Sales Intelligence data. Please check your login and backend server."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const customerByLeadId = useMemo(() => {
    const map = new Map();
    (scoring?.leads || []).forEach((lead) => {
      map.set(String(lead.lead_id), lead.customer || `Lead #${lead.lead_id}`);
    });
    return map;
  }, [scoring]);

  const rows = useMemo(() => {
    let result = [];
    if (activeTab === "scoring") {
      result = (scoring?.leads || []).map((lead) => ({
        ...lead,
        customer: lead.customer || `Lead #${lead.lead_id}`,
      }));
    } else if (activeTab === "conversion") {
      result = (conversion?.predictions || []).map((lead) => ({
        ...lead,
        customer:
          customerByLeadId.get(String(lead.lead_id)) || `Lead #${lead.lead_id}`,
      }));
    } else {
      result = (recommendation?.recommendations || []).map((lead) => ({
        ...lead,
        customer: lead.customer || `Lead #${lead.lead_id}`,
      }));
    }

    const term = search.trim().toLowerCase();
    if (term) {
      result = result.filter((lead) =>
        `${lead.customer} ${lead.lead_id} ${lead.bucket || ""} ${
          lead.reason || ""
        } ${lead.recommended_action || ""}`
          .toLowerCase()
          .includes(term)
      );
    }

    if (activeTab === "recommendations" && bucketFilter !== "All") {
      result = result.filter((lead) => lead.bucket === bucketFilter);
    }
    return result;
  }, [
    activeTab, scoring, conversion, recommendation,
    customerByLeadId, search, bucketFilter,
  ]);

  const totalLeads =
    scoring?.total_leads ??
    conversion?.total_leads ??
    recommendation?.total_leads ??
    0;

  const buckets = recommendation?.buckets || [];
  const convertedPredictions = (conversion?.predictions || []).filter(
    (item) => number(item.conversion_prediction) === 1
  ).length;
  const averageScore = (scoring?.leads || []).length
    ? scoring.leads.reduce((sum, item) => sum + number(item.lead_score), 0) /
      scoring.leads.length
    : 0;

  const currentNotice =
    activeTab === "scoring"
      ? scoring?.scoring_notice
      : activeTab === "conversion"
        ? conversion?.prediction_notice
        : "Recommendations are generated using experimental development-model scores. They are not production-validated.";

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-indigo-600">NNIT CRM</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Sales Intelligence
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Understand lead quality, conversion potential and recommended follow-up actions.
            </p>
          </div>
          <button
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh data
          </button>
        </div>

        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
          <AlertTriangle className="mt-0.5 shrink-0" size={20} />
          <div>
            <p className="text-sm font-semibold">Experimental ML models</p>
            <p className="mt-1 text-sm leading-5 text-amber-800">
              These models currently use synthetic development training data. Results are experimental and have not been validated for production decisions.
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard icon={Users} label="Total Leads" value={totalLeads} />
          <MetricCard icon={BarChart3} label="Average Lead Score" value={averageScore.toFixed(2)} note="Out of 100" />
          <MetricCard icon={TrendingUp} label="Predicted Conversions" value={convertedPredictions} note="Model prediction" />
          <MetricCard icon={Target} label="Recommendation Groups" value={buckets.length} note="Action categories" />
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-200">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                setActiveTab(id);
                setSearch("");
                setBucketFilter("All");
              }}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
                activeTab === id
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon size={17} />
              {label}
            </button>
          ))}
        </div>

        {activeTab === "recommendations" && buckets.length > 0 && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {buckets.map((item) => (
              <button
                key={item.bucket}
                onClick={() => setBucketFilter(bucketFilter === item.bucket ? "All" : item.bucket)}
                className={`rounded-xl border bg-white p-4 text-left shadow-sm transition hover:border-indigo-300 ${
                  bucketFilter === item.bucket
                    ? "border-indigo-500 ring-2 ring-indigo-100"
                    : "border-slate-200"
                }`}
              >
                <p className="text-sm font-medium text-slate-500">{item.bucket}</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{item.count}</p>
                <p className="mt-1 text-xs text-indigo-600">
                  {bucketFilter === item.bucket ? "Clear filter" : "View leads"}
                </p>
              </button>
            ))}
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">
                {TABS.find((tab) => tab.id === activeTab)?.label}
              </h2>
              <p className="mt-1 text-xs text-slate-500">{rows.length} matching leads</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              {activeTab === "recommendations" && (
                <select
                  value={bucketFilter}
                  onChange={(event) => setBucketFilter(event.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500"
                >
                  <option value="All">All recommendation groups</option>
                  {buckets.map((item) => (
                    <option key={item.bucket} value={item.bucket}>{item.bucket}</option>
                  ))}
                </select>
              )}
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search customer or lead ID"
                  className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 sm:w-64"
                />
              </div>
            </div>
          </div>

          {currentNotice && (
            <div className="border-b border-slate-100 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
              {currentNotice}
            </div>
          )}

          {loading ? (
            <div className="p-12 text-center text-sm text-slate-500">Loading Sales Intelligence data...</div>
          ) : rows.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">No matching leads found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Lead ID</th>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    {activeTab === "scoring" && <th className="px-4 py-3 font-semibold">Lead Score</th>}
                    {activeTab === "conversion" && (
                      <>
                        <th className="px-4 py-3 font-semibold">Conversion Probability</th>
                        <th className="px-4 py-3 font-semibold">Prediction</th>
                      </>
                    )}
                    {activeTab === "recommendations" && (
                      <>
                        <th className="px-4 py-3 font-semibold">Lead Score</th>
                        <th className="px-4 py-3 font-semibold">Recommendation</th>
                        <th className="px-4 py-3 font-semibold">Suggested Action</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((lead) => (
                    <tr key={`${activeTab}-${lead.lead_id}`} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-700">#{lead.lead_id}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{lead.customer}</td>
                      {activeTab === "scoring" && (
                        <td className="px-4 py-3"><ScoreValue value={lead.lead_score} /></td>
                      )}
                      {activeTab === "conversion" && (
                        <>
                          <td className="px-4 py-3 font-semibold text-slate-800">{percent(lead.conversion_probability)}</td>
                          <td className="px-4 py-3">
                            {number(lead.conversion_prediction) === 1 ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                                <CheckCircle2 size={14} /> Likely
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                                <XCircle size={14} /> Unlikely
                              </span>
                            )}
                          </td>
                        </>
                      )}
                      {activeTab === "recommendations" && (
                        <>
                          <td className="px-4 py-3"><ScoreValue value={lead.lead_score} /></td>
                          <td className="px-4 py-3">
                            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">{lead.bucket || "—"}</span>
                            {lead.reason && <p className="mt-1 max-w-xs text-xs text-slate-500">{lead.reason}</p>}
                          </td>
                          <td className="px-4 py-3 text-slate-600">{lead.recommended_action || "—"}</td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, note }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600"><Icon size={18} /></span>
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
      {note && <p className="mt-1 text-xs text-slate-400">{note}</p>}
    </div>
  );
}

function ScoreValue({ value }) {
  const score = number(value);
  return (
    <div className="flex items-center gap-2">
      <span className="font-semibold text-slate-800">{score.toFixed(2)}</span>
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-indigo-500"
          style={{ width: `${Math.max(0, Math.min(score, 100))}%` }}
        />
      </div>
    </div>
  );
}
