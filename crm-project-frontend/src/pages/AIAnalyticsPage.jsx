import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { Activity, AlertCircle, BrainCircuit, CalendarClock, ChevronRight, CircleDollarSign, FileCheck, RefreshCw, ShieldAlert, TrendingUp, UserRoundX, Users, Gem } from "lucide-react";
import api from "../utils/axios";

const MODULES = {
  "/ai-analytics/leads": { title: "Lead Conversion Prediction", subtitle: "Understand lead engagement, follow-up activity and conversion readiness.", endpoint: "/api/customer-intelligence/lead-conversion/", icon: TrendingUp, description: "Engagement/readiness index" },
  "/ai-analytics/quotations": { title: "Quotation Conversion Prediction", subtitle: "Monitor quotation engagement, revisions and follow-up priorities.", endpoint: "/api/customer-intelligence/quotation-conversion/", icon: FileCheck, description: "Quotation follow-up/readiness index" },
  "/ai-analytics/churn": { title: "Customer Churn Analysis", subtitle: "Review available customer activity and service-risk indicators.", endpoint: "/api/customer-intelligence/churn/rules/", icon: UserRoundX, description: "Rule-based customer risk indicators" },
  "/ai-analytics/clv": { title: "Customer Lifetime Value (CLV)", subtitle: "Explore available customer-value indicators and financial estimates.", endpoint: "/api/customer-intelligence/clv/", icon: Gem, description: "Provisional customer value analysis" },
};
const titleCase = (v) => String(v).replaceAll("_", " ").replace(/\b\w/g, (m) => m.toUpperCase());
const safeValue = (v) => {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (Array.isArray(v)) return v.map((x) => typeof x === "object" ? JSON.stringify(x) : String(x)).join(", ");
  if (typeof v === "object") return JSON.stringify(v);
  if (typeof v === "number") return Number.isFinite(v) ? v.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "—";
  return String(v);
};
const findRows = (d) => {
  if (Array.isArray(d)) return d;
  if (!d || typeof d !== "object") return [];
  for (const k of ["results", "customers", "leads", "quotations", "data", "items", "records"]) if (Array.isArray(d[k])) return d[k];
  return [];
};
const findSummary = (d) => d && typeof d.summary === "object" ? d.summary : {};
function MetricCard({ label, value, icon: Icon, tone }) {
  const tones = { indigo: "bg-indigo-50 text-indigo-600", emerald: "bg-emerald-50 text-emerald-600", orange: "bg-orange-50 text-orange-600", rose: "bg-rose-50 text-rose-600", sky: "bg-sky-50 text-sky-600" };
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}><Icon size={19}/></div><div className="text-2xl font-bold tracking-tight text-slate-900">{safeValue(value)}</div><div className="mt-1 text-sm font-medium text-slate-500">{label}</div></div>;
}
export default function AIAnalyticsPage() {
  const location = useLocation();
  const config = MODULES[location.pathname] || MODULES["/ai-analytics/leads"];
  const PageIcon = config.icon;
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const loadData = useCallback(async () => {
    setLoading(true); setError("");
    try { const response = await api.get(config.endpoint); setPayload(response.data); }
    catch (err) { setPayload(null); setError(err?.response?.data?.detail || err?.response?.data?.message || err.message || "Unable to load analytics."); }
    finally { setLoading(false); }
  }, [config.endpoint]);
  useEffect(() => { loadData(); }, [loadData]);
  const rows = useMemo(() => findRows(payload), [payload]);
  const summary = useMemo(() => findSummary(payload), [payload]);
  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? rows.filter((r) => Object.values(r || {}).some((v) => safeValue(v).toLowerCase().includes(q))) : rows;
  }, [rows, search]);
  const columns = useMemo(() => {
    const preferred = ["lead", "customer", "quotation_no", "status", "readiness_score", "risk_score", "risk_level", "clv", "estimated_clv", "amount", "date", "recommended_action"];
    const keys = [...new Set(filteredRows.flatMap((r) => Object.keys(r || {})))];
    return [...preferred.filter((k) => keys.includes(k)), ...keys.filter((k) => !preferred.includes(k))].slice(0, 9);
  }, [filteredRows]);
  const metrics = Object.entries(summary).filter(([,v]) => typeof v === "number" || typeof v === "boolean").slice(0,5);
  const metricIcons = [Users, TrendingUp, Activity, CircleDollarSign, CalendarClock];
  const metricTones = ["indigo","emerald","orange","sky","rose"];
  return <div className="min-h-full bg-slate-50 px-4 py-6 md:px-7"><div className="mx-auto max-w-[1500px] space-y-6">
    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center"><div><div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-indigo-600"><BrainCircuit size={15}/> AI Analytics <ChevronRight size={13}/> NNIT CRM</div><div className="flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700"><PageIcon size={24}/></div><div><h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">{config.title}</h1><p className="mt-1 text-sm text-slate-500">{config.subtitle}</p></div></div></div><button onClick={loadData} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"><RefreshCw size={16} className={loading ? "animate-spin" : ""}/> Refresh</button></div>
    <div className="flex flex-wrap gap-2">{Object.entries(MODULES).map(([path,item]) => <Link key={path} to={path} className={`rounded-full px-4 py-2 text-xs font-semibold transition ${location.pathname === path ? "bg-indigo-600 text-white shadow-sm" : "border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700"}`}>{item.title}</Link>)}</div>
    <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 via-white to-violet-50 p-4 md:p-5"><div className="flex items-start gap-3"><ShieldAlert className="mt-0.5 shrink-0 text-indigo-600" size={20}/><div><div className="font-semibold text-slate-800">{payload?.algorithm || config.description}</div><p className="mt-1 text-sm leading-6 text-slate-600">{payload?.model_status_reason || "Indicators are based on currently available CRM records. Treat them as decision-support signals, not guaranteed outcomes."}</p>{payload?.model_status && <span className="mt-2 inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-indigo-700">{titleCase(payload.model_status)}</span>}</div></div></div>
    {loading && <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">Loading {config.title.toLowerCase()}…</div>}
    {!loading && error && <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-800"><AlertCircle className="mt-0.5 shrink-0" size={20}/><div><div className="font-semibold">Could not load this analytics page</div><p className="mt-1 text-sm">{error}</p><p className="mt-2 text-xs">Check that Django is running and your account has permission to access this endpoint.</p></div></div>}
    {!loading && !error && <>{metrics.length > 0 && <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">{metrics.map(([k,v],i) => <MetricCard key={k} label={titleCase(k)} value={v} icon={metricIcons[i%metricIcons.length]} tone={metricTones[i%metricTones.length]}/>)}</div>}
      {Array.isArray(payload?.limitations) && payload.limitations.length > 0 && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4"><div className="mb-2 flex items-center gap-2 font-semibold text-amber-900"><AlertCircle size={17}/> Data limitations</div><ul className="list-disc space-y-1 pl-5 text-sm text-amber-800">{payload.limitations.map((x,i)=><li key={i}>{x}</li>)}</ul></div>}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-bold text-slate-900">Record-level insights</h2><p className="mt-1 text-xs text-slate-500">{filteredRows.length} record(s) · {config.description}</p></div><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search records…" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400 sm:max-w-xs"/></div>
      {filteredRows.length===0 ? <div className="p-10 text-center text-sm text-slate-500">{rows.length===0 ? "No record-level data was returned by this endpoint." : "No records match your search."}</div> : <div className="overflow-x-auto"><table className="min-w-full divide-y divide-slate-100 text-left text-sm"><thead className="bg-slate-50"><tr>{columns.map((k)=><th key={k} className="whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">{titleCase(k)}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{filteredRows.map((r,i)=><tr key={r.id??i} className="hover:bg-slate-50/80">{columns.map((k)=><td key={k} className="max-w-[300px] px-4 py-3 align-top text-slate-700"><span className="line-clamp-3">{safeValue(r[k])}</span></td>)}</tr>)}</tbody></table></div>}</section>
    </>}
    <p className="text-xs text-slate-400">AI Analytics uses available NNIT CRM data. Rule-based scores are indicators and should not be interpreted as calibrated ML probabilities.</p>
  </div></div>;
}
