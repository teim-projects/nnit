import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Download,
  RotateCcw,
  Plus,
  X,
  CheckCircle
} from "lucide-react";
import { InventoryService } from "../../services/inventoryService";

export default function StockRecordPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [warehouseFilter, setWarehouseFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");

  const [categories, setCategories] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [records, setRecords] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Quick Movement Modal
  const [showModal, setShowModal] = useState(false);
  const [movementForm, setMovementForm] = useState({
    sku: "",
    type: "receipt", // 'receipt' | 'sent' | 'opening' | 'reserved'
    qty: "",
    warehouseId: "",
    notes: ""
  });
  const [modalSuccess, setModalSuccess] = useState("");
  const [modalError, setModalError] = useState("");

  const getDefaultWarehouseId = (whList = warehouses, sku = "", moveType = "receipt") => {
    const primary = whList.find((w) => w.isPrimary) || whList[0];
    if (sku && moveType === "sent") {
      const prod = products.find((p) => p.sku === sku);
      if (prod?.stocks) {
        let bestWhId = "";
        let bestQty = 0;
        Object.entries(prod.stocks).forEach(([wId, qty]) => {
          const q = Number(qty) || 0;
          if (q > bestQty) {
            bestQty = q;
            bestWhId = wId;
          }
        });
        if (bestWhId) return bestWhId;
      }
    }
    return primary?.id || "";
  };

  const getProductStockInWarehouse = (sku, wId) => {
    const prod = products.find((p) => p.sku === sku);
    if (!prod?.stocks || !wId) return 0;
    return Number(prod.stocks[wId]) || 0;
  };

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      const results = await Promise.allSettled([
        InventoryService.getCategories(),
        InventoryService.getWarehouses(),
        InventoryService.getProducts(),
        InventoryService.getStockRecords(
          warehouseFilter,
          categoryFilter,
          searchTerm,
          dateFilter,
          "all"
        )
      ]);
      const val = (idx) => (results[idx]?.status === "fulfilled" ? results[idx].value || [] : []);
      const whList = val(1);
      setCategories(val(0));
      setWarehouses(whList);
      setProducts(val(2));
      setRecords(val(3));
      if (whList.length > 0 && !movementForm.warehouseId) {
        const primary = whList.find((w) => w.isPrimary) || whList[0];
        setMovementForm((prev) => ({ ...prev, warehouseId: primary?.id || "" }));
      }
    } catch (err) {
      console.error("Failed to load stock records:", err);
    } finally {
      setTimeout(() => setIsRefreshing(false), 150);
    }
  };

  useEffect(() => {
    loadData();
  }, [warehouseFilter, categoryFilter, dateFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadData();
  };

  const handleReset = async () => {
    setSearchTerm("");
    setCategoryFilter("all");
    setWarehouseFilter("all");
    setDateFilter("");
    const resetData = await InventoryService.getStockRecords("all", "all", "", "", "all");
    setRecords(resetData);
  };

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "SR",
      "Product Name",
      "SKU",
      "Category",
      "Warehouse",
      "Opening",
      "Receipt",
      "Sent",
      "Closing"
    ];
    const rows = records.map((r, i) => [
      r.sr || i + 1,
      `"${(r.name || "").replace(/"/g, '""')}"`,
      `"${r.sku || ""}"`,
      `"${(r.category || "").replace(/"/g, '""')}"`,
      `"${(r.warehouseName || "").replace(/"/g, '""')}"`,
      r.opening,
      r.receipt,
      r.sent,
      r.closing
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `Stock_Summary_Record_${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Submit Quick Movement
  const handleRecordMovement = async (e) => {
    e.preventDefault();
    if (!movementForm.sku || !movementForm.qty) return;
    setModalError("");

    const qty = parseFloat(movementForm.qty) || 0;
    const targetWhId = movementForm.warehouseId || getDefaultWarehouseId(warehouses, movementForm.sku, movementForm.type);

    if (movementForm.type === "sent") {
      const availInSelected = getProductStockInWarehouse(movementForm.sku, targetWhId);
      if (availInSelected < qty) {
        const prod = products.find((p) => p.sku === movementForm.sku);
        const stockedEntry = prod?.stocks
          ? Object.entries(prod.stocks).find(([, q]) => Number(q) >= qty) ||
            Object.entries(prod.stocks).find(([, q]) => Number(q) > 0)
          : null;
        const stockedWh = stockedEntry
          ? warehouses.find((w) => String(w.id) === String(stockedEntry[0]))
          : null;
        const whName = warehouses.find((w) => String(w.id) === String(targetWhId))?.name || "selected warehouse";
        setModalError(
          stockedWh
            ? `Only ${availInSelected} available in ${whName}. Stock (${stockedEntry[1]}) is in ${stockedWh.name} — please select ${stockedWh.name}.`
            : `Insufficient stock in ${whName} (Available: ${availInSelected}).`
        );
        return;
      }
    }

    try {
      if (movementForm.type === "opening") {
        await InventoryService.adjustStockMovement(movementForm.sku, {
          opening: qty,
          warehouseId: targetWhId
        });
      } else if (movementForm.type === "receipt") {
        await InventoryService.adjustStockMovement(movementForm.sku, {
          receiptDelta: qty,
          warehouseId: targetWhId
        });
      } else if (movementForm.type === "sent") {
        await InventoryService.adjustStockMovement(movementForm.sku, {
          sentDelta: qty,
          warehouseId: targetWhId
        });
      }

      setModalSuccess("Stock movement recorded successfully!");
      setTimeout(() => {
        setModalSuccess("");
        setModalError("");
        setShowModal(false);
        setMovementForm({
          sku: "",
          type: "receipt",
          qty: "",
          warehouseId: getDefaultWarehouseId(warehouses),
          notes: ""
        });
        loadData();
      }, 600);
    } catch (err) {
      console.error("Failed to record stock movement:", err);
      const msg = err?.response?.data?.detail || "Failed to record stock movement in database.";
      setModalError(msg);
    }
  };

  // Totals Summary
  const totalOpening = records.reduce((s, r) => s + (Number(r.opening) || 0), 0);
  const totalReceipt = records.reduce((s, r) => s + (Number(r.receipt) || 0), 0);
  const totalSent = records.reduce((s, r) => s + (Number(r.sent) || 0), 0);
  const totalClosing = records.reduce((s, r) => s + (Number(r.closing) || 0), 0);

  return (
    <div className="p-4 sm:p-5 lg:p-6 space-y-4 w-full pb-16">
      {/* ── TOP HEADER ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 mb-1 uppercase tracking-wider">
            <span>Inventory ERP</span>
            <span>•</span>
            <span>Stock Ledger & Register</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span>Stock Summary</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
              Opening + Receipt - Sent = Closing
            </span>
          </p>
        </div>

        {/* View Switcher & Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <Link
              to="/inventory/stock-summary"
              className="px-3 py-1.5 rounded-lg text-slate-600 hover:text-slate-900 transition"
            >
              Warehouse Balances
            </Link>
            <span className="px-3 py-1.5 rounded-lg bg-white text-blue-700 shadow-2xs font-extrabold">
              Stock Record
            </span>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Movement</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold transition shadow-2xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* ── FILTER BAR (Exact Match to User Image) ── */}
      <form
        onSubmit={handleSearch}
        className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          {/* Search Input */}
          <div className="relative w-64 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search product..."
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* All Categories Dropdown */}
          <div className="relative">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* All Warehouses Dropdown */}
          <div className="relative">
            <select
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="all">All Warehouses</option>
              {warehouses.map((wh) => (
                <option key={wh.id} value={wh.id}>
                  {wh.name}
                </option>
              ))}
            </select>
          </div>

          {/* Date Picker Input */}
          <div className="relative">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
            />
          </div>

          {/* Search Button */}
          <button
            type="submit"
            className="px-5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer"
          >
            Search
          </button>

          {/* Reset Button */}
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1 px-3.5 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
            <span>Reset</span>
          </button>
        </div>

        {/* Right Export Button */}
        <div>
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export</span>
          </button>
        </div>
      </form>

      {/* ── STOCK RECORD DATA TABLE (Exact Columns & Colors) ── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
              <tr>
                <th className="p-3.5 text-center w-12">SR</th>
                <th className="p-3.5 min-w-[260px]">PRODUCT</th>
                <th className="p-3.5 text-right pr-4">OPENING</th>
                <th className="p-3.5 text-right pr-4">RECEIPT</th>
                <th className="p-3.5 text-right pr-4">SENT</th>
                <th className="p-3.5 text-right pr-6">CLOSING</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="p-10 text-center text-slate-400 font-semibold"
                  >
                    No stock records found matching your filters.
                  </td>
                </tr>
              ) : (
                records.map((r, idx) => {
                  const receiptVal = Number(r.receipt) || 0;
                  const sentVal = Number(r.sent) || 0;

                  return (
                    <tr
                      key={r.id || `${r.sku}-${idx}`}
                      className="hover:bg-slate-50/80 transition"
                    >
                      {/* SR */}
                      <td className="p-3.5 text-center text-slate-400 font-semibold">
                        {r.sr || idx + 1}
                      </td>

                      {/* PRODUCT */}
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900 text-xs sm:text-[13px]">
                          {r.name}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 font-medium">
                          <span className="font-mono text-slate-500">{r.sku}</span>
                          <span className="mx-1.5">•</span>
                          <span>{r.category}</span>
                          {r.warehouseName && (
                            <>
                              <span className="mx-1.5">•</span>
                              <span className="text-blue-600/80 font-semibold">{r.warehouseName}</span>
                            </>
                          )}
                        </div>
                      </td>

                      {/* OPENING */}
                      <td className="p-3.5 text-right pr-4 font-medium text-slate-700">
                        {Number(r.opening).toLocaleString("en-IN", {
                          maximumFractionDigits: 2
                        })}
                      </td>

                      {/* RECEIPT (Green if > 0) */}
                      <td className="p-3.5 text-right pr-4 font-bold">
                        <span
                          className={
                            receiptVal > 0 ? "text-emerald-600" : "text-slate-400"
                          }
                        >
                          {receiptVal > 0
                            ? Number(receiptVal).toLocaleString("en-IN", {
                                maximumFractionDigits: 2
                              })
                            : "0"}
                        </span>
                      </td>

                      {/* SENT (Red/Rose if > 0) */}
                      <td className="p-3.5 text-right pr-4 font-bold">
                        <span
                          className={
                            sentVal > 0 ? "text-rose-500" : "text-slate-400"
                          }
                        >
                          {sentVal > 0
                            ? Number(sentVal).toLocaleString("en-IN", {
                                maximumFractionDigits: 2
                              })
                            : "0"}
                        </span>
                      </td>

                      {/* CLOSING (Opening + Receipt - Sent) */}
                      <td className="p-3.5 text-right pr-6 font-black text-blue-700 text-[13px]">
                        {Number(r.closing).toLocaleString("en-IN", {
                          maximumFractionDigits: 2
                        })}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Totals Summary Row */}
            {records.length > 0 && (
              <tfoot className="bg-slate-50/90 font-bold text-slate-800 border-t border-slate-200">
                <tr>
                  <td colSpan={2} className="p-3.5 pl-6 text-slate-600 text-xs uppercase tracking-wider font-extrabold">
                    Total Across {records.length} Products
                  </td>
                  <td className="p-3.5 text-right pr-4 text-slate-800 font-extrabold">
                    {totalOpening.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                  </td>
                  <td className="p-3.5 text-right pr-4 text-emerald-600 font-extrabold">
                    {totalReceipt.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                  </td>
                  <td className="p-3.5 text-right pr-4 text-rose-500 font-extrabold">
                    {totalSent.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                  </td>
                  <td className="p-3.5 text-right pr-6 text-blue-700 font-black text-sm">
                    {totalClosing.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* ── RECORD MOVEMENT / QUICK ADJUSTMENT MODAL ── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 animate-scale-up flex flex-col max-h-[92vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Record Stock Movement
                </h3>
                <p className="text-[11px] text-slate-500">
                  Instantly update Opening, Receipt, or Sent stock
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordMovement} className="flex flex-col flex-1 min-h-0">
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                {modalSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{modalSuccess}</span>
                  </div>
                )}
                {modalError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                    {modalError}
                  </div>
                )}

                <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-5 space-y-4">
                  {/* Product Select */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Select Product <span className="text-red-500">*</span>
                    </label>
                    <select
                      required
                      value={movementForm.sku}
                      onChange={(e) => {
                        const nextSku = e.target.value;
                        setModalError("");
                        setMovementForm((prev) => ({
                          ...prev,
                          sku: nextSku,
                          warehouseId: getDefaultWarehouseId(warehouses, nextSku, prev.type) || prev.warehouseId
                        }));
                      }}
                      className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    >
                      <option value="">Choose a product...</option>
                      {products.map((p) => (
                        <option key={p.sku} value={p.sku}>
                          {p.name} ({p.sku})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Movement Type */}
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Movement Type <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={movementForm.type}
                        onChange={(e) => {
                          const nextType = e.target.value;
                          setModalError("");
                          setMovementForm((prev) => ({
                            ...prev,
                            type: nextType,
                            warehouseId: getDefaultWarehouseId(warehouses, prev.sku, nextType) || prev.warehouseId
                          }));
                        }}
                        className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      >
                        <option value="receipt">Receipt (+ Inward)</option>
                        <option value="sent">Sent (- Outward)</option>
                        <option value="opening">Opening Stock Balance</option>
                      </select>
                    </div>

                    {/* Quantity */}
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Quantity <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        placeholder="e.g. 50"
                        value={movementForm.qty}
                        onChange={(e) =>
                          setMovementForm({ ...movementForm, qty: e.target.value })
                        }
                        className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                    </div>
                  </div>

                  {/* Warehouse */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Warehouse
                    </label>
                    <select
                      value={movementForm.warehouseId}
                      onChange={(e) =>
                        setMovementForm({
                          ...movementForm,
                          warehouseId: e.target.value
                        })
                      }
                      className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    >
                      {warehouses.map((wh) => {
                        const avail = movementForm.sku ? getProductStockInWarehouse(movementForm.sku, wh.id) : null;
                        return (
                          <option key={wh.id} value={wh.id}>
                            {wh.name}{avail !== null ? ` (Stock: ${avail})` : ""}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Reference / Reason
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. PO-2026-0042, Site dispatch, or Audit"
                      value={movementForm.notes}
                      onChange={(e) =>
                        setMovementForm({ ...movementForm, notes: e.target.value })
                      }
                      className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-white flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  Save Movement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
