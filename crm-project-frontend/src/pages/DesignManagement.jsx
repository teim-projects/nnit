import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  FiSend,
  FiFileText,
  FiCheckCircle,
  FiClock,
  FiUpload,
  FiPaperclip,
  FiPlus,
  FiX,
  FiEye,
  FiDownload,
  FiUser,
  FiLayers,
  FiCornerDownLeft,
  FiMapPin,
  FiFolder,
  FiTrash2,
  FiSearch,
  FiFilter,
  FiInfo,
  FiPrinter,
  FiRepeat,
  FiRefreshCw,
  FiAlertCircle
} from "react-icons/fi";
import { MdRemoveRedEye, MdEdit, MdDelete } from "react-icons/md";
import { IoLogoWhatsapp } from "react-icons/io5";
import Swal from "sweetalert2";
import Base from "../components/Base";
import { useModulePermissions, useUserRole } from "../hooks/useAuth";
import AddDesignerSendModal from "../components/designer/AddDesignerSendModal";
import DesignerSlipModal from "../components/designer/DesignerSlipModal";
import DesignerUploadModal from "../components/designer/DesignerUploadModal";
import SalesRevisionModal from "../components/designer/SalesRevisionModal";
import DesignVersionHistoryModal from "../components/designer/DesignVersionHistoryModal";
import { triggerFileDownload, safeSaveDesignRequests } from "../utils/designFileStorage";
import { getCurrentUserDisplayName, getStoredToken, isRequestOwnedByUser, isSameDesignRequest } from "../utils/auth";
import {
  fetchDesignLeadsFromBackend,
  mergeDesignRequests,
  normalizeDesignStatus,
  readCachedBackendLeads,
  readLocalDesignRequests
} from "../utils/designRequestSync";

