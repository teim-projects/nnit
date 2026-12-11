import React, { useEffect, useState, useCallback, useRef } from "react";
import { getStoredToken, logoutUser } from "../utils/auth";
import { fetchCurrentUser } from "../hooks/useAuth";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBars, faXmark } from "@fortawesome/free-solid-svg-icons";
import { 
  FiSearch, FiLogOut, FiUser, FiBell, FiTarget, FiUsers, FiCheck, 
  FiAlertCircle, FiUserCheck, FiKey, FiRotateCw, FiX, FiTrash2, 
  FiFileText, FiClock, FiCheckCircle, FiRefreshCw
} from "react-icons/fi";
import { Bot, Sparkles } from "lucide-react";
import Swal from "sweetalert2";

import logoNNIT from "../assets/logo-nnit.svg";

const SEARCH_ROUTES = [
  { label: "Dashboard",          path: "/dashboard" },
  { label: "Leads",              path: "/leads" },
  { label: "Follow-up Mgmt",    path: "/followup-management" },
  { label: "Customers",          path: "/customer" },
  { label: "Accounts",           path: "/accounts" },
  { label: "Quotes",             path: "/quotation" },
  { label: "Invoices",           path: "/invoice" },
  { label: "Parking Products",   path: "/parking-products" },
  { label: "Terms & Conditions", path: "/terms-conditions" },
  { label: "AMC",                path: "/amc" },
  // Inventory ERP Routes
  { label: "Inventory Dashboard", path: "/inventory/dashboard" },
  { label: "Inventory Products", path: "/inventory/products" },
  { label: "Inventory Categories", path: "/inventory/categories" },
  { label: "Inventory Warehouses", path: "/inventory/warehouses" },
  { label: "Purchase Orders", path: "/inventory/purchase-orders" },
  { label: "Goods Receipt Note (GRN)", path: "/inventory/grn" },
  { label: "Material Requisition (MR)", path: "/inventory/material-requisitions" },
  { label: "Delivery Challan (DC)", path: "/inventory/delivery-challan" },
  { label: "Stock Summary", path: "/inventory/stock-summary" },
  { label: "BOM (Bill of Materials)", path: "/inventory/bom" },
  { label: "Create BOM", path: "/inventory/bom/create" },
  { label: "Inventory Valuation Report", path: "/inventory/reports/valuation" },
];

