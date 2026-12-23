import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import Base from "../components/Base";
import TableView from "../components/TableView";
import { IoLogoWhatsapp } from "react-icons/io5";
import { MdEmail, MdDelete, MdRemoveRedEye, MdAdd, MdEdit, MdFileUpload, MdPhone } from "react-icons/md";
import Swal from "sweetalert2";
import { useModulePermissions } from '../hooks/useAuth';

const LeadDetails = lazy(() => import("../components/lead/LeadDetails"));
const AddLeadFollowUpFormNew = lazy(() => import("../components/lead/AddLeadFollowUpForm"));
const AddLeadForm = lazy(() => import("../components/lead/AddLeadForm"));
const AddQuotation = lazy(() => import("../components/quotations/AddQuotation"));
const BulkImportModal = lazy(() => import("../components/BulkImportModal"));
const SendEmailModal = lazy(() => import("../components/SendEmailModal"));
const ClickToCallModal = lazy(() => import("../components/cpaas/ClickToCallModal"));


export default function Lead() {
  const BASE_API = import.meta.env.VITE_BASE_API_URL;
  
  console.log("Lead BASE_API =", BASE_API);
  
  if (!BASE_API) {
    console.error("❌ VITE_BASE_API_URL is not defined!");
  }
  
  const API_URL = `${BASE_API}/lead/lead/`;

  // ✅ Called hook to get module permissions
  const { canView, canCreate, canEdit, canDelete, userRole, isLoading: loadingUser } = useModulePermissions("leads");

  const activeUserRole = (localStorage.getItem("user_role") || userRole?.name || "").toLowerCase();
  const isSuper = userRole?.name === 'admin' || userRole?.is_superuser || activeUserRole === 'admin';
  const isDesignerRole = activeUserRole === 'designer' && !isSuper;

  const initialFilters = useMemo(() => ({
    search: "",
    status: "",
    assign_to: "",
    lead_source: "",
    date: { from: "", to: "" },
    followup_date: { from: "", to: "" },
    overdue: [],
    sort_by: "",
  }), []);

  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const [showQuotationForm, setShowQuotationForm] = useState(false);
  const [quotationLeadData, setQuotationLeadData] = useState(null);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const displayedRows = useMemo(() => {
    if (isSuper || !isDesignerRole) return rows;
    const existingReqs = JSON.parse(localStorage.getItem("nnit_design_requests") || "[]");
    const activeSentReqs = existingReqs.filter(r => 
      r.status === "pending_drawing" || r.status === "drawing_completed" || r.status === "attached_to_quotation"
    );
    const reqLeadIds = new Set(activeSentReqs.map(r => String(r.leadId)));
    const reqCustomerNames = new Set(activeSentReqs.map(r => (r.customerName || "").trim().toLowerCase()));

    return rows.filter(r => {
      const leadIdStr = String(r.id);
      const name = (r.contact_person_name || r.customer_name || r.customer?.name || "").trim().toLowerCase();
      return (
        reqLeadIds.has(leadIdStr) ||
        (name && reqCustomerNames.has(name)) ||
        r.sent_to_designer === true ||
        (r.designer_status && r.designer_status !== "none")
      );
    });
  }, [rows, isDesignerRole, isSuper]);

  // pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const PAGE_SIZE_FALLBACK = 10;

  // modal / edit state
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [showBulkImportModal, setShowBulkImportModal] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailModalData, setEmailModalData] = useState({});
  const [callModalData, setCallModalData] = useState({ open: false, recipientName: "", recipientPhone: "", leadId: null });

  const [showLeadDetails, setShowLeadDetails] = useState(false);
  const [leadDetailsId, setLeadDetailsId] = useState(null);

  const [showLeadFollowUp, setShowLeadFollowUp] = useState(false);
  const [followUpLeadId, setFollowUpLeadId] = useState(null);

  const [loadingStaff, setLoadingStaff] = useState(false);
  const [assignToOptions, setAssignToOptions] = useState([]);

  const token = useMemo(() => (
    localStorage.getItem("access") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    ""
  ), []);

  const status_choice = useMemo(() => [
    { value: "open", label: "Open" },
    { value: "close_win", label: "Close Win" },
    { value: "close_loss", label: "Close Loss" },
  ], []);

  const leadSourceOptions = useMemo(() => [
    { value: "google_ads", label: "Google Ads" },
    { value: "indiamart", label: "IndiaMART" },
    { value: "bni", label: "BNI" },
    { value: "justdial", label: "Justdial" },
    { value: "reference", label: "Reference" },
    { value: "architect/interior_designer", label: "Architect Interior Designer" },
    { value: "builder", label: "Builder" },
    { value: "existing_customer", label: "Existing Customer" },
    { value: "ka_staff", label: "KA Staff" },
    { value: "other", label: "Other" },
  ], []);


  // =========================================================
  // useEffect: Fetch Staff Data for Filters (Conditional Fetch)
  // =========================================================
  useEffect(() => {
    // ✅ Only fetch if token exists AND user role is NOT sales
    if (!token || userRole?.name === "sales" || loadingUser) {
      setAssignToOptions([]);
      setLoadingStaff(false);
      return;
    }

    setLoadingStaff(true);
    const controller = new AbortController();

    const staffUrl = `${BASE_API.replace(/\/$/, "")}/auth/staff/?search=sales`;

    fetch(staffUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          const txt = await res.text().catch(() => "");
          throw new Error(`Failed to fetch staff: ${res.status} ${res.statusText} ${txt}`);
        }
        return res.json();
      })
      .then((data) => {
        const items = Array.isArray(data) ? data : data.results ?? [];
        const mappedStaff = items.map((u) => ({
          id: u.id,
          name: `${u.first_name || ''} ${u.last_name || ''}`.trim(),
        }));
        setAssignToOptions(mappedStaff);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        console.error("Failed to fetch assignable staff:", err);
        setAssignToOptions([]);
      })
      .finally(() => setLoadingStaff(false));

    return () => controller.abort();

  }, [BASE_API, token, userRole, loadingUser]); // Added userRole, loadingUser to deps
  // =========================================================


  const baseFilters = useMemo(() => [
    { key: "search", type: "search", label: "Search", placeholder: "Search name, email, contact..." },
    {
      key: "status",
      type: "select",
      label: "Status",
      placeholder: "Status",
      options: [...status_choice.map(r => ({ value: r.value, label: r.label }))]
    },
    // Assign To filter definition
    {
      key: "assign_to",
      type: "select",
      label: loadingStaff ? "Assign to (Loading...)" : "Assign to",
      placeholder: "Assign to",
      options: assignToOptions.map(at => ({ value: String(at.id), label: at.name }))
    },
    {
      key: "lead_source",
      type: "select",
      label: "Source",
      placeholder: "Source",
      options: [...leadSourceOptions.map(ls => ({ value: ls.value, label: ls.label }))]
    },
    {
      key: "overdue",
      type: "checkbox",
      label: "Overdue Follow-ups",
      options: [
        { value: "true", label: "Show only overdue" }
      ]
    },
    {
      key: "date",
      type: "daterange",
      label: "Lead Date",
    },
    {
      key: "followup_date",
      type: "daterange",
      label: "Follow-up Date",
    },
    {
      key: "sort_by",
      type: "select",
      label: "Sort By",
      placeholder: "Default (Newest First)",
      options: [
        { value: "-created_at",     label: "Newest Created First" },
        { value: "-date",           label: "Enquiry Date Newest" },
        { value: "date",            label: "Enquiry Date Oldest" },
        { value: "customer__name",  label: "Customer Name A to Z" },
        { value: "-customer__name", label: "Customer Name Z to A" },
        { value: "followup_date",   label: "Follow-up Date Ascending" },
        { value: "-followup_date",  label: "Follow-up Date Descending" },
      ],
    },
  ], [status_choice, assignToOptions, loadingStaff, leadSourceOptions]);

  // ✅ CONDITIONAL FILTERING LOGIC: Hide Assign To filter for sales users
  const leadFilters = useMemo(() => {
    // If user role is still loading, show no filters to prevent flicker
    if (loadingUser) return [];

    return baseFilters.filter(filter => {
      // If user is sales, hide the 'assign_to' filter
      if (userRole?.name === 'sales' && filter.key === 'assign_to') {
        return false;
      }
      return true;
    });
  }, [baseFilters, userRole, loadingUser]);

  const PAGE_SIZE = 10;
  const fetchData = useCallback(async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      if (!token) throw new Error("No bearer token found in localStorage.");

      const params = new URLSearchParams();
      params.set("page", String(page));

      // attach filters
      if (appliedFilters.search) params.set("search", appliedFilters.search);
      if (appliedFilters.status) params.set("status", appliedFilters.status);
      if (appliedFilters.lead_source) params.set("lead_source", appliedFilters.lead_source);

      // 🔹 LEAD DATE RANGE
      if (appliedFilters.date?.from) {
        params.set("date_from", appliedFilters.date.from);
      }
      if (appliedFilters.date?.to) {
        params.set("date_to", appliedFilters.date.to);
      }

      // 🔹 FOLLOWUP DATE RANGE
      if (appliedFilters.followup_date?.from) {
        params.set("followup_date_from", appliedFilters.followup_date.from);
      }
      if (appliedFilters.followup_date?.to) {
        params.set("followup_date_to", appliedFilters.followup_date.to);
      }

      // 🔴 OVERDUE FILTER
      if (appliedFilters.overdue?.includes("true")) {
        params.set("overdue", "true");
      }


      // ✅ Final check for assign_to: Only include filter if user is NOT sales
      // The backend handles the restriction for sales users automatically.
      if (userRole?.name !== 'sales' && appliedFilters.assign_to) {
        params.set("assign_to", appliedFilters.assign_to);
      }

      // 🔹 SORT / ORDERING — maps to DRF OrderingFilter ?ordering=
      if (appliedFilters.sort_by) {
        params.set("ordering", appliedFilters.sort_by);
      }

      const url = `${API_URL}?${params.toString()}`;

      const res = await fetch(url, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`${res.status} ${res.statusText}${body ? " — " + body : ""}`);
      }

      const data = await res.json();

      // ... (rest of data handling remains the same) ...

      // If DRF pagination is enabled, response will contain `results`
      if (data && Array.isArray(data.results)) {
        setRows(data.results);
        const count = Number.isFinite(data.count) ? data.count : (data.results.length || 0);
        setTotalCount(count);
        // compute total pages (PAGE_SIZE must match backend page size)
        const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
        setTotalPages(pages);
        setCurrentPage(page);
      } else if (Array.isArray(data)) {
        // not paginated: backend returned raw array
        setRows(data);
        setTotalCount(data.length);
        setTotalPages(Math.max(1, Math.ceil(data.length / PAGE_SIZE)));
        setCurrentPage(1);
      } else {
        // unexpected shape
        throw new Error("Unexpected staff response shape");
      }
    } catch (err) {
      console.warn("Lead.jsx fetchData error, checking designer fallback:", err);
      if (isDesignerRole) {
        const existingReqs = JSON.parse(localStorage.getItem("nnit_design_requests") || "[]");
        const activeSentReqs = existingReqs.filter(r => 
          r.status === "pending_drawing" || r.status === "drawing_completed" || r.status === "attached_to_quotation"
        );
        const fallbackRows = activeSentReqs.map(req => ({
          id: req.leadId || req.id,
          date: req.sentDate || new Date().toISOString().split("T")[0],
          followup_date: req.sentDate || new Date().toISOString().split("T")[0],
          contact_person_name: req.customerName,
          customer_name: req.customerName,
          contact_person_number: req.contact || "N/A",
          customer_contact: req.contact || "N/A",
          lead_source: "Sales Dispatch",
          status: req.status === "drawing_completed" ? "COMPLETED" : "OPEN",
          assign_to_details: { full_name: req.salesPersonName || "Pravin Dare" }
        }));
        setRows(fallbackRows);
        setTotalCount(fallbackRows.length);
        setTotalPages(1);
        setError(null);
      } else {
        setError(err.message || String(err));
        setRows([]);
        setTotalCount(0);
        setTotalPages(1);
      }
    } finally {
      setLoading(false);
    }
  }, [token, appliedFilters, API_URL, userRole, isDesignerRole]);

  useEffect(() => { fetchData(currentPage); }, [fetchData, currentPage]);

  const handleFilterChange = useCallback((filters) => {
    setCurrentPage(1);
    setAppliedFilters(prev => ({ ...prev, ...filters }));
  }, []);

  const handleUploadCadModal = useCallback(async (row) => {
    const { value: file } = await Swal.fire({
      title: row?.cad_file ? "Replace CAD Design" : "Upload CAD Design",
      input: "file",
      inputAttributes: {
        accept: ".dwg,.dxf,.pdf,.png,.jpg,.jpeg",
        "aria-label": "Upload CAD file",
      },
      showCancelButton: true,
      confirmButtonText: "Upload",
    });
    if (!file) return;
    try {
      const formData = new FormData();
      formData.append("cad_file", file);
      formData.append("cad_file_name", file.name);
      formData.append("is_received", "true");
      const resp = await fetch(`${API_URL}${row.id}/`, {
        method: "PATCH",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      if (!resp.ok) {
        const text = await resp.text().catch(() => "");
        throw new Error(`${resp.status} ${resp.statusText} — ${text}`);
      }
      window.dispatchEvent(new Event("designRequestUpdated"));
      Swal.fire({ icon: "success", text: "CAD file uploaded", timer: 1200, showConfirmButton: false });
      fetchData(currentPage);
    } catch (err) {
      Swal.fire({ icon: "error", title: "Upload failed", text: err.message || String(err) });
    }
  }, [API_URL, token, fetchData, currentPage]);

  const handleDelete = async (id) => {
    const res = await Swal.fire({
      title: "Delete Lead?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete"
    });
    if (!res.isConfirmed) return;

    try {
      const resp = await fetch(`${API_URL}${id}/`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!resp.ok) {
        const text = await resp.text().catch(() => "");
        throw new Error(`${resp.status} ${resp.statusText} — ${text}`);
      }
      Swal.fire({ icon: "success", text: "Lead deleted", timer: 1000, showConfirmButton: false });
      // refresh current page
      fetchData(currentPage);
    } catch (err) {
      Swal.fire({ icon: "error", title: "Delete failed", text: err.message || String(err) });
    }
  };

  const getRowClassName = (lead) => {
    if (!lead || !lead.followup_date) return "";

    const s = (lead.status || "").toLowerCase();
    if (s === "close_win" || s === "closed_win" || s === "close_loss" || s === "closed_loss" || s === "closed") {
      return "";
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const followupDate = new Date(lead.followup_date);
    followupDate.setHours(0, 0, 0, 0);

    // Today's followup - Yellow
    if (followupDate.getTime() === today.getTime()) {
      return "bg-yellow-100";
    }

    // Missed followup - Red
    if (followupDate < today) {
      return "bg-red-100";
    }

    return "";
  };

  const columns = [
    { key: "id", label: "Lead ID", render: (r) => `#${r.id}` },
    { key: "date", label: "Date", render: (r) => r.date || (r.created_at ? r.created_at.slice(0, 10) : "") },
    { key: "customer_name", label: "Customer", render: (r) => r.customer_name },
    { key: "project_name", label: "Project", render: (r) => r.project_name || "-" },
    { key: "contact", label: "Contact", render: (r) => r.customer_contact },
    { key: "lead_source", label: "Source", render: (r) => r.lead_source },
    { key: "status", label: "Status", render: (r) => {
        const s = (r.status || "open").toLowerCase();
        if (s === "close_win" || s === "closed_win") return <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full font-bold text-xs">Close Win</span>;
        if (s === "close_loss" || s === "closed_loss") return <span className="px-2.5 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded-full font-bold text-xs">Close Loss</span>;
        if (s === "closed") return <span className="px-2.5 py-1 bg-gray-100 text-gray-700 border border-gray-200 rounded-full font-bold text-xs">Closed</span>;
        if (s === "in_process") return <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full font-bold text-xs">In Process</span>;
        return <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full font-bold text-xs">Open</span>;
      }
    },
    {
      key: "cad_file",
      label: "CAD Design",
      render: (r) => (
        r.cad_file ? (
          <div className="flex items-center gap-1">
            <a
              href={r.cad_file}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 rounded-lg text-xs font-bold transition shadow-xs"
              onClick={(e) => e.stopPropagation()}
              title={r.cad_file_name || "View CAD File"}
            >
              📐 View CAD
            </a>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleUploadCadModal(r);
              }}
              className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded text-[10px] font-bold"
              title="Replace / Update CAD File"
            >
              ✏️
            </button>
          </div>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleUploadCadModal(r);
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 border border-slate-200 hover:border-indigo-200 rounded-md text-[11px] font-medium transition"
          >
            + Add CAD
          </button>
        )
      )
    },
    // ✅ SHOW ONLY IF USER IS NOT SALES
    ...(userRole?.name !== "sales"
      ? [{
        key: "assign_to",
        label: "Assign To",
        render: (r) => {
          const name = r.assign_to_details?.full_name?.trim();
          if (name) return name;
          if (r.assign_to_details?.email) return r.assign_to_details.email;
          return "-";
        }
      }]
      : [])
  ];

  // actions renderer with WhatsApp, Email, Delete, View
  const actionsRenderer = useCallback((row) => {
    const handleWhatsApp = (e) => {
      e.stopPropagation();
      const contact = row.customer_contact;
      if (!contact) {
        Swal.fire({ icon: 'warning', title: 'No Contact', text: 'No contact number available' });
        return;
      }
      const cleanNumber = contact.replace(/[^0-9]/g, '');
      const whatsappNumber = cleanNumber.startsWith('91') ? cleanNumber : `91${cleanNumber}`;
      window.open(`https://wa.me/${whatsappNumber}`, '_blank');
      setEmailModalData({
        recipientEmail: row.customer_email || "",
        recipientName: row.customer_name || "",
        recipientPhone: row.customer_contact || "",
        siteName: row.project_name || row.company_name || row.customer_address || "",
        requirements: row.requirements_details || "",
        followupCount: row.followups?.length || 0,
        type: "lead",
        initialChannel: "whatsapp"
      });
      setShowEmailModal(true);
    };

    const handleEmail = (e) => {
      e.stopPropagation();
      const email = row.customer_email;
      if (!email) {
        Swal.fire({ icon: 'warning', title: 'No Email', text: 'No email address available' });
        return;
      }
      window.location.href = `mailto:${email}`;
      setEmailModalData({
        recipientEmail: row.customer_email || "",
        recipientName: row.customer_name || "",
        recipientPhone: row.customer_contact || "",
        siteName: row.project_name || row.company_name || row.customer_address || "",
        requirements: row.requirements_details || "",
        followupCount: row.followups?.length || 0,
        type: "lead",
        initialChannel: "email"
      });
      setShowEmailModal(true);
    };

    return (
      <div className="flex items-center justify-center gap-1">
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (row.cad_file) {
              window.open(row.cad_file, "_blank");
            } else {
              handleUploadCadModal(row);
            }
          }}
          className={`inline-flex items-center px-2 py-1 border rounded-lg text-xs font-bold transition-colors gap-1 ${
            row.cad_file
              ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300"
              : "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200"
          }`}
          title={row.cad_file ? `Click to View CAD File (${row.cad_file_name || 'File'})` : "Click to Upload CAD Design"}
        >
          <span>📐 CAD</span>
        </button>

        <button
          onClick={(e) => {
            e.stopPropagation();
            const phone =
              row.customer_contact ||
              row.contact_person_number ||
              row.customer_details?.contact_number ||
              row.customer?.contact_number ||
              "";
            if (!phone) {
              Swal.fire({ icon: 'warning', title: 'No Contact', text: 'No contact number available for this lead.' });
              return;
            }
            setCallModalData({
              open: true,
              recipientName: row.customer_name || row.contact_person_name || "",
              recipientPhone: phone,
              leadId: row.id,
            });
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 rounded-lg text-xs font-bold transition-colors"
          title="Click-to-Call (Vi CPaaS)"
        >
          <MdPhone className="w-3.5 h-3.5" />
          <span>Call</span>
        </button>

        <button
          onClick={handleWhatsApp}
          className="inline-flex items-center px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-medium transition-colors"
          title="Send WhatsApp"
        >
          <IoLogoWhatsapp className="w-3.5 h-3.5" />
        </button>
        
        <button
          onClick={handleEmail}
          className="inline-flex items-center px-2 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 rounded-lg text-xs font-medium transition-colors"
          title="Send Email"
        >
          <MdEmail className="w-3.5 h-3.5" />
        </button>

        {canEdit && !isDesignerRole && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setEditingLead(row);
              setShowLeadForm(true);
            }}
            className="inline-flex items-center px-2 py-1 bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 rounded-lg text-xs font-medium transition-colors"
            title="Edit Lead"
          >
            <MdEdit className="w-3.5 h-3.5" />
          </button>
        )}

        {canDelete && !isDesignerRole && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(row.id);
            }}
            className="inline-flex items-center px-2 py-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-xs font-medium transition-colors"
            title="Delete"
          >
            <MdDelete className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          onClick={() => {
            setLeadDetailsId(row.id);
            setShowLeadDetails(true);
          }}
          className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-medium transition-colors"
          title="View Details"
        >
          <MdRemoveRedEye className="w-3.5 h-3.5" />
          <span>View</span>
        </button>
      </div>
    );
  }, [canEdit, canDelete]);

  if (!loadingUser && !canView) {
    return (
      <Base title="Leads">
        <div className="p-8 text-center text-slate-500 bg-white rounded-xl shadow mt-6">
          <h3 className="text-xl font-bold text-slate-800 mb-2">Access Denied</h3>
          <p>You do not have permission to view Lead Management.</p>
        </div>
      </Base>
    );
  }

  return (
    <Base
      title="Leads"
      filtersConfig={leadFilters}
      initialFilterValues={initialFilters}
      onFiltersChange={handleFilterChange}
    >
      {/* ── Lead Detail full-page view ── */}
      {showLeadDetails && leadDetailsId && (
        <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading lead details…</div>}>
          <LeadDetails
            open={true}
            onClose={() => { setShowLeadDetails(false); setLeadDetailsId(null); }}
            leadId={leadDetailsId}
            baseApi={BASE_API}
            token={token}
            inline={true}
            onCreateQuotation={(lead) => {
              setShowLeadDetails(false);
              setLeadDetailsId(null);
              setQuotationLeadData({
                customer_id: lead.customer,
                customer_name: lead.customer_name,
                project_name: lead.project_name,
                project_address: lead.project_address,
              });
              setShowQuotationForm(true);
            }}
          />
        </Suspense>
      )}

      {/* ── Lead List ── */}
      {!showLeadDetails && (
      <div className="space-y-6 ">
        <div className="bg-white p-4 rounded-md shadow flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Lead Management</h2>
            <div className="text-sm text-slate-600">
              {loading ? "Loading…" : `${totalCount} total • ${rows.length} shown`}
            </div>
          </div>
          <div className="flex items-center gap-3">

            {canCreate && !isDesignerRole && (
              <>
                <button
                  onClick={() => setShowBulkImportModal(true)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors shadow-sm"
                >
                  <MdFileUpload className="w-5 h-5" />
                  Import Leads (CSV)
                </button>
                <button
                  onClick={() => { setEditingLead(null); setShowLeadForm(true); }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors shadow-sm"
                >
                  <MdAdd className="w-5 h-5" />
                  Add Lead
                </button>
              </>
            )}
          </div>
        </div>

        <TableView
          columns={columns}
          rows={displayedRows}
          loading={loading}
          error={error}
          page={currentPage}
          totalPages={totalPages}
          onPageChange={(p) => setCurrentPage(p)}
          pageSize={PAGE_SIZE} // Using the actual PAGE_SIZE here
          actions={actionsRenderer}
          emptyMessage="No leads found"
          rowClassName={getRowClassName}
        />
      </div>
      )} {/* end !showLeadDetails */}

      {showLeadForm && (
        <Suspense fallback={null}>
          <AddLeadForm
            open={showLeadForm}
            onClose={() => setShowLeadForm(false)}
            baseApi={BASE_API}
            token={token}
            lead={editingLead}
            onSuccess={() => {
              fetchData(currentPage);
              setShowLeadForm(false);
              setEditingLead(null);
            }}
          />
        </Suspense>
      )}

      {showLeadFollowUp && (
        <Suspense fallback={null}>
          <AddLeadFollowUpFormNew
            open={showLeadFollowUp}
            onClose={() => setShowLeadFollowUp(false)}
            baseApi={BASE_API}
            token={token}
            leadId={followUpLeadId}
            onSuccess={() => {
              fetchData(currentPage);
              setShowLeadFollowUp(false);
              setFollowUpLeadId(null);
            }}
          />
        </Suspense>
      )}

      {showQuotationForm && (
        <Suspense fallback={null}>
          <AddQuotation
            leadData={quotationLeadData}
            onBack={() => {
              setShowQuotationForm(false);
              setQuotationLeadData(null);
              fetchData(currentPage);
            }}
          />
        </Suspense>
      )}

      {showBulkImportModal && (
        <Suspense fallback={null}>
          <BulkImportModal
            open={showBulkImportModal}
            onClose={() => setShowBulkImportModal(false)}
            onSuccess={() => fetchData(currentPage)}
            title="Import Leads (CSV)"
            sampleCsvUrl={`${BASE_API}/lead/lead/sample-csv/`}
            importEndpoint={`${BASE_API}/lead/lead/import-bulk/`}
            token={token}
            type="leads"
          />
        </Suspense>
      )}

      {showEmailModal && (
        <Suspense fallback={null}>
          <SendEmailModal
            open={showEmailModal}
            onClose={() => setShowEmailModal(false)}
            recipientEmail={emailModalData.recipientEmail}
            recipientName={emailModalData.recipientName}
            recipientPhone={emailModalData.recipientPhone}
            siteName={emailModalData.siteName}
            requirements={emailModalData.requirements}
            followupCount={emailModalData.followupCount}
            type={emailModalData.type || "lead"}
            initialChannel={emailModalData.initialChannel || "email"}
            baseApi={BASE_API}
            token={token}
          />
        </Suspense>
      )}

      {callModalData.open && (
        <Suspense fallback={null}>
          <ClickToCallModal
            open={callModalData.open}
            onClose={() => setCallModalData({ open: false, recipientName: "", recipientPhone: "", leadId: null })}
            recipientName={callModalData.recipientName}
            recipientPhone={callModalData.recipientPhone}
            leadId={callModalData.leadId}
          />
        </Suspense>
      )}

    </Base>
  );
}
