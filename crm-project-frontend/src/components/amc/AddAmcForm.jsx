import { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import {
  MdClose,
  MdAssignment,
  MdShield,
  MdBuild,
  MdVerified,
  MdPerson,
  MdCalendarToday,
  MdCurrencyRupee,
  MdLocationOn,
  MdReceiptLong,
  MdExpandMore,
  MdExpandLess,
  MdCheckCircle,
  MdSupportAgent,
  MdInfoOutline,
  MdAdd,
  MdDelete,
  MdInventory2,
} from "react-icons/md";
import SearchableSelect from "../common/SearchableSelect";
import ProductSystemSelect from "../common/ProductSystemSelect";
import AmcTermsSelector from "./AmcTermsSelector";
import { validateGSTNumber, getStateCodeFromGST } from "../../utils/gstValidation";

const AMC_TYPES = [
  {
    value: "comprehensive",
    label: "Comprehensive",
    desc: "Parts & service visits covered",
    icon: MdShield,
    activeClass: "border-indigo-500 bg-indigo-50/80 ring-2 ring-indigo-500/20",
    iconClass: "bg-indigo-600 text-white",
    textClass: "text-indigo-900",
  },
  {
    value: "non_comprehensive",
    label: "Non-Comprehensive",
    desc: "Service & labour only",
    icon: MdBuild,
    activeClass: "border-blue-500 bg-blue-50/80 ring-2 ring-blue-500/20",
    iconClass: "bg-blue-600 text-white",
    textClass: "text-blue-900",
  },
  {
    value: "warranty",
    label: "1 Year Warranty",
    desc: "4 free quarterly visits",
    icon: MdVerified,
    activeClass: "border-emerald-500 bg-emerald-50/80 ring-2 ring-emerald-500/20",
    iconClass: "bg-emerald-600 text-white",
    textClass: "text-emerald-900",
  },
];

const PAYMENT_FREQUENCY_OPTIONS = [
  { value: "quarterly", label: "Quarterly", visits: 4 },
  { value: "half_yearly", label: "Half Yearly", visits: 2 },
  { value: "monthly", label: "Monthly", visits: 12 },
  { value: "annual", label: "Annual", visits: 1 },
];

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "scheduled", label: "Scheduled" },
  { value: "expiring_soon", label: "Expiring Soon" },
  { value: "expired", label: "Expired" },
  { value: "inactive", label: "Inactive" },
];

const GST_OPTIONS = [
  { value: "0", label: "Nil (0% / Included)" },
  { value: "5", label: "5% Extra" },
  { value: "12", label: "12% Extra" },
  { value: "18", label: "18% Extra" },
];

const getTodayStr = () => new Date().toISOString().split("T")[0];

const getOneYearLaterStr = (startDateStr) => {
  if (!startDateStr) return "";
  const start = new Date(startDateStr);
  if (Number.isNaN(start.getTime())) return "";
  start.setFullYear(start.getFullYear() + 1);
  start.setDate(start.getDate() - 1);
  return start.toISOString().split("T")[0];
};

const normalizeGstPercent = (val) => {
  if (val === undefined || val === null || val === "") return "0";
  const parsed = parseFloat(val);
  if (Number.isNaN(parsed)) return "0";
  return String(parsed);
};

const getEmptyFormData = () => {
  const start = getTodayStr();
  return {
    customer: "",
    linked_service: "",
    product: "",
    project_name: "",
    amc_type: "comprehensive",
    payment_frequency: "quarterly",
    annual_value: "",
    base_service_amount: "",
    start_date: start,
    end_date: getOneYearLaterStr(start),
    support_coordinator: "",
    scope_of_support: "",
    default_customer_contact: "",
    default_customer_address: "",
    default_gps_location: "",
    default_work_description: "",
    units_count: 1,
    per_unit_rate: "",
    gst_percent: "0",
    gst_number: "",
    state_code: "27",
    sac_code: "998718",
    site_address: "",
    status: "active",
  };
};