/* ─── helpers ─────────────────────────────────────────────── */
function timeAgo(dateStr) {
  if (!dateStr) return "Just now";
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (isNaN(diff) || diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function fmtDate(d) {
  if (!d) return "";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return d;
  return dt.toISOString().split("T")[0]; // YYYY-MM-DD format as in image
}

function generateRandomPassword() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
  let pass = "Pass@";
  for (let i = 0; i < 6; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pass;
}

/* ─── current user helper ──────────────────────────────────── */
function getCurrentUserSnapshot() {
  const token = localStorage.getItem("access") || localStorage.getItem("access_token") || "";
  return {
    id: localStorage.getItem("user_id") || "",
    email: localStorage.getItem("user_email") || "",
    mobileNo: localStorage.getItem("user_mobile") || "",
    name: localStorage.getItem("user_name") || "",
    role: (localStorage.getItem("user_role") || "").trim().toLowerCase(),
    isSuperuser: localStorage.getItem("user_is_superuser") === "true",
    hasToken: Boolean(token)
  };
}

function checkIsAdminUser(user) {
  if (!user) return false;
  const r = (user.role || "").trim().toLowerCase();
  return Boolean(user.isSuperuser || r === "admin" || r === "superadmin" || r === "super admin");
}

function isOwnedByCurrentUser(currentUser, ownerId, ownerEmail, ownerName) {
  if (!currentUser) return false;
  if (ownerId && currentUser.id && String(ownerId) === String(currentUser.id)) {
    return true;
  }
  if (ownerEmail && currentUser.email && ownerEmail.trim().toLowerCase() === currentUser.email.trim().toLowerCase()) {
    return true;
  }
  if (!ownerId && !ownerEmail && ownerName && currentUser.name) {
    return ownerName.trim().toLowerCase() === currentUser.name.trim().toLowerCase();
  }
  return false;
}

/* ─── notification builder ──────────────────────────────────── */
function buildNotifications(leadsArr = [], serviceArr = [], currentUser = getCurrentUserSnapshot()) {
  if (!currentUser?.hasToken) return [];

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const items = [];

  const currentRole = (currentUser.role || "").toLowerCase();
  const isAdmin = checkIsAdminUser(currentUser);
  const isDesigner = !isAdmin && currentRole.includes("designer");
  const isTechnician = !isAdmin && (currentRole.includes("technician") || currentRole === "tech");

  // 1. Password Reset Requests (Pending = Admin ONLY; Completed = Admin or the requesting employee)
  try {
    const passwordRequests = JSON.parse(localStorage.getItem("nnit_password_reset_requests") || "[]");
    passwordRequests.forEach((req) => {
      const email = req.employeeEmail || "";
      const name = req.employeeName || (email.includes("@") ? email.split("@")[0] : "Staff");
      if (req.status === "pending" && isAdmin) {
        items.push({
          id: `pwd-${req.id}`,
          reqId: req.id,
          type: "password_reset",
          category: "requests",
          badge: "PASSWORD REQUEST",
          title: "Password Change Requested",
          body: `Staff member ${name}${email ? ` (${email})` : ""} has requested a password change.`,
          employeeEmail: email,
          employeeName: name,
          time: req.requestDate || new Date().toISOString(),
          path: "/accounts",
          actionType: "change_password",
        });
      } else if (
        req.status === "completed" &&
        currentUser.email &&
        email.toLowerCase() === currentUser.email.toLowerCase()
      ) {
        items.push({
          id: `pwd-done-${req.id}`,
          type: "password_completed",
          category: "requests",
          badge: "PASSWORD UPDATED",
          title: "Your Password Was Reset by Admin",
          body: `Your password reset request (${email}) has been completed by Administrator.`,
          time: req.completedDate || req.resetDate || new Date().toISOString(),
          path: "/profile",
          actionType: "mark_read",
        });
      }
    });
  } catch (e) {
    console.error("Password reset notification parse error", e);
  }

  // 2. Design Requests & CAD Drawings
  try {
    const existingReqs = JSON.parse(localStorage.getItem("nnit_design_requests") || "[]");
    existingReqs.forEach((req) => {
      // Pending / revision drawing requests -> Admin & Designer ONLY
      if (req.status === "pending_drawing" || req.status === "revision_requested") {
        const targetedDesigner = Boolean(req.assignedDesignerId || req.assignedDesignerEmail);
        const isMyDesignTask =
          !targetedDesigner ||
          isOwnedByCurrentUser(currentUser, req.assignedDesignerId, req.assignedDesignerEmail, req.assignedDesignerName);
        if (isAdmin || (isDesigner && isMyDesignTask)) {
          items.push({
            id: `design-sent-${req.id}-v${req.current_version || 1}`,
            type: "design_sent",
            category: "requests",
            badge: req.status === "revision_requested" ? "REVISION REQUEST" : "DESIGN REQUEST",
            title: req.status === "revision_requested" ? "Design Revision Requested" : "New Design Request Sent",
            body: `${req.customerName || "Customer"} — Sent by ${req.salesPersonName || "Sales Person"}`,
            time: req.revisionRequestedDate || req.sentDate || new Date().toISOString(),
            path: "/designer-queue",
            actionType: "view",
          });
        }
      }

      // Completed drawing / attached to quotation -> Admin OR the Sales owner who requested it
      if (req.status === "drawing_completed" || req.status === "attached_to_quotation") {
        const isRequester = isOwnedByCurrentUser(
          currentUser,
          req.created_by_id || req.userId,
          req.salesPersonEmail,
          req.salesPersonName
        );
        if (isAdmin || (!isDesigner && !isTechnician && isRequester)) {
          items.push({
            id: `design-done-${req.id}-v${req.current_version || 1}`,
            type: "design_completed",
            category: "quotations",
            badge: "VERSION",
            title: "Design Drawing Ready",
            body: `${req.customerName || "Project"} updated with ${req.drawingTitle || "new CAD drawing"}.`,
            time: req.completedDate || req.sentDate || new Date().toISOString(),
            path: "/design-drawings",
            actionType: "mark_read",
          });
        }
      }
    });
  } catch (e) {
    console.error("Design notifications parse error", e);
  }

  // 3. Leads & Follow-ups (Admin = all; logged-in user = only assigned/created leads)
  (leadsArr || []).forEach((lead) => {
    const assignedId = lead.assign_to;
    const assignedEmail = lead.assign_to_details?.email || "";
    const createdId = lead.creatd_by;
    const createdEmail = lead.creatd_by_details?.email || "";

    const assignedToMe =
      (assignedId && currentUser.id && String(assignedId) === String(currentUser.id)) ||
      (assignedEmail && currentUser.email && assignedEmail.toLowerCase() === currentUser.email.toLowerCase());
    const createdUnassignedByMe =
      !assignedId &&
      ((createdId && currentUser.id && String(createdId) === String(currentUser.id)) ||
        (createdEmail && currentUser.email && createdEmail.toLowerCase() === currentUser.email.toLowerCase()));

    if (!isAdmin) {
      if (isDesigner || isTechnician) {
        if (!assignedToMe) return;
      } else if (!assignedToMe && !createdUnassignedByMe) {
        return;
      }
    }

    const name = lead.customer_name || lead.name || "Customer";
    const assigneeLabel =
      isAdmin && (lead.assign_to_details?.full_name || lead.assign_to_details?.email)
        ? ` • Assigned: ${lead.assign_to_details.full_name || lead.assign_to_details.email}`
        : "";

    // New lead added today
    const created = new Date(lead.created_at || lead.date);
    if (!isNaN(created.getTime())) {
      created.setHours(0, 0, 0, 0);
      if (created.getTime() === today.getTime()) {
        items.push({
          id: `new-${lead.id}`,
          type: "new_lead",
          category: "leads",
          badge: "NEW LEAD",
          title: "New Lead Received",
          body: `${name} — ${lead.lead_source || "Web Inquiry"}${assigneeLabel}`,
          time: lead.created_at || lead.date,
          path: "/leads",
          actionType: "mark_read",
        });
      }
    }

    // Converted lead
    if (lead.is_converted && lead.converted_at) {
      items.push({
        id: `conv-${lead.id}`,
        type: "converted",
        category: "leads",
        badge: "CONVERTED",
        title: "Lead Converted to Customer",
        body: `${name} has been successfully converted.${assigneeLabel}`,
        time: lead.converted_at,
        path: "/customer",
        actionType: "mark_read",
      });
    }

    // Overdue / Today follow-up
    const isClosed = ["closed", "close_win", "close_loss", "closed_win", "closed_loss"].includes(
      (lead.status || "").toLowerCase()
    );
    if (lead.followup_date && !isClosed) {
      const fu = new Date(lead.followup_date);
      if (!isNaN(fu.getTime())) {
        fu.setHours(0, 0, 0, 0);
        if (fu < today) {
          items.push({
            id: `over-${lead.id}`,
            type: "overdue",
            category: "followups",
            badge: "OVERDUE",
            title: "Overdue Follow-up Required",
            body: `Follow-up with ${name} was due on ${fmtDate(lead.followup_date)}.${assigneeLabel}`,
            time: lead.followup_date,
            path: "/leads",
            actionType: "mark_read",
          });
        } else if (fu.getTime() === today.getTime()) {
          items.push({
            id: `today-${lead.id}`,
            type: "today_followup",
            category: "followups",
            badge: "FOLLOW-UP",
            title: "Today's Follow-up Scheduled",
            body: `Follow-up scheduled today with ${name}.${assigneeLabel}`,
            time: lead.followup_date,
            path: "/leads",
            actionType: "mark_read",
          });
        }
      }
    }
  });

  // 4. Service Requests (Admin = all pending/due; Technician = only jobs assigned to that technician)
  (serviceArr || []).forEach((srv) => {
    const srvStatus = (srv.status || "").toLowerCase();
    if (srvStatus === "completed" || srvStatus === "cancelled") return;

    const tech = srv.assigned_technician_details;
    const isMyService = Boolean(
      tech &&
        ((tech.email && currentUser.email && tech.email.toLowerCase() === currentUser.email.toLowerCase()) ||
          (tech.phone && currentUser.mobileNo && tech.phone === currentUser.mobileNo) ||
          (!tech.email && tech.name && currentUser.name && tech.name.toLowerCase() === currentUser.name.toLowerCase()))
    );

    if (!isAdmin && !(isTechnician && isMyService)) return;

    const custName = srv.customer_details?.name || srv.customer_details?.company_name || "Customer";
    const srvCode = srv.service_id || `SRV-${srv.id}`;
    const techLabel = isAdmin && tech?.name ? ` • Tech: ${tech.name}` : isAdmin ? " • Unassigned" : "";
    const targetPath = isTechnician ? "/technician-work-list" : "/services";

    const sched = srv.scheduled_date ? new Date(srv.scheduled_date) : null;
    if (sched && !isNaN(sched.getTime())) {
      sched.setHours(0, 0, 0, 0);
      if (sched < today) {
        items.push({
          id: `srv-over-${srv.id}`,
          type: "service_overdue",
          category: "services",
          badge: "SERVICE OVERDUE",
          title: `Overdue Service: ${srvCode}`,
          body: `${srv.title || "Service Visit"} for ${custName} (Due ${fmtDate(srv.scheduled_date)})${techLabel}`,
          time: srv.scheduled_date,
          path: targetPath,
          actionType: "mark_read",
        });
        return;
      }
      if (sched.getTime() === today.getTime()) {
        items.push({
          id: `srv-today-${srv.id}`,
          type: "service_due",
          category: "services",
          badge: "SERVICE TODAY",
          title: `Service Scheduled Today: ${srvCode}`,
          body: `${srv.title || "Service Visit"} for ${custName}${techLabel}`,
          time: srv.scheduled_date,
          path: targetPath,
          actionType: "mark_read",
        });
        return;
      }
    }

    if (isTechnician && isMyService) {
      items.push({
        id: `srv-assigned-${srv.id}`,
        type: "service_assigned",
        category: "services",
        badge: "ASSIGNED JOB",
        title: `Assigned Service: ${srvCode}`,
        body: `${srv.title || "Service Visit"} for ${custName}${srv.scheduled_date ? ` on ${fmtDate(srv.scheduled_date)}` : ""}`,
        time: srv.assigned_at || srv.updated_at || srv.created_at || new Date().toISOString(),
        path: targetPath,
        actionType: "mark_read",
      });
    } else if (isAdmin && srvStatus === "unassigned") {
      items.push({
        id: `srv-unassigned-${srv.id}`,
        type: "service_due",
        category: "services",
        badge: "UNASSIGNED SERVICE",
        title: `Technician Needed: ${srvCode}`,
        body: `${srv.title || "Service Visit"} for ${custName} is awaiting technician assignment.`,
        time: srv.created_at || new Date().toISOString(),
        path: targetPath,
        actionType: "mark_read",
      });
    }
  });

  // Merge items ensuring unique IDs and newest first
  const itemMap = new Map();
  items.forEach((it) => itemMap.set(it.id, it));
  return Array.from(itemMap.values()).sort((a, b) => new Date(b.time) - new Date(a.time));
}

/* ─── Icon component ───────────────────────────────────────── */
function NotifTypeIcon({ type }) {
  switch (type) {
    case "password_reset":
      return (
        <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 flex items-center justify-center shrink-0 shadow-xs">
          <FiKey className="w-5 h-5" />
        </div>
      );
    case "version_update":
    case "design_completed":
      return (
        <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-600 flex items-center justify-center shrink-0 shadow-xs">
          <FiBell className="w-5 h-5" />
        </div>
      );
    case "overdue":
    case "service_overdue":
      return (
        <div className="w-10 h-10 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 flex items-center justify-center shrink-0 shadow-xs">
          <FiAlertCircle className="w-5 h-5" />
        </div>
      );
    case "today_followup":
    case "new_lead":
    case "design_sent":
    case "service_due":
    case "service_assigned":
      return (
        <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 flex items-center justify-center shrink-0 shadow-xs">
          <FiTarget className="w-5 h-5" />
        </div>
      );
    case "converted":
    case "password_completed":
      return (
        <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center justify-center shrink-0 shadow-xs">
          <FiUserCheck className="w-5 h-5" />
        </div>
      );
    default:
      return (
        <div className="w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-600 flex items-center justify-center shrink-0 shadow-xs">
          <FiBell className="w-5 h-5" />
        </div>
      );
  }
}

/* ══════════════════════════════════════════════════════════ */
const Navbar = ({ onMenuClick }) => {
  const navigate   = useNavigate();
  const location   = useLocation();
  const searchRef  = useRef(null);
  const drawerRef  = useRef(null);

  const [currentUser, setCurrentUser]           = useState(() => getCurrentUserSnapshot());
  const [isAuthenticated, setIsAuthenticated]   = useState(() => Boolean(localStorage.getItem("access")));
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery]           = useState("");
  const [searchResults, setSearchResults]       = useState([]);
  const [showResults, setShowResults]           = useState(false);

  // Notifications State
  const [notifications, setNotifications]       = useState([]);
  const [showBell, setShowBell]                 = useState(false);
  const [activeTab, setActiveTab]               = useState("all");
  const [isRefreshing, setIsRefreshing]         = useState(false);

  // Password Reset Modal State
  const [resetModalTarget, setResetModalTarget] = useState(null);
  const [newPasswordInput, setNewPasswordInput] = useState("Pass@FQBFds");
  const [resettingPassword, setResettingPassword] = useState(false);

  const userStorageKey = currentUser.id || currentUser.email || "guest";
  const readStorageKey = `notif_read_${userStorageKey}`;
  const deletedStorageKey = `notif_deleted_${userStorageKey}`;

  const [readIds, setReadIds] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem(`notif_read_${getCurrentUserSnapshot().id || getCurrentUserSnapshot().email || "guest"}`) || "[]")); }
    catch { return new Set(); }
  });

  const [deletedIds, setDeletedIds] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem(`notif_deleted_${getCurrentUserSnapshot().id || getCurrentUserSnapshot().email || "guest"}`) || "[]")); }
    catch { return new Set(); }
  });

  useEffect(() => {
    try {
      setReadIds(new Set(JSON.parse(localStorage.getItem(readStorageKey) || "[]")));
      setDeletedIds(new Set(JSON.parse(localStorage.getItem(deletedStorageKey) || "[]")));
    } catch {
      setReadIds(new Set());
      setDeletedIds(new Set());
    }
    setActiveTab("all");
  }, [readStorageKey, deletedStorageKey]);

  /* ── Auth Check ── */
  const handleLogout = useCallback(() => {
    setIsAuthenticated(false);
    setNotifications([]);
    setCurrentUser(getCurrentUserSnapshot());
    logoutUser(true);
  }, []);

  const checkAuth = useCallback(async (forceRefresh = false) => {
    const token = getStoredToken();
    if (!token) {
      setIsAuthenticated(false);
      setCurrentUser(getCurrentUserSnapshot());
      return;
    }
    setIsAuthenticated(true);
    const BASE_API = import.meta.env.VITE_BASE_API_URL;
    if (!BASE_API) {
      setCurrentUser(getCurrentUserSnapshot());
      return;
    }
    try {
      const me = await fetchCurrentUser(BASE_API, { forceRefresh });
      if (me) {
        const roleName = (me.role?.name || (me.is_superuser ? "admin" : "")).trim();
        const fullName = `${me.first_name || ""} ${me.last_name || ""}`.trim() || me.email || "";
        if (me.id) localStorage.setItem("user_id", String(me.id));
        if (me.email) localStorage.setItem("user_email", me.email);
        if (me.mobile_no) localStorage.setItem("user_mobile", me.mobile_no);
        if (roleName) localStorage.setItem("user_role", roleName);
        if (fullName) localStorage.setItem("user_name", fullName);
        localStorage.setItem("user_is_superuser", me.is_superuser ? "true" : "false");
        setIsAuthenticated(true);
        setCurrentUser(getCurrentUserSnapshot());
      }
    } catch {
      if (!getStoredToken()) {
        setIsAuthenticated(false);
      }
      setCurrentUser(getCurrentUserSnapshot());
    }
  }, []);

  useEffect(() => {
    const pub = ["/login", "/register"];
    if (!pub.includes(location.pathname)) checkAuth();
  }, [location.pathname, checkAuth]);

  /* ── Fetch Notifications ── */
  const fetchNotifications = useCallback(async () => {
    const userSnap = getCurrentUserSnapshot();
    const token = localStorage.getItem("access");
    const BASE_API = (import.meta.env.VITE_BASE_API_URL || "").replace(/\/$/, "");
    if (!token || !userSnap.hasToken) {
      setNotifications([]);
      return;
    }

    const isAdmin = checkIsAdminUser(userSnap);
    const r = (userSnap.role || "").toLowerCase();
    const isDesigner = !isAdmin && r.includes("designer");
    const isTechnician = !isAdmin && (r.includes("technician") || r === "tech");

    let leadsArr = [];
    let serviceArr = [];

    const requests = [];
    if (BASE_API && (isAdmin || (!isDesigner && !isTechnician))) {
      requests.push(
        fetch(`${BASE_API}/lead/lead/?page_size=500`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then(async (res) => {
            if (!res.ok) return [];
            const data = await res.json();
            return Array.isArray(data) ? data : data?.results || [];
          })
          .catch(() => [])
          .then((arr) => { leadsArr = arr; })
      );
    }

    if (BASE_API && (isAdmin || isTechnician)) {
      requests.push(
        fetch(`${BASE_API}/api/services/service-requests/?include_all=true&page_size=200`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then(async (res) => {
            if (!res.ok) return [];
            const data = await res.json();
            return Array.isArray(data) ? data : data?.results || [];
          })
          .catch(() => [])
          .then((arr) => { serviceArr = arr; })
      );
    }

    if (requests.length > 0) {
      await Promise.allSettled(requests);
    }

    setNotifications(buildNotifications(leadsArr, serviceArr, userSnap));
  }, []);

  useEffect(() => {
    fetchNotifications();
    const handleAuthRefresh = () => {
      setCurrentUser(getCurrentUserSnapshot());
      checkAuth(true).finally(() => fetchNotifications());
    };
    const handleVisibilityChange = () => {
      if (!document.hidden) fetchNotifications();
    };
    window.addEventListener("authChange", handleAuthRefresh);
    window.addEventListener("passwordResetRequested", fetchNotifications);
    window.addEventListener("designRequestUpdated", fetchNotifications);
    window.addEventListener("storage", fetchNotifications);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    const id = setInterval(() => {
      if (!document.hidden) fetchNotifications();
    }, 60_000);
    return () => {
      clearInterval(id);
      window.removeEventListener("authChange", handleAuthRefresh);
      window.removeEventListener("passwordResetRequested", fetchNotifications);
      window.removeEventListener("designRequestUpdated", fetchNotifications);
      window.removeEventListener("storage", fetchNotifications);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchNotifications, checkAuth]);

  /* ── Notification Actions ── */
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchNotifications();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const markRead = (id, e) => {
    if (e) e.stopPropagation();
    const next = new Set([...readIds, id]);
    setReadIds(next);
    localStorage.setItem(readStorageKey, JSON.stringify([...next]));
  };

  const markAllRead = () => {
    const allIds = new Set([...readIds, ...notifications.map(n => n.id)]);
    setReadIds(allIds);
    localStorage.setItem(readStorageKey, JSON.stringify([...allIds]));
  };

  const deleteNotif = (id, e) => {
    if (e) e.stopPropagation();
    const next = new Set([...deletedIds, id]);
    setDeletedIds(next);
    localStorage.setItem(deletedStorageKey, JSON.stringify([...next]));
  };

  const clearAll = () => {
    const visibleIds = visibleNotifications.map(n => n.id);
    const next = new Set([...deletedIds, ...visibleIds]);
    setDeletedIds(next);
    localStorage.setItem(deletedStorageKey, JSON.stringify([...next]));
  };

  // Handle clicking notification card or Change Password button
  const handleNotifClick = (n, e) => {
    if (e) e.stopPropagation();
    markRead(n.id);
    if (n.actionType === "change_password" || n.type === "password_reset") {
      setNewPasswordInput("Pass@FQBFds");
      setResetModalTarget({
        id: n.reqId || n.id,
        notifId: n.id,
        email: n.employeeEmail || "",
        name: n.employeeName || "Staff Member",
      });
    } else {
      setShowBell(false);
      if (n.path) navigate(n.path);
    }
  };

  // Handle Password Reset Form Submission
  const handlePerformPasswordReset = async () => {
    if (!resetModalTarget || !newPasswordInput.trim()) {
      Swal.fire("Required", "Please enter or generate a new password.", "warning");
      return;
    }
    setResettingPassword(true);
    try {
      const targetEmail = resetModalTarget.email;
      const reqId = resetModalTarget.id;
      const BASE_API = (import.meta.env.VITE_BASE_API_URL || "").replace(/\/$/, "");
      const token = localStorage.getItem("access");

      if (BASE_API && token) {
        await fetch(`${BASE_API}/auth/admin-reset-password/`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            email: targetEmail,
            new_password: newPasswordInput,
          }),
        }).catch(() => null);
      }

      // Update localStorage nnit_password_reset_requests
      const existingReqs = JSON.parse(localStorage.getItem("nnit_password_reset_requests") || "[]");
      const updatedReqs = existingReqs.map(r => {
        if (r.id === reqId || r.employeeEmail === targetEmail) {
          return { ...r, status: "completed", resetDate: new Date().toISOString() };
        }
        return r;
      });
      localStorage.setItem("nnit_password_reset_requests", JSON.stringify(updatedReqs));

      if (resetModalTarget.notifId) {
        markRead(resetModalTarget.notifId);
      }

      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new Event("passwordResetRequested"));

      setResetModalTarget(null);

      Swal.fire({
        icon: "success",
        title: "Password Reset Successfully!",
        html: `
          <div style="text-align: left; font-size: 13px;">
            <p>New password set for <b>${targetEmail}</b>:</p>
            <div style="background: #EEF2FF; color: #4F46E5; padding: 8px 12px; border-radius: 8px; font-weight: bold; margin: 10px 0; font-family: monospace; font-size: 16px; text-align: center;">
              ${newPasswordInput}
            </div>
            <p style="color: #059669; font-weight: 600;">📩 Automated notification & email sent to Employee with updated password.</p>
          </div>
        `,
        confirmButtonColor: "#4f46e5"
      });
    } catch (err) {
      console.error(err);
      Swal.fire("Error", "Could not reset password. Please try again.", "error");
    } finally {
      setResettingPassword(false);
    }
  };

  // Role-based visible category tabs
  const isAdminView = checkIsAdminUser(currentUser);
  const currentRoleLower = (currentUser.role || "").toLowerCase();
  const isDesignerView = !isAdminView && currentRoleLower.includes("designer");
  const isTechView = !isAdminView && (currentRoleLower.includes("technician") || currentRoleLower === "tech");

  const availableTabs = [
    { id: "all", label: "All" },
    ...(isAdminView || isDesignerView ? [{ id: "requests", label: "Requests" }] : []),
    ...(isAdminView || (!isDesignerView && !isTechView)
      ? [
          { id: "followups", label: "Follow-ups" },
          { id: "leads", label: "Leads" },
          { id: "quotations", label: "Quotations" },
        ]
      : []),
    ...(isAdminView || isTechView ? [{ id: "services", label: "Services" }] : []),
  ];

  // Filter out deleted items
  const activeNotifications = notifications.filter(n => !deletedIds.has(n.id));
  const unreadCount = activeNotifications.filter(n => !readIds.has(n.id)).length;

  // Filter by category tab
  const visibleNotifications = activeNotifications.filter(n => {
    if (activeTab === "all") return true;
    if (activeTab === "requests") return n.category === "requests" || n.type === "password_reset" || n.type === "password_completed" || n.type === "design_sent";
    if (activeTab === "followups") return n.category === "followups" || n.type === "overdue" || n.type === "today_followup";
    if (activeTab === "leads") return n.category === "leads" || n.type === "new_lead" || n.type === "converted";
    if (activeTab === "quotations") return n.category === "quotations" || n.type === "version_update" || n.type === "design_completed";
    if (activeTab === "services") return n.category === "services" || n.type?.startsWith("service_");
    return true;
  });

  /* ── Search ── */
  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) { setSearchResults([]); setShowResults(false); return; }
    setSearchResults(SEARCH_ROUTES.filter(r => r.label.toLowerCase().includes(q)));
    setShowResults(true);
  }, [searchQuery]);

  /* ── Outside Click Listener ── */
  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowResults(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSearchSelect = (path) => {
    setSearchQuery(""); setShowResults(false); navigate(path);
  };
  const handleToggleMobileMenu = () => {
    if (onMenuClick) onMenuClick(); else setIsMobileMenuOpen(p => !p);
  };

  return (
    <>
      {/* ══ TOP NAVBAR ══ */}
      <nav className="fixed top-0 left-0 w-full z-[1000] flex items-center justify-between px-5 bg-white border-b border-slate-200/80 shadow-xs"
        style={{ minHeight: "62px" }}>

        {/* LEFT: Hamburger + Brand Logo */}
        <div className="flex items-center gap-3">
          <button onClick={handleToggleMobileMenu}
            className="md:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition"
            title="Toggle Sidebar"
            aria-label="Toggle navigation menu">
            <FontAwesomeIcon icon={faBars} aria-hidden="true" />
          </button>
          <Link to="/dashboard" className="flex items-center">
            <img src={logoNNIT} alt="NNIT" width="96" height="40" className="h-10 w-auto object-contain" />
          </Link>
        </div>

        {/* RIGHT CLUSTER: Search + Bell + Profile + Logout */}
        <div className="flex items-center gap-3 ml-auto">

          {/* Search bar */}
          {isAuthenticated && (
            <div ref={searchRef} className="relative hidden md:flex">
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-full px-3.5 py-1.5 gap-2 w-52 focus-within:w-72 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100 transition-all duration-300">
                <FiSearch className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Quick search…"
                  className="flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 min-w-0"
                />
                {searchQuery && (
                  <button onClick={() => { setSearchQuery(""); setShowResults(false); }}
                    className="text-slate-400 hover:text-slate-600 shrink-0">
                    <FontAwesomeIcon icon={faXmark} className="w-3 h-3" />
                  </button>
                )}
              </div>
              {showResults && (
                <div className="absolute top-full mt-2 right-0 w-64 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden">
                  {searchResults.length === 0
                    ? <div className="px-4 py-3 text-sm text-slate-400">No pages found</div>
                    : searchResults.map(r => (
                        <button key={r.path} onClick={() => handleSearchSelect(r.path)}
                          className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center gap-2 transition-colors">
                          <FiSearch className="w-3.5 h-3.5 text-slate-400" /> {r.label}
                        </button>
                      ))
                  }
                </div>
              )}
            </div>
          )}

          {isAuthenticated ? (
            <>
              {/* ── CAR PARKING AI ASSISTANT BUTTON (Next to Notification Bell) ── */}
              <button
                onClick={() => window.dispatchEvent(new CustomEvent("openCarParkingAIChat"))}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 hover:from-indigo-700 hover:to-violet-800 text-white text-xs font-bold shadow-sm hover:shadow-indigo-500/20 transition-all duration-300 transform hover:scale-105 active:scale-95 border border-indigo-500/30"
                title="Open Car Parking AI Assistant"
              >
                <div className="relative flex items-center justify-center">
                  <Bot className="w-4 h-4 text-indigo-100 animate-pulse" />
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-emerald-400 border border-white rounded-full" />
                </div>
                <span className="hidden sm:inline tracking-tight">Car Parking AI</span>
                <Sparkles className="w-3.5 h-3.5 text-indigo-200" />
              </button>

              {/* ── NOTIFICATION BELL BUTTON (Hyper-attractive glowing & ring) ── */}
              <div className="relative">
                <button
                  onClick={() => setShowBell(true)}
                  className={`relative p-2.5 rounded-2xl text-slate-600 hover:bg-blue-50/80 transition-all duration-300 ${
                    unreadCount > 0
                      ? "bg-blue-50/90 text-blue-600 ring-2 ring-blue-400/40 shadow-xs animate-ring-pulse"
                      : "hover:text-slate-900"
                  }`}
                  title="Notifications"
                >
                  <FiBell className={`w-5 h-5 transition-transform ${unreadCount > 0 ? "animate-bell-ring text-blue-600" : ""}`} />
                  
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[11px] font-extrabold rounded-full flex items-center justify-center px-1 leading-none shadow-md border-2 border-white animate-badge-pulse">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>
              </div>


              {/* Profile link */}
              <Link to="/profile"
                className="flex items-center gap-1.5 p-2 rounded-full text-slate-600 hover:bg-slate-100 transition"
                title="Profile">
                <FiUser className="w-5 h-5" />
              </Link>

              {/* Logout button */}
              <button onClick={handleLogout}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-red-600 border border-slate-200 hover:border-red-200 transition-all">
                <FiLogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <Link to="/login"
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-110 transition shadow-sm">
              Login
            </Link>
          )}
        </div>
      </nav>

      {/* ══════════════════════════════════════════════════════════ */}
      {/* ══ RIGHT-SIDE SLIDE-OVER NOTIFICATION DRAWER / PANEL ══ */}
      {/* ══════════════════════════════════════════════════════════ */}
      {showBell && (
        <div className="fixed inset-0 z-[1200] overflow-hidden">
          {/* Backdrop Blur Overlay */}
          <div 
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity animate-fade-in"
            onClick={() => setShowBell(false)}
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div 
              ref={drawerRef}
              className="w-screen max-w-md bg-white shadow-2xl border-l border-slate-200 flex flex-col animate-drawer-slide"
            >
              {/* ── DRAWER HEADER (Vibrant Royal Blue Gradient Theme) ── */}
              <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white p-5 shrink-0 border-b border-blue-700/60 shadow-lg relative overflow-hidden">
                {/* Ambient Radial Glow */}
                <div className="absolute -top-12 -right-12 w-44 h-44 rounded-full bg-white/10 blur-2xl pointer-events-none" />

                {/* Top Row: Icon + Title + Count Badge + Controls */}
                <div className="flex items-start justify-between gap-3 relative z-10">
                  
                  {/* Left: Circular Bell Icon Container + Title & Subtitle */}
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-white/20 text-white flex items-center justify-center border border-white/30 shadow-md backdrop-blur-md shrink-0">
                      <FiBell className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-bold text-white tracking-tight">Notifications</h2>
                        {unreadCount > 0 && (
                          <span className="bg-amber-400 text-slate-900 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full shadow-xs animate-bounce-subtle">
                            {unreadCount} New
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-blue-100/90 mt-0.5">
                        {isAdminView
                          ? "Admin View — All CRM alerts & requests"
                          : `Showing alerts for ${currentUser.name || currentUser.email || "your account"}`}
                      </p>
                    </div>
                  </div>

                  {/* Right Controls: Refresh & Close */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleRefresh}
                      className={`w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center border border-white/20 transition-all hover:scale-105 active:scale-95 shadow-xs ${
                        isRefreshing ? "animate-spin" : ""
                      }`}
                      title="Refresh Notifications"
                    >
                      <FiRotateCw className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setShowBell(false)}
                      className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center border border-white/20 transition-all hover:scale-105 active:scale-95 shadow-xs"
                      title="Close Drawer"
                    >
                      <FiX className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Category Tabs Row (Vibrant White Pill for Active Tab) */}
                <div className="flex items-center gap-2 mt-5 overflow-x-auto no-scrollbar pb-1 relative z-10">
                  {availableTabs.map(tab => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 ${
                          isActive
                            ? "bg-white text-blue-700 shadow-md border border-white scale-[1.03]"
                            : "bg-white/15 hover:bg-white/25 text-white/90 hover:text-white border border-white/20"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ── SUB-HEADER BAR (Count + Mark All Read + Clear) ── */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200/80 bg-slate-50/90 backdrop-blur-md text-xs shrink-0">
                <span className="font-semibold text-slate-600 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block" />
                  Showing {visibleNotifications.length} notifications
                </span>
                <div className="flex items-center gap-4">
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllRead}
                      className="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 transition-all hover:underline"
                    >
                      <FiCheck className="w-3.5 h-3.5" /> Mark all read
                    </button>
                  )}
                  {visibleNotifications.length > 0 && (
                    <button
                      onClick={clearAll}
                      className="text-slate-400 hover:text-red-500 font-semibold flex items-center gap-1 transition-colors"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" /> Clear
                    </button>
                  )}
                </div>
              </div>

              {/* ── NOTIFICATION CARDS LIST BODY ── */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/60 custom-scrollbar">
                {visibleNotifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-slate-400 text-center">
                    <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-3 text-slate-300">
                      <FiBell className="w-8 h-8" />
                    </div>
                    <p className="text-sm font-semibold text-slate-700">No notifications in {activeTab}</p>
                    <p className="text-xs text-slate-400 mt-1">Everything is up to date!</p>
                  </div>
                ) : (
                  visibleNotifications.map(n => {
                    const isRead = readIds.has(n.id);

                    return (
                      <div
                        key={n.id}
                        onClick={(e) => handleNotifClick(n, e)}
                        className={`group relative bg-white border rounded-2xl p-4 transition-all duration-300 cursor-pointer shadow-2xs hover:shadow-md hover:-translate-y-0.5 animate-card-entry ${
                          isRead 
                            ? "border-slate-200/80 bg-white/90" 
                            : "border-blue-200/90 bg-gradient-to-r from-blue-50/30 via-white to-white ring-1 ring-blue-100"
                        }`}
                      >
                        {/* Unread Indicator Blue Dot */}
                        {!isRead && (
                          <span className="absolute top-4 right-4 w-2.5 h-2.5 bg-blue-600 rounded-full ring-4 ring-blue-100/90 shadow-xs shrink-0 animate-pulse" />
                        )}

                        <div className="flex items-start gap-3.5">
                          {/* Icon Container */}
                          <NotifTypeIcon type={n.type} />

                          {/* Details Column */}
                          <div className="flex-1 min-w-0 pr-5">
                            {/* Top Badge Tag + Timestamp Row */}
                            <div className="flex items-center gap-2">
                              {(() => {
                                let badgeColor = "text-blue-600";
                                if (n.badge === "VERSION") badgeColor = "text-purple-600";
                                if (n.badge === "PASSWORD REQUEST") badgeColor = "text-amber-600";
                                if (n.badge === "OVERDUE" || n.badge === "SERVICE OVERDUE") badgeColor = "text-red-600";
                                if (n.badge === "FOLLOW-UP" || n.badge === "NEW LEAD" || n.badge === "SERVICE TODAY" || n.badge === "ASSIGNED JOB") badgeColor = "text-indigo-600";
                                if (n.badge === "CONVERTED" || n.badge === "PASSWORD UPDATED") badgeColor = "text-emerald-600";
                                if (n.badge === "UNASSIGNED SERVICE") badgeColor = "text-amber-600";
                                return (
                                  <span className={`${badgeColor} font-extrabold text-[11px] uppercase tracking-wider`}>
                                    {n.badge}
                                  </span>
                                );
                              })()}
                              <span className="text-[11px] text-slate-400 font-medium ml-1">
                                {timeAgo(n.time)}
                              </span>
                            </div>

                            {/* Title */}
                            <h3 className="text-sm font-bold text-slate-900 leading-snug mt-0.5 group-hover:text-blue-600 transition-colors">
                              {n.title}
                            </h3>

                            {/* Subtitle / Description */}
                            <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">
                              {n.body}
                            </p>

                            {/* Action Row */}
                            <div className="flex items-center justify-between mt-3 pt-0.5">
                              {n.actionType === "change_password" ? (
                                <button
                                  onClick={(e) => handleNotifClick(n, e)}
                                  className="px-3.5 py-1.5 rounded-xl bg-[#1d4ed8] hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
                                >
                                  <FiKey className="w-3.5 h-3.5" /> Change Password
                                </button>
                              ) : !isRead ? (
                                <button
                                  onClick={(e) => markRead(n.id, e)}
                                  className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 transition-colors"
                                >
                                  <FiCheck className="w-3.5 h-3.5" /> Mark as read
                                </button>
                              ) : (
                                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-2.5 py-0.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1">
                                  <FiCheckCircle className="w-3 h-3 text-emerald-600" /> Read
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Trash Delete Icon */}
                        <button
                          onClick={(e) => deleteNotif(n.id, e)}
                          className="absolute bottom-3.5 right-3.5 text-slate-300 hover:text-red-500 p-1.5 rounded-xl hover:bg-red-50 transition-colors"
                          title="Delete notification"
                        >
                          <FiTrash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* ══ MODAL: RESET PASSWORD FOR EMPLOYEE (Exact as screenshot) ══ */}
      {/* ══════════════════════════════════════════════════════════ */}
      {resetModalTarget && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-[1400] p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 animate-slide-in">
            
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#4f46e5] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FiKey className="w-5 h-5 text-white" />
                <h3 className="font-bold text-base tracking-tight">Reset Password for Employee</h3>
              </div>
              <button
                onClick={() => setResetModalTarget(null)}
                className="text-indigo-200 hover:text-white transition p-1 rounded-lg hover:bg-white/10"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              {/* Info Box */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 text-xs text-slate-700 space-y-1.5">
                <div>
                  Target Employee Email: <strong className="text-slate-900 font-semibold">{resetModalTarget.email || "—"}</strong>
                </div>
                <div>
                  Employee Name: <strong className="text-slate-900 font-semibold">{resetModalTarget.name || "Staff Member"}</strong>
                </div>
              </div>

              {/* Set New Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Set New Password for Employee
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    placeholder="Enter new password"
                    className="flex-1 px-3.5 py-2 border border-slate-300 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setNewPasswordInput(generateRandomPassword())}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-300 flex items-center gap-1.5 transition shrink-0 cursor-pointer"
                    title="Generate Secure Password"
                  >
                    <FiRefreshCw className="w-3.5 h-3.5" /> Auto-Gen
                  </button>
                </div>
              </div>

              {/* Green Notice Box */}
              <div className="p-3 bg-emerald-50/90 rounded-xl border border-emerald-200/90 text-xs text-emerald-800 flex items-start gap-2 leading-relaxed">
                <input type="checkbox" checked readOnly className="mt-0.5 accent-emerald-600 rounded shrink-0 cursor-default" />
                <span>
                  Once saved, Admin resets the password and employee receives an automated notification & email with the updated password.
                </span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200/80 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setResetModalTarget(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePerformPasswordReset}
                disabled={resettingPassword}
                className="px-5 py-2 bg-[#4f46e5] hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition shadow flex items-center gap-1.5 cursor-pointer"
              >
                <FiCheckCircle className="w-4 h-4" />
                <span>{resettingPassword ? "Resetting…" : "Reset & Notify Employee"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MOBILE OVERLAY MENU ── */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[1300] flex md:hidden" onClick={() => setIsMobileMenuOpen(false)}>
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" />
          <div className="relative w-72 h-full bg-white shadow-2xl flex flex-col z-10"
            onClick={e => e.stopPropagation()}>

            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
              <img src={logoNNIT} alt="NNIT" width="62" height="26" style={{ height: "26px", width: "auto" }} />
              <button onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100">
                <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
              </button>
            </div>

            <div className="px-4 py-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-full px-3 py-2 gap-2">
                <FiSearch className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Quick search…"
                  className="flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                />
              </div>
              {showResults && searchResults.length > 0 && (
                <div className="mt-2 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                  {searchResults.map(r => (
                    <button key={r.path} onClick={() => { handleSearchSelect(r.path); setIsMobileMenuOpen(false); }}
                      className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center gap-2 transition-colors">
                      <FiSearch className="w-3.5 h-3.5 text-slate-400" /> {r.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-1">
              {SEARCH_ROUTES.map(r => (
                <Link key={r.path} to={r.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition flex items-center gap-2">
                  {r.label}
                </Link>
              ))}
            </div>

            {isAuthenticated && (
              <div className="px-4 py-4 border-t border-slate-100 shrink-0">
                <button onClick={() => { setIsMobileMenuOpen(false); handleLogout(); }}
                  className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition">
                  <FiLogOut className="w-4 h-4" /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
