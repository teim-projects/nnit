import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Factory,
  ClipboardList,
  ShoppingCart,
  CheckCircle2,
  Plus,
  Search,
  Check,
  X,
  FileText,
  Truck,
  ArrowRight,
  IndianRupee,
  Calendar,
  AlertCircle,
  Eye,
  Edit2,
  Trash2
} from "lucide-react";
import Swal from "sweetalert2";
import { InventoryService } from "../../services/inventoryService";

export default function InventoryProcurement() {
  const location = useLocation();
  const navigate = useNavigate();

  const getTabFromPath = (pathname) => {
    if (pathname.includes("grn")) return "grn";
    if (pathname.includes("purchase-orders")) return "pos";
    if (pathname.includes("material-requisitions")) return "requisitions";
    return "vendors";
  };

  const [activeTab, setActiveTab] = useState(() => getTabFromPath(location.pathname));
  const [search, setSearch] = useState("");

  const [vendors, setVendors] = useState([]);
  const [requisitions, setRequisitions] = useState([]);
  const [pos, setPos] = useState([]);
  const [grns, setGrns] = useState([]);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);

  // Create / Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({});
  const [poItems, setPoItems] = useState([]);
  const [grnItems, setGrnItems] = useState([]);
  const [mrItems, setMrItems] = useState([]);

  // View Details Modal State
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);

  useEffect(() => {
    setActiveTab(getTabFromPath(location.pathname));
  }, [location.pathname]);

  const loadData = () => {
    setVendors(InventoryService.getVendors());
    setRequisitions(InventoryService.getRequisitions());
    setPos(InventoryService.getPurchaseOrders());
    setGrns(InventoryService.getGRNs());
    setProducts(InventoryService.getProducts());
    setWarehouses(InventoryService.getWarehouses());
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTabChange = (tab, path) => {
    setActiveTab(tab);
    setSearch("");
    navigate(path);
  };

  // Open Create Modal
  const openCreateModal = () => {
    setIsEditing(false);
    setEditingId(null);

    if (activeTab === "vendors") {
      setFormData({
        name: "",
        code: `VEN-00${vendors.length + 1}`,
        gstin: "",
        contactPerson: "",
        email: "",
        phone: "",
        city: "Pune",
        state: "Maharashtra",
        paymentTerms: "Net 30 Days",
        rating: 4.8,
        status: "Active"
      });
    } else if (activeTab === "requisitions") {
      setFormData({
        requestedBy: "Pravin Dare (Project Lead)",
        departmentProject: "South Plaza Parking Automation",
        requiredDate: new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0],
        priority: "High",
        purpose: "Urgent material required for client installation"
      });
      setMrItems([
        { sku: products[2]?.sku || "CMP-BARRIER-CABINET", name: products[2]?.name || "Barrier Cabinet", qty: 2, notes: "" }
      ]);
    } else if (activeTab === "pos") {
      const v = vendors[0];
      const wh = warehouses[0];
      setFormData({
        vendorId: v?.id || 1,
        vendorName: v?.name || "",
        warehouseId: wh?.id || 1,
        warehouseName: wh?.name || "",
        expectedDate: new Date(Date.now() + 10 * 86400000).toISOString().split("T")[0],
        notes: "Standard purchase order terms apply."
      });
      setPoItems([
        {
          sku: products[2]?.sku || "CMP-BARRIER-CABINET",
          name: products[2]?.name || "Barrier Cabinet",
          orderedQty: 5,
          unitPrice: products[2]?.costPrice || 9500,
          taxRate: 18
        }
      ]);
    } else if (activeTab === "grn") {
      const openPo = pos.find((p) => p.status !== "Completed") || pos[0];
      setFormData({
        poNumber: openPo ? openPo.poNumber : "",
        vendorName: openPo ? openPo.vendorName : vendors[0]?.name,
        warehouseId: openPo ? openPo.warehouseId : 1,
        warehouseName: openPo ? openPo.warehouseName : warehouses[0]?.name,
        challanNo: `INV-V-${Math.floor(1000 + Math.random() * 9000)}`,
        receivedBy: "Warehouse Stores Team",
        notes: "Inspected and verified goods on dock."
      });
      if (openPo && openPo.items) {
        setGrnItems(openPo.items.map((i) => ({
          sku: i.sku,
          name: i.name,
          receivedQty: i.orderedQty,
          acceptedQty: i.orderedQty,
          rejectedQty: 0,
          remarks: "OK - Quality Checked"
        })));
      } else {
        setGrnItems([
          {
            sku: products[2]?.sku || "CMP-BARRIER-CABINET",
            name: products[2]?.name || "Barrier Cabinet",
            receivedQty: 5,
            acceptedQty: 5,
            rejectedQty: 0,
            remarks: "Passed Inspection"
          }
        ]);
      }
    }
    setModalOpen(true);
  };

  // Open Edit Modal
  const handleEdit = (item) => {
    setIsEditing(true);
    setEditingId(item.id);
    setFormData({ ...item });

    if (activeTab === "requisitions") {
      setMrItems(item.items ? [...item.items] : []);
    } else if (activeTab === "pos") {
      setPoItems(item.items ? [...item.items] : []);
    } else if (activeTab === "grn") {
      setGrnItems(item.items ? [...item.items] : []);
    }

    setModalOpen(true);
  };

  // Open View Modal
  const handleView = (item) => {
    setViewItem(item);
    setViewModalOpen(true);
  };

  // Delete Item
  const handleDelete = (item) => {
    const itemName = item.name || item.code || item.mrNumber || item.poNumber || item.grnNumber || "this record";
    Swal.fire({
      title: "Delete Confirmation",
      text: `Are you sure you want to delete ${itemName}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Yes, delete it!"
    }).then((result) => {
      if (result.isConfirmed) {
        if (activeTab === "vendors") {
          InventoryService.deleteVendor(item.id);
        } else if (activeTab === "requisitions") {
          InventoryService.deleteRequisition(item.id);
        } else if (activeTab === "pos") {
          InventoryService.deletePurchaseOrder(item.id);
        } else if (activeTab === "grn") {
          InventoryService.deleteGRN(item.id);
        }

        loadData();
        Swal.fire({
          icon: "success",
          title: "Deleted!",
          text: `${itemName} has been deleted.`,
          timer: 1500,
          showConfirmButton: false
        });
      }
    });
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (activeTab === "vendors") {
      InventoryService.saveVendor({ ...formData, ...(isEditing ? { id: editingId } : {}) });
    } else if (activeTab === "requisitions") {
      InventoryService.saveRequisition({ ...formData, ...(isEditing ? { id: editingId } : {}), items: mrItems });
    } else if (activeTab === "pos") {
      const subtotal = poItems.reduce((sum, item) => sum + (Number(item.orderedQty) || 0) * (Number(item.unitPrice) || 0), 0);
      const tax = subtotal * 0.18;
      const total = subtotal + tax;
      InventoryService.savePurchaseOrder({
        ...formData,
        ...(isEditing ? { id: editingId } : {}),
        subtotal,
        tax,
        total,
        items: poItems
      });
    } else if (activeTab === "grn") {
      InventoryService.saveGRN({
        ...formData,
        ...(isEditing ? { id: editingId } : {}),
        items: grnItems
      });
    }

    loadData();
    setModalOpen(false);
    Swal.fire({
      icon: "success",
      title: isEditing
        ? "Updated Successfully!"
        : activeTab === "grn"
        ? "GRN Received & Warehouse Stock Increased!"
        : "Procurement Record Saved!",
      timer: 1600,
      showConfirmButton: false
    });
  };

  // Convert Requisition to PO
  const handleApproveMR = (mrId) => {
    InventoryService.updateRequisitionStatus(mrId, "Approved");
    loadData();
    Swal.fire("Approved!", "Material Requisition approved for purchasing.", "success");
  };

  // Quick 1-Click Receive GRN from PO
  const handleReceiveFromPO = (po) => {
    setActiveTab("grn");
    navigate("/inventory/grn");
    setFormData({
      poNumber: po.poNumber,
      vendorName: po.vendorName,
      warehouseId: po.warehouseId || 1,
      warehouseName: po.warehouseName || warehouses[0]?.name,
      challanNo: `CHALLAN-${Math.floor(1000 + Math.random() * 9000)}`,
      receivedBy: "Dock Storekeeper",
      notes: `Goods received against Purchase Order ${po.poNumber}`
    });
    setGrnItems(po.items.map((it) => ({
      sku: it.sku,
      name: it.name,
      receivedQty: it.orderedQty,
      acceptedQty: it.orderedQty,
      rejectedQty: 0,
      remarks: "Received in Good Condition"
    })));
    setIsEditing(false);
    setEditingId(null);
    setModalOpen(true);
  };

  // Filtered lists for search
  const filteredVendors = vendors.filter((v) =>
    (v.name || "").toLowerCase().includes(search.toLowerCase()) ||
    (v.code || "").toLowerCase().includes(search.toLowerCase()) ||
    (v.contactPerson || "").toLowerCase().includes(search.toLowerCase()) ||
    (v.gstin || "").toLowerCase().includes(search.toLowerCase())
  );

  const filteredRequisitions = requisitions.filter((mr) =>
    (mr.mrNumber || "").toLowerCase().includes(search.toLowerCase()) ||
    (mr.departmentProject || "").toLowerCase().includes(search.toLowerCase()) ||
    (mr.requestedBy || "").toLowerCase().includes(search.toLowerCase())
  );

  const filteredPos = pos.filter((p) =>
    (p.poNumber || "").toLowerCase().includes(search.toLowerCase()) ||
    (p.vendorName || "").toLowerCase().includes(search.toLowerCase()) ||
    (p.warehouseName || "").toLowerCase().includes(search.toLowerCase())
  );

  const filteredGrns = grns.filter((g) =>
    (g.grnNumber || "").toLowerCase().includes(search.toLowerCase()) ||
    (g.poNumber || "").toLowerCase().includes(search.toLowerCase()) ||
    (g.vendorName || "").toLowerCase().includes(search.toLowerCase()) ||
    (g.challanNo || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-5 lg:p-6 space-y-5 w-full pb-16">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 mb-1 uppercase tracking-wider">
            <span>Inventory ERP</span>
            <span>•</span>
            <span>Procurement Lifecycle</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Material Purchasing & Goods Receipt (GRN)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            <b>Typical Flow:</b> Vendor → Purchase Order (PO) → Goods Receipt Note (GRN) → Warehouse stock increases automatically.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition transform hover:scale-105 active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>
            {activeTab === "vendors"
              ? "New Vendor"
              : activeTab === "requisitions"
              ? "New Material Request"
              : activeTab === "pos"
              ? "Create Purchase Order"
              : "Generate GRN"}
          </span>
        </button>
      </div>

      {/* ── TABS NAVIGATION ── */}
      <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2 overflow-x-auto">
        {[
          { id: "vendors", label: "Vendors", icon: Factory, path: "/inventory/procurement" },
          { id: "requisitions", label: "Material Requisition", icon: ClipboardList, path: "/inventory/material-requisitions" },
          { id: "pos", label: "Purchase Orders", icon: ShoppingCart, path: "/inventory/purchase-orders" },
          { id: "grn", label: "GRN (Goods Receipt)", icon: CheckCircle2, path: "/inventory/grn" }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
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

      {/* ── PROCUREMENT CONTENT TABLE ── */}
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
            {activeTab === "vendors" && `${filteredVendors.length} Registered Suppliers`}
            {activeTab === "requisitions" && `${filteredRequisitions.length} Requisitions`}
            {activeTab === "pos" && `${filteredPos.length} Purchase Orders`}
            {activeTab === "grn" && `${filteredGrns.length} Verified Receipts`}
          </span>
        </div>

        {/* 1. VENDORS */}
        {activeTab === "vendors" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="p-3.5">Vendor Code</th>
                  <th className="p-3.5">Company Name</th>
                  <th className="p-3.5">GSTIN</th>
                  <th className="p-3.5">Contact Person</th>
                  <th className="p-3.5">Phone / Email</th>
                  <th className="p-3.5">Payment Terms</th>
                  <th className="p-3.5 text-center">Rating</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredVendors.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="p-8 text-center text-slate-400 font-medium">
                      No vendors found. Click "New Vendor" to add one.
                    </td>
                  </tr>
                ) : (
                  filteredVendors.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono font-bold text-blue-700">{v.code}</td>
                      <td className="p-3.5 font-bold text-slate-900">{v.name}</td>
                      <td className="p-3.5 font-mono text-slate-600">{v.gstin || "—"}</td>
                      <td className="p-3.5 font-semibold text-slate-800">{v.contactPerson}</td>
                      <td className="p-3.5 text-slate-500">
                        <div>{v.phone}</div>
                        <div className="text-[11px] text-blue-600">{v.email}</div>
                      </td>
                      <td className="p-3.5 text-slate-600 font-medium">{v.paymentTerms}</td>
                      <td className="p-3.5 text-center font-bold text-amber-600">★ {v.rating}</td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleView(v)}
                            title="View Vendor Details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(v)}
                            title="Edit Vendor"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(v)}
                            title="Delete Vendor"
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

        {/* 2. MATERIAL REQUISITION */}
        {activeTab === "requisitions" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="p-3.5">MR Number</th>
                  <th className="p-3.5">Requested By</th>
                  <th className="p-3.5">Department / Site Project</th>
                  <th className="p-3.5">Required Date</th>
                  <th className="p-3.5">Priority</th>
                  <th className="p-3.5">Items Required</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRequisitions.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="p-8 text-center text-slate-400 font-medium">
                      No material requisitions found. Click "New Material Request" to add one.
                    </td>
                  </tr>
                ) : (
                  filteredRequisitions.map((mr) => (
                    <tr key={mr.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono font-bold text-indigo-700">{mr.mrNumber}</td>
                      <td className="p-3.5 font-semibold text-slate-800">{mr.requestedBy}</td>
                      <td className="p-3.5 text-slate-700">{mr.departmentProject}</td>
                      <td className="p-3.5 text-slate-500">{mr.requiredDate}</td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                          mr.priority === "Urgent" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                        }`}>
                          {mr.priority}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-600">
                        {mr.items?.map((it, idx) => (
                          <div key={idx} className="truncate max-w-xs">• {it.qty}x {it.name || it.sku}</div>
                        ))}
                      </td>
                      <td className="p-3.5 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          mr.status === "Approved" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                        }`}>
                          {mr.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {mr.status === "Pending" ? (
                            <button
                              onClick={() => handleApproveMR(mr.id)}
                              className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px] hover:bg-emerald-700 transition"
                            >
                              Approve
                            </button>
                          ) : null}
                          <button
                            onClick={() => handleView(mr)}
                            title="View Requisition Details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(mr)}
                            title="Edit Requisition"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(mr)}
                            title="Delete Requisition"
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

        {/* 3. PURCHASE ORDERS */}
        {activeTab === "pos" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="p-3.5">PO Number</th>
                  <th className="p-3.5">Vendor</th>
                  <th className="p-3.5">Delivery Warehouse</th>
                  <th className="p-3.5">Order Date</th>
                  <th className="p-3.5">Expected Delivery</th>
                  <th className="p-3.5 text-right">Total Amount (₹)</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPos.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="p-8 text-center text-slate-400 font-medium">
                      No purchase orders found. Click "Create Purchase Order" to add one.
                    </td>
                  </tr>
                ) : (
                  filteredPos.map((po) => (
                    <tr key={po.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono font-bold text-blue-700">{po.poNumber}</td>
                      <td className="p-3.5 font-bold text-slate-900">{po.vendorName}</td>
                      <td className="p-3.5 text-slate-600">{po.warehouseName}</td>
                      <td className="p-3.5 text-slate-500">{po.orderDate}</td>
                      <td className="p-3.5 text-slate-500">{po.expectedDate}</td>
                      <td className="p-3.5 text-right font-mono font-extrabold text-slate-900">
                        ₹ {Number(po.total).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                      </td>
                      <td className="p-3.5 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          po.status === "Completed"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-blue-100 text-blue-800"
                        }`}>
                          {po.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {po.status !== "Completed" && (
                            <button
                              onClick={() => handleReceiveFromPO(po)}
                              className="px-2 py-1 rounded-lg bg-blue-600 text-white font-bold text-[10px] hover:bg-blue-700 transition cursor-pointer"
                            >
                              Receive GRN
                            </button>
                          )}
                          <button
                            onClick={() => handleView(po)}
                            title="View PO Details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(po)}
                            title="Edit PO"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(po)}
                            title="Delete PO"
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

        {/* 4. GRN (GOODS RECEIPT NOTE) */}
        {activeTab === "grn" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="p-3.5">GRN Number</th>
                  <th className="p-3.5">PO Ref</th>
                  <th className="p-3.5">Vendor</th>
                  <th className="p-3.5">Receiving Warehouse</th>
                  <th className="p-3.5">Received Date</th>
                  <th className="p-3.5">Challan / Invoice No</th>
                  <th className="p-3.5">Received By</th>
                  <th className="p-3.5 text-center">Stock Effect</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredGrns.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="p-8 text-center text-slate-400 font-medium">
                      No GRN records found. Click "Generate GRN" to add one.
                    </td>
                  </tr>
                ) : (
                  filteredGrns.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono font-bold text-indigo-700">{g.grnNumber}</td>
                      <td className="p-3.5 font-mono text-slate-600">{g.poNumber || "Direct"}</td>
                      <td className="p-3.5 font-bold text-slate-900">{g.vendorName}</td>
                      <td className="p-3.5 text-slate-700 font-semibold">{g.warehouseName}</td>
                      <td className="p-3.5 text-slate-500">{g.receivedDate}</td>
                      <td className="p-3.5 font-mono text-slate-600">{g.challanNo}</td>
                      <td className="p-3.5 text-slate-600">{g.receivedBy}</td>
                      <td className="p-3.5 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 flex items-center justify-center gap-1">
                          <Check className="w-3 h-3" /> Stock Added
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleView(g)}
                            title="View GRN Details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(g)}
                            title="Edit GRN"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(g)}
                            title="Delete GRN"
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
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full p-6 animate-scale-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">
                {isEditing ? "Edit " : "Create "}
                {activeTab === "vendors" && (isEditing ? "Supplier / Vendor" : "New Supplier / Vendor")}
                {activeTab === "requisitions" && "Material Requisition"}
                {activeTab === "pos" && "Purchase Order (PO)"}
                {activeTab === "grn" && "Goods Receipt Note (GRN)"}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Vendor Form */}
              {activeTab === "vendors" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Company / Vendor Name *</label>
                      <input
                        type="text"
                        required
                        value={formData.name || ""}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Magnetix Drive Systems"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Vendor Code *</label>
                      <input
                        type="text"
                        required
                        value={formData.code || ""}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                        className="w-full px-3 py-2 border rounded-xl text-xs uppercase font-mono"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">GSTIN Number</label>
                      <input
                        type="text"
                        value={formData.gstin || ""}
                        onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                        placeholder="27AABCM8821Q1ZV"
                        className="w-full px-3 py-2 border rounded-xl text-xs font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Contact Person</label>
                      <input
                        type="text"
                        value={formData.contactPerson || ""}
                        onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                        placeholder="e.g. Sanjay Verma"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Phone</label>
                      <input
                        type="text"
                        value={formData.phone || ""}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+91 99201 55432"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                      <input
                        type="email"
                        value={formData.email || ""}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="sales@vendor.com"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Payment Terms</label>
                      <select
                        value={formData.paymentTerms || "Net 30 Days"}
                        onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      >
                        <option value="Net 15 Days">Net 15 Days</option>
                        <option value="Net 30 Days">Net 30 Days</option>
                        <option value="Net 45 Days">Net 45 Days</option>
                        <option value="Advance 100%">Advance 100%</option>
                        <option value="Advance 20% Net 30">Advance 20% Net 30</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Rating</label>
                      <input
                        type="number"
                        step="0.1"
                        min="1"
                        max="5"
                        value={formData.rating || 4.5}
                        onChange={(e) => setFormData({ ...formData, rating: Number(e.target.value) })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Purchase Order Form */}
              {activeTab === "pos" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Supplier / Vendor *</label>
                      <select
                        value={formData.vendorId}
                        onChange={(e) => {
                          const v = vendors.find((v) => v.id === Number(e.target.value));
                          setFormData({ ...formData, vendorId: v?.id, vendorName: v?.name });
                        }}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      >
                        {vendors.map((v) => (
                          <option key={v.id} value={v.id}>{v.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Receiving Warehouse *</label>
                      <select
                        value={formData.warehouseId}
                        onChange={(e) => {
                          const wh = warehouses.find((w) => w.id === Number(e.target.value));
                          setFormData({ ...formData, warehouseId: wh?.id, warehouseName: wh?.name });
                        }}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      >
                        {warehouses.map((w) => (
                          <option key={w.id} value={w.id}>{w.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Expected Delivery Date</label>
                      <input
                        type="date"
                        value={formData.expectedDate || ""}
                        onChange={(e) => setFormData({ ...formData, expectedDate: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">PO Status</label>
                      <select
                        value={formData.status || "Sent to Vendor"}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Sent to Vendor">Sent to Vendor</option>
                        <option value="Partially Received">Partially Received</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </div>
                  </div>

                  {/* PO Line Items */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-xs font-bold text-slate-700">PO Line Items</label>
                      <button
                        type="button"
                        onClick={() => {
                          const p = products[0];
                          setPoItems([...poItems, { sku: p?.sku || "NEW-ITEM", name: p?.name || "Item", orderedQty: 1, unitPrice: p?.costPrice || 1000, taxRate: 18 }]);
                        }}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-800"
                      >
                        + Add Item
                      </button>
                    </div>
                    {poItems.map((item, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 mb-2">
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={item.sku}
                            onChange={(e) => {
                              const p = products.find((prod) => prod.sku === e.target.value);
                              const updated = [...poItems];
                              updated[idx] = { ...updated[idx], sku: p.sku, name: p.name, unitPrice: p.costPrice };
                              setPoItems(updated);
                            }}
                            className="px-2 py-1.5 border rounded-lg text-xs"
                          >
                            {products.map((p) => (
                              <option key={p.id} value={p.sku}>{p.name} ({p.sku})</option>
                            ))}
                          </select>
                          <div className="flex gap-2">
                            <input
                              type="number"
                              min="1"
                              value={item.orderedQty}
                              onChange={(e) => {
                                const updated = [...poItems];
                                updated[idx].orderedQty = Number(e.target.value);
                                setPoItems(updated);
                              }}
                              placeholder="Qty"
                              className="w-20 px-2 py-1.5 border rounded-lg text-xs"
                            />
                            <input
                              type="number"
                              value={item.unitPrice}
                              onChange={(e) => {
                                const updated = [...poItems];
                                updated[idx].unitPrice = Number(e.target.value);
                                setPoItems(updated);
                              }}
                              placeholder="Rate"
                              className="w-28 px-2 py-1.5 border rounded-lg text-xs"
                            />
                            {poItems.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setPoItems(poItems.filter((_, i) => i !== idx))}
                                className="text-red-500 hover:text-red-700 px-1"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* GRN Form */}
              {activeTab === "grn" && (
                <>
                  <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-800 mb-2">
                    <b>Stock Effect:</b> Confirming this GRN will automatically increment available warehouse stock!
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">PO Reference</label>
                      <input
                        type="text"
                        value={formData.poNumber || ""}
                        onChange={(e) => setFormData({ ...formData, poNumber: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Vendor Invoice / Challan No *</label>
                      <input
                        type="text"
                        required
                        value={formData.challanNo || ""}
                        onChange={(e) => setFormData({ ...formData, challanNo: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Receiving Warehouse *</label>
                    <select
                      value={formData.warehouseId}
                      onChange={(e) => {
                        const wh = warehouses.find((w) => w.id === Number(e.target.value));
                        setFormData({ ...formData, warehouseId: wh?.id, warehouseName: wh?.name });
                      }}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    >
                      {warehouses.map((w) => (
                        <option key={w.id} value={w.id}>{w.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* GRN items verification */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">Received Goods Verification</label>
                    {grnItems.map((item, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 mb-2">
                        <div className="font-bold text-xs text-slate-900">{item.name} ({item.sku})</div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <span className="text-[10px] text-slate-500 block">Received Qty</span>
                            <input
                              type="number"
                              value={item.receivedQty}
                              onChange={(e) => {
                                const updated = [...grnItems];
                                updated[idx].receivedQty = Number(e.target.value);
                                updated[idx].acceptedQty = Number(e.target.value);
                                setGrnItems(updated);
                              }}
                              className="w-full px-2 py-1 border rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <span className="text-[10px] text-emerald-600 font-bold block">Accepted Qty</span>
                            <input
                              type="number"
                              value={item.acceptedQty}
                              onChange={(e) => {
                                const updated = [...grnItems];
                                updated[idx].acceptedQty = Number(e.target.value);
                                setGrnItems(updated);
                              }}
                              className="w-full px-2 py-1 border rounded-lg text-xs border-emerald-300 bg-emerald-50/50"
                            />
                          </div>
                          <div>
                            <span className="text-[10px] text-red-500 block">Rejected Qty</span>
                            <input
                              type="number"
                              value={item.rejectedQty || 0}
                              onChange={(e) => {
                                const updated = [...grnItems];
                                updated[idx].rejectedQty = Number(e.target.value);
                                setGrnItems(updated);
                              }}
                              className="w-full px-2 py-1 border rounded-lg text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* Material Requisition Form */}
              {activeTab === "requisitions" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Requested By *</label>
                      <input
                        type="text"
                        required
                        value={formData.requestedBy || ""}
                        onChange={(e) => setFormData({ ...formData, requestedBy: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Project Site / Dept *</label>
                      <input
                        type="text"
                        required
                        value={formData.departmentProject || ""}
                        onChange={(e) => setFormData({ ...formData, departmentProject: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Required Date *</label>
                      <input
                        type="date"
                        required
                        value={formData.requiredDate || ""}
                        onChange={(e) => setFormData({ ...formData, requiredDate: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Priority</label>
                      <select
                        value={formData.priority || "High"}
                        onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      >
                        <option value="Urgent">Urgent</option>
                        <option value="High">High</option>
                        <option value="Normal">Normal</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Purpose / Notes</label>
                    <textarea
                      rows={2}
                      value={formData.purpose || ""}
                      onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                </>
              )}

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
                  {isEditing ? "Update Changes" : "Confirm & Save"}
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
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-blue-50 text-blue-600 font-bold">
                  {activeTab === "vendors" && <Factory className="w-5 h-5" />}
                  {activeTab === "requisitions" && <ClipboardList className="w-5 h-5" />}
                  {activeTab === "pos" && <ShoppingCart className="w-5 h-5" />}
                  {activeTab === "grn" && <CheckCircle2 className="w-5 h-5" />}
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {activeTab === "vendors" && `Vendor Details: ${viewItem.name}`}
                    {activeTab === "requisitions" && `Material Requisition: ${viewItem.mrNumber}`}
                    {activeTab === "pos" && `Purchase Order: ${viewItem.poNumber}`}
                    {activeTab === "grn" && `Goods Receipt Note: ${viewItem.grnNumber}`}
                  </h2>
                  <span className="text-[11px] font-mono text-slate-400">ID #{viewItem.id}</span>
                </div>
              </div>
              <button
                onClick={() => setViewModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* View Details Content */}
            <div className="space-y-4 text-xs">
              {/* Vendor View */}
              {activeTab === "vendors" && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Vendor Code</span>
                    <span className="font-mono font-bold text-blue-700 text-sm">{viewItem.code}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Company Name</span>
                    <span className="font-bold text-slate-900 text-sm">{viewItem.name}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">GSTIN</span>
                    <span className="font-mono text-slate-800">{viewItem.gstin || "—"}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Contact Person</span>
                    <span className="font-semibold text-slate-900">{viewItem.contactPerson || "—"}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Phone Number</span>
                    <span className="font-semibold text-slate-800">{viewItem.phone || "—"}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Email Address</span>
                    <span className="text-blue-600">{viewItem.email || "—"}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Payment Terms</span>
                    <span className="font-medium text-slate-800">{viewItem.paymentTerms || "Net 30 Days"}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Supplier Rating</span>
                    <span className="font-bold text-amber-600 text-sm">★ {viewItem.rating || "5.0"}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 col-span-2">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">City / Location</span>
                    <span className="text-slate-800">{viewItem.city ? `${viewItem.city}, ${viewItem.state || "Maharashtra"}` : "Maharashtra, India"}</span>
                  </div>
                </div>
              )}

              {/* Requisition View */}
              {activeTab === "requisitions" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">MR Number</span>
                      <span className="font-mono font-bold text-indigo-700 text-sm">{viewItem.mrNumber}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Status</span>
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        viewItem.status === "Approved" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                      }`}>
                        {viewItem.status}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Requested By</span>
                      <span className="font-semibold text-slate-900">{viewItem.requestedBy}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Department / Site</span>
                      <span className="font-semibold text-slate-900">{viewItem.departmentProject}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Required Date</span>
                      <span className="text-slate-800">{viewItem.requiredDate}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Priority</span>
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        viewItem.priority === "Urgent" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                      }`}>
                        {viewItem.priority}
                      </span>
                    </div>
                  </div>

                  {viewItem.purpose && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold mb-1">Purpose / Notes</span>
                      <p className="text-slate-700">{viewItem.purpose}</p>
                    </div>
                  )}

                  <div>
                    <h3 className="font-bold text-slate-900 mb-2">Required Line Items</h3>
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 font-bold border-b border-slate-100">
                          <tr>
                            <th className="p-2">Item Name / SKU</th>
                            <th className="p-2 text-right">Quantity</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {viewItem.items?.map((it, idx) => (
                            <tr key={idx}>
                              <td className="p-2">
                                <div className="font-semibold text-slate-800">{it.name}</div>
                                <div className="text-[10px] font-mono text-slate-400">{it.sku}</div>
                              </td>
                              <td className="p-2 text-right font-bold text-slate-900">{it.qty}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Purchase Order View */}
              {activeTab === "pos" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">PO Number</span>
                      <span className="font-mono font-bold text-blue-700 text-sm">{viewItem.poNumber}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Status</span>
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        viewItem.status === "Completed" ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"
                      }`}>
                        {viewItem.status}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Vendor</span>
                      <span className="font-bold text-slate-900">{viewItem.vendorName}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Warehouse</span>
                      <span className="font-semibold text-slate-800">{viewItem.warehouseName}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Order Date</span>
                      <span className="text-slate-800">{viewItem.orderDate}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Expected Delivery</span>
                      <span className="text-slate-800">{viewItem.expectedDate}</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900 mb-2">Ordered Components</h3>
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 font-bold border-b border-slate-100">
                          <tr>
                            <th className="p-2">Item</th>
                            <th className="p-2 text-center">Qty</th>
                            <th className="p-2 text-right">Unit Price</th>
                            <th className="p-2 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {viewItem.items?.map((it, idx) => (
                            <tr key={idx}>
                              <td className="p-2">
                                <div className="font-semibold text-slate-800">{it.name}</div>
                                <div className="text-[10px] font-mono text-slate-400">{it.sku}</div>
                              </td>
                              <td className="p-2 text-center font-bold text-slate-900">{it.orderedQty}</td>
                              <td className="p-2 text-right text-slate-700 font-mono">₹{Number(it.unitPrice).toLocaleString()}</td>
                              <td className="p-2 text-right font-bold text-slate-900 font-mono">
                                ₹{(Number(it.orderedQty) * Number(it.unitPrice)).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-slate-50 border-t border-slate-200 font-bold">
                          <tr>
                            <td colSpan="3" className="p-2 text-right text-slate-600">Total (incl. GST 18%):</td>
                            <td className="p-2 text-right text-blue-700 font-mono text-xs">
                              ₹{Number(viewItem.total).toLocaleString()}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* GRN View */}
              {activeTab === "grn" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">GRN Number</span>
                      <span className="font-mono font-bold text-indigo-700 text-sm">{viewItem.grnNumber}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">PO Reference</span>
                      <span className="font-mono font-bold text-blue-700">{viewItem.poNumber || "Direct"}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Vendor</span>
                      <span className="font-bold text-slate-900">{viewItem.vendorName}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Receiving Warehouse</span>
                      <span className="font-semibold text-slate-800">{viewItem.warehouseName}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Received Date</span>
                      <span className="text-slate-800">{viewItem.receivedDate}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Challan / Invoice</span>
                      <span className="font-mono font-bold text-slate-900">{viewItem.challanNo}</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900 mb-2">Verified Goods</h3>
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 font-bold border-b border-slate-100">
                          <tr>
                            <th className="p-2">Item</th>
                            <th className="p-2 text-center">Received</th>
                            <th className="p-2 text-center">Accepted</th>
                            <th className="p-2 text-center">Rejected</th>
                            <th className="p-2">Remarks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {viewItem.items?.map((it, idx) => (
                            <tr key={idx}>
                              <td className="p-2 font-semibold text-slate-800">{it.name || it.sku}</td>
                              <td className="p-2 text-center text-slate-700">{it.receivedQty}</td>
                              <td className="p-2 text-center font-bold text-emerald-700">{it.acceptedQty}</td>
                              <td className="p-2 text-center text-red-600">{it.rejectedQty || 0}</td>
                              <td className="p-2 text-slate-500 text-[11px]">{it.remarks || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* View Modal Footer */}
            <div className="flex items-center justify-end gap-2 pt-4 mt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setViewModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 transition cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewModalOpen(false);
                  handleEdit(viewItem);
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-xs transition cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit Record</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
