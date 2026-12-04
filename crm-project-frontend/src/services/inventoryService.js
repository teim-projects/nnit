// inventoryService.js - Parking Industry Inventory ERP Data Store & Service
import axios from "axios";

const BASE_API = import.meta.env.VITE_BASE_API_URL || "http://localhost:8000";

const STORAGE_KEYS = {
  CATEGORIES: "nnit_inv_categories_clean",
  SUBCATEGORIES: "nnit_inv_subcategories_clean",
  BRANDS: "nnit_inv_brands_clean",
  UOMS: "nnit_inv_uoms_clean",
  WAREHOUSES: "nnit_inv_warehouses_clean",
  PRODUCTS: "nnit_inv_products_clean",
  VENDORS: "nnit_inv_vendors_clean",
  PURCHASE_ORDERS: "nnit_inv_purchase_orders_clean",
  GRNS: "nnit_inv_grns_clean",
  REQUISITIONS: "nnit_inv_requisitions_clean",
  MTNS: "nnit_inv_mtns_clean",
  DELIVERY_CHALLANS: "nnit_inv_delivery_challans_clean",
  MATERIAL_RETURNS: "nnit_inv_returns_clean",
  STOCK_ADJUSTMENTS: "nnit_inv_stock_adjustments_clean",
  BOMS: "nnit_inv_boms_clean",
  STOCK_RECORDS: "nnit_inv_stock_records_clean",
  PRICE_REVISIONS: "nnit_inv_price_revisions_clean",
  VENDOR_QUOTES: "nnit_inv_vendor_quotes_clean",
};

// Automatic one-time cleanup of all previous inventory mock data in user browser
if (typeof window !== "undefined" && window.localStorage) {
  try {
    const CLEAN_KEY = "nnit_inventory_cleaned_all_2026";
    if (localStorage.getItem(CLEAN_KEY) !== "true") {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith("nnit_inv_") || k.startsWith("krishna_inv_")) {
          localStorage.removeItem(k);
        }
      });
      Object.values(STORAGE_KEYS).forEach((k) => {
        localStorage.setItem(k, JSON.stringify([]));
      });
      localStorage.setItem(CLEAN_KEY, "true");
    }
  } catch (e) {
    console.error("Storage clean error:", e);
  }
}

/* ──────────────────────────────────────────────────────────────────────────
   INITIAL DATA SEED (Clean & Empty)
   ────────────────────────────────────────────────────────────────────────── */
const SEED_UOMS = [];
const SEED_BRANDS = [];
const SEED_CATEGORIES = [];
const SEED_SUBCATEGORIES = [];
const SEED_WAREHOUSES = [];
const SEED_VENDORS = [];
const SEED_PRODUCTS = [];
const SEED_BOMS = [];
const SEED_PURCHASE_ORDERS = [];
const SEED_GRNS = [];
const SEED_REQUISITIONS = [];
const SEED_MTNS = [];
const SEED_DELIVERY_CHALLANS = [];
const SEED_RETURNS = [];
const SEED_ADJUSTMENTS = [];
export const SEED_STOCK_RECORDS = [];
const SEED_PRICE_REVISIONS = [];
const SEED_VENDOR_QUOTES = [];

/* ──────────────────────────────────────────────────────────────────────────
   HELPER UTILITIES TO LOAD & SAVE FROM LOCAL STORAGE
   ────────────────────────────────────────────────────────────────────────── */
function getStored(key, defaultData) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(defaultData));
      return defaultData;
    }
    return JSON.parse(raw);
  } catch {
    return defaultData;
  }
}

function setStored(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error("Failed to store key:", key, e);
  }
}

/* ──────────────────────────────────────────────────────────────────────────
   INVENTORY SERVICE API IMPLEMENTATION
   ────────────────────────────────────────────────────────────────────────── */
