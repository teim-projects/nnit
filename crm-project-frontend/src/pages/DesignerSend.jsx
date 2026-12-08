import React, { useState, useEffect, useMemo, useCallback } from "react";
import Base from "../components/Base";
import TableView from "../components/TableView";
import AddDesignerSendModal from "../components/designer/AddDesignerSendModal";
import DesignerSlipModal from "../components/designer/DesignerSlipModal";
import SalesRevisionModal from "../components/designer/SalesRevisionModal";
import DesignVersionHistoryModal from "../components/designer/DesignVersionHistoryModal";
import { getCurrentUserDisplayName, getStoredToken, isRequestOwnedByUser, isSameDesignRequest } from "../utils/auth";
import { safeSaveDesignRequests } from "../utils/designFileStorage";
import {
  fetchDesignLeadsFromBackend,
  mergeDesignRequests,
  normalizeDesignStatus,
  readCachedBackendLeads,
  readLocalDesignRequests
} from "../utils/designRequestSync";
import { useUserRole } from "../hooks/useAuth";
import { MdAdd, MdRemoveRedEye, MdEdit, MdDelete } from "react-icons/md";
import { FiClock, FiCheckCircle, FiSearch, FiRepeat, FiLayers, FiRefreshCw, FiAlertCircle } from "react-icons/fi";
import { IoLogoWhatsapp } from "react-icons/io5";
import Swal from "sweetalert2";

