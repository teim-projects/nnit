import React, { useState, useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  Box,
  Tag,
  Scale,
  Warehouse as WarehouseIcon,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  Filter,
  Download,
  AlertCircle,
  BarChart3,
  Eye,
  X,
  Building2,
  ShoppingCart,
  FileText,
  IndianRupee
} from "lucide-react";
import Swal from "sweetalert2";
import { InventoryService } from "../../services/inventoryService";

export default function InventoryMasters() {
  const location = useLocation();
  const navigate = useNavigate();

  // Determine active tab from URL path
  const getTabFromPath = (pathname) => {
    if (pathname.includes("sub-categories")) return "subcategories";
    if (pathname.includes("categories")) return "categories";
    if (pathname.includes("brands")) return "brands";
    if (pathname.includes("uom")) return "uom";
    if (pathname.includes("warehouses")) return "warehouses";
    return "products";
  };

  const [activeTab, setActiveTab] = useState(() => getTabFromPath(location.pathname));
  const [search, setSearch] = useState("");

  // Master Data State
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [uoms, setUoms] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [grns, setGrns] = useState([]);
  const [mtns, setMtns] = useState([]);
  const [dcs, setDcs] = useState([]);
  const [returns, setReturns] = useState([]);
  const [adjustments, setAdjustments] = useState([]);

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({});

  // View Details Modal
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [productViewTab, setProductViewTab] = useState("overview");

  const formatINR = (val) =>
    `₹${(Number(val) || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;

  const fmtQty = (val) =>
    Number(Number(val || 0).toFixed(2)).toLocaleString("en-IN", {
      maximumFractionDigits: 2
    });

  const fmtDisplayDate = (dateStr) => {
    if (!dateStr) return "—";
    const dt = new Date(dateStr);
    if (isNaN(dt.getTime())) return dateStr;
    return dt.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const handleView = (item) => {
    setViewItem(item);
    setProductViewTab("overview");
    setViewModalOpen(true);
  };

  useEffect(() => {
    setActiveTab(getTabFromPath(location.pathname));
  }, [location.pathname]);

  const loadData = async () => {
    try {
      const [prods, cats, subs, brs, uList, whs, poList, grnList, mtnList, dcList, retList, adjList] =
        await Promise.all([
          InventoryService.getProducts(),
          InventoryService.getCategories(),
          InventoryService.getSubCategories(),
          InventoryService.getBrands(),
          InventoryService.getUOMs(),
          InventoryService.getWarehouses(),
          InventoryService.getPurchaseOrders().catch(() => []),
          InventoryService.getGRNs().catch(() => []),
          InventoryService.getMTNs().catch(() => []),
          InventoryService.getDeliveryChallans().catch(() => []),
          InventoryService.getMaterialReturns().catch(() => []),
          InventoryService.getStockAdjustments().catch(() => [])
        ]);
      setProducts(prods);
      setCategories(cats);
      setSubCategories(subs);
      setBrands(brs);
      setUoms(uList);
      setWarehouses(whs);
      setPurchaseOrders(poList || []);
      setGrns(grnList || []);
      setMtns(mtnList || []);
      setDcs(dcList || []);
      setReturns(retList || []);
      setAdjustments(adjList || []);
    } catch (err) {
      console.error("Failed to load inventory masters:", err);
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

  // Open Add / Edit Modal
  const openModal = (item = null) => {
    setEditingItem(item);
    if (item) {
      setFormData({ ...item });
    } else {
      // Default empty form state per tab
      if (activeTab === "categories") {
        setFormData({ name: "", code: "", description: "", status: "Active" });
      } else if (activeTab === "subcategories") {
        setFormData({ name: "", code: "", categoryId: categories[0]?.id || "", description: "" });
      } else if (activeTab === "brands") {
        setFormData({ name: "", code: "", country: "India", website: "", status: "Active" });
      } else if (activeTab === "uom") {
        setFormData({ name: "", code: "", precision: 0, status: "Active" });
      } else if (activeTab === "warehouses") {
        setFormData({ name: "", code: "", city: "", state: "Maharashtra", address: "", manager: "", phone: "", isPrimary: false, status: "Active" });
      } else {
        // Products
        const defaultCat = categories[0];
        const matchingSub = subCategories.find((s) => s.categoryId === defaultCat?.id);
        setFormData({
          name: "",
          sku: "",
          itemType: "component",
          category: defaultCat?.name || "",
          categoryId: defaultCat?.id || "",
          subCategory: matchingSub?.name || "",
          subCategoryId: matchingSub?.id || "",
          brand: brands[0]?.name || "",
          brandId: brands[0]?.id || "",
          uom: uoms[0]?.code || "",
          uomId: uoms[0]?.id || "",
          costPrice: 0,
          sellingPrice: 0,
          gstRate: 18,
          minStock: 5,
          reorderQty: 10,
          hsnCode: "",
          barcode: "",
          description: "",
          status: "Active"
        });
      }
    }
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (activeTab === "categories") {
        await InventoryService.saveCategory(formData);
      } else if (activeTab === "subcategories") {
        await InventoryService.saveSubCategory(formData);
      } else if (activeTab === "brands") {
        await InventoryService.saveBrand(formData);
      } else if (activeTab === "uom") {
        await InventoryService.saveUOM(formData);
      } else if (activeTab === "warehouses") {
        await InventoryService.saveWarehouse(formData);
      } else {
        await InventoryService.saveProduct(formData);
      }

      await loadData();
      setModalOpen(false);
      Swal.fire({
        icon: "success",
        title: "Saved Successfully!",
        timer: 1400,
        showConfirmButton: false
      });
    } catch (err) {
      const msg = err?.response?.data ? JSON.stringify(err.response.data) : err.message;
      Swal.fire("Save Failed", msg || "Could not save master record to database.", "error");
    }
  };

  const handleDelete = (id, name) => {
    Swal.fire({
      title: "Are you sure?",
      text: `Delete "${name}" from master database?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "Yes, delete it"
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          if (activeTab === "categories") await InventoryService.deleteCategory(id);
          else if (activeTab === "subcategories") await InventoryService.deleteSubCategory(id);
          else if (activeTab === "brands") await InventoryService.deleteBrand(id);
          else if (activeTab === "uom") await InventoryService.deleteUOM(id);
          else if (activeTab === "warehouses") await InventoryService.deleteWarehouse(id);
          else await InventoryService.deleteProduct(id);

          await loadData();
          Swal.fire("Deleted!", "Record has been removed.", "success");
        } catch (err) {
          const msg = err?.response?.data ? JSON.stringify(err.response.data) : err.message;
          Swal.fire("Delete Failed", msg || "Could not delete record.", "error");
        }
      }
    });
  };

  return (
    <div className="p-4 sm:p-5 lg:p-6 space-y-5 w-full pb-16">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 mb-1 uppercase tracking-wider">
            <span>Inventory ERP</span>
            <span>•</span>
            <span>Master Configurations</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Inventory Foundation Masters
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure items, classification categories, brands, units of measurement, and multi-location warehouses.
          </p>
        </div>

        <button
          onClick={() => openModal()}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition transform hover:scale-105 active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>
            {activeTab === "categories"
              ? "Add Category"
              : activeTab === "subcategories"
              ? "Add Sub Category"
              : activeTab === "brands"
              ? "Add Brand"
              : activeTab === "uom"
              ? "Add UOM"
              : activeTab === "warehouses"
              ? "Add Warehouse"
              : "Add Product"}
          </span>
        </button>
      </div>

      {/* ── MASTER TABS (Directly matches the screenshot menu items) ── */}
      <div className="flex items-center gap-1.5 bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/80 overflow-x-auto no-scrollbar">
        {[
          { id: "products", label: "Products", path: "/inventory/products", icon: Box },
          { id: "categories", label: "Categories", path: "/inventory/categories", icon: Tag },
          { id: "subcategories", label: "Sub Categories", path: "/inventory/sub-categories", icon: Tag },
          { id: "brands", label: "Brands", path: "/inventory/brands", icon: Tag },
          { id: "uom", label: "Units / UOM", path: "/inventory/uom", icon: Scale },
          { id: "warehouses", label: "Warehouses", path: "/inventory/warehouses", icon: WarehouseIcon },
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

      {/* ── SEARCH & TABLE CONTAINER ── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        {/* Table Search Bar */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search in ${activeTab}...`}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>
          <div className="flex items-center gap-3 self-end sm:self-center">
            {activeTab === "products" && (
              <Link
                to="/inventory/reports/product-price-comparison"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition border border-indigo-200/60"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Price Comparison & Trends</span>
              </Link>
            )}
            <span className="text-xs font-semibold text-slate-400">
              {activeTab === "products" && `${products.length} Products`}
              {activeTab === "categories" && `${categories.length} Categories`}
              {activeTab === "subcategories" && `${subCategories.length} Sub Categories`}
              {activeTab === "brands" && `${brands.length} Brands`}
              {activeTab === "uom" && `${uoms.length} Units`}
              {activeTab === "warehouses" && `${warehouses.length} Storage Locations`}
            </span>
          </div>
        </div>

        {/* ── TAB 1: CATEGORIES (Selected in Screenshot 1!) ── */}
        {activeTab === "categories" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="p-3.5">Code</th>
                  <th className="p-3.5">Category Name</th>
                  <th className="p-3.5">Description</th>
                  <th className="p-3.5 text-center">Subcategories</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(() => {
                  const rows = categories.filter(
                    (c) =>
                      !search ||
                      c.name.toLowerCase().includes(search.toLowerCase()) ||
                      c.code.toLowerCase().includes(search.toLowerCase())
                  );
                  if (rows.length === 0) {
                    return (
                      <tr>
                        <td colSpan="6" className="p-8 text-center text-slate-400 font-medium">
                          No categories found. Click &quot;Add Category&quot; to create one.
                        </td>
                      </tr>
                    );
                  }
                  return rows.map((cat) => {
                    const subCount = subCategories.filter((s) => s.categoryId === cat.id).length;
                    return (
                      <tr key={cat.id} className="hover:bg-blue-50/30 transition">
                        <td className="p-3.5 font-mono font-bold text-blue-700">{cat.code}</td>
                        <td className="p-3.5 font-bold text-slate-900">{cat.name}</td>
                        <td className="p-3.5 text-slate-500 max-w-xs truncate">{cat.description || "—"}</td>
                        <td className="p-3.5 text-center">
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[11px]">
                            {subCount} Subcats
                          </span>
                        </td>
                        <td className="p-3.5 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            (cat.status || "Active") === "Active"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-600"
                          }`}>
                            {cat.status || "Active"}
                          </span>
                        </td>
                        <td className="p-3.5 text-right space-x-1.5">
                          <button
                            onClick={() => handleView(cat)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                            title="View Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => openModal(cat)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(cat.id, cat.name)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
        )}

        {/* ── TAB 2: PRODUCTS ── */}
        {activeTab === "products" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="p-3.5">SKU Code</th>
                  <th className="p-3.5">Product Name</th>
                  <th className="p-3.5">Type</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">UOM</th>
                  <th className="p-3.5 text-right">Cost Price (₹)</th>
                  <th className="p-3.5 text-right">Selling Price (₹)</th>
                  <th className="p-3.5 text-center">Available Stock</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(() => {
                  const rows = products.filter(
                    (p) =>
                      !search ||
                      p.name.toLowerCase().includes(search.toLowerCase()) ||
                      p.sku.toLowerCase().includes(search.toLowerCase())
                  );
                  if (rows.length === 0) {
                    return (
                      <tr>
                        <td colSpan="9" className="p-8 text-center text-slate-400 font-medium">
                          No products found. Click &quot;Add Product&quot; to add one.
                        </td>
                      </tr>
                    );
                  }
                  return rows.map((prod) => {
                    const totalAvail = Object.values(prod.stocks || {}).reduce((s, v) => s + (Number(v) || 0), 0);
                    return (
                      <tr key={prod.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3.5 font-mono font-bold text-slate-900">{prod.sku}</td>
                        <td className="p-3.5">
                          <div className="font-semibold text-slate-900">{prod.name}</div>
                          {prod.brand && <div className="text-[11px] text-slate-400">{prod.brand}</div>}
                        </td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            prod.itemType === "finished_product"
                              ? "bg-purple-100 text-purple-700"
                              : prod.itemType === "component"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-amber-100 text-amber-700"
                          }`}>
                            {prod.itemType?.replace("_", " ")}
                          </span>
                        </td>
                        <td className="p-3.5 text-slate-600">
                          <div>{prod.category || "—"}</div>
                          {prod.subCategory && <div className="text-[11px] text-slate-400">{prod.subCategory}</div>}
                        </td>
                        <td className="p-3.5 font-bold text-slate-500">{prod.uom || "—"}</td>
                        <td className="p-3.5 text-right font-mono font-bold text-slate-700">₹ {Number(prod.costPrice).toLocaleString()}</td>
                        <td className="p-3.5 text-right font-mono font-bold text-emerald-600">₹ {Number(prod.sellingPrice).toLocaleString()}</td>
                        <td className="p-3.5 text-center font-extrabold text-slate-900">{totalAvail}</td>
                        <td className="p-3.5 text-right space-x-1.5">
                          <button
                            onClick={() => handleView(prod)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                            title="View Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => openModal(prod)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(prod.id, prod.name)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
        )}

        {/* ── TAB 3: SUB CATEGORIES ── */}
        {activeTab === "subcategories" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="p-3.5">Code</th>
                  <th className="p-3.5">Sub Category Name</th>
                  <th className="p-3.5">Parent Category</th>
                  <th className="p-3.5">Description</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(() => {
                  const rows = subCategories.filter(
                    (s) =>
                      !search ||
                      s.name.toLowerCase().includes(search.toLowerCase()) ||
                      s.code.toLowerCase().includes(search.toLowerCase())
                  );
                  if (rows.length === 0) {
                    return (
                      <tr>
                        <td colSpan="5" className="p-8 text-center text-slate-400 font-medium">
                          No sub categories found. Click &quot;Add Sub Category&quot; to create one.
                        </td>
                      </tr>
                    );
                  }
                  return rows.map((sub) => {
                    const parent = categories.find((c) => c.id === sub.categoryId)?.name || sub.categoryName || "—";
                    return (
                      <tr key={sub.id} className="hover:bg-slate-50 transition">
                        <td className="p-3.5 font-mono font-bold text-blue-700">{sub.code}</td>
                        <td className="p-3.5 font-bold text-slate-900">{sub.name}</td>
                        <td className="p-3.5 text-slate-700 font-semibold">{parent}</td>
                        <td className="p-3.5 text-slate-500">{sub.description || "—"}</td>
                        <td className="p-3.5 text-right space-x-1.5">
                          <button
                            onClick={() => handleView({ ...sub, parentCategory: parent })}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                            title="View Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => openModal(sub)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(sub.id, sub.name)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
        )}

        {/* ── TAB 4: BRANDS ── */}
        {activeTab === "brands" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="p-3.5">Brand Code</th>
                  <th className="p-3.5">Brand Name</th>
                  <th className="p-3.5">Country of Origin</th>
                  <th className="p-3.5">Website</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(() => {
                  const rows = brands.filter(
                    (b) =>
                      !search ||
                      (b.name || "").toLowerCase().includes(search.toLowerCase()) ||
                      (b.code || "").toLowerCase().includes(search.toLowerCase()) ||
                      (b.country || "").toLowerCase().includes(search.toLowerCase())
                  );
                  if (rows.length === 0) {
                    return (
                      <tr>
                        <td colSpan="6" className="p-8 text-center text-slate-400 font-medium">
                          No brands found. Click &quot;Add Brand&quot; to create one.
                        </td>
                      </tr>
                    );
                  }
                  return rows.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 transition">
                    <td className="p-3.5 font-mono font-bold text-blue-700">{b.code || "—"}</td>
                    <td className="p-3.5 font-bold text-slate-900">{b.name}</td>
                    <td className="p-3.5 text-slate-600">{b.country || "India"}</td>
                    <td className="p-3.5">
                      {b.website ? (
                        <a
                          href={b.website.startsWith("http") ? b.website : `https://${b.website}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 hover:underline"
                        >
                          {b.website}
                        </a>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="p-3.5 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        (b.status || "Active") === "Active"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}>
                        {b.status || "Active"}
                      </span>
                    </td>
                    <td className="p-3.5 text-right space-x-1.5">
                      <button
                        onClick={() => handleView(b)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                        title="View Details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => openModal(b)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                        title="Edit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(b.id, b.name)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ));
                })()}
              </tbody>
            </table>
          </div>
        )}

        {/* ── TAB 5: UNITS / UOM ── */}
        {activeTab === "uom" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="p-3.5">Unit Symbol / Code</th>
                  <th className="p-3.5">Unit Name</th>
                  <th className="p-3.5 text-center">Decimal Precision</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(() => {
                  const rows = uoms.filter(
                    (u) =>
                      !search ||
                      (u.name || "").toLowerCase().includes(search.toLowerCase()) ||
                      (u.code || "").toLowerCase().includes(search.toLowerCase())
                  );
                  if (rows.length === 0) {
                    return (
                      <tr>
                        <td colSpan="5" className="p-8 text-center text-slate-400 font-medium">
                          No units found. Click &quot;Add UOM&quot; to create one.
                        </td>
                      </tr>
                    );
                  }
                  return rows.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 transition">
                    <td className="p-3.5 font-mono font-bold text-blue-700">{u.code}</td>
                    <td className="p-3.5 font-bold text-slate-900">{u.name}</td>
                    <td className="p-3.5 text-center font-mono">{u.precision ?? 0} decimals</td>
                    <td className="p-3.5 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        (u.status || "Active") === "Active"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}>
                        {u.status || "Active"}
                      </span>
                    </td>
                    <td className="p-3.5 text-right space-x-1.5">
                      <button
                        onClick={() => handleView(u)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                        title="View Details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => openModal(u)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                        title="Edit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(u.id, u.name)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ));
                })()}
              </tbody>
            </table>
          </div>
        )}

        {/* ── TAB 6: WAREHOUSES ── */}
        {activeTab === "warehouses" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="p-3.5">Code</th>
                  <th className="p-3.5">Warehouse Name</th>
                  <th className="p-3.5">Location / City</th>
                  <th className="p-3.5">Facility Manager</th>
                  <th className="p-3.5">Phone</th>
                  <th className="p-3.5 text-center">Primary</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(() => {
                  const rows = warehouses.filter(
                    (wh) =>
                      !search ||
                      (wh.name || "").toLowerCase().includes(search.toLowerCase()) ||
                      (wh.code || "").toLowerCase().includes(search.toLowerCase()) ||
                      (wh.city || "").toLowerCase().includes(search.toLowerCase())
                  );
                  if (rows.length === 0) {
                    return (
                      <tr>
                        <td colSpan="7" className="p-8 text-center text-slate-400 font-medium">
                          No warehouses found. Click &quot;Add Warehouse&quot; to create one.
                        </td>
                      </tr>
                    );
                  }
                  return rows.map((wh) => (
                  <tr key={wh.id} className="hover:bg-slate-50 transition">
                    <td className="p-3.5 font-mono font-bold text-blue-700">{wh.code}</td>
                    <td className="p-3.5 font-bold text-slate-900">{wh.name}</td>
                    <td className="p-3.5 text-slate-600">{wh.city}{wh.state ? `, ${wh.state}` : ""}</td>
                    <td className="p-3.5 font-semibold text-slate-800">{wh.manager || "—"}</td>
                    <td className="p-3.5 font-mono text-slate-600">{wh.phone || "—"}</td>
                    <td className="p-3.5 text-center">
                      {wh.isPrimary ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-800">
                          Primary Plant
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="p-3.5 text-right space-x-1.5">
                      <button
                        onClick={() => handleView(wh)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                        title="View Details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => openModal(wh)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                        title="Edit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(wh.id, wh.name)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ));
                })()}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── CREATE / EDIT MASTER MODAL ── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className={`bg-white rounded-2xl shadow-2xl border border-slate-200 w-full animate-scale-up flex flex-col max-h-[92vh] overflow-hidden ${
            activeTab === "products" ? "max-w-2xl" : "max-w-xl"
          }`}>
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
              <h2 className="text-lg font-bold text-slate-900">
                {editingItem ? "Edit" : "Add New"}{" "}
                {activeTab === "categories"
                  ? "Category"
                  : activeTab === "subcategories"
                  ? "Sub Category"
                  : activeTab === "brands"
                  ? "Brand"
                  : activeTab === "uom"
                  ? "Unit of Measure"
                  : activeTab === "warehouses"
                  ? "Warehouse"
                  : "Product"}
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
              <div className="p-6 overflow-y-auto flex-1">
                <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-5 space-y-4">
                  {/* Category form fields */}
                  {activeTab === "categories" && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Category Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.name || ""}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="e.g. Barriers & Access Hardware"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Category Code <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.code || ""}
                            onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                            placeholder="e.g. BARRIERS"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 uppercase font-mono placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Description
                        </label>
                        <textarea
                          rows={3}
                          value={formData.description || ""}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                          placeholder="Brief category scope..."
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
                    </>
                  )}

                  {/* Product form fields */}
                  {activeTab === "products" && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            SKU / Item Code <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.sku || ""}
                            onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                            placeholder="e.g. NNIT-ABB-PRO4"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 font-mono uppercase placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Item Type <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={formData.itemType || "component"}
                            onChange={(e) => setFormData({ ...formData, itemType: e.target.value })}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          >
                            <option value="finished_product">Finished Product</option>
                            <option value="component">Component</option>
                            <option value="spare_part">Spare Part</option>
                            <option value="consumable">Consumable</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Product Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.name || ""}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g. Automatic Boom Barrier Pro 4M"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Category
                          </label>
                          <select
                            value={formData.category || ""}
                            onChange={(e) => {
                              const cat = categories.find((c) => c.name === e.target.value);
                              setFormData({
                                ...formData,
                                category: e.target.value,
                                categoryId: cat?.id || null,
                                subCategory: "",
                                subCategoryId: null
                              });
                            }}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          >
                            <option value="">-- Select Category --</option>
                            {categories.map((c) => (
                              <option key={c.id} value={c.name}>{c.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Sub Category
                          </label>
                          <select
                            value={formData.subCategory || ""}
                            onChange={(e) => {
                              const sub = subCategories.find((s) => s.name === e.target.value);
                              setFormData({
                                ...formData,
                                subCategory: e.target.value,
                                subCategoryId: sub?.id || null
                              });
                            }}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          >
                            <option value="">-- Select Sub Category --</option>
                            {subCategories
                              .filter((s) => !formData.categoryId || s.categoryId === formData.categoryId)
                              .map((s) => (
                                <option key={s.id} value={s.name}>{s.name}</option>
                              ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Brand
                          </label>
                          <select
                            value={formData.brand || ""}
                            onChange={(e) => setFormData({ ...formData, brand: e.target.value, brandId: brands.find((b) => b.name === e.target.value)?.id || null })}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          >
                            <option value="">-- Select Brand --</option>
                            {brands.map((b) => (
                              <option key={b.id} value={b.name}>{b.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            UOM
                          </label>
                          <select
                            value={formData.uom || ""}
                            onChange={(e) => setFormData({ ...formData, uom: e.target.value, uomId: uoms.find((u) => u.code === e.target.value)?.id || null })}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          >
                            <option value="">-- Select UOM --</option>
                            {uoms.map((u) => (
                              <option key={u.id} value={u.code}>{u.name} ({u.code})</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Cost Price (₹) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            required
                            min="0"
                            step="0.01"
                            value={formData.costPrice ?? 0}
                            onChange={(e) => setFormData({ ...formData, costPrice: Number(e.target.value) })}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Selling Price (₹)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={formData.sellingPrice ?? 0}
                            onChange={(e) => setFormData({ ...formData, sellingPrice: Number(e.target.value) })}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            GST Rate (%)
                          </label>
                          <select
                            value={formData.gstRate ?? 18}
                            onChange={(e) => setFormData({ ...formData, gstRate: Number(e.target.value) })}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          >
                            <option value={0}>0%</option>
                            <option value={5}>5%</option>
                            <option value={12}>12%</option>
                            <option value={18}>18%</option>
                            <option value={28}>28%</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            HSN / SAC Code
                          </label>
                          <input
                            type="text"
                            value={formData.hsnCode || ""}
                            onChange={(e) => setFormData({ ...formData, hsnCode: e.target.value })}
                            placeholder="e.g. 7315"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 font-mono placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Min Safety Level
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={formData.minStock ?? 5}
                            onChange={(e) => setFormData({ ...formData, minStock: Number(e.target.value) })}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Reorder Qty
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={formData.reorderQty ?? 10}
                            onChange={(e) => setFormData({ ...formData, reorderQty: Number(e.target.value) })}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Barcode
                          </label>
                          <input
                            type="text"
                            value={formData.barcode || ""}
                            onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                            placeholder="Optional barcode"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Description
                        </label>
                        <textarea
                          rows={2}
                          value={formData.description || ""}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                          placeholder="Technical specifications or remarks..."
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </>
                  )}

                  {/* Warehouse form fields */}
                  {activeTab === "warehouses" && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Warehouse Code <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.code || ""}
                            onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                            placeholder="e.g. WH-PUN"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 uppercase font-mono placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Warehouse Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.name || ""}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="e.g. Main Warehouse"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            City <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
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
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Address
                        </label>
                        <textarea
                          rows={2}
                          value={formData.address || ""}
                          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                          placeholder="Full street / industrial estate address..."
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Facility Manager
                          </label>
                          <input
                            type="text"
                            value={formData.manager || ""}
                            onChange={(e) => setFormData({ ...formData, manager: e.target.value })}
                            placeholder="e.g. Rajesh Sharma"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Contact Phone
                          </label>
                          <input
                            type="text"
                            value={formData.phone || ""}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            placeholder="+91 98220 11223"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={Boolean(formData.isPrimary)}
                          onChange={(e) => setFormData({ ...formData, isPrimary: e.target.checked })}
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-xs font-semibold text-slate-700">Set as Primary Plant / Warehouse</span>
                      </label>
                    </>
                  )}

                  {/* UOM form fields */}
                  {activeTab === "uom" && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Unit Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.name || ""}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="e.g. Pieces"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Symbol / Code <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.code || ""}
                            onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                            placeholder="e.g. PCS"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 uppercase font-mono placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Decimal Precision
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="4"
                            value={formData.precision ?? 0}
                            onChange={(e) => setFormData({ ...formData, precision: Math.max(0, Math.min(4, Number(e.target.value) || 0)) })}
                            placeholder="0"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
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
                    </>
                  )}

                  {/* Brand form fields */}
                  {activeTab === "brands" && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Brand Name <span className="text-red-500">*</span>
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
                            Code
                          </label>
                          <input
                            type="text"
                            value={formData.code || ""}
                            onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                            placeholder="e.g. MDS"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 uppercase font-mono placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Country of Origin
                          </label>
                          <input
                            type="text"
                            list="brand-country-suggestions"
                            value={formData.country || ""}
                            onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                            placeholder="e.g. India, Germany, China"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                          <datalist id="brand-country-suggestions">
                            <option value="India" />
                            <option value="Germany" />
                            <option value="Italy" />
                            <option value="China" />
                            <option value="Japan" />
                            <option value="USA" />
                            <option value="Taiwan" />
                            <option value="South Korea" />
                            <option value="United Kingdom" />
                          </datalist>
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
                          Website
                        </label>
                        <input
                          type="text"
                          value={formData.website || ""}
                          onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                          placeholder="e.g. https://www.brandwebsite.com"
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </>
                  )}

                  {/* Sub category form fields */}
                  {activeTab === "subcategories" && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Subcategory Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.name || ""}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="e.g. Barrier Cabinets"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                            Code <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.code || ""}
                            onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                            placeholder="e.g. BCAB"
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 uppercase font-mono placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Parent Category <span className="text-red-500">*</span>
                        </label>
                        <select
                          required
                          value={formData.categoryId || ""}
                          onChange={(e) => setFormData({ ...formData, categoryId: Number(e.target.value) })}
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        >
                          <option value="">-- Select Category --</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Description
                        </label>
                        <textarea
                          rows={2}
                          value={formData.description || ""}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                          placeholder="Brief subcategory description..."
                          className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Action buttons */}
              <div className="px-6 py-4 border-t border-slate-100 bg-white flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition cursor-pointer"
                >
                  {editingItem ? "Update Master Record" : "Save Master Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── VIEW DETAILS MODAL (Matches Clean ERP Spec UI) ── */}
      {viewModalOpen && viewItem && (() => {
        const isProductView = activeTab === "products";

        // 1. Purchase History & Price History lines (POs + GRNs)
        const poHistoryLines = [];
        const uniqueVendors = new Set();
        const uniquePoNumbers = new Set();

        if (isProductView) {
          purchaseOrders.forEach((po) => {
            (po.items || []).forEach((it) => {
              if (it.sku === viewItem.sku) {
                const qty = Number(it.orderedQty) || 0;
                const rate = Number(it.unitPrice) || 0;
                const disc = Number(it.discountPercent) || 0;
                const taxable = Number(it.taxableAmount ?? qty * rate * (1 - disc / 100));
                const gstAmount = Number(it.gstAmount ?? taxable * ((Number(it.taxRate ?? viewItem.gstRate ?? 18)) / 100));
                const total = Number(it.lineTotal ?? taxable + gstAmount);
                const linkedGrn = grns.find(
                  (g) =>
                    g.poNumber === po.poNumber &&
                    g.status !== "Draft" &&
                    (g.items || []).some((gi) => gi.sku === viewItem.sku)
                );
                if (po.vendorName) uniqueVendors.add(po.vendorName);
                if (po.poNumber) uniquePoNumbers.add(po.poNumber);

                poHistoryLines.push({
                  date: po.orderDate || "",
                  vendorName: po.vendorName || "—",
                  poNumber: po.poNumber || "—",
                  grnNumber: linkedGrn?.grnNumber || "—",
                  qty,
                  uom: it.uom || viewItem.uom || "NOS",
                  rate,
                  gstAmount,
                  total,
                  status: po.status || "Sent"
                });
              }
            });
          });

          // Include direct GRN receipts (without PO)
          grns.forEach((g) => {
            if (g.poNumber || g.status === "Draft") return;
            (g.items || []).forEach((it) => {
              if (it.sku === viewItem.sku) {
                const qty = Number(it.acceptedQty ?? it.receivedQty) || 0;
                const rate = Number(it.rate) || Number(viewItem.costPrice) || 0;
                const gstAmount = qty * rate * ((Number(viewItem.gstRate ?? 18)) / 100);
                const total = Number(it.amount ?? qty * rate) + gstAmount;
                if (g.vendorName) uniqueVendors.add(g.vendorName);
                poHistoryLines.push({
                  date: g.receivedDate || "",
                  vendorName: g.vendorName || "Direct Receipt",
                  poNumber: "Direct",
                  grnNumber: g.grnNumber || "—",
                  qty,
                  uom: it.uom || viewItem.uom || "NOS",
                  rate,
                  gstAmount,
                  total,
                  status: g.status || "Verified"
                });
              }
            });
          });

          poHistoryLines.sort((a, b) => new Date(b.date) - new Date(a.date));
        }

        const poRates = poHistoryLines.map((l) => l.rate).filter((r) => r > 0);
        const latestRate = poRates[0] ?? Number(viewItem.costPrice || 0);
        const previousRate = poRates[1] ?? latestRate;
        const lowestRate = poRates.length ? Math.min(...poRates) : Number(viewItem.costPrice || 0);
        const highestRate = poRates.length ? Math.max(...poRates) : Number(viewItem.costPrice || 0);
        const averageRate = poRates.length
          ? poRates.reduce((s, r) => s + r, 0) / poRates.length
          : Number(viewItem.costPrice || 0);
        const lastVendor = poHistoryLines[0]?.vendorName || null;

        // 2. Stock Summary Totals & Movement Ledger (Opening + GRNs + MTNs + DCs + Returns + Adjustments)
        const whStocks = viewItem.warehouseStocks || [];
        const currentTotalStock = Object.values(viewItem.stocks || {}).reduce(
          (s, v) => s + (Number(v) || 0),
          0
        );
        const totalOpeningStock = whStocks.reduce((s, ws) => s + (Number(ws.opening_quantity) || 0), 0);
        const totalReceiptStock = whStocks.reduce((s, ws) => s + (Number(ws.receipt_quantity) || 0), 0);
        const totalSentStock = whStocks.reduce((s, ws) => s + (Number(ws.sent_quantity) || 0), 0);
        const totalClosingStock = whStocks.length
          ? whStocks.reduce((s, ws) => s + (Number(ws.on_hand_quantity) || 0), 0)
          : currentTotalStock;

        const ledgerRows = [];
        if (isProductView) {
          if (totalOpeningStock > 0) {
            ledgerRows.push({
              date: viewItem.created_at || "2026-01-01",
              sortOrder: 0,
              type: "Opening Stock",
              document: `OS-${viewItem.sku || viewItem.id}`,
              inQty: totalOpeningStock,
              outQty: 0
            });
          }
          grns.forEach((g) => {
            if (g.status === "Draft") return;
            (g.items || []).forEach((it) => {
              if (it.sku === viewItem.sku) {
                const q = Number(it.acceptedQty ?? it.receivedQty) || 0;
                if (q > 0) {
                  ledgerRows.push({
                    date: g.receivedDate || "",
                    sortOrder: 1,
                    type: "GRN",
                    document: g.grnNumber,
                    inQty: q,
                    outQty: 0
                  });
                }
              }
            });
          });
          mtns.forEach((m) => {
            if (m.status === "Draft" || m.transferType === "transfer") return;
            (m.items || []).forEach((it) => {
              if (it.sku === viewItem.sku) {
                const q = Number(it.qty) || 0;
                if (q > 0) {
                  ledgerRows.push({
                    date: m.date || "",
                    sortOrder: 2,
                    type: "MTN",
                    document: m.mtnNumber,
                    inQty: 0,
                    outQty: q
                  });
                }
              }
            });
          });
          dcs.forEach((d) => {
            if (d.status === "Draft") return;
            (d.items || []).forEach((it) => {
              if (it.sku === viewItem.sku) {
                const q = Number(it.qty) || 0;
                if (q > 0) {
                  ledgerRows.push({
                    date: d.dispatchDate || "",
                    sortOrder: 3,
                    type: "DC",
                    document: d.dcNumber,
                    inQty: 0,
                    outQty: q
                  });
                }
              }
            });
          });
          returns.forEach((r) => {
            if (r.status === "Draft") return;
            (r.items || []).forEach((it) => {
              if (it.sku === viewItem.sku) {
                const q = Number(it.qty) || 0;
                if (q > 0) {
                  ledgerRows.push({
                    date: r.returnDate || "",
                    sortOrder: 4,
                    type: "Return",
                    document: r.returnNumber,
                    inQty: q,
                    outQty: 0
                  });
                }
              }
            });
          });
          adjustments.forEach((a) => {
            (a.items || []).forEach((it) => {
              if (it.sku === viewItem.sku) {
                const diff = Number(it.diff) || 0;
                if (diff !== 0) {
                  ledgerRows.push({
                    date: a.date || "",
                    sortOrder: 5,
                    type: "Adjustment",
                    document: a.adjNumber,
                    inQty: diff > 0 ? diff : 0,
                    outQty: diff < 0 ? Math.abs(diff) : 0
                  });
                }
              }
            });
          });

          // Sort chronologically oldest->newest to calculate running balance, then reverse to show newest first
          ledgerRows.sort((a, b) => {
            const da = new Date(a.date || 0).getTime();
            const db = new Date(b.date || 0).getTime();
            if (da !== db) return da - db;
            return a.sortOrder - b.sortOrder;
          });
          let running = 0;
          ledgerRows.forEach((row) => {
            running = Math.max(0, running + row.inQty - row.outQty);
            row.balance = running;
          });
          ledgerRows.reverse();
        }

        const ledgerInSum = ledgerRows.reduce((s, r) => s + (r.type === "Opening Stock" ? 0 : r.inQty), 0);
        const ledgerOutSum = ledgerRows.reduce((s, r) => s + r.outQty, 0);
        const displayReceipt = totalReceiptStock || ledgerInSum;
        const displaySent = totalSentStock || ledgerOutSum;

        const keyValueRow = (label, value, mono = false) => (
          <div className="flex items-center justify-between gap-4 py-2.5 border-b border-slate-100 text-xs">
            <span className="text-slate-500">{label}</span>
            <span className={`font-medium text-slate-900 text-right ${mono ? "font-mono" : ""}`}>
              {value || "—"}
            </span>
          </div>
        );

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
            <div className={`bg-white rounded-2xl shadow-2xl border border-slate-200 w-full animate-scale-up flex flex-col max-h-[90vh] overflow-hidden ${
              isProductView ? "max-w-4xl" : "max-w-2xl"
            }`}>
              {/* Clean Header */}
              <div className="px-6 pt-5 pb-3 flex items-center justify-between shrink-0 bg-white">
                <h3 className="text-base font-bold text-slate-900 tracking-tight">
                  {viewItem.name || viewItem.sku || "Record Details"}
                </h3>
                <button
                  type="button"
                  onClick={() => setViewModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Product Sub-Tabs Bar */}
              {isProductView && (
                <div className="px-6 border-b border-slate-200 flex items-center gap-6 text-xs shrink-0 overflow-x-auto no-scrollbar">
                  {[
                    { id: "overview", label: "Overview" },
                    { id: "purchase_history", label: "Purchase History" },
                    { id: "price_history", label: "Price History" },
                    { id: "stock_summary", label: "Stock Summary" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setProductViewTab(tab.id)}
                      className={`pb-3 font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
                        productViewTab === tab.id
                          ? "border-blue-600 text-blue-600"
                          : "border-transparent text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Scrollable Body */}
              <div className="p-6 overflow-y-auto flex-1">
                {isProductView ? (
                  <>
                    {/* TAB 1: OVERVIEW */}
                    {productViewTab === "overview" && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                        {/* Left Key-Value Spec Rows */}
                        <div>
                          {keyValueRow("Product Code", viewItem.sku, true)}
                          {keyValueRow("Category", viewItem.category)}
                          {keyValueRow("Sub Category", viewItem.subCategory)}
                          {keyValueRow("Brand", viewItem.brand)}
                          {keyValueRow("Unit (UOM)", viewItem.uom)}
                          {keyValueRow("HSN / SAC Code", viewItem.hsnCode || viewItem.barcode, true)}
                          {keyValueRow("GST %", `${viewItem.gstRate ?? 18}%`)}
                        </div>

                        {/* Right Price Highlight + PO Purchase Rates + Description */}
                        <div className="space-y-4">
                          <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl p-4">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 mb-1">
                              BASE PURCHASE PRICE
                            </div>
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-2xl font-black text-blue-700 tracking-tight">
                                {formatINR(viewItem.costPrice)}
                              </span>
                              <span className="text-sm font-semibold text-blue-500">
                                / {viewItem.uom || "NOS"}
                              </span>
                            </div>
                          </div>

                          <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2.5">
                              ACTUAL PURCHASE RATES (FROM POS)
                            </div>
                            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="text-slate-500">Latest</span>
                                <span className="font-bold text-slate-900">{formatINR(latestRate)}</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-slate-500">Previous</span>
                                <span className="font-bold text-slate-900">{formatINR(previousRate)}</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-slate-500">Lowest</span>
                                <span className="font-bold text-slate-900">{formatINR(lowestRate)}</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-slate-500">Highest</span>
                                <span className="font-bold text-slate-900">{formatINR(highestRate)}</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-slate-500">Average</span>
                                <span className="font-bold text-slate-900">{formatINR(averageRate)}</span>
                              </div>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-3 pt-2 border-t border-slate-200/60">
                              {lastVendor ? `Last vendor: ${lastVendor}` : "No PO purchases recorded yet"}
                            </div>
                          </div>

                          {viewItem.description && (
                            <p className="text-xs text-slate-500 leading-relaxed pt-1">
                              {viewItem.description}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* TAB 2: PURCHASE HISTORY */}
                    {productViewTab === "purchase_history" && (
                      <div className="space-y-5">
                        {/* 4 KPI Summary Cards */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                          <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                              <Box className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">CURRENT STOCK</div>
                              <div className="text-base font-black text-slate-900">
                                {fmtQty(currentTotalStock)} {viewItem.uom || "NOS"}
                              </div>
                            </div>
                          </div>

                          <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                              <Building2 className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">VENDORS</div>
                              <div className="text-base font-black text-slate-900">{uniqueVendors.size}</div>
                            </div>
                          </div>

                          <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                              <ShoppingCart className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">TOTAL PURCHASES</div>
                              <div className="text-base font-black text-slate-900">{poHistoryLines.length}</div>
                            </div>
                          </div>

                          <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">TOTAL POS</div>
                              <div className="text-base font-black text-slate-900">{uniquePoNumbers.size}</div>
                            </div>
                          </div>
                        </div>

                        {/* Purchase History Table */}
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200">
                              <tr>
                                <th className="py-2.5 px-3">DATE</th>
                                <th className="py-2.5 px-3">VENDOR</th>
                                <th className="py-2.5 px-3">PO NO.</th>
                                <th className="py-2.5 px-3">GRN NO.</th>
                                <th className="py-2.5 px-3 text-right">QTY</th>
                                <th className="py-2.5 px-3">UOM</th>
                                <th className="py-2.5 px-3 text-right">RATE</th>
                                <th className="py-2.5 px-3 text-right">TOTAL</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {poHistoryLines.length === 0 ? (
                                <tr>
                                  <td colSpan="8" className="p-8 text-center text-slate-400">
                                    No purchase orders found for this product yet.
                                  </td>
                                </tr>
                              ) : (
                                poHistoryLines.map((line, idx) => (
                                  <tr key={`${line.poNumber}-${idx}`} className="hover:bg-slate-50/70">
                                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{fmtDisplayDate(line.date)}</td>
                                    <td className="py-3 px-3 text-slate-800">{line.vendorName}</td>
                                    <td className="py-3 px-3 font-mono font-medium text-blue-600 whitespace-nowrap">{line.poNumber}</td>
                                    <td className="py-3 px-3 font-mono font-medium text-emerald-600 whitespace-nowrap">{line.grnNumber}</td>
                                    <td className="py-3 px-3 text-right text-slate-800">{fmtQty(line.qty)}</td>
                                    <td className="py-3 px-3 text-slate-600">{line.uom}</td>
                                    <td className="py-3 px-3 text-right font-bold text-slate-900 whitespace-nowrap">{formatINR(line.rate)}</td>
                                    <td className="py-3 px-3 text-right text-slate-800 whitespace-nowrap">{formatINR(line.total)}</td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* TAB 3: PRICE HISTORY */}
                    {productViewTab === "price_history" && (
                      <div className="space-y-5">
                        {/* 5 Rate KPI Cards */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                          {[
                            { label: "LATEST RATE", val: latestRate, bg: "bg-blue-50", txt: "text-blue-600" },
                            { label: "PREVIOUS RATE", val: previousRate, bg: "bg-slate-100", txt: "text-slate-500" },
                            { label: "LOWEST RATE", val: lowestRate, bg: "bg-emerald-50", txt: "text-emerald-600" },
                            { label: "HIGHEST RATE", val: highestRate, bg: "bg-red-50", txt: "text-red-500" },
                            { label: "AVG RATE", val: averageRate, bg: "bg-purple-50", txt: "text-purple-600" },
                          ].map((kpi) => (
                            <div key={kpi.label} className="bg-white border border-slate-200/80 rounded-xl p-3 flex items-center gap-2.5">
                              <div className={`w-8 h-8 rounded-xl ${kpi.bg} ${kpi.txt} flex items-center justify-center shrink-0`}>
                                <IndianRupee className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">{kpi.label}</div>
                                <div className="text-sm font-black text-slate-900 truncate">{formatINR(kpi.val)}</div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Rate History Table */}
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200">
                              <tr>
                                <th className="py-2.5 px-3">DATE</th>
                                <th className="py-2.5 px-3">VENDOR</th>
                                <th className="py-2.5 px-3 text-right">QTY</th>
                                <th className="py-2.5 px-3 text-right">RATE</th>
                                <th className="py-2.5 px-3 text-right">GST</th>
                                <th className="py-2.5 px-3 text-right">TOTAL</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {poHistoryLines.length === 0 ? (
                                <tr>
                                  <td colSpan="6" className="p-8 text-center text-slate-400">
                                    No purchase rate history recorded yet. Base price: {formatINR(viewItem.costPrice)}.
                                  </td>
                                </tr>
                              ) : (
                                poHistoryLines.map((line, idx) => {
                                  const hasSpread = highestRate > lowestRate;
                                  const isHigh = hasSpread && line.rate === highestRate;
                                  const isLow = hasSpread && line.rate === lowestRate;
                                  return (
                                    <tr key={`${line.poNumber}-${idx}`} className={isLow ? "bg-emerald-50/40" : "hover:bg-slate-50/70"}>
                                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{fmtDisplayDate(line.date)}</td>
                                      <td className="py-3 px-3 text-slate-800">{line.vendorName}</td>
                                      <td className="py-3 px-3 text-right text-slate-800">{fmtQty(line.qty)}</td>
                                      <td className="py-3 px-3 text-right whitespace-nowrap">
                                        <span className="font-bold text-slate-900">{formatINR(line.rate)}</span>
                                        {isHigh && <span className="ml-1.5 text-[10px] font-extrabold text-red-500">HIGH</span>}
                                        {isLow && <span className="ml-1.5 text-[10px] font-extrabold text-emerald-600">LOW</span>}
                                      </td>
                                      <td className="py-3 px-3 text-right text-slate-600 whitespace-nowrap">{formatINR(line.gstAmount)}</td>
                                      <td className="py-3 px-3 text-right text-slate-800 whitespace-nowrap">{formatINR(line.total)}</td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* TAB 4: STOCK SUMMARY */}
                    {productViewTab === "stock_summary" && (
                      <div className="space-y-5">
                        {/* 4 Stock Movement KPI Cards */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                          <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                              <Box className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">OPENING</div>
                              <div className="text-base font-black text-slate-900">
                                {fmtQty(totalOpeningStock)} {viewItem.uom || "NOS"}
                              </div>
                            </div>
                          </div>

                          <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                              <Box className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">RECEIPT (+)</div>
                              <div className="text-base font-black text-slate-900">
                                {fmtQty(displayReceipt)} {viewItem.uom || "NOS"}
                              </div>
                            </div>
                          </div>

                          <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center shrink-0">
                              <Box className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">SENT (-)</div>
                              <div className="text-base font-black text-slate-900">
                                {fmtQty(displaySent)} {viewItem.uom || "NOS"}
                              </div>
                            </div>
                          </div>

                          <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                              <Box className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">CLOSING</div>
                              <div className="text-base font-black text-slate-900">
                                {fmtQty(totalClosingStock)} {viewItem.uom || "NOS"}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Stock Movement Ledger Table */}
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200">
                              <tr>
                                <th className="py-2.5 px-3">DATE</th>
                                <th className="py-2.5 px-3">TYPE</th>
                                <th className="py-2.5 px-3">DOCUMENT</th>
                                <th className="py-2.5 px-3 text-right">IN</th>
                                <th className="py-2.5 px-3 text-right">OUT</th>
                                <th className="py-2.5 px-3 text-right">BALANCE</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {ledgerRows.length === 0 ? (
                                <tr>
                                  <td colSpan="6" className="p-8 text-center text-slate-400">
                                    No stock movements recorded for this product yet.
                                  </td>
                                </tr>
                              ) : (
                                ledgerRows.map((row, idx) => (
                                  <tr key={`${row.document}-${idx}`} className="hover:bg-slate-50/70">
                                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{fmtDisplayDate(row.date)}</td>
                                    <td className="py-3 px-3">
                                      <span className="inline-block px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-medium text-[11px]">
                                        {row.type}
                                      </span>
                                    </td>
                                    <td className="py-3 px-3 font-mono font-medium text-blue-600 whitespace-nowrap">{row.document}</td>
                                    <td className="py-3 px-3 text-right font-medium text-slate-800">
                                      {row.inQty > 0 ? `+${fmtQty(row.inQty)}` : "—"}
                                    </td>
                                    <td className="py-3 px-3 text-right font-medium text-rose-600">
                                      {row.outQty > 0 ? `-${fmtQty(row.outQty)}` : "—"}
                                    </td>
                                    <td className="py-3 px-3 text-right font-bold text-slate-900">{fmtQty(row.balance)}</td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  /* Clean 2-column Underlined Key-Value View for Categories, Subcategories, Brands, UOM, Warehouses */
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
                      {keyValueRow("Code / Symbol", viewItem.code, true)}
                      {keyValueRow("Name", viewItem.name)}
                      {viewItem.parentCategory && keyValueRow("Parent Category", viewItem.parentCategory)}
                      {viewItem.country && keyValueRow("Country of Origin", viewItem.country)}
                      {viewItem.website && keyValueRow("Website", viewItem.website)}
                      {viewItem.precision !== undefined && keyValueRow("Decimal Precision", `${viewItem.precision} decimals`)}
                      {viewItem.city && keyValueRow("City", viewItem.city)}
                      {viewItem.state && keyValueRow("State", viewItem.state)}
                      {viewItem.manager && keyValueRow("Facility Manager", viewItem.manager)}
                      {viewItem.phone && keyValueRow("Phone", viewItem.phone, true)}
                      {viewItem.isPrimary !== undefined && keyValueRow("Primary Plant", viewItem.isPrimary ? "Yes" : "No")}
                      {keyValueRow("Status", viewItem.status || "Active")}
                    </div>
                    {viewItem.address && (
                      <div className="pt-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">Address: </span>
                        {viewItem.address}
                      </div>
                    )}
                    {viewItem.description && (
                      <div className="pt-1 text-xs text-slate-500">
                        {viewItem.description}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Clean Outline Footer */}
              <div className="px-6 py-4 border-t border-slate-100 bg-white flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const target = viewItem;
                    setViewModalOpen(false);
                    openModal(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>{isProductView ? "Edit Product" : "Edit"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
