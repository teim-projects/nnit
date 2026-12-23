import React, { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import {
  FiPhoneCall,
  FiRadio,
  FiDatabase,
  FiBarChart2,
  FiActivity,
  FiSettings,
  FiRefreshCw,
  FiPlay,
  FiPause,
  FiPhoneOff,
  FiUsers,
  FiUpload,
  FiCheckCircle,
} from "react-icons/fi";
import Base from "../components/Base";
import { useModulePermissions } from "../hooks/useAuth";
import cpaasService from "../services/cpaasService";

const TABS = [
  { key: "ctc", label: "Click-to-Call (CTC)", icon: FiPhoneCall },
  { key: "obd", label: "OBD Campaigns", icon: FiRadio },
  { key: "schema", label: "Flow Schema", icon: FiDatabase },
  { key: "reports", label: "Pull Reports", icon: FiBarChart2 },
  { key: "streaming", label: "Streaming API", icon: FiActivity },
  { key: "settings", label: "Settings & Logs", icon: FiSettings },
];

const LANGUAGES = [
  { code: "en-IN", name: "English (en-IN)" },
  { code: "hi-IN", name: "Hindi (hi-IN)" },
  { code: "bn-IN", name: "Bengali (bn-IN)" },
  { code: "ta-IN", name: "Tamil (ta-IN)" },
  { code: "te-IN", name: "Telugu (te-IN)" },
  { code: "gu-IN", name: "Gujarati (gu-IN)" },
  { code: "kn-IN", name: "Kannada (kn-IN)" },
  { code: "ml-IN", name: "Malayalam (ml-IN)" },
  { code: "pa-IN", name: "Punjabi (pa-IN)" },
  { code: "mr-IN", name: "Marathi (mr-IN)" },
];

function formatError(err) {
  const data = err?.response?.data;
  if (!data) return err?.message || "Request failed";
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  return Object.entries(data)
    .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : JSON.stringify(v)}`)
    .join(" | ");
}

function JsonResultBox({ title, data }) {
  if (!data) return null;
  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-900 text-slate-100 p-4 overflow-x-auto">
      <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">{title}</div>
      <pre className="text-xs font-mono whitespace-pre-wrap break-words">{JSON.stringify(data, null, 2)}</pre>
    </div>
  );
}

export default function CpaasConsole() {
  const { canView, canCreate, isLoading: loadingPerms } = useModulePermissions("cpaas");
  const [activeTab, setActiveTab] = useState("ctc");
  const [config, setConfig] = useState(null);
  const [lastResult, setLastResult] = useState(null);
  const [busy, setBusy] = useState(false);

  // Lists
  const [callLogs, setCallLogs] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [apiLogs, setApiLogs] = useState([]);
  const [webhookEvents, setWebhookEvents] = useState([]);

  // CTC state
  const [ctcForm, setCtcForm] = useState({
    cli: "",
    apartyno: localStorage.getItem("user_mobile") || "",
    bpartyno: "",
    reference_id: "",
    channelflag: 0,
    dtmfflag: 0,
    recordingflag: 0,
  });
  const [ctcCtrl, setCtcCtrl] = useState({ cli: "", call_id: "", cparty_number: "" });
  const [holdMusicFile, setHoldMusicFile] = useState(null);

  // OBD Flow & Without Flow state
  const [obdMode, setObdMode] = useState("with_flow"); // with_flow | without_flow | ops
  const [flowForm, setFlowForm] = useState({
    flowid: "",
    fromdate: new Date().toISOString().slice(0, 10),
    todate: new Date().toISOString().slice(0, 10),
    fromtime: "09:00:00",
    totime: "20:00:00",
    dialtimeout: 30,
    name: "",
    description: "",
    retryintervaltype: "0",
    retryintervalvalue: 5,
    retrycount: 1,
  });
  const [noFlowForm, setNoFlowForm] = useState({
    campaign_Name: "",
    description: "",
    campaign_Type: "3",
    dni: "",
    from_Date: new Date().toISOString().slice(0, 10),
    to_Date: new Date().toISOString().slice(0, 10),
    from_Time: "09:00:00",
    to_Time: "20:00:00",
    dial_Timeout: "30",
    retry_Interval_Type: "0",
    retry_Interval_Value: 5,
    retry_Count: 1,
    api_Req: "n",
    ring_Req: "n",
    pingback_URL: "",
    welcome_Prompt: "n",
    IsWelcomeWithDynamicVoice: "n",
    IsCampaignWithDynamicVoice: "n",
    dtmf_Req: "n",
    dtmf_Length: "1",
    dtmf_Retry: 2,
    invalid_input_prompt: "n",
    no_input_prompt: "n",
    retry_Limit_Exceeded_Prompt: "n",
    thanks_Prompt: "n",
    dtmf_Expect_Type: "v",
    dtmfValuesCsv: "1,2,3",
  });
  const [obdOps, setObdOps] = useState({
    campaign_ID: "",
    flowId: "",
    dni: "",
    from_Date: new Date().toISOString().slice(0, 10),
    to_Date: new Date().toISOString().slice(0, 10),
    from_Time: "09:00:00",
    to_Time: "21:00:00",
    ingestionType: "dynamic",
    recordsJson: '[{"msisdn": "9800000010", "name": "Customer"}]',
    baseFile: null,
    baseMode: "with_flow",
    voice_File_Type: "C",
    voiceSourceType: "text",
    voiceText: "",
    voiceVariable: "",
    voiceLang: "en-IN",
    voiceFile: null,
  });

  // Schema state
  const [schemaForm, setSchemaForm] = useState({
    flowid: "",
    schemauid: "",
    append: false,
    dataJson: '[{"msisdn": "9800000010", "name": "Test"}]',
  });

  // Reports state
  const [reportForm, setReportForm] = useState({
    mode: "date", // date | timestamp
    dni: "",
    fromdate: "01/01/2026",
    todate: "31/12/2026",
    fromdatetime: "15/12/2026 09:00:00",
    todatetime: "15/12/2026 18:00:00",
    calltype: "3",
    campaignid: "",
    call_id: "",
  });

  // Streaming state
  const [streamForm, setStreamForm] = useState({
    dni: "",
    call_id: "",
    roomid: "",
    streamingJson: '{"configuration": {}, "connection": {}}',
    custombodyJson: '{"extra1": "value1"}',
    headersJson: '{"extra1": "value1"}',
  });

  // Settings form
  const [cfgForm, setCfgForm] = useState({});

  const loadAllData = useCallback(async () => {
    try {
      const [cfg, calls, camps, logs, hooks] = await Promise.all([
        cpaasService.getConfig().catch(() => null),
        cpaasService.getCallLogs().catch(() => []),
        cpaasService.getCampaigns().catch(() => []),
        cpaasService.getApiLogs().catch(() => []),
        cpaasService.getWebhookEvents().catch(() => []),
      ]);
      if (cfg) {
        setConfig(cfg);
        setCfgForm({
          base_url: cfg.base_url || "",
          default_cli: cfg.default_cli || "",
          default_dni: cfg.default_dni || "",
          default_flow_id: cfg.default_flow_id || "",
          default_pingback_url: cfg.default_pingback_url || "",
          ctc_username: cfg.ctc_username || "",
          ctc_password: "",
          obd_username: cfg.obd_username || "",
          obd_password: "",
          schema_username: cfg.schema_username || "",
          schema_password: "",
          report_username: cfg.report_username || "",
          report_password: "",
          streaming_username: cfg.streaming_username || "",
          streaming_password: "",
          mock_mode: Boolean(cfg.mock_mode),
          verify_ssl: cfg.verify_ssl !== false,
          timeout_seconds: cfg.timeout_seconds || 30,
          webhook_secret: cfg.webhook_secret || "",
        });
        setCtcForm((p) => ({ ...p, cli: p.cli || cfg.default_cli || "" }));
        setCtcCtrl((p) => ({ ...p, cli: p.cli || cfg.default_cli || "" }));
        setFlowForm((p) => ({ ...p, flowid: p.flowid || cfg.default_flow_id || "" }));
        setNoFlowForm((p) => ({
          ...p,
          dni: p.dni || cfg.default_dni || "",
          pingback_URL: p.pingback_URL || cfg.default_pingback_url || "",
        }));
        setObdOps((p) => ({
          ...p,
          dni: p.dni || cfg.default_dni || "",
          flowId: p.flowId || cfg.default_flow_id || "",
        }));
        setSchemaForm((p) => ({ ...p, flowid: p.flowid || cfg.default_flow_id || "" }));
        setReportForm((p) => ({ ...p, dni: p.dni || cfg.default_dni || "" }));
        setStreamForm((p) => ({ ...p, dni: p.dni || cfg.default_dni || "" }));
      }
      setCallLogs(Array.isArray(calls) ? calls : calls?.results || []);
      setCampaigns(Array.isArray(camps) ? camps : camps?.results || []);
      setApiLogs(Array.isArray(logs) ? logs : logs?.results || []);
      setWebhookEvents(Array.isArray(hooks) ? hooks : hooks?.results || []);
    } catch {
      // handled per call
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const runAction = async (title, fn, refreshAfter = true) => {
    setBusy(true);
    try {
      const res = await fn();
      setLastResult({ title, data: res });
      Swal.fire({ icon: "success", title, timer: 1600, showConfirmButton: false });
      if (refreshAfter) loadAllData();
      return res;
    } catch (err) {
      const msg = formatError(err);
      setLastResult({ title: `${title} (Error)`, data: err?.response?.data || { error: msg } });
      Swal.fire({ icon: "error", title: `${title} Failed`, text: msg });
      return null;
    } finally {
      setBusy(false);
    }
  };

  if (!loadingPerms && !canView) {
    return (
      <Base title="Vi CPaaS Telephony">
        <div className="p-8 text-center bg-white rounded-xl shadow mt-6">
          <h3 className="text-xl font-bold text-slate-800 mb-2">Access Denied</h3>
          <p className="text-slate-500">You do not have permission to view CPaaS Telephony.</p>
        </div>
      </Base>
    );
  }

  return (
    <Base title="Vi CPaaS Telephony & OBD Console">
      <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-extrabold text-slate-800">Vi / MyVi CPaaS Integration Console</h1>
              {config?.mock_mode && (
                <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                  MOCK MODE ACTIVE
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              API v1.0.211 • Base URL: <span className="font-mono text-slate-700">{config?.base_url || "https://cts.myvi.in:8443/Cpaas/api/v1"}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={loadAllData}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl self-start"
          >
            <FiRefreshCw className="w-3.5 h-3.5" />
            Refresh Data
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setActiveTab(t.key);
                  setLastResult(null);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                  active
                    ? "bg-[#0F4C81] text-white shadow-sm"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: CTC */}
        {activeTab === "ctc" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wide">Initiate Click-to-Call</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  placeholder="CLI (Caller ID)"
                  value={ctcForm.cli}
                  onChange={(e) => setCtcForm({ ...ctcForm, cli: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  placeholder="Reference ID (auto if blank)"
                  value={ctcForm.reference_id}
                  onChange={(e) => setCtcForm({ ...ctcForm, reference_id: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  placeholder="A-Party (Agent No) *"
                  value={ctcForm.apartyno}
                  onChange={(e) => setCtcForm({ ...ctcForm, apartyno: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  placeholder="B-Party (Customer No) *"
                  value={ctcForm.bpartyno}
                  onChange={(e) => setCtcForm({ ...ctcForm, bpartyno: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={ctcForm.channelflag}
                  onChange={(e) => {
                    const cf = Number(e.target.value);
                    setCtcForm((p) => ({
                      ...p,
                      channelflag: cf,
                      recordingflag: cf === 1 && p.recordingflag === 2 ? 0 : p.recordingflag,
                    }));
                  }}
                  className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value={0}>Channel 0 (A rec)</option>
                  <option value={1}>Channel 1 (B rec)</option>
                </select>
                <select
                  value={ctcForm.dtmfflag}
                  onChange={(e) => setCtcForm({ ...ctcForm, dtmfflag: Number(e.target.value) })}
                  className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value={0}>DTMF 0 (Off)</option>
                  <option value={1}>DTMF 1 (B→A)</option>
                  <option value={2}>DTMF 2 (A→B)</option>
                </select>
                <select
                  value={ctcForm.recordingflag}
                  onChange={(e) => setCtcForm({ ...ctcForm, recordingflag: Number(e.target.value) })}
                  className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value={0}>Rec 0 (Normal)</option>
                  <option value={1}>Rec 1 (B init)</option>
                  {ctcForm.channelflag === 0 && <option value={2}>Rec 2 (A init)</option>}
                  <option value={3}>Rec 3 (None)</option>
                </select>
              </div>
              {canCreate && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    const res = await runAction("Initiate Call", () => cpaasService.initiateCall(ctcForm));
                    const cid = res?.message?.callid || res?.call_log?.call_id;
                    if (cid) setCtcCtrl((p) => ({ ...p, call_id: String(cid) }));
                  }}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
                >
                  Initiate Call
                </button>
              )}
            </div>

            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wide">Active Call Control & Hold Music</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  placeholder="CLI"
                  value={ctcCtrl.cli}
                  onChange={(e) => setCtcCtrl({ ...ctcCtrl, cli: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  placeholder="Call ID *"
                  value={ctcCtrl.call_id}
                  onChange={(e) => setCtcCtrl({ ...ctcCtrl, call_id: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  placeholder="C-Party No (Conf)"
                  value={ctcCtrl.cparty_number}
                  onChange={(e) => setCtcCtrl({ ...ctcCtrl, cparty_number: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction("Hold Call", () => cpaasService.holdOrResumeCall({ cli: ctcCtrl.cli, call_id: ctcCtrl.call_id, HoldorResume: "1" }))}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold"
                >
                  <FiPause className="w-3.5 h-3.5" /> Hold
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction("Resume Call", () => cpaasService.holdOrResumeCall({ cli: ctcCtrl.cli, call_id: ctcCtrl.call_id, HoldorResume: "0" }))}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold"
                >
                  <FiPlay className="w-3.5 h-3.5" /> Resume
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction("Add Conference", () => cpaasService.conferenceCall({ cli: ctcCtrl.cli, call_id: ctcCtrl.call_id, cparty_number: ctcCtrl.cparty_number }))}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold"
                >
                  <FiUsers className="w-3.5 h-3.5" /> Conference
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction("Disconnect Call", () => cpaasService.disconnectCall({ cli: ctcCtrl.cli, call_id: ctcCtrl.call_id }))}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                >
                  <FiPhoneOff className="w-3.5 h-3.5" /> Hangup
                </button>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => setHoldMusicFile(e.target.files?.[0] || null)}
                  className="flex-1 text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:font-semibold"
                />
                <button
                  type="button"
                  disabled={busy || !holdMusicFile}
                  onClick={() => runAction("Upload Hold Music", () => cpaasService.uploadHoldMusic(holdMusicFile))}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 disabled:opacity-40 text-white text-xs font-bold"
                >
                  <FiUpload className="w-3.5 h-3.5" /> Upload Hold Music
                </button>
              </div>
            </div>

            {/* Call Logs Table */}
            <div className="lg:col-span-12 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-sm font-extrabold text-slate-800 mb-3">Recent Click-to-Call Logs</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 uppercase">
                    <tr>
                      <th className="p-2.5">Call ID</th>
                      <th className="p-2.5">A-Party</th>
                      <th className="p-2.5">B-Party</th>
                      <th className="p-2.5">CRM Link</th>
                      <th className="p-2.5">Status</th>
                      <th className="p-2.5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {callLogs.length === 0 ? (
                      <tr><td colSpan={6} className="p-4 text-center text-slate-400">No calls logged yet</td></tr>
                    ) : (
                      callLogs.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="p-2.5 font-mono font-bold text-slate-800">{c.call_id || c.reference_id}</td>
                          <td className="p-2.5">{c.apartyno}</td>
                          <td className="p-2.5">{c.bpartyno}</td>
                          <td className="p-2.5">{c.lead_name || c.customer_name || "—"}</td>
                          <td className="p-2.5">
                            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">{c.status}</span>
                          </td>
                          <td className="p-2.5">
                            {c.call_id && (
                              <button
                                type="button"
                                onClick={() => setCtcCtrl((p) => ({ ...p, cli: c.cli, call_id: c.call_id }))}
                                className="text-indigo-600 hover:underline font-semibold"
                              >
                                Select
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: OBD CAMPAIGNS */}
        {activeTab === "obd" && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {[
                { key: "with_flow", label: "Create Campaign (With Flow)" },
                { key: "without_flow", label: "Create Campaign (Without Flow / Instant)" },
                { key: "ops", label: "Base Upload, Voice TTS, Ingestion & Control" },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setObdMode(m.key)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
                    obdMode === m.key
                      ? "bg-indigo-50 text-indigo-700 border-indigo-300"
                      : "bg-white text-slate-600 border-slate-200"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {obdMode === "with_flow" && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                <h2 className="text-sm font-extrabold text-slate-800 uppercase">Create OBD Campaign With Flow</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input placeholder="Flow ID *" value={flowForm.flowid} onChange={(e) => setFlowForm({ ...flowForm, flowid: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input placeholder="Campaign Name *" value={flowForm.name} onChange={(e) => setFlowForm({ ...flowForm, name: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input placeholder="Description *" value={flowForm.description} onChange={(e) => setFlowForm({ ...flowForm, description: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input type="date" value={flowForm.fromdate} onChange={(e) => setFlowForm({ ...flowForm, fromdate: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input type="date" value={flowForm.todate} onChange={(e) => setFlowForm({ ...flowForm, todate: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input placeholder="Dial Timeout (sec)" type="number" value={flowForm.dialtimeout} onChange={(e) => setFlowForm({ ...flowForm, dialtimeout: Number(e.target.value) })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input placeholder="From Time (HH:MM:SS)" value={flowForm.fromtime} onChange={(e) => setFlowForm({ ...flowForm, fromtime: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input placeholder="To Time (HH:MM:SS)" value={flowForm.totime} onChange={(e) => setFlowForm({ ...flowForm, totime: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <div className="flex gap-2">
                    <select value={flowForm.retryintervaltype} onChange={(e) => setFlowForm({ ...flowForm, retryintervaltype: e.target.value })} className="flex-1 px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                      <option value="0">Retry: Minutes</option>
                      <option value="1">Retry: Days</option>
                    </select>
                    <input type="number" title="Interval" value={flowForm.retryintervalvalue} onChange={(e) => setFlowForm({ ...flowForm, retryintervalvalue: Number(e.target.value) })} className="w-16 px-2 py-2 text-xs border border-slate-300 rounded-lg" />
                    <input type="number" title="Retry Count" value={flowForm.retrycount} onChange={(e) => setFlowForm({ ...flowForm, retrycount: Number(e.target.value) })} className="w-16 px-2 py-2 text-xs border border-slate-300 rounded-lg" />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    const res = await runAction("Create Flow Campaign", () => cpaasService.createFlowCampaign(flowForm));
                    const ck = res?.campainKey || res?.local_campaign?.campaign_key;
                    if (ck) setObdOps((p) => ({ ...p, campaign_ID: ck }));
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#0F4C81] hover:bg-indigo-800 text-white text-sm font-bold"
                >
                  Create Campaign With Flow
                </button>
              </div>
            )}

            {obdMode === "without_flow" && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                <h2 className="text-sm font-extrabold text-slate-800 uppercase">Create OBD Campaign Without Flow</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input placeholder="Campaign Name *" value={noFlowForm.campaign_Name} onChange={(e) => setNoFlowForm({ ...noFlowForm, campaign_Name: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input placeholder="Description *" value={noFlowForm.description} onChange={(e) => setNoFlowForm({ ...noFlowForm, description: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <select value={noFlowForm.campaign_Type} onChange={(e) => setNoFlowForm({ ...noFlowForm, campaign_Type: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                    <option value="3">Type 3 - Dynamic OBD</option>
                    <option value="5">Type 5 - Instant OBD</option>
                  </select>
                  <input placeholder="DNI (10 digits)" value={noFlowForm.dni} onChange={(e) => setNoFlowForm({ ...noFlowForm, dni: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input type="date" value={noFlowForm.from_Date} onChange={(e) => setNoFlowForm({ ...noFlowForm, from_Date: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input type="date" value={noFlowForm.to_Date} onChange={(e) => setNoFlowForm({ ...noFlowForm, to_Date: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input placeholder="From Time (HH:MM:SS)" value={noFlowForm.from_Time} onChange={(e) => setNoFlowForm({ ...noFlowForm, from_Time: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input placeholder="To Time (HH:MM:SS)" value={noFlowForm.to_Time} onChange={(e) => setNoFlowForm({ ...noFlowForm, to_Time: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input placeholder="Dial Timeout (min 15s)" value={noFlowForm.dial_Timeout} onChange={(e) => setNoFlowForm({ ...noFlowForm, dial_Timeout: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <select value={noFlowForm.api_Req} onChange={(e) => setNoFlowForm({ ...noFlowForm, api_Req: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                    <option value="n">Pingback API: No</option>
                    <option value="y">Pingback API: Yes</option>
                  </select>
                  <input placeholder="Pingback URL" value={noFlowForm.pingback_URL} onChange={(e) => setNoFlowForm({ ...noFlowForm, pingback_URL: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg sm:col-span-2" />
                  <select value={noFlowForm.dtmf_Req} onChange={(e) => setNoFlowForm({ ...noFlowForm, dtmf_Req: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                    <option value="n">DTMF Required: No</option>
                    <option value="y">DTMF Required: Yes</option>
                  </select>
                  <select value={noFlowForm.dtmf_Expect_Type} onChange={(e) => setNoFlowForm({ ...noFlowForm, dtmf_Expect_Type: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                    <option value="v">v - Fixed values</option>
                    <option value="f">f - Fixed length</option>
                    <option value="r">r - Within range</option>
                    <option value="a">a - Any</option>
                  </select>
                  <input placeholder="DTMF Values (comma-sep)" value={noFlowForm.dtmfValuesCsv} onChange={(e) => setNoFlowForm({ ...noFlowForm, dtmfValuesCsv: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {[
                    ["welcome_Prompt", "Welcome Prompt"],
                    ["IsWelcomeWithDynamicVoice", "Dynamic Welcome"],
                    ["IsCampaignWithDynamicVoice", "Dynamic Campaign"],
                    ["thanks_Prompt", "Thanks Prompt"],
                  ].map(([k, lbl]) => (
                    <label key={k} className="flex items-center gap-2 p-2 rounded-lg border border-slate-200">
                      <input
                        type="checkbox"
                        checked={noFlowForm[k] === "y"}
                        onChange={(e) => setNoFlowForm({ ...noFlowForm, [k]: e.target.checked ? "y" : "n" })}
                      />
                      <span className="font-semibold text-slate-700">{lbl}</span>
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    const dtmfArr = noFlowForm.dtmfValuesCsv
                      .split(",")
                      .map((x) => x.trim())
                      .filter(Boolean)
                      .map((x) => (Number.isNaN(Number(x)) ? x : Number(x)));
                    const payload = { ...noFlowForm, Dtmf_Values: dtmfArr };
                    const res = await runAction("Create OBD Campaign", () => cpaasService.createObdCampaignWithoutFlow(payload));
                    const cid = res?.campaign_ID || res?.local_campaign?.campaign_key;
                    if (cid) setObdOps((p) => ({ ...p, campaign_ID: cid }));
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#0F4C81] hover:bg-indigo-800 text-white text-sm font-bold"
                >
                  Create OBD Campaign (No Flow)
                </button>
              </div>
            )}

            {obdMode === "ops" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Left: Status, Start/Stop, Modify, DNI */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                  <h3 className="text-sm font-extrabold text-slate-800 uppercase">Campaign Control & Metadata</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input placeholder="Campaign ID / Key *" value={obdOps.campaign_ID} onChange={(e) => setObdOps({ ...obdOps, campaign_ID: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                    <input placeholder="Flow ID (for Active DNI)" value={obdOps.flowId} onChange={(e) => setObdOps({ ...obdOps, flowId: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => runAction("Campaign Status", () => cpaasService.getCampaignStatus({ campaign_ID: obdOps.campaign_ID }), false)} className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold">Get Status</button>
                    <button type="button" onClick={() => runAction("Sample Base Heads", () => cpaasService.getSampleBaseHeads({ campaign_ID: obdOps.campaign_ID }), false)} className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold">Sample Heads</button>
                    <button type="button" onClick={() => runAction("Active DNI List", () => cpaasService.getActiveDniList({ flowId: obdOps.flowId }), false)} className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold">Active DNIs</button>
                    <button type="button" onClick={() => runAction("Start Campaign", () => cpaasService.startOrStopCampaign({ campaign_ID: obdOps.campaign_ID, status: "S" }))} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold">Start (S)</button>
                    <button type="button" onClick={() => runAction("Pause Campaign", () => cpaasService.startOrStopCampaign({ campaign_ID: obdOps.campaign_ID, status: "P" }))} className="px-3 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold">Pause (P)</button>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <div className="text-xs font-bold text-slate-600">Modify Campaign Window</div>
                    <div className="grid grid-cols-2 gap-2">
                      <input type="date" value={obdOps.from_Date} onChange={(e) => setObdOps({ ...obdOps, from_Date: e.target.value })} className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
                      <input type="date" value={obdOps.to_Date} onChange={(e) => setObdOps({ ...obdOps, to_Date: e.target.value })} className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
                      <input value={obdOps.from_Time} onChange={(e) => setObdOps({ ...obdOps, from_Time: e.target.value })} className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
                      <input value={obdOps.to_Time} onChange={(e) => setObdOps({ ...obdOps, to_Time: e.target.value })} className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runAction("Modify Campaign", () =>
                          cpaasService.modifyCampaign({
                            campaign_ID: obdOps.campaign_ID,
                            from_Date: obdOps.from_Date,
                            to_Date: obdOps.to_Date,
                            from_Time: obdOps.from_Time,
                            to_Time: obdOps.to_Time,
                          })
                        )
                      }
                      className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold"
                    >
                      Modify Window
                    </button>
                  </div>

                  {/* Base File Upload */}
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <div className="text-xs font-bold text-slate-600">Upload Campaign Base File</div>
                    <div className="flex gap-2">
                      <select value={obdOps.baseMode} onChange={(e) => setObdOps({ ...obdOps, baseMode: e.target.value })} className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
                        <option value="with_flow">With Flow (campaignBaseLoad)</option>
                        <option value="without_flow">Without Flow (APICampaignBaseLoad)</option>
                      </select>
                      <input placeholder="DNI" value={obdOps.dni} onChange={(e) => setObdOps({ ...obdOps, dni: e.target.value })} className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
                    </div>
                    <div className="flex gap-2 items-center">
                      <input type="file" onChange={(e) => setObdOps({ ...obdOps, baseFile: e.target.files?.[0] || null })} className="flex-1 text-xs" />
                      <button
                        type="button"
                        disabled={!obdOps.baseFile}
                        onClick={() =>
                          runAction("Upload Base File", () =>
                            obdOps.baseMode === "with_flow"
                              ? cpaasService.uploadCampaignBase(obdOps.campaign_ID, obdOps.baseFile)
                              : cpaasService.uploadApiCampaignBase(obdOps.campaign_ID, obdOps.dni, obdOps.baseFile)
                          )
                        }
                        className="px-4 py-2 rounded-lg bg-slate-800 text-white text-xs font-bold disabled:opacity-40"
                      >
                        Upload Base
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right: Voice Upload & JSON Ingestion */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-sm font-extrabold text-slate-800 uppercase">Upload Dynamic Voice / TTS</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <select value={obdOps.voice_File_Type} onChange={(e) => setObdOps({ ...obdOps, voice_File_Type: e.target.value })} className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                        <option value="W">W - Welcome Prompt</option>
                        <option value="C">C - Campaign Prompt (Mandatory)</option>
                        <option value="R">R - Retry Limit Exceeded</option>
                        <option value="T">T - Thanks Prompt</option>
                        <option value="N">N - No Input Prompt</option>
                        <option value="O">O - Wrong Input Prompt</option>
                      </select>
                      <select value={obdOps.voiceSourceType} onChange={(e) => setObdOps({ ...obdOps, voiceSourceType: e.target.value })} className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                        <option value="text">TTS Text (text_1 + lang_1)</option>
                        <option value="variable">Variable (variable_1 + lang_1)</option>
                        <option value="file">Audio File (file_1)</option>
                      </select>
                    </div>
                    {obdOps.voiceSourceType === "file" ? (
                      <input type="file" accept="audio/*" onChange={(e) => setObdOps({ ...obdOps, voiceFile: e.target.files?.[0] || null })} className="w-full text-xs" />
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          placeholder={obdOps.voiceSourceType === "variable" ? "Variable name (e.g. name)" : "TTS Script Text"}
                          value={obdOps.voiceSourceType === "variable" ? obdOps.voiceVariable : obdOps.voiceText}
                          onChange={(e) =>
                            setObdOps(
                              obdOps.voiceSourceType === "variable"
                                ? { ...obdOps, voiceVariable: e.target.value }
                                : { ...obdOps, voiceText: e.target.value }
                            )
                          }
                          className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <select value={obdOps.voiceLang} onChange={(e) => setObdOps({ ...obdOps, voiceLang: e.target.value })} className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                          {LANGUAGES.map((l) => (
                            <option key={l.code} value={l.code}>{l.name}</option>
                          ))}
                        </select>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const fd = new FormData();
                        fd.append("campaign_ID", obdOps.campaign_ID);
                        fd.append("voice_File_Type", obdOps.voice_File_Type);
                        if (obdOps.voiceSourceType === "file" && obdOps.voiceFile) {
                          fd.append("file_1", obdOps.voiceFile);
                        } else if (obdOps.voiceSourceType === "variable") {
                          fd.append("variable_1", obdOps.voiceVariable);
                          fd.append("lang_1", obdOps.voiceLang);
                        } else {
                          fd.append("text_1", obdOps.voiceText);
                          fd.append("lang_1", obdOps.voiceLang);
                        }
                        runAction("Upload Dynamic Voice", () => cpaasService.uploadDynamicVoice(fd), false);
                      }}
                      className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold"
                    >
                      Upload Voice Prompt
                    </button>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <h3 className="text-sm font-extrabold text-slate-800 uppercase">JSON Data Ingestion</h3>
                    <select value={obdOps.ingestionType} onChange={(e) => setObdOps({ ...obdOps, ingestionType: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                      <option value="static">Static Campaign JSON (staticCampaignDataIngestion)</option>
                      <option value="static_enc">Static Encrypted JSON (loadStaticOBDCampaignBaseEncrypted)</option>
                      <option value="dynamic">Dynamic Campaign JSON (dynamicCampaignDataIngestion)</option>
                      <option value="dynamic_enc">Dynamic Encrypted JSON (loadDynamicOBDCampaignBaseEncrypted)</option>
                      <option value="instant">Instant OBD JSON (instantobdCampaignDataIngestion)</option>
                    </select>
                    <textarea
                      rows={4}
                      value={obdOps.recordsJson}
                      onChange={(e) => setObdOps({ ...obdOps, recordsJson: e.target.value })}
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        let parsed = [];
                        try {
                          parsed = JSON.parse(obdOps.recordsJson);
                        } catch {
                          Swal.fire({ icon: "error", title: "Invalid JSON", text: "Records must be a valid JSON array." });
                          return;
                        }
                        const body = { campaign_ID: obdOps.campaign_ID, dni: obdOps.dni, Records: parsed };
                        const fnMap = {
                          static: cpaasService.ingestStaticData,
                          static_enc: cpaasService.ingestStaticEncrypted,
                          dynamic: cpaasService.ingestDynamicData,
                          dynamic_enc: cpaasService.ingestDynamicEncrypted,
                          instant: cpaasService.ingestInstantObdData,
                        };
                        runAction("Ingest OBD Records", () => fnMap[obdOps.ingestionType](body), false);
                      }}
                      className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                    >
                      Submit Records
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Local Campaigns Table */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-sm font-extrabold text-slate-800 mb-3">CRM OBD Campaign Registry</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 uppercase">
                    <tr>
                      <th className="p-2.5">Name</th>
                      <th className="p-2.5">Mode</th>
                      <th className="p-2.5">Campaign Key</th>
                      <th className="p-2.5">Ref ID</th>
                      <th className="p-2.5">Window</th>
                      <th className="p-2.5">Status</th>
                      <th className="p-2.5">Select</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {campaigns.length === 0 ? (
                      <tr><td colSpan={7} className="p-4 text-center text-slate-400">No campaigns created yet</td></tr>
                    ) : (
                      campaigns.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="p-2.5 font-bold text-slate-800">{c.name}</td>
                          <td className="p-2.5">{c.mode}</td>
                          <td className="p-2.5 font-mono">{c.campaign_key || "—"}</td>
                          <td className="p-2.5 font-mono">{c.campaign_ref_id || "—"}</td>
                          <td className="p-2.5">{c.from_date} → {c.to_date}</td>
                          <td className="p-2.5"><span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold">{c.status}</span></td>
                          <td className="p-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                setObdOps((p) => ({ ...p, campaign_ID: c.campaign_key, dni: c.dni || p.dni }));
                                setObdMode("ops");
                              }}
                              className="text-indigo-600 hover:underline font-bold"
                            >
                              Operate
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SCHEMA API */}
        {activeTab === "schema" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-extrabold text-slate-800 uppercase">Flow Schema Data & Variable Loader</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input placeholder="Flow ID *" value={schemaForm.flowid} onChange={(e) => setSchemaForm({ ...schemaForm, flowid: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input placeholder="Schema UID (e.g. schema_45) *" value={schemaForm.schemauid} onChange={(e) => setSchemaForm({ ...schemaForm, schemauid: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <label className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold">
                <input type="checkbox" checked={schemaForm.append} onChange={(e) => setSchemaForm({ ...schemaForm, append: e.target.checked })} />
                Append Data (instead of replace)
              </label>
            </div>
            <textarea
              rows={5}
              value={schemaForm.dataJson}
              onChange={(e) => setSchemaForm({ ...schemaForm, dataJson: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => runAction("View Schema Data", () => cpaasService.getSchemaData({ flowid: schemaForm.flowid, schemauid: schemaForm.schemauid }), false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold"
              >
                View Schema Data
              </button>
              <button
                type="button"
                onClick={() => {
                  let dataArr = [];
                  try {
                    dataArr = JSON.parse(schemaForm.dataJson);
                  } catch {
                    Swal.fire({ icon: "error", title: "Invalid JSON", text: "Schema data must be a JSON array." });
                    return;
                  }
                  runAction("Load Schema Variables", () =>
                    cpaasService.loadSchemaVariables({
                      flowid: schemaForm.flowid,
                      schemauid: schemaForm.schemauid,
                      append: schemaForm.append,
                      data: dataArr,
                    }), false
                  );
                }}
                className="px-4 py-2 rounded-xl bg-[#0F4C81] text-white text-xs font-bold"
              >
                Load Schema Variables
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: PULL REPORTS */}
        {activeTab === "reports" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-800 uppercase">Pull Call Details Report</h2>
              <div className="flex gap-2">
                <button type="button" onClick={() => setReportForm({ ...reportForm, mode: "date" })} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${reportForm.mode === "date" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"}`}>By Date</button>
                <button type="button" onClick={() => setReportForm({ ...reportForm, mode: "timestamp" })} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${reportForm.mode === "timestamp" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"}`}>By Timestamp</button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input placeholder="Service DNI" value={reportForm.dni} onChange={(e) => setReportForm({ ...reportForm, dni: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <select value={reportForm.calltype} onChange={(e) => setReportForm({ ...reportForm, calltype: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                <option value="1">1 - Inbound</option>
                <option value="2">2 - Outbound (needs Campaign ID)</option>
                <option value="3">3 - Click-to-Call</option>
                {reportForm.mode === "date" && <option value="4">4 - Outbound Summary (needs Campaign ID)</option>}
              </select>
              <input placeholder="Campaign ID (for calltype 2 / 4)" value={reportForm.campaignid} onChange={(e) => setReportForm({ ...reportForm, campaignid: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              {reportForm.mode === "date" ? (
                <>
                  <input placeholder="From Date (DD/MM/YYYY)" value={reportForm.fromdate} onChange={(e) => setReportForm({ ...reportForm, fromdate: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input placeholder="To Date (DD/MM/YYYY)" value={reportForm.todate} onChange={(e) => setReportForm({ ...reportForm, todate: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                </>
              ) : (
                <>
                  <input placeholder="From (DD/MM/YYYY HH:mm:ss)" value={reportForm.fromdatetime} onChange={(e) => setReportForm({ ...reportForm, fromdatetime: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input placeholder="To (DD/MM/YYYY HH:mm:ss)" value={reportForm.todatetime} onChange={(e) => setReportForm({ ...reportForm, todatetime: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                </>
              )}
              <input placeholder="Call ID (optional)" value={reportForm.call_id} onChange={(e) => setReportForm({ ...reportForm, call_id: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <button
              type="button"
              onClick={() =>
                runAction(
                  "Pull Call Report",
                  () =>
                    reportForm.mode === "date"
                      ? cpaasService.pullReport({
                          dni: reportForm.dni,
                          fromdate: reportForm.fromdate,
                          todate: reportForm.todate,
                          calltype: reportForm.calltype,
                          campaignid: reportForm.campaignid,
                          call_id: reportForm.call_id,
                        })
                      : cpaasService.pullReportByTimestamp({
                          dni: reportForm.dni,
                          fromdatetime: reportForm.fromdatetime,
                          todatetime: reportForm.todatetime,
                          calltype: reportForm.calltype,
                          campaignid: reportForm.campaignid,
                          call_id: reportForm.call_id,
                        }),
                  false
                )
              }
              className="px-5 py-2.5 rounded-xl bg-[#0F4C81] text-white text-sm font-bold"
            >
              Fetch Call Report
            </button>
          </div>
        )}

        {/* TAB 5: STREAMING API */}
        {activeTab === "streaming" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-extrabold text-slate-800 uppercase">Real-Time Audio Streaming & C2C Stream Control</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input placeholder="DNI *" value={streamForm.dni} onChange={(e) => setStreamForm({ ...streamForm, dni: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input placeholder="Call ID (for Start Streaming)" value={streamForm.call_id} onChange={(e) => setStreamForm({ ...streamForm, call_id: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input placeholder="Room ID (for Stop Streaming)" value={streamForm.roomid} onChange={(e) => setStreamForm({ ...streamForm, roomid: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">streaming JSON</label>
                <textarea rows={4} value={streamForm.streamingJson} onChange={(e) => setStreamForm({ ...streamForm, streamingJson: e.target.value })} className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">custombody JSON</label>
                <textarea rows={4} value={streamForm.custombodyJson} onChange={(e) => setStreamForm({ ...streamForm, custombodyJson: e.target.value })} className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">headers JSON</label>
                <textarea rows={4} value={streamForm.headersJson} onChange={(e) => setStreamForm({ ...streamForm, headersJson: e.target.value })} className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg" />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  try {
                    const body = {
                      call_id: streamForm.call_id,
                      dni: streamForm.dni,
                      streaming: JSON.parse(streamForm.streamingJson),
                      custombody: JSON.parse(streamForm.custombodyJson),
                      headers: JSON.parse(streamForm.headersJson),
                    };
                    runAction("Start Streaming", () => cpaasService.startStreaming(body), false);
                  } catch {
                    Swal.fire({ icon: "error", title: "Invalid JSON" });
                  }
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                Start Streaming
              </button>
              <button
                type="button"
                onClick={() => runAction("Stop Streaming", () => cpaasService.stopStreaming({ roomid: streamForm.roomid, dni: streamForm.dni }), false)}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
              >
                Stop Streaming
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    const body = {
                      dni: streamForm.dni,
                      streaming: JSON.parse(streamForm.streamingJson),
                      custombody: JSON.parse(streamForm.custombodyJson),
                      headers: JSON.parse(streamForm.headersJson),
                    };
                    runAction("Save C2C Streaming Settings", () => cpaasService.setC2cStreamingSettings(body), false);
                  } catch {
                    Swal.fire({ icon: "error", title: "Invalid JSON" });
                  }
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
              >
                C2C Streaming Settings
              </button>
              <button
                type="button"
                onClick={() => runAction("Start C2C Stream", () => cpaasService.controlC2cStreaming({ dni: streamForm.dni, Action: 1 }), false)}
                className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold"
              >
                C2C Control: Start (1)
              </button>
              <button
                type="button"
                onClick={() => runAction("Stop C2C Stream", () => cpaasService.controlC2cStreaming({ dni: streamForm.dni, Action: 0 }), false)}
                className="px-4 py-2 rounded-xl bg-slate-700 text-white text-xs font-bold"
              >
                C2C Control: Stop (0)
              </button>
            </div>
          </div>
        )}

        {/* TAB 6: SETTINGS, AUTH TEST & LOGS */}
        {activeTab === "settings" && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-slate-800 uppercase">CPaaS Credentials & Global Settings</h2>
                <label className="flex items-center gap-2 text-xs font-bold text-amber-800 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
                  <input
                    type="checkbox"
                    checked={Boolean(cfgForm.mock_mode)}
                    onChange={(e) => setCfgForm({ ...cfgForm, mock_mode: e.target.checked })}
                  />
                  Mock / Sandbox Mode (test without onboarding credentials)
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input placeholder="Base URL" value={cfgForm.base_url || ""} onChange={(e) => setCfgForm({ ...cfgForm, base_url: e.target.value })} className="px-3 py-2 text-xs border border-slate-300 rounded-lg sm:col-span-2" />
                <input placeholder="Webhook Secret (optional)" value={cfgForm.webhook_secret || ""} onChange={(e) => setCfgForm({ ...cfgForm, webhook_secret: e.target.value })} className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
                <input placeholder="Default CLI" value={cfgForm.default_cli || ""} onChange={(e) => setCfgForm({ ...cfgForm, default_cli: e.target.value })} className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
                <input placeholder="Default DNI" value={cfgForm.default_dni || ""} onChange={(e) => setCfgForm({ ...cfgForm, default_dni: e.target.value })} className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
                <input placeholder="Default Flow ID" value={cfgForm.default_flow_id || ""} onChange={(e) => setCfgForm({ ...cfgForm, default_flow_id: e.target.value })} className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  ["ctc", "CTC API"],
                  ["obd", "OBD Campaign API"],
                  ["schema", "Flow Schema API"],
                  ["report", "Pull Report API"],
                  ["streaming", "Streaming API"],
                ].map(([svc, label]) => (
                  <div key={svc} className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-700">{label}</span>
                      {config?.[`has_${svc}_password`] && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                          <FiCheckCircle className="w-3 h-3" /> Password Saved
                        </span>
                      )}
                    </div>
                    <input
                      placeholder={`${label} Username`}
                      value={cfgForm[`${svc}_username`] || ""}
                      onChange={(e) => setCfgForm({ ...cfgForm, [`${svc}_username`]: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                    <input
                      type="password"
                      placeholder="New Password (blank keeps existing)"
                      value={cfgForm[`${svc}_password`] || ""}
                      onChange={(e) => setCfgForm({ ...cfgForm, [`${svc}_password`]: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => runAction(`Test ${label} Auth`, () => cpaasService.testAuth(svc, { dni: cfgForm.default_dni || "" }), false)}
                      className="w-full py-1.5 rounded-lg bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold"
                    >
                      Test {svc.toUpperCase()} AuthToken
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => runAction("Save CPaaS Settings", () => cpaasService.updateConfig(cfgForm))}
                className="px-5 py-2.5 rounded-xl bg-[#0F4C81] hover:bg-indigo-800 text-white text-sm font-bold"
              >
                Save CPaaS Configuration
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <h3 className="text-sm font-extrabold text-slate-800 mb-3">Recent CPaaS API Audit Logs</h3>
                <div className="max-h-72 overflow-y-auto space-y-2">
                  {apiLogs.length === 0 ? (
                    <p className="text-xs text-slate-400">No API calls logged yet.</p>
                  ) : (
                    apiLogs.map((l) => (
                      <div key={l.id} className="p-2.5 rounded-lg border border-slate-100 bg-slate-50 text-xs flex items-center justify-between gap-2">
                        <div>
                          <div className="font-mono font-bold text-slate-800">{l.endpoint}</div>
                          <div className="text-[11px] text-slate-500">
                            {l.service.toUpperCase()} • HTTP {l.http_status || "ERR"} {l.is_mock ? "• MOCK" : ""}
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${l.success ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                          {l.success ? "OK" : "FAIL"}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <h3 className="text-sm font-extrabold text-slate-800 mb-3">Received OBD Pingback Webhooks</h3>
                <div className="text-[11px] text-slate-500 mb-2 font-mono">
                  Webhook Endpoint: /api/cpaas/webhooks/obd-pingback/
                </div>
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {webhookEvents.length === 0 ? (
                    <p className="text-xs text-slate-400">No webhook events received yet.</p>
                  ) : (
                    webhookEvents.map((w) => (
                      <div key={w.id} className="p-2.5 rounded-lg border border-slate-100 bg-slate-50 text-xs">
                        <div className="font-bold text-slate-700">{w.event_type} ({w.source_ip || "unknown"})</div>
                        <pre className="text-[11px] font-mono text-slate-600 mt-1 whitespace-pre-wrap">{JSON.stringify(w.payload)}</pre>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {lastResult && <JsonResultBox title={lastResult.title} data={lastResult.data} />}
      </div>
    </Base>
  );
}
