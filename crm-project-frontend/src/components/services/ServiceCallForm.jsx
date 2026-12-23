import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import {
  MdClose,
  MdMiscellaneousServices,
  MdVerified,
  MdSettings,
  MdPayments,
  MdPerson,
  MdBuild,
  MdCalendarToday,
  MdLocationOn,
  MdReceiptLong,
  MdExpandMore,
  MdExpandLess,
  MdCheckCircle,
  MdLink,
} from "react-icons/md";
import SearchableSelect from "../common/SearchableSelect";
import ProductSystemSelect from "../common/ProductSystemSelect";
import { validateGSTNumber, getStateCodeFromGST } from "../../utils/gstValidation";

const INDIAN_STATE_CODES = [
  { name: "Jammu and Kashmir", code: "01" },
  { name: "Himachal Pradesh", code: "02" },
  { name: "Punjab", code: "03" },
  { name: "Chandigarh", code: "04" },
  { name: "Uttarakhand", code: "05" },
  { name: "Haryana", code: "06" },
  { name: "Delhi", code: "07" },
  { name: "Rajasthan", code: "08" },
  { name: "Uttar Pradesh", code: "09" },
  { name: "Bihar", code: "10" },
  { name: "Sikkim", code: "11" },
  { name: "Arunachal Pradesh", code: "12" },
  { name: "Nagaland", code: "13" },
  { name: "Manipur", code: "14" },
  { name: "Mizoram", code: "15" },
  { name: "Tripura", code: "16" },
  { name: "Meghalaya", code: "17" },
  { name: "Assam", code: "18" },
  { name: "West Bengal", code: "19" },
  { name: "Jharkhand", code: "20" },
  { name: "Odisha", code: "21" },
  { name: "Chhattisgarh", code: "22" },
  { name: "Madhya Pradesh", code: "23" },
  { name: "Gujarat", code: "24" },
  { name: "Dadra and Nagar Haveli and Daman and Diu", code: "26" },
  { name: "Maharashtra", code: "27" },
  { name: "Karnataka", code: "29" },
  { name: "Goa", code: "30" },
  { name: "Lakshadweep", code: "31" },
  { name: "Kerala", code: "32" },
  { name: "Tamil Nadu", code: "33" },
  { name: "Puducherry", code: "34" },
  { name: "Andaman and Nicobar Islands", code: "35" },
  { name: "Telangana", code: "36" },
  { name: "Andhra Pradesh", code: "37" },
  { name: "Ladakh", code: "38" },
];

const getStateCodeByStateName = (stateName) => {
  if (!stateName) return "";
  const normalized = stateName.trim().toLowerCase();
  const match = INDIAN_STATE_CODES.find((s) => s.name.toLowerCase() === normalized);
  return match ? match.code : "";
};

const SERVICE_TYPES = [
  {
    value: "warranty",
    label: "Warranty Service",
    desc: "1-yr free coverage (₹0)",
    icon: MdVerified,
    activeClass: "border-emerald-500 bg-emerald-50/80 ring-2 ring-emerald-500/20",
    iconClass: "bg-emerald-600 text-white",
    textClass: "text-emerald-900",
  },
  {
    value: "amc",
    label: "AMC Service",
    desc: "Under active AMC contract",
    icon: MdSettings,
    activeClass: "border-blue-500 bg-blue-50/80 ring-2 ring-blue-500/20",
    iconClass: "bg-blue-600 text-white",
    textClass: "text-blue-900",
  },
  {
    value: "normal",
    label: "Paid Service",
    desc: "Chargeable service call",
    icon: MdPayments,
    activeClass: "border-indigo-500 bg-indigo-50/80 ring-2 ring-indigo-500/20",
    iconClass: "bg-indigo-600 text-white",
    textClass: "text-indigo-900",
  },
];

