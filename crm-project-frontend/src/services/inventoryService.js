// inventoryService.js - Database-backed Inventory ERP Service (Django REST API)
import axios from "axios";

const BASE_API = import.meta.env.VITE_BASE_API_URL || "http://localhost:8000";
const INV_API = `${BASE_API.replace(/\/$/, "")}/api/inventory`;

const api = axios.create({
  baseURL: INV_API,
  headers: { "Content-Type": "application/json" }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function unwrapList(res) {
  const data = res?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

function toIdOrNull(val) {
  if (val === "" || val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function toDateOrNull(val) {
  if (!val || typeof val !== "string" || !val.trim()) return null;
  return val.trim();
}

/* ── Status & Priority Maps ── */
const MR_STATUS_TO_UI = {
  draft: "Draft",
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  fulfilled: "Fulfilled"
};
const MR_STATUS_TO_API = {
  Draft: "draft",
  Pending: "pending",
  Approved: "approved",
  Rejected: "rejected",
  Fulfilled: "fulfilled"
};

const MR_PRIORITY_TO_UI = {
  low: "Low",
  medium: "Medium",
  normal: "Normal",
  high: "High",
  urgent: "Urgent"
};

const PO_STATUS_TO_UI = {
  draft: "Draft",
  sent: "Sent to Vendor",
  partially_received: "Partially Received",
  completed: "Completed",
  cancelled: "Cancelled"
};
const PO_STATUS_TO_API = {
  Draft: "draft",
  "Sent to Vendor": "sent",
  "Partially Received": "partially_received",
  Completed: "completed",
  Cancelled: "cancelled"
};

/* ── Model Normalizers (API -> Frontend UI Shape) ── */
function mapCategory(c) {
  return {
    id: c.id,
    name: c.name,
    code: c.code,
    description: c.description || "",
    status: c.is_active === false ? "Inactive" : "Active",
    subcategoriesCount: c.subcategories_count || 0
  };
}

function mapSubCategory(s) {
  return {
    id: s.id,
    name: s.name,
    code: s.code,
    categoryId: s.category,
    categoryName: s.category_name || "",
    description: s.description || "",
    status: s.is_active === false ? "Inactive" : "Active"
  };
}

function mapBrand(b) {
  return {
    id: b.id,
    name: b.name,
    code: b.code || "",
    country: b.country || "India",
    website: b.website || "",
    status: b.is_active === false ? "Inactive" : "Active"
  };
}

function mapUOM(u) {
  return {
    id: u.id,
    name: u.name,
    code: u.code,
    precision: u.precision ?? 0,
    status: u.is_active === false ? "Inactive" : "Active"
  };
}

function mapWarehouse(w) {
  return {
    id: w.id,
    name: w.name,
    code: w.code,
    address: w.address || "",
    city: w.city || "",
    state: w.state || "Maharashtra",
    manager: w.manager_name || "",
    phone: w.manager_phone || "",
    isPrimary: Boolean(w.is_primary),
    status: w.is_active === false ? "Inactive" : "Active"
  };
}

function mapProduct(p) {
  const stocks = {};
  const reserved = {};
  (p.warehouse_stocks || []).forEach((ws) => {
    stocks[ws.warehouse] = Number(ws.on_hand_quantity) || 0;
    reserved[ws.warehouse] = Number(ws.allocated_quantity) || 0;
  });

  return {
    id: p.id,
    sku: p.sku,
    name: p.name,
    itemType: p.item_type || "component",
    categoryId: p.category,
    category: p.category_name || "",
    subCategoryId: p.sub_category,
    subCategory: p.sub_category_name || "",
    brandId: p.brand,
    brand: p.brand_name || "",
    uomId: p.uom,
    uom: p.uom_code || "PCS",
    costPrice: Number(p.cost_price) || 0,
    sellingPrice: Number(p.selling_price) || 0,
    gstRate: Number(p.gst_rate ?? 18),
    minStock: Number(p.min_stock_level) || 5,
    reorderQty: Number(p.reorder_quantity) || 10,
    hsnCode: p.hsn_code || "",
    barcode: p.barcode || "",
    description: p.description || "",
    stocks,
    reserved,
    warehouseStocks: p.warehouse_stocks || [],
    priceRevisions: p.price_revisions || [],
    status: p.is_active === false ? "Inactive" : "Active"
  };
}

function mapVendor(v) {
  return {
    id: v.id,
    name: v.name,
    code: v.code,
    gstin: v.gstin || "",
    pan: v.pan || "",
    contactPerson: v.contact_person || "",
    email: v.email || "",
    phone: v.phone || "",
    address: v.address || "",
    city: v.city || "",
    state: v.state || "Maharashtra",
    paymentTerms: v.payment_terms || "Net 30 Days",
    creditDays: Number(v.credit_days ?? 30),
    rating: Number(v.rating ?? 4.5),
    status: v.is_active === false ? "Inactive" : "Active"
  };
}

function mapRequisition(mr) {
  return {
    id: mr.id,
    mrNumber: mr.mr_number,
    requestedBy: mr.requested_by,
    departmentProject: mr.department_project || [mr.department, mr.project, mr.site].filter(Boolean).join(" / "),
    department: mr.department || "",
    project: mr.project || "",
    site: mr.site || "",
    warehouseId: mr.warehouse || "",
    warehouseName: mr.warehouse_name || "",
    requestDate: mr.request_date || "",
    requiredDate: mr.required_date || "",
    priority: MR_PRIORITY_TO_UI[mr.priority] || mr.priority || "Medium",
    status: MR_STATUS_TO_UI[mr.status] || mr.status || "Pending",
    totalValue: Number(mr.total_value) || 0,
    purpose: mr.purpose || "",
    items: (mr.items || []).map((it) => ({
      id: it.id,
      product: it.product,
      sku: it.product_sku || "",
      name: it.product_name || "",
      uom: it.uom || "NOS",
      qty: Number(it.quantity) || 0,
      rate: Number(it.rate) || 0,
      value: Number(it.value) || 0,
      notes: it.notes || ""
    }))
  };
}

function mapPurchaseOrder(po) {
  return {
    id: po.id,
    poNumber: po.po_number,
    vendorId: po.vendor || "",
    vendorName: po.vendor_name || "",
    warehouseId: po.warehouse || "",
    warehouseName: po.warehouse_name || "",
    orderDate: po.order_date || "",
    expectedDate: po.expected_delivery_date || "",
    referenceProject: po.reference_project || "",
    status: PO_STATUS_TO_UI[po.status] || po.status || "Sent to Vendor",
    subtotal: Number(po.subtotal) || 0,
    cgst: Number(po.cgst_amount) || 0,
    sgst: Number(po.sgst_amount) || 0,
    tax: Number(po.tax_amount) || 0,
    total: Number(po.total_amount) || 0,
    notes: po.notes || "",
    items: (po.items || []).map((it) => ({
      id: it.id,
      product: it.product,
      sku: it.product_sku || "",
      name: it.product_name || "",
      uom: it.uom || "NOS",
      orderedQty: Number(it.ordered_quantity) || 0,
      receivedQty: Number(it.received_quantity) || 0,
      unitPrice: Number(it.unit_price) || 0,
      discountPercent: Number(it.discount_percent) || 0,
      taxableAmount: Number(it.taxable_amount) || 0,
      taxRate: Number(it.tax_rate ?? 18),
      gstAmount: Number(it.gst_amount) || 0,
      lineTotal: Number(it.total_price) || 0
    }))
  };
}

function mapGRN(g) {
  return {
    id: g.id,
    grnNumber: g.grn_number,
    po: g.po || null,
    poNumber: g.po_number || "",
    vendor: g.vendor || null,
    vendorName: g.vendor_name || "",
    warehouseId: g.warehouse || "",
    warehouseName: g.warehouse_name || "",
    receivedDate: g.received_date || "",
    challanNo: g.invoice_challan_no || "",
    invoiceDate: g.invoice_date || "",
    receivedBy: g.received_by || "",
    notes: g.notes || "",
    totalValue: Number(g.total_value) || 0,
    stockPosted: Boolean(g.stock_posted),
    status: g.status === "draft" ? "Draft" : "Verified & Stored",
    items: (g.items || []).map((it) => ({
      id: it.id,
      product: it.product,
      sku: it.product_sku || "",
      name: it.product_name || "",
      uom: it.uom || "NOS",
      poQty: Number(it.po_quantity) || 0,
      receivedQty: Number(it.received_quantity) || 0,
      acceptedQty: Number(it.accepted_quantity) || 0,
      rejectedQty: Number(it.rejected_quantity) || 0,
      rate: Number(it.rate) || 0,
      amount: Number(it.amount) || 0,
      remarks: it.remarks || ""
    }))
  };
}

function mapMTN(m) {
  return {
    id: m.id,
    mtnNumber: m.mtn_number,
    date: m.date || "",
    sourceWarehouseId: m.source_warehouse,
    sourceWarehouse: m.source_warehouse_name || "",
    destinationWarehouseId: m.destination_warehouse,
    destinationWarehouse: m.destination_warehouse_name || "",
    issuedTo: m.issued_to || "",
    department: m.department || "",
    project: m.project || "",
    site: m.site || "",
    referenceDoc: m.reference_doc || "",
    purpose: m.purpose || "",
    approvedBy: m.approved_by || "",
    transferType: m.transfer_type || "mtn",
    totalValue: Number(m.total_value) || 0,
    stockPosted: Boolean(m.stock_posted),
    status: m.status === "draft" ? "Draft" : m.status === "in_transit" ? "In Transit" : m.status,
    notes: m.notes || "",
    items: (m.items || []).map((it) => ({
      id: it.id,
      product: it.product,
      sku: it.product_sku || "",
      name: it.product_name || "",
      uom: it.uom || "NOS",
      qty: Number(it.quantity) || 0,
      rate: Number(it.rate) || 0,
      value: Number(it.value) || 0
    }))
  };
}

function mapDC(d) {
  return {
    id: d.id,
    dcNumber: d.dc_number,
    dispatchDate: d.dispatch_date || "",
    customerName: d.customer_name || "",
    siteName: d.site_name || "",
    dispatchWarehouseId: d.dispatch_warehouse,
    dispatchWarehouse: d.dispatch_warehouse_name || "",
    vehicleNumber: d.vehicle_number || "",
    transporter: d.transporter || "",
    totalValue: Number(d.total_value) || 0,
    stockPosted: Boolean(d.stock_posted),
    status: d.status === "draft" ? "Draft" : d.status === "dispatched" ? "Dispatched" : d.status,
    notes: d.notes || "",
    items: (d.items || []).map((it) => ({
      id: it.id,
      product: it.product,
      sku: it.product_sku || "",
      name: it.product_name || "",
      uom: it.uom || "NOS",
      qty: Number(it.quantity) || 0,
      rate: Number(it.rate) || 0,
      value: Number(it.value) || 0
    }))
  };
}

function mapMaterialReturn(r) {
  return {
    id: r.id,
    returnNumber: r.return_number,
    returnDate: r.return_date || "",
    sourceDescription: r.source_description || "",
    receivingWarehouseId: r.receiving_warehouse,
    receivingWarehouse: r.receiving_warehouse_name || "",
    reason: r.reason || "",
    totalValue: Number(r.total_value) || 0,
    stockPosted: Boolean(r.stock_posted),
    status: r.status === "draft" ? "Draft" : r.status === "received" ? "Restocked" : r.status,
    notes: r.notes || "",
    items: (r.items || []).map((it) => ({
      id: it.id,
      product: it.product,
      sku: it.product_sku || "",
      name: it.product_name || "",
      uom: it.uom || "NOS",
      qty: Number(it.quantity) || 0,
      rate: Number(it.rate) || 0,
      value: Number(it.value) || 0
    }))
  };
}

function mapStockAdjustment(a) {
  return {
    id: a.id,
    adjNumber: a.adjustment_number,
    warehouseId: a.warehouse,
    warehouseName: a.warehouse_name || "",
    date: a.date || "",
    adjustmentType: a.adjustment_type || "Physical Audit Reconciliation",
    reason: a.reason || "",
    adjustedBy: a.adjusted_by || "",
    totalValue: Number(a.total_value) || 0,
    items: (a.items || []).map((it) => ({
      id: it.id,
      product: it.product,
      sku: it.product_sku || "",
      name: it.product_name || "",
      uom: it.uom || "NOS",
      systemQty: Number(it.system_quantity) || 0,
      physicalQty: Number(it.physical_quantity) || 0,
      diff: Number(it.difference_quantity) || 0,
      rate: Number(it.rate) || 0,
      value: Number(it.value) || 0,
      reason: it.reason || ""
    }))
  };
}

function mapBOM(b) {
  return {
    id: b.id,
    bomNumber: b.bom_number,
    finishedProductId: b.finished_product,
    finishedProductSku: b.finished_product_sku || "",
    finishedProductName: b.finished_product_name || "",
    category: b.category || "",
    name: b.name,
    version: b.version || "V1",
    laborCost: Number(b.labor_cost) || 0,
    status: b.status || "Active",
    notes: b.notes || "",
    createdAt: b.created_at ? String(b.created_at).split("T")[0] : "",
    updatedAt: b.updated_at ? String(b.updated_at).split("T")[0] : "",
    versions: Array.isArray(b.versions_json) ? b.versions_json : [],
    components: (b.components || []).map((c) => ({
      id: c.id,
      componentProduct: c.component_product,
      sku: c.component_sku || "",
      name: c.component_name || "",
      qty: Number(c.required_quantity) || 0,
      uom: c.uom_code || "PCS",
      unitCost: Number(c.unit_cost) || 0,
      notes: c.notes || ""
    }))
  };
}

async function resolveWarehouseId(idOrName) {
  const numId = toIdOrNull(idOrName);
  if (numId) return numId;
  const warehouses = await InventoryService.getWarehouses();
  if (typeof idOrName === "string" && idOrName.trim()) {
    const found = warehouses.find((w) => w.name === idOrName.trim());
    if (found) return found.id;
  }
  return warehouses[0]?.id || null;
}

export function formatInventoryApiError(err, fallback = "Operation failed.") {
  const data = err?.response?.data;
  if (data && typeof data === "object") {
    const formatted = Object.entries(data)
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : String(v)}`)
      .join(" | ");
    if (formatted) return formatted;
  }
  if (typeof data === "string") {
    if (data.includes("<html") || data.includes("<!DOCTYPE")) {
      const excMatch = data.match(/class="exception_value"[^>]*>([\s\S]*?)<\/pre>/i);
      const titleMatch = data.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const extracted = (excMatch?.[1] || titleMatch?.[1] || "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (extracted) return extracted;
      return `Server error (${err?.response?.status || 500}). Please check backend migrations.`;
    }
    return data.slice(0, 300);
  }
  return err?.message || fallback;
}

export const InventoryService = {
  // ── Masters: Categories ──
  getCategories: async () => {
    const res = await api.get("/categories/");
    return unwrapList(res).map(mapCategory);
  },
  saveCategory: async (cat) => {
    const cleanName = String(cat.name || "").trim();
    const cleanCode = (
      String(cat.code || "").trim() ||
      cleanName.replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 20)
    ).toUpperCase();
    const payload = {
      name: cleanName,
      code: cleanCode,
      description: String(cat.description || "").trim(),
      is_active: cat.status !== "Inactive"
    };
    if (cat.id) {
      await api.patch(`/categories/${cat.id}/`, payload);
    } else {
      await api.post("/categories/", payload);
    }
    return InventoryService.getCategories();
  },
  deleteCategory: async (id) => {
    await api.delete(`/categories/${id}/`);
    return InventoryService.getCategories();
  },

  // ── Masters: Subcategories ──
  getSubCategories: async () => {
    const res = await api.get("/sub-categories/");
    return unwrapList(res).map(mapSubCategory);
  },
  saveSubCategory: async (sub) => {
    const cleanName = String(sub.name || "").trim();
    const cleanCode = (
      String(sub.code || "").trim() ||
      cleanName.replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 20)
    ).toUpperCase();
    const payload = {
      category: toIdOrNull(sub.categoryId ?? sub.category),
      name: cleanName,
      code: cleanCode,
      description: String(sub.description || "").trim(),
      is_active: sub.status !== "Inactive"
    };
    if (sub.id) {
      await api.patch(`/sub-categories/${sub.id}/`, payload);
    } else {
      await api.post("/sub-categories/", payload);
    }
    return InventoryService.getSubCategories();
  },
  deleteSubCategory: async (id) => {
    await api.delete(`/sub-categories/${id}/`);
    return InventoryService.getSubCategories();
  },

  // ── Masters: Brands ──
  getBrands: async () => {
    const res = await api.get("/brands/");
    return unwrapList(res).map(mapBrand);
  },
  saveBrand: async (b) => {
    const payload = {
      name: String(b.name || "").trim(),
      code: String(b.code || "").trim().toUpperCase(),
      country: String(b.country || "India").trim(),
      website: String(b.website || "").trim(),
      is_active: b.status !== "Inactive"
    };
    if (b.id) {
      await api.patch(`/brands/${b.id}/`, payload);
    } else {
      await api.post("/brands/", payload);
    }
    return InventoryService.getBrands();
  },
  deleteBrand: async (id) => {
    await api.delete(`/brands/${id}/`);
    return InventoryService.getBrands();
  },

  // ── Masters: Units (UOM) ──
  getUOMs: async () => {
    const res = await api.get("/uom/");
    return unwrapList(res).map(mapUOM);
  },
  saveUOM: async (u) => {
    const payload = {
      name: String(u.name || "").trim(),
      code: String(u.code || "").trim().toUpperCase(),
      precision: Number(u.precision) || 0,
      is_active: u.status !== "Inactive"
    };
    if (u.id) {
      await api.patch(`/uom/${u.id}/`, payload);
    } else {
      await api.post("/uom/", payload);
    }
    return InventoryService.getUOMs();
  },
  deleteUOM: async (id) => {
    await api.delete(`/uom/${id}/`);
    return InventoryService.getUOMs();
  },

  // ── Masters: Warehouses ──
  getWarehouses: async () => {
    const res = await api.get("/warehouses/");
    return unwrapList(res).map(mapWarehouse);
  },
  saveWarehouse: async (wh) => {
    const payload = {
      name: String(wh.name || "").trim(),
      code: String(wh.code || "").trim().toUpperCase(),
      address: String(wh.address || "").trim(),
      city: String(wh.city || "").trim(),
      state: String(wh.state || "Maharashtra").trim(),
      manager_name: String(wh.manager || "").trim(),
      manager_phone: String(wh.phone || "").trim(),
      is_primary: Boolean(wh.isPrimary),
      is_active: wh.status !== "Inactive"
    };
    if (wh.id) {
      await api.patch(`/warehouses/${wh.id}/`, payload);
    } else {
      await api.post("/warehouses/", payload);
    }
    return InventoryService.getWarehouses();
  },
  deleteWarehouse: async (id) => {
    await api.delete(`/warehouses/${id}/`);
    return InventoryService.getWarehouses();
  },

  // ── Masters: Products ──
  getProducts: async () => {
    const res = await api.get("/products/");
    return unwrapList(res).map(mapProduct);
  },
  saveProduct: async (prod) => {
    const payload = {
      sku: String(prod.sku || "").trim().toUpperCase(),
      name: String(prod.name || "").trim(),
      item_type: prod.itemType || "component",
      category: toIdOrNull(prod.categoryId),
      sub_category: toIdOrNull(prod.subCategoryId),
      brand: toIdOrNull(prod.brandId),
      uom: toIdOrNull(prod.uomId),
      category_label: prod.category || "",
      sub_category_label: prod.subCategory || "",
      brand_label: prod.brand || "",
      uom_label: prod.uom || "",
      cost_price: Number(prod.costPrice) || 0,
      selling_price: Number(prod.sellingPrice) || 0,
      gst_rate: Number(prod.gstRate ?? 18),
      min_stock_level: Number(prod.minStock) || 5,
      reorder_quantity: Number(prod.reorderQty) || 10,
      hsn_code: String(prod.hsnCode || "").trim(),
      barcode: String(prod.barcode || "").trim(),
      description: String(prod.description || "").trim(),
      is_active: prod.status !== "Inactive"
    };
    if (prod.id) {
      await api.patch(`/products/${prod.id}/`, payload);
    } else {
      await api.post("/products/", payload);
    }
    return InventoryService.getProducts();
  },
  deleteProduct: async (id) => {
    await api.delete(`/products/${id}/`);
    return InventoryService.getProducts();
  },

  // ── Procurement: Vendors ──
  getVendors: async () => {
    const res = await api.get("/vendors/");
    return unwrapList(res).map(mapVendor);
  },
  saveVendor: async (ven) => {
    const payload = {
      name: ven.name,
      code: ven.code,
      gstin: ven.gstin || "",
      pan: ven.pan || "",
      contact_person: ven.contactPerson || "",
      email: ven.email || "",
      phone: ven.phone || "",
      address: ven.address || "",
      city: ven.city || "",
      state: ven.state || "Maharashtra",
      payment_terms: ven.paymentTerms || "Net 30 Days",
      credit_days: Number(ven.creditDays ?? 30),
      rating: Number(ven.rating ?? 4.5),
      is_active: ven.status !== "Inactive"
    };
    if (ven.id) {
      await api.patch(`/vendors/${ven.id}/`, payload);
    } else {
      await api.post("/vendors/", payload);
    }
    return InventoryService.getVendors();
  },
  deleteVendor: async (id) => {
    await api.delete(`/vendors/${id}/`);
    return InventoryService.getVendors();
  },

  // ── Procurement: Material Requisitions ──
  getRequisitions: async () => {
    const res = await api.get("/material-requisitions/");
    return unwrapList(res).map(mapRequisition);
  },
  saveRequisition: async (mr) => {
    const warehouseId = await resolveWarehouseId(mr.warehouseId ?? mr.warehouseName);
    const payload = {
      requested_by: mr.requestedBy || "Store Team",
      department_project:
        mr.departmentProject ||
        [mr.department, mr.project, mr.site].filter(Boolean).join(" / ") ||
        "General",
      department: mr.department || "",
      project: mr.project || "",
      site: mr.site || "",
      warehouse: warehouseId,
      request_date: toDateOrNull(mr.requestDate) || new Date().toISOString().split("T")[0],
      required_date: toDateOrNull(mr.requiredDate),
      priority: String(mr.priority || "medium").toLowerCase(),
      status: MR_STATUS_TO_API[mr.status] || String(mr.status || "pending").toLowerCase(),
      total_value: Number(mr.totalValue) || 0,
      purpose: mr.purpose || "",
      items_payload: (mr.items || []).map((it) => {
        const qty = Number(it.qty ?? it.quantity ?? 1);
        const rate = Number(it.rate ?? 0);
        return {
          product: toIdOrNull(it.product),
          sku: it.sku,
          uom: it.uom || "NOS",
          quantity: qty,
          rate,
          value: Number(it.value ?? (qty * rate)),
          notes: it.notes || ""
        };
      })
    };
    if (mr.id) {
      await api.patch(`/material-requisitions/${mr.id}/`, payload);
    } else {
      await api.post("/material-requisitions/", payload);
    }
    return InventoryService.getRequisitions();
  },
  updateRequisitionStatus: async (id, status) => {
    await api.patch(`/material-requisitions/${id}/`, {
      status: MR_STATUS_TO_API[status] || String(status).toLowerCase()
    });
    return InventoryService.getRequisitions();
  },
  deleteRequisition: async (id) => {
    await api.delete(`/material-requisitions/${id}/`);
    return InventoryService.getRequisitions();
  },

  // ── Procurement: Purchase Orders ──
  getPurchaseOrders: async () => {
    const res = await api.get("/purchase-orders/");
    return unwrapList(res).map(mapPurchaseOrder);
  },
  savePurchaseOrder: async (po) => {
    const warehouseId = await resolveWarehouseId(po.warehouseId ?? po.warehouseName);
    const payload = {
      vendor: toIdOrNull(po.vendorId),
      warehouse: warehouseId,
      order_date: toDateOrNull(po.orderDate) || new Date().toISOString().split("T")[0],
      expected_delivery_date: toDateOrNull(po.expectedDate),
      reference_project: po.referenceProject || "",
      status: PO_STATUS_TO_API[po.status] || String(po.status || "sent").toLowerCase(),
      subtotal: Number(po.subtotal) || 0,
      cgst_amount: Number(po.cgst) || 0,
      sgst_amount: Number(po.sgst) || 0,
      tax_amount: Number(po.tax) || 0,
      total_amount: Number(po.total) || 0,
      notes: po.notes || "",
      items_payload: (po.items || []).map((it) => ({
        product: toIdOrNull(it.product),
        sku: it.sku,
        uom: it.uom || "NOS",
        ordered_quantity: Number(it.orderedQty ?? it.ordered_quantity ?? 1),
        unit_price: Number(it.unitPrice ?? it.unit_price ?? 0),
        discount_percent: Number(it.discountPercent ?? it.discount_percent ?? 0),
        taxable_amount: Number(it.taxableAmount ?? it.taxable_amount ?? 0),
        tax_rate: Number(it.taxRate ?? it.tax_rate ?? 18),
        gst_amount: Number(it.gstAmount ?? it.gst_amount ?? 0),
        total_price: Number(it.lineTotal ?? it.total_price ?? 0)
      }))
    };
    if (po.id) {
      await api.patch(`/purchase-orders/${po.id}/`, payload);
    } else {
      await api.post("/purchase-orders/", payload);
    }
    return InventoryService.getPurchaseOrders();
  },
  deletePurchaseOrder: async (id) => {
    await api.delete(`/purchase-orders/${id}/`);
    return InventoryService.getPurchaseOrders();
  },
  getPurchaseOrderPdfUrl: (id, { download = false } = {}) =>
    `${INV_API}/purchase-orders/${id}/pdf/${download ? "?download=1" : ""}`,
  fetchPurchaseOrderPdfBlob: async (id, { download = false } = {}) => {
    const res = await api.get(`/purchase-orders/${id}/pdf/`, {
      params: download ? { download: 1 } : {},
      responseType: "blob"
    });
    return new Blob([res.data], { type: "application/pdf" });
  },

  // ── Procurement: GRN (Goods Receipt Note) ──
  getGRNs: async () => {
    const res = await api.get("/grn/");
    return unwrapList(res).map(mapGRN);
  },
  saveGRN: async (grn) => {
    const warehouseId = await resolveWarehouseId(grn.warehouseId ?? grn.warehouseName);
    let poId = toIdOrNull(grn.po);
    let vendorId = toIdOrNull(grn.vendor);
    if (!poId && grn.poNumber) {
      const pos = await InventoryService.getPurchaseOrders();
      const matchedPo = pos.find((p) => p.poNumber === grn.poNumber);
      if (matchedPo) {
        poId = matchedPo.id;
        vendorId = vendorId || toIdOrNull(matchedPo.vendorId);
      }
    }
    const isDraft = grn.status === "Draft" || grn.status === "draft";
    const payload = {
      po: poId,
      vendor: vendorId,
      warehouse: warehouseId,
      received_date: toDateOrNull(grn.receivedDate) || new Date().toISOString().split("T")[0],
      invoice_challan_no: grn.challanNo || "",
      invoice_date: toDateOrNull(grn.invoiceDate),
      received_by: grn.receivedBy || "",
      notes: grn.notes || "",
      total_value: Number(grn.totalValue) || 0,
      status: isDraft ? "draft" : "verified",
      items_payload: (grn.items || []).map((it) => ({
        product: toIdOrNull(it.product),
        sku: it.sku,
        uom: it.uom || "NOS",
        po_quantity: Number(it.poQty ?? it.po_quantity ?? it.receivedQty ?? 0),
        received_quantity: Number(it.receivedQty ?? it.received_quantity ?? 0),
        accepted_quantity: Number(it.acceptedQty ?? it.accepted_quantity ?? 0),
        rejected_quantity: Number(it.rejectedQty ?? it.rejected_quantity ?? 0),
        rate: Number(it.rate ?? 0),
        amount: Number(it.amount ?? 0),
        remarks: it.remarks || ""
      }))
    };
    if (grn.id) {
      await api.patch(`/grn/${grn.id}/`, payload);
    } else {
      await api.post("/grn/", payload);
    }
    return InventoryService.getGRNs();
  },
  deleteGRN: async (id) => {
    await api.delete(`/grn/${id}/`);
    return InventoryService.getGRNs();
  },

  // ── Material Movement: MTN / Stock Transfer ──
  getMTNs: async () => {
    const res = await api.get("/mtn/");
    return unwrapList(res).map(mapMTN);
  },
  saveMTN: async (mtn) => {
    const srcId = await resolveWarehouseId(mtn.sourceWarehouseId ?? mtn.sourceWarehouse);
    const dstId =
      mtn.destinationWarehouseId || mtn.destinationWarehouse
        ? await resolveWarehouseId(mtn.destinationWarehouseId ?? mtn.destinationWarehouse)
        : null;
    const isDraft = mtn.status === "Draft" || mtn.status === "draft";
    const payload = {
      date: toDateOrNull(mtn.date) || new Date().toISOString().split("T")[0],
      source_warehouse: srcId,
      destination_warehouse: dstId,
      issued_to: mtn.issuedTo || "",
      department: mtn.department || "",
      project: mtn.project || "",
      site: mtn.site || "",
      reference_doc: mtn.referenceDoc || "",
      purpose: mtn.purpose || "",
      approved_by: mtn.approvedBy || "",
      transfer_type: mtn.transferType || "mtn",
      total_value: Number(mtn.totalValue) || 0,
      status: isDraft ? "draft" : mtn.status || "Posted",
      notes: mtn.notes || "",
      items_payload: (mtn.items || []).map((it) => {
        const qty = Number(it.qty ?? it.quantity ?? 1);
        const rate = Number(it.rate ?? 0);
        return {
          product: toIdOrNull(it.product),
          sku: it.sku,
          uom: it.uom || "NOS",
          quantity: qty,
          rate,
          value: Number(it.value ?? (qty * rate))
        };
      })
    };
    if (mtn.id) {
      await api.patch(`/mtn/${mtn.id}/`, payload);
    } else {
      await api.post("/mtn/", payload);
    }
    return InventoryService.getMTNs();
  },
  updateMTN: async (id, updatedData) => {
    return InventoryService.saveMTN({ ...updatedData, id });
  },
  deleteMTN: async (id) => {
    await api.delete(`/mtn/${id}/`);
    return InventoryService.getMTNs();
  },

  // ── Material Movement: Delivery Challan ──
  getDeliveryChallans: async () => {
    const res = await api.get("/delivery-challans/");
    return unwrapList(res).map(mapDC);
  },
  saveDeliveryChallan: async (dc) => {
    const whId = await resolveWarehouseId(dc.dispatchWarehouseId ?? dc.dispatchWarehouse);
    const isDraft = dc.status === "Draft" || dc.status === "draft";
    const payload = {
      dispatch_date: toDateOrNull(dc.dispatchDate) || new Date().toISOString().split("T")[0],
      customer_name: dc.customerName || "",
      site_name: dc.siteName || "",
      dispatch_warehouse: whId,
      vehicle_number: dc.vehicleNumber || "",
      transporter: dc.transporter || "",
      total_value: Number(dc.totalValue) || 0,
      status: isDraft ? "draft" : dc.status || "Dispatched",
      notes: dc.notes || "",
      items_payload: (dc.items || []).map((it) => {
        const qty = Number(it.qty ?? it.quantity ?? 1);
        const rate = Number(it.rate ?? 0);
        return {
          product: toIdOrNull(it.product),
          sku: it.sku,
          uom: it.uom || "NOS",
          quantity: qty,
          rate,
          value: Number(it.value ?? (qty * rate))
        };
      })
    };
    if (dc.id) {
      await api.patch(`/delivery-challans/${dc.id}/`, payload);
    } else {
      await api.post("/delivery-challans/", payload);
    }
    return InventoryService.getDeliveryChallans();
  },
  updateDeliveryChallan: async (id, updatedData) => {
    return InventoryService.saveDeliveryChallan({ ...updatedData, id });
  },
  deleteDeliveryChallan: async (id) => {
    await api.delete(`/delivery-challans/${id}/`);
    return InventoryService.getDeliveryChallans();
  },

  // ── Material Movement: Material Return ──
  getMaterialReturns: async () => {
    const res = await api.get("/material-returns/");
    return unwrapList(res).map(mapMaterialReturn);
  },
  saveMaterialReturn: async (mr) => {
    const whId = await resolveWarehouseId(mr.receivingWarehouseId ?? mr.receivingWarehouse);
    const isDraft = mr.status === "Draft" || mr.status === "draft";
    const payload = {
      return_date: toDateOrNull(mr.returnDate) || new Date().toISOString().split("T")[0],
      source_description: mr.sourceDescription || "",
      receiving_warehouse: whId,
      reason: mr.reason || "",
      total_value: Number(mr.totalValue) || 0,
      status: isDraft ? "draft" : mr.status || "Restocked",
      notes: mr.notes || "",
      items_payload: (mr.items || []).map((it) => {
        const qty = Number(it.qty ?? it.quantity ?? 1);
        const rate = Number(it.rate ?? 0);
        return {
          product: toIdOrNull(it.product),
          sku: it.sku,
          uom: it.uom || "NOS",
          quantity: qty,
          rate,
          value: Number(it.value ?? (qty * rate))
        };
      })
    };
    if (mr.id) {
      await api.patch(`/material-returns/${mr.id}/`, payload);
    } else {
      await api.post("/material-returns/", payload);
    }
    return InventoryService.getMaterialReturns();
  },
  updateMaterialReturn: async (id, updatedData) => {
    return InventoryService.saveMaterialReturn({ ...updatedData, id });
  },
  deleteMaterialReturn: async (id) => {
    await api.delete(`/material-returns/${id}/`);
    return InventoryService.getMaterialReturns();
  },

  // ── Material Movement: Stock Adjustment ──
  getStockAdjustments: async () => {
    const res = await api.get("/stock-adjustments/");
    return unwrapList(res).map(mapStockAdjustment);
  },
  saveStockAdjustment: async (adj) => {
    const whId = await resolveWarehouseId(adj.warehouseId ?? adj.warehouseName);
    const payload = {
      warehouse: whId,
      date: toDateOrNull(adj.date) || new Date().toISOString().split("T")[0],
      adjustment_type: adj.adjustmentType || "audit",
      reason: adj.reason || "",
      adjusted_by: adj.adjustedBy || "",
      total_value: Number(adj.totalValue) || 0,
      items_payload: (adj.items || []).map((it) => {
        const diff = Number(it.diff ?? it.difference_quantity ?? 0);
        const rate = Number(it.rate ?? 0);
        return {
          product: toIdOrNull(it.product),
          sku: it.sku,
          uom: it.uom || "NOS",
          system_quantity: Number(it.systemQty ?? it.system_quantity ?? 0),
          physical_quantity: Number(it.physicalQty ?? it.physical_quantity ?? 0),
          difference_quantity: diff,
          rate,
          value: Number(it.value ?? (diff * rate)),
          reason: it.reason || ""
        };
      })
    };
    if (adj.id) {
      await api.patch(`/stock-adjustments/${adj.id}/`, payload);
    } else {
      await api.post("/stock-adjustments/", payload);
    }
    return InventoryService.getStockAdjustments();
  },
  updateStockAdjustment: async (id, updatedData) => {
    return InventoryService.saveStockAdjustment({ ...updatedData, id });
  },
  deleteStockAdjustment: async (id) => {
    await api.delete(`/stock-adjustments/${id}/`);
    return InventoryService.getStockAdjustments();
  },

  // ── BOM (Bill of Materials) ──
  getBOMs: async () => {
    const res = await api.get("/bom/");
    return unwrapList(res).map(mapBOM);
  },
  saveBOM: async (bom) => {
    const payload = {
      bom_number: bom.bomNumber || "",
      finished_product: toIdOrNull(bom.finishedProductId),
      finished_product_sku: bom.finishedProductSku || "",
      finished_product_name: bom.finishedProductName || "",
      category: bom.category || "",
      name: bom.name,
      labor_cost: Number(bom.laborCost) || 0,
      status: bom.status || "Active",
      notes: bom.notes || "",
      changed_by: bom.changedBy || "Engineering Team",
      change_reason: bom.changeReason || "",
      components_payload: (bom.components || []).map((c) => ({
        component_product: toIdOrNull(c.componentProduct),
        sku: c.sku,
        name: c.name,
        qty: Number(c.qty) || 1,
        uom: c.uom || "PCS",
        unitCost: Number(c.unitCost) || 0,
        notes: c.notes || ""
      }))
    };
    if (bom.id) {
      await api.patch(`/bom/${bom.id}/`, payload);
    } else {
      await api.post("/bom/", payload);
    }
    return InventoryService.getBOMs();
  },
  restoreBOMVersion: async (bomId, versionId) => {
    await api.post(`/bom/${bomId}/restore-version/`, { version_id: versionId });
    return InventoryService.getBOMs();
  },
  deleteBOM: async (id) => {
    await api.delete(`/bom/${id}/`);
    return InventoryService.getBOMs();
  },

  computeBOMAvailability: (bom, products = [], unitsToProduce = 1, warehouseId = null) => {
    if (!bom) return null;
    let hasShortage = false;
    const lines = (bom.components || []).map((comp) => {
      const prod = products.find((p) => p.sku === comp.sku);
      const reqQty = comp.qty * unitsToProduce;

      let availableQty = 0;
      if (prod && prod.stocks) {
        if (warehouseId) {
          availableQty = Math.max(0, Number(prod.stocks[warehouseId]) || 0);
        } else {
          availableQty = Math.max(
            0,
            Object.values(prod.stocks).reduce((sum, v) => sum + (Number(v) || 0), 0)
          );
        }
      }

      const shortage = Math.max(0, reqQty - availableQty);
      if (shortage > 0) hasShortage = true;

      return {
        sku: comp.sku,
        name: comp.name,
        uom: comp.uom || "PCS",
        unitCost: comp.unitCost || 0,
        qtyPerUnit: comp.qty,
        totalRequired: reqQty,
        availableStock: availableQty,
        shortageQty: shortage,
        status: shortage > 0 ? "Shortage" : "Available"
      };
    });

    const maxAssemblable =
      lines.length > 0
        ? Math.min(...lines.map((c) => Math.floor(c.availableStock / Math.max(0.01, c.qtyPerUnit))))
        : 0;

    const bottleneck =
      lines.length > 0
        ? lines.reduce((prev, curr) => {
            const prevRatio = prev.availableStock / Math.max(0.01, prev.qtyPerUnit);
            const currRatio = curr.availableStock / Math.max(0.01, curr.qtyPerUnit);
            return currRatio < prevRatio ? curr : prev;
          }, lines[0])
        : null;

    const shortageLines = lines.filter((c) => c.shortageQty > 0);
    const readinessScore =
      lines.length > 0 ? Math.round(((lines.length - shortageLines.length) / lines.length) * 100) : 100;

    return {
      bomId: bom.id,
      bomNumber: bom.bomNumber,
      bomName: bom.name,
      finishedProductName: bom.finishedProductName,
      finishedProductSku: bom.finishedProductSku,
      unitsRequested: unitsToProduce,
      canAssemble: !hasShortage,
      maxAssemblableUnits: Math.max(0, maxAssemblable),
      bottleneckComponent: bottleneck,
      shortageCount: shortageLines.length,
      readinessScore,
      components: lines,
      estimatedProductionCost: lines.reduce((acc, c) => acc + c.totalRequired * c.unitCost, 0)
    };
  },

  checkBOMAvailability: async (bomId, unitsToProduce = 1, warehouseId = null) => {
    const [boms, products] = await Promise.all([
      InventoryService.getBOMs(),
      InventoryService.getProducts()
    ]);
    const bom = boms.find((b) => b.id === Number(bomId));
    return InventoryService.computeBOMAvailability(bom, products, unitsToProduce, warehouseId);
  },

  // ── Stock Summary ──
  getStockSummary: async (warehouseId = "all", categoryFilter = "all", statusFilter = "all", search = "") => {
    const [prodRes, whRes] = await Promise.allSettled([
      InventoryService.getProducts(),
      InventoryService.getWarehouses()
    ]);
    const products = prodRes.status === "fulfilled" ? prodRes.value || [] : [];
    const warehouses = whRes.status === "fulfilled" ? whRes.value || [] : [];

    const list = [];
    products.forEach((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return;
      if (search) {
        const q = search.toLowerCase();
        if (!p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return;
      }

      if (warehouseId === "all") {
        const totalOnHand = Object.values(p.stocks || {}).reduce((s, v) => s + (Number(v) || 0), 0);
        const closing = Math.max(0, totalOnHand);
        const reorder = Number(p.minStock) || 5;

        let status = "In Stock";
        if (closing <= 0) status = "Out of Stock";
        else if (closing <= reorder) status = "Low Stock";
        if (statusFilter !== "all" && status !== statusFilter) return;

        list.push({
          id: p.id,
          sku: p.sku,
          name: p.name,
          itemType: p.itemType,
          category: p.category,
          subCategory: p.subCategory,
          brand: p.brand,
          uom: p.uom,
          costPrice: p.costPrice,
          sellingPrice: p.sellingPrice,
          warehouseName: "All Warehouses",
          onHandQty: closing,
          availableQty: closing,
          minStock: reorder,
          status,
          totalValuation: closing * p.costPrice
        });
      } else {
        const wh = warehouses.find((w) => String(w.id) === String(warehouseId));
        const closing = Math.max(0, Number(p.stocks?.[warehouseId]) || 0);
        const reorder = Number(p.minStock) || 5;

        let status = "In Stock";
        if (closing <= 0) status = "Out of Stock";
        else if (closing <= reorder) status = "Low Stock";
        if (statusFilter !== "all" && status !== statusFilter) return;

        list.push({
          id: p.id,
          sku: p.sku,
          name: p.name,
          itemType: p.itemType,
          category: p.category,
          subCategory: p.subCategory,
          brand: p.brand,
          uom: p.uom,
          costPrice: p.costPrice,
          sellingPrice: p.sellingPrice,
          warehouseName: wh ? wh.name : `Warehouse #${warehouseId}`,
          onHandQty: closing,
          availableQty: closing,
          minStock: reorder,
          status,
          totalValuation: closing * p.costPrice
        });
      }
    });

    return list;
  },

  // ── Stock Records & Movements ──
  getRawWarehouseStockRecords: async () => {
    const res = await api.get("/stock/");
    return unwrapList(res).map((r) => {
      const opening = Number(r.opening_quantity) || 0;
      const receipt = Number(r.receipt_quantity) || 0;
      const sent = Number(r.sent_quantity) || 0;
      const closing = Math.max(0, opening + receipt - sent);
      const minStock = Number(r.min_stock_level) || 5;

      let status = "In Stock";
      if (closing <= 0) status = "Out of Stock";
      else if (closing <= minStock) status = "Low Stock";

      return {
        id: r.id,
        productId: r.product,
        sku: r.product_sku || "",
        name: r.product_name || "",
        category: r.category_name || "General",
        warehouseId: r.warehouse,
        warehouseName: r.warehouse_name || "",
        opening,
        receipt,
        sent,
        closing,
        minStock,
        date: r.last_updated ? String(r.last_updated).split("T")[0] : "",
        status
      };
    });
  },

  getStockRecords: async (warehouseId = "all", categoryFilter = "all", search = "", date = "", statusFilter = "all") => {
    const mapped = await InventoryService.getRawWarehouseStockRecords();

    const preFiltered = mapped.filter((r) => {
      if (warehouseId !== "all" && String(r.warehouseId) !== String(warehouseId)) return false;
      if (categoryFilter !== "all" && r.category !== categoryFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        if (
          !(r.name || "").toLowerCase().includes(q) &&
          !(r.sku || "").toLowerCase().includes(q) &&
          !(r.category || "").toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (date && r.date && r.date !== date) return false;
      return true;
    });

    // When "All Warehouses" is selected, aggregate by product so Sent/Receipt never split into duplicate product rows
    let finalList = preFiltered;
    if (warehouseId === "all") {
      const grouped = new Map();
      preFiltered.forEach((r) => {
        const key = String(r.productId || r.sku || r.id);
        const existing = grouped.get(key);
        if (!existing) {
          grouped.set(key, {
            ...r,
            id: `prod-${key}`,
            warehouseName: r.warehouseName ? r.warehouseName : "All Warehouses",
            warehouseCount: 1,
          });
        } else {
          const opening = existing.opening + r.opening;
          const receipt = existing.receipt + r.receipt;
          const sent = existing.sent + r.sent;
          const closing = Math.max(0, opening + receipt - sent);
          let status = "In Stock";
          if (closing <= 0) status = "Out of Stock";
          else if (closing <= existing.minStock) status = "Low Stock";

          grouped.set(key, {
            ...existing,
            opening,
            receipt,
            sent,
            closing,
            status,
            warehouseName: "All Warehouses",
            warehouseCount: existing.warehouseCount + 1,
            date: r.date > existing.date ? r.date : existing.date,
          });
        }
      });
      finalList = Array.from(grouped.values());
    }

    return finalList
      .filter((r) => statusFilter === "all" || r.status === statusFilter)
      .map((r, idx) => ({ ...r, sr: idx + 1 }));
  },

  adjustStockMovement: async (sku, { opening, receiptDelta, sentDelta, warehouseId }) => {
    await api.post("/stock/adjust/", {
      sku,
      opening,
      receiptDelta,
      sentDelta,
      warehouseId
    });
    return InventoryService.getStockRecords();
  },

  // ── Dashboard Telemetry ──
  getTelemetry: async () => {
    const results = await Promise.allSettled([
      InventoryService.getProducts(),
      InventoryService.getPurchaseOrders(),
      InventoryService.getGRNs(),
      InventoryService.getRequisitions(),
      InventoryService.getBOMs(),
      InventoryService.getWarehouses()
    ]);
    const val = (idx) => (results[idx]?.status === "fulfilled" ? results[idx].value || [] : []);
    const products = val(0);
    const pos = val(1);
    const grns = val(2);
    const requisitions = val(3);
    const boms = val(4);
    const warehouses = val(5);

    let totalValuation = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    products.forEach((p) => {
      const totalAvailable = Object.values(p.stocks || {}).reduce((s, v) => s + (Number(v) || 0), 0);
      totalValuation += totalAvailable * (Number(p.costPrice) || 0);
      if (totalAvailable <= 0) outOfStockCount++;
      else if (totalAvailable <= (Number(p.minStock) || 5)) lowStockCount++;
    });

    const activePOs = pos.filter((po) => po.status !== "Completed" && po.status !== "Cancelled").length;
    const pendingMRs = requisitions.filter((mr) => mr.status === "Pending").length;

    return {
      totalValuation,
      totalItemsTracked: products.length,
      lowStockCount,
      outOfStockCount,
      activePOs,
      totalGRNs: grns.length,
      pendingMRs,
      totalBOMs: boms.length,
      totalWarehouses: warehouses.length
    };
  },

  // ── Price Revisions & Comparison Intelligence ──
  addPriceRevision: async ({ sku, newPrice, reason, changedBy, approvedBy, refDoc, date }) => {
    await api.post("/price-revisions/", {
      sku,
      newPrice,
      reason,
      changedBy,
      approvedBy,
      refDoc,
      date
    });
    return InventoryService.getPriceComparisonIntelligence();
  },

  getPriceComparisonIntelligence: async () => {
    const products = await InventoryService.getProducts();
    let totalRevisionsLogged = 0;
    let highestRevisionProduct = null;
    let maxRevisions = 0;

    const enrichedProducts = products.map((prod) => {
      const revs = (prod.priceRevisions || []).length
        ? prod.priceRevisions.map((r) => ({
            revNo: r.rev_no,
            date: r.date,
            oldPrice: Number(r.old_price) || 0,
            newPrice: Number(r.new_price) || 0,
            changeAmount: Number(r.change_amount) || 0,
            changePercent: Number(r.change_percent) || 0,
            reason: r.reason || "",
            changedBy: r.changed_by || "",
            approvedBy: r.approved_by || "",
            refDoc: r.ref_doc || ""
          }))
        : [
            {
              revNo: 1,
              date: "2026-01-01",
              oldPrice: prod.costPrice,
              newPrice: prod.costPrice,
              changeAmount: 0,
              changePercent: 0,
              reason: "Initial baseline catalogue rate",
              changedBy: "Procurement Team",
              approvedBy: "Director Ops",
              refDoc: "BASE-01"
            }
          ];

      totalRevisionsLogged += revs.length;
      if (revs.length > maxRevisions) {
        maxRevisions = revs.length;
        highestRevisionProduct = { name: prod.name, sku: prod.sku, count: revs.length };
      }

      const firstPrice = revs[0]?.oldPrice || prod.costPrice;
      const lifetimeChange = prod.costPrice - firstPrice;
      const lifetimePercent = firstPrice > 0 ? Number(((lifetimeChange / firstPrice) * 100).toFixed(1)) : 0;

      return {
        sku: prod.sku,
        name: prod.name,
        category: prod.category,
        uom: prod.uom,
        initialPrice: firstPrice,
        currentPrice: prod.costPrice,
        revisionCount: revs.length,
        revisions: revs,
        lifetimeChange,
        lifetimePercent,
        vendorQuotes: [],
        l1Rate: prod.costPrice,
        highestQuote: prod.costPrice,
        savings: 0,
        savingsPercent: 0
      };
    });

    return {
      products: enrichedProducts,
      kpis: {
        totalRevisionsLogged,
        avgRevisionsPerProduct: (totalRevisionsLogged / (enrichedProducts.length || 1)).toFixed(1),
        highestRevisionProduct,
        totalSavingsAcrossCatalog: 0,
        avgSavingsPercent: 0
      }
    };
  }
};
