import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Package,
  Truck,
  RotateCcw,
  ArrowRightLeft,
  Sliders,
  Plus,
  Search,
  CheckCircle,
  FileText,
  MapPin,
  Calendar,
  AlertTriangle,
  Layers,
  Eye,
  Edit2,
  Trash2,
  X
} from "lucide-react";
import Swal from "sweetalert2";
import { InventoryService } from "../../services/inventoryService";

export default function InventoryMaterialMovement() {
  const location = useLocation();
  const navigate = useNavigate();

  const getTabFromPath = (pathname) => {
    if (pathname.includes("delivery-challan")) return "dc";
    if (pathname.includes("material-return")) return "return";
    if (pathname.includes("stock-transfer")) return "transfer";
    if (pathname.includes("stock-adjustment")) return "adjustment";
    return "mtn";
  };

  const [activeTab, setActiveTab] = useState(() => getTabFromPath(location.pathname));
  const [search, setSearch] = useState("");

  const [mtns, setMtns] = useState([]);
  const [dcs, setDcs] = useState([]);
  const [returns, setReturns] = useState([]);
  const [adjustments, setAdjustments] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);

  // Modals state
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({});
  const [movementItems, setMovementItems] = useState([]);
  const [selectedMovementSku, setSelectedMovementSku] = useState("");

  const todayISO = () => new Date().toISOString().split("T")[0];

  const formatINR = (val) =>
    `₹${(Number(val) || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;

  const getProductStock = (sku, warehouseId) => {
    const prod = products.find((p) => p.sku === sku);
    if (!prod || !prod.stocks) return 0;
    if (warehouseId && prod.stocks[warehouseId] !== undefined) {
      return Number(prod.stocks[warehouseId]) || 0;
    }
    return Object.values(prod.stocks).reduce((s, v) => s + (Number(v) || 0), 0);
  };

  const activeWarehouseId =
    activeTab === "dc"
      ? formData.dispatchWarehouseId
      : activeTab === "return"
      ? formData.receivingWarehouseId
      : activeTab === "adjustment"
      ? formData.warehouseId
      : formData.sourceWarehouseId;

  const movementTotalValue = movementItems.reduce((sum, item) => {
    const rate = Number(item.rate ?? 0) || 0;
    if (activeTab === "adjustment") {
      const sys = Number(item.systemQty) || 0;
      const phys = Number(item.physicalQty) || 0;
      return sum + (phys - sys) * rate;
    }
    return sum + (Number(item.qty) || 0) * rate;
  }, 0);

  // View Details Modal state
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);

  useEffect(() => {
    setActiveTab(getTabFromPath(location.pathname));
  }, [location.pathname]);

  const loadData = async () => {
    try {
      const [mtnRes, dcRes, retRes, adjRes, whRes, prodRes] = await Promise.allSettled([
        InventoryService.getMTNs(),
        InventoryService.getDeliveryChallans(),
        InventoryService.getMaterialReturns(),
        InventoryService.getStockAdjustments(),
        InventoryService.getWarehouses(),
        InventoryService.getProducts()
      ]);
      if (mtnRes.status === "fulfilled") setMtns(mtnRes.value);
      if (dcRes.status === "fulfilled") setDcs(dcRes.value);
      if (retRes.status === "fulfilled") setReturns(retRes.value);
      if (adjRes.status === "fulfilled") setAdjustments(adjRes.value);
      if (whRes.status === "fulfilled") setWarehouses(whRes.value);
      if (prodRes.status === "fulfilled") setProducts(prodRes.value);
    } catch (err) {
      console.error("Failed to load movement data:", err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTabChange = (tab, path) => {
    setActiveTab(tab);
    setSearch("");
    navigate(path);
  };

  const openCreateModal = () => {
    setIsEditing(false);
    setEditingId(null);
    setSelectedMovementSku("");
    const wh1 = warehouses.find((w) => w.isPrimary) || warehouses[0];
    const wh2 = warehouses.find((w) => wh1 && w.id !== wh1.id) || wh1;

    if (activeTab === "mtn") {
      setFormData({
        date: todayISO(),
        sourceWarehouseId: wh1?.id || "",
        sourceWarehouse: wh1?.name || "",
        issuedTo: "",
        department: "",
        project: "",
        site: "",
        purpose: "",
        referenceDoc: "",
        approvedBy: "",
        status: "Posted"
      });
      setMovementItems([]);
    } else if (activeTab === "dc") {
      setFormData({
        dispatchDate: todayISO(),
        customerName: "",
        siteName: "",
        dispatchWarehouseId: wh1?.id || "",
        dispatchWarehouse: wh1?.name || "",
        vehicleNumber: "",
        transporter: "",
        notes: ""
      });
      setMovementItems([]);
    } else if (activeTab === "return") {
      setFormData({
        returnDate: todayISO(),
        sourceDescription: "",
        receivingWarehouse: wh1?.name || "",
        receivingWarehouseId: wh1?.id || "",
        reason: "",
        notes: ""
      });
      setMovementItems([]);
    } else if (activeTab === "transfer") {
      setFormData({
        date: todayISO(),
        sourceWarehouseId: wh1?.id || "",
        sourceWarehouse: wh1?.name || "",
        destinationWarehouseId: wh2?.id || "",
        destinationWarehouse: wh2?.name || "",
        purpose: "",
        approvedBy: "",
        status: "Initiated"
      });
      setMovementItems([]);
    } else if (activeTab === "adjustment") {
      setFormData({
        date: todayISO(),
        warehouseName: wh1?.name || "",
        warehouseId: wh1?.id || "",
        adjustmentType: "Physical Audit Reconciliation",
        reason: "",
        adjustedBy: ""
      });
      setMovementItems([]);
    }
    setModalOpen(true);
  };

  const handleAddMovementItem = () => {
    if (!selectedMovementSku) return;
    const prod = products.find((p) => p.sku === selectedMovementSku);
    if (!prod) return;

    if (activeTab === "adjustment") {
      const sysQty = getProductStock(prod.sku, formData.warehouseId);
      const rate = Number(prod.costPrice) || 0;
      setMovementItems([
        ...movementItems,
        {
          sku: prod.sku,
          name: prod.name,
          uom: prod.uom || "PCS",
          systemQty: sysQty,
          physicalQty: sysQty,
          diff: 0,
          rate,
          value: 0,
          reason: ""
        }
      ]);
    } else {
      const rate = Number(prod.costPrice) || 0;
      const existingIdx = movementItems.findIndex((i) => i.sku === prod.sku);
      if (existingIdx >= 0) {
        const updated = [...movementItems];
        const nextQty = (Number(updated[existingIdx].qty) || 0) + 1;
        const itemRate = Number(updated[existingIdx].rate ?? rate) || 0;
        updated[existingIdx] = {
          ...updated[existingIdx],
          qty: nextQty,
          rate: itemRate,
          value: Number((nextQty * itemRate).toFixed(2))
        };
        setMovementItems(updated);
      } else {
        setMovementItems([
          ...movementItems,
          {
            sku: prod.sku,
            name: prod.name,
            uom: prod.uom || "PCS",
            qty: 1,
            rate,
            value: rate
          }
        ]);
      }
    }
    setSelectedMovementSku("");
  };

  // View Details Handler
  const handleView = (item) => {
    setViewItem(item);
    setViewModalOpen(true);
  };

  // Edit Handler
  const handleEdit = (item) => {
    setIsEditing(true);
    setEditingId(item.id);
    setSelectedMovementSku("");
    setFormData({ ...item });
    setMovementItems(
      (item.items || []).map((it) => {
        const prod = products.find((p) => p.sku === it.sku);
        const rate = Number(it.rate ?? prod?.costPrice ?? 0) || 0;
        const qty = Number(it.qty) || 1;
        return {
          ...it,
          uom: it.uom || prod?.uom || "PCS",
          rate,
          value: Number(it.value ?? (qty * rate))
        };
      })
    );
    setModalOpen(true);
  };

  // Delete Handler
  const handleDelete = (item) => {
    const code = item.mtnNumber || item.dcNumber || item.returnNumber || item.adjNumber || `#${item.id}`;
    Swal.fire({
      title: "Delete Movement Record?",
      text: `Are you sure you want to permanently delete record ${code}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Yes, delete it"
    }).then(async (res) => {
      if (res.isConfirmed) {
        try {
          if (activeTab === "mtn" || activeTab === "transfer") {
            await InventoryService.deleteMTN(item.id);
          } else if (activeTab === "dc") {
            await InventoryService.deleteDeliveryChallan(item.id);
          } else if (activeTab === "return") {
            await InventoryService.deleteMaterialReturn(item.id);
          } else if (activeTab === "adjustment") {
            await InventoryService.deleteStockAdjustment(item.id);
          }

          await loadData();
          Swal.fire({
            icon: "success",
            title: "Deleted!",
            text: `Record ${code} has been deleted.`,
            timer: 1500,
            showConfirmButton: false
          });
        } catch (err) {
          const msg = err?.response?.data ? JSON.stringify(err.response.data) : err.message;
          Swal.fire("Delete Failed", msg || "Could not delete record.", "error");
        }
      }
    });
  };

  const handleSave = async (e, saveMode = "post") => {
    if (e && e.preventDefault) e.preventDefault();
    const isDraft = saveMode === "draft";
    if (!isDraft && movementItems.length === 0) {
      Swal.fire("Items Required", "Please add at least one product line before posting.", "warning");
      return;
    }
    if (activeTab === "mtn" && !formData.issuedTo?.trim()) {
      Swal.fire("Issued To Required", "Please enter Issued To (Site / Person / Department).", "warning");
      return;
    }
    try {
      const transferType = activeTab === "transfer" ? "transfer" : "mtn";
      const enrichedItems = movementItems.map((it) => {
        const rate = Number(it.rate ?? 0) || 0;
        if (activeTab === "adjustment") {
          const sys = Number(it.systemQty) || 0;
          const phys = Number(it.physicalQty) || 0;
          const diff = phys - sys;
          return { ...it, diff, rate, value: Number((diff * rate).toFixed(2)) };
        }
        const qty = Number(it.qty) || 1;
        return { ...it, qty, rate, value: Number((qty * rate).toFixed(2)) };
      });
      const payloadBase = {
        ...formData,
        totalValue: Number(movementTotalValue.toFixed(2)),
        items: enrichedItems
      };

      if (isEditing) {
        if (activeTab === "mtn" || activeTab === "transfer") {
          await InventoryService.updateMTN(editingId, {
            ...payloadBase,
            transferType,
            status: isDraft ? "Draft" : activeTab === "mtn" ? "Posted" : formData.status || "In Transit"
          });
        } else if (activeTab === "dc") {
          await InventoryService.updateDeliveryChallan(editingId, {
            ...payloadBase,
            status: isDraft ? "Draft" : "Dispatched"
          });
        } else if (activeTab === "return") {
          await InventoryService.updateMaterialReturn(editingId, {
            ...payloadBase,
            status: isDraft ? "Draft" : "Restocked"
          });
        } else if (activeTab === "adjustment") {
          await InventoryService.updateStockAdjustment(editingId, payloadBase);
        }
      } else {
        if (activeTab === "mtn" || activeTab === "transfer") {
          await InventoryService.saveMTN({
            ...payloadBase,
            transferType,
            status: isDraft ? "Draft" : activeTab === "mtn" ? "Posted" : formData.status || "In Transit"
          });
        } else if (activeTab === "dc") {
          await InventoryService.saveDeliveryChallan({
            ...payloadBase,
            status: isDraft ? "Draft" : "Dispatched"
          });
        } else if (activeTab === "return") {
          await InventoryService.saveMaterialReturn({
            ...payloadBase,
            status: isDraft ? "Draft" : "Restocked"
          });
        } else if (activeTab === "adjustment") {
          await InventoryService.saveStockAdjustment(payloadBase);
        }
      }

      await loadData();
      setModalOpen(false);
      Swal.fire({
        icon: "success",
        title: isDraft
          ? "Saved as Draft!"
          : isEditing
          ? "Record Updated Successfully!"
          : "Posted & Warehouse Stock Updated!",
        timer: 1500,
        showConfirmButton: false
      });
    } catch (err) {
      const msg = err?.response?.data ? JSON.stringify(err.response.data) : err.message;
      Swal.fire("Save Failed", msg || "Could not save movement record to database.", "error");
    }
  };

  // Filtered lists for live search
  const filteredMtns = mtns.filter((m) =>
    (m.mtnNumber || "").toLowerCase().includes(search.toLowerCase()) ||
    (m.sourceWarehouse || "").toLowerCase().includes(search.toLowerCase()) ||
    (m.destinationWarehouse || "").toLowerCase().includes(search.toLowerCase()) ||
    (m.issuedTo || "").toLowerCase().includes(search.toLowerCase()) ||
    (m.department || "").toLowerCase().includes(search.toLowerCase()) ||
    (m.project || "").toLowerCase().includes(search.toLowerCase()) ||
    (m.site || "").toLowerCase().includes(search.toLowerCase()) ||
    (m.referenceDoc || "").toLowerCase().includes(search.toLowerCase()) ||
    (m.purpose || "").toLowerCase().includes(search.toLowerCase())
  );

  const filteredDcs = dcs.filter((dc) =>
    (dc.dcNumber || "").toLowerCase().includes(search.toLowerCase()) ||
    (dc.customerName || "").toLowerCase().includes(search.toLowerCase()) ||
    (dc.siteName || "").toLowerCase().includes(search.toLowerCase()) ||
    (dc.dispatchWarehouse || "").toLowerCase().includes(search.toLowerCase()) ||
    (dc.vehicleNumber || "").toLowerCase().includes(search.toLowerCase())
  );

  const filteredReturns = returns.filter((r) =>
    (r.returnNumber || "").toLowerCase().includes(search.toLowerCase()) ||
    (r.sourceDescription || "").toLowerCase().includes(search.toLowerCase()) ||
    (r.receivingWarehouse || "").toLowerCase().includes(search.toLowerCase()) ||
    (r.reason || "").toLowerCase().includes(search.toLowerCase())
  );

  const filteredAdjustments = adjustments.filter((a) =>
    (a.adjNumber || "").toLowerCase().includes(search.toLowerCase()) ||
    (a.warehouseName || "").toLowerCase().includes(search.toLowerCase()) ||
    (a.adjustmentType || "").toLowerCase().includes(search.toLowerCase()) ||
    (a.reason || "").toLowerCase().includes(search.toLowerCase()) ||
    (a.adjustedBy || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-5 lg:p-6 space-y-5 w-full pb-16">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 mb-1 uppercase tracking-wider">
            <span>Inventory ERP</span>
            <span>•</span>
            <span>Logistics & Material Movement</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Material Movement, Transfers & Adjustments
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track dispatches to customer sites (Delivery Challans), inter-warehouse transfers, project returns, and physical audit reconciliations.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition transform hover:scale-105 active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>
            {activeTab === "mtn"
              ? "New MTN"
              : activeTab === "dc"
              ? "Create Delivery Challan"
              : activeTab === "return"
              ? "Record Material Return"
              : activeTab === "transfer"
              ? "New Stock Transfer"
              : "New Stock Adjustment"}
          </span>
        </button>
      </div>

      {/* ── TABS ── */}
      <div className="flex items-center gap-1.5 bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/80 overflow-x-auto no-scrollbar">
        {[
          { id: "mtn", label: "MTN (Transfer Note)", path: "/inventory/mtn", icon: Package },
          { id: "dc", label: "Delivery Challan", path: "/inventory/delivery-challan", icon: Truck },
          { id: "return", label: "Material Return", path: "/inventory/material-return", icon: RotateCcw },
          { id: "transfer", label: "Stock Transfer", path: "/inventory/stock-transfer", icon: ArrowRightLeft },
          { id: "adjustment", label: "Stock Adjustment", path: "/inventory/stock-adjustment", icon: Sliders },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id, tab.path)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                isActive
                  ? "bg-blue-600 text-white shadow-xs scale-[1.02]"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── MAIN MOVEMENT TABLE CONTAINER ── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        {/* Search */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="relative w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search in ${activeTab}...`}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>
          <span className="text-xs text-slate-400 font-semibold">
            {activeTab === "mtn" && `${filteredMtns.length} Material Transfer Notes`}
            {activeTab === "dc" && `${filteredDcs.length} Delivery Challans`}
            {activeTab === "return" && `${filteredReturns.length} Restocked Material Returns`}
            {activeTab === "transfer" && `${filteredMtns.length} Inter-warehouse Movements`}
            {activeTab === "adjustment" && `${filteredAdjustments.length} Stock Adjustments Recorded`}
          </span>
        </div>

        {/* 1. MTN */}
        {activeTab === "mtn" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="p-3.5">MTN Number</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Warehouse</th>
                  <th className="p-3.5">Issued To</th>
                  <th className="p-3.5">Project / Dept / Site</th>
                  <th className="p-3.5 text-right">Total Value</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMtns.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="p-8 text-center text-slate-400 font-medium">
                      No MTN transfer notes found.
                    </td>
                  </tr>
                ) : (
                  filteredMtns.map((m) => {
                    const mtnTotal =
                      Number(m.totalValue ?? 0) ||
                      (m.items || []).reduce((s, it) => s + Number(it.value ?? (Number(it.qty) || 0) * Number(it.rate ?? 0)), 0);
                    return (
                      <tr key={m.id} className="hover:bg-slate-50 transition">
                        <td className="p-3.5 font-mono font-bold text-blue-700">{m.mtnNumber}</td>
                        <td className="p-3.5 text-slate-500">{m.date}</td>
                        <td className="p-3.5 font-semibold text-slate-800">{m.sourceWarehouse || "—"}</td>
                        <td className="p-3.5 font-semibold text-slate-800">
                          <div>{m.issuedTo || m.destinationWarehouse || "—"}</div>
                          {m.referenceDoc && (
                            <div className="text-[10px] text-slate-400 font-mono">Ref: {m.referenceDoc}</div>
                          )}
                        </td>
                        <td className="p-3.5 text-slate-600 max-w-xs truncate">
                          {[m.project, m.department, m.site].filter(Boolean).join(" • ") || m.purpose || "—"}
                        </td>
                        <td className="p-3.5 text-right font-bold text-slate-900">{formatINR(mtnTotal)}</td>
                        <td className="p-3.5 text-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              m.status === "Draft"
                                ? "bg-slate-200 text-slate-700"
                                : m.status === "Posted" || m.status === "Approved"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-blue-100 text-blue-800"
                            }`}
                          >
                            {m.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleView(m)}
                              title="View Details"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleEdit(m)}
                              title="Edit"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(m)}
                              title="Delete"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 2. DELIVERY CHALLAN */}
        {activeTab === "dc" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="p-3.5">DC Number</th>
                  <th className="p-3.5">Customer / Client</th>
                  <th className="p-3.5">Project Installation Site</th>
                  <th className="p-3.5">Dispatch Warehouse</th>
                  <th className="p-3.5">Dispatch Date</th>
                  <th className="p-3.5">Vehicle / Transporter</th>
                  <th className="p-3.5 text-right">Total Value</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDcs.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="p-8 text-center text-slate-400 font-medium">
                      No delivery challans found.
                    </td>
                  </tr>
                ) : (
                  filteredDcs.map((dc) => {
                    const dcVal =
                      Number(dc.totalValue ?? 0) ||
                      (dc.items || []).reduce((s, it) => s + Number(it.value ?? (Number(it.qty) || 0) * Number(it.rate ?? 0)), 0);
                    return (
                    <tr key={dc.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono font-bold text-blue-700">{dc.dcNumber}</td>
                      <td className="p-3.5 font-bold text-slate-900">{dc.customerName}</td>
                      <td className="p-3.5 font-semibold text-slate-800">{dc.siteName}</td>
                      <td className="p-3.5 text-slate-600">{dc.dispatchWarehouse}</td>
                      <td className="p-3.5 text-slate-500">{dc.dispatchDate}</td>
                      <td className="p-3.5 font-mono text-slate-600">
                        <div>{dc.vehicleNumber || "—"}</div>
                        <div className="text-[10px] text-slate-400 font-sans">{dc.transporter}</div>
                      </td>
                      <td className="p-3.5 text-right font-bold text-slate-900">{formatINR(dcVal)}</td>
                      <td className="p-3.5 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          dc.status === "Draft"
                            ? "bg-slate-200 text-slate-700"
                            : "bg-emerald-100 text-emerald-800"
                        }`}>
                          {dc.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleView(dc)}
                            title="View Details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(dc)}
                            title="Edit"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(dc)}
                            title="Delete"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 3. MATERIAL RETURN */}
        {activeTab === "return" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="p-3.5">Return Number</th>
                  <th className="p-3.5">Source Site / Origin</th>
                  <th className="p-3.5">Receiving Warehouse</th>
                  <th className="p-3.5">Return Date</th>
                  <th className="p-3.5">Reason for Return</th>
                  <th className="p-3.5 text-right">Total Value</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReturns.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="p-8 text-center text-slate-400 font-medium">
                      No material returns recorded.
                    </td>
                  </tr>
                ) : (
                  filteredReturns.map((ret) => {
                    const retVal =
                      Number(ret.totalValue ?? 0) ||
                      (ret.items || []).reduce((s, it) => s + Number(it.value ?? (Number(it.qty) || 0) * Number(it.rate ?? 0)), 0);
                    return (
                    <tr key={ret.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono font-bold text-indigo-700">{ret.returnNumber}</td>
                      <td className="p-3.5 font-bold text-slate-900">{ret.sourceDescription}</td>
                      <td className="p-3.5 text-slate-600">{ret.receivingWarehouse}</td>
                      <td className="p-3.5 text-slate-500">{ret.returnDate}</td>
                      <td className="p-3.5 text-slate-700 max-w-xs">{ret.reason || "—"}</td>
                      <td className="p-3.5 text-right font-bold text-slate-900">{formatINR(retVal)}</td>
                      <td className="p-3.5 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                          ret.status === "Draft"
                            ? "bg-slate-200 text-slate-700"
                            : "bg-emerald-100 text-emerald-800"
                        }`}>
                          {ret.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleView(ret)}
                            title="View Details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(ret)}
                            title="Edit"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(ret)}
                            title="Delete"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 4. STOCK TRANSFER */}
        {activeTab === "transfer" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="p-3.5">Transfer Code</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">From Location</th>
                  <th className="p-3.5">To Destination</th>
                  <th className="p-3.5">Stock Items Transferred</th>
                  <th className="p-3.5 text-right">Total Value</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMtns.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="p-8 text-center text-slate-400 font-medium">
                      No stock transfers found.
                    </td>
                  </tr>
                ) : (
                  filteredMtns.map((tr) => {
                    const trVal =
                      Number(tr.totalValue ?? 0) ||
                      (tr.items || []).reduce((s, it) => s + Number(it.value ?? (Number(it.qty) || 0) * Number(it.rate ?? 0)), 0);
                    return (
                    <tr key={tr.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono font-bold text-blue-700">{tr.mtnNumber}</td>
                      <td className="p-3.5 text-slate-500">{tr.date}</td>
                      <td className="p-3.5 font-semibold text-slate-900">{tr.sourceWarehouse}</td>
                      <td className="p-3.5 font-semibold text-slate-900">{tr.destinationWarehouse || "—"}</td>
                      <td className="p-3.5 text-slate-700">
                        {tr.items?.map((it, idx) => (
                          <div key={idx} className="truncate">• {it.qty}x {it.name || it.sku}</div>
                        ))}
                      </td>
                      <td className="p-3.5 text-right font-bold text-slate-900">{formatINR(trVal)}</td>
                      <td className="p-3.5 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          tr.status === "Draft"
                            ? "bg-slate-200 text-slate-700"
                            : "bg-blue-100 text-blue-800"
                        }`}>
                          {tr.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleView(tr)}
                            title="View Details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(tr)}
                            title="Edit"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(tr)}
                            title="Delete"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 5. STOCK ADJUSTMENT */}
        {activeTab === "adjustment" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="p-3.5">Adjustment No.</th>
                  <th className="p-3.5">Warehouse Location</th>
                  <th className="p-3.5">Audit Date</th>
                  <th className="p-3.5">Adjustment Reason / Type</th>
                  <th className="p-3.5">Items & Physical Discrepancy</th>
                  <th className="p-3.5 text-right">Net Value</th>
                  <th className="p-3.5">Adjusted By</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAdjustments.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="p-8 text-center text-slate-400 font-medium">
                      No stock adjustments found.
                    </td>
                  </tr>
                ) : (
                  filteredAdjustments.map((adj) => {
                    const adjVal =
                      Number(adj.totalValue ?? 0) ||
                      (adj.items || []).reduce((s, it) => s + Number(it.value ?? (Number(it.diff) || 0) * Number(it.rate ?? 0)), 0);
                    return (
                    <tr key={adj.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono font-bold text-purple-700">{adj.adjNumber}</td>
                      <td className="p-3.5 font-bold text-slate-900">{adj.warehouseName}</td>
                      <td className="p-3.5 text-slate-500">{adj.date}</td>
                      <td className="p-3.5">
                        <div className="font-semibold text-slate-800">{adj.adjustmentType}</div>
                        <div className="text-[11px] text-slate-400">{adj.reason}</div>
                      </td>
                      <td className="p-3.5">
                        {adj.items?.map((it, idx) => (
                          <div key={idx} className="text-xs">
                            <span className="font-semibold">{it.name}: </span>
                            <span>Sys {it.systemQty} → Phys {it.physicalQty} </span>
                            <span className={`font-mono font-bold ${it.diff < 0 ? "text-red-600" : "text-emerald-600"}`}>
                              ({it.diff > 0 ? `+${it.diff}` : it.diff})
                            </span>
                          </div>
                        ))}
                      </td>
                      <td className={`p-3.5 text-right font-bold ${adjVal < 0 ? "text-red-600" : "text-slate-900"}`}>
                        {formatINR(adjVal)}
                      </td>
                      <td className="p-3.5 font-semibold text-slate-700">{adj.adjustedBy}</td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleView(adj)}
                            title="View Details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(adj)}
                            title="Edit"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(adj)}
                            title="Delete"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── CREATE / EDIT MODAL ── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full animate-scale-up flex flex-col max-h-[92vh] overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
              <h2 className="text-lg font-bold text-slate-900">
                {isEditing ? "Edit " : "Create "}
                {activeTab === "mtn" && "Material Transfer Note"}
                {activeTab === "dc" && "Delivery Challan (Site Dispatch)"}
                {activeTab === "return" && "Material Return to Warehouse"}
                {activeTab === "transfer" && "Warehouse Stock Transfer"}
                {activeTab === "adjustment" && "Physical Stock Adjustment"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0">
              <div className="p-6 space-y-5 overflow-y-auto flex-1">
                {/* Delivery Challan Form */}
                {activeTab === "dc" && (
                  <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Dispatch Date
                        </label>
                        <input
                          type="date"
                          value={formData.dispatchDate || ""}
                          onChange={(e) => setFormData({ ...formData, dispatchDate: e.target.value })}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Dispatch Warehouse <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={formData.dispatchWarehouseId || ""}
                          onChange={(e) => {
                            const wh = warehouses.find((w) => String(w.id) === String(e.target.value));
                            setFormData({
                              ...formData,
                              dispatchWarehouseId: wh?.id || "",
                              dispatchWarehouse: wh?.name || ""
                            });
                          }}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        >
                          <option value="">Select warehouse...</option>
                          {warehouses.map((w) => (
                            <option key={w.id} value={w.id}>{w.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Customer Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.customerName || ""}
                          onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                          placeholder="e.g. Phoenix Mills Developers Ltd."
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Site / Project Location <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.siteName || ""}
                          onChange={(e) => setFormData({ ...formData, siteName: e.target.value })}
                          placeholder="e.g. Gate 2 Entry Lane"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Vehicle Number
                        </label>
                        <input
                          type="text"
                          value={formData.vehicleNumber || ""}
                          onChange={(e) => setFormData({ ...formData, vehicleNumber: e.target.value.toUpperCase() })}
                          placeholder="MH-12-PQ-8899"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 font-mono uppercase placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Transporter Name
                        </label>
                        <input
                          type="text"
                          value={formData.transporter || ""}
                          onChange={(e) => setFormData({ ...formData, transporter: e.target.value })}
                          placeholder="e.g. SafeXpress Logistics"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Dispatch Notes
                      </label>
                      <input
                        type="text"
                        value={formData.notes || ""}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        placeholder="Dispatch remarks or site reference..."
                        className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                    </div>
                  </div>
                )}

                {/* MTN Form (Matches Create Material Transfer Note screenshot) */}
                {activeTab === "mtn" && (
                  <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Date
                        </label>
                        <input
                          type="date"
                          value={formData.date || ""}
                          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Warehouse <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={formData.sourceWarehouse || ""}
                          onChange={(e) => {
                            const wh = warehouses.find((w) => w.name === e.target.value);
                            setFormData({
                              ...formData,
                              sourceWarehouse: e.target.value,
                              sourceWarehouseId: wh?.id || ""
                            });
                          }}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        >
                          {warehouses.length === 0 ? (
                            <option value="">Main Warehouse</option>
                          ) : (
                            warehouses.map((w) => (
                              <option key={w.id} value={w.name}>{w.name}</option>
                            ))
                          )}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Issued To <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.issuedTo || ""}
                          onChange={(e) => setFormData({ ...formData, issuedTo: e.target.value })}
                          placeholder="Site / Person / Department..."
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Department
                        </label>
                        <input
                          type="text"
                          value={formData.department || ""}
                          onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                          placeholder="e.g. Assembly / Installation"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Project
                        </label>
                        <input
                          type="text"
                          value={formData.project || ""}
                          onChange={(e) => setFormData({ ...formData, project: e.target.value })}
                          placeholder="e.g. South Plaza Parking"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Site
                        </label>
                        <input
                          type="text"
                          value={formData.site || ""}
                          onChange={(e) => setFormData({ ...formData, site: e.target.value })}
                          placeholder="e.g. Gate 2 Entry"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Purpose
                        </label>
                        <input
                          type="text"
                          value={formData.purpose || ""}
                          onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                          placeholder="Purpose of material issue..."
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Reference (MR / Work Order)
                        </label>
                        <input
                          type="text"
                          value={formData.referenceDoc || ""}
                          onChange={(e) => setFormData({ ...formData, referenceDoc: e.target.value })}
                          placeholder="e.g. MR-2026-0014"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Stock Transfer Form */}
                {activeTab === "transfer" && (
                  <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Transfer Date
                        </label>
                        <input
                          type="date"
                          value={formData.date || ""}
                          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Status
                        </label>
                        <select
                          value={formData.status || "In Transit"}
                          onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        >
                          <option value="Initiated">Initiated</option>
                          <option value="In Transit">In Transit</option>
                          <option value="Received">Received</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Source Warehouse <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={formData.sourceWarehouse || ""}
                          onChange={(e) => {
                            const wh = warehouses.find((w) => w.name === e.target.value);
                            setFormData({
                              ...formData,
                              sourceWarehouse: e.target.value,
                              sourceWarehouseId: wh?.id || ""
                            });
                          }}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        >
                          <option value="">Select source warehouse...</option>
                          {warehouses.map((w) => (
                            <option key={w.id} value={w.name}>{w.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Destination Warehouse <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={formData.destinationWarehouse || ""}
                          onChange={(e) => {
                            const wh = warehouses.find((w) => w.name === e.target.value);
                            setFormData({
                              ...formData,
                              destinationWarehouse: e.target.value,
                              destinationWarehouseId: wh?.id || ""
                            });
                          }}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        >
                          <option value="">Select destination warehouse...</option>
                          {warehouses.map((w) => (
                            <option key={w.id} value={w.name}>{w.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Purpose / Notes
                        </label>
                        <input
                          type="text"
                          value={formData.purpose || ""}
                          onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                          placeholder="e.g. Replenishing stock for regional branch"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Approved By
                        </label>
                        <input
                          type="text"
                          value={formData.approvedBy || ""}
                          onChange={(e) => setFormData({ ...formData, approvedBy: e.target.value })}
                          placeholder="e.g. Store Manager"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Material Return Form */}
                {activeTab === "return" && (
                  <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Return Date
                        </label>
                        <input
                          type="date"
                          value={formData.returnDate || ""}
                          onChange={(e) => setFormData({ ...formData, returnDate: e.target.value })}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Receiving Warehouse <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={formData.receivingWarehouse || ""}
                          onChange={(e) => {
                            const wh = warehouses.find((w) => w.name === e.target.value);
                            setFormData({
                              ...formData,
                              receivingWarehouse: e.target.value,
                              receivingWarehouseId: wh?.id || ""
                            });
                          }}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        >
                          <option value="">Select warehouse...</option>
                          {warehouses.map((w) => (
                            <option key={w.id} value={w.name}>{w.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Origin / Site Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.sourceDescription || ""}
                          onChange={(e) => setFormData({ ...formData, sourceDescription: e.target.value })}
                          placeholder="e.g. Cyber City Tech Park Gate 3"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Return Reason <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.reason || ""}
                          onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                          placeholder="e.g. Excess material after commissioning"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Inspection Notes
                      </label>
                      <input
                        type="text"
                        value={formData.notes || ""}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        placeholder="Condition of returned material..."
                        className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                    </div>
                  </div>
                )}

                {/* Stock Adjustment Form */}
                {activeTab === "adjustment" && (
                  <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Audit Date
                        </label>
                        <input
                          type="date"
                          value={formData.date || ""}
                          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Warehouse <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={formData.warehouseName || ""}
                          onChange={(e) => {
                            const wh = warehouses.find((w) => w.name === e.target.value);
                            setFormData({
                              ...formData,
                              warehouseName: e.target.value,
                              warehouseId: wh?.id || ""
                            });
                          }}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        >
                          <option value="">Select warehouse...</option>
                          {warehouses.map((w) => (
                            <option key={w.id} value={w.name}>{w.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Adjustment Type <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={formData.adjustmentType || "Physical Audit Reconciliation"}
                          onChange={(e) => setFormData({ ...formData, adjustmentType: e.target.value })}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        >
                          <option value="Physical Audit Reconciliation">Physical Audit Reconciliation</option>
                          <option value="Damaged Goods">Damaged Goods</option>
                          <option value="Shortage / Loss">Shortage / Loss</option>
                          <option value="Scrapped / Obsolete">Scrapped / Obsolete</option>
                          <option value="Surplus Found">Surplus Found</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Adjusted By
                        </label>
                        <input
                          type="text"
                          value={formData.adjustedBy || ""}
                          onChange={(e) => setFormData({ ...formData, adjustedBy: e.target.value })}
                          placeholder="e.g. Audit Lead"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Reason / Notes <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.reason || ""}
                        onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                        placeholder="Audit reconciliation notes..."
                        className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                    </div>
                  </div>
                )}

                {/* Items in Movement */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-slate-800">
                      {activeTab === "mtn"
                        ? "Items to Issue"
                        : activeTab === "adjustment"
                        ? "Physical Count Items"
                        : "Item Lines"}
                    </h3>
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedMovementSku}
                        onChange={(e) => setSelectedMovementSku(e.target.value)}
                        className="w-60 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      >
                        <option value="">Add product...</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.sku}>
                            {p.name} ({p.sku})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleAddMovementItem}
                        disabled={!selectedMovementSku}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>

                  {movementItems.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400 font-medium border border-dashed border-slate-200 rounded-xl bg-slate-50/40">
                      No items added
                    </div>
                  ) : activeTab === "adjustment" ? (
                    <div className="border border-slate-200 rounded-xl overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                          <tr>
                            <th className="py-2.5 px-3">Product</th>
                            <th className="py-2.5 px-2.5">UOM</th>
                            <th className="py-2.5 px-2.5 text-right">System Qty</th>
                            <th className="py-2.5 px-2.5 text-right">Physical Qty</th>
                            <th className="py-2.5 px-2.5 text-right">Diff</th>
                            <th className="py-2.5 px-2.5 text-right">Rate</th>
                            <th className="py-2.5 px-2.5 text-right">Value</th>
                            <th className="py-2.5 px-3">Reason</th>
                            <th className="py-2.5 px-2"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {movementItems.map((item, idx) => {
                            const sys = Number(item.systemQty) || 0;
                            const phys = Number(item.physicalQty) || 0;
                            const diff = phys - sys;
                            const rate = Number(item.rate ?? 0) || 0;
                            const diffVal = diff * rate;
                            return (
                              <tr key={`${item.sku}-${idx}`} className="hover:bg-slate-50/60">
                                <td className="py-2.5 px-3">
                                  <div className="font-semibold text-slate-800">{item.name}</div>
                                  <div className="text-[10px] font-mono text-slate-400">{item.sku}</div>
                                </td>
                                <td className="py-2.5 px-2.5 text-slate-600">{item.uom || "NOS"}</td>
                                <td className="py-2.5 px-2.5 text-right font-mono text-slate-600">{sys}</td>
                                <td className="py-2.5 px-2.5 text-right">
                                  <input
                                    type="number"
                                    min="0"
                                    value={item.physicalQty ?? 0}
                                    onChange={(e) => {
                                      const nextPhys = Math.max(0, Number(e.target.value) || 0);
                                      const updated = [...movementItems];
                                      const nextDiff = nextPhys - sys;
                                      updated[idx] = {
                                        ...updated[idx],
                                        physicalQty: nextPhys,
                                        diff: nextDiff,
                                        value: Number((nextDiff * rate).toFixed(2))
                                      };
                                      setMovementItems(updated);
                                    }}
                                    className="w-20 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs text-right focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                  />
                                </td>
                                <td className={`py-2.5 px-2.5 text-right font-mono font-bold ${
                                  diff < 0 ? "text-red-600" : diff > 0 ? "text-emerald-600" : "text-slate-500"
                                }`}>
                                  {diff > 0 ? `+${diff}` : diff}
                                </td>
                                <td className="py-2.5 px-2.5 text-right">
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={rate}
                                    onChange={(e) => {
                                      const nextRate = Math.max(0, Number(e.target.value) || 0);
                                      const updated = [...movementItems];
                                      updated[idx] = {
                                        ...updated[idx],
                                        rate: nextRate,
                                        value: Number((diff * nextRate).toFixed(2))
                                      };
                                      setMovementItems(updated);
                                    }}
                                    className="w-20 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs text-right focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                  />
                                </td>
                                <td className="py-2.5 px-2.5 text-right font-bold text-slate-900 whitespace-nowrap">
                                  {formatINR(diffVal)}
                                </td>
                                <td className="py-2.5 px-3">
                                  <input
                                    type="text"
                                    value={item.reason || ""}
                                    onChange={(e) => {
                                      const updated = [...movementItems];
                                      updated[idx] = { ...updated[idx], reason: e.target.value };
                                      setMovementItems(updated);
                                    }}
                                    placeholder="Item note..."
                                    className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                  />
                                </td>
                                <td className="py-2.5 px-2 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setMovementItems(movementItems.filter((_, i) => i !== idx))}
                                    className="p-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="border border-slate-200 rounded-xl overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                          <tr>
                            <th className="py-2.5 px-3.5 min-w-[180px]">Product</th>
                            <th className="py-2.5 px-2.5">UOM</th>
                            <th className="py-2.5 px-2.5 text-right">Available</th>
                            <th className="py-2.5 px-2.5 text-right">
                              {activeTab === "mtn"
                                ? "Issue Qty"
                                : activeTab === "dc"
                                ? "Dispatch Qty"
                                : activeTab === "return"
                                ? "Return Qty"
                                : "Transfer Qty"}
                            </th>
                            <th className="py-2.5 px-2.5 text-right">Rate</th>
                            <th className="py-2.5 px-3 text-right">Value</th>
                            <th className="py-2.5 px-2 w-8"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {movementItems.map((item, idx) => {
                            const avail = getProductStock(item.sku, activeWarehouseId);
                            const qty = Number(item.qty) || 0;
                            const rate = Number(item.rate ?? 0) || 0;
                            const val = qty * rate;
                            return (
                              <tr key={`${item.sku}-${idx}`} className="hover:bg-slate-50/60">
                                <td className="py-2.5 px-3.5 font-semibold text-slate-800">
                                  <div>{item.name}</div>
                                  <div className="text-[10px] font-mono text-slate-400">{item.sku}</div>
                                </td>
                                <td className="py-2.5 px-2.5 text-slate-600">{item.uom || "NOS"}</td>
                                <td className="py-2.5 px-2.5 text-right font-semibold text-slate-700">
                                  {avail.toLocaleString("en-IN")}
                                </td>
                                <td className="py-2.5 px-2.5 text-right">
                                  <input
                                    type="number"
                                    min="1"
                                    value={item.qty || 1}
                                    onChange={(e) => {
                                      const nextQty = Math.max(1, Number(e.target.value) || 1);
                                      const updated = [...movementItems];
                                      updated[idx] = {
                                        ...updated[idx],
                                        qty: nextQty,
                                        value: Number((nextQty * rate).toFixed(2))
                                      };
                                      setMovementItems(updated);
                                    }}
                                    className="w-20 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-right font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                  />
                                </td>
                                <td className="py-2.5 px-2.5 text-right">
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={rate}
                                    onChange={(e) => {
                                      const nextRate = Math.max(0, Number(e.target.value) || 0);
                                      const updated = [...movementItems];
                                      updated[idx] = {
                                        ...updated[idx],
                                        rate: nextRate,
                                        value: Number((qty * nextRate).toFixed(2))
                                      };
                                      setMovementItems(updated);
                                    }}
                                    className="w-24 px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-right font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                  />
                                </td>
                                <td className="py-2.5 px-3 text-right font-bold text-slate-900 whitespace-nowrap">
                                  {formatINR(val)}
                                </td>
                                <td className="py-2.5 px-2 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setMovementItems(movementItems.filter((_, i) => i !== idx))}
                                    className="p-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                                    title="Remove Item"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Total Value Box */}
                  {movementItems.length > 0 && (
                    <div className="flex justify-end">
                      <div className={`rounded-xl px-4 py-3 border flex items-center justify-between gap-8 text-xs min-w-[260px] ${
                        activeTab === "return"
                          ? "bg-emerald-50/70 border-emerald-200 text-emerald-800"
                          : activeTab === "transfer" || activeTab === "adjustment"
                          ? "bg-blue-50/70 border-blue-200 text-blue-800"
                          : "bg-orange-50/80 border-orange-200 text-orange-800"
                      }`}>
                        <div>
                          <div className="font-bold">
                            {activeTab === "mtn"
                              ? "Total Issue Value"
                              : activeTab === "dc"
                              ? "Total Dispatch Value"
                              : activeTab === "return"
                              ? "Total Return Value"
                              : activeTab === "transfer"
                              ? "Total Transfer Value"
                              : "Net Adjustment Value"}
                          </div>
                          {(activeTab === "mtn" || activeTab === "dc" || activeTab === "return") && (
                            <div className="text-[11px] opacity-85">
                              {activeTab === "mtn"
                                ? "Post MTN = Stock OUT"
                                : activeTab === "dc"
                                ? "Post Challan = Stock OUT"
                                : "Post Return = Stock IN"}
                            </div>
                          )}
                        </div>
                        <span className="font-extrabold text-sm whitespace-nowrap">
                          {formatINR(movementTotalValue)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-slate-100 bg-white flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <div className="flex items-center gap-2.5">
                  {(activeTab === "mtn" || activeTab === "dc" || activeTab === "return") && (
                    <button
                      type="button"
                      onClick={(e) => handleSave(e, "draft")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-slate-500" />
                      <span>Save Draft</span>
                    </button>
                  )}
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition cursor-pointer"
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>
                      {activeTab === "mtn"
                        ? "Post MTN (Stock OUT)"
                        : activeTab === "dc"
                        ? "Post Challan (Stock OUT)"
                        : activeTab === "return"
                        ? "Post Return (Stock IN)"
                        : isEditing
                        ? "Save Changes"
                        : "Record Movement"}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── VIEW DETAILS MODAL ── */}
      {viewModalOpen && viewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full animate-scale-up flex flex-col max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3">
                <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
                  <FileText className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {viewItem.mtnNumber || viewItem.dcNumber || viewItem.returnNumber || viewItem.adjNumber || `Record #${viewItem.id}`}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {viewItem.date || viewItem.dispatchDate || viewItem.returnDate || "Recorded"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {/* Status Badge */}
              {viewItem.status && (
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-xs font-bold text-slate-600">Status</span>
                  <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                    viewItem.status === "Draft"
                      ? "bg-slate-200 text-slate-700"
                      : viewItem.status === "Posted" || viewItem.status === "Dispatched" || viewItem.status === "Restocked" || viewItem.status === "Approved"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-blue-100 text-blue-800"
                  }`}>
                    {viewItem.status}
                  </span>
                </div>
              )}

              {/* Detailed Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                {viewItem.sourceWarehouse && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Warehouse</span>
                    <span className="font-semibold text-slate-800">{viewItem.sourceWarehouse}</span>
                  </div>
                )}
                {viewItem.issuedTo && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Issued To</span>
                    <span className="font-semibold text-slate-800">{viewItem.issuedTo}</span>
                  </div>
                )}
                {viewItem.destinationWarehouse && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Destination Warehouse</span>
                    <span className="font-semibold text-slate-800">{viewItem.destinationWarehouse}</span>
                  </div>
                )}
                {viewItem.department && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Department</span>
                    <span className="font-semibold text-slate-800">{viewItem.department}</span>
                  </div>
                )}
                {viewItem.project && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Project</span>
                    <span className="font-semibold text-slate-800">{viewItem.project}</span>
                  </div>
                )}
                {viewItem.site && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Site</span>
                    <span className="font-semibold text-slate-800">{viewItem.site}</span>
                  </div>
                )}
                {viewItem.referenceDoc && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Reference (MR / Work Order)</span>
                    <span className="font-semibold text-slate-800">{viewItem.referenceDoc}</span>
                  </div>
                )}
                {viewItem.customerName && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Customer / Client</span>
                    <span className="font-semibold text-slate-800">{viewItem.customerName}</span>
                  </div>
                )}
                {viewItem.siteName && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Site Location</span>
                    <span className="font-semibold text-slate-800">{viewItem.siteName}</span>
                  </div>
                )}
                {viewItem.dispatchWarehouse && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Dispatch Warehouse</span>
                    <span className="font-semibold text-slate-800">{viewItem.dispatchWarehouse}</span>
                  </div>
                )}
                {viewItem.vehicleNumber && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Vehicle & Transporter</span>
                    <span className="font-semibold text-slate-800">{viewItem.vehicleNumber} ({viewItem.transporter})</span>
                  </div>
                )}
                {viewItem.sourceDescription && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Return Site / Origin</span>
                    <span className="font-semibold text-slate-800">{viewItem.sourceDescription}</span>
                  </div>
                )}
                {viewItem.receivingWarehouse && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Receiving Warehouse</span>
                    <span className="font-semibold text-slate-800">{viewItem.receivingWarehouse}</span>
                  </div>
                )}
                {viewItem.warehouseName && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Audit Warehouse</span>
                    <span className="font-semibold text-slate-800">{viewItem.warehouseName}</span>
                  </div>
                )}
                {viewItem.adjustmentType && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Adjustment Type</span>
                    <span className="font-semibold text-slate-800">{viewItem.adjustmentType}</span>
                  </div>
                )}
                {viewItem.approvedBy && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Approved By</span>
                    <span className="font-semibold text-slate-800">{viewItem.approvedBy}</span>
                  </div>
                )}
                {viewItem.adjustedBy && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Adjusted By</span>
                    <span className="font-semibold text-slate-800">{viewItem.adjustedBy}</span>
                  </div>
                )}
              </div>

              {/* Reason / Purpose / Notes */}
              {(viewItem.purpose || viewItem.reason || viewItem.notes) && (
                <div className="p-3 bg-slate-50 rounded-xl text-xs">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Notes / Purpose / Reason</span>
                  <p className="text-slate-700">{viewItem.purpose || viewItem.reason || viewItem.notes}</p>
                </div>
              )}

              {/* Items List */}
              {viewItem.items && viewItem.items.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-700 mb-2">Item Line Details ({viewItem.items.length})</h4>
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="p-2.5">Item Name / SKU</th>
                          <th className="p-2.5">UOM</th>
                          <th className="p-2.5 text-right">Quantity</th>
                          <th className="p-2.5 text-right">Rate</th>
                          <th className="p-2.5 text-right">Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {viewItem.items.map((it, idx) => {
                          const qty =
                            it.qty !== undefined
                              ? Number(it.qty) || 0
                              : it.diff !== undefined
                              ? Number(it.diff)
                              : (Number(it.physicalQty) || 0) - (Number(it.systemQty) || 0);
                          const rate = Number(it.rate ?? 0) || 0;
                          const val = Number(it.value ?? qty * rate) || 0;
                          return (
                            <tr key={idx} className="hover:bg-slate-50/50">
                              <td className="p-2.5">
                                <div className="font-semibold text-slate-800">{it.name || it.sku}</div>
                                {it.sku && <div className="text-[10px] font-mono text-slate-400">{it.sku}</div>}
                              </td>
                              <td className="p-2.5 text-slate-600">{it.uom || "NOS"}</td>
                              <td className="p-2.5 text-right font-mono font-bold text-slate-700">
                                {it.physicalQty !== undefined
                                  ? `Sys: ${it.systemQty} → Phys: ${it.physicalQty}`
                                  : it.qty || 1}
                              </td>
                              <td className="p-2.5 text-right text-slate-700">{formatINR(rate)}</td>
                              <td className="p-2.5 text-right font-bold text-slate-900">{formatINR(val)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-3 flex justify-end">
                    <div className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900 flex items-center gap-4">
                      <span>Total Value</span>
                      <span className="text-sm font-black">
                        {formatINR(
                          viewItem.totalValue ??
                            viewItem.items.reduce(
                              (s, it) => s + Number(it.value ?? (Number(it.qty ?? it.diff ?? 0) * Number(it.rate ?? 0))),
                              0
                            )
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* View Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-100 bg-white flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setViewModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = viewItem;
                  setViewModalOpen(false);
                  handleEdit(target);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5 text-slate-500" />
                <span>Edit</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