const PRIORITIES = [
  {
    value: "low",
    label: "Low",
    active: "bg-slate-700 text-white border-slate-700 shadow-xs",
    idle: "bg-white text-slate-600 border-slate-200 hover:bg-slate-50",
  },
  {
    value: "medium",
    label: "Medium",
    active: "bg-blue-600 text-white border-blue-600 shadow-xs",
    idle: "bg-white text-blue-700 border-blue-200 hover:bg-blue-50",
  },
  {
    value: "high",
    label: "High",
    active: "bg-orange-500 text-white border-orange-500 shadow-xs",
    idle: "bg-white text-orange-700 border-orange-200 hover:bg-orange-50",
  },
  {
    value: "urgent",
    label: "Urgent",
    active: "bg-rose-600 text-white border-rose-600 shadow-xs",
    idle: "bg-white text-rose-700 border-rose-200 hover:bg-rose-50",
  },
];

const getEmptyServiceForm = () => ({
  service_type: "warranty",
  amc_contract: "",
  customer: "",
  product_name: "",
  title: "",
  description: "",
  priority: "medium",
  scheduled_date: new Date().toISOString().split("T")[0],
  service_cost: "0.00",
  assigned_technician: "",
  gst_number: "",
  state_code: "",
  sac_code: "",
  site_name: "",
  site_address: "",
  site_city: "",
  site_state: "",
  site_pincode: "",
});

const inputBaseClass =
  "w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-800 placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition";

const labelBaseClass = "block text-xs font-semibold text-slate-700 mb-1.5";

