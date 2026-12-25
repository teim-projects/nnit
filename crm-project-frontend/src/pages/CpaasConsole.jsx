import React, { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import {
  FiPhoneCall,
  FiRefreshCw,
  FiPlay,
  FiPause,
  FiPhoneOff,
  FiUsers,
  FiUpload,
  FiSettings,
  FiCheckCircle,
  FiCopy,
  FiGitMerge,
} from "react-icons/fi";
import Base from "../components/Base";
import { useModulePermissions } from "../hooks/useAuth";
import cpaasService from "../services/cpaasService";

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
  const [activeTab, setActiveTab] = useState("ctc"); // "ctc" | "routing" | "settings"
  const [config, setConfig] = useState(null);
  const [cfgForm, setCfgForm] = useState({});
  const [lastResult, setLastResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [callLogs, setCallLogs] = useState([]);
  const [routeLogs, setRouteLogs] = useState([]);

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

  const loadAllData = useCallback(async () => {
    try {
      const [cfg, calls, routes] = await Promise.all([
        cpaasService.getConfig().catch(() => null),
        cpaasService.getCallLogs().catch(() => []),
        cpaasService.getRouteLogs().catch(() => []),
      ]);
      if (cfg) {
        setConfig(cfg);
        setCfgForm({
          base_url: cfg.base_url || "",
          default_cli: cfg.default_cli || "",
          default_dni: cfg.default_dni || "",
          ctc_agent_numbers: Array.isArray(cfg.ctc_agent_numbers)
            ? cfg.ctc_agent_numbers.join(", ")
            : (cfg.ctc_agent_numbers || ""),
          ctc_username: cfg.ctc_username || "",
          ctc_password: "",
          webhook_secret: "",
          mock_mode: Boolean(cfg.mock_mode),
        });
        const savedAgents = Array.isArray(cfg.ctc_agent_numbers)
          ? cfg.ctc_agent_numbers.filter(Boolean)
          : [];
        setCtcForm((p) => ({
          ...p,
          cli: p.cli || cfg.default_cli || "",
          apartyno:
            savedAgents.length > 0
              ? savedAgents.includes(p.apartyno)
                ? p.apartyno
                : savedAgents[0]
              : p.apartyno,
        }));
        setCtcCtrl((p) => ({ ...p, cli: p.cli || cfg.default_cli || "" }));
      }
      setCallLogs(Array.isArray(calls) ? calls : calls?.results || []);
      setRouteLogs(Array.isArray(routes) ? routes : routes?.results || []);
    } catch (e) {
      console.error("Failed loading Click-to-Call data", e);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const runAction = async (title, fn, refresh = true) => {
    setBusy(true);
    try {
      const res = await fn();
      setLastResult({ title, data: res });
      if (refresh) loadAllData();
      return res;
    } catch (err) {
      const msg = formatError(err);
      Swal.fire({ icon: "error", title: `${title} Failed`, text: msg });
      setLastResult({ title: `${title} (Error)`, data: err?.response?.data || { error: msg } });
      return null;
    } finally {
      setBusy(false);
    }
  };

  if (!loadingPerms && !canView) {
    return (
      <Base title="Click-to-Call">
        <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 shadow-sm mt-6">
          <h3 className="text-xl font-bold text-slate-800 mb-2">Access Denied</h3>
          <p className="text-slate-500">You do not have permission to access Click-to-Call.</p>
        </div>
      </Base>
    );
  }

  return (
    <Base title="Click-to-Call (Vi CPaaS)">
      <div className="space-y-5">
        {/* Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="p-3 rounded-xl bg-gradient-to-br from-[#0F4C81] to-indigo-700 text-white">
              <FiPhoneCall className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
                Click-to-Call (CTC)
                {config?.mock_mode && (
                  <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                    Mock Mode
                  </span>
                )}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Vi CPaaS bridge calling, active call control, hold music &amp; call logs
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadAllData}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
          >
            <FiRefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        {/* Minimal Tabs: Click-to-Call & Settings */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab("ctc");
              setLastResult(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
              activeTab === "ctc"
                ? "bg-[#0F4C81] text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <FiPhoneCall className="w-4 h-4" />
            Click-to-Call (CTC)
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("routing");
              setLastResult(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
              activeTab === "routing"
                ? "bg-[#0F4C81] text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <FiGitMerge className="w-4 h-4" />
            VMN Route Lookup
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("settings");
              setLastResult(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
              activeTab === "settings"
                ? "bg-[#0F4C81] text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <FiSettings className="w-4 h-4" />
            Settings
          </button>
        </div>

        {activeTab === "ctc" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Initiate Call Card */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wide">
              Initiate Click-to-Call
            </h2>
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
              {Array.isArray(config?.ctc_agent_numbers) && config.ctc_agent_numbers.length > 0 ? (
                <select
                  value={ctcForm.apartyno}
                  onChange={(e) => setCtcForm({ ...ctcForm, apartyno: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-medium text-slate-800"
                  title="Select configured Agent Number (A-Party)"
                >
                  {config.ctc_agent_numbers.map((num) => (
                    <option key={num} value={num}>
                      Agent: {num}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  placeholder="A-Party (Agent No) *"
                  value={ctcForm.apartyno}
                  onChange={(e) => setCtcForm({ ...ctcForm, apartyno: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              )}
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
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold"
              >
                Initiate Call
              </button>
            )}
          </div>

          {/* Active Call Control Card */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wide">
              Active Call Control &amp; Hold Music
            </h2>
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
                onClick={() =>
                  runAction("Hold Call", () =>
                    cpaasService.holdOrResumeCall({
                      cli: ctcCtrl.cli,
                      call_id: ctcCtrl.call_id,
                      HoldorResume: "1",
                    })
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold"
              >
                <FiPause className="w-3.5 h-3.5" /> Hold
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction("Resume Call", () =>
                    cpaasService.holdOrResumeCall({
                      cli: ctcCtrl.cli,
                      call_id: ctcCtrl.call_id,
                      HoldorResume: "0",
                    })
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold"
              >
                <FiPlay className="w-3.5 h-3.5" /> Resume
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction("Add Conference", () =>
                    cpaasService.conferenceCall({
                      cli: ctcCtrl.cli,
                      call_id: ctcCtrl.call_id,
                      cparty_number: ctcCtrl.cparty_number,
                    })
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold"
              >
                <FiUsers className="w-3.5 h-3.5" /> Conference
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction("Disconnect Call", () =>
                    cpaasService.disconnectCall({
                      cli: ctcCtrl.cli,
                      call_id: ctcCtrl.call_id,
                    })
                  )
                }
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
                    <tr>
                      <td colSpan={6} className="p-4 text-center text-slate-400">
                        No calls logged yet
                      </td>
                    </tr>
                  ) : (
                    callLogs.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="p-2.5 font-mono font-bold text-slate-800">
                          {c.call_id || c.reference_id}
                        </td>
                        <td className="p-2.5">{c.apartyno}</td>
                        <td className="p-2.5">{c.bpartyno}</td>
                        <td className="p-2.5">{c.lead_name || c.customer_name || "—"}</td>
                        <td className="p-2.5">
                          <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
                            {c.status}
                          </span>
                        </td>
                        <td className="p-2.5">
                          {c.call_id && (
                            <button
                              type="button"
                              onClick={() =>
                                setCtcCtrl((p) => ({ ...p, cli: c.cli, call_id: c.call_id }))
                              }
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

        {activeTab === "routing" && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wide">
                    Customer Routing API — Route Lookup
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Give this HTTPS endpoint to your telecom platform (Vi / MyVi). It returns <b>b_party</b> to patch VMN calls.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText("/route/lookup");
                    Swal.fire({ icon: "success", title: "Path Copied", text: "/route/lookup", timer: 1200, showConfirmButton: false });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg"
                >
                  <FiCopy className="w-3.5 h-3.5" />
                  Copy Path
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-900 text-slate-100 font-mono whitespace-pre-wrap">{`POST /route/lookup  (HTTPS, application/json)\n{\n  "caller_number": "9XXXXXXXXX",\n  "vmn": "9XXXXXXXXX",\n  "call_id": "a1b2c3d4-0001"\n}`}</div>
                <div className="p-3 rounded-xl bg-slate-900 text-emerald-300 font-mono whitespace-pre-wrap">{`HTTP 200 OK\n{\n  "status": "success",\n  "b_party": "8XXXXXXXXX"\n}`}</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wide mb-3">
                Prepared VMN Routes (Pending / Matched / Expired)
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-2.5">Agent (Caller)</th>
                      <th className="p-2.5">VMN</th>
                      <th className="p-2.5">Customer (B-Party)</th>
                      <th className="p-2.5">Lead / Customer</th>
                      <th className="p-2.5">Call ID</th>
                      <th className="p-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {routeLogs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-6 text-center text-slate-400">
                          No prepared VMN routes yet. Click the Call button on any Lead and choose &quot;VMN Dialer (Route Patch)&quot;.
                        </td>
                      </tr>
                    ) : (
                      routeLogs.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="p-2.5 font-mono">{r.caller_number}</td>
                          <td className="p-2.5 font-mono font-bold text-slate-800">{r.display_vmn || r.vmn}</td>
                          <td className="p-2.5 font-mono">{r.b_party}</td>
                          <td className="p-2.5">{r.lead_name || r.customer_name || "—"}</td>
                          <td className="p-2.5 font-mono">{r.call_id || "—"}</td>
                          <td className="p-2.5">
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                                r.status === "MATCHED"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : r.status === "PENDING"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-200 text-slate-600"
                              }`}
                            >
                              {r.status}
                            </span>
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

        {activeTab === "settings" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wide">
                Click-to-Call Settings
              </h2>
              <label className="flex items-center gap-2 text-xs font-bold text-amber-800 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(cfgForm.mock_mode)}
                  onChange={(e) => setCfgForm({ ...cfgForm, mock_mode: e.target.checked })}
                />
                Mock Mode (test without real call)
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Base URL</label>
                <input
                  placeholder="https://cts.myvi.in:8443/Cpaas/api/v1"
                  value={cfgForm.base_url || ""}
                  onChange={(e) => setCfgForm({ ...cfgForm, base_url: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Default CLI (Caller ID)</label>
                <input
                  placeholder="e.g. 9168020209"
                  value={cfgForm.default_cli || ""}
                  onChange={(e) => setCfgForm({ ...cfgForm, default_cli: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Default VMN / DNI (falls back to CLI if blank)
                </label>
                <input
                  placeholder="e.g. 9168020209"
                  value={cfgForm.default_dni || ""}
                  onChange={(e) => setCfgForm({ ...cfgForm, default_dni: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Agent Numbers (comma-separated)
                </label>
                <input
                  placeholder="e.g. 9168608357, 9168608358"
                  value={cfgForm.ctc_agent_numbers || ""}
                  onChange={(e) => setCfgForm({ ...cfgForm, ctc_agent_numbers: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-600">
                    Route Lookup Secret (optional)
                  </label>
                  {config?.has_webhook_secret && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                      <FiCheckCircle className="w-3 h-3" /> Secret Set
                    </span>
                  )}
                </div>
                <input
                  type="password"
                  placeholder="Optional X-Webhook-Secret for /route/lookup"
                  value={cfgForm.webhook_secret || ""}
                  onChange={(e) => setCfgForm({ ...cfgForm, webhook_secret: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">CTC Username</label>
                <input
                  placeholder="CTC API Username"
                  value={cfgForm.ctc_username || ""}
                  onChange={(e) => setCfgForm({ ...cfgForm, ctc_username: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-600">CTC Password</label>
                  {config?.has_ctc_password && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                      <FiCheckCircle className="w-3 h-3" /> Password Saved
                    </span>
                  )}
                </div>
                <input
                  type="password"
                  placeholder="New Password (blank keeps existing)"
                  value={cfgForm.ctc_password || ""}
                  onChange={(e) => setCfgForm({ ...cfgForm, ctc_password: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const res = await runAction("Save Settings", () => cpaasService.updateConfig(cfgForm));
                  if (res) {
                    Swal.fire({
                      icon: "success",
                      title: "Settings Saved",
                      text: "Click-to-Call settings updated successfully.",
                      timer: 1400,
                      showConfirmButton: false,
                    });
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-[#0F4C81] hover:bg-indigo-800 disabled:opacity-50 text-white text-sm font-bold transition"
              >
                Save Settings
              </button>
            </div>
          </div>
        )}

        <JsonResultBox title={lastResult?.title} data={lastResult?.data} />
      </div>
    </Base>
  );
}
