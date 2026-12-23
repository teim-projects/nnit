import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { FiPhone, FiPhoneOff, FiPause, FiPlay, FiUsers, FiX } from "react-icons/fi";
import cpaasService from "../../services/cpaasService";

export default function ClickToCallModal({
  open,
  onClose,
  recipientName = "",
  recipientPhone = "",
  leadId = null,
  customerId = null,
}) {
  const [cli, setCli] = useState("");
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
  const [cpartyNumber, setCpartyNumber] = useState("");

  useEffect(() => {
    if (!open) return;
    setBpartyno(String(recipientPhone || "").replace(/\s+/g, ""));
    setApartyno((prev) => prev || localStorage.getItem("user_mobile") || "");
    setReferenceId(`CRM-${Date.now()}`);
    setActiveCall(null);
    setCpartyNumber("");
    setNotes("");

    setLoadingConfig(true);
    cpaasService
      .getConfig()
      .then((cfg) => {
        if (cfg?.default_cli) setCli((prev) => prev || cfg.default_cli);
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
          {!activeCall ? (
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
