import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import {
  FiCheckCircle,
  FiClock,
  FiCopy,
  FiExternalLink,
  FiPause,
  FiPhone,
  FiPhoneOff,
  FiPlay,
  FiUsers,
  FiX,
} from "react-icons/fi";
import cpaasService from "../../services/cpaasService";

function formatCountdown(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export default function ClickToCallModal({
  open,
  onClose,
  recipientName = "",
  recipientPhone = "",
  leadId = null,
  customerId = null,
}) {
  const [mode, setMode] = useState("vmn"); // "vmn" | "ctc"
  const [cli, setCli] = useState("");
  const [vmn, setVmn] = useState("");
  const [agentNumbers, setAgentNumbers] = useState([]);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [apartyno, setApartyno] = useState(() => localStorage.getItem("user_mobile") || "");
  const [bpartyno, setBpartyno] = useState("");
  const [referenceId, setReferenceId] = useState("");
  const [channelflag, setChannelflag] = useState(0);
  const [dtmfflag, setDtmfflag] = useState(0);
  const [recordingflag, setRecordingflag] = useState(0);
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [activeCall, setActiveCall] = useState(null); // { call_id, cli, status, is_on_hold }
  const [preparedRoute, setPreparedRoute] = useState(null); // { route_id, vmn, dial_uri, b_party, caller_number, status, call_id, expires_at }
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [cpartyNumber, setCpartyNumber] = useState("");

  useEffect(() => {
    if (!open) return;
    setBpartyno(String(recipientPhone || "").replace(/\s+/g, ""));
    setApartyno((prev) => prev || localStorage.getItem("user_mobile") || "");
    setReferenceId(`CRM-${Date.now()}`);
    setActiveCall(null);
    setPreparedRoute(null);
    setSecondsLeft(0);
    setCpartyNumber("");
    setNotes("");

    setLoadingConfig(true);
    cpaasService
      .getConfig()
      .then((cfg) => {
        if (cfg?.default_cli) setCli((prev) => prev || cfg.default_cli);
        const resolvedVmn = cfg?.default_dni || cfg?.default_cli || "";
        if (resolvedVmn) setVmn(resolvedVmn);
        const savedAgents = Array.isArray(cfg?.ctc_agent_numbers)
          ? cfg.ctc_agent_numbers.filter(Boolean)
          : [];
        setAgentNumbers(savedAgents);
        if (savedAgents.length > 0) {
          setApartyno((prev) => (savedAgents.includes(prev) ? prev : savedAgents[0]));
        }
      })
      .catch(() => {})
      .finally(() => setLoadingConfig(false));
  }, [open, recipientPhone]);

  // Live countdown timer & status polling for prepared VMN route
  useEffect(() => {
    if (!open || !preparedRoute?.route_id) return;
    if (preparedRoute.status !== "PENDING") return;

    const updateTimer = () => {
      const diff = Math.floor((new Date(preparedRoute.expires_at).getTime() - Date.now()) / 1000);
      setSecondsLeft(Math.max(0, diff));
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);

    const poller = setInterval(() => {
      cpaasService
        .getRouteStatus(preparedRoute.route_id)
        .then((st) => {
          if (st?.status && st.status !== "PENDING") {
            setPreparedRoute((prev) =>
              prev ? { ...prev, status: st.status, call_id: st.call_id || prev.call_id } : prev
            );
          }
        })
        .catch(() => {});
    }, 3000);

    return () => {
      clearInterval(timer);
      clearInterval(poller);
    };
  }, [open, preparedRoute?.route_id, preparedRoute?.status, preparedRoute?.expires_at]);

  useEffect(() => {
    if (Number(channelflag) === 1 && Number(recordingflag) === 2) {
      setRecordingflag(0);
    }
  }, [channelflag, recordingflag]);

  if (!open) return null;

  const extractErr = (err) => {
    const d = err?.response?.data;
    if (!d) return err?.message || "Request failed";
    if (typeof d === "string") return d;
    if (d.detail) return d.detail;
    return Object.entries(d)
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : JSON.stringify(v)}`)
      .join(" | ");
  };

  const handlePrepareVmn = async (e) => {
    e.preventDefault();
    if (!apartyno.trim() || !bpartyno.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Missing Numbers",
        text: "Both Agent (A-Party) and Customer (B-Party) numbers are required.",
      });
      return;
    }
    setSubmitting(true);
    try {
      const res = await cpaasService.prepareRoute({
        customer_number: bpartyno.trim(),
        agent_number: apartyno.trim(),
        vmn: vmn.trim() || undefined,
        lead_id: leadId || undefined,
        customer_id: customerId || undefined,
        ttl_seconds: 300,
        notes,
      });
      setPreparedRoute({
        route_id: res.route_id,
        vmn: res.vmn,
        dial_uri: res.dial_uri || `tel:${res.vmn}`,
        b_party: res.b_party,
        caller_number: res.caller_number,
        status: "PENDING",
        call_id: "",
        expires_at: res.expires_at,
      });
      setSecondsLeft(res.expires_in_seconds || 300);

      // Trigger native dialer (opens phone app / linked softphone with VMN pre-filled)
      try {
        const a = document.createElement("a");
        a.href = res.dial_uri || `tel:${res.vmn}`;
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } catch (_) {}
    } catch (err) {
      Swal.fire({ icon: "error", title: "Route Prepare Failed", text: extractErr(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyVmn = async () => {
    if (!preparedRoute?.vmn) return;
    try {
      await navigator.clipboard.writeText(preparedRoute.vmn);
      Swal.fire({ icon: "success", title: "VMN Copied", text: preparedRoute.vmn, timer: 1200, showConfirmButton: false });
    } catch {
      Swal.fire({ icon: "info", title: "VMN Number", text: preparedRoute.vmn });
    }
  };

  const handleInitiate = async (e) => {
    e.preventDefault();
    if (!apartyno.trim() || !bpartyno.trim()) {
      Swal.fire({ icon: "warning", title: "Missing Numbers", text: "Both Agent (A-Party) and Customer (B-Party) numbers are required." });
      return;
    }
    setSubmitting(true);
    try {
      const res = await cpaasService.initiateCall({
        cli: cli.trim(),
        apartyno: apartyno.trim(),
        bpartyno: bpartyno.trim(),
        reference_id: referenceId.trim(),
        channelflag: Number(channelflag),
        dtmfflag: Number(dtmfflag),
        recordingflag: Number(recordingflag),
        lead_id: leadId || undefined,
        customer_id: customerId || undefined,
        notes,
      });
      const callId =
        res?.message?.callid ||
        res?.call_log?.call_id ||
        res?.callid ||
        "";
      setActiveCall({
        call_id: String(callId),
        cli: cli.trim() || res?.call_log?.cli || "",
        status: "INITIATED",
        is_on_hold: false,
        mock: Boolean(res?.mock),
      });
      Swal.fire({
        icon: "success",
        title: res?.mock ? "Call Initiated (Mock Mode)" : "Call Initiated",
        text: callId ? `Call ID: ${callId}` : "Call request accepted",
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({ icon: "error", title: "Click-to-Call Failed", text: extractErr(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleHoldResume = async () => {
    if (!activeCall?.call_id) return;
    const nextHold = activeCall.is_on_hold ? "0" : "1";
    try {
      await cpaasService.holdOrResumeCall({
        cli: activeCall.cli,
        call_id: activeCall.call_id,
        HoldorResume: nextHold,
      });
      setActiveCall((prev) => ({
        ...prev,
        is_on_hold: nextHold === "1",
        status: nextHold === "1" ? "ON_HOLD" : "INITIATED",
      }));
    } catch (err) {
      Swal.fire({ icon: "error", title: "Hold/Resume Failed", text: extractErr(err) });
    }
  };

  const handleConference = async () => {
    if (!activeCall?.call_id || !cpartyNumber.trim()) {
      Swal.fire({ icon: "warning", title: "Enter C-Party Number", text: "Provide a 3rd party number to add to the conference." });
      return;
    }
    try {
      await cpaasService.conferenceCall({
        cli: activeCall.cli,
        call_id: activeCall.call_id,
        cparty_number: cpartyNumber.trim(),
      });
      setActiveCall((prev) => ({ ...prev, status: "CONFERENCE" }));
      Swal.fire({ icon: "success", title: "Conference Added", text: `Added ${cpartyNumber.trim()} to call ${activeCall.call_id}`, timer: 1800, showConfirmButton: false });
    } catch (err) {
      Swal.fire({ icon: "error", title: "Conference Failed", text: extractErr(err) });
    }
  };

  const handleDisconnect = async () => {
    if (!activeCall?.call_id) return;
    try {
      await cpaasService.disconnectCall({
        cli: activeCall.cli,
        call_id: activeCall.call_id,
      });
      setActiveCall((prev) => ({ ...prev, status: "DISCONNECTED", is_on_hold: false }));
      Swal.fire({ icon: "info", title: "Call Disconnected", timer: 1500, showConfirmButton: false });
    } catch (err) {
      Swal.fire({ icon: "error", title: "Disconnect Failed", text: extractErr(err) });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-[#0F4C81] to-indigo-700 text-white">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-lg bg-white/15">
              <FiPhone className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-base font-bold leading-tight">Click-to-Call (Vi CPaaS)</h3>
              <p className="text-xs text-blue-100">
                {recipientName ? `Dialing ${recipientName}` : "Initiate bridge call between Agent & Customer"}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15 transition">
            <FiX className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Mode Switch: VMN Dialer Patch vs Vi CTC API */}
          {!activeCall && !preparedRoute && (
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setMode("vmn")}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition ${
                  mode === "vmn"
                    ? "bg-white text-[#0F4C81] shadow-xs border border-slate-200"
                    : "text-slate-600 hover:text-slate-800"
                }`}
              >
                VMN Dialer (Route Patch)
              </button>
              <button
                type="button"
                onClick={() => setMode("ctc")}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition ${
                  mode === "ctc"
                    ? "bg-white text-[#0F4C81] shadow-xs border border-slate-200"
                    : "text-slate-600 hover:text-slate-800"
                }`}
              >
                Vi CTC API (Bridge)
              </button>
            </div>
          )}

          {mode === "vmn" && !preparedRoute ? (
            <form onSubmit={handlePrepareVmn} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900 leading-relaxed">
                Click <b>Prepare &amp; Open Dialer</b> to map this lead in the backend. Your dialer opens with the{" "}
                <b>VMN</b>; when you call it, <b>/route/lookup</b> returns the customer&apos;s number to patch the call.
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Enterprise VMN (Virtual Number)</label>
                <input
                  type="text"
                  value={vmn}
                  onChange={(e) => setVmn(e.target.value)}
                  placeholder="Default VMN / CLI from CPaaS Settings"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">A-Party (Your / Agent Mobile) *</label>
                  {loadingConfig && agentNumbers.length === 0 ? (
                    <div className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-400">
                      Loading saved agents...
                    </div>
                  ) : agentNumbers.length > 0 ? (
                    <select
                      required
                      value={apartyno}
                      onChange={(e) => setApartyno(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      {agentNumbers.map((num) => (
                        <option key={num} value={num}>
                          Agent: {num}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={apartyno}
                      onChange={(e) => setApartyno(e.target.value)}
                      placeholder="e.g. 9168608357"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-semibold text-slate-600">B-Party (Customer Number) *</label>
                    {recipientPhone && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                        Auto-filled
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={bpartyno}
                    onChange={(e) => setBpartyno(e.target.value)}
                    placeholder="e.g. 9820112233"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Call Notes (CRM)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional note saved with route & call log"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-lg shadow-sm"
                >
                  <FiPhone className="w-4 h-4" />
                  {submitting ? "Preparing..." : "Prepare & Open Dialer"}
                </button>
              </div>
            </form>
          ) : mode === "vmn" && preparedRoute ? (
            <div className="space-y-4">
              <div
                className={`p-4 rounded-xl border ${
                  preparedRoute.status === "MATCHED"
                    ? "bg-emerald-50 border-emerald-200"
                    : preparedRoute.status === "EXPIRED"
                    ? "bg-rose-50 border-rose-200"
                    : "bg-slate-50 border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Dial This VMN
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      preparedRoute.status === "MATCHED"
                        ? "bg-emerald-200 text-emerald-900"
                        : preparedRoute.status === "EXPIRED"
                        ? "bg-rose-200 text-rose-900"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {preparedRoute.status === "MATCHED" && <FiCheckCircle className="w-3.5 h-3.5" />}
                    {preparedRoute.status === "PENDING" && <FiClock className="w-3.5 h-3.5" />}
                    {preparedRoute.status === "MATCHED"
                      ? "PATCHED"
                      : preparedRoute.status === "EXPIRED"
                      ? "EXPIRED"
                      : `WAITING (${formatCountdown(secondsLeft)})`}
                  </span>
                </div>

                <div className="text-2xl font-extrabold font-mono text-slate-900 tracking-wide">
                  {preparedRoute.vmn}
                </div>
                <div className="text-xs text-slate-600 mt-1.5">
                  Caller (A-Party): <b className="font-mono">{preparedRoute.caller_number}</b> → Patch to Customer (B-Party):{" "}
                  <b className="font-mono">{preparedRoute.b_party}</b>
                </div>
                {preparedRoute.call_id && (
                  <div className="text-xs text-emerald-800 font-semibold mt-1">
                    Matched Call ID: <span className="font-mono">{preparedRoute.call_id}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <a
                  href={preparedRoute.dial_uri}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold bg-teal-600 hover:bg-teal-700 text-white rounded-xl"
                >
                  <FiExternalLink className="w-4 h-4" />
                  Open Dialer
                </a>
                <button
                  type="button"
                  onClick={handleCopyVmn}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl border border-slate-200"
                >
                  <FiCopy className="w-4 h-4" />
                  Copy VMN
                </button>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPreparedRoute(null)}
                  className="px-4 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-50 rounded-lg"
                >
                  Prepare Again
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>
          ) : !activeCall ? (
            <form onSubmit={handleInitiate} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">CLI (Caller ID)</label>
                  <input
                    type="text"
                    value={cli}
                    onChange={(e) => setCli(e.target.value)}
                    placeholder="Default CLI from Settings"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Reference ID</label>
                  <input
                    type="text"
                    value={referenceId}
                    onChange={(e) => setReferenceId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">A-Party (Agent Number) *</label>
                  {loadingConfig && agentNumbers.length === 0 ? (
                    <div className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-400">
                      Loading saved agent numbers...
                    </div>
                  ) : agentNumbers.length > 0 ? (
                    <select
                      required
                      value={apartyno}
                      onChange={(e) => setApartyno(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {agentNumbers.map((num) => (
                        <option key={num} value={num}>
                          Agent: {num}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={apartyno}
                      onChange={(e) => setApartyno(e.target.value)}
                      placeholder="e.g. 9168608357"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-semibold text-slate-600">B-Party (Customer Number) *</label>
                    {recipientPhone && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                        Auto-filled
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={bpartyno}
                    onChange={(e) => setBpartyno(e.target.value)}
                    placeholder="e.g. 98xxxxxx20"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Channel Flag</label>
                  <select
                    value={channelflag}
                    onChange={(e) => setChannelflag(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value={0}>0 - A-party rec</option>
                    <option value={1}>1 - B-party rec</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">DTMF Flag</label>
                  <select
                    value={dtmfflag}
                    onChange={(e) => setDtmfflag(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value={0}>0 - None</option>
                    <option value={1}>1 - B to A</option>
                    <option value={2}>2 - A to B</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Recording</label>
                  <select
                    value={recordingflag}
                    onChange={(e) => setRecordingflag(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value={0}>0 - Normal</option>
                    <option value={1}>1 - B-party init</option>
                    {Number(channelflag) === 0 && <option value={2}>2 - A-party init</option>}
                    <option value={3}>3 - No recording</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Call Notes (CRM)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional note saved with call log"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg shadow-sm"
                >
                  <FiPhone className="w-4 h-4" />
                  {submitting ? "Dialing..." : "Dial Now"}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-slate-500">ACTIVE CALL ID</div>
                  <div className="text-lg font-extrabold text-slate-800">{activeCall.call_id || "Pending"}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {apartyno} → {bpartyno}
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    activeCall.status === "DISCONNECTED"
                      ? "bg-slate-200 text-slate-700"
                      : activeCall.is_on_hold
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {activeCall.status}
                </span>
              </div>

              {activeCall.status !== "DISCONNECTED" && (
                <>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleHoldResume}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl"
                    >
                      {activeCall.is_on_hold ? <FiPlay className="w-4 h-4" /> : <FiPause className="w-4 h-4" />}
                      {activeCall.is_on_hold ? "Resume Call" : "Hold Call"}
                    </button>
                    <button
                      type="button"
                      onClick={handleDisconnect}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl"
                    >
                      <FiPhoneOff className="w-4 h-4" />
                      Disconnect
                    </button>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">3-Way Call Conference (Add C-Party)</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={cpartyNumber}
                        onChange={(e) => setCpartyNumber(e.target.value)}
                        placeholder="C-Party Phone Number"
                        className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={handleConference}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg"
                      >
                        <FiUsers className="w-4 h-4" />
                        Add
                      </button>
                    </div>
                  </div>
                </>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveCall(null)}
                  className="px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 rounded-lg mr-2"
                >
                  New Call
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
