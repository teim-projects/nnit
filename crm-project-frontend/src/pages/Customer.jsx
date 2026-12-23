import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import Base from "../components/Base";
import TableView from "../components/TableView";
import Swal from "sweetalert2";
import { useModulePermissions } from "../hooks/useAuth";
import { IoLogoWhatsapp } from "react-icons/io5";
import { MdEmail, MdDelete, MdRemoveRedEye, MdAdd, MdEdit, MdFileUpload, MdPhone } from "react-icons/md";

const AddCustomerForm = lazy(() => import("../components/customers/AddCustomerForm"));
const CustomerDetails = lazy(() => import("../components/customers/CustomerDetails"));
const BulkImportModal = lazy(() => import("../components/BulkImportModal"));
const SendEmailModal = lazy(() => import("../components/SendEmailModal"));
const ClickToCallModal = lazy(() => import("../components/cpaas/ClickToCallModal"));

export default function Customer() {
  const BASE_API = import.meta.env.VITE_BASE_API_URL;
  
  console.log("Customer BASE_API =", BASE_API);
  
  if (!BASE_API) {
    console.error("❌ VITE_BASE_API_URL is not defined!");
  }
  
  const API_URL = `${BASE_API}/lead/customer/`;

  const { canView, canCreate, canEdit, canDelete, isLoading: loadingUser } = useModulePermissions("customers");

  const initialFilters = useMemo(() => ({ search: "" }), []);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const PAGE_SIZE = 10;

  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [detailCustomerId, setDetailCustomerId] = useState(null);
  const [showBulkImportModal, setShowBulkImportModal] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailModalData, setEmailModalData] = useState({});
  const [callModalData, setCallModalData] = useState({ open: false, recipientName: "", recipientPhone: "", customerId: null });

  const token = useMemo(() => (
    localStorage.getItem("access") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    ""
  ), []);

  const customerFilters = useMemo(() => [
    { key: "search", type: "search", label: "Search", placeholder: "Search name, email, contact..." },
  ], []);

  const fetchData = useCallback(async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("is_lead_only", "false");
      if (appliedFilters?.search) params.set("search", appliedFilters.search);

      const res = await fetch(`${API_URL}?${params.toString()}`, {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const data = await res.json();
      
      // Handle pagination response
      if (data && Array.isArray(data.results)) {
        setRows(data.results);
        const count = Number.isFinite(data.count) ? data.count : (data.results.length || 0);
        setTotalCount(count);
        const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
        setTotalPages(pages);
        setCurrentPage(page);
      } else if (Array.isArray(data)) {
        setRows(data);
        setTotalCount(data.length);
        setTotalPages(Math.max(1, Math.ceil(data.length / PAGE_SIZE)));
        setCurrentPage(1);
      } else {
        throw new Error("Unexpected response shape");
      }
    } catch (err) {
      setError(err.message || String(err));
      setRows([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [API_URL, token, appliedFilters]);

  useEffect(() => { fetchData(currentPage); }, [fetchData, currentPage]);

  const handleFilterChange = useCallback((filters) => {
    setCurrentPage(1);
    setAppliedFilters((prev) => ({ ...prev, ...filters }));
  }, []);

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  // Define columns exactly like Lead.jsx
  const columns = [
    { key: "sr", label: "Sr.No", render: (_, idx) => (currentPage - 1) * PAGE_SIZE + (idx + 1) },
    { key: "date", label: "Date", render: (r) => formatDate(r.created_at) },
    { key: "name", label: "Name", render: (r) => r.name || "—" },
    { key: "contact", label: "Contact", render: (r) => r.contact_number || "—" },
    { key: "email", label: "Email", render: (r) => r.email || "—" },
    { key: "city", label: "City", render: (r) => r.city || "—" },
    { key: "status", label: "Status", render: (r) => r.is_lead_only ? "lead" : "active" },
  ];

  // Actions renderer with WhatsApp, Email, Delete, View
  const actionsRenderer = useCallback((row) => {
    const handleWhatsApp = (e) => {
      e.stopPropagation();
      const contact = row.contact_number;
      if (!contact) {
        Swal.fire({ icon: 'warning', title: 'No Contact', text: 'No contact number available' });
        return;
      }
      const cleanNumber = contact.replace(/[^0-9]/g, '');
      const whatsappNumber = cleanNumber.startsWith('91') ? cleanNumber : `91${cleanNumber}`;
      window.open(`https://wa.me/${whatsappNumber}`, '_blank');
      setEmailModalData({
        recipientEmail: row.email || "",
        recipientName: row.name || "",
        recipientPhone: row.contact_number || "",
        siteName: row.site_address || row.address || "",
        type: "customer",
        isCustomer: true,
        initialChannel: "whatsapp"
      });
      setShowEmailModal(true);
    };

    const handleEmail = (e) => {
      e.stopPropagation();
      const email = row.email;
      if (!email) {
        Swal.fire({ icon: 'warning', title: 'No Email', text: 'No email address available' });
        return;
      }
      window.location.href = `mailto:${email}`;
      setEmailModalData({
        recipientEmail: row.email || "",
        recipientName: row.name || "",
        recipientPhone: row.contact_number || "",
        siteName: row.site_address || row.address || "",
        type: "customer",
        isCustomer: true,
        initialChannel: "email"
      });
      setShowEmailModal(true);
    };

    const handleDeleteClick = async (e) => {
      e.stopPropagation();
      const res = await Swal.fire({
        title: "Delete Customer?",
        text: "This action cannot be undone",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Delete",
        confirmButtonColor: "#EF4444"
      });
      if (!res.isConfirmed) return;

      try {
        const resp = await fetch(`${API_URL}${row.id}/`, {
          method: "DELETE",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!resp.ok) throw new Error(`${resp.status} ${resp.statusText}`);
        Swal.fire({ icon: "success", text: "Customer deleted successfully", timer: 1500, showConfirmButton: false });
        fetchData(currentPage);
      } catch (err) {
        Swal.fire({ icon: "error", title: "Delete failed", text: err.message });
      }
    };

    return (
      <div className="flex items-center justify-center gap-1">
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (!row.contact_number) {
              Swal.fire({ icon: 'warning', title: 'No Contact', text: 'No contact number available' });
              return;
            }
            setCallModalData({
              open: true,
              recipientName: row.name || "",
              recipientPhone: row.contact_number || "",
              customerId: row.id,
            });
          }}
          className="inline-flex items-center px-2 py-1 bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 rounded-lg text-xs font-medium transition-colors"
          title="Click-to-Call (Vi CPaaS)"
        >
          <MdPhone className="w-3.5 h-3.5" />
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

        {canEdit && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setEditingCustomer(row);
              setShowCustomerForm(true);
            }}
            className="inline-flex items-center px-2 py-1 bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 rounded-lg text-xs font-medium transition-colors"
            title="Edit Customer"
          >
            <MdEdit className="w-3.5 h-3.5" />
          </button>
        )}

        {canDelete && (
          <button
            onClick={handleDeleteClick}
            className="inline-flex items-center px-2 py-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-xs font-medium transition-colors"
            title="Delete"
          >
            <MdDelete className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          onClick={() => setDetailCustomerId(row.id)}
          className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-medium transition-colors"
          title="View Details"
        >
          <MdRemoveRedEye className="w-3.5 h-3.5" />
          <span>View</span>
        </button>
      </div>
    );
  }, [currentPage, API_URL, token, canEdit, canDelete]);

  if (!loadingUser && !canView) {
    return (
      <Base title="Customers">
        <div className="p-8 text-center text-slate-500 bg-white rounded-xl shadow mt-6">
          <h3 className="text-xl font-bold text-slate-800 mb-2">Access Denied</h3>
          <p>You do not have permission to view Customer Management.</p>
        </div>
      </Base>
    );
  }

  return (
    <Base
      title="Customers"
      filtersConfig={customerFilters}
      initialFilterValues={initialFilters}
      onFiltersChange={handleFilterChange}
    >
      {/* ── Customer Detail full-page view ── */}
      {detailCustomerId && (
        <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading customer details…</div>}>
          <CustomerDetails
            customerId={detailCustomerId}
            baseApi={BASE_API}
            token={token}
            onBack={() => setDetailCustomerId(null)}
          />
        </Suspense>
      )}

      {/* ── Customer List ── */}
      {!detailCustomerId && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-md shadow flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Customer Management</h2>
              <div className="text-sm text-slate-600">
                {loading ? "Loading…" : `${totalCount} total • ${rows.length} shown`}
              </div>
            </div>
            <div className="flex items-center gap-3">
              {canCreate && (
                <>
                  <button
                    onClick={() => setShowBulkImportModal(true)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors shadow-sm"
                  >
                    <MdFileUpload className="w-5 h-5" />
                    Import Customers (CSV)
                  </button>
                  <button
                    onClick={() => { setEditingCustomer(null); setShowCustomerForm(true); }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors shadow-sm"
                  >
                    <MdAdd className="w-5 h-5" />
                    Add Customer
                  </button>
                </>
              )}
            </div>
          </div>

          <TableView
            columns={columns}
            rows={rows}
            loading={loading}
            error={error}
            page={currentPage}
            totalPages={totalPages}
            onPageChange={(p) => setCurrentPage(p)}
            pageSize={PAGE_SIZE}
            actions={actionsRenderer}
            emptyMessage="No customers found"
          />
        </div>
      )} {/* end !detailCustomerId */}

      {/* Add / Edit Customer Modal */}
      {showCustomerForm && (
        <Suspense fallback={null}>
          <AddCustomerForm
            open={showCustomerForm}
            onClose={() => setShowCustomerForm(false)}
            baseApi={BASE_API}
            customer={editingCustomer}
            onSuccess={() => {
              fetchData(editingCustomer ? currentPage : 1);
              setEditingCustomer(null);
            }}
          />
        </Suspense>
      )}

      {showBulkImportModal && (
        <Suspense fallback={null}>
          <BulkImportModal
            open={showBulkImportModal}
            onClose={() => setShowBulkImportModal(false)}
            onSuccess={() => fetchData(1)}
            title="Import Customers (CSV)"
            sampleCsvUrl={`${BASE_API}/lead/customer/sample-csv/`}
            importEndpoint={`${BASE_API}/lead/customer/import-bulk/`}
            token={token}
            type="customers"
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
            type={emailModalData.type || "customer"}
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
            onClose={() => setCallModalData({ open: false, recipientName: "", recipientPhone: "", customerId: null })}
            recipientName={callModalData.recipientName}
            recipientPhone={callModalData.recipientPhone}
            customerId={callModalData.customerId}
          />
        </Suspense>
      )}
    </Base>
  );
}