export default function DesignManagement() {
  const BASE_API = import.meta.env.VITE_BASE_API_URL;
  const token = getStoredToken();

  const { canView, isLoading: loadingUser } = useModulePermissions("design_drawings");
  const { userRole, userData, userName, isSuperUser } = useUserRole(BASE_API);
  const activeRole = (userRole?.name || localStorage.getItem("user_role") || "sales").trim().toLowerCase();
  const isSuper =
    isSuperUser ||
    localStorage.getItem("user_is_superuser") === "true" ||
    ["admin", "superadmin", "super admin", "sub-admin", "sub admin"].includes(activeRole);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const initialTab = tabParam || (activeRole === "designer" ? "designer" : "sales");
  const sendParam = searchParams.get("send");
  const leadIdParam = searchParams.get("leadId");

  // Logged-in User Profile & Role
  const currentUserName = getCurrentUserDisplayName();
  const currentRole = activeRole;

  // Active Tab
  const [activeTab, setActiveTab] = useState(initialTab);
  const [tabManuallyChanged, setTabManuallyChanged] = useState(false);

  useEffect(() => {
    if (!tabParam && !tabManuallyChanged && activeRole === "designer") {
      setActiveTab("designer");
    }
  }, [tabParam, tabManuallyChanged, activeRole]);

  const [backendLeads, setBackendLeads] = useState(() => readCachedBackendLeads());
  const [localReqs, setLocalReqs] = useState(() => readLocalDesignRequests());
  const [loading, setLoading] = useState(() => {
    return readCachedBackendLeads().length === 0 && readLocalDesignRequests().length === 0;
  });
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Clear all design requests from storage
  const handleClearAllRequests = () => {
    Swal.fire({
      title: "Clear All Local Design Requests?",
      text: "This will remove locally stored design requests from this browser.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, Clear All",
      confirmButtonColor: "#ef4444",
    }).then((res) => {
      if (res.isConfirmed) {
        safeSaveDesignRequests([]);
        setLocalReqs([]);
        window.dispatchEvent(new Event("designRequestUpdated"));
        window.dispatchEvent(new Event("storage"));
        Swal.fire("Cleared!", "Local design requests have been removed.", "success");
      }
    });
  };

  const designRequests = useMemo(() => {
    return mergeDesignRequests({
      backendLeads,
      localReqs,
      currentRole,
      currentUserName,
    });
  }, [backendLeads, localReqs, currentRole, currentUserName]);

  // Sync all sent + old completed requests from backend database + localStorage
  const fetchAllRequests = useCallback(async () => {
    setSyncing(true);
    setSyncError(null);
    setLocalReqs(readLocalDesignRequests());
    try {
      const { backendLeads: fetched, ok, error } = await fetchDesignLeadsFromBackend({
        baseApi: BASE_API,
        token: getStoredToken(),
      });
      if (ok || fetched.length > 0) {
        setBackendLeads(fetched);
      } else if (error) {
        setSyncError(error);
      }
    } catch (err) {
      console.error("Error loading design requests:", err);
      setSyncError(err?.message || "Could not load from server");
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, [BASE_API]);

  useEffect(() => {
    fetchAllRequests();
    const handleLocal = () => setLocalReqs(readLocalDesignRequests());
    const handleSync = () => fetchAllRequests();
    window.addEventListener("designRequestUpdated", handleSync);
    window.addEventListener("storage", handleLocal);
    return () => {
      window.removeEventListener("designRequestUpdated", handleSync);
      window.removeEventListener("storage", handleLocal);
    };
  }, [fetchAllRequests]);

  // Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingRequest, setEditingRequest] = useState(null);
  const [showSlipModal, setShowSlipModal] = useState(false);
  const [slipRequest, setSlipRequest] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadRequest, setUploadRequest] = useState(null);
  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [revisionRequest, setRevisionRequest] = useState(null);
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [versionRequest, setVersionRequest] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Check URL params for auto-open
  useEffect(() => {
    if (sendParam === "true") {
      setShowAddModal(true);
    }
  }, [sendParam]);

  // Filtered requests based on active tab, ownership & search/status
  // Admin / Super Admin: sees ALL requests across system
  // Sales Person / Staff: in Sales tab sees ONLY requests they created/sent
  const filteredRequests = useMemo(() => {
    return designRequests.filter(r => {
      if (activeTab === "sales" && !isSuper && activeRole !== "designer") {
        const isMine = isRequestOwnedByUser(r, { userRole, isSuperUser, userName, userData });
        if (!isMine) return false;
      }

      const st = normalizeDesignStatus(r);
      const matchSearch =
        searchQuery === "" ||
        r.id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.reqNo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.clientCoName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.projectName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.location?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.projectAddress?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.contactPerson?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.contactNumber?.includes(searchQuery) ||
        r.salesPersonName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.requirements?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "pending" && (st === "pending_drawing" || st === "revision_requested")) ||
        (statusFilter === "revision" && st === "revision_requested") ||
        (statusFilter === "completed" && (st === "drawing_completed" || st === "attached_to_quotation"));

      return matchSearch && matchStatus;
    });
  }, [designRequests, searchQuery, statusFilter, activeTab, isSuper, activeRole, userRole, isSuperUser, userName, userData]);

  // Metric Counts (Calculated for accessible requests)
  const accessibleRequestsForMetrics = useMemo(() => {
    if (isSuper || activeRole === "designer") return designRequests;
    return designRequests.filter(r => isRequestOwnedByUser(r, { userRole, isSuperUser, userName, userData }));
  }, [designRequests, isSuper, activeRole, userRole, isSuperUser, userName, userData]);

  const metrics = useMemo(() => {
    const list = accessibleRequestsForMetrics;
    const total = list.length;
    const pending = list.filter(r => normalizeDesignStatus(r) === "pending_drawing").length;
    const revisions = list.filter(r => normalizeDesignStatus(r) === "revision_requested").length;
    const completed = list.filter(r => {
      const st = normalizeDesignStatus(r);
      return st === "drawing_completed" || st === "attached_to_quotation";
    }).length;
    const attached = list.filter(r => normalizeDesignStatus(r) === "attached_to_quotation").length;
    return { total, pending, revisions, completed, attached };
  }, [accessibleRequestsForMetrics]);

  // Open New / Edit Designer Send Modal
  const handleOpenSendModal = () => {
    setEditingRequest(null);
    setShowAddModal(true);
  };

  const handleEditRequest = (req) => {
    setEditingRequest(req);
    setShowAddModal(true);
  };

  // Delete Request
  const handleDeleteRequest = async (req) => {
    const confirm = await Swal.fire({
      title: "Delete Request?",
      text: `Are you sure you want to remove request for "${req.projectName || req.customerName}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "Yes, Delete",
    });

    if (confirm.isConfirmed) {
      const existing = readLocalDesignRequests();
      const updated = existing.filter((item) => !isSameDesignRequest(item, req));
      safeSaveDesignRequests(updated);
      setLocalReqs(updated);
      if (req.leadId) {
        setBackendLeads((prev) => prev.filter((l) => String(l.id) !== String(req.leadId)));
      }

      if (BASE_API && req.leadId && token) {
        try {
          await fetch(`${BASE_API}/lead/lead/${req.leadId}/`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ is_sent: false, is_received: false }),
          });
        } catch {
          // ignore
        }
      }

      window.dispatchEvent(new Event("designRequestUpdated"));
      window.dispatchEvent(new Event("storage"));
      Swal.fire("Deleted!", "Request removed successfully.", "success");
    }
  };

  // Action 2: Designer Opens Upload Modal
  const handleOpenUploadModal = (req) => {
    setUploadRequest(req);
    setShowUploadModal(true);
  };

  // Action 4: Sales Person Attaches Drawing to Quotation
  const handleAttachToQuotation = (req) => {
    const existing = readLocalDesignRequests();
    let found = false;
    const updated = existing.map((r) => {
      if (isSameDesignRequest(r, req)) {
        found = true;
        return { ...r, status: "attached_to_quotation", attachedToQuotation: true, is_received: 1, is_sent: 1 };
      }
      return r;
    });
    if (!found) {
      updated.unshift({ ...req, status: "attached_to_quotation", attachedToQuotation: true, is_received: 1, is_sent: 1 });
    }
    safeSaveDesignRequests(updated);
    setLocalReqs(updated);
    window.dispatchEvent(new Event("designRequestUpdated"));
    window.dispatchEvent(new Event("storage"));
    Swal.fire({
      title: "Drawing Attached to Quotation!",
      text: `Drawing "${req.drawingTitle || req.id}" attached to Quotation for ${req.customerName}. Redirecting to Quotations...`,
      icon: "success",
      showCancelButton: true,
      confirmButtonText: "Go to Quotations Page",
      cancelButtonText: "Stay Here"
    }).then(res => {
      if (res.isConfirmed) {
        navigate("/quotation");
      }
    });
  };

  if (!loadingUser && !canView) {
    return (
      <Base title="Design Drawings">
        <div className="p-8 text-center text-slate-500 bg-white rounded-xl shadow mt-6">
          <h3 className="text-xl font-bold text-slate-800 mb-2">Access Denied</h3>
          <p>You do not have permission to view Design Drawings.</p>
        </div>
      </Base>
    );
  }

  return (
    <Base title="Design Drawings">
      <div className="p-4 sm:p-5 space-y-5 font-sans bg-[#f8fafc] min-h-full">
        
        {/* ── Page Header Bar ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl shadow-xs border border-slate-200/80">
          <div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              <span>Design & Drawing Workflow</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-black uppercase border border-indigo-200/80 tracking-wider">
                {currentRole === "admin" ? "Admin Mode" : currentRole === "designer" ? "Designer Queue" : "Sales View"}
              </span>
            </h1>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              Send Lead Details (Project Name, Customer Name, Site Location, Requirements & Layout) to Designer
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={fetchAllRequests}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80 rounded-xl transition cursor-pointer shadow-2xs"
              title="Refresh design requests"
            >
              <FiRefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin text-indigo-600" : ""}`} />
              <span>{syncing ? "Syncing..." : "Refresh"}</span>
            </button>

            {designRequests.length > 0 && (
              <button
                onClick={handleClearAllRequests}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 rounded-xl transition cursor-pointer shadow-2xs"
                title="Clear all design requests"
              >
                <FiTrash2 className="w-3.5 h-3.5" />
                <span>Clear All</span>
              </button>
            )}

            {currentRole !== "designer" && (
              <button
                onClick={handleOpenSendModal}
                className="flex items-center gap-2 px-4 py-2 text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition shadow-xs cursor-pointer"
              >
                <FiSend className="w-3.5 h-3.5" />
                <span>Send Lead to Designer</span>
              </button>
            )}
          </div>
        </div>

        {/* ── Metric Cards ── */}
        {syncError && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-2.5 rounded-xl flex items-center justify-between gap-3 text-xs font-medium">
            <div className="flex items-center gap-2">
              <FiAlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Server sync delayed or unavailable ({syncError}). Showing saved requests.</span>
            </div>
            <button
              onClick={fetchAllRequests}
              className="px-3 py-1 bg-white border border-amber-300 rounded-lg font-bold text-amber-800 hover:bg-amber-100 transition cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Total Requests</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{metrics.total}</div>
            </div>
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
              <FiLayers className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Pending Drawing</span>
              <div className="text-2xl font-black text-amber-600 mt-1">{metrics.pending}</div>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
              <FiClock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Drawings Completed</span>
              <div className="text-2xl font-black text-emerald-600 mt-1">{metrics.completed}</div>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
              <FiCheckCircle className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Attached to Quote</span>
              <div className="text-2xl font-black text-blue-600 mt-1">{metrics.attached}</div>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
              <FiPaperclip className="w-5 h-5" />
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
                All ({metrics.total})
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

        {/* ── Tabs Navigation ── */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 px-5 pt-3">
          <div className="flex items-center gap-6 border-b border-slate-200/80">
            <button
              onClick={() => {
                setTabManuallyChanged(true);
                setActiveTab("sales");
              }}
              className={`pb-3 text-xs sm:text-sm font-extrabold transition-all relative cursor-pointer ${
                activeTab === "sales" ? "text-indigo-600 border-b-2 border-indigo-600" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Design Drawings (Sales Person View)
            </button>

            <button
              onClick={() => {
                setTabManuallyChanged(true);
                setActiveTab("designer");
              }}
              className={`pb-3 text-xs sm:text-sm font-extrabold transition-all relative cursor-pointer ${
                activeTab === "designer" ? "text-indigo-600 border-b-2 border-indigo-600" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Designer Queue (Designer View)
            </button>
          </div>
        </div>

        {/* ── TAB 1: SALES PERSON VIEW ── */}
        {activeTab === "sales" && (
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200/80 bg-slate-50/60 flex items-center justify-between">
              <h3 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-2">
                <span>Design Requests Sent by Sales Person</span>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-200/80 text-slate-700 font-black text-xs">
                  {filteredRequests.length}
                </span>
              </h3>
              <button
                onClick={handleOpenSendModal}
                className="px-3.5 py-1.5 text-xs font-bold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <FiPlus /> New Design Request
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/70 text-slate-700 font-extrabold border-b border-slate-200/80 uppercase tracking-wider text-[11px]">
                    <th className="py-3.5 px-3 w-20">Req #</th>
                    <th className="py-3.5 px-3 w-16 text-center">Version</th>
                    <th className="py-3.5 px-4">Client / Co & Project</th>
                    <th className="py-3.5 px-4">Project Add</th>
                    <th className="py-3.5 px-4">Contact Person</th>
                    <th className="py-3.5 px-4 max-w-xs">Requirements 's</th>
                    <th className="py-3.5 px-4">Customer Layout</th>
                    <th className="py-3.5 px-4">Sales Person (Sent By)</th>
                    <th className="py-3.5 px-4">Sent Date & Time</th>
                    <th className="py-3.5 px-4">Drawing Status</th>
                    <th className="py-3.5 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredRequests.length > 0 ? (
                    filteredRequests.map(req => {
                      const verNo = req.current_version || (req.versions?.length || 1);
                      const st = normalizeDesignStatus(req);
                      return (
                        <tr key={req.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-3">
                            <span className="font-mono font-bold text-xs text-indigo-700 bg-indigo-50 px-2 py-1 rounded-md border border-indigo-200">
                              {req.reqNo || req.id}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            <button
                              onClick={() => {
                                setVersionRequest(req);
                                setShowVersionModal(true);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-black bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 cursor-pointer shadow-2xs transition"
                              title="Click to view Version Timeline & History"
                            >
                              <FiLayers className="w-3 h-3 text-indigo-500" />
                              <span>V{verNo}</span>
                            </button>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-extrabold text-slate-900 text-xs">{req.clientCoName || req.customerName}</div>
                            <div className="text-xs text-indigo-600 font-semibold flex items-center gap-1 mt-0.5">
                              <FiFolder className="w-3.5 h-3.5 shrink-0" />
                              <span>{req.projectName || "N/A"}</span>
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
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-800 text-xs">{req.contactPerson || "—"}</div>
                            {req.contactNumber && req.contactNumber !== "—" && (
                              <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500 mt-0.5">
                                <span>{req.contactNumber}</span>
                                <a
                                  href={`https://wa.me/91${req.contactNumber.replace(/\D/g, "")}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-emerald-600 hover:text-emerald-700 p-0.5"
                                  title="WhatsApp"
                                >
                                  <IoLogoWhatsapp className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 max-w-xs">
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
                                  : (currentRole === "sales" ? currentUserName : (req.salesPersonName || "Sales Person"))}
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
                                <FiClock className="w-3.5 h-3.5" /> In Queue (V{verNo})
                              </span>
                            )}
                            {st === "drawing_completed" && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                <FiCheckCircle className="w-3.5 h-3.5" /> Drawing Ready (V{verNo})
                              </span>
                            )}
                            {st === "attached_to_quotation" && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200/80">
                                <FiPaperclip className="w-3.5 h-3.5" /> Quote Attached (V{verNo})
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-center gap-1.5">
                              {/* Request Revision / Change Requirements */}
                              <button
                                onClick={() => {
                                  setRevisionRequest(req);
                                  setShowRevisionModal(true);
                                }}
                                className="w-8 h-8 rounded-full bg-purple-50 hover:bg-purple-600 text-purple-700 hover:text-white flex items-center justify-center transition cursor-pointer shadow-2xs shrink-0"
                                title="Request Revision / Change Requirements"
                              >
                                <FiRepeat className="w-4 h-4" />
                              </button>

                              {/* Version History Button */}
                              <button
                                onClick={() => {
                                  setVersionRequest(req);
                                  setShowVersionModal(true);
                                }}
                                className="w-8 h-8 rounded-full bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white flex items-center justify-center transition cursor-pointer shadow-2xs shrink-0"
                                title="View Version History Timeline"
                              >
                                <FiLayers className="w-4 h-4" />
                              </button>

                              {/* View / Print Slip */}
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

                              {/* Edit Request */}
                              <button
                                onClick={() => handleEditRequest(req)}
                                className="w-8 h-8 rounded-full bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white flex items-center justify-center transition cursor-pointer shadow-2xs shrink-0"
                                title="Edit Request"
                              >
                                <MdEdit className="w-4 h-4" />
                              </button>

                              {/* Delete Request */}
                              <button
                                onClick={() => handleDeleteRequest(req)}
                                className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white flex items-center justify-center transition cursor-pointer shadow-2xs shrink-0"
                                title="Delete Request"
                              >
                                <MdDelete className="w-4 h-4" />
                              </button>

                              {/* Attach to Quotation if completed */}
                              {st === "drawing_completed" && (
                                <button
                                  onClick={() => handleAttachToQuotation(req)}
                                  className="w-8 h-8 rounded-full bg-[#00ac4f] hover:bg-[#009643] text-white flex items-center justify-center transition shadow-2xs cursor-pointer shrink-0"
                                  title="Attach to Quotation"
                                >
                                  <FiPaperclip className="w-4 h-4 text-white" />
                                </button>
                              )}

                              {/* View Quotation if attached */}
                              {st === "attached_to_quotation" && (
                                <button
                                  onClick={() => navigate("/quotation")}
                                  className="w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition shadow-2xs cursor-pointer shrink-0"
                                  title="View Quotation"
                                >
                                  <FiFileText className="w-4 h-4 text-white" />
                                </button>
                              )}

                              {/* View Details */}
                              <button
                                onClick={() => { setSelectedRequest(req); setShowViewModal(true); }}
                                className="w-8 h-8 rounded-full border border-slate-200 bg-white text-slate-500 hover:text-indigo-600 hover:border-indigo-300 flex items-center justify-center transition cursor-pointer shadow-2xs shrink-0"
                                title="View Full Details"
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
                      <td colSpan={11} className="py-12 text-center text-slate-400 font-semibold">
                        <div className="flex flex-col items-center gap-2">
                          <FiRefreshCw className="w-6 h-6 animate-spin text-indigo-500" />
                          <span>Loading design requests...</span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <tr>
                      <td colSpan={11} className="py-12 text-center text-slate-400 font-medium">
                        No design requests found. Click "Send Lead to Designer" above to create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── TAB 2: DESIGNER QUEUE VIEW ── */}
        {activeTab === "designer" && (
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200/80 bg-slate-50/60 flex items-center justify-between">
              <h3 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-2">
                <span>Designer Incoming Queue</span>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-200/80 text-slate-700 font-black text-xs">
                  {filteredRequests.length}
                </span>
              </h3>
              <span className="text-xs text-slate-500 font-medium hidden sm:inline">
                Upload CAD (.dwg/.dxf), PDF, or layout files and send to Sales • Multiple file support & Revisions
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/70 text-slate-600 font-extrabold border-b border-slate-200/80 uppercase tracking-wider text-[11px]">
                    <th className="py-3.5 px-3 w-20">Req #</th>
                    <th className="py-3.5 px-3 w-16 text-center">Version</th>
                    <th className="py-3.5 px-4">Client / Co & Project</th>
                    <th className="py-3.5 px-4">Project Add</th>
                    <th className="py-3.5 px-4">Contact Person</th>
                    <th className="py-3.5 px-4 max-w-xs">Requirements 's</th>
                    <th className="py-3.5 px-4">Customer Layout</th>
                    <th className="py-3.5 px-4">Sales Person (Sent By)</th>
                    <th className="py-3.5 px-4">Sent Date & Time</th>
                    <th className="py-3.5 px-4">Design Status</th>
                    <th className="py-3.5 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredRequests.length > 0 ? (
                    filteredRequests.map(req => {
                      const verNo = req.current_version || (req.versions?.length || 1);
                      const st = normalizeDesignStatus(req);
                      return (
                        <tr key={req.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-3">
                            <span className="font-mono font-bold text-xs text-indigo-700 bg-indigo-50 px-2 py-1 rounded-md border border-indigo-200">
                              {req.reqNo || req.id}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            <button
                              onClick={() => {
                                setVersionRequest(req);
                                setShowVersionModal(true);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-black bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 cursor-pointer shadow-2xs transition"
                              title="Click to view Version Timeline & History"
                            >
                              <FiLayers className="w-3 h-3 text-indigo-500" />
                              <span>V{verNo}</span>
                            </button>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-extrabold text-slate-900 text-xs">{req.clientCoName || req.customerName}</div>
                            <div className="text-xs text-indigo-600 font-semibold flex items-center gap-1 mt-0.5">
                              <FiFolder className="w-3.5 h-3.5 shrink-0" />
                              <span>{req.projectName || "N/A"}</span>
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
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-800 text-xs">{req.contactPerson || "—"}</div>
                            {req.contactNumber && req.contactNumber !== "—" && (
                              <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500 mt-0.5">
                                <span>{req.contactNumber}</span>
                              </div>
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
                                  : (currentRole === "sales" ? currentUserName : (req.salesPersonName || "Sales Person"))}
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
                              {/* Upload CAD Drawing */}
                              <button
                                onClick={() => handleOpenUploadModal(req)}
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

                              {/* View Slip */}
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

                              {/* View Details */}
                              <button
                                onClick={() => { setSelectedRequest(req); setShowViewModal(true); }}
                                className="w-8 h-8 rounded-full border border-slate-200 bg-white text-slate-500 hover:text-indigo-600 hover:border-indigo-300 flex items-center justify-center transition cursor-pointer shadow-2xs shrink-0"
                                title="View Details"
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
                      <td colSpan={11} className="py-12 text-center text-slate-400 font-semibold">
                        <div className="flex flex-col items-center gap-2">
                          <FiRefreshCw className="w-6 h-6 animate-spin text-indigo-500" />
                          <span>Loading design requests...</span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <tr>
                      <td colSpan={11} className="py-12 text-center text-slate-400 font-medium">
                        No design requests in Designer Queue.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── MODAL 1: ADD / EDIT DESIGNER REQUEST (Full Slip Format) ── */}
        <AddDesignerSendModal
          open={showAddModal}
          onClose={() => {
            setShowAddModal(false);
            setEditingRequest(null);
          }}
          onSuccess={() => fetchAllRequests()}
          baseApi={BASE_API}
          token={token}
          initialData={editingRequest}
          initialLeadId={leadIdParam}
        />

        {/* ── MODAL: DESIGNER SLIP VIEW & PRINT (Exact Physical Slip Format) ── */}
        <DesignerSlipModal
          open={showSlipModal}
          onClose={() => {
            setShowSlipModal(false);
            setSlipRequest(null);
          }}
          request={slipRequest}
        />

        {/* ── MODAL 2: DESIGNER MULTI-FILE UPLOAD & REVISION MODAL ── */}
        <DesignerUploadModal
          open={showUploadModal}
          onClose={() => {
            setShowUploadModal(false);
            setUploadRequest(null);
          }}
          request={uploadRequest}
          onSuccess={() => {
            fetchAllRequests();
            setShowUploadModal(false);
            setUploadRequest(null);
          }}
          baseApi={BASE_API}
          token={token}
        />

        {/* ── MODAL 3: SALES REVISION REQUEST MODAL (Change Requirements) ── */}
        <SalesRevisionModal
          open={showRevisionModal}
          onClose={() => {
            setShowRevisionModal(false);
            setRevisionRequest(null);
          }}
          request={revisionRequest}
          onSuccess={() => {
            fetchAllRequests();
            setShowRevisionModal(false);
            setRevisionRequest(null);
          }}
          baseApi={BASE_API}
          token={token}
        />

        {/* ── MODAL 4: DESIGN VERSION HISTORY TIMELINE ── */}
        <DesignVersionHistoryModal
          open={showVersionModal}
          onClose={() => {
            setShowVersionModal(false);
            setVersionRequest(null);
          }}
          request={versionRequest}
        />

        {/* ── MODAL 5: VIEW ALL DETAILS PREVIEW ── */}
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
                    <span className="text-slate-400 font-bold block text-[10px] uppercase tracking-wider">PROJECT NAME</span>
                    <span className="font-black text-indigo-700 text-sm">{selectedRequest.projectName || selectedRequest.companyName || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold block text-[10px] uppercase tracking-wider">CLIENT / CUSTOMER</span>
                    <span className="font-black text-slate-900 text-sm">{selectedRequest.clientCoName || selectedRequest.customerName}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400 font-bold block text-[10px] uppercase tracking-wider">SITE LOCATION</span>
                    <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5 mt-0.5">
                      <FiMapPin className="text-rose-500 shrink-0" /> {selectedRequest.projectAddress || selectedRequest.location || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold block text-[10px] uppercase tracking-wider">SENT BY (SALES PERSON)</span>
                    <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5 mt-0.5">
                      <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-bold shrink-0">👤</span>
                      {(selectedRequest.salesPersonName && selectedRequest.salesPersonName !== "Sales Person")
                        ? selectedRequest.salesPersonName
                        : (currentRole === "sales" ? currentUserName : (selectedRequest.salesPersonName || "Sales Person"))}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold block text-[10px] uppercase tracking-wider">SENT DATE & TIME</span>
                    <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5 mt-0.5">
                      <FiClock className="text-slate-400 shrink-0" /> {selectedRequest.sentDate || "—"}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="font-bold text-slate-700 block mb-1">SITE REQUIREMENTS & SPECS:</span>
                  <div className="p-3.5 bg-slate-100 rounded-xl border border-slate-200/80 text-slate-800 font-medium whitespace-pre-line max-h-40 overflow-y-auto text-xs leading-relaxed">
                    {selectedRequest.requirements}
                  </div>
                </div>

                {/* Customer Provided Layout */}
                <div>
                  <span className="font-bold text-slate-700 block mb-1">CUSTOMER PROVIDED LAYOUT FILE:</span>
                  {selectedRequest.customerLayoutName || selectedRequest.customerLayoutUrl ? (
                    <div className="p-3 bg-indigo-50/80 rounded-xl border border-indigo-200/80 flex items-center justify-between">
                      <span className="font-bold text-indigo-900 flex items-center gap-1.5 truncate text-xs">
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

                {/* Designer Uploaded CAD Files (Multiple File Support) */}
                {selectedRequest.drawingFiles && Array.isArray(selectedRequest.drawingFiles) && selectedRequest.drawingFiles.length > 0 ? (
                  <div>
                    <span className="font-bold text-slate-700 block mb-1">
                      DESIGNER CAD FILES ({selectedRequest.drawingFiles.length}):
                    </span>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {selectedRequest.drawingFiles.map((f, i) => (
                        <div key={i} className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between">
                          <span className="text-emerald-900 font-bold truncate text-[11px]">{f.name}</span>
                          <button
                            type="button"
                            onClick={() => triggerFileDownload(f, f.name)}
                            className="text-emerald-700 hover:text-emerald-900 font-bold text-[10px] flex items-center gap-1 bg-white px-2 py-1 rounded-md border border-emerald-300 shadow-2xs cursor-pointer"
                          >
                            <FiDownload className="w-3 h-3" /> Download
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (selectedRequest.drawingUrl || selectedRequest.fileName) ? (
                  <div className="p-3 bg-slate-100 rounded-xl border border-slate-200/80 flex items-center justify-between">
                    <span className="font-bold text-slate-900 block text-xs truncate">{selectedRequest.fileName || "CAD Drawing.dwg"}</span>
                    <button
                      type="button"
                      onClick={() => triggerFileDownload({ url: selectedRequest.drawingUrl, name: selectedRequest.fileName }, selectedRequest.fileName || "Drawing.dwg")}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs flex items-center gap-1 shrink-0 transition cursor-pointer shadow-xs"
                    >
                      <FiDownload /> Download CAD
                    </button>
                  </div>
                ) : null}

                <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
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

      </div>
    </Base>
  );
}