export default function ServiceCallForm({
  open,
  onClose,
  onSuccess,
  baseApi,
  token,
  service = null,
  technicians = [],
  customers = [],
  amcContracts = [],
  loadAmcContractOptions,
  loadCustomerOptions,
}) {
  const [formData, setFormData] = useState(getEmptyServiceForm);
  const [submitting, setSubmitting] = useState(false);
  const [showAmcPicker, setShowAmcPicker] = useState(false);
  const [showSiteSection, setShowSiteSection] = useState(false);
  const [showTaxSection, setShowTaxSection] = useState(false);
  const [selectedCustomerMeta, setSelectedCustomerMeta] = useState(null);
  const [selectedAmcMeta, setSelectedAmcMeta] = useState(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, submitting, onClose]);

  useEffect(() => {
    if (!open) return;

    if (!service) {
      setFormData(getEmptyServiceForm());
      setShowAmcPicker(false);
      setShowSiteSection(false);
      setShowTaxSection(false);
      setSelectedCustomerMeta(null);
      setSelectedAmcMeta(null);
      return;
    }

    setFormData({
      service_type: service.service_type || "warranty",
      amc_contract: service.amc_contract || "",
      customer: service.customer || "",
      product_name: service.product_name || "",
      title: service.title || "",
      description: service.description || "",
      priority: service.priority || "medium",
      scheduled_date: service.scheduled_date || "",
      service_cost: service.service_cost ?? "0.00",
      assigned_technician: service.assigned_technician || "",
      gst_number: service.gst_number || "",
      state_code: service.state_code || "",
      sac_code: service.sac_code || "",
      site_name: service.site_name || "",
      site_address: service.site_address || "",
      site_city: service.site_city || "",
      site_state: service.site_state || "",
      site_pincode: service.site_pincode || "",
    });
    setShowAmcPicker(Boolean(service.amc_contract || service.service_type === "amc"));
    setShowSiteSection(
      Boolean(
        service.site_name ||
          service.site_address ||
          service.site_city ||
          service.site_state ||
          service.site_pincode
      )
    );
    setShowTaxSection(Boolean(service.gst_number || service.state_code || service.sac_code));
    setSelectedCustomerMeta(service.customer_details || null);
    setSelectedAmcMeta(service.amc_contract_details || null);
  }, [open, service]);

  const resolvedCustomer = useMemo(() => {
    if (!formData.customer) return null;
    return (
      selectedCustomerMeta && String(selectedCustomerMeta.id) === String(formData.customer)
        ? selectedCustomerMeta
        : null
    ) || customers.find((c) => String(c.id) === String(formData.customer)) || null;
  }, [formData.customer, selectedCustomerMeta, customers]);

  const resolvedAmc = useMemo(() => {
    if (!formData.amc_contract) return null;
    return (
      (selectedAmcMeta && String(selectedAmcMeta.id) === String(formData.amc_contract)
        ? selectedAmcMeta
        : null) ||
      amcContracts.find((a) => String(a.id) === String(formData.amc_contract)) ||
      null
    );
  }, [formData.amc_contract, selectedAmcMeta, amcContracts]);

  const gstStatus = useMemo(() => {
    const trimmed = (formData.gst_number || "").trim().toUpperCase();
    if (!trimmed) return null;
    return validateGSTNumber(trimmed);
  }, [formData.gst_number]);

  if (!open) return null;

  const isFreeType = formData.service_type === "warranty" || formData.service_type === "amc";

  const handleTypeSelect = (typeVal) => {
    setFormData((prev) => ({
      ...prev,
      service_type: typeVal,
      service_cost: typeVal === "warranty" || typeVal === "amc" ? "0.00" : prev.service_cost,
    }));
    if (typeVal === "amc") {
      setShowAmcPicker(true);
    }
  };

  const handleAmcChange = (amcId, opt) => {
    if (!amcId) {
      setSelectedAmcMeta(null);
      setFormData((prev) => ({ ...prev, amc_contract: "" }));
      return;
    }

    const selectedAMC = opt?.raw || amcContracts.find((a) => String(a.id) === String(amcId));
    setSelectedAmcMeta(selectedAMC || null);

    if (selectedAMC) {
      const cust = selectedAMC.customer_details || null;
      if (cust) setSelectedCustomerMeta(cust);
      const amcGst = (cust?.gst || "").toUpperCase();
      const amcSiteState = cust?.site_state || cust?.state || "";
      const amcStateCode =
        (amcGst.length >= 2 && /^\d{2}/.test(amcGst) ? amcGst.substring(0, 2) : "") ||
        getStateCodeByStateName(amcSiteState);

      setFormData((prev) => ({
        ...prev,
        amc_contract: String(amcId),
        service_type: "amc",
        customer: selectedAMC.customer?.id || selectedAMC.customer || prev.customer,
        product_name: selectedAMC.product || prev.product_name,
        assigned_technician:
          selectedAMC.assigned_technician?.id ||
          selectedAMC.assigned_technician ||
          prev.assigned_technician,
        description:
          selectedAMC.default_work_description ||
          selectedAMC.scope_of_support ||
          prev.description,
        service_cost: "0.00",
        gst_number: prev.gst_number || amcGst,
        state_code: prev.state_code || amcStateCode,
        site_name: prev.site_name || selectedAMC.project_name || "",
        site_address:
          prev.site_address ||
          selectedAMC.default_customer_address ||
          cust?.site_address ||
          cust?.address ||
          "",
        site_city: prev.site_city || cust?.site_city || cust?.city || "",
        site_state: prev.site_state || amcSiteState,
        site_pincode: prev.site_pincode || cust?.site_pin_code || cust?.pin_code || "",
      }));
    } else {
      setFormData((prev) => ({ ...prev, amc_contract: String(amcId) }));
    }
  };

  const handleCustomerChange = (custId, opt) => {
    const cust = opt?.raw || customers.find((c) => String(c.id) === String(custId));
    setSelectedCustomerMeta(cust || null);

    if (cust) {
      const custGst = (cust.gst || "").toUpperCase();
      const custSiteState = cust.site_state || cust.state || "";
      const custStateCode =
        (custGst.length >= 2 && /^\d{2}/.test(custGst) ? custGst.substring(0, 2) : "") ||
        getStateCodeByStateName(custSiteState);

      setFormData((prev) => ({
        ...prev,
        customer: custId,
        gst_number: prev.gst_number || custGst,
        state_code: prev.state_code || custStateCode,
        site_address: prev.site_address || cust.site_address || cust.address || "",
        site_city: prev.site_city || cust.site_city || cust.city || "",
        site_state: prev.site_state || custSiteState,
        site_pincode: prev.site_pincode || cust.site_pin_code || cust.pin_code || "",
      }));
    } else {
      setFormData((prev) => ({ ...prev, customer: custId || "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.customer) {
      Swal.fire({
        icon: "warning",
        title: "Select Customer",
        text: "Please select a customer for this service call.",
      });
      return;
    }

    if (!formData.title.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Missing Title",
        text: "Please enter a Service Title / Issue.",
      });
      return;
    }

    const trimmedGst = (formData.gst_number || "").trim().toUpperCase();
    if (trimmedGst) {
      const gstCheck = validateGSTNumber(trimmedGst);
      if (!gstCheck.isValid) {
        setShowTaxSection(true);
        Swal.fire({ icon: "warning", title: "Invalid GST Number", text: gstCheck.error });
        return;
      }
    }

    const trimmedPincode = (formData.site_pincode || "").trim();
    if (trimmedPincode && !/^\d{6}$/.test(trimmedPincode)) {
      setShowSiteSection(true);
      Swal.fire({
        icon: "warning",
        title: "Invalid Site Pincode",
        text: "Site Pincode must be exactly 6 digits.",
      });
      return;
    }

    const payload = {
      service_type: formData.service_type || "warranty",
      amc_contract: formData.amc_contract ? parseInt(formData.amc_contract, 10) : null,
      customer: formData.customer,
      product_name: formData.product_name.trim() || null,
      title: formData.title.trim(),
      description: formData.description.trim() || null,
      priority: formData.priority,
      scheduled_date: formData.scheduled_date || null,
      service_cost: parseFloat(formData.service_cost) || 0.0,
      assigned_technician: formData.assigned_technician
        ? parseInt(formData.assigned_technician, 10)
        : null,
      gst_number: trimmedGst || null,
      state_code: (formData.state_code || "").trim() || null,
      sac_code: (formData.sac_code || "").trim() || null,
      site_name: (formData.site_name || "").trim() || null,
      site_address: (formData.site_address || "").trim() || null,
      site_city: (formData.site_city || "").trim() || null,
      site_state: (formData.site_state || "").trim() || null,
      site_pincode: trimmedPincode || null,
    };

    setSubmitting(true);
    try {
      const url = service
        ? `${baseApi}/api/services/service-requests/${service.id}/`
        : `${baseApi}/api/services/service-requests/`;
      const method = service ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || JSON.stringify(errData) || "Failed to save service call");
      }

      Swal.fire({
        icon: "success",
        title: service ? "Service Call Updated" : "Service Call Created",
        text: service
          ? "Service call changes have been saved."
          : "New service call created successfully.",
        timer: 1400,
        showConfirmButton: false,
      });

      onSuccess?.();
      onClose?.();
    } catch (err) {
      console.error(err);
      Swal.fire({ icon: "error", title: "Submission Failed", text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const customerSelectedLabel = resolvedCustomer
    ? `${resolvedCustomer.name || resolvedCustomer.company_name || resolvedCustomer.poc_name || `Customer #${resolvedCustomer.id}`}${
        resolvedCustomer.contact_number || resolvedCustomer.phone
          ? ` (${resolvedCustomer.contact_number || resolvedCustomer.phone})`
          : ""
      }`
    : formData.customer
    ? `Customer #${formData.customer}`
    : "";

  const amcSelectedLabel = resolvedAmc
    ? `${resolvedAmc.contract_id || `AMC #${resolvedAmc.id}`} - ${
        resolvedAmc.customer_details?.name ||
        resolvedAmc.customer_name ||
        "Customer"
      } (${resolvedAmc.product || "Product"})`
    : formData.amc_contract
    ? `AMC #${formData.amc_contract}`
    : "";

  const siteSummaryChip = [formData.site_name, formData.site_city, formData.site_state]
    .filter(Boolean)
    .join(", ");

  const taxSummaryChip = [
    formData.gst_number ? `GST: ${formData.gst_number}` : null,
    formData.sac_code ? `SAC: ${formData.sac_code}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const showAmcBox = formData.service_type === "amc" || showAmcPicker;

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose?.();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200/80"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <MdMiscellaneousServices className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-bold leading-tight">
                  {service ? "Edit Service Call" : "Create New Service Call"}
                </h3>
                {service?.service_id && (
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-[11px] font-bold tracking-wide">
                    {service.service_id}
                  </span>
                )}
              </div>
              <p className="text-xs text-blue-100 mt-0.5 truncate">
                Log a customer issue, schedule a visit &amp; assign a technician
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/15 transition shrink-0"
          >
            <MdClose className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto bg-slate-50/70 p-4 sm:p-6 space-y-4">
          {/* 1. Service Type Selector */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                1. Service Type
              </span>
              {!showAmcBox && (
                <button
                  type="button"
                  onClick={() => setShowAmcPicker(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition"
                >
                  <MdLink className="w-4 h-4" /> Link AMC contract to auto-fill
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SERVICE_TYPES.map((type) => {
                const Icon = type.icon;
                const isActive = formData.service_type === type.value;
                return (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => handleTypeSelect(type.value)}
                    className={`relative text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 ${
                      isActive
                        ? type.activeClass
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isActive ? type.iconClass : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 pr-4">
                      <div
                        className={`text-sm font-bold leading-snug ${
                          isActive ? type.textClass : "text-slate-800"
                        }`}
                      >
                        {type.label}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">{type.desc}</div>
                    </div>
                    {isActive && (
                      <MdCheckCircle
                        className={`w-4 h-4 absolute top-3 right-3 ${type.textClass}`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Optional AMC Contract Auto-Sync Box */}
            {showAmcBox && (
              <div className="mt-3 p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/80 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-blue-900 inline-flex items-center gap-1.5">
                    <MdLink className="w-4 h-4 text-blue-600" />
                    Link AMC Contract
                    <span className="text-xs font-normal text-blue-700/80">
                      (auto-fills customer, product &amp; site)
                    </span>
                  </label>
                  {formData.service_type !== "amc" && (
                    <button
                      type="button"
                      onClick={() => setShowAmcPicker(false)}
                      className="text-xs text-blue-700 hover:underline font-medium"
                    >
                      Hide
                    </button>
                  )}
                </div>

                <SearchableSelect
                  value={formData.amc_contract ? String(formData.amc_contract) : ""}
                  selectedLabel={amcSelectedLabel}
                  loadOptions={loadAmcContractOptions}
                  loadOnMount={false}
                  placeholder="Search active AMC contract..."
                  onChange={handleAmcChange}
                />

                {resolvedAmc && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-blue-900">
                    <span className="px-2 py-0.5 rounded-md bg-white border border-blue-200 font-semibold">
                      {resolvedAmc.contract_id || `AMC #${resolvedAmc.id}`}
                    </span>
                    {resolvedAmc.product && (
                      <span className="px-2 py-0.5 rounded-md bg-white border border-blue-200">
                        {resolvedAmc.product}
                      </span>
                    )}
                    {resolvedAmc.annual_value !== undefined && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">
                        Annual Value: ₹{parseFloat(resolvedAmc.annual_value || 0).toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 2. Customer & Equipment */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
              <MdPerson className="w-4 h-4 text-indigo-600" />
              2. Customer &amp; Equipment
            </div>

            <div className="space-y-4">
              <div>
                <label className={labelBaseClass}>
                  Customer <span className="text-rose-500">*</span>
                </label>
                <SearchableSelect
                  required
                  value={formData.customer ? String(formData.customer) : ""}
                  selectedLabel={customerSelectedLabel}
                  loadOptions={loadCustomerOptions}
                  loadOnMount={false}
                  placeholder="Search customer by name or phone..."
                  onChange={handleCustomerChange}
                />
                {resolvedCustomer && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs text-slate-600">
                    {(resolvedCustomer.contact_number || resolvedCustomer.phone) && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200">
                        {resolvedCustomer.contact_number || resolvedCustomer.phone}
                      </span>
                    )}
                    {resolvedCustomer.email && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 truncate max-w-[220px]">
                        {resolvedCustomer.email}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <ProductSystemSelect
                label="Product / Parking System"
                value={formData.product_name || ""}
                onChange={(prodName) =>
                  setFormData((p) => ({ ...p, product_name: prodName || "" }))
                }
                baseApi={baseApi}
                token={token}
                placeholder="Select Stack, Puzzle, or other product model..."
              />
            </div>
          </section>

          {/* 3. Issue, Priority & Assignment */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
              <MdBuild className="w-4 h-4 text-indigo-600" />
              3. Issue Details &amp; Scheduling
            </div>

            <div>
              <label className={labelBaseClass}>
                Service Title / Issue <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Quarterly Filter Cleaning / Hydraulic Motor Check"
                value={formData.title}
                onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                className={inputBaseClass}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelBaseClass}>
                  Priority <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {PRIORITIES.map((pr) => {
                    const active = formData.priority === pr.value;
                    return (
                      <button
                        key={pr.value}
                        type="button"
                        onClick={() => setFormData((p) => ({ ...p, priority: pr.value }))}
                        className={`py-2 px-2 rounded-xl border text-xs font-bold transition ${
                          active ? pr.active : pr.idle
                        }`}
                      >
                        {pr.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className={labelBaseClass}>
                  <span className="inline-flex items-center gap-1.5">
                    <MdCalendarToday className="w-3.5 h-3.5 text-slate-500" />
                    Scheduled Service Date
                  </span>
                </label>
                <input
                  type="date"
                  value={formData.scheduled_date}
                  onChange={(e) => setFormData((p) => ({ ...p, scheduled_date: e.target.value }))}
                  className={inputBaseClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelBaseClass}>Assign Field Technician</label>
                <select
                  value={formData.assigned_technician}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, assigned_technician: e.target.value }))
                  }
                  className={inputBaseClass}
                >
                  <option value="">-- Unassigned (Assign Later) --</option>
                  {technicians.map((tech) => (
                    <option key={tech.id} value={tech.id}>
                      {tech.name} ({tech.specialization}) - {tech.phone}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700">Service Cost (₹)</label>
                  {isFreeType && (parseFloat(formData.service_cost) || 0) === 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                      FREE
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.service_cost}
                  onChange={(e) => setFormData((p) => ({ ...p, service_cost: e.target.value }))}
                  className={`${inputBaseClass} font-semibold`}
                />
              </div>
            </div>

            <div>
              <label className={labelBaseClass}>Description / Instructions</label>
              <textarea
                rows={3}
                placeholder="Customer complaint, parts needed, or special visit instructions..."
                value={formData.description}
                onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                className={`${inputBaseClass} resize-none`}
              />
            </div>
          </section>

          {/* 4. Collapsible Site Details */}
          <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => setShowSiteSection((p) => !p)}
              className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <MdLocationOn className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Site Details
                </span>
                <span className="text-xs text-slate-400 font-normal hidden sm:inline">
                  (optional)
                </span>
                {!showSiteSection && siteSummaryChip && (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-medium truncate">
                    {siteSummaryChip}
                  </span>
                )}
              </div>
              {showSiteSection ? (
                <MdExpandLess className="w-5 h-5 text-slate-400 shrink-0" />
              ) : (
                <MdExpandMore className="w-5 h-5 text-slate-400 shrink-0" />
              )}
            </button>

            {showSiteSection && (
              <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-100 space-y-4">
                <div>
                  <label className={labelBaseClass}>Site / Project Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Skyline Residency / Tower A Parking"
                    value={formData.site_name}
                    onChange={(e) => setFormData((p) => ({ ...p, site_name: e.target.value }))}
                    className={inputBaseClass}
                  />
                </div>

                <div>
                  <label className={labelBaseClass}>Site Address</label>
                  <textarea
                    rows={2}
                    placeholder="Enter site address / location..."
                    value={formData.site_address}
                    onChange={(e) => setFormData((p) => ({ ...p, site_address: e.target.value }))}
                    className={`${inputBaseClass} resize-none`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className={labelBaseClass}>City</label>
                    <input
                      type="text"
                      placeholder="e.g. Pune"
                      value={formData.site_city}
                      onChange={(e) => setFormData((p) => ({ ...p, site_city: e.target.value }))}
                      className={inputBaseClass}
                    />
                  </div>

                  <div>
                    <label className={labelBaseClass}>State</label>
                    <input
                      type="text"
                      list="service-indian-states"
                      placeholder="e.g. Maharashtra"
                      value={formData.site_state}
                      onChange={(e) => {
                        const stateVal = e.target.value;
                        const matchedCode = getStateCodeByStateName(stateVal);
                        setFormData((prev) => ({
                          ...prev,
                          site_state: stateVal,
                          state_code: matchedCode && !prev.state_code ? matchedCode : prev.state_code,
                        }));
                      }}
                      className={inputBaseClass}
                    />
                    <datalist id="service-indian-states">
                      {INDIAN_STATE_CODES.map((st) => (
                        <option key={st.code} value={st.name} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className={labelBaseClass}>Pincode</label>
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="e.g. 411001"
                      value={formData.site_pincode}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          site_pincode: e.target.value.replace(/\D/g, "").slice(0, 6),
                        }))
                      }
                      className={inputBaseClass}
                    />
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 5. Collapsible Tax & Billing Details */}
          <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTaxSection((p) => !p)}
              className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <MdReceiptLong className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Tax &amp; Billing Details
                </span>
                <span className="text-xs text-slate-400 font-normal hidden sm:inline">
                  (optional)
                </span>
                {!showTaxSection && taxSummaryChip && (
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium truncate">
                    {taxSummaryChip}
                  </span>
                )}
              </div>
              {showTaxSection ? (
                <MdExpandLess className="w-5 h-5 text-slate-400 shrink-0" />
              ) : (
                <MdExpandMore className="w-5 h-5 text-slate-400 shrink-0" />
              )}
            </button>

            {showTaxSection && (
              <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelBaseClass}>GST Number</label>
                  <input
                    type="text"
                    maxLength={15}
                    placeholder="e.g. 27AAAAA0000A1Z5"
                    value={formData.gst_number}
                    onChange={(e) => {
                      const val = e.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, "")
                        .slice(0, 15);
                      const extractedStateCode = getStateCodeFromGST(val);
                      setFormData((prev) => ({
                        ...prev,
                        gst_number: val,
                        state_code:
                          extractedStateCode &&
                          /^\d{2}$/.test(extractedStateCode) &&
                          (!prev.state_code || prev.state_code === getStateCodeFromGST(prev.gst_number))
                            ? extractedStateCode
                            : prev.state_code,
                      }));
                    }}
                    className={`${inputBaseClass} uppercase`}
                  />
                  {gstStatus && (
                    <p
                      className={`text-xs mt-1 ${
                        gstStatus.isValid ? "text-emerald-600" : "text-rose-500"
                      }`}
                    >
                      {gstStatus.isValid ? "Valid GSTIN format" : gstStatus.error}
                    </p>
                  )}
                </div>

                <div>
                  <label className={labelBaseClass}>State Code</label>
                  <input
                    type="text"
                    maxLength={10}
                    placeholder="e.g. 27"
                    value={formData.state_code}
                    onChange={(e) =>
                      setFormData((p) => ({
                        ...p,
                        state_code: e.target.value.replace(/[^0-9A-Za-z]/g, "").toUpperCase(),
                      }))
                    }
                    className={inputBaseClass}
                  />
                </div>

                <div>
                  <label className={labelBaseClass}>SAC Code</label>
                  <input
                    type="text"
                    maxLength={20}
                    placeholder="e.g. 998719"
                    value={formData.sac_code}
                    onChange={(e) =>
                      setFormData((p) => ({
                        ...p,
                        sac_code: e.target.value.replace(/\s/g, "").toUpperCase(),
                      }))
                    }
                    className={inputBaseClass}
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Sticky Footer */}
        <div className="bg-white border-t border-slate-200 px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-600 flex-wrap">
            <span className="font-semibold text-slate-800 capitalize">
              {formData.service_type === "warranty"
                ? "Warranty"
                : formData.service_type === "amc"
                ? "AMC Service"
                : "Paid Call"}
            </span>
            <span className="text-slate-300">•</span>
            <span className="capitalize">{formData.priority} priority</span>
            <span className="text-slate-300">•</span>
            <span>
              Cost:{" "}
              <strong
                className={
                  (parseFloat(formData.service_cost) || 0) === 0
                    ? "text-emerald-700 text-sm"
                    : "text-indigo-700 text-sm"
                }
              >
                {(parseFloat(formData.service_cost) || 0) === 0
                  ? "FREE"
                  : `₹ ${parseFloat(formData.service_cost || 0).toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}`}
              </strong>
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-semibold text-sm transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-500/20 transition disabled:opacity-60 inline-flex items-center justify-center gap-2 min-w-[160px]"
            >
              {submitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Saving...
                </>
              ) : service ? (
                "Save Changes"
              ) : (
                "Create Service Call"
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
