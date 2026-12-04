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

  // View Details Modal state
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);

  useEffect(() => {
    setActiveTab(getTabFromPath(location.pathname));
  }, [location.pathname]);

  const loadData = async () => {
    try {
      const [mtnList, dcList, retList, adjList, whList, prodList] = await Promise.all([
        InventoryService.getMTNs(),
        InventoryService.getDeliveryChallans(),
        InventoryService.getMaterialReturns(),
        InventoryService.getStockAdjustments(),
        InventoryService.getWarehouses(),
        InventoryService.getProducts()
      ]);
      setMtns(mtnList);
      setDcs(dcList);
      setReturns(retList);
      setAdjustments(adjList);
      setWarehouses(whList);
      setProducts(prodList);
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
    const wh1 = warehouses[0]?.name || "Central Assembly Plant - Pune";
    const wh2 = warehouses[1]?.name || "Mumbai Regional Distribution Hub";
    const prod = products[0] || {};

    if (activeTab === "mtn") {
      setFormData({
        sourceWarehouse: wh1,
        destinationWarehouse: wh2,
        purpose: "Project staging replenishment",
        approvedBy: "Pravin Dare",
        status: "In Transit"
      });
      setMovementItems([{ sku: prod.sku, name: prod.name, qty: 2 }]);
    } else if (activeTab === "dc") {
      setFormData({
        customerName: "Phoenix Mills Developers Ltd.",
        siteName: "Phoenix Mall Parking - Viman Nagar",
        dispatchWarehouse: wh1,
        vehicleNumber: "MH-12-PQ-8899",
        transporter: "SafeXpress Logistics",
        notes: "Materials dispatched for entry lane installation"
      });
      setMovementItems([{ sku: prod.sku, name: prod.name, qty: 2 }]);
    } else if (activeTab === "return") {
      setFormData({
        sourceDescription: "Cyber City Tech Park Gate 3",
        receivingWarehouse: wh1,
        receivingWarehouseId: warehouses[0]?.id || 1,
        reason: "Excess material returned from project site",
        notes: "Returned units checked and approved for restocking"
      });
      setMovementItems([{ sku: products[5]?.sku || prod.sku, name: products[5]?.name || prod.name, qty: 2 }]);
    } else if (activeTab === "transfer") {
      setFormData({
        sourceWarehouse: wh1,
        destinationWarehouse: wh2,
        purpose: "Inter-warehouse stock balancing",
        approvedBy: "Store Manager",
        status: "Initiated"
      });
      setMovementItems([{ sku: prod.sku, name: prod.name, qty: 5 }]);
    } else if (activeTab === "adjustment") {
      setFormData({
        warehouseName: wh1,
        warehouseId: warehouses[0]?.id || 1,
        adjustmentType: "Physical Audit Reconciliation",
        reason: "Physical count reconciliation during monthly cycle audit",
        adjustedBy: "Audit Lead"
      });
      setMovementItems([
        { sku: products[3]?.sku || prod.sku, name: products[3]?.name || prod.name, systemQty: 45, physicalQty: 44, diff: -1, reason: "1 damaged in handling" }
      ]);
    }
    setModalOpen(true);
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
    setFormData({ ...item });
    setMovementItems(item.items && item.items.length > 0 ? [...item.items] : []);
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

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const transferType = activeTab === "transfer" ? "transfer" : "mtn";
      if (isEditing) {
        if (activeTab === "mtn" || activeTab === "transfer") {
          await InventoryService.updateMTN(editingId, { ...formData, transferType, items: movementItems });
        } else if (activeTab === "dc") {
          await InventoryService.updateDeliveryChallan(editingId, { ...formData, items: movementItems });
        } else if (activeTab === "return") {
          await InventoryService.updateMaterialReturn(editingId, { ...formData, items: movementItems });
        } else if (activeTab === "adjustment") {
          await InventoryService.updateStockAdjustment(editingId, { ...formData, items: movementItems });
        }
      } else {
        if (activeTab === "mtn" || activeTab === "transfer") {
          await InventoryService.saveMTN({ ...formData, transferType, items: movementItems });
        } else if (activeTab === "dc") {
          await InventoryService.saveDeliveryChallan({ ...formData, items: movementItems });
        } else if (activeTab === "return") {
          await InventoryService.saveMaterialReturn({ ...formData, items: movementItems });
        } else if (activeTab === "adjustment") {
          await InventoryService.saveStockAdjustment({ ...formData, items: movementItems });
        }
      }

      await loadData();
      setModalOpen(false);
      Swal.fire({
        icon: "success",
        title: isEditing ? "Record Updated Successfully!" : "Movement Recorded & Warehouse Stock Updated!",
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
                  <th className="p-3.5">Source Warehouse</th>
                  <th className="p-3.5">Destination Warehouse</th>
                  <th className="p-3.5">Purpose / Reason</th>
                  <th className="p-3.5">Approved By</th>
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
                  filteredMtns.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono font-bold text-blue-700">{m.mtnNumber}</td>
                      <td className="p-3.5 text-slate-500">{m.date}</td>
                      <td className="p-3.5 font-semibold text-slate-800">{m.sourceWarehouse}</td>
                      <td className="p-3.5 font-semibold text-slate-800">{m.destinationWarehouse}</td>
                      <td className="p-3.5 text-slate-600 max-w-xs truncate">{m.purpose}</td>
                      <td className="p-3.5 text-slate-700">{m.approvedBy}</td>
                      <td className="p-3.5 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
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
                  ))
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
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDcs.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="p-8 text-center text-slate-400 font-medium">
                      No delivery challans found.
                    </td>
                  </tr>
                ) : (
                  filteredDcs.map((dc) => (
                    <tr key={dc.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono font-bold text-blue-700">{dc.dcNumber}</td>
                      <td className="p-3.5 font-bold text-slate-900">{dc.customerName}</td>
                      <td className="p-3.5 font-semibold text-slate-800">{dc.siteName}</td>
                      <td className="p-3.5 text-slate-600">{dc.dispatchWarehouse}</td>
                      <td className="p-3.5 text-slate-500">{dc.dispatchDate}</td>
                      <td className="p-3.5 font-mono text-slate-600">
                        <div>{dc.vehicleNumber}</div>
                        <div className="text-[10px] text-slate-400 font-sans">{dc.transporter}</div>
                      </td>
                      <td className="p-3.5 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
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
                  ))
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
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReturns.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-slate-400 font-medium">
                      No material returns recorded.
                    </td>
                  </tr>
                ) : (
                  filteredReturns.map((ret) => (
                    <tr key={ret.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono font-bold text-indigo-700">{ret.returnNumber}</td>
                      <td className="p-3.5 font-bold text-slate-900">{ret.sourceDescription}</td>
                      <td className="p-3.5 text-slate-600">{ret.receivingWarehouse}</td>
                      <td className="p-3.5 text-slate-500">{ret.returnDate}</td>
                      <td className="p-3.5 text-slate-700 max-w-xs">{ret.reason}</td>
                      <td className="p-3.5 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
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
                  ))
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
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMtns.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-slate-400 font-medium">
                      No stock transfers found.
                    </td>
                  </tr>
                ) : (
                  filteredMtns.map((tr) => (
                    <tr key={tr.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono font-bold text-blue-700">{tr.mtnNumber}</td>
                      <td className="p-3.5 text-slate-500">{tr.date}</td>
                      <td className="p-3.5 font-semibold text-slate-900">{tr.sourceWarehouse}</td>
                      <td className="p-3.5 font-semibold text-slate-900">{tr.destinationWarehouse}</td>
                      <td className="p-3.5 text-slate-700">
                        {tr.items?.map((it, idx) => (
                          <div key={idx} className="truncate">• {it.qty}x {it.name || it.sku}</div>
                        ))}
                      </td>
                      <td className="p-3.5 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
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
                  ))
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
                  <th className="p-3.5">Adjusted By</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAdjustments.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-slate-400 font-medium">
                      No stock adjustments found.
                    </td>
                  </tr>
                ) : (
                  filteredAdjustments.map((adj) => (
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── CREATE / EDIT MODAL ── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 animate-scale-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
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
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Delivery Challan Form */}
              {activeTab === "dc" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Customer Name *</label>
                      <input
                        type="text"
                        required
                        value={formData.customerName || ""}
                        onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Site / Project Location *</label>
                      <input
                        type="text"
                        required
                        value={formData.siteName || ""}
                        onChange={(e) => setFormData({ ...formData, siteName: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Vehicle Number</label>
                      <input
                        type="text"
                        value={formData.vehicleNumber || ""}
                        onChange={(e) => setFormData({ ...formData, vehicleNumber: e.target.value.toUpperCase() })}
                        placeholder="MH-12-PQ-8899"
                        className="w-full px-3 py-2 border rounded-xl text-xs font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Transporter Name</label>
                      <input
                        type="text"
                        value={formData.transporter || ""}
                        onChange={(e) => setFormData({ ...formData, transporter: e.target.value })}
                        placeholder="SafeXpress Logistics"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Dispatch Notes</label>
                    <input
                      type="text"
                      value={formData.notes || ""}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Dispatch remarks or site reference..."
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                </>
              )}

              {/* MTN / Stock Transfer Form */}
              {(activeTab === "mtn" || activeTab === "transfer") && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Source Warehouse *</label>
                      <select
                        value={formData.sourceWarehouse}
                        onChange={(e) => setFormData({ ...formData, sourceWarehouse: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      >
                        {warehouses.map((w) => (
                          <option key={w.id} value={w.name}>{w.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Destination Warehouse *</label>
                      <select
                        value={formData.destinationWarehouse}
                        onChange={(e) => setFormData({ ...formData, destinationWarehouse: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      >
                        {warehouses.map((w) => (
                          <option key={w.id} value={w.name}>{w.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Purpose / Notes</label>
                    <input
                      type="text"
                      value={formData.purpose || ""}
                      onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                      placeholder="e.g. Replenishing finished barrier stock"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Approved By</label>
                    <input
                      type="text"
                      value={formData.approvedBy || ""}
                      onChange={(e) => setFormData({ ...formData, approvedBy: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                </>
              )}

              {/* Material Return Form */}
              {activeTab === "return" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Origin / Site Name *</label>
                      <input
                        type="text"
                        required
                        value={formData.sourceDescription || ""}
                        onChange={(e) => setFormData({ ...formData, sourceDescription: e.target.value })}
                        placeholder="e.g. Cyber City Tech Park"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Receiving Warehouse</label>
                      <select
                        value={formData.receivingWarehouse}
                        onChange={(e) => setFormData({ ...formData, receivingWarehouse: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      >
                        {warehouses.map((w) => (
                          <option key={w.id} value={w.name}>{w.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Return Reason *</label>
                    <input
                      type="text"
                      required
                      value={formData.reason || ""}
                      onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                      placeholder="e.g. Excess material after project commissioning"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                </>
              )}

              {/* Stock Adjustment Form */}
              {activeTab === "adjustment" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Warehouse *</label>
                      <select
                        value={formData.warehouseName}
                        onChange={(e) => setFormData({ ...formData, warehouseName: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      >
                        {warehouses.map((w) => (
                          <option key={w.id} value={w.name}>{w.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Adjustment Type *</label>
                      <select
                        value={formData.adjustmentType || "Physical Audit Reconciliation"}
                        onChange={(e) => setFormData({ ...formData, adjustmentType: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      >
                        <option value="Physical Audit Reconciliation">Physical Audit Reconciliation</option>
                        <option value="Damaged Goods">Damaged Goods</option>
                        <option value="Shortage / Loss">Shortage / Loss</option>
                        <option value="Scrapped / Obsolete">Scrapped / Obsolete</option>
                        <option value="Surplus Found">Surplus Found</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Reason / Notes *</label>
                    <input
                      type="text"
                      required
                      value={formData.reason || ""}
                      onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                      placeholder="Audit reconciliation notes..."
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Adjusted By</label>
                    <input
                      type="text"
                      value={formData.adjustedBy || ""}
                      onChange={(e) => setFormData({ ...formData, adjustedBy: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                </>
              )}

              {/* Items in Movement */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Item Lines to Move</label>
                {movementItems.map((item, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 mb-2">
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={item.sku}
                        onChange={(e) => {
                          const p = products.find((prod) => prod.sku === e.target.value);
                          const updated = [...movementItems];
                          updated[idx] = { ...updated[idx], sku: p.sku, name: p.name };
                          setMovementItems(updated);
                        }}
                        className="px-2 py-1.5 border rounded-lg text-xs"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.sku}>{p.name} ({p.sku})</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        value={item.qty || 1}
                        onChange={(e) => {
                          const updated = [...movementItems];
                          updated[idx].qty = Number(e.target.value);
                          setMovementItems(updated);
                        }}
                        placeholder="Quantity"
                        className="px-2 py-1.5 border rounded-lg text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition cursor-pointer"
                >
                  {isEditing ? "Save Changes" : "Record Movement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── VIEW DETAILS MODAL ── */}
      {viewModalOpen && viewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full p-6 animate-scale-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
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
                onClick={() => setViewModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Status Badge */}
              {viewItem.status && (
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-xs font-bold text-slate-600">Status</span>
                  <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-blue-100 text-blue-800">
                    {viewItem.status}
                  </span>
                </div>
              )}

              {/* Detailed Grid */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                {viewItem.sourceWarehouse && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Source Warehouse</span>
                    <span className="font-semibold text-slate-800">{viewItem.sourceWarehouse}</span>
                  </div>
                )}
                {viewItem.destinationWarehouse && (
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Destination Warehouse</span>
                    <span className="font-semibold text-slate-800">{viewItem.destinationWarehouse}</span>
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
                          <th className="p-2.5 text-right">Quantity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {viewItem.items.map((it, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="p-2.5">
                              <div className="font-semibold text-slate-800">{it.name || it.sku}</div>
                              {it.sku && <div className="text-[10px] font-mono text-slate-400">{it.sku}</div>}
                            </td>
                            <td className="p-2.5 text-right font-mono font-bold text-slate-700">
                              {it.qty || (it.physicalQty ? `Sys: ${it.systemQty} → Phys: ${it.physicalQty}` : 1)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Close Button */}
              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  onClick={() => setViewModalOpen(false)}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-900 text-white transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
