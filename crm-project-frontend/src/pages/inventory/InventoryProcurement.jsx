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
  Trash2,
  Star,
  Download,
  ExternalLink,
  Loader2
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
  const [selectedMrProductSku, setSelectedMrProductSku] = useState("");
  const [selectedPoProductSku, setSelectedPoProductSku] = useState("");
  const [selectedGrnProductSku, setSelectedGrnProductSku] = useState("");

  // View Details Modal State
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);

  // PO PDF Preview Modal State
  const [poPdfModalOpen, setPoPdfModalOpen] = useState(false);
  const [poPdfUrl, setPoPdfUrl] = useState("");
  const [poPdfTitle, setPoPdfTitle] = useState("");
  const [poPdfTarget, setPoPdfTarget] = useState(null);
  const [poPdfLoadingId, setPoPdfLoadingId] = useState(null);
  const [poPdfDownloadingId, setPoPdfDownloadingId] = useState(null);

  const todayISO = () => new Date().toISOString().split("T")[0];

  const formatINR = (val) =>
    `₹${(Number(val) || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;

  const getProductCurrentStock = (sku, warehouseId) => {
    const prod = products.find((p) => p.sku === sku);
    if (!prod || !prod.stocks) return 0;
    if (warehouseId && prod.stocks[warehouseId] !== undefined) {
      return Number(prod.stocks[warehouseId]) || 0;
    }
    return Object.values(prod.stocks).reduce((sum, v) => sum + (Number(v) || 0), 0);
  };

  const computePoLine = (item) => {
    const qty = Number(item.orderedQty) || 0;
    const rate = Number(item.unitPrice) || 0;
    const disc = Math.min(100, Math.max(0, Number(item.discountPercent) || 0));
    const gstRate = Math.max(0, Number(item.taxRate ?? 18));
    const taxable = qty * rate * (1 - disc / 100);
    const gstAmount = taxable * (gstRate / 100);
    const total = taxable + gstAmount;
    return { taxable, gstRate, gstAmount, total };
  };

  const poTotals = poItems.reduce(
    (acc, item) => {
      const { taxable, gstAmount, total } = computePoLine(item);
      return {
        subtotal: acc.subtotal + taxable,
        gst: acc.gst + gstAmount,
        grandTotal: acc.grandTotal + total
      };
    },
    { subtotal: 0, gst: 0, grandTotal: 0 }
  );

  const grnTotalValue = grnItems.reduce((sum, item) => {
    const accepted = Number(item.acceptedQty) || 0;
    const rate = Number(item.rate ?? item.unitPrice ?? 0) || 0;
    return sum + accepted * rate;
  }, 0);

  const mrTotalValue = mrItems.reduce((sum, item) => {
    const qty = Number(item.qty) || 0;
    const rate = Number(item.rate ?? 0) || 0;
    return sum + qty * rate;
  }, 0);

  const buildGrnItemsFromPo = (po) => {
    if (!po || !Array.isArray(po.items)) return [];
    return po.items.map((i) => {
      const prod = products.find((p) => p.sku === i.sku);
      const poQty = Number(i.orderedQty) || 0;
      return {
        sku: i.sku,
        name: i.name || prod?.name || i.sku,
        uom: i.uom || prod?.uom || "NOS",
        poQty,
        receivedQty: poQty,
        acceptedQty: poQty,
        rejectedQty: 0,
        rate: Number(i.unitPrice ?? prod?.costPrice ?? 0),
        remarks: "OK - Quality Checked"
      };
    });
  };

  useEffect(() => {
    setActiveTab(getTabFromPath(location.pathname));
  }, [location.pathname]);

  const loadData = async () => {
    try {
      const [venRes, mrRes, poRes, grnRes, prodRes, whRes] = await Promise.allSettled([
        InventoryService.getVendors(),
        InventoryService.getRequisitions(),
        InventoryService.getPurchaseOrders(),
        InventoryService.getGRNs(),
        InventoryService.getProducts(),
        InventoryService.getWarehouses()
      ]);
      if (venRes.status === "fulfilled") setVendors(venRes.value);
      if (mrRes.status === "fulfilled") setRequisitions(mrRes.value);
      if (poRes.status === "fulfilled") setPos(poRes.value);
      if (grnRes.status === "fulfilled") setGrns(grnRes.value);
      if (prodRes.status === "fulfilled") setProducts(prodRes.value);
      if (whRes.status === "fulfilled") setWarehouses(whRes.value);
    } catch (err) {
      console.error("Failed to load procurement data:", err);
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

  // Open Create Modal
  const openCreateModal = () => {
    setIsEditing(false);
    setEditingId(null);
    setSelectedMrProductSku("");
    setSelectedPoProductSku("");
    setSelectedGrnProductSku("");

    const defaultWh = warehouses[0];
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
        pan: "",
        creditDays: 30,
        paymentTerms: "Net 30 Days",
        rating: 4.8,
        status: "Active"
      });
    } else if (activeTab === "requisitions") {
      setFormData({
        requestDate: todayISO(),
        requiredDate: "",
        requestedBy: "",
        department: "",
        project: "",
        site: "",
        warehouseId: defaultWh?.id || "",
        warehouseName: defaultWh?.name || "Main Warehouse",
        priority: "Medium",
        purpose: "",
        status: "Pending"
      });
      setMrItems([]);
    } else if (activeTab === "pos") {
      setFormData({
        vendorId: "",
        vendorName: "",
        orderDate: todayISO(),
        warehouseId: defaultWh?.id || "",
        warehouseName: defaultWh?.name || "Main Warehouse",
        expectedDate: "",
        referenceProject: "",
        notes: "",
        status: "Sent to Vendor"
      });
      setPoItems([]);
    } else if (activeTab === "grn") {
      const openPo = pos.find((p) => p.status !== "Completed" && p.status !== "Draft") || pos[0];
      setFormData({
        poNumber: openPo ? openPo.poNumber : "",
        vendorName: openPo ? openPo.vendorName : "",
        warehouseId: openPo?.warehouseId || defaultWh?.id || "",
        warehouseName: openPo?.warehouseName || defaultWh?.name || "Main Warehouse",
        receivedDate: todayISO(),
        challanNo: "",
        invoiceDate: todayISO(),
        receivedBy: "Store Manager",
        notes: "",
        status: "Verified & Stored"
      });
      if (openPo && openPo.items) {
        setGrnItems(buildGrnItemsFromPo(openPo));
      } else {
        setGrnItems([]);
      }
    }
    setModalOpen(true);
  };

  // Open Edit Modal
  const handleEdit = (item) => {
    setIsEditing(true);
    setEditingId(item.id);
    setSelectedMrProductSku("");
    setSelectedPoProductSku("");
    setSelectedGrnProductSku("");

    if (activeTab === "requisitions") {
      setFormData({
        ...item,
        requestDate: item.requestDate || todayISO(),
        requiredDate: item.requiredDate || "",
        requestedBy: item.requestedBy || "",
        department: item.department || item.departmentProject || "",
        project: item.project || "",
        site: item.site || "",
        warehouseId: item.warehouseId || warehouses[0]?.id || "",
        warehouseName: item.warehouseName || warehouses[0]?.name || "Main Warehouse",
        priority: item.priority || "Medium",
        purpose: item.purpose || ""
      });
      setMrItems(
        (item.items || []).map((it) => {
          const prod = products.find((p) => p.sku === it.sku);
          const qty = Number(it.qty) || 1;
          const rate = Number(it.rate ?? prod?.costPrice ?? 0);
          return {
            ...it,
            uom: it.uom || prod?.uom || "NOS",
            qty,
            rate,
            value: Number((qty * rate).toFixed(2)),
            notes: it.notes || ""
          };
        })
      );
    } else if (activeTab === "pos") {
      setFormData({
        ...item,
        vendorId: item.vendorId || "",
        vendorName: item.vendorName || "",
        orderDate: item.orderDate || todayISO(),
        warehouseId: item.warehouseId || warehouses[0]?.id || "",
        warehouseName: item.warehouseName || warehouses[0]?.name || "Main Warehouse",
        expectedDate: item.expectedDate || "",
        referenceProject: item.referenceProject || item.notes || ""
      });
      setPoItems(
        (item.items || []).map((it) => {
          const prod = products.find((p) => p.sku === it.sku);
          return {
            ...it,
            uom: it.uom || prod?.uom || "NOS",
            orderedQty: Number(it.orderedQty) || 1,
            unitPrice: Number(it.unitPrice ?? prod?.costPrice ?? 0),
            discountPercent: Number(it.discountPercent || 0),
            taxRate: Number(it.taxRate ?? 18)
          };
        })
      );
    } else if (activeTab === "grn") {
      const linkedPo = pos.find((p) => p.poNumber === item.poNumber);
      setFormData({
        ...item,
        poNumber: item.poNumber || "",
        receivedDate: item.receivedDate || todayISO(),
        invoiceDate: item.invoiceDate || item.receivedDate || todayISO(),
        warehouseId: item.warehouseId || warehouses[0]?.id || "",
        warehouseName: item.warehouseName || warehouses[0]?.name || "Main Warehouse",
        receivedBy: item.receivedBy || "Store Manager"
      });
      setGrnItems(
        (item.items || []).map((it) => {
          const prod = products.find((p) => p.sku === it.sku);
          const poLine = linkedPo?.items?.find((pi) => pi.sku === it.sku);
          const receivedQty = Number(it.receivedQty) || 0;
          const acceptedQty = Number(it.acceptedQty) || 0;
          return {
            ...it,
            uom: it.uom || prod?.uom || "NOS",
            poQty: Number(it.poQty ?? poLine?.orderedQty ?? receivedQty),
            receivedQty,
            acceptedQty,
            rejectedQty: Number(it.rejectedQty ?? Math.max(0, receivedQty - acceptedQty)),
            rate: Number(it.rate ?? poLine?.unitPrice ?? prod?.costPrice ?? 0)
          };
        })
      );
    } else {
      setFormData({ ...item });
    }

    setModalOpen(true);
  };

  // Add item handlers for MR, PO, GRN
  const handleAddMrItem = () => {
    if (!selectedMrProductSku) return;
    const prod = products.find((p) => p.sku === selectedMrProductSku);
    if (!prod) return;
    const defaultRate = Number(prod.costPrice) || 0;
    const existingIdx = mrItems.findIndex((i) => i.sku === prod.sku);
    if (existingIdx >= 0) {
      const updated = [...mrItems];
      const nextQty = (Number(updated[existingIdx].qty) || 0) + 1;
      const rate = Number(updated[existingIdx].rate ?? defaultRate) || 0;
      updated[existingIdx] = {
        ...updated[existingIdx],
        qty: nextQty,
        rate,
        value: Number((nextQty * rate).toFixed(2))
      };
      setMrItems(updated);
    } else {
      setMrItems([
        ...mrItems,
        {
          sku: prod.sku,
          name: prod.name,
          uom: prod.uom || "NOS",
          qty: 1,
          rate: defaultRate,
          value: Number(defaultRate.toFixed(2)),
          notes: ""
        }
      ]);
    }
    setSelectedMrProductSku("");
  };

  const handleAddPoItem = () => {
    if (!selectedPoProductSku) return;
    const prod = products.find((p) => p.sku === selectedPoProductSku);
    if (!prod) return;
    const existingIdx = poItems.findIndex((i) => i.sku === prod.sku);
    if (existingIdx >= 0) {
      const updated = [...poItems];
      updated[existingIdx] = {
        ...updated[existingIdx],
        orderedQty: (Number(updated[existingIdx].orderedQty) || 0) + 1
      };
      setPoItems(updated);
    } else {
      setPoItems([
        ...poItems,
        {
          sku: prod.sku,
          name: prod.name,
          uom: prod.uom || "NOS",
          orderedQty: 1,
          unitPrice: Number(prod.costPrice) || 0,
          discountPercent: 0,
          taxRate: Number(prod.gstRate ?? 18)
        }
      ]);
    }
    setSelectedPoProductSku("");
  };

  const handleAddGrnItem = () => {
    if (!selectedGrnProductSku) return;
    const prod = products.find((p) => p.sku === selectedGrnProductSku);
    if (!prod) return;
    const existingIdx = grnItems.findIndex((i) => i.sku === prod.sku);
    if (existingIdx >= 0) {
      const updated = [...grnItems];
      const nextRec = (Number(updated[existingIdx].receivedQty) || 0) + 1;
      const nextAcc = (Number(updated[existingIdx].acceptedQty) || 0) + 1;
      updated[existingIdx] = {
        ...updated[existingIdx],
        receivedQty: nextRec,
        acceptedQty: nextAcc,
        rejectedQty: Math.max(0, nextRec - nextAcc)
      };
      setGrnItems(updated);
    } else {
      setGrnItems([
        ...grnItems,
        {
          sku: prod.sku,
          name: prod.name,
          uom: prod.uom || "NOS",
          poQty: 0,
          receivedQty: 1,
          acceptedQty: 1,
          rejectedQty: 0,
          rate: Number(prod.costPrice) || 0,
          remarks: "Direct Receipt"
        }
      ]);
    }
    setSelectedGrnProductSku("");
  };

  const handleGrnPoChange = (poNum) => {
    if (!poNum || poNum === "__DIRECT__") {
      setFormData({
        ...formData,
        poNumber: "",
        vendorName: formData.vendorName || vendors[0]?.name || "Direct Vendor"
      });
      if (poNum === "__DIRECT__") setGrnItems([]);
      return;
    }
    const selectedPo = pos.find((p) => p.poNumber === poNum);
    if (selectedPo) {
      setFormData({
        ...formData,
        poNumber: selectedPo.poNumber,
        vendorName: selectedPo.vendorName,
        warehouseId: selectedPo.warehouseId || formData.warehouseId,
        warehouseName: selectedPo.warehouseName || formData.warehouseName
      });
      setGrnItems(buildGrnItemsFromPo(selectedPo));
    }
  };

  // Open View Modal
  const handleView = (item) => {
    setViewItem(item);
    setViewModalOpen(true);
  };

  const closePoPdfModal = () => {
    setPoPdfModalOpen(false);
    if (poPdfUrl) {
      URL.revokeObjectURL(poPdfUrl);
    }
    setPoPdfUrl("");
    setPoPdfTitle("");
    setPoPdfTarget(null);
  };

  const handleViewPoPdf = async (po) => {
    if (!po?.id) return;
    setPoPdfLoadingId(po.id);
    try {
      const blob = await InventoryService.fetchPurchaseOrderPdfBlob(po.id, { download: false });
      const blobUrl = URL.createObjectURL(blob);
      if (poPdfUrl) URL.revokeObjectURL(poPdfUrl);
      setPoPdfUrl(blobUrl);
      setPoPdfTitle(po.poNumber || `PO-${po.id}`);
      setPoPdfTarget(po);
      setPoPdfModalOpen(true);
    } catch (err) {
      console.error("Failed to open PO PDF:", err);
      Swal.fire({
        icon: "error",
        title: "PDF Preview Failed",
        text: err?.response?.data?.detail || "Could not load Purchase Order PDF. Please try again."
      });
    } finally {
      setPoPdfLoadingId(null);
    }
  };

  const handleDownloadPoPdf = async (po) => {
    if (!po?.id) return;
    setPoPdfDownloadingId(po.id);
    try {
      const blob = await InventoryService.fetchPurchaseOrderPdfBlob(po.id, { download: true });
      const blobUrl = URL.createObjectURL(blob);
      const safeName = (po.poNumber || `PO-${po.id}`).replace(/[\/\\]/g, "-");
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `${safeName}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    } catch (err) {
      console.error("Failed to download PO PDF:", err);
      Swal.fire({
        icon: "error",
        title: "Download Failed",
        text: err?.response?.data?.detail || "Could not download Purchase Order PDF. Please try again."
      });
    } finally {
      setPoPdfDownloadingId(null);
    }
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
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          if (activeTab === "vendors") {
            await InventoryService.deleteVendor(item.id);
          } else if (activeTab === "requisitions") {
            await InventoryService.deleteRequisition(item.id);
          } else if (activeTab === "pos") {
            await InventoryService.deletePurchaseOrder(item.id);
          } else if (activeTab === "grn") {
            await InventoryService.deleteGRN(item.id);
          }

          await loadData();
          Swal.fire({
            icon: "success",
            title: "Deleted!",
            text: `${itemName} has been deleted.`,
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

  const handleSave = async (e, saveMode = "submit") => {
    if (e && e.preventDefault) e.preventDefault();
    const isDraft = saveMode === "draft";

    try {
      if (activeTab === "vendors") {
        if (!formData.name?.trim() || !formData.code?.trim()) {
          Swal.fire("Required Fields", "Please fill Company Name and Vendor Code.", "warning");
          return;
        }
        await InventoryService.saveVendor({ ...formData, ...(isEditing ? { id: editingId } : {}) });
      } else if (activeTab === "requisitions") {
        if (!formData.requestedBy?.trim()) {
          Swal.fire("Required Field", "Please enter Requested By.", "warning");
          return;
        }
        if (!isDraft && mrItems.length === 0) {
          Swal.fire("Items Required", "Please add at least one product before submitting.", "warning");
          return;
        }
        const combinedDeptProj =
          [formData.department, formData.project, formData.site].filter(Boolean).join(" / ") ||
          formData.departmentProject ||
          "General";
        const nextStatus = isDraft
          ? "Draft"
          : isEditing && formData.status === "Approved"
          ? "Approved"
          : "Pending";

        const enrichedMrItems = mrItems.map((it) => {
          const qty = Number(it.qty) || 1;
          const rate = Number(it.rate ?? 0) || 0;
          return {
            ...it,
            qty,
            rate,
            value: Number((qty * rate).toFixed(2))
          };
        });

        await InventoryService.saveRequisition({
          ...formData,
          departmentProject: combinedDeptProj,
          totalValue: Number(mrTotalValue.toFixed(2)),
          status: nextStatus,
          ...(isEditing ? { id: editingId } : {}),
          items: enrichedMrItems
        });
      } else if (activeTab === "pos") {
        if (!isDraft && !formData.vendorId && !formData.vendorName) {
          Swal.fire("Select Vendor", "Please select a vendor before submitting the Purchase Order.", "warning");
          return;
        }
        if (!isDraft && poItems.length === 0) {
          Swal.fire("Line Items Required", "Please add at least one line item before submitting the PO.", "warning");
          return;
        }
        const enrichedItems = poItems.map((item) => {
          const { taxable, gstRate, gstAmount, total } = computePoLine(item);
          return {
            ...item,
            taxRate: gstRate,
            taxableAmount: Number(taxable.toFixed(2)),
            gstAmount: Number(gstAmount.toFixed(2)),
            lineTotal: Number(total.toFixed(2))
          };
        });
        const nextStatus = isDraft
          ? "Draft"
          : isEditing && formData.status && formData.status !== "Draft"
          ? formData.status
          : "Sent to Vendor";

        await InventoryService.savePurchaseOrder({
          ...formData,
          status: nextStatus,
          notes: formData.referenceProject || formData.notes || "",
          ...(isEditing ? { id: editingId } : {}),
          subtotal: Number(poTotals.subtotal.toFixed(2)),
          cgst: Number((poTotals.gst / 2).toFixed(2)),
          sgst: Number((poTotals.gst / 2).toFixed(2)),
          tax: Number(poTotals.gst.toFixed(2)),
          total: Number(poTotals.grandTotal.toFixed(2)),
          items: enrichedItems
        });
      } else if (activeTab === "grn") {
        if (!isDraft && grnItems.length === 0) {
          Swal.fire("No Items", "Please select a PO or add at least one item before posting GRN.", "warning");
          return;
        }
        const enrichedGrnItems = grnItems.map((it) => {
          const rec = Math.max(0, Number(it.receivedQty) || 0);
          const acc = Math.min(rec, Math.max(0, Number(it.acceptedQty) || 0));
          const rej = Math.max(0, rec - acc);
          const rate = Number(it.rate ?? 0) || 0;
          return {
            ...it,
            receivedQty: rec,
            acceptedQty: acc,
            rejectedQty: rej,
            rate,
            amount: Number((acc * rate).toFixed(2))
          };
        });

        await InventoryService.saveGRN({
          ...formData,
          status: isDraft ? "Draft" : "Verified & Stored",
          totalValue: Number(grnTotalValue.toFixed(2)),
          ...(isEditing ? { id: editingId } : {}),
          items: enrichedGrnItems
        });
      }

      await loadData();
      setModalOpen(false);
      Swal.fire({
        icon: "success",
        title: isDraft
          ? "Saved as Draft!"
          : isEditing
          ? "Updated Successfully!"
          : activeTab === "grn"
          ? "GRN Posted & Warehouse Stock Increased!"
          : "Submitted Successfully!",
        timer: 1600,
        showConfirmButton: false
      });
    } catch (err) {
      const msg = err?.response?.data ? JSON.stringify(err.response.data) : err.message;
      Swal.fire("Save Failed", msg || "Could not save record to database.", "error");
    }
  };

  // Convert Requisition to PO
  const handleApproveMR = async (mrId) => {
    try {
      await InventoryService.updateRequisitionStatus(mrId, "Approved");
      await loadData();
      Swal.fire("Approved!", "Material Requisition approved for purchasing.", "success");
    } catch (err) {
      const msg = err?.response?.data ? JSON.stringify(err.response.data) : err.message;
      Swal.fire("Error", msg || "Could not approve requisition.", "error");
    }
  };

  // Quick 1-Click Receive GRN from PO
  const handleReceiveFromPO = (po) => {
    setActiveTab("grn");
    navigate("/inventory/grn");
    setSelectedGrnProductSku("");
    setFormData({
      poNumber: po.poNumber,
      vendorName: po.vendorName,
      warehouseId: po.warehouseId || warehouses[0]?.id || 1,
      warehouseName: po.warehouseName || warehouses[0]?.name || "Main Warehouse",
      receivedDate: todayISO(),
      challanNo: "",
      invoiceDate: todayISO(),
      receivedBy: "Store Manager",
      notes: `Goods received against Purchase Order ${po.poNumber}`,
      status: "Verified & Stored"
    });
    setGrnItems(buildGrnItemsFromPo(po));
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
                      <td className="p-3.5 text-slate-600 font-medium">
                        <div>{v.paymentTerms || "Net 30 Days"}</div>
                        <div className="text-[11px] text-slate-400">{v.creditDays ?? 30} Days Credit</div>
                      </td>
                      <td className="p-3.5 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200/80 text-amber-700 font-bold text-xs">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                          <span>{Number(v.rating ?? 4.5).toFixed(1)}</span>
                        </span>
                      </td>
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
                  <th className="p-3.5">Dept / Project / Site</th>
                  <th className="p-3.5">Date / Required</th>
                  <th className="p-3.5">Priority</th>
                  <th className="p-3.5">Items Required</th>
                  <th className="p-3.5 text-right">Est. Value (₹)</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRequisitions.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="p-8 text-center text-slate-400 font-medium">
                      No material requisitions found. Click "New Material Request" to add one.
                    </td>
                  </tr>
                ) : (
                  filteredRequisitions.map((mr) => {
                    const mrVal =
                      Number(mr.totalValue ?? 0) ||
                      (mr.items || []).reduce((s, it) => s + Number(it.value ?? (Number(it.qty) || 0) * Number(it.rate ?? 0)), 0);
                    return (
                    <tr key={mr.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono font-bold text-indigo-700">{mr.mrNumber}</td>
                      <td className="p-3.5 font-semibold text-slate-800">{mr.requestedBy}</td>
                      <td className="p-3.5 text-slate-700">
                        <div>{mr.departmentProject || [mr.department, mr.project, mr.site].filter(Boolean).join(" / ") || "—"}</div>
                        {mr.warehouseName && (
                          <div className="text-[11px] text-slate-400">{mr.warehouseName}</div>
                        )}
                      </td>
                      <td className="p-3.5 text-slate-500">
                        <div>{mr.requestDate || "—"}</div>
                        {mr.requiredDate && (
                          <div className="text-[11px] text-slate-400">Req: {mr.requiredDate}</div>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                          mr.priority === "Urgent"
                            ? "bg-red-100 text-red-700"
                            : mr.priority === "High"
                            ? "bg-orange-100 text-orange-700"
                            : mr.priority === "Low"
                            ? "bg-slate-100 text-slate-600"
                            : "bg-amber-100 text-amber-700"
                        }`}>
                          {mr.priority || "Medium"}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-600">
                        {mr.items?.length ? (
                          mr.items.map((it, idx) => (
                            <div key={idx} className="truncate max-w-xs">
                              • {it.qty} {it.uom || ""} {it.name || it.sku}
                            </div>
                          ))
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="p-3.5 text-right font-mono font-bold text-slate-900">
                        {formatINR(mrVal)}
                      </td>
                      <td className="p-3.5 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          mr.status === "Approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : mr.status === "Draft"
                            ? "bg-slate-100 text-slate-700"
                            : "bg-amber-100 text-amber-800"
                        }`}>
                          {mr.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {mr.status === "Pending" ? (
                            <button
                              onClick={() => handleApproveMR(mr.id)}
                              className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px] hover:bg-emerald-700 transition cursor-pointer"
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
                  );
                  })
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
                      <td className="p-3.5 font-bold text-slate-900">{po.vendorName || "—"}</td>
                      <td className="p-3.5 text-slate-600">{po.warehouseName}</td>
                      <td className="p-3.5 text-slate-500">{po.orderDate}</td>
                      <td className="p-3.5 text-slate-500">{po.expectedDate || "—"}</td>
                      <td className="p-3.5 text-right font-mono font-extrabold text-slate-900">
                        {formatINR(po.total)}
                      </td>
                      <td className="p-3.5 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          po.status === "Completed"
                            ? "bg-emerald-100 text-emerald-800"
                            : po.status === "Draft"
                            ? "bg-slate-100 text-slate-700"
                            : "bg-blue-100 text-blue-800"
                        }`}>
                          {po.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {po.status !== "Completed" && po.status !== "Draft" && (
                            <button
                              onClick={() => handleReceiveFromPO(po)}
                              className="px-2 py-1 rounded-lg bg-blue-600 text-white font-bold text-[10px] hover:bg-blue-700 transition cursor-pointer"
                            >
                              Receive GRN
                            </button>
                          )}
                          <button
                            onClick={() => handleViewPoPdf(po)}
                            disabled={poPdfLoadingId === po.id}
                            title="View PO PDF"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100 font-semibold text-[10px] transition cursor-pointer disabled:opacity-60"
                          >
                            {poPdfLoadingId === po.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <FileText className="w-3.5 h-3.5" />
                            )}
                            <span className="hidden xl:inline">View PDF</span>
                          </button>
                          <button
                            onClick={() => handleDownloadPoPdf(po)}
                            disabled={poPdfDownloadingId === po.id}
                            title="Download PO PDF"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 font-semibold text-[10px] transition cursor-pointer disabled:opacity-60"
                          >
                            {poPdfDownloadingId === po.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                            <span className="hidden xl:inline">PDF</span>
                          </button>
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
                  <th className="p-3.5 text-right">Total Value (₹)</th>
                  <th className="p-3.5 text-center">Stock Effect</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredGrns.length === 0 ? (
                  <tr>
                    <td colSpan="10" className="p-8 text-center text-slate-400 font-medium">
                      No GRN records found. Click "Generate GRN" to add one.
                    </td>
                  </tr>
                ) : (
                  filteredGrns.map((g) => {
                    const grnVal =
                      Number(g.totalValue ?? 0) ||
                      (g.items || []).reduce((s, it) => s + Number(it.amount ?? (Number(it.acceptedQty) || 0) * Number(it.rate ?? 0)), 0);
                    return (
                    <tr key={g.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono font-bold text-indigo-700">{g.grnNumber}</td>
                      <td className="p-3.5 font-mono text-slate-600">{g.poNumber || "Direct"}</td>
                      <td className="p-3.5 font-bold text-slate-900">{g.vendorName || "—"}</td>
                      <td className="p-3.5 text-slate-700 font-semibold">{g.warehouseName}</td>
                      <td className="p-3.5 text-slate-500">{g.receivedDate}</td>
                      <td className="p-3.5 font-mono text-slate-600">{g.challanNo || "—"}</td>
                      <td className="p-3.5 text-slate-600">{g.receivedBy}</td>
                      <td className="p-3.5 text-right font-mono font-bold text-slate-900">{formatINR(grnVal)}</td>
                      <td className="p-3.5 text-center">
                        {g.status === "Draft" ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 inline-flex items-center justify-center gap-1">
                            Draft (No Stock)
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 inline-flex items-center justify-center gap-1">
                            <Check className="w-3 h-3" /> Stock Added
                          </span>
                        )}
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
          <div
            className={`bg-white rounded-2xl shadow-2xl border border-slate-200 w-full animate-scale-up flex flex-col max-h-[92vh] overflow-hidden ${
              activeTab === "vendors" ? "max-w-2xl" : "max-w-4xl"
            }`}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
              <h2 className="text-lg font-bold text-slate-900">
                {isEditing ? "Edit " : "Create "}
                {activeTab === "vendors" && (isEditing ? "Supplier / Vendor" : "New Supplier / Vendor")}
                {activeTab === "requisitions" && "Material Requisition"}
                {activeTab === "pos" && "Purchase Order"}
                {activeTab === "grn" && "GRN"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => handleSave(e, "submit")} className="flex flex-col flex-1 min-h-0">
              {/* Scrollable Form Body */}
              <div className="p-6 space-y-5 overflow-y-auto flex-1">
                {/* 1. VENDOR FORM */}
                {activeTab === "vendors" && (
                  <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Company / Vendor Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.name || ""}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g. Magnetix Drive Systems"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Vendor Code <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.code || ""}
                          onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 uppercase font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          GSTIN Number
                        </label>
                        <input
                          type="text"
                          value={formData.gstin || ""}
                          onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                          placeholder="27AABCM8821Q1ZV"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 font-mono uppercase focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          PAN
                        </label>
                        <input
                          type="text"
                          value={formData.pan || ""}
                          onChange={(e) => setFormData({ ...formData, pan: e.target.value.toUpperCase() })}
                          placeholder="AABCG1234F"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 font-mono uppercase focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Contact Person
                        </label>
                        <input
                          type="text"
                          value={formData.contactPerson || ""}
                          onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                          placeholder="e.g. Sanjay Verma"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Phone
                        </label>
                        <input
                          type="text"
                          value={formData.phone || ""}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          placeholder="+91 99201 55432"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Email
                        </label>
                        <input
                          type="email"
                          value={formData.email || ""}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="sales@vendor.com"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Payment Terms
                        </label>
                        <input
                          type="text"
                          value={formData.paymentTerms ?? ""}
                          onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                          placeholder="Enter or select payment terms (e.g. Net 30 Days, 50% Advance)..."
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {[
                            { label: "Net 15 Days", days: 15 },
                            { label: "Net 30 Days", days: 30 },
                            { label: "Net 45 Days", days: 45 },
                            { label: "Net 60 Days", days: 60 },
                            { label: "Advance 100%", days: 0 },
                            { label: "50% Adv / 50% Delivery", days: 0 },
                            { label: "COD", days: 0 },
                          ].map((preset) => {
                            const isSelected = (formData.paymentTerms || "") === preset.label;
                            return (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() =>
                                  setFormData({
                                    ...formData,
                                    paymentTerms: preset.label,
                                    creditDays: preset.days,
                                  })
                                }
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border transition cursor-pointer ${
                                  isSelected
                                    ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                                    : "bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-blue-700"
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Credit Days
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.creditDays ?? 30}
                          onChange={(e) => setFormData({ ...formData, creditDays: Math.max(0, Number(e.target.value) || 0) })}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    {/* Interactive Supplier Rating */}
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Supplier Rating (1.0 – 5.0)
                      </label>
                      <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2 bg-white border border-slate-200 rounded-xl">
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((starVal) => {
                            const currentRating = Number(formData.rating ?? 4.5);
                            const filled = starVal <= Math.round(currentRating);
                            return (
                              <button
                                key={starVal}
                                type="button"
                                onClick={() => setFormData({ ...formData, rating: starVal })}
                                title={`Set rating to ${starVal}.0`}
                                className="p-1 rounded-lg hover:bg-amber-50 transition cursor-pointer"
                              >
                                <Star
                                  className={`w-5 h-5 transition ${
                                    filled
                                      ? "fill-amber-400 text-amber-500"
                                      : "text-slate-300 hover:text-amber-300"
                                  }`}
                                />
                              </button>
                            );
                          })}
                          <span className="ml-2 text-xs font-bold text-slate-700">
                            {Number(formData.rating ?? 4.5).toFixed(1)} / 5.0
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-semibold text-slate-400">Exact Score:</span>
                          <input
                            type="number"
                            step="0.1"
                            min="1"
                            max="5"
                            value={formData.rating ?? 4.5}
                            onChange={(e) => {
                              const val = Math.min(5, Math.max(1, Number(e.target.value) || 1));
                              setFormData({ ...formData, rating: val });
                            }}
                            className="w-20 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-center text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          City
                        </label>
                        <input
                          type="text"
                          value={formData.city || ""}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          placeholder="e.g. Pune"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          State
                        </label>
                        <input
                          type="text"
                          value={formData.state || ""}
                          onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                          placeholder="e.g. Maharashtra"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Status
                        </label>
                        <select
                          value={formData.status || "Active"}
                          onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        >
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Address
                      </label>
                      <textarea
                        rows={2}
                        value={formData.address || ""}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        placeholder="Full vendor address..."
                        className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                    </div>
                  </div>
                )}

                {/* 2. MATERIAL REQUISITION FORM */}
                {activeTab === "requisitions" && (
                  <>
                    <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-5 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Date
                          </label>
                          <input
                            type="date"
                            value={formData.requestDate || ""}
                            onChange={(e) => setFormData({ ...formData, requestDate: e.target.value })}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Required Date
                          </label>
                          <input
                            type="date"
                            value={formData.requiredDate || ""}
                            onChange={(e) => setFormData({ ...formData, requiredDate: e.target.value })}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Requested By <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.requestedBy || ""}
                            onChange={(e) => setFormData({ ...formData, requestedBy: e.target.value })}
                            placeholder="Enter requester name"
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
                            placeholder="e.g. Engineering / Operations"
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
                            placeholder="e.g. Gate 2 Entry Lane"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Warehouse
                          </label>
                          <select
                            value={formData.warehouseId || ""}
                            onChange={(e) => {
                              const wh = warehouses.find((w) => String(w.id) === String(e.target.value));
                              setFormData({
                                ...formData,
                                warehouseId: wh ? wh.id : e.target.value,
                                warehouseName: wh ? wh.name : "Main Warehouse"
                              });
                            }}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          >
                            {warehouses.length === 0 ? (
                              <option value="">Main Warehouse</option>
                            ) : (
                              warehouses.map((w) => (
                                <option key={w.id} value={w.id}>{w.name}</option>
                              ))
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Priority
                          </label>
                          <select
                            value={formData.priority || "Medium"}
                            onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          >
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                            <option value="Urgent">Urgent</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Purpose
                        </label>
                        <input
                          type="text"
                          value={formData.purpose || ""}
                          onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                          placeholder="Purpose of this requisition..."
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    {/* Items Required Section */}
                    <div className="space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <h3 className="text-sm font-bold text-slate-800">Items Required</h3>
                        <div className="flex items-center gap-2">
                          <select
                            value={selectedMrProductSku}
                            onChange={(e) => setSelectedMrProductSku(e.target.value)}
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
                            onClick={handleAddMrItem}
                            disabled={!selectedMrProductSku}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </button>
                        </div>
                      </div>

                      {mrItems.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400 font-medium border border-dashed border-slate-200 rounded-xl bg-slate-50/40">
                          No items added
                        </div>
                      ) : (
                        <>
                        <div className="border border-slate-200 rounded-xl overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                              <tr>
                                <th className="py-2.5 px-3 w-10">#</th>
                                <th className="py-2.5 px-3">Product</th>
                                <th className="py-2.5 px-3 w-16">UOM</th>
                                <th className="py-2.5 px-3 text-right w-24">Available</th>
                                <th className="py-2.5 px-3 text-center w-24">Qty</th>
                                <th className="py-2.5 px-3 text-right w-28">Rate (₹)</th>
                                <th className="py-2.5 px-3 text-right w-28">Value</th>
                                <th className="py-2.5 px-3">Notes</th>
                                <th className="py-2.5 px-3 w-10"></th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {mrItems.map((item, idx) => {
                                const avail = getProductCurrentStock(item.sku, formData.warehouseId);
                                const rate = Number(item.rate ?? 0) || 0;
                                const lineVal = (Number(item.qty) || 0) * rate;
                                return (
                                  <tr key={`${item.sku}-${idx}`} className="hover:bg-slate-50/60">
                                    <td className="py-2.5 px-3 text-slate-500 font-medium">{idx + 1}</td>
                                    <td className="py-2.5 px-3">
                                      <div className="font-semibold text-slate-800">{item.name}</div>
                                      <div className="text-[10px] font-mono text-slate-400">{item.sku}</div>
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-600 font-medium">{item.uom || "NOS"}</td>
                                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-700">
                                      {avail.toLocaleString("en-IN")}
                                    </td>
                                    <td className="py-2.5 px-3 text-center">
                                      <input
                                        type="number"
                                        min="1"
                                        value={item.qty}
                                        onChange={(e) => {
                                          const updated = [...mrItems];
                                          const qty = Math.max(1, Number(e.target.value) || 1);
                                          updated[idx] = {
                                            ...updated[idx],
                                            qty,
                                            value: Number((qty * rate).toFixed(2))
                                          };
                                          setMrItems(updated);
                                        }}
                                        className="w-20 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-center font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                      />
                                    </td>
                                    <td className="py-2.5 px-3 text-right">
                                      <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={item.rate ?? 0}
                                        onChange={(e) => {
                                          const updated = [...mrItems];
                                          const nextRate = Math.max(0, Number(e.target.value) || 0);
                                          const qty = Number(updated[idx].qty) || 1;
                                          updated[idx] = {
                                            ...updated[idx],
                                            rate: nextRate,
                                            value: Number((qty * nextRate).toFixed(2))
                                          };
                                          setMrItems(updated);
                                        }}
                                        className="w-24 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-right font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                      />
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                                      {formatINR(lineVal)}
                                    </td>
                                    <td className="py-2.5 px-3">
                                      <input
                                        type="text"
                                        value={item.notes || ""}
                                        onChange={(e) => {
                                          const updated = [...mrItems];
                                          updated[idx] = { ...updated[idx], notes: e.target.value };
                                          setMrItems(updated);
                                        }}
                                        placeholder="Optional specification..."
                                        className="w-full min-w-[120px] px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                      />
                                    </td>
                                    <td className="py-2.5 px-3 text-right">
                                      <button
                                        type="button"
                                        onClick={() => setMrItems(mrItems.filter((_, i) => i !== idx))}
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
                        <div className="flex justify-end pt-1">
                          <div className="w-full sm:w-80 bg-blue-50/70 border border-blue-200/80 rounded-xl px-4 py-3 flex items-center justify-between gap-4">
                            <div>
                              <div className="text-xs font-bold text-blue-900">Total Estimated Value</div>
                              <div className="text-[11px] font-medium text-blue-700">
                                {mrItems.length} line item{mrItems.length === 1 ? "" : "s"}
                              </div>
                            </div>
                            <span className="text-sm font-black text-blue-800">{formatINR(mrTotalValue)}</span>
                          </div>
                        </div>
                        </>
                      )}
                    </div>
                  </>
                )}

                {/* 3. PURCHASE ORDER FORM */}
                {activeTab === "pos" && (
                  <>
                    <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-5 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Vendor <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={formData.vendorId || ""}
                            onChange={(e) => {
                              const v = vendors.find((ven) => String(ven.id) === String(e.target.value));
                              setFormData({
                                ...formData,
                                vendorId: v ? v.id : "",
                                vendorName: v ? v.name : ""
                              });
                            }}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          >
                            <option value="">Select vendor...</option>
                            {vendors.map((v) => (
                              <option key={v.id} value={v.id}>{v.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            PO Date
                          </label>
                          <input
                            type="date"
                            value={formData.orderDate || ""}
                            onChange={(e) => setFormData({ ...formData, orderDate: e.target.value })}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Warehouse <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={formData.warehouseId || ""}
                            onChange={(e) => {
                              const wh = warehouses.find((w) => String(w.id) === String(e.target.value));
                              setFormData({
                                ...formData,
                                warehouseId: wh ? wh.id : e.target.value,
                                warehouseName: wh ? wh.name : "Main Warehouse"
                              });
                            }}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          >
                            {warehouses.length === 0 ? (
                              <option value="">Main Warehouse</option>
                            ) : (
                              warehouses.map((w) => (
                                <option key={w.id} value={w.id}>{w.name}</option>
                              ))
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Expected Delivery
                          </label>
                          <input
                            type="date"
                            value={formData.expectedDate || ""}
                            onChange={(e) => setFormData({ ...formData, expectedDate: e.target.value })}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Reference / Project
                        </label>
                        <input
                          type="text"
                          value={formData.referenceProject || ""}
                          onChange={(e) => setFormData({ ...formData, referenceProject: e.target.value })}
                          placeholder="PO reference, MR number, or project name..."
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    {/* Line Items Section */}
                    <div className="space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <h3 className="text-sm font-bold text-slate-800">Line Items</h3>
                        <div className="flex items-center gap-2">
                          <select
                            value={selectedPoProductSku}
                            onChange={(e) => setSelectedPoProductSku(e.target.value)}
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
                            onClick={handleAddPoItem}
                            disabled={!selectedPoProductSku}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </button>
                        </div>
                      </div>

                      {poItems.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400 font-medium border border-dashed border-slate-200 rounded-xl bg-slate-50/40">
                          No line items added
                        </div>
                      ) : (
                        <div className="border border-slate-200 rounded-xl overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                              <tr>
                                <th className="py-2.5 px-3">#</th>
                                <th className="py-2.5 px-3 min-w-[150px]">Product</th>
                                <th className="py-2.5 px-2.5">UOM</th>
                                <th className="py-2.5 px-2.5 text-right">Qty</th>
                                <th className="py-2.5 px-2.5 text-right">Rate (INR)</th>
                                <th className="py-2.5 px-2.5 text-right">Disc%</th>
                                <th className="py-2.5 px-2.5 text-right">Taxable</th>
                                <th className="py-2.5 px-2.5 text-right">GST%</th>
                                <th className="py-2.5 px-2.5 text-right">GST</th>
                                <th className="py-2.5 px-3 text-right">Total</th>
                                <th className="py-2.5 px-2"></th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {poItems.map((item, idx) => {
                                const { taxable, gstRate, gstAmount, total } = computePoLine(item);
                                return (
                                  <tr key={`${item.sku}-${idx}`} className="hover:bg-slate-50/60">
                                    <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                                    <td className="py-2.5 px-3 font-semibold text-slate-800">{item.name}</td>
                                    <td className="py-2.5 px-2.5 text-slate-600">{item.uom || "NOS"}</td>
                                    <td className="py-2.5 px-2.5 text-right">
                                      <input
                                        type="number"
                                        min="1"
                                        value={item.orderedQty}
                                        onChange={(e) => {
                                          const updated = [...poItems];
                                          updated[idx] = { ...updated[idx], orderedQty: Math.max(1, Number(e.target.value) || 1) };
                                          setPoItems(updated);
                                        }}
                                        className="w-16 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs text-right focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                      />
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right">
                                      <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={item.unitPrice}
                                        onChange={(e) => {
                                          const updated = [...poItems];
                                          updated[idx] = { ...updated[idx], unitPrice: Math.max(0, Number(e.target.value) || 0) };
                                          setPoItems(updated);
                                        }}
                                        className="w-20 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs text-right focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                      />
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right">
                                      <input
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="0.1"
                                        value={item.discountPercent ?? 0}
                                        onChange={(e) => {
                                          const updated = [...poItems];
                                          updated[idx] = {
                                            ...updated[idx],
                                            discountPercent: Math.min(100, Math.max(0, Number(e.target.value) || 0))
                                          };
                                          setPoItems(updated);
                                        }}
                                        className="w-14 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs text-right focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                      />
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right text-slate-700 font-medium whitespace-nowrap">
                                      {formatINR(taxable)}
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right text-slate-600 whitespace-nowrap">
                                      {gstRate}%
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right text-slate-600 whitespace-nowrap">
                                      {formatINR(gstAmount)}
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-bold text-slate-900 whitespace-nowrap">
                                      {formatINR(total)}
                                    </td>
                                    <td className="py-2.5 px-2 text-right">
                                      <button
                                        type="button"
                                        onClick={() => setPoItems(poItems.filter((_, i) => i !== idx))}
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

                      {/* PO Summary Box */}
                      {poItems.length > 0 && (
                        <div className="flex justify-end">
                          <div className="w-64 bg-slate-50/90 border border-slate-200 rounded-xl p-3.5 space-y-1.5 text-xs">
                            <div className="flex items-center justify-between text-slate-500">
                              <span>Subtotal</span>
                              <span className="font-medium text-slate-700">{formatINR(poTotals.subtotal)}</span>
                            </div>
                            <div className="flex items-center justify-between text-slate-500">
                              <span>CGST</span>
                              <span className="font-medium text-slate-700">{formatINR(poTotals.gst / 2)}</span>
                            </div>
                            <div className="flex items-center justify-between text-slate-500">
                              <span>SGST</span>
                              <span className="font-medium text-slate-700">{formatINR(poTotals.gst / 2)}</span>
                            </div>
                            <div className="border-t border-slate-200 pt-2 mt-1 flex items-center justify-between">
                              <span className="font-bold text-slate-900 text-sm">Grand Total</span>
                              <span className="font-extrabold text-blue-600 text-sm">{formatINR(poTotals.grandTotal)}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* 4. GRN FORM */}
                {activeTab === "grn" && (
                  <>
                    <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-5 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Against PO <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={formData.poNumber || "__DIRECT__"}
                            onChange={(e) => handleGrnPoChange(e.target.value)}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          >
                            <option value="__DIRECT__">Direct Receipt (No PO)</option>
                            {pos
                              .filter((p) => p.status !== "Draft")
                              .map((p) => (
                                <option key={p.id} value={p.poNumber}>
                                  {p.poNumber} — {p.vendorName}
                                </option>
                              ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            GRN Date
                          </label>
                          <input
                            type="date"
                            value={formData.receivedDate || ""}
                            onChange={(e) => setFormData({ ...formData, receivedDate: e.target.value })}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Vendor Invoice No.
                          </label>
                          <input
                            type="text"
                            value={formData.challanNo || ""}
                            onChange={(e) => setFormData({ ...formData, challanNo: e.target.value })}
                            placeholder="e.g. VEN/INV/2026/001"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Invoice Date
                          </label>
                          <input
                            type="date"
                            value={formData.invoiceDate || ""}
                            onChange={(e) => setFormData({ ...formData, invoiceDate: e.target.value })}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Warehouse
                          </label>
                          <select
                            value={formData.warehouseId || ""}
                            onChange={(e) => {
                              const wh = warehouses.find((w) => String(w.id) === String(e.target.value));
                              setFormData({
                                ...formData,
                                warehouseId: wh ? wh.id : e.target.value,
                                warehouseName: wh ? wh.name : "Main Warehouse"
                              });
                            }}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          >
                            {warehouses.length === 0 ? (
                              <option value="">Main Warehouse</option>
                            ) : (
                              warehouses.map((w) => (
                                <option key={w.id} value={w.id}>{w.name}</option>
                              ))
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Received By
                          </label>
                          <input
                            type="text"
                            value={formData.receivedBy || ""}
                            onChange={(e) => setFormData({ ...formData, receivedBy: e.target.value })}
                            placeholder="Store Manager"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Green Note Banner */}
                    <div className="px-4 py-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-700">
                      <span className="font-bold">Note:</span> Post GRN = Stock IN. Draft GRN will NOT affect stock.
                    </div>

                    {/* Allow adding direct products if no PO selected */}
                    {!formData.poNumber && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-bold text-slate-700">Add Direct Receipt Items</span>
                        <div className="flex items-center gap-2">
                          <select
                            value={selectedGrnProductSku}
                            onChange={(e) => setSelectedGrnProductSku(e.target.value)}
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
                            onClick={handleAddGrnItem}
                            disabled={!selectedGrnProductSku}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* GRN Verification Table */}
                    {grnItems.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400 font-medium border border-dashed border-slate-200 rounded-xl bg-slate-50/40">
                        Select a Purchase Order above or add items to receive
                      </div>
                    ) : (
                      <div className="border border-slate-200 rounded-xl overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                            <tr>
                              <th className="py-2.5 px-3.5 min-w-[200px]">Product</th>
                              <th className="py-2.5 px-2.5">UOM</th>
                              <th className="py-2.5 px-2.5 text-right">PO Qty</th>
                              <th className="py-2.5 px-2.5 text-right">Received</th>
                              <th className="py-2.5 px-2.5 text-right">Accepted</th>
                              <th className="py-2.5 px-2.5 text-right">Rejected</th>
                              <th className="py-2.5 px-2.5 text-right">Rate</th>
                              <th className="py-2.5 px-3.5 text-right">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {grnItems.map((item, idx) => {
                              const currentStock = getProductCurrentStock(item.sku, formData.warehouseId);
                              const rec = Number(item.receivedQty) || 0;
                              const acc = Number(item.acceptedQty) || 0;
                              const rej = Math.max(0, rec - acc);
                              const rate = Number(item.rate ?? 0) || 0;
                              const amount = acc * rate;

                              return (
                                <tr key={`${item.sku}-${idx}`} className="hover:bg-slate-50/60">
                                  <td className="py-3 px-3.5">
                                    <div className="font-semibold text-slate-800">{item.name}</div>
                                    <div className="text-[11px] text-slate-400">
                                      Current: {currentStock} {item.uom || "NOS"}
                                    </div>
                                  </td>
                                  <td className="py-3 px-2.5 text-slate-600">{item.uom || "NOS"}</td>
                                  <td className="py-3 px-2.5 text-right text-slate-700 font-medium">
                                    {item.poQty ?? rec}
                                  </td>
                                  <td className="py-3 px-2.5 text-right">
                                    <input
                                      type="number"
                                      min="0"
                                      value={item.receivedQty}
                                      onChange={(e) => {
                                        const nextRec = Math.max(0, Number(e.target.value) || 0);
                                        const updated = [...grnItems];
                                        updated[idx] = {
                                          ...updated[idx],
                                          receivedQty: nextRec,
                                          acceptedQty: nextRec,
                                          rejectedQty: 0
                                        };
                                        setGrnItems(updated);
                                      }}
                                      className="w-20 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-right focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                    />
                                  </td>
                                  <td className="py-3 px-2.5 text-right">
                                    <input
                                      type="number"
                                      min="0"
                                      max={rec}
                                      value={item.acceptedQty}
                                      onChange={(e) => {
                                        const nextAcc = Math.min(rec, Math.max(0, Number(e.target.value) || 0));
                                        const updated = [...grnItems];
                                        updated[idx] = {
                                          ...updated[idx],
                                          acceptedQty: nextAcc,
                                          rejectedQty: Math.max(0, rec - nextAcc)
                                        };
                                        setGrnItems(updated);
                                      }}
                                      className="w-20 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-right focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                    />
                                  </td>
                                  <td className="py-3 px-2.5 text-right font-medium text-slate-700">
                                    {rej}
                                  </td>
                                  <td className="py-3 px-2.5 text-right text-slate-600 whitespace-nowrap">
                                    {formatINR(rate)}
                                  </td>
                                  <td className="py-3 px-3.5 text-right font-bold text-slate-900 whitespace-nowrap">
                                    {formatINR(amount)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Total Value (excl. GST) Box */}
                    {grnItems.length > 0 && (
                      <div className="flex justify-end">
                        <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-6 text-xs">
                          <span className="font-bold text-emerald-700">Total Value (excl. GST)</span>
                          <span className="font-extrabold text-emerald-700 text-sm">{formatINR(grnTotalValue)}</span>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-slate-100 bg-white flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2.5">
                  {activeTab === "vendors" ? (
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isEditing ? "Update Vendor" : "Save Vendor"}</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={(e) => handleSave(e, "draft")}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-slate-500" />
                        <span>{activeTab === "requisitions" ? "Save as Draft" : "Save Draft"}</span>
                      </button>

                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition cursor-pointer"
                      >
                        {activeTab === "grn" ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {activeTab === "requisitions" && "Submit"}
                          {activeTab === "pos" && "Submit PO"}
                          {activeTab === "grn" && "Post GRN (Stock IN)"}
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── VIEW DETAILS MODAL (Clean Underlined Spec Layout) ── */}
      {viewModalOpen && viewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className={`bg-white rounded-2xl shadow-2xl border border-slate-200 w-full animate-scale-up flex flex-col max-h-[90vh] overflow-hidden ${
            activeTab === "vendors" ? "max-w-2xl" : "max-w-3xl"
          }`}>
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {activeTab === "vendors" && (viewItem.name || "Vendor Details")}
                  {activeTab === "requisitions" && `Material Requisition — ${viewItem.mrNumber}`}
                  {activeTab === "pos" && `Purchase Order — ${viewItem.poNumber}`}
                  {activeTab === "grn" && `Goods Receipt Note — ${viewItem.grnNumber}`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* View Details Content */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs">
              {/* Vendor View (Clean 2-Column Underlined Rows) */}
              {activeTab === "vendors" && (
                <div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
                    {[
                      ["Vendor Code", viewItem.code || "—", true],
                      ["Contact Person", viewItem.contactPerson || "—", false],
                      ["Mobile", viewItem.phone || "—", false],
                      ["Email", viewItem.email || "—", false],
                      ["GSTIN", viewItem.gstin || "—", true],
                      ["PAN", viewItem.pan || "—", true],
                      ["City", viewItem.city || "—", false],
                      ["State", viewItem.state || "—", false],
                      ["Payment Terms", viewItem.paymentTerms || "Net 30 Days", false],
                      ["Credit Days", String(viewItem.creditDays ?? 30), false],
                      ["Status", viewItem.status || "Active", false],
                      ["Rating", `★ ${viewItem.rating || "4.5"}`, false],
                    ].map(([label, val, mono]) => (
                      <div key={label} className="flex items-center justify-between gap-4 py-2.5 border-b border-slate-100">
                        <span className="text-slate-500">{label}</span>
                        <span className={`font-medium text-slate-900 text-right ${mono ? "font-mono" : ""}`}>
                          {val}
                        </span>
                      </div>
                    ))}
                  </div>
                  {viewItem.address && (
                    <div className="pt-3 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">Address: </span>
                      {viewItem.address}
                    </div>
                  )}
                </div>
              )}

              {/* Requisition View */}
              {activeTab === "requisitions" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">MR Number</span>
                      <span className="font-mono font-bold text-indigo-700 text-sm">{viewItem.mrNumber}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Status</span>
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        viewItem.status === "Approved"
                          ? "bg-emerald-100 text-emerald-800"
                          : viewItem.status === "Draft"
                          ? "bg-slate-200 text-slate-700"
                          : "bg-amber-100 text-amber-800"
                      }`}>
                        {viewItem.status}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Priority</span>
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        viewItem.priority === "Urgent" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                      }`}>
                        {viewItem.priority || "Medium"}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Date</span>
                      <span className="text-slate-800">{viewItem.requestDate || "—"}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Required Date</span>
                      <span className="text-slate-800">{viewItem.requiredDate || "—"}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Requested By</span>
                      <span className="font-semibold text-slate-900">{viewItem.requestedBy || "—"}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Department</span>
                      <span className="font-semibold text-slate-900">{viewItem.department || viewItem.departmentProject || "—"}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Project / Site</span>
                      <span className="font-semibold text-slate-900">
                        {[viewItem.project, viewItem.site].filter(Boolean).join(" • ") || "—"}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Warehouse</span>
                      <span className="font-semibold text-slate-900">{viewItem.warehouseName || "—"}</span>
                    </div>
                  </div>

                  {viewItem.purpose && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold mb-1">Purpose</span>
                      <p className="text-slate-700">{viewItem.purpose}</p>
                    </div>
                  )}

                  <div>
                    <h3 className="font-bold text-slate-900 mb-2">Items Required</h3>
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 font-bold border-b border-slate-100">
                          <tr>
                            <th className="p-2.5">#</th>
                            <th className="p-2.5">Item Name / SKU</th>
                            <th className="p-2.5">UOM</th>
                            <th className="p-2.5 text-right">Quantity</th>
                            <th className="p-2.5 text-right">Rate</th>
                            <th className="p-2.5 text-right">Value</th>
                            <th className="p-2.5">Notes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {viewItem.items?.length ? (
                            viewItem.items.map((it, idx) => {
                              const rate = Number(it.rate ?? 0);
                              const val = Number(it.value ?? (Number(it.qty) || 0) * rate);
                              return (
                                <tr key={idx}>
                                  <td className="p-2.5 text-slate-400">{idx + 1}</td>
                                  <td className="p-2.5">
                                    <div className="font-semibold text-slate-800">{it.name}</div>
                                    <div className="text-[10px] font-mono text-slate-400">{it.sku}</div>
                                  </td>
                                  <td className="p-2.5 text-slate-600">{it.uom || "NOS"}</td>
                                  <td className="p-2.5 text-right font-bold text-slate-900">{it.qty}</td>
                                  <td className="p-2.5 text-right text-slate-700">{formatINR(rate)}</td>
                                  <td className="p-2.5 text-right font-bold text-slate-900">{formatINR(val)}</td>
                                  <td className="p-2.5 text-slate-500">{it.notes || "—"}</td>
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td colSpan="7" className="p-4 text-center text-slate-400">No items added</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <div className="px-4 py-2 rounded-xl bg-blue-50 border border-blue-200 text-xs font-bold text-blue-800 flex items-center gap-4">
                        <span>Total Estimated Value</span>
                        <span className="text-sm font-black">
                          {formatINR(
                            viewItem.totalValue ??
                              (viewItem.items || []).reduce(
                                (s, it) => s + Number(it.value ?? (Number(it.qty) || 0) * Number(it.rate ?? 0)),
                                0
                              )
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Purchase Order View */}
              {activeTab === "pos" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">PO Number</span>
                      <span className="font-mono font-bold text-blue-700 text-sm">{viewItem.poNumber}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Status</span>
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        viewItem.status === "Completed"
                          ? "bg-emerald-100 text-emerald-800"
                          : viewItem.status === "Draft"
                          ? "bg-slate-200 text-slate-700"
                          : "bg-blue-100 text-blue-800"
                      }`}>
                        {viewItem.status}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Vendor</span>
                      <span className="font-bold text-slate-900">{viewItem.vendorName || "—"}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Warehouse</span>
                      <span className="font-semibold text-slate-800">{viewItem.warehouseName}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">PO Date</span>
                      <span className="text-slate-800">{viewItem.orderDate}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Expected Delivery</span>
                      <span className="text-slate-800">{viewItem.expectedDate || "—"}</span>
                    </div>
                  </div>

                  {(viewItem.referenceProject || viewItem.notes) && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold mb-1">Reference / Project</span>
                      <p className="text-slate-700">{viewItem.referenceProject || viewItem.notes}</p>
                    </div>
                  )}

                  <div>
                    <h3 className="font-bold text-slate-900 mb-2">Line Items</h3>
                    <div className="border border-slate-200 rounded-xl overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 font-bold border-b border-slate-100">
                          <tr>
                            <th className="p-2.5">#</th>
                            <th className="p-2.5">Product</th>
                            <th className="p-2.5">UOM</th>
                            <th className="p-2.5 text-right">Qty</th>
                            <th className="p-2.5 text-right">Rate</th>
                            <th className="p-2.5 text-right">Disc%</th>
                            <th className="p-2.5 text-right">GST%</th>
                            <th className="p-2.5 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {viewItem.items?.map((it, idx) => {
                            const { gstRate, total } = computePoLine(it);
                            return (
                              <tr key={idx}>
                                <td className="p-2.5 text-slate-400">{idx + 1}</td>
                                <td className="p-2.5">
                                  <div className="font-semibold text-slate-800">{it.name}</div>
                                  <div className="text-[10px] font-mono text-slate-400">{it.sku}</div>
                                </td>
                                <td className="p-2.5 text-slate-600">{it.uom || "NOS"}</td>
                                <td className="p-2.5 text-right font-bold text-slate-900">{it.orderedQty}</td>
                                <td className="p-2.5 text-right text-slate-700 font-mono">{formatINR(it.unitPrice)}</td>
                                <td className="p-2.5 text-right text-slate-600">{it.discountPercent || 0}%</td>
                                <td className="p-2.5 text-right text-slate-600">{gstRate}%</td>
                                <td className="p-2.5 text-right font-bold text-slate-900 font-mono">
                                  {formatINR(it.lineTotal ?? total)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex justify-end mt-3">
                      <div className="w-60 bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1 text-xs">
                        <div className="flex justify-between text-slate-500">
                          <span>Subtotal</span>
                          <span className="font-medium text-slate-700">{formatINR(viewItem.subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-slate-500">
                          <span>CGST</span>
                          <span className="font-medium text-slate-700">{formatINR(viewItem.cgst ?? (Number(viewItem.tax) || 0) / 2)}</span>
                        </div>
                        <div className="flex justify-between text-slate-500">
                          <span>SGST</span>
                          <span className="font-medium text-slate-700">{formatINR(viewItem.sgst ?? (Number(viewItem.tax) || 0) / 2)}</span>
                        </div>
                        <div className="border-t border-slate-200 pt-1.5 flex justify-between font-bold text-sm">
                          <span className="text-slate-900">Grand Total</span>
                          <span className="text-blue-600 font-mono">{formatINR(viewItem.total)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* GRN View */}
              {activeTab === "grn" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">GRN Number</span>
                      <span className="font-mono font-bold text-indigo-700 text-sm">{viewItem.grnNumber}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Against PO</span>
                      <span className="font-mono font-bold text-blue-700">{viewItem.poNumber || "Direct"}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Status</span>
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        viewItem.status === "Draft" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"
                      }`}>
                        {viewItem.status}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Vendor</span>
                      <span className="font-bold text-slate-900">{viewItem.vendorName || "—"}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Warehouse</span>
                      <span className="font-semibold text-slate-800">{viewItem.warehouseName}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">GRN Date</span>
                      <span className="text-slate-800">{viewItem.receivedDate}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Vendor Invoice No.</span>
                      <span className="font-mono font-bold text-slate-900">{viewItem.challanNo || "—"}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Invoice Date</span>
                      <span className="text-slate-800">{viewItem.invoiceDate || "—"}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Received By</span>
                      <span className="text-slate-800">{viewItem.receivedBy || "—"}</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900 mb-2">Verified Goods</h3>
                    <div className="border border-slate-200 rounded-xl overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 font-bold border-b border-slate-100">
                          <tr>
                            <th className="p-2.5">Product</th>
                            <th className="p-2.5">UOM</th>
                            <th className="p-2.5 text-right">PO Qty</th>
                            <th className="p-2.5 text-right">Received</th>
                            <th className="p-2.5 text-right">Accepted</th>
                            <th className="p-2.5 text-right">Rejected</th>
                            <th className="p-2.5 text-right">Rate</th>
                            <th className="p-2.5 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {viewItem.items?.map((it, idx) => {
                            const rate = Number(it.rate ?? 0) || 0;
                            const amt = Number(it.amount ?? (Number(it.acceptedQty) || 0) * rate);
                            return (
                              <tr key={idx}>
                                <td className="p-2.5 font-semibold text-slate-800">{it.name || it.sku}</td>
                                <td className="p-2.5 text-slate-600">{it.uom || "NOS"}</td>
                                <td className="p-2.5 text-right text-slate-600">{it.poQty ?? it.receivedQty}</td>
                                <td className="p-2.5 text-right text-slate-700">{it.receivedQty}</td>
                                <td className="p-2.5 text-right font-bold text-emerald-700">{it.acceptedQty}</td>
                                <td className="p-2.5 text-right text-red-600">{it.rejectedQty || 0}</td>
                                <td className="p-2.5 text-right text-slate-600 font-mono">{formatINR(rate)}</td>
                                <td className="p-2.5 text-right font-bold text-slate-900 font-mono">{formatINR(amt)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex justify-end mt-3">
                      <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl px-4 py-2.5 flex items-center gap-5 text-xs">
                        <span className="font-bold text-emerald-700">Total Value (excl. GST)</span>
                        <span className="font-extrabold text-emerald-700 font-mono">
                          {formatINR(
                            viewItem.totalValue ??
                              (viewItem.items || []).reduce(
                                (s, it) => s + (Number(it.acceptedQty) || 0) * (Number(it.rate) || 0),
                                0
                              )
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* View Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-100 bg-white flex items-center justify-between gap-2.5 shrink-0">
              <div className="flex items-center gap-2">
                {activeTab === "pos" && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleViewPoPdf(viewItem)}
                      disabled={poPdfLoadingId === viewItem.id}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                    >
                      {poPdfLoadingId === viewItem.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <FileText className="w-3.5 h-3.5" />
                      )}
                      <span>View PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPoPdf(viewItem)}
                      disabled={poPdfDownloadingId === viewItem.id}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                    >
                      {poPdfDownloadingId === viewItem.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>Download PDF</span>
                    </button>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2.5">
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
                    setViewModalOpen(false);
                    handleEdit(viewItem);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Edit</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PO PDF Preview Modal */}
      {poPdfModalOpen && poPdfUrl && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl h-[92vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-orange-100 bg-orange-50/60 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 rounded-lg bg-orange-500 text-white shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-slate-900 truncate">
                    Purchase Order PDF — {poPdfTitle}
                  </h2>
                  <p className="text-[11px] text-slate-500 truncate">
                    {poPdfTarget?.vendorName || "Official Document"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={poPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Open Tab</span>
                </a>
                <button
                  type="button"
                  onClick={() => poPdfTarget && handleDownloadPoPdf(poPdfTarget)}
                  disabled={poPdfDownloadingId === poPdfTarget?.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                >
                  {poPdfDownloadingId === poPdfTarget?.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={closePoPdfModal}
                  title="Close Preview"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white/80 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100 p-2 sm:p-3 overflow-hidden">
              <iframe
                src={poPdfUrl}
                title={`PO PDF ${poPdfTitle}`}
                className="w-full h-full rounded-xl border border-slate-200 bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