const formatINR = (num) => {
  const val = Number(num) || 0;
  return val.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const inputBaseClass =
  "w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-800 placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition";

const labelBaseClass = "block text-xs font-semibold text-slate-700 mb-1.5";

export default function AddAmcForm({
  open,
  onClose,
  onSuccess,
  baseApi,
  amc = null,
  token,
}) {
  const [formData, setFormData] = useState(getEmptyFormData);
  const [coveredParts, setCoveredParts] = useState([]);
  const [inventoryProducts, setInventoryProducts] = useState([]);
  const [selectedInventoryId, setSelectedInventoryId] = useState("");
  const [selectedTerms, setSelectedTerms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [coordinators, setCoordinators] = useState([]);
  const [customerServices, setCustomerServices] = useState([]);
  const [showBillingSection, setShowBillingSection] = useState(false);
  const [showVisitDefaults, setShowVisitDefaults] = useState(false);

  const authToken =
    token ||
    localStorage.getItem("access") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    "";

  const headers = useMemo(
    () => ({
      "Content-Type": "application/json",
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    }),
    [authToken]
  );

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;

    const fetchDropdownData = async () => {
      try {
        const custRes = await fetch(
          `${baseApi}/api/services/service-requests/customers-lookup/?limit=50`,
          { headers }
        );
        if (custRes.ok) {
          const data = await custRes.json();
          setCustomers(Array.isArray(data) ? data : data.results || []);
        } else {
          const fallbackRes = await fetch(
            `${baseApi}/lead/customer/?is_lead_only=false&limit=50`,
            { headers }
          );
          if (fallbackRes.ok) {
            const data = await fallbackRes.json();
            setCustomers(Array.isArray(data) ? data : data.results || []);
          }
        }
      } catch (err) {
        console.error("Error fetching customers:", err);
      }

      try {
        const userRes = await fetch(`${baseApi}/auth/dj-rest-auth/user/`, { headers });
        if (userRes.ok) {
          const uData = await userRes.json();
          setCoordinators(Array.isArray(uData) ? uData : [uData]);
        }
      } catch (err) {
        console.error("Error fetching user details:", err);
      }

      try {
        const invRes = await fetch(
          `${baseApi}/api/inventory/products/?is_active=true&limit=200`,
          { headers }
        );
        if (invRes.ok) {
          const invData = await invRes.json();
          setInventoryProducts(Array.isArray(invData) ? invData : invData.results || []);
        }
      } catch (err) {
        console.warn("Could not load inventory products for AMC parts:", err);
      }
    };

    fetchDropdownData();
  }, [open, baseApi, headers]);

  useEffect(() => {
    if (!open) return;

    if (!amc) {
      setFormData(getEmptyFormData());
      setCoveredParts([]);
      setSelectedInventoryId("");
      setSelectedTerms([]);
      setShowBillingSection(false);
      setShowVisitDefaults(false);
      return;
    }

    const loadedParts = Array.isArray(amc.covered_parts)
      ? amc.covered_parts.map((p, idx) => ({
          rowId: `existing-${p.id || idx}`,
          inventory_product: p.inventory_product || "",
          part_name: p.part_name || "",
          quantity: p.quantity !== undefined && p.quantity !== null ? String(p.quantity) : "1",
          unit_price: p.unit_price !== undefined && p.unit_price !== null ? String(p.unit_price) : "0",
        }))
      : [];
    const rawBase = parseFloat(amc.base_service_amount);
    const rawAnnual = parseFloat(amc.annual_value);
    const initialBase =
      !Number.isNaN(rawBase) && (rawBase > 0 || loadedParts.length > 0)
        ? String(amc.base_service_amount)
        : !Number.isNaN(rawAnnual)
        ? String(amc.annual_value)
        : "";

    setCoveredParts(loadedParts);
    setSelectedInventoryId("");
    setFormData({
      customer: amc.customer || "",
      linked_service: amc.linked_service || "",
      product: amc.product || "",
      project_name: amc.project_name || "",
      amc_type: amc.amc_type || "comprehensive",
      payment_frequency: amc.payment_frequency || "quarterly",
      annual_value: amc.annual_value ?? "",
      base_service_amount: initialBase,
      start_date: amc.start_date || "",
      end_date: amc.end_date || "",
      support_coordinator: amc.support_coordinator || "",
      scope_of_support: amc.scope_of_support || "",
      default_customer_contact: amc.default_customer_contact || "",
      default_customer_address: amc.default_customer_address || "",
      default_gps_location: amc.default_gps_location || "",
      default_work_description: amc.default_work_description || "",
      units_count: amc.units_count ?? 1,
      per_unit_rate: amc.per_unit_rate ?? "",
      gst_percent: normalizeGstPercent(amc.gst_percent),
      gst_number: amc.gst_number || "",
      state_code: amc.state_code || "27",
      sac_code: amc.sac_code || "998718",
      site_address: amc.site_address || "",
      status: amc.status || "active",
    });

    setShowBillingSection(
      Boolean(amc.gst_number || amc.site_address || amc.scope_of_support || amc.support_coordinator)
    );
    setShowVisitDefaults(
      Boolean(
        amc.linked_service ||
          amc.default_customer_contact ||
          amc.default_customer_address ||
          amc.default_gps_location ||
          amc.default_work_description
      )
    );
  }, [amc, open]);

  // Fetch Services for selected Customer
  useEffect(() => {
    if (!formData.customer || !open) {
      setCustomerServices([]);
      return;
    }

    const fetchServicesForCustomer = async () => {
      try {
        const res = await fetch(
          `${baseApi}/api/services/service-requests/?customer=${formData.customer}`,
          { headers }
        );
        if (res.ok) {
          const data = await res.json();
          const items = Array.isArray(data) ? data : data.results || [];
          setCustomerServices(items);
        }
      } catch (err) {
        console.error("Error fetching customer services:", err);
      }
    };

    fetchServicesForCustomer();
  }, [formData.customer, baseApi, headers, open]);

  const loadCustomerOptions = useCallback(
    async (searchText, { signal } = {}) => {
      const qs = new URLSearchParams({ limit: "50" });
      if (searchText) qs.set("search", searchText);
      const res = await fetch(
        `${baseApi}/api/services/service-requests/customers-lookup/?${qs.toString()}`,
        { headers, signal }
      );
      if (!res.ok) return [];
      const data = await res.json();
      const list = Array.isArray(data) ? data : data.results || [];
      setCustomers((prev) => {
        const map = new Map(prev.map((c) => [String(c.id), c]));
        list.forEach((c) => map.set(String(c.id), c));
        return Array.from(map.values());
      });
      return list.map((c) => ({
        value: String(c.id),
        label: `${c.company_name || c.name} ${
          c.phone ? `(${c.phone})` : c.contact_number ? `(${c.contact_number})` : ""
        }`.trim(),
        raw: c,
      }));
    },
    [baseApi, headers]
  );

  // Derived calculations
  const pricingSummary = useMemo(() => {
    const isComp = formData.amc_type === "comprehensive";
    const baseService = Math.max(
      0,
      parseFloat(isComp ? formData.base_service_amount : formData.annual_value) || 0
    );
    const validParts = isComp
      ? coveredParts.filter((p) => (p.part_name || "").trim() !== "" || (parseFloat(p.unit_price) || 0) > 0)
      : [];
    const partsTotal = isComp
      ? Math.round(
          coveredParts.reduce((sum, p) => {
            const qty = Math.max(0, parseFloat(p.quantity) || 0);
            const price = Math.max(0, parseFloat(p.unit_price) || 0);
            return sum + qty * price;
          }, 0) * 100
        ) / 100
      : 0;
    const subtotal = Math.round((baseService + partsTotal) * 100) / 100;
    const gstPct = Math.max(0, parseFloat(formData.gst_percent) || 0);
    const gstAmount = Math.round(((subtotal * gstPct) / 100) * 100) / 100;
    const grandTotal = Math.round((subtotal + gstAmount) * 100) / 100;
    const freqObj = PAYMENT_FREQUENCY_OPTIONS.find((f) => f.value === formData.payment_frequency);
    const visits = freqObj ? freqObj.visits : 4;
    const perVisit = visits > 0 ? Math.round((grandTotal / visits) * 100) / 100 : grandTotal;
    return {
      isComp,
      baseService,
      partsTotal,
      partsCount: validParts.length,
      subtotal,
      gstPct,
      gstAmount,
      grandTotal,
      visits,
      perVisit,
    };
  }, [
    formData.amc_type,
    formData.base_service_amount,
    formData.annual_value,
    formData.gst_percent,
    formData.payment_frequency,
    coveredParts,
  ]);

  const selectedCustomerObj = useMemo(() => {
    if (!formData.customer) return null;
    return (
      customers.find((c) => String(c.id) === String(formData.customer)) ||
      (amc?.customer_details && String(amc.customer) === String(formData.customer)
        ? amc.customer_details
        : null)
    );
  }, [customers, formData.customer, amc]);

  const gstStatus = useMemo(() => {
    const trimmed = (formData.gst_number || "").trim().toUpperCase();
    if (!trimmed) return null;
    return validateGSTNumber(trimmed);
  }, [formData.gst_number]);

  const filteredServices = useMemo(() => {
    return customerServices.filter((s) => {
      if (formData.linked_service && String(s.id) === String(formData.linked_service)) {
        return true;
      }
      if (s.amc_contract) return false;
      if (s.title && String(s.title).toLowerCase().includes("scheduled amc visit")) return false;
      return true;
    });
  }, [customerServices, formData.linked_service]);

  if (!open) return null;

  const handleAddCustomPart = () => {
    setCoveredParts((prev) => [
      ...prev,
      {
        rowId: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        inventory_product: "",
        part_name: "",
        quantity: "1",
        unit_price: "0",
      },
    ]);
  };

  const handleAddInventoryPart = (prodId) => {
    setSelectedInventoryId("");
    if (!prodId) return;
    const prod = inventoryProducts.find((p) => String(p.id) === String(prodId));
    if (!prod) return;
    const sellPrice = parseFloat(prod.selling_price);
    const costPrice = parseFloat(prod.cost_price);
    const defaultPrice = !Number.isNaN(sellPrice) && sellPrice > 0 ? sellPrice : !Number.isNaN(costPrice) && costPrice > 0 ? costPrice : 0;

    setCoveredParts((prev) => [
      ...prev,
      {
        rowId: `inv-${prod.id}-${Date.now()}`,
        inventory_product: prod.id,
        part_name: prod.name || prod.sku || "Part",
        quantity: "1",
        unit_price: String(defaultPrice),
      },
    ]);
  };

  const handlePartChange = (rowId, field, value) => {
    setCoveredParts((prev) =>
      prev.map((row) => (row.rowId === rowId ? { ...row, [field]: value } : row))
    );
  };

  const handleRemovePart = (rowId) => {
    setCoveredParts((prev) => prev.filter((row) => row.rowId !== rowId));
  };

  const updateField = (name, value) => {
    setFormData((prev) => {
      const next = { ...prev, [name]: value };

      if (name === "start_date" && value && !amc) {
        next.end_date = getOneYearLaterStr(value);
      }

      if (name === "amc_type") {
        if (value === "comprehensive") {
          if (next.base_service_amount === "" && next.annual_value !== "") {
            next.base_service_amount = next.annual_value;
          }
        } else if (prev.amc_type === "comprehensive" && next.base_service_amount !== "") {
          next.annual_value = next.base_service_amount;
        }
      }

      if (name === "amc_type" && value === "warranty") {
        next.payment_frequency = "quarterly";
        if (!next.annual_value || parseFloat(next.annual_value) === 0) {
          next.annual_value = "0.00";
          next.base_service_amount = "0.00";
        }
        if (!next.scope_of_support) {
          next.scope_of_support =
            "1 Year Free Warranty Coverage - Includes 4 Free Quarterly Service Calls (Q1, Q2, Q3, Q4).";
        }
      }

      if (name === "linked_service" && value) {
        const matched = customerServices.find((s) => String(s.id) === String(value));
        if (matched) {
          if (matched.product_name && !next.product) next.product = matched.product_name;
          if (matched.description || matched.title) {
            next.default_work_description = matched.description || matched.title;
          }
          const cust = matched.customer_details;
          if (cust) {
            if (cust.phone || cust.contact_number) {
              next.default_customer_contact = cust.phone || cust.contact_number;
            }
            if (cust.address) next.default_customer_address = cust.address;
            if (cust.gps_location) next.default_gps_location = cust.gps_location;
          }
        }
      }

      return next;
    });
  };

  const handleCustomerChange = (val, opt) => {
    const matchedCust = opt?.raw || customers.find((c) => String(c.id) === String(val));
    if (opt?.raw) {
      setCustomers((prev) =>
        prev.some((c) => String(c.id) === String(opt.raw.id)) ? prev : [opt.raw, ...prev]
      );
    }

    setFormData((prev) => {
      const next = { ...prev, customer: val || "", linked_service: "" };
      if (matchedCust) {
        next.default_customer_contact =
          matchedCust.contact_number || matchedCust.phone || matchedCust.poc_contact_number || "";
        next.default_customer_address = matchedCust.address || matchedCust.site_address || "";
        next.default_gps_location = matchedCust.gps_location || "";
        if (matchedCust.site_address || matchedCust.address) {
          next.site_address = matchedCust.site_address || matchedCust.address;
        }
        if (matchedCust.gst) {
          const cleanGst = matchedCust.gst.toUpperCase().trim();
          next.gst_number = cleanGst;
          const code = getStateCodeFromGST(cleanGst);
          if (code && /^\d{2}$/.test(code)) {
            next.state_code = code;
          }
        }
      }
      return next;
    });
  };

  const validate = () => {
    if (!formData.customer) {
      Swal.fire({ icon: "warning", title: "Select Customer", text: "Please select a customer." });
      return false;
    }
    if (!formData.product.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Missing Product",
        text: "Please enter the Product / Equipment name.",
      });
      return false;
    }
    const baseFieldValue =
      formData.amc_type === "comprehensive" ? formData.base_service_amount : formData.annual_value;
    if (
      baseFieldValue === "" ||
      baseFieldValue === null ||
      baseFieldValue === undefined ||
      Number.isNaN(parseFloat(baseFieldValue)) ||
      parseFloat(baseFieldValue) < 0
    ) {
      Swal.fire({
        icon: "warning",
        title: "Invalid Value",
        text:
          formData.amc_type === "comprehensive"
            ? "Please enter a valid Base AMC Service Charge (₹)."
            : "Please enter a valid Annual Value (₹).",
      });
      return false;
    }
    if (formData.amc_type === "comprehensive") {
      for (let i = 0; i < coveredParts.length; i++) {
        const p = coveredParts[i];
        const name = (p.part_name || "").trim();
        const qty = parseFloat(p.quantity);
        const price = parseFloat(p.unit_price);
        if (!name && (price > 0 || (p.inventory_product && p.inventory_product !== ""))) {
          Swal.fire({
            icon: "warning",
            title: "Missing Part Name",
            text: `Please enter a name for covered part row #${i + 1}.`,
          });
          return false;
        }
        if (name) {
          if (Number.isNaN(qty) || qty <= 0) {
            Swal.fire({
              icon: "warning",
              title: "Invalid Quantity",
              text: `Quantity for "${name}" must be greater than 0.`,
            });
            return false;
          }
          if (Number.isNaN(price) || price < 0) {
            Swal.fire({
              icon: "warning",
              title: "Invalid Unit Price",
              text: `Unit price for "${name}" cannot be negative.`,
            });
            return false;
          }
        }
      }
    }
    if (!formData.start_date || !formData.end_date) {
      Swal.fire({
        icon: "warning",
        title: "Missing Dates",
        text: "Start date and End date are required.",
      });
      return false;
    }
    if (formData.end_date < formData.start_date) {
      Swal.fire({
        icon: "warning",
        title: "Invalid Dates",
        text: "End date cannot be before start date.",
      });
      return false;
    }
    const trimmedGst = (formData.gst_number || "").trim().toUpperCase();
    if (trimmedGst) {
      const check = validateGSTNumber(trimmedGst);
      if (!check.isValid) {
        setShowBillingSection(true);
        Swal.fire({ icon: "warning", title: "Invalid GST Number", text: check.error });
        return false;
      }
    }
    return true;
  };

  const formatBackendErrors = (errorData) => {
    if (typeof errorData === "string") return errorData;
    if (errorData.detail) return errorData.detail;
    if (typeof errorData === "object" && errorData !== null) {
      return Object.entries(errorData)
        .map(([field, msgs]) => {
          const fieldName = field.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
          const message = Array.isArray(msgs) ? msgs.join(", ") : String(msgs);
          return `${fieldName}: ${message}`;
        })
        .join("\n");
    }
    return "An unexpected error occurred.";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const isComp = formData.amc_type === "comprehensive";
      const cleanedParts = isComp
        ? coveredParts
            .filter((p) => (p.part_name || "").trim() !== "")
            .map((p) => ({
              inventory_product: p.inventory_product ? parseInt(p.inventory_product, 10) : null,
              part_name: p.part_name.trim(),
              quantity: Math.round((parseFloat(p.quantity) || 0) * 100) / 100,
              unit_price: Math.round((parseFloat(p.unit_price) || 0) * 100) / 100,
            }))
        : [];
      const baseAmountVal = pricingSummary.baseService;
      const unitsCount = amc?.units_count || 1;
      const annualValueVal = isComp ? pricingSummary.subtotal : baseAmountVal;

      const payload = {
        customer: parseInt(formData.customer, 10),
        linked_service: formData.linked_service ? parseInt(formData.linked_service, 10) : null,
        product: formData.product.trim(),
        project_name: formData.project_name.trim() || null,
        amc_type: formData.amc_type,
        payment_frequency: formData.payment_frequency,
        base_service_amount: baseAmountVal,
        annual_value: annualValueVal,
        covered_parts: cleanedParts,
        start_date: formData.start_date,
        end_date: formData.end_date,
        support_coordinator: formData.support_coordinator
          ? parseInt(formData.support_coordinator, 10)
          : null,
        scope_of_support: formData.scope_of_support || "",
        default_customer_contact: formData.default_customer_contact || null,
        default_customer_address: formData.default_customer_address || null,
        default_gps_location: formData.default_gps_location || null,
        default_work_description: formData.default_work_description || null,
        units_count: unitsCount,
        per_unit_rate: unitsCount > 0 ? Math.round((baseAmountVal / unitsCount) * 100) / 100 : baseAmountVal,
        gst_percent: parseFloat(formData.gst_percent) || 0,
        gst_number: (formData.gst_number || "").trim().toUpperCase() || null,
        state_code: (formData.state_code || "").trim() || null,
        sac_code: (formData.sac_code || "").trim() || "998718",
        site_address: (formData.site_address || "").trim() || null,
        status: formData.status,
      };

      if (!amc && Array.isArray(selectedTerms) && selectedTerms.length > 0) {
        payload.terms_ids = selectedTerms;
      }

      const url = amc
        ? `${baseApi}/api/amc/contracts/${amc.id}/`
        : `${baseApi}/api/amc/contracts/`;
      const method = amc ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        let errorMsg = `Server Error (${res.status})`;
        try {
          const contentType = res.headers.get("content-type") || "";
          if (contentType.includes("application/json")) {
            const errorData = await res.json();
            errorMsg = formatBackendErrors(errorData);
          } else {
            const textData = await res.text();
            const match =
              textData.match(/<title>(.*?)<\/title>/i) || textData.match(/<h1>(.*?)<\/h1>/i);
            if (match && match[1]) {
              errorMsg = match[1].replace(/<[^>]+>/g, "").trim();
            }
          }
        } catch {
          // fallback
        }
        throw new Error(errorMsg);
      }

      Swal.fire({
        icon: "success",
        title: amc ? "Contract Updated" : "Contract Created",
        text: amc ? "AMC contract updated successfully." : "New AMC contract created successfully.",
        timer: 1400,
        showConfirmButton: false,
      });

      onSuccess?.();
      onClose?.();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err.message || "Failed to save AMC contract",
      });
    } finally {
      setLoading(false);
    }
  };

  const billingChip = [
    formData.gst_number ? `GST: ${formData.gst_number}` : null,
    formData.site_address ? "Site address added" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const visitDefaultsChip = [
    formData.linked_service ? "Service linked" : null,
    formData.default_customer_contact ? formData.default_customer_contact : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const customerSelectedLabel = (() => {
    if (selectedCustomerObj) {
      const name = selectedCustomerObj.company_name || selectedCustomerObj.name;
      const phone = selectedCustomerObj.phone || selectedCustomerObj.contact_number;
      return `${name}${phone ? ` (${phone})` : ""}`.trim();
    }
    return formData.customer ? `Customer #${formData.customer}` : "";
  })();

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-[1200] p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose?.();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200/80"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <MdAssignment className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold leading-tight">
                  {amc ? "Edit AMC Contract" : "Create New AMC Contract"}
                </h2>
                {amc?.contract_id && (
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-[11px] font-bold tracking-wide">
                    {amc.contract_id}
                  </span>
                )}
              </div>
              <p className="text-xs text-blue-100 mt-0.5 truncate">
                Set contract plan, customer equipment, schedule &amp; annual pricing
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
          {/* 1. Contract Type Cards */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                1. Choose Contract Type
              </span>
              {formData.amc_type === "warranty" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                  <MdCheckCircle className="w-3.5 h-3.5" /> Free Coverage
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {AMC_TYPES.map((type) => {
                const Icon = type.icon;
                const isActive = formData.amc_type === type.value;
                return (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => updateField("amc_type", type.value)}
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
          </section>

          {/* 2. Customer & Equipment */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
              <MdPerson className="w-4 h-4 text-indigo-600" />
              2. Customer &amp; Equipment Details
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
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
                {selectedCustomerObj && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    {(selectedCustomerObj.contact_number || selectedCustomerObj.phone) && (
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-medium">
                        {selectedCustomerObj.contact_number || selectedCustomerObj.phone}
                      </span>
                    )}
                    {selectedCustomerObj.email && (
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-medium">
                        {selectedCustomerObj.email}
                      </span>
                    )}
                    {(selectedCustomerObj.site_city || selectedCustomerObj.city) && (
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-medium">
                        {selectedCustomerObj.site_city || selectedCustomerObj.city}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="md:col-span-2">
                <ProductSystemSelect
                  required
                  label="Product / Parking System"
                  value={formData.product}
                  onChange={(val) => updateField("product", val)}
                  baseApi={baseApi}
                  token={authToken}
                  placeholder="Select Stack, Puzzle, or other product model..."
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelBaseClass}>Project / Society Name</label>
                <input
                  type="text"
                  value={formData.project_name}
                  onChange={(e) => updateField("project_name", e.target.value)}
                  placeholder="e.g. Tower A Residential (optional)"
                  className={inputBaseClass}
                />
              </div>
            </div>
          </section>

          {/* 3. Schedule & Status */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                <MdCalendarToday className="w-4 h-4 text-indigo-600" />
                3. Contract Period &amp; Schedule
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold">
                <MdInfoOutline className="w-3.5 h-3.5" /> 1 Year · {pricingSummary.visits}{" "}
                {pricingSummary.visits === 1 ? "visit" : "visits"}/year
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={labelBaseClass}>
                  Start Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.start_date}
                  onChange={(e) => updateField("start_date", e.target.value)}
                  className={inputBaseClass}
                />
              </div>

              <div>
                <label className={labelBaseClass}>
                  End Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  min={formData.start_date || undefined}
                  value={formData.end_date}
                  onChange={(e) => updateField("end_date", e.target.value)}
                  className={inputBaseClass}
                />
              </div>

              <div>
                <label className={labelBaseClass}>
                  Payment Frequency <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.payment_frequency}
                  onChange={(e) => updateField("payment_frequency", e.target.value)}
                  className={inputBaseClass}
                >
                  {PAYMENT_FREQUENCY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} ({opt.visits} visit{opt.visits > 1 ? "s" : ""})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelBaseClass}>
                  Status <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => updateField("status", e.target.value)}
                  className={inputBaseClass}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* 4. Pricing & Live Summary */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                <MdCurrencyRupee className="w-4 h-4 text-emerald-600" />
                {formData.amc_type === "comprehensive"
                  ? "4. Pricing, Covered Parts & GST Calculation"
                  : "4. Pricing & GST Calculation"}
              </div>
              {formData.amc_type === "non_comprehensive" && (
                <span className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                  Spare parts are billed separately when used
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelBaseClass}>
                  {formData.amc_type === "comprehensive"
                    ? "Base AMC Service Charge (₹)"
                    : "Annual Value / AMC Amount (₹)"}{" "}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={
                    formData.amc_type === "comprehensive"
                      ? formData.base_service_amount
                      : formData.annual_value
                  }
                  onChange={(e) =>
                    updateField(
                      formData.amc_type === "comprehensive" ? "base_service_amount" : "annual_value",
                      e.target.value
                    )
                  }
                  placeholder="e.g. 25000"
                  className={`${inputBaseClass} font-semibold text-slate-900`}
                />
              </div>

              <div>
                <label className={labelBaseClass}>GST %</label>
                <select
                  value={formData.gst_percent}
                  onChange={(e) => updateField("gst_percent", e.target.value)}
                  className={inputBaseClass}
                >
                  {GST_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Comprehensive AMC: Covered Spare Parts Section */}
            {formData.amc_type === "comprehensive" && (
              <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <MdInventory2 className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span className="text-xs font-bold text-indigo-900 uppercase tracking-wide">
                      Covered Spare Parts (Included)
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-indigo-200 text-[11px] font-bold text-indigo-700">
                      {coveredParts.length} {coveredParts.length === 1 ? "part" : "parts"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {inventoryProducts.length > 0 && (
                      <select
                        value={selectedInventoryId}
                        onChange={(e) => handleAddInventoryPart(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 max-w-[230px]"
                      >
                        <option value="">+ Pick from Inventory...</option>
                        {inventoryProducts.map((inv) => {
                          const pVal =
                            parseFloat(inv.selling_price) > 0
                              ? parseFloat(inv.selling_price)
                              : parseFloat(inv.cost_price) || 0;
                          return (
                            <option key={inv.id} value={inv.id}>
                              {inv.name} ({inv.sku}) — ₹{formatINR(pVal)}
                            </option>
                          );
                        })}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={handleAddCustomPart}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-2xs"
                    >
                      <MdAdd className="w-4 h-4" /> Add Custom Part
                    </button>
                  </div>
                </div>

                {coveredParts.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-indigo-200 bg-white/80 px-4 py-4 text-center text-xs text-slate-500">
                    No spare parts added yet. Pick a part from inventory or click{" "}
                    <strong className="text-indigo-700">Add Custom Part</strong> to include parts &amp;
                    their prices in this Comprehensive AMC.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-indigo-100 bg-white">
                    <table className="w-full text-left text-xs min-w-[540px]">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                        <tr>
                          <th className="px-3 py-2 w-[42%]">Part Name</th>
                          <th className="px-3 py-2 w-[14%]">Qty</th>
                          <th className="px-3 py-2 w-[20%]">Unit Price (₹)</th>
                          <th className="px-3 py-2 w-[18%] text-right">Line Total (₹)</th>
                          <th className="px-2 py-2 w-[6%] text-center"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {coveredParts.map((row) => {
                          const qtyNum = Math.max(0, parseFloat(row.quantity) || 0);
                          const priceNum = Math.max(0, parseFloat(row.unit_price) || 0);
                          const lineTotal = Math.round(qtyNum * priceNum * 100) / 100;
                          return (
                            <tr key={row.rowId} className="hover:bg-slate-50/70">
                              <td className="px-2.5 py-2">
                                <input
                                  type="text"
                                  value={row.part_name}
                                  onChange={(e) =>
                                    handlePartChange(row.rowId, "part_name", e.target.value)
                                  }
                                  placeholder="e.g. Limit Switch / Hydraulic Oil"
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                                />
                              </td>
                              <td className="px-2.5 py-2">
                                <input
                                  type="number"
                                  min="0.01"
                                  step="any"
                                  value={row.quantity}
                                  onChange={(e) =>
                                    handlePartChange(row.rowId, "quantity", e.target.value)
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                                />
                              </td>
                              <td className="px-2.5 py-2">
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={row.unit_price}
                                  onChange={(e) =>
                                    handlePartChange(row.rowId, "unit_price", e.target.value)
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                                />
                              </td>
                              <td className="px-3 py-2 text-right font-bold text-slate-800 whitespace-nowrap">
                                ₹ {formatINR(lineTotal)}
                              </td>
                              <td className="px-2 py-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemovePart(row.rowId)}
                                  title="Remove part"
                                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                                >
                                  <MdDelete className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot className="bg-indigo-50/60 border-t border-indigo-100">
                        <tr>
                          <td colSpan={3} className="px-3 py-2 text-right font-bold text-indigo-900">
                            Total Covered Parts Cost
                          </td>
                          <td className="px-3 py-2 text-right font-extrabold text-indigo-900 whitespace-nowrap">
                            ₹ {formatINR(pricingSummary.partsTotal)}
                          </td>
                          <td></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}

                <p className="text-[11px] text-indigo-800/80">
                  Note: Covered parts are added to the annual contract total for pricing &amp; agreement PDF. Warehouse stock is not deducted when creating the contract.
                </p>
              </div>
            )}

            {/* Live Billing Summary Card */}
            {formData.amc_type === "warranty" && pricingSummary.grandTotal === 0 ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 text-emerald-800 text-sm font-semibold">
                  <MdVerified className="w-5 h-5 text-emerald-600 shrink-0" />
                  1 Year Free Warranty — 4 Quarterly Service Visits Included
                </div>
                <span className="text-base font-extrabold text-emerald-700">₹ 0.00</span>
              </div>
            ) : pricingSummary.isComp ? (
              <div className="rounded-xl bg-gradient-to-r from-slate-50 to-indigo-50/70 border border-indigo-100 p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div>
                  <div className="text-xs text-slate-500 font-medium">Base Service</div>
                  <div className="text-sm font-bold text-slate-800 mt-0.5">
                    ₹ {formatINR(pricingSummary.baseService)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-medium">
                    Covered Parts ({pricingSummary.partsCount})
                  </div>
                  <div className="text-sm font-bold text-indigo-700 mt-0.5">
                    ₹ {formatINR(pricingSummary.partsTotal)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-medium">Sub Total</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    ₹ {formatINR(pricingSummary.subtotal)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-medium">
                    GST ({pricingSummary.gstPct}%)
                  </div>
                  <div className="text-sm font-bold text-slate-800 mt-0.5">
                    ₹ {formatINR(pricingSummary.gstAmount)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-medium">
                    Est. Per Visit ({pricingSummary.visits}/yr)
                  </div>
                  <div className="text-sm font-bold text-indigo-700 mt-0.5">
                    ₹ {formatINR(pricingSummary.perVisit)}
                  </div>
                </div>
                <div className="sm:text-right">
                  <div className="text-xs text-indigo-600 font-bold uppercase tracking-wide">
                    Grand Total
                  </div>
                  <div className="text-lg font-extrabold text-indigo-900 mt-0.5">
                    ₹ {formatINR(pricingSummary.grandTotal)}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-gradient-to-r from-slate-50 to-indigo-50/70 border border-indigo-100 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <div className="text-xs text-slate-500 font-medium">Sub Total</div>
                  <div className="text-sm font-bold text-slate-800 mt-0.5">
                    ₹ {formatINR(pricingSummary.subtotal)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-medium">
                    GST ({pricingSummary.gstPct}%)
                  </div>
                  <div className="text-sm font-bold text-slate-800 mt-0.5">
                    ₹ {formatINR(pricingSummary.gstAmount)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-medium">
                    Est. Per Visit ({pricingSummary.visits}/yr)
                  </div>
                  <div className="text-sm font-bold text-indigo-700 mt-0.5">
                    ₹ {formatINR(pricingSummary.perVisit)}
                  </div>
                </div>
                <div className="sm:text-right">
                  <div className="text-xs text-indigo-600 font-bold uppercase tracking-wide">
                    Grand Total
                  </div>
                  <div className="text-lg font-extrabold text-indigo-900 mt-0.5">
                    ₹ {formatINR(pricingSummary.grandTotal)}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 5. Collapsible Site, Billing & Scope */}
          <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => setShowBillingSection((p) => !p)}
              className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <MdReceiptLong className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Site, Tax &amp; Support Details
                </span>
                <span className="text-xs text-slate-400 font-normal hidden sm:inline">
                  (optional)
                </span>
                {!showBillingSection && billingChip && (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-medium truncate">
                    {billingChip}
                  </span>
                )}
              </div>
              {showBillingSection ? (
                <MdExpandLess className="w-5 h-5 text-slate-400 shrink-0" />
              ) : (
                <MdExpandMore className="w-5 h-5 text-slate-400 shrink-0" />
              )}
            </button>

            {showBillingSection && (
              <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-100 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelBaseClass}>Customer GST Number</label>
                    <input
                      type="text"
                      maxLength={15}
                      value={formData.gst_number}
                      onChange={(e) => {
                        const val = e.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9]/g, "")
                          .slice(0, 15);
                        const extracted = getStateCodeFromGST(val);
                        setFormData((prev) => ({
                          ...prev,
                          gst_number: val,
                          state_code:
                            extracted && /^\d{2}$/.test(extracted) ? extracted : prev.state_code,
                        }));
                      }}
                      placeholder="e.g. 27AAAAA0000A1Z5"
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
                      value={formData.state_code}
                      onChange={(e) =>
                        updateField(
                          "state_code",
                          e.target.value.replace(/[^0-9A-Za-z]/g, "").toUpperCase()
                        )
                      }
                      placeholder="e.g. 27"
                      className={inputBaseClass}
                    />
                  </div>

                  <div>
                    <label className={labelBaseClass}>SAC Code</label>
                    <input
                      type="text"
                      maxLength={20}
                      value={formData.sac_code}
                      onChange={(e) =>
                        updateField("sac_code", e.target.value.replace(/\s/g, "").toUpperCase())
                      }
                      placeholder="998718"
                      className={inputBaseClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelBaseClass}>Site Address (for Agreement PDF)</label>
                    <input
                      type="text"
                      value={formData.site_address}
                      onChange={(e) => updateField("site_address", e.target.value)}
                      placeholder="Site / Society full address..."
                      className={inputBaseClass}
                    />
                  </div>

                  <div>
                    <label className={labelBaseClass}>Support Coordinator</label>
                    <select
                      value={formData.support_coordinator}
                      onChange={(e) => updateField("support_coordinator", e.target.value)}
                      className={inputBaseClass}
                    >
                      <option value="">-- Select coordinator (optional) --</option>
                      {coordinators.map((u) => (
                        <option key={u.pk || u.id} value={u.pk || u.id}>
                          {u.full_name || u.username || u.email}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className={labelBaseClass}>Scope of Support</label>
                  <textarea
                    rows={2}
                    value={formData.scope_of_support}
                    onChange={(e) => updateField("scope_of_support", e.target.value)}
                    placeholder="Briefly list services or equipment covered under this AMC..."
                    className={`${inputBaseClass} resize-none`}
                  />
                </div>
              </div>
            )}
          </section>

          {/* 6. Collapsible Visit Defaults & Linked Service Call */}
          <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => setShowVisitDefaults((p) => !p)}
              className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <MdLocationOn className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Visit Defaults &amp; Linked Service Call
                </span>
                <span className="text-xs text-slate-400 font-normal hidden sm:inline">
                  (optional)
                </span>
                {!showVisitDefaults && visitDefaultsChip && (
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium truncate">
                    {visitDefaultsChip}
                  </span>
                )}
              </div>
              {showVisitDefaults ? (
                <MdExpandLess className="w-5 h-5 text-slate-400 shrink-0" />
              ) : (
                <MdExpandMore className="w-5 h-5 text-slate-400 shrink-0" />
              )}
            </button>

            {showVisitDefaults && (
              <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-100 space-y-4">
                <div>
                  <label className={labelBaseClass}>
                    <span className="inline-flex items-center gap-1.5">
                      <MdSupportAgent className="w-4 h-4 text-indigo-500" />
                      Linked Service Call
                    </span>
                  </label>
                  <select
                    value={formData.linked_service}
                    onChange={(e) => updateField("linked_service", e.target.value)}
                    disabled={!formData.customer}
                    className={`${inputBaseClass} disabled:opacity-60`}
                  >
                    <option value="">
                      {formData.customer
                        ? "-- None / No Linked Service Call --"
                        : "-- Select a customer first --"}
                    </option>
                    {filteredServices.map((s) => (
                      <option key={s.id} value={s.id}>
                        {`${s.service_id || ""} - ${s.title || ""} ${
                          s.product_name ? `(${s.product_name})` : ""
                        }`.trim()}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelBaseClass}>Default Contact Number</label>
                    <input
                      type="text"
                      value={formData.default_customer_contact}
                      onChange={(e) => updateField("default_customer_contact", e.target.value)}
                      placeholder="Phone number for service visits"
                      className={inputBaseClass}
                    />
                  </div>
                  <div>
                    <label className={labelBaseClass}>Default GPS Location URL</label>
                    <input
                      type="text"
                      value={formData.default_gps_location}
                      onChange={(e) => updateField("default_gps_location", e.target.value)}
                      placeholder="Google Maps link..."
                      className={inputBaseClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelBaseClass}>Default Service Address</label>
                  <textarea
                    rows={2}
                    value={formData.default_customer_address}
                    onChange={(e) => updateField("default_customer_address", e.target.value)}
                    placeholder="Full address used on generated service visits..."
                    className={`${inputBaseClass} resize-none`}
                  />
                </div>

                <div>
                  <label className={labelBaseClass}>Default Work Description</label>
                  <textarea
                    rows={2}
                    value={formData.default_work_description}
                    onChange={(e) => updateField("default_work_description", e.target.value)}
                    placeholder="Default checklist / instructions for field technicians..."
                    className={`${inputBaseClass} resize-none`}
                  />
                </div>
              </div>
            )}
          </section>

          {/* 7. Terms & Conditions */}
          <AmcTermsSelector
            amcId={amc?.id || null}
            amcType={formData.amc_type}
            selectedTerms={selectedTerms}
            setSelectedTerms={setSelectedTerms}
            baseApi={baseApi}
            token={authToken}
          />
        </div>

        {/* Sticky Footer */}
        <div className="bg-white border-t border-slate-200 px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-600 flex-wrap">
            <span className="font-semibold text-slate-800 capitalize">
              {formData.payment_frequency.replace("_", " ")}
            </span>
            <span className="text-slate-300">•</span>
            <span>
              Total:{" "}
              <strong className="text-indigo-700 text-sm">
                ₹ {formatINR(pricingSummary.grandTotal)}
              </strong>
            </span>
            {pricingSummary.gstPct > 0 && (
              <span className="text-slate-400">(incl. {pricingSummary.gstPct}% GST)</span>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-semibold text-sm transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-500/20 transition disabled:opacity-60 inline-flex items-center justify-center gap-2 min-w-[148px]"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Saving...
                </>
              ) : amc ? (
                "Update Contract"
              ) : (
                "Create Contract"
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