export const InventoryService = {
  // Clear all inventory data across all tables
  clearAllInventory: () => {
    Object.values(STORAGE_KEYS).forEach((k) => {
      localStorage.setItem(k, JSON.stringify([]));
    });
    return true;
  },
  // Masters: Categories
  getCategories: () => getStored(STORAGE_KEYS.CATEGORIES, SEED_CATEGORIES),
  saveCategory: (cat) => {
    const list = InventoryService.getCategories();
    let updated;
    if (cat.id) {
      updated = list.map((item) => (item.id === cat.id ? { ...item, ...cat } : item));
    } else {
      const newCat = { ...cat, id: Date.now() };
      updated = [newCat, ...list];
    }
    setStored(STORAGE_KEYS.CATEGORIES, updated);
    return updated;
  },
  deleteCategory: (id) => {
    const list = InventoryService.getCategories().filter((c) => c.id !== id);
    setStored(STORAGE_KEYS.CATEGORIES, list);
    return list;
  },

  // Masters: Subcategories
  getSubCategories: () => getStored(STORAGE_KEYS.SUBCATEGORIES, SEED_SUBCATEGORIES),
  saveSubCategory: (sub) => {
    const list = InventoryService.getSubCategories();
    let updated;
    if (sub.id) {
      updated = list.map((item) => (item.id === sub.id ? { ...item, ...sub } : item));
    } else {
      const newSub = { ...sub, id: Date.now() };
      updated = [newSub, ...list];
    }
    setStored(STORAGE_KEYS.SUBCATEGORIES, updated);
    return updated;
  },
  deleteSubCategory: (id) => {
    const list = InventoryService.getSubCategories().filter((s) => s.id !== id);
    setStored(STORAGE_KEYS.SUBCATEGORIES, list);
    return list;
  },

  // Masters: Brands
  getBrands: () => getStored(STORAGE_KEYS.BRANDS, SEED_BRANDS),
  saveBrand: (b) => {
    const list = InventoryService.getBrands();
    let updated;
    if (b.id) {
      updated = list.map((item) => (item.id === b.id ? { ...item, ...b } : item));
    } else {
      const newB = { ...b, id: Date.now() };
      updated = [newB, ...list];
    }
    setStored(STORAGE_KEYS.BRANDS, updated);
    return updated;
  },
  deleteBrand: (id) => {
    const list = InventoryService.getBrands().filter((b) => b.id !== id);
    setStored(STORAGE_KEYS.BRANDS, list);
    return list;
  },

  // Masters: Units (UOM)
  getUOMs: () => getStored(STORAGE_KEYS.UOMS, SEED_UOMS),
  saveUOM: (u) => {
    const list = InventoryService.getUOMs();
    let updated;
    if (u.id) {
      updated = list.map((item) => (item.id === u.id ? { ...item, ...u } : item));
    } else {
      const newU = { ...u, id: Date.now() };
      updated = [newU, ...list];
    }
    setStored(STORAGE_KEYS.UOMS, updated);
    return updated;
  },
  deleteUOM: (id) => {
    const list = InventoryService.getUOMs().filter((u) => u.id !== id);
    setStored(STORAGE_KEYS.UOMS, list);
    return list;
  },

  // Masters: Warehouses
  getWarehouses: () => getStored(STORAGE_KEYS.WAREHOUSES, SEED_WAREHOUSES),
  saveWarehouse: (wh) => {
    const list = InventoryService.getWarehouses();
    let updated;
    if (wh.id) {
      updated = list.map((item) => (item.id === wh.id ? { ...item, ...wh } : item));
    } else {
      const newWh = { ...wh, id: Date.now() };
      updated = [newWh, ...list];
    }
    setStored(STORAGE_KEYS.WAREHOUSES, updated);
    return updated;
  },
  deleteWarehouse: (id) => {
    const list = InventoryService.getWarehouses().filter((w) => w.id !== id);
    setStored(STORAGE_KEYS.WAREHOUSES, list);
    return list;
  },

  // Masters: Products
  getProducts: () => {
    return getStored(STORAGE_KEYS.PRODUCTS, []);
  },
  saveProduct: (prod) => {
    const list = InventoryService.getProducts();
    let updated;
    if (prod.id) {
      updated = list.map((item) => (item.id === prod.id ? { ...item, ...prod } : item));
    } else {
      const newProd = {
        ...prod,
        id: Date.now(),
        stocks: prod.stocks || { 1: 10, 2: 5, 3: 2, 4: 0 },
        reserved: prod.reserved || { 1: 0, 2: 0, 3: 0, 4: 0 }
      };
      updated = [newProd, ...list];
    }
    setStored(STORAGE_KEYS.PRODUCTS, updated);
    return updated;
  },
  deleteProduct: (id) => {
    const list = InventoryService.getProducts().filter((p) => p.id !== id);
    setStored(STORAGE_KEYS.PRODUCTS, list);
    return list;
  },

  // Procurement: Vendors
  getVendors: () => getStored(STORAGE_KEYS.VENDORS, SEED_VENDORS),
  saveVendor: (ven) => {
    const list = InventoryService.getVendors();
    let updated;
    if (ven.id) {
      updated = list.map((item) => (item.id === ven.id ? { ...item, ...ven } : item));
    } else {
      const newVen = { ...ven, id: Date.now() };
      updated = [newVen, ...list];
    }
    setStored(STORAGE_KEYS.VENDORS, updated);
    return updated;
  },
  deleteVendor: (id) => {
    const list = InventoryService.getVendors().filter((v) => v.id !== id);
    setStored(STORAGE_KEYS.VENDORS, list);
    return list;
  },

  // Procurement: Material Requisition
  getRequisitions: () => getStored(STORAGE_KEYS.REQUISITIONS, SEED_REQUISITIONS),
  saveRequisition: (mr) => {
    const list = InventoryService.getRequisitions();
    let updated;
    if (mr.id) {
      updated = list.map((item) => (item.id === mr.id ? { ...item, ...mr } : item));
    } else {
      const newMr = {
        ...mr,
        id: Date.now(),
        mrNumber: `MR-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        requestDate: mr.requestDate || new Date().toISOString().split("T")[0],
        status: mr.status || "Pending"
      };
      updated = [newMr, ...list];
    }
    setStored(STORAGE_KEYS.REQUISITIONS, updated);
    return updated;
  },
  updateRequisitionStatus: (id, status) => {
    const list = InventoryService.getRequisitions().map((mr) => (mr.id === id ? { ...mr, status } : mr));
    setStored(STORAGE_KEYS.REQUISITIONS, list);
    return list;
  },
  deleteRequisition: (id) => {
    const list = InventoryService.getRequisitions().filter((mr) => mr.id !== id);
    setStored(STORAGE_KEYS.REQUISITIONS, list);
    return list;
  },

  // Procurement: Purchase Orders
  getPurchaseOrders: () => getStored(STORAGE_KEYS.PURCHASE_ORDERS, SEED_PURCHASE_ORDERS),
  savePurchaseOrder: (po) => {
    const list = InventoryService.getPurchaseOrders();
    let updated;
    if (po.id) {
      updated = list.map((item) => (item.id === po.id ? { ...item, ...po } : item));
    } else {
      const newPo = {
        ...po,
        id: Date.now(),
        poNumber: `PO-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        orderDate: po.orderDate || new Date().toISOString().split("T")[0],
        status: po.status || "Sent to Vendor"
      };
      updated = [newPo, ...list];
    }
    setStored(STORAGE_KEYS.PURCHASE_ORDERS, updated);
    return updated;
  },
  deletePurchaseOrder: (id) => {
    const list = InventoryService.getPurchaseOrders().filter((po) => po.id !== id);
    setStored(STORAGE_KEYS.PURCHASE_ORDERS, list);
    return list;
  },

  // Procurement: GRN (Goods Receipt Note)
  getGRNs: () => getStored(STORAGE_KEYS.GRNS, SEED_GRNS),
  saveGRN: (grn) => {
    const list = InventoryService.getGRNs();
    const isDraft = grn.status === "Draft";
    const existing = grn.id ? list.find((g) => g.id === grn.id) : null;
    const alreadyPosted = Boolean(existing && (existing.stockPosted || existing.status !== "Draft"));
    const shouldPostStock = !isDraft && !alreadyPosted;

    let updated;
    const targetStatus = isDraft ? "Draft" : "Verified & Stored";
    if (existing) {
      updated = list.map((item) =>
        item.id === grn.id
          ? {
              ...item,
              ...grn,
              receivedDate: grn.receivedDate || item.receivedDate || new Date().toISOString().split("T")[0],
              status: targetStatus,
              stockPosted: alreadyPosted || !isDraft
            }
          : item
      );
    } else {
      const newGrn = {
        ...grn,
        id: Date.now(),
        grnNumber: `GRN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        receivedDate: grn.receivedDate || new Date().toISOString().split("T")[0],
        status: targetStatus,
        stockPosted: !isDraft
      };
      updated = [newGrn, ...list];
    }
    setStored(STORAGE_KEYS.GRNS, updated);

    // Only increment stock when posting GRN for the first time (Draft GRNs do NOT affect stock)
    if (shouldPostStock) {
      const products = InventoryService.getProducts();
      const whId = grn.warehouseId || 1;
      grn.items?.forEach((item) => {
        const p = products.find((prod) => prod.sku === item.sku);
        const qty = Number(item.acceptedQty) || Number(item.receivedQty) || 0;
        if (p && qty > 0) {
          p.stocks = p.stocks || {};
          p.stocks[whId] = (Number(p.stocks[whId]) || 0) + qty;
        }
        if (qty > 0) {
          InventoryService.adjustStockMovement(item.sku, { receiptDelta: qty, warehouseId: whId });
        }
      });
      setStored(STORAGE_KEYS.PRODUCTS, products);

      // If linked to PO, mark PO completed
      if (grn.poNumber) {
        const pos = InventoryService.getPurchaseOrders().map((po) => {
          if (po.poNumber === grn.poNumber) {
            return { ...po, status: "Completed" };
          }
          return po;
        });
        setStored(STORAGE_KEYS.PURCHASE_ORDERS, pos);
      }
    }

    return updated;
  },
  deleteGRN: (id) => {
    const list = InventoryService.getGRNs().filter((g) => g.id !== id);
    setStored(STORAGE_KEYS.GRNS, list);
    return list;
  },

  // Material Movement: MTN
  getMTNs: () => getStored(STORAGE_KEYS.MTNS, SEED_MTNS),
  saveMTN: (mtn) => {
    const list = InventoryService.getMTNs();
    const newMtn = {
      ...mtn,
      id: Date.now(),
      mtnNumber: `MTN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().split("T")[0],
      status: mtn.status || "In Transit"
    };
    const updated = [newMtn, ...list];
    setStored(STORAGE_KEYS.MTNS, updated);
    return updated;
  },
  deleteMTN: (id) => {
    const list = InventoryService.getMTNs().filter((m) => m.id !== id);
    setStored(STORAGE_KEYS.MTNS, list);
    return list;
  },
  updateMTN: (id, updatedData) => {
    const list = InventoryService.getMTNs().map((m) => (m.id === id ? { ...m, ...updatedData } : m));
    setStored(STORAGE_KEYS.MTNS, list);
    return list;
  },

  // Material Movement: Delivery Challan
  getDeliveryChallans: () => getStored(STORAGE_KEYS.DELIVERY_CHALLANS, SEED_DELIVERY_CHALLANS),
  saveDeliveryChallan: (dc) => {
    const list = InventoryService.getDeliveryChallans();
    const newDc = {
      ...dc,
      id: Date.now(),
      dcNumber: `DC-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      dispatchDate: new Date().toISOString().split("T")[0],
      status: "Dispatched"
    };
    const updated = [newDc, ...list];
    setStored(STORAGE_KEYS.DELIVERY_CHALLANS, updated);

    // Deduct warehouse stock on dispatch & update stock records!
    const products = InventoryService.getProducts();
    const whId = dc.dispatchWarehouseId || 1;
    dc.items?.forEach((item) => {
      const p = products.find((prod) => prod.sku === item.sku);
      const qty = Number(item.qty) || 0;
      if (p) {
        p.stocks = p.stocks || {};
        p.stocks[whId] = Math.max(0, (Number(p.stocks[whId]) || 0) - qty);
      }
      InventoryService.adjustStockMovement(item.sku, { sentDelta: qty, warehouseId: whId });
    });
    setStored(STORAGE_KEYS.PRODUCTS, products);

    return updated;
  },
  deleteDeliveryChallan: (id) => {
    const list = InventoryService.getDeliveryChallans().filter((d) => d.id !== id);
    setStored(STORAGE_KEYS.DELIVERY_CHALLANS, list);
    return list;
  },
  updateDeliveryChallan: (id, updatedData) => {
    const list = InventoryService.getDeliveryChallans().map((d) => (d.id === id ? { ...d, ...updatedData } : d));
    setStored(STORAGE_KEYS.DELIVERY_CHALLANS, list);
    return list;
  },

  // Material Movement: Material Return
  getMaterialReturns: () => getStored(STORAGE_KEYS.MATERIAL_RETURNS, SEED_RETURNS),
  saveMaterialReturn: (mr) => {
    const list = InventoryService.getMaterialReturns();
    const newReturn = {
      ...mr,
      id: Date.now(),
      returnNumber: `MRN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      returnDate: new Date().toISOString().split("T")[0],
      status: "Restocked"
    };
    const updated = [newReturn, ...list];
    setStored(STORAGE_KEYS.MATERIAL_RETURNS, updated);

    // Restock back to warehouse
    const products = InventoryService.getProducts();
    const whId = mr.receivingWarehouseId || 1;
    mr.items?.forEach((item) => {
      const p = products.find((prod) => prod.sku === item.sku);
      if (p) {
        p.stocks = p.stocks || {};
        p.stocks[whId] = (Number(p.stocks[whId]) || 0) + (Number(item.qty) || 0);
      }
    });
    setStored(STORAGE_KEYS.PRODUCTS, products);

    return updated;
  },
  deleteMaterialReturn: (id) => {
    const list = InventoryService.getMaterialReturns().filter((r) => r.id !== id);
    setStored(STORAGE_KEYS.MATERIAL_RETURNS, list);
    return list;
  },
  updateMaterialReturn: (id, updatedData) => {
    const list = InventoryService.getMaterialReturns().map((r) => (r.id === id ? { ...r, ...updatedData } : r));
    setStored(STORAGE_KEYS.MATERIAL_RETURNS, list);
    return list;
  },

  // Material Movement: Stock Adjustment
  getStockAdjustments: () => getStored(STORAGE_KEYS.STOCK_ADJUSTMENTS, SEED_ADJUSTMENTS),
  saveStockAdjustment: (adj) => {
    const list = InventoryService.getStockAdjustments();
    const newAdj = {
      ...adj,
      id: Date.now(),
      adjNumber: `ADJ-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().split("T")[0],
    };
    const updated = [newAdj, ...list];
    setStored(STORAGE_KEYS.STOCK_ADJUSTMENTS, updated);

    // Apply physical count adjustments to warehouse stock
    const products = InventoryService.getProducts();
    const whId = adj.warehouseId || 1;
    adj.items?.forEach((item) => {
      const p = products.find((prod) => prod.sku === item.sku);
      if (p) {
        p.stocks = p.stocks || {};
        p.stocks[whId] = Math.max(0, Number(item.physicalQty) || 0);
      }
    });
    setStored(STORAGE_KEYS.PRODUCTS, products);

    return updated;
  },
  deleteStockAdjustment: (id) => {
    const list = InventoryService.getStockAdjustments().filter((a) => a.id !== id);
    setStored(STORAGE_KEYS.STOCK_ADJUSTMENTS, list);
    return list;
  },
  updateStockAdjustment: (id, updatedData) => {
    const list = InventoryService.getStockAdjustments().map((a) => (a.id === id ? { ...a, ...updatedData } : a));
    setStored(STORAGE_KEYS.STOCK_ADJUSTMENTS, list);
    return list;
  },

  // BOM (Bill of Materials)
  getBOMs: () => getStored(STORAGE_KEYS.BOMS, SEED_BOMS),
  saveBOM: (bom) => {
    const list = InventoryService.getBOMs();
    let updated;
    if (bom.id) {
      updated = list.map((b) => {
        if (b.id !== bom.id) return b;

        const matCost = (bom.components || []).reduce(
          (acc, c) => acc + (Number(c.qty) || 0) * (Number(c.unitCost) || 0),
          0
        );
        const labCost = Number(bom.laborCost) || 0;
        const totCost = matCost + labCost;

        const existingVersions = Array.isArray(b.versions) && b.versions.length > 0
          ? [...b.versions]
          : [
              {
                id: 1,
                versionNo: "V1",
                is_active: true,
                createdAt: b.createdAt || "2026-08-01",
                changedBy: "Engineering Team",
                changeReason: "Initial standard baseline release",
                laborCost: Number(b.laborCost) || 0,
                materialCost: (b.components || []).reduce(
                  (acc, c) => acc + (Number(c.qty) || 0) * (Number(c.unitCost) || 0),
                  0
                ),
                totalCost:
                  (b.components || []).reduce(
                    (acc, c) => acc + (Number(c.qty) || 0) * (Number(c.unitCost) || 0),
                    0
                  ) + (Number(b.laborCost) || 0),
                componentsCount: b.components?.length || 0,
                components: b.components || []
              }
            ];

        // Kitni bar change kiya hai -> Automatic version increment: V1 -> V2 -> V3...
        const nextNum = existingVersions.length + 1;
        const newVersionNo = `V${nextNum}`;

        const deactiveVersions = existingVersions.map((v) => ({ ...v, is_active: false }));

        const newVersionEntry = {
          id: Date.now(),
          versionNo: newVersionNo,
          is_active: true,
          createdAt: new Date().toISOString().split("T")[0],
          changedBy: bom.changedBy || "Engineering Team",
          changeReason:
            bom.changeReason ||
            `Revision V${nextNum} - Updated BOM specifications & components`,
          laborCost: labCost,
          materialCost: matCost,
          totalCost: totCost,
          componentsCount: (bom.components || []).length,
          components: bom.components || []
        };

        return {
          ...b,
          ...bom,
          version: newVersionNo,
          updatedAt: new Date().toISOString().split("T")[0],
          versions: [newVersionEntry, ...deactiveVersions]
        };
      });
    } else {
      const matCost = (bom.components || []).reduce(
        (acc, c) => acc + (Number(c.qty) || 0) * (Number(c.unitCost) || 0),
        0
      );
      const labCost = Number(bom.laborCost) || 0;
      const initialVer = "V1";
      const initialVersionEntry = {
        id: Date.now(),
        versionNo: initialVer,
        is_active: true,
        createdAt: new Date().toISOString().split("T")[0],
        changedBy: bom.changedBy || "Engineering Team",
        changeReason: bom.changeReason || "Initial production BOM release",
        laborCost: labCost,
        materialCost: matCost,
        totalCost: matCost + labCost,
        componentsCount: (bom.components || []).length,
        components: bom.components || []
      };

      const newBom = {
        ...bom,
        id: Date.now(),
        bomNumber: bom.bomNumber || `BOM-ABB-${Math.floor(100 + Math.random() * 900)}`,
        version: initialVer,
        status: bom.status || "Active",
        createdAt: new Date().toISOString().split("T")[0],
        versions: [initialVersionEntry]
      };
      updated = [newBom, ...list];
    }
    setStored(STORAGE_KEYS.BOMS, updated);
    return updated;
  },
  restoreBOMVersion: (bomId, versionId) => {
    const list = InventoryService.getBOMs();
    const updated = list.map((b) => {
      if (b.id !== bomId) return b;
      const targetVersion = (b.versions || []).find((v) => v.id === versionId);
      if (!targetVersion) return b;

      const nextNum = (b.versions || []).length + 1;
      const newVersionNo = `V${nextNum}`;
      const deactiveVersions = (b.versions || []).map((v) => ({ ...v, is_active: false }));
      const newVersionEntry = {
        id: Date.now(),
        versionNo: newVersionNo,
        is_active: true,
        createdAt: new Date().toISOString().split("T")[0],
        changedBy: "Engineering Team",
        changeReason: `Restored previous recipe from revision ${targetVersion.versionNo}`,
        laborCost: targetVersion.laborCost || 0,
        materialCost: targetVersion.materialCost || 0,
        totalCost: targetVersion.totalCost || 0,
        componentsCount: targetVersion.componentsCount || targetVersion.components?.length || 0,
        components: targetVersion.components || []
      };

      return {
        ...b,
        version: newVersionNo,
        laborCost: targetVersion.laborCost || 0,
        components: targetVersion.components || [],
        versions: [newVersionEntry, ...deactiveVersions]
      };
    });
    setStored(STORAGE_KEYS.BOMS, updated);
    return updated;
  },
  deleteBOM: (id) => {
    const list = InventoryService.getBOMs().filter((b) => b.id !== id);
    setStored(STORAGE_KEYS.BOMS, list);
    return list;
  },

  // BOM Availability & Shortage Checker
  checkBOMAvailability: (bomId, unitsToProduce = 1, warehouseId = null) => {
    const bom = InventoryService.getBOMs().find((b) => b.id === Number(bomId));
    if (!bom) return null;

    const products = InventoryService.getProducts();
    let hasShortage = false;

    const lines = bom.components.map((comp) => {
      const prod = products.find((p) => p.sku === comp.sku);
      const reqQty = comp.qty * unitsToProduce;

      let availableQty = 0;
      if (prod && prod.stocks) {
        if (warehouseId) {
          const onHand = Number(prod.stocks[warehouseId]) || 0;
          const res = Number(prod.reserved?.[warehouseId]) || 0;
          availableQty = Math.max(0, onHand - res);
        } else {
          // Total across all warehouses
          const totalOnHand = Object.values(prod.stocks).reduce((sum, v) => sum + (Number(v) || 0), 0);
          const totalRes = prod.reserved ? Object.values(prod.reserved).reduce((sum, v) => sum + (Number(v) || 0), 0) : 0;
          availableQty = Math.max(0, totalOnHand - totalRes);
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

    const maxAssemblable = lines.length > 0
      ? Math.min(...lines.map((c) => Math.floor(c.availableStock / Math.max(0.01, c.qtyPerUnit))))
      : 0;

    const bottleneck = lines.length > 0
      ? lines.reduce((prev, curr) => {
          const prevRatio = prev.availableStock / Math.max(0.01, prev.qtyPerUnit);
          const currRatio = curr.availableStock / Math.max(0.01, curr.qtyPerUnit);
          return currRatio < prevRatio ? curr : prev;
        }, lines[0])
      : null;

    const shortageLines = lines.filter((c) => c.shortageQty > 0);
    const readinessScore = lines.length > 0
      ? Math.round(((lines.length - shortageLines.length) / lines.length) * 100)
      : 100;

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

  // Stock Summary with filter
  getStockSummary: (warehouseId = "all", categoryFilter = "all", statusFilter = "all", search = "") => {
    const products = InventoryService.getProducts();
    const warehouses = InventoryService.getWarehouses();

    let list = [];

    products.forEach((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return;
      if (search) {
        const q = search.toLowerCase();
        if (!p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return;
      }

      if (warehouseId === "all") {
        const totalOnHand = Object.values(p.stocks || {}).reduce((s, v) => s + (Number(v) || 0), 0);
        const totalReserved = Object.values(p.reserved || {}).reduce((s, v) => s + (Number(v) || 0), 0);
        const available = Math.max(0, totalOnHand - totalReserved);
        const reorder = Number(p.minStock) || 5;

        let status = "In Stock";
        if (available <= 0) status = "Out of Stock";
        else if (available <= reorder) status = "Low Stock";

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
          onHandQty: totalOnHand,
          reservedQty: totalReserved,
          availableQty: available,
          minStock: reorder,
          status,
          totalValuation: available * p.costPrice
        });
      } else {
        const wh = warehouses.find((w) => String(w.id) === String(warehouseId));
        const onHand = Number(p.stocks?.[warehouseId]) || 0;
        const res = Number(p.reserved?.[warehouseId]) || 0;
        const available = Math.max(0, onHand - res);
        const reorder = Number(p.minStock) || 5;

        let status = "In Stock";
        if (available <= 0) status = "Out of Stock";
        else if (available <= reorder) status = "Low Stock";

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
          onHandQty: onHand,
          reservedQty: res,
          availableQty: available,
          minStock: reorder,
          status,
          totalValuation: available * p.costPrice
        });
      }
    });

    return list;
  },

  // Stock Records (Opening + Receipt - Sent = Closing; Available = Closing - Reserved)
  getStockRecords: (warehouseId = "all", categoryFilter = "all", search = "", date = "", statusFilter = "all") => {
    let records = getStored(STORAGE_KEYS.STOCK_RECORDS, []);

    return records
      .map((r) => {
        const opening = Number(r.opening) || 0;
        const receipt = Number(r.receipt) || 0;
        const sent = Number(r.sent) || 0;
        const approved = Number(r.approved) || 0;
        const reserved = Number(r.reserved) || 0;
        const closing = Number((opening + receipt - sent).toFixed(2));
        const available = Number((closing - reserved).toFixed(2));
        const minStock = Number(r.minStock) || 5;

        let status = "In Stock";
        if (available <= 0) status = "Out of Stock";
        else if (available <= minStock) status = "Low Stock";

        return {
          ...r,
          opening,
          receipt,
          sent,
          approved,
          reserved,
          closing,
          available,
          minStock,
          status
        };
      })
      .filter((r) => {
        if (warehouseId !== "all" && String(r.warehouseId) !== String(warehouseId)) return false;
        if (categoryFilter !== "all" && r.category !== categoryFilter) return false;
        if (statusFilter !== "all" && r.status !== statusFilter) return false;
        if (search) {
          const q = search.toLowerCase();
          const matchName = r.name && r.name.toLowerCase().includes(q);
          const matchSku = r.sku && r.sku.toLowerCase().includes(q);
          const matchCat = r.category && r.category.toLowerCase().includes(q);
          if (!matchName && !matchSku && !matchCat) return false;
        }
        if (date && r.date && r.date !== date) {
          return false;
        }
        return true;
      })
      .map((r, idx) => ({
        ...r,
        sr: idx + 1
      }));
  },

  saveStockRecord: (record) => {
    const list = getStored(STORAGE_KEYS.STOCK_RECORDS, SEED_STOCK_RECORDS);
    let updated;
    if (record.id) {
      updated = list.map((item) => (item.id === record.id ? { ...item, ...record } : item));
    } else {
      const newRec = {
        ...record,
        id: Date.now(),
        date: record.date || new Date().toISOString().split("T")[0]
      };
      updated = [newRec, ...list];
    }
    setStored(STORAGE_KEYS.STOCK_RECORDS, updated);
    return updated;
  },

  adjustStockMovement: (sku, { opening, receiptDelta, sentDelta, approvedDelta, reservedDelta, warehouseId }) => {
    const list = getStored(STORAGE_KEYS.STOCK_RECORDS, SEED_STOCK_RECORDS);
    let matched = false;
    const updated = list.map((item) => {
      if (item.sku === sku) {
        matched = true;
        const newOpening = opening !== undefined ? Number(opening) : Number(item.opening || 0);
        const newReceipt = receiptDelta !== undefined ? Number(item.receipt || 0) + Number(receiptDelta) : Number(item.receipt || 0);
        const newSent = sentDelta !== undefined ? Number(item.sent || 0) + Number(sentDelta) : Number(item.sent || 0);
        const newApproved = approvedDelta !== undefined ? Number(item.approved || 0) + Number(approvedDelta) : Number(item.approved || 0);
        const newReserved = reservedDelta !== undefined ? Number(item.reserved || 0) + Number(reservedDelta) : Number(item.reserved || 0);
        const closing = Number((newOpening + newReceipt - newSent).toFixed(2));
        const available = Number((closing - newReserved).toFixed(2));

        return {
          ...item,
          opening: newOpening,
          receipt: newReceipt,
          sent: newSent,
          approved: newApproved,
          reserved: newReserved,
          closing,
          available,
          warehouseId: warehouseId || item.warehouseId
        };
      }
      return item;
    });

    if (!matched) {
      // If product not yet in stock records list, add it
      const products = InventoryService.getProducts();
      const p = products.find((pr) => pr.sku === sku);
      const newOpening = opening !== undefined ? Number(opening) : 0;
      const newReceipt = receiptDelta !== undefined ? Number(receiptDelta) : 0;
      const newSent = sentDelta !== undefined ? Number(sentDelta) : 0;
      const newApproved = approvedDelta !== undefined ? Number(approvedDelta) : 0;
      const newReserved = reservedDelta !== undefined ? Number(reservedDelta) : 0;
      const closing = Number((newOpening + newReceipt - newSent).toFixed(2));
      const available = Number((closing - newReserved).toFixed(2));

      updated.push({
        id: Date.now(),
        sku,
        name: p ? p.name : sku,
        category: p ? p.category : "General",
        warehouseId: warehouseId || 1,
        warehouseName: "Central Assembly Plant - Pune",
        opening: newOpening,
        receipt: newReceipt,
        sent: newSent,
        approved: newApproved,
        reserved: newReserved,
        closing,
        available,
        date: new Date().toISOString().split("T")[0]
      });
    }

    setStored(STORAGE_KEYS.STOCK_RECORDS, updated);
    return updated;
  },

  // Telemetry Aggregates for Dashboard
  getTelemetry: () => {
    const products = InventoryService.getProducts();
    const pos = InventoryService.getPurchaseOrders();
    const grns = InventoryService.getGRNs();
    const requisitions = InventoryService.getRequisitions();
    const boms = InventoryService.getBOMs();
    const warehouses = InventoryService.getWarehouses();

    let totalValuation = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalItemsTracked = products.length;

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
      totalItemsTracked,
      lowStockCount,
      outOfStockCount,
      activePOs,
      totalGRNs: grns.length,
      pendingMRs,
      totalBOMs: boms.length,
      totalWarehouses: warehouses.length
    };
  },

  // ── Price Revisions & Change Tracking ──
  getAllPriceRevisions: () => {
    const stored = getStored(STORAGE_KEYS.PRICE_REVISIONS, SEED_PRICE_REVISIONS);
    const products = InventoryService.getProducts();

    const map = new Map(stored.map((item) => [item.sku, item]));
    const merged = products.map((prod) => {
      const existing = map.get(prod.sku);
      if (existing) {
        return {
          ...existing,
          name: prod.name,
          category: prod.category,
          uom: prod.uom,
          currentPrice: Number(prod.costPrice) || existing.currentPrice,
          revisionCount: existing.revisions.length
        };
      }
      const baseRev = {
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
      };
      return {
        sku: prod.sku,
        name: prod.name,
        category: prod.category,
        uom: prod.uom,
        initialPrice: prod.costPrice,
        currentPrice: prod.costPrice,
        revisionCount: 1,
        revisions: [baseRev]
      };
    });

    return merged;
  },

  getPriceRevisionsBySku: (sku) => {
    const all = InventoryService.getAllPriceRevisions();
    return all.find((item) => item.sku === sku) || null;
  },

  addPriceRevision: ({ sku, newPrice, reason, changedBy, approvedBy, refDoc, date }) => {
    const list = getStored(STORAGE_KEYS.PRICE_REVISIONS, SEED_PRICE_REVISIONS);
    const parsedPrice = parseFloat(newPrice) || 0;
    const revDate = date || new Date().toISOString().split("T")[0];

    let found = false;
    const updated = list.map((item) => {
      if (item.sku === sku) {
        found = true;
        const currentOldPrice = item.revisions[item.revisions.length - 1]?.newPrice || item.currentPrice;
        const changeAmount = Number((parsedPrice - currentOldPrice).toFixed(2));
        const changePercent = currentOldPrice > 0 ? Number(((changeAmount / currentOldPrice) * 100).toFixed(2)) : 0;
        const newRev = {
          revNo: item.revisions.length + 1,
          date: revDate,
          oldPrice: currentOldPrice,
          newPrice: parsedPrice,
          changeAmount,
          changePercent,
          reason: reason || "Market price review",
          changedBy: changedBy || "Procurement Manager",
          approvedBy: approvedBy || "Director Operations",
          refDoc: refDoc || `REV-${Date.now().toString().slice(-4)}`
        };
        return {
          ...item,
          currentPrice: parsedPrice,
          revisions: [...item.revisions, newRev]
        };
      }
      return item;
    });

    if (!found) {
      const prod = InventoryService.getProducts().find((p) => p.sku === sku);
      const newEntry = {
        sku,
        name: prod ? prod.name : sku,
        initialPrice: parsedPrice,
        currentPrice: parsedPrice,
        revisions: [
          {
            revNo: 1,
            date: revDate,
            oldPrice: parsedPrice,
            newPrice: parsedPrice,
            changeAmount: 0,
            changePercent: 0,
            reason: reason || "Initial baseline rate",
            changedBy: changedBy || "Procurement Manager",
            approvedBy: approvedBy || "Director Operations",
            refDoc: refDoc || "REV-01"
          }
        ]
      };
      updated.push(newEntry);
    }

    setStored(STORAGE_KEYS.PRICE_REVISIONS, updated);

    // Also update product's costPrice in Products master!
    const products = InventoryService.getProducts();
    const updatedProducts = products.map((p) => {
      if (p.sku === sku) {
        return { ...p, costPrice: parsedPrice };
      }
      return p;
    });
    setStored(STORAGE_KEYS.PRODUCTS, updatedProducts);

    return updated;
  },

  // ── Multi-Vendor Quotes & Price Comparison ──
  getAllVendorQuotes: () => {
    return getStored(STORAGE_KEYS.VENDOR_QUOTES, SEED_VENDOR_QUOTES);
  },

  getVendorQuotesBySku: (sku) => {
    const all = InventoryService.getAllVendorQuotes();
    return all.find((item) => item.sku === sku) || null;
  },

  // Aggregated Price Comparison & Revision Intelligence Data
  getPriceComparisonIntelligence: () => {
    const revisions = InventoryService.getAllPriceRevisions();
    const quotes = InventoryService.getAllVendorQuotes();
    const quotesMap = new Map(quotes.map((q) => [q.sku, q]));

    let totalRevisionsLogged = 0;
    let highestRevisionProduct = null;
    let maxRevisions = 0;
    let totalSavingsAcrossCatalog = 0;
    let savingsCount = 0;

    const enrichedProducts = revisions.map((item) => {
      const quoteData = quotesMap.get(item.sku);
      totalRevisionsLogged += item.revisions.length;

      if (item.revisions.length > maxRevisions) {
        maxRevisions = item.revisions.length;
        highestRevisionProduct = item;
      }

      const qList = quoteData?.quotes || [];
      const rates = qList.map((q) => q.rate);
      const minRate = rates.length > 0 ? Math.min(...rates) : item.currentPrice;
      const maxRate = rates.length > 0 ? Math.max(...rates) : item.currentPrice;
      const savings = maxRate - minRate;
      const savingsPercent = maxRate > 0 ? Number(((savings / maxRate) * 100).toFixed(1)) : 0;

      if (savings > 0) {
        totalSavingsAcrossCatalog += savings;
        savingsCount++;
      }

      const firstPrice = item.revisions[0]?.oldPrice || item.initialPrice || item.currentPrice;
      const lifetimeChange = item.currentPrice - firstPrice;
      const lifetimePercent = firstPrice > 0 ? Number(((lifetimeChange / firstPrice) * 100).toFixed(1)) : 0;

      return {
        ...item,
        initialPrice: firstPrice,
        revisionCount: item.revisions.length,
        lifetimeChange,
        lifetimePercent,
        vendorQuotes: qList,
        l1Rate: minRate,
        highestQuote: maxRate,
        savings,
        savingsPercent
      };
    });

    const avgSavingsPercent =
      savingsCount > 0 ? Number((totalSavingsAcrossCatalog / (savingsCount * 1000)).toFixed(1)) : 8.5;

    return {
      products: enrichedProducts,
      kpis: {
        totalRevisionsLogged,
        avgRevisionsPerProduct: (totalRevisionsLogged / (enrichedProducts.length || 1)).toFixed(1),
        highestRevisionProduct: highestRevisionProduct ? {
          name: highestRevisionProduct.name,
          sku: highestRevisionProduct.sku,
          count: maxRevisions
        } : null,
        totalSavingsAcrossCatalog,
        avgSavingsPercent
      }
    };
  }
};