export default function DesignerSend() {
  const BASE_API = import.meta.env.VITE_BASE_API_URL || "";
  const token = getStoredToken();

  // User role & identity for strict ownership filtering
  const { userRole, userData, userName, isSuperUser } = useUserRole(BASE_API);
  const activeRole = (userRole?.name || localStorage.getItem("user_role") || "sales").trim().toLowerCase();
  const isSuper =
    isSuperUser ||
    localStorage.getItem("user_is_superuser") === "true" ||
    ["admin", "superadmin", "super admin", "sub-admin", "sub admin"].includes(activeRole);
  const currentUserName = getCurrentUserDisplayName();

  const [backendLeads, setBackendLeads] = useState(() => readCachedBackendLeads());
  const [localReqs, setLocalReqs] = useState(() => readLocalDesignRequests());
  const [loading, setLoading] = useState(() => {
    return readCachedBackendLeads().length === 0 && readLocalDesignRequests().length === 0;
  });
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 15;

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingRequest, setEditingRequest] = useState(null);
  const [showSlipModal, setShowSlipModal] = useState(false);
  const [slipRequest, setSlipRequest] = useState(null);
  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [revisionRequest, setRevisionRequest] = useState(null);
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [versionRequest, setVersionRequest] = useState(null);

  const requests = useMemo(() => {
    return mergeDesignRequests({
      backendLeads,
      localReqs,
      currentRole: activeRole,
      currentUserName,
    });
  }, [backendLeads, localReqs, activeRole, currentUserName]);

  // Fetch from backend and sync with localStorage (non-blocking if cached/local rows exist)
  const fetchRequests = useCallback(async () => {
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
      console.error("Error fetching requests:", err);
      setSyncError(err?.message || "Could not load from server");
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, [BASE_API]);

  useEffect(() => {
    fetchRequests();
    const handleLocalUpdate = () => setLocalReqs(readLocalDesignRequests());
    const handleFullUpdate = () => fetchRequests();
    window.addEventListener("designRequestUpdated", handleFullUpdate);
    window.addEventListener("storage", handleLocalUpdate);
    return () => {
      window.removeEventListener("designRequestUpdated", handleFullUpdate);
      window.removeEventListener("storage", handleLocalUpdate);
    };
  }, [fetchRequests]);

  // ── Ownership Filtering ───────────────────────────────────────────
  // Admin / Super Admin: sees ALL requests in system
  // Sales Person / Staff: sees ONLY requests created/sent by themselves
  const accessibleRequests = useMemo(() => {
    if (isSuper || activeRole === "designer") return requests;
    return requests.filter((r) =>
      isRequestOwnedByUser(r, { userRole, isSuperUser, userName, userData })
    );
  }, [requests, isSuper, activeRole, userRole, isSuperUser, userName, userData]);

  // Filters & Search applied to accessible requests
  const filteredRows = useMemo(() => {
    return accessibleRequests.filter((r) => {
      const st = normalizeDesignStatus(r);
      const matchSearch =
        !searchTerm.trim() ||
        (r.reqNo || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.id || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.clientCoName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.projectName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.contactPerson || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.contactNumber || "").includes(searchTerm) ||
        (r.requirements || "").toLowerCase().includes(searchTerm.toLowerCase());

      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "pending" && (st === "pending_drawing" || st === "revision_requested")) ||
        (statusFilter === "completed" && (st === "drawing_completed" || st === "attached_to_quotation"));

      return matchSearch && matchStatus;
    });
  }, [accessibleRequests, searchTerm, statusFilter]);

  // Pagination
  const totalPages = Math.ceil(filteredRows.length / PAGE_SIZE) || 1;
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [currentPage, totalPages]);
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, currentPage]);

  // Delete Request
  const handleDelete = async (request) => {
    const confirm = await Swal.fire({
      title: "Delete Request?",
      text: `Are you sure you want to remove request for "${request.projectName}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "Yes, Delete",
    });

    if (confirm.isConfirmed) {
      const existing = JSON.parse(localStorage.getItem("nnit_design_requests") || "[]");
      const updated = existing.filter((item) => !isSameDesignRequest(item, request));
      safeSaveDesignRequests(updated);

      // Also reset lead is_sent in backend if leadId exists
      if (BASE_API && request.leadId && token) {
        try {
          await fetch(`${BASE_API.replace(/\/$/, "")}/lead/lead/${request.leadId}/`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ is_sent: false }),
          });
        } catch {
          // ignore
        }
      }

      window.dispatchEvent(new Event("designRequestUpdated"));
      Swal.fire("Deleted!", "Request removed successfully.", "success");
    }
  };

  // Table Columns
  const columns = [
    {
      key: "reqNo",
      label: "Req #",
      render: (r) => (
        <span className="font-mono font-bold text-xs text-indigo-700 bg-indigo-50 px-2 py-1 rounded-md border border-indigo-200">
          {r.reqNo || r.id}
        </span>
      ),
    },
    {
      key: "version",
      label: "Version",
      render: (r) => {
        const verNo = r.current_version || (r.versions?.length || 1);
        return (
          <button
            onClick={() => {
              setVersionRequest(r);
              setShowVersionModal(true);
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-black bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 cursor-pointer shadow-2xs transition"
            title="Click to view Version Timeline & History"
          >
            <FiLayers className="w-3 h-3 text-indigo-500" />
            <span>V{verNo}</span>
          </button>
        );
      },
    },
    {
      key: "clientCoName",
      label: "Client / Co Name",
      render: (r) => (
        <div className="font-semibold text-gray-900">
          {r.clientCoName || r.customerName || "—"}
        </div>
      ),
    },
    {
      key: "projectName",
      label: "Project Name",
      render: (r) => (
        <div className="font-medium text-gray-800">
          {r.projectName || "—"}
        </div>
      ),
    },
    {
      key: "projectAddress",
      label: "Project Add",
      render: (r) => (
        <div className="text-gray-600 text-xs max-w-xs truncate" title={r.projectAddress}>
          {r.projectAddress || "—"}
        </div>
      ),
    },
    {
      key: "contactPerson",
      label: "Contact Person",
      render: (r) => (
        <div className="text-gray-800 font-medium text-xs">
          {r.contactPerson || "—"}
        </div>
      ),
    },
    {
      key: "contactNumber",
      label: "Contact No.",
      render: (r) => (
        <div className="flex items-center gap-1.5 font-mono text-xs text-gray-700 font-medium">
          <span>{r.contactNumber || "—"}</span>
          {r.contactNumber && r.contactNumber !== "—" && (
            <a
              href={`https://wa.me/91${r.contactNumber.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 hover:text-emerald-700 p-0.5"
              title="Chat on WhatsApp"
            >
              <IoLogoWhatsapp className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      ),
    },
    {
      key: "requirements",
      label: "Requirements 's",
      render: (r) => (
        <div className="max-w-xs font-mono text-xs text-indigo-900 bg-slate-50 p-1.5 rounded border border-slate-200 truncate" title={r.requirements}>
          {r.requirements || "—"}
        </div>
      ),
    },
    {
      key: "quantity",
      label: "Quantity",
      render: (r) => (
        <span className="text-xs font-medium text-gray-700 bg-gray-100 px-2 py-0.5 rounded">
          {r.quantity || "As per STD"}
        </span>
      ),
    },
    {
      key: "remark",
      label: "Remark",
      render: (r) => (
        <span className="text-xs text-gray-500 italic">
          {r.remark || "-"}
        </span>
      ),
    },
    {
      key: "salesPersonName",
      label: "Sent By (Sales)",
      render: (r) => (
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
          <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-bold shrink-0">
            👤
          </span>
          <span className="truncate max-w-[110px]">
            {(r.salesPersonName && r.salesPersonName !== "Sales Person")
              ? r.salesPersonName
              : (getCurrentUserDisplayName() || "Sales Person")}
          </span>
        </div>
      ),
    },
    {
      key: "sentDate",
      label: "Sent Date & Time",
      render: (r) => (
        <div className="text-xs text-slate-600 font-medium whitespace-nowrap">
          {r.sentDate || "—"}
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (r) => {
        const verNo = r.current_version || (r.versions?.length || 1);
        const st = normalizeDesignStatus(r);
        if (st === "revision_requested") {
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border bg-purple-50 text-purple-700 border-purple-200 animate-pulse">
              <FiRepeat className="w-3.5 h-3.5 text-purple-600" />
              Revision Req (V{verNo})
            </span>
          );
        }
        const isDone = st === "drawing_completed" || st === "attached_to_quotation";
        return (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
              isDone
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-amber-50 text-amber-700 border-amber-200"
            }`}
          >
            {isDone ? (
              <>
                <FiCheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                {st === "attached_to_quotation" ? `Quote Attached (V${verNo})` : `Drawing Ready (V${verNo})`}
              </>
            ) : (
              <>
                <FiClock className="w-3.5 h-3.5 text-amber-500 animate-spin" />
                In Queue (V{verNo})
              </>
            )}
          </span>
        );
      },
    },
  ];

  // Actions Renderer
  const actionsRenderer = (row) => (
    <div className="flex items-center gap-1.5">
      {/* Request Revision / Change Requirements */}
      <button
        onClick={() => {
          setRevisionRequest(row);
          setShowRevisionModal(true);
        }}
        className="p-1.5 text-purple-600 hover:text-purple-800 hover:bg-purple-50 rounded-lg transition"
        title="Request Revision / Change Requirements"
      >
        <FiRepeat className="w-4 h-4" />
      </button>

      {/* Version History Button */}
      <button
        onClick={() => {
          setVersionRequest(row);
          setShowVersionModal(true);
        }}
        className="p-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-lg transition"
        title="View Version History Timeline"
      >
        <FiLayers className="w-4 h-4" />
      </button>

      <button
        onClick={() => {
          setSlipRequest(row);
          setShowSlipModal(true);
        }}
        className="p-1.5 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
        title="View & Print Slip"
      >
        <MdRemoveRedEye className="w-4 h-4" />
      </button>

      <button
        onClick={() => {
          setEditingRequest(row);
          setShowAddModal(true);
        }}
        className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition"
        title="Edit Request"
      >
        <MdEdit className="w-4 h-4" />
      </button>

      <button
        onClick={() => handleDelete(row)}
        className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
        title="Delete Request"
      >
        <MdDelete className="w-4 h-4" />
      </button>
    </div>
  );

  // Stats
  const totalCount = accessibleRequests.length;
  const pendingCount = accessibleRequests.filter((r) => {
    const st = normalizeDesignStatus(r);
    return st === "pending_drawing" || st === "revision_requested";
  }).length;
  const completedCount = accessibleRequests.filter((r) => {
    const st = normalizeDesignStatus(r);
    return st === "drawing_completed" || st === "attached_to_quotation";
  }).length;

  return (
    <Base>
      <div className="space-y-6">
        {/* Top Header Card (Formatted identically to Lead.jsx) */}
        <div className="bg-white p-5 rounded-xl shadow-xs border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <span>🎨</span> Designer Send
              </h1>
              {isSuper ? (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Admin: All Entries
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-800 border border-indigo-200">
                  My Sent Requests ({userName || "Sales"})
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {loading && requests.length === 0
                ? "Loading requests..."
                : `${totalCount} Total Requests • ${filteredRows.length} Shown${syncing ? " • Syncing..." : ""}`}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={fetchRequests}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold transition cursor-pointer"
              title="Refresh from server"
            >
              <FiRefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin text-indigo-600" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              onClick={() => {
                setEditingRequest(null);
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-all shadow-sm hover:shadow-md cursor-pointer"
            >
              <MdAdd className="w-5 h-5" />
              <span>+ Send to Designer</span>
            </button>
          </div>
        </div>

        {syncError && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-2.5 rounded-xl flex items-center justify-between gap-3 text-xs font-medium">
            <div className="flex items-center gap-2">
              <FiAlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Server sync delayed or unavailable ({syncError}). Showing saved requests.</span>
            </div>
            <button
              onClick={fetchRequests}
              className="px-3 py-1 bg-white border border-amber-300 rounded-lg font-bold text-amber-800 hover:bg-amber-100 transition cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Quick Metric Pills */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div
            onClick={() => setStatusFilter("all")}
            className={`p-4 rounded-xl border transition cursor-pointer flex items-center justify-between ${
              statusFilter === "all"
                ? "bg-indigo-50/80 border-indigo-300 ring-2 ring-indigo-500/20 shadow-xs"
                : "bg-white border-gray-200 hover:border-gray-300"
            }`}
          >
            <div>
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Total Sent</p>
              <p className="text-2xl font-bold text-gray-900 mt-0.5">{totalCount}</p>
            </div>
            <span className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-base">
              📊
            </span>
          </div>

          <div
            onClick={() => setStatusFilter("pending")}
            className={`p-4 rounded-xl border transition cursor-pointer flex items-center justify-between ${
              statusFilter === "pending"
                ? "bg-amber-50/80 border-amber-300 ring-2 ring-amber-500/20 shadow-xs"
                : "bg-white border-gray-200 hover:border-gray-300"
            }`}
          >
            <div>
              <p className="text-xs font-bold text-amber-700 uppercase tracking-wider">In Designer Queue</p>
              <p className="text-2xl font-bold text-amber-900 mt-0.5">{pendingCount}</p>
            </div>
            <span className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-base">
              ⏳
            </span>
          </div>

          <div
            onClick={() => setStatusFilter("completed")}
            className={`p-4 rounded-xl border transition cursor-pointer flex items-center justify-between ${
              statusFilter === "completed"
                ? "bg-emerald-50/80 border-emerald-300 ring-2 ring-emerald-500/20 shadow-xs"
                : "bg-white border-gray-200 hover:border-gray-300"
            }`}
          >
            <div>
              <p className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Drawing Completed</p>
              <p className="text-2xl font-bold text-emerald-900 mt-0.5">{completedCount}</p>
            </div>
            <span className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-base">
              ✅
            </span>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-96">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search Client, Project, Contact, Requirement..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs font-medium text-gray-500">Filter Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-gray-50 focus:ring-2 focus:ring-indigo-500 font-medium"
            >
              <option value="all">All Requests</option>
              <option value="pending">Pending Drawing</option>
              <option value="completed">Drawing Completed</option>
            </select>
          </div>
        </div>

        {/* Table View Component */}
        <TableView
          columns={columns}
          rows={paginatedRows}
          loading={loading && requests.length === 0}
          page={currentPage}
          totalPages={totalPages}
          onPageChange={(p) => setCurrentPage(p)}
          pageSize={PAGE_SIZE}
          actions={actionsRenderer}
          emptyMessage="No design requests found. Click '+ Send to Designer' to create one."
        />

        {/* Add / Edit Modal */}
        {showAddModal && (
          <AddDesignerSendModal
            open={showAddModal}
            onClose={() => {
              setShowAddModal(false);
              setEditingRequest(null);
            }}
            onSuccess={() => fetchRequests()}
            baseApi={BASE_API}
            token={token}
            initialData={editingRequest}
          />
        )}

        {/* Exact Format Slip Modal (Print / View) */}
        {showSlipModal && (
          <DesignerSlipModal
            open={showSlipModal}
            onClose={() => {
              setShowSlipModal(false);
              setSlipRequest(null);
            }}
            request={slipRequest}
          />
        )}

        {/* Sales Revision Request Modal */}
        <SalesRevisionModal
          open={showRevisionModal}
          onClose={() => {
            setShowRevisionModal(false);
            setRevisionRequest(null);
          }}
          request={revisionRequest}
          onSuccess={() => fetchRequests()}
          baseApi={BASE_API}
          token={token}
        />

        {/* Version History Timeline Modal */}
        <DesignVersionHistoryModal
          open={showVersionModal}
          onClose={() => {
            setShowVersionModal(false);
            setVersionRequest(null);
          }}
          request={versionRequest}
        />
      </div>
    </Base>
  );
}
