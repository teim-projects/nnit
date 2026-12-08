import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  FiUpload,
  FiFileText,
  FiCheckCircle,
  FiClock,
  FiEye,
  FiUser,
  FiLayers,
  FiX,
  FiDownload,
  FiPaperclip,
  FiRefreshCw,
  FiMapPin,
  FiFolder,
  FiSearch,
  FiFilter,
  FiInfo,
  FiArrowRight,
  FiPlus,
  FiPrinter,
  FiRepeat,
  FiAlertCircle
} from "react-icons/fi";
import Swal from "sweetalert2";
import Base from "../components/Base";
import { useModulePermissions, useUserRole } from "../hooks/useAuth";
import DesignerSlipModal from "../components/designer/DesignerSlipModal";
import DesignerUploadModal from "../components/designer/DesignerUploadModal";
import DesignVersionHistoryModal from "../components/designer/DesignVersionHistoryModal";
import { triggerFileDownload } from "../utils/designFileStorage";
import { getCurrentUserDisplayName, getStoredToken } from "../utils/auth";
import {
  fetchDesignLeadsFromBackend,
  mergeDesignRequests,
  normalizeDesignStatus,
  readCachedBackendLeads,
  readLocalDesignRequests
} from "../utils/designRequestSync";

export default function DesignerQueue() {
  const { canView, isLoading: loadingUser } = useModulePermissions("designer_queue");
  const BASE_API = import.meta.env.VITE_BASE_API_URL;
  const token = getStoredToken();
  const { userRole } = useUserRole(BASE_API);

  const currentRole = (userRole?.name || localStorage.getItem("user_role") || "designer").trim().toLowerCase();
  const currentUserName = getCurrentUserDisplayName();

  const [backendLeads, setBackendLeads] = useState(() => readCachedBackendLeads());
  const [localReqs, setLocalReqs] = useState(() => readLocalDesignRequests());
  const [loading, setLoading] = useState(() => {
    return readCachedBackendLeads().length === 0 && readLocalDesignRequests().length === 0;
  });
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showSlipModal, setShowSlipModal] = useState(false);
  const [slipRequest, setSlipRequest] = useState(null);
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [versionRequest, setVersionRequest] = useState(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const requests = useMemo(() => {
    return mergeDesignRequests({
      backendLeads,
      localReqs,
      currentRole,
      currentUserName,
    });
  }, [backendLeads, localReqs, currentRole, currentUserName]);

  // Load and merge requests from backend API + localStorage (non-blocking if cached/local rows exist)
  const fetchQueueData = useCallback(async () => {
    setSyncing(true);
    setSyncError(null);
    setLocalReqs(readLocalDesignRequests());
    try {
      const { backendLeads: fetched, ok, error } = await fetchDesignLeadsFromBackend({
        baseApi: BASE_API,
        token: getStoredToken(),
        onProgress: (partial) => {
          if (Array.isArray(partial) && partial.length > 0) {
            setBackendLeads(partial);
            setLoading(false);
          }
        },
      });
      if (ok || fetched.length > 0) {
        setBackendLeads(fetched);
      } else if (error) {
        setSyncError(error);
      }
    } catch (err) {
      console.error("Failed to fetch Designer Queue data:", err);
      setSyncError(err?.message || "Could not load from server");
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, [BASE_API]);

  useEffect(() => {
    fetchQueueData();
    const handleLocal = () => setLocalReqs(readLocalDesignRequests());
    const handleUpdate = () => fetchQueueData();
    window.addEventListener("designRequestUpdated", handleUpdate);
    window.addEventListener("storage", handleLocal);
    return () => {
      window.removeEventListener("designRequestUpdated", handleUpdate);
      window.removeEventListener("storage", handleLocal);
    };
  }, [fetchQueueData]);

  // Filtered requests search & status
  const filteredRequests = useMemo(() => {
    return requests.filter(r => {
      const st = normalizeDesignStatus(r);
      const q = searchQuery.toLowerCase();
      const matchSearch =
        searchQuery === "" ||
        r.id?.toLowerCase().includes(q) ||
        r.reqNo?.toLowerCase().includes(q) ||
        r.clientCoName?.toLowerCase().includes(q) ||
        r.customerName?.toLowerCase().includes(q) ||
        r.projectName?.toLowerCase().includes(q) ||
        r.projectAddress?.toLowerCase().includes(q) ||
        r.location?.toLowerCase().includes(q) ||
        r.contactPerson?.toLowerCase().includes(q) ||
        r.contactNumber?.includes(searchQuery) ||
        r.salesPersonName?.toLowerCase().includes(q) ||
        r.requirements?.toLowerCase().includes(q);

      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "pending" && (st === "pending_drawing" || st === "revision_requested")) ||
        (statusFilter === "revision" && st === "revision_requested") ||
        (statusFilter === "completed" && (st === "drawing_completed" || st === "attached_to_quotation"));

      return matchSearch && matchStatus;
    });
  }, [requests, searchQuery, statusFilter]);

  // Open Upload Modal
  const handleOpenUpload = (req) => {
    setSelectedRequest(req);
    setShowUploadModal(true);
  };

  // Metrics
  const metrics = useMemo(() => {
    const total = requests.length;
    const pending = requests.filter(r => normalizeDesignStatus(r) === "pending_drawing").length;
    const revisions = requests.filter(r => normalizeDesignStatus(r) === "revision_requested").length;
    const completed = requests.filter(r => {
      const st = normalizeDesignStatus(r);
      return st === "drawing_completed" || st === "attached_to_quotation";
    }).length;
    return { total, pending, revisions, completed };
  }, [requests]);

  if (!loadingUser && !canView) {
    return (
      <Base title="Designer Work Queue">
        <div className="p-8 text-center text-slate-500 bg-white rounded-xl shadow mt-6">
          <h3 className="text-xl font-bold text-slate-800 mb-2">Access Denied</h3>
          <p>You do not have permission to view Designer Queue.</p>
        </div>
      </Base>
    );
  }

  return (
    <Base title="Designer Work Queue">
      <div className="p-4 sm:p-5 space-y-5 font-sans bg-[#f8fafc] min-h-full">
        {/* ── Page Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl shadow-xs border border-slate-200/80">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl font-black text-slate-900 tracking-tight">Designer Work Queue</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-indigo-50 text-indigo-700 border border-indigo-200/80 uppercase tracking-wider">
                Designer Portal
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              View and manage incoming lead design requests, upload CAD files (.dwg, .pdf, images), and handle client revision requests.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {syncError && (
              <button
                onClick={fetchQueueData}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl transition border border-amber-200 cursor-pointer"
                title={syncError}
              >
                <FiAlertCircle className="w-3.5 h-3.5 text-amber-600" />
                <span>Offline • Retry</span>
              </button>
            )}
            <button
              onClick={fetchQueueData}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl transition border border-slate-200/80 cursor-pointer shadow-2xs"
            >
              <FiRefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin text-indigo-600" : ""}`} />
              <span>{syncing ? "Syncing..." : "Refresh Queue"}</span>
            </button>
          </div>
        </div>

        {/* ── Metric Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Total Sent Leads</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{metrics.total}</div>
            </div>
            <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-600">
              <FiLayers className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Pending Drawing</span>
              <div className="text-2xl font-black text-amber-600 mt-1">{metrics.pending}</div>
            </div>
            <div className="p-3 rounded-2xl bg-amber-50 text-amber-600">
              <FiClock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Revision Requested</span>
              <div className="text-2xl font-black text-purple-600 mt-1">{metrics.revisions}</div>
            </div>
            <div className="p-3 rounded-2xl bg-purple-50 text-purple-600">
              <FiRepeat className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Drawings Completed</span>
              <div className="text-2xl font-black text-emerald-600 mt-1">{metrics.completed}</div>
            </div>
            <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-600">
              <FiCheckCircle className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* ── Search & Filter Control Bar ── */}
        <div className="bg-white p-3.5 rounded-2xl shadow-xs border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search ID, Customer, Project..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-3.5 py-2 text-xs border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium bg-slate-50"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <FiX className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs text-slate-400 font-bold uppercase flex items-center gap-1">
              <FiFilter className="w-3.5 h-3.5" /> Filter:
            </span>
            <div className="flex items-center bg-slate-100/80 p-1 rounded-xl gap-1 flex-wrap">
              <button
                onClick={() => setStatusFilter("all")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${statusFilter === "all" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"}`}
              >
                All ({requests.length})
              </button>
              <button
                onClick={() => setStatusFilter("pending")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${statusFilter === "pending" ? "bg-amber-500 text-white shadow-2xs" : "text-slate-500 hover:text-slate-800"}`}
              >
                Pending ({metrics.pending})
              </button>
              <button
                onClick={() => setStatusFilter("revision")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${statusFilter === "revision" ? "bg-purple-600 text-white shadow-2xs" : "text-slate-500 hover:text-slate-800"}`}
              >
                Revisions ({metrics.revisions})
              </button>
              <button
                onClick={() => setStatusFilter("completed")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${statusFilter === "completed" ? "bg-emerald-600 text-white shadow-2xs" : "text-slate-500 hover:text-slate-800"}`}
              >
                Completed ({metrics.completed})
              </button>
            </div>
          </div>
        </div>

        {/* ── Incoming Work Queue Table ── */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200/80 bg-slate-50/60 flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-2">
              <span>Incoming Drawing Requests</span>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-200/80 text-slate-700 font-black text-xs">
                {filteredRequests.length}
              </span>
            </h3>
            <span className="text-xs text-slate-500 font-medium hidden sm:inline">
              Workflow: Sent by Sales • Designer Uploads CAD • Revision V1, V2...
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100/70 text-slate-700 font-extrabold border-b border-slate-200/80 uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-3 w-20">Req ID</th>
                  <th className="py-3.5 px-3 w-16 text-center">Version</th>
                  <th className="py-3.5 px-4">Client / Customer & Project</th>
                  <th className="py-3.5 px-4">Site Location</th>
                  <th className="py-3.5 px-4 max-w-xs">Requirements & Specs</th>
                  <th className="py-3.5 px-4">Customer Layout</th>
                  <th className="py-3.5 px-4">Sales Person (Sent By)</th>
                  <th className="py-3.5 px-4">Sent Date & Time</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredRequests.length > 0 ? (
                  filteredRequests.map((req) => {
                    const verNo = req.current_version || (req.versions?.length || 1);
                    const st = normalizeDesignStatus(req);
                    return (
                      <tr key={req.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-3 font-mono font-bold text-indigo-600 text-xs">{req.reqNo || req.id}</td>
                        <td className="py-3.5 px-3 text-center">
                          <button
                            onClick={() => {
                              setVersionRequest(req);
                              setShowVersionModal(true);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-black bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 cursor-pointer shadow-2xs transition"
                            title="Click to view Version History"
                          >
                            <FiLayers className="w-3 h-3 text-indigo-500" />
                            <span>V{verNo}</span>
                          </button>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-extrabold text-slate-900 text-xs">{req.clientCoName || req.customerName}</div>
                          <div className="text-xs text-indigo-600 font-semibold flex items-center gap-1 mt-0.5">
                            <FiFolder className="w-3.5 h-3.5 shrink-0" />
                            <span>{req.projectName || req.companyName || "N/A"}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-700 max-w-xs">
                          {(req.projectAddress || req.location) && (req.projectAddress || req.location) !== "N/A" ? (
                            <div className="flex items-center gap-1.5 text-slate-700">
                              <FiMapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                              <span className="truncate max-w-[130px]">{req.projectAddress || req.location}</span>
                            </div>
                          ) : (
                            <span className="text-slate-400 font-normal">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 max-w-sm">
                          {req.requirements ? (
                            <div
                              className="text-slate-800 font-medium text-[11px] max-h-20 overflow-y-auto whitespace-pre-line leading-relaxed bg-slate-50 p-2 rounded-xl border border-slate-200/80 hover:border-indigo-300 transition"
                              title={req.requirements}
                            >
                              {req.requirements}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic text-xs">No specs provided</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {req.customerLayoutName || req.customerLayoutUrl ? (
                            <a
                              href={req.customerLayoutUrl || "#"}
                              target="_blank"
                              rel="noreferrer"
                              download={req.customerLayoutName}
                              className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center gap-1.5 border border-indigo-200/80 w-max transition cursor-pointer shadow-2xs"
                            >
                              <FiPaperclip className="w-3.5 h-3.5" />
                              <span className="truncate max-w-[100px]">{req.customerLayoutName || "View Layout"}</span>
                            </a>
                          ) : (
                            <span className="text-slate-400 text-xs font-normal">—</span>
                          )}
                        </td>
                        {/* Sales Person (Sent By) */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 font-bold text-slate-800 text-xs">
                            <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] shrink-0 font-bold">
                              👤
                            </span>
                            <span className="truncate max-w-[110px]">
                              {(req.salesPersonName && req.salesPersonName !== "Sales Person")
                                ? req.salesPersonName
                                : (currentRole === "sales" ? getCurrentUserDisplayName() : (req.salesPersonName || "Sales Person"))}
                            </span>
                          </div>
                        </td>
                        {/* Sent Date & Time */}
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs font-semibold text-slate-700">
                          <div className="flex items-center gap-1 text-slate-600">
                            <FiClock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{req.sentDate || "—"}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {st === "revision_requested" && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200 animate-pulse">
                              <FiRepeat className="w-3.5 h-3.5 text-purple-600" /> Revision Req (V{verNo})
                            </span>
                          )}
                          {st === "pending_drawing" && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/80">
                              <FiClock className="w-3.5 h-3.5" /> Pending Drawing (V{verNo})
                            </span>
                          )}
                          {(st === "drawing_completed" || st === "attached_to_quotation") && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                              <FiCheckCircle className="w-3.5 h-3.5" /> Completed (V{verNo})
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Upload / Re-Upload CAD Files Modal */}
                            <button
                              onClick={() => handleOpenUpload(req)}
                              className={`w-8 h-8 rounded-full flex items-center justify-center transition shadow-2xs cursor-pointer shrink-0 ${
                                st === "revision_requested"
                                  ? "bg-purple-600 hover:bg-purple-700 text-white"
                                  : st === "pending_drawing"
                                  ? "bg-indigo-600 hover:bg-indigo-700 text-white"
                                  : "bg-emerald-600 hover:bg-emerald-700 text-white"
                              }`}
                              title={
                                st === "revision_requested"
                                  ? `Upload Revised CAD Drawings (V${verNo})`
                                  : st === "pending_drawing"
                                  ? "Upload CAD Drawings"
                                  : "Edit / Add CAD Drawings"
                              }
                            >
                              <FiUpload className="w-4 h-4 text-white" />
                            </button>

                            {/* Version History Button */}
                            <button
                              onClick={() => {
                                setVersionRequest(req);
                                setShowVersionModal(true);
                              }}
                              className="w-8 h-8 rounded-full bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white flex items-center justify-center transition cursor-pointer shadow-2xs shrink-0"
                              title="View Version History"
                            >
                              <FiLayers className="w-4 h-4" />
                            </button>

                            {/* View Slip Button */}
                            <button
                              onClick={() => {
                                setSlipRequest(req);
                                setShowSlipModal(true);
                              }}
                              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-700 text-slate-700 hover:text-white flex items-center justify-center transition cursor-pointer shadow-2xs shrink-0"
                              title="View & Print Slip"
                            >
                              <FiPrinter className="w-4 h-4" />
                            </button>

                            {/* View Details Button */}
                            <button
                              onClick={() => {
                                setSelectedRequest(req);
                                setShowViewModal(true);
                              }}
                              className="w-8 h-8 rounded-full border border-slate-200 bg-white text-slate-500 hover:text-indigo-600 hover:border-indigo-300 flex items-center justify-center transition cursor-pointer shadow-2xs shrink-0"
                              title="View Complete Details"
                            >
                              <FiEye className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : loading ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400 font-semibold">
                      <div className="flex flex-col items-center gap-2">
                        <FiRefreshCw className="w-6 h-6 animate-spin text-indigo-500" />
                        <span>Loading requests...</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400 font-medium">
                      No design requests in Designer Queue.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── MODAL 1: DESIGNER MULTI-FILE UPLOAD & REVISION MODAL ── */}
        <DesignerUploadModal
          open={showUploadModal}
          onClose={() => {
            setShowUploadModal(false);
            setSelectedRequest(null);
          }}
          request={selectedRequest}
          onSuccess={() => {
            fetchQueueData();
            setShowUploadModal(false);
            setSelectedRequest(null);
          }}
          baseApi={BASE_API}
          token={token}
        />

        {/* ── MODAL 2: VERSION HISTORY TIMELINE MODAL ── */}
        <DesignVersionHistoryModal
          open={showVersionModal}
          onClose={() => {
            setShowVersionModal(false);
            setVersionRequest(null);
          }}
          request={versionRequest}
        />

        {/* ── MODAL 3: VIEW DETAILS PREVIEW ── */}
        {showViewModal && selectedRequest && (
          <div className="fixed inset-0 bg-black/60 z-[1200] flex items-center justify-center p-4 backdrop-blur-xs">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
              <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                <h3 className="font-extrabold text-base flex items-center gap-2">
                  <FiFileText className="text-indigo-400" />
                  <span>Request Details — {selectedRequest.reqNo || selectedRequest.id}</span>
                </h3>
                <button onClick={() => setShowViewModal(false)} className="text-slate-400 hover:text-white p-1 cursor-pointer">
                  <FiX className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                  <div>
                    <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">PROJECT NAME</span>
                    <span className="font-black text-indigo-700 text-sm">{selectedRequest.projectName || selectedRequest.companyName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">CUSTOMER NAME</span>
                    <span className="font-black text-slate-900 text-sm">{selectedRequest.clientCoName || selectedRequest.customerName}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">SITE LOCATION</span>
                    <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5 mt-0.5">
                      <FiMapPin className="text-rose-500 shrink-0" /> {selectedRequest.projectAddress || selectedRequest.location || "N/A"}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="font-bold text-slate-700 block mb-1">SITE REQUIREMENTS & SPECS:</span>
                  <div className="p-3 bg-slate-100 rounded-xl border border-slate-200/80 text-slate-800 font-medium whitespace-pre-line max-h-40 overflow-y-auto leading-relaxed">
                    {selectedRequest.requirements}
                  </div>
                </div>

                {/* Customer Provided Layout */}
                <div>
                  <span className="font-bold text-slate-700 block mb-1">CUSTOMER PROVIDED LAYOUT FILE:</span>
                  {selectedRequest.customerLayoutName || selectedRequest.customerLayoutUrl ? (
                    <div className="p-3 bg-indigo-50/80 rounded-xl border border-indigo-200/80 flex items-center justify-between">
                      <span className="font-bold text-indigo-900 flex items-center gap-1.5 truncate">
                        <FiPaperclip className="text-indigo-600 shrink-0" /> {selectedRequest.customerLayoutName || "Layout File"}
                      </span>
                      {selectedRequest.customerLayoutUrl && (
                        <a
                          href={selectedRequest.customerLayoutUrl}
                          download={selectedRequest.customerLayoutName || "Layout.dwg"}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs flex items-center gap-1 shrink-0 cursor-pointer shadow-xs"
                        >
                          <FiDownload /> Download
                        </a>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 bg-slate-50 text-slate-400 font-medium rounded-xl border border-slate-200/80 text-xs">
                      No layout file attached by customer.
                    </div>
                  )}
                </div>

                {/* Designer Uploaded CAD Files (if any) */}
                {selectedRequest.drawingFiles && selectedRequest.drawingFiles.length > 0 && (
                  <div>
                    <span className="font-bold text-slate-700 block mb-1">DESIGNER CAD DRAWING FILES:</span>
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {selectedRequest.drawingFiles.map((f, i) => (
                        <div key={i} className="p-2 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between">
                          <span className="text-emerald-900 font-semibold truncate text-[11px]">{f.name}</span>
                          <button
                            type="button"
                            onClick={() => triggerFileDownload(f, f.name)}
                            className="text-emerald-700 hover:text-emerald-900 font-bold text-[10px] flex items-center gap-1 bg-white px-2 py-1 rounded border border-emerald-300 shadow-2xs cursor-pointer"
                          >
                            <FiDownload className="w-3 h-3" /> Download
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-3 border-t border-slate-100">
                  <button
                    onClick={() => setShowViewModal(false)}
                    className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl transition cursor-pointer text-xs"
                  >
                    Close Preview
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── MODAL 4: DESIGNER SLIP VIEW & PRINT (Exact Physical Slip Format) ── */}
        <DesignerSlipModal
          open={showSlipModal}
          onClose={() => {
            setShowSlipModal(false);
            setSlipRequest(null);
          }}
          request={slipRequest}
        />
      </div>
    </Base>
  );
}
