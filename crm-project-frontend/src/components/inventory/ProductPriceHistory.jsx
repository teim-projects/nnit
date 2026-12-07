import React, { useState, useEffect, useMemo } from "react";
import {
  Download,
  IndianRupee,
  TrendingUp,
  BarChart3,
  FileText,
  Package
} from "lucide-react";
import { InventoryService } from "../../services/inventoryService";

export default function ProductPriceHistory() {
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pos, setPos] = useState([]);
  const [grns, setGrns] = useState([]);

  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState("all");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [hoveredIdx, setHoveredIdx] = useState(null);

  useEffect(() => {
    const loadAll = async () => {
      try {
        const [catRes, subRes, prodRes, poRes, grnRes] = await Promise.allSettled([
          InventoryService.getCategories(),
          InventoryService.getSubCategories(),
          InventoryService.getProducts(),
          InventoryService.getPurchaseOrders(),
          InventoryService.getGRNs()
        ]);
        const cats = catRes.status === "fulfilled" ? catRes.value : [];
        const subs = subRes.status === "fulfilled" ? subRes.value : [];
        const prods = prodRes.status === "fulfilled" ? prodRes.value : [];
        const poList = poRes.status === "fulfilled" ? poRes.value : [];
        const grnList = grnRes.status === "fulfilled" ? grnRes.value : [];

        setCategories(cats);
        setSubCategories(subs);
        setProducts(prods);
        setPos(poList);
        setGrns(grnList);

        // Pick the product that has PO history first (so trend + comparison render immediately), else first product
        const poSkuSet = new Set();
        poList.forEach((po) => (po.items || []).forEach((it) => poSkuSet.add(it.sku)));
        const preferred = prods.find((p) => poSkuSet.has(p.sku)) || prods[0];
        if (preferred) {
          if (preferred.categoryId) setSelectedCategoryId(String(preferred.categoryId));
          if (preferred.subCategoryId) setSelectedSubCategoryId(String(preferred.subCategoryId));
          setSelectedProductId(String(preferred.id));
        }
      } catch (err) {
        console.error("Failed to load product price history:", err);
      }
    };
    loadAll();
  }, []);

  const formatINR = (val) =>
    `₹${(Number(val) || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;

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

  const fmtQty = (val) =>
    Number(Number(val || 0).toFixed(2)).toLocaleString("en-IN", {
      maximumFractionDigits: 2
    });

  // Cascading Sub Categories filtered by selected Category
  const filteredSubCategories = useMemo(() => {
    if (selectedCategoryId === "all") return subCategories;
    return subCategories.filter((s) => String(s.categoryId) === String(selectedCategoryId));
  }, [subCategories, selectedCategoryId]);

  // Cascading Products filtered by Category + Sub Category
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (selectedCategoryId !== "all" && String(p.categoryId) !== String(selectedCategoryId)) {
        return false;
      }
      if (selectedSubCategoryId !== "all" && String(p.subCategoryId) !== String(selectedSubCategoryId)) {
        return false;
      }
      return true;
    });
  }, [products, selectedCategoryId, selectedSubCategoryId]);

  const activeProduct = useMemo(() => {
    return (
      filteredProducts.find((p) => String(p.id) === String(selectedProductId)) ||
      filteredProducts[0] ||
      products[0] ||
      null
    );
  }, [filteredProducts, products, selectedProductId]);

  const handleCategoryChange = (catId) => {
    setSelectedCategoryId(catId);
    setSelectedSubCategoryId("all");
    const matching = products.filter((p) => catId === "all" || String(p.categoryId) === String(catId));
    setSelectedProductId(matching[0] ? String(matching[0].id) : "");
  };

  const handleSubCategoryChange = (subId) => {
    setSelectedSubCategoryId(subId);
    const matching = products.filter((p) => {
      if (selectedCategoryId !== "all" && String(p.categoryId) !== String(selectedCategoryId)) return false;
      if (subId !== "all" && String(p.subCategoryId) !== String(subId)) return false;
      return true;
    });
    setSelectedProductId(matching[0] ? String(matching[0].id) : "");
  };

  // Build every purchase line recorded for activeProduct (POs + Direct GRNs)
  const purchaseLines = useMemo(() => {
    if (!activeProduct) return [];
    const lines = [];

    pos.forEach((po) => {
      (po.items || []).forEach((it) => {
        if (it.sku === activeProduct.sku) {
          const qty = Number(it.orderedQty) || 0;
          const rate = Number(it.unitPrice) || 0;
          const disc = Number(it.discountPercent) || 0;
          const taxable = Number(it.taxableAmount ?? qty * rate * (1 - disc / 100));
          const gstAmount = Number(
            it.gstAmount ?? taxable * ((Number(it.taxRate ?? activeProduct.gstRate ?? 18)) / 100)
          );
          const total = Number(it.lineTotal ?? taxable + gstAmount);
          const linkedGrn = grns.find(
            (g) =>
              g.poNumber === po.poNumber &&
              (g.items || []).some((gi) => gi.sku === activeProduct.sku)
          );
          lines.push({
            date: linkedGrn?.receivedDate || po.orderDate || "",
            poDate: po.orderDate || "",
            vendorName: po.vendorName || "—",
            poNumber: po.poNumber || "—",
            grnNumber: linkedGrn?.grnNumber || "—",
            invoiceNo: linkedGrn?.challanNo || "—",
            qty,
            uom: it.uom || activeProduct.uom || "NOS",
            rate,
            gstAmount,
            total
          });
        }
      });
    });

    // Include direct GRNs (without PO)
    grns.forEach((g) => {
      if (g.poNumber) return;
      (g.items || []).forEach((it) => {
        if (it.sku === activeProduct.sku) {
          const qty = Number(it.acceptedQty ?? it.receivedQty) || 0;
          const rate = Number(it.rate) || Number(activeProduct.costPrice) || 0;
          const gstAmount = qty * rate * ((Number(activeProduct.gstRate ?? 18)) / 100);
          const total = Number(it.amount ?? qty * rate) + gstAmount;
          lines.push({
            date: g.receivedDate || "",
            poDate: g.receivedDate || "",
            vendorName: g.vendorName || "Direct Receipt",
            poNumber: "Direct",
            grnNumber: g.grnNumber || "—",
            invoiceNo: g.challanNo || "—",
            qty,
            uom: it.uom || activeProduct.uom || "NOS",
            rate,
            gstAmount,
            total
          });
        }
      });
    });

    // Sort newest first for table display
    lines.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
    return lines;
  }, [activeProduct, pos, grns]);

  // Summary metrics
  const metrics = useMemo(() => {
    const base = Number(activeProduct?.costPrice || 0);
    if (purchaseLines.length === 0) {
      return {
        latest: base,
        lowest: base,
        highest: base,
        weightedAvg: base,
        totalPurchases: 0
      };
    }
    const rates = purchaseLines.map((l) => l.rate);
    const totalQty = purchaseLines.reduce((s, l) => s + (l.qty || 0), 0);
    const weightedSum = purchaseLines.reduce((s, l) => s + l.rate * (l.qty || 0), 0);
    const weightedAvg =
      totalQty > 0 ? weightedSum / totalQty : rates.reduce((s, r) => s + r, 0) / rates.length;

    return {
      latest: rates[0],
      lowest: Math.min(...rates),
      highest: Math.max(...rates),
      weightedAvg,
      totalPurchases: purchaseLines.length
    };
  }, [purchaseLines, activeProduct]);

  // Chronological points for SVG Trend Chart (oldest -> newest)
  const chartPoints = useMemo(() => {
    return [...purchaseLines].reverse();
  }, [purchaseLines]);

  // Vendor Rate Comparison aggregated per vendor
  const vendorComparisons = useMemo(() => {
    const map = new Map();
    purchaseLines.forEach((l) => {
      const key = l.vendorName || "Unknown Vendor";
      const existing = map.get(key) || {
        vendorName: key,
        rates: [],
        totalQty: 0,
        weightedSum: 0,
        latestRate: l.rate,
        lowestRate: l.rate,
        purchases: 0
      };
      existing.rates.push(l.rate);
      existing.totalQty += l.qty || 0;
      existing.weightedSum += l.rate * (l.qty || 0);
      existing.lowestRate = Math.min(existing.lowestRate, l.rate);
      existing.purchases += 1;
      map.set(key, existing);
    });

    const list = Array.from(map.values()).map((v) => ({
      ...v,
      avgRate: v.totalQty > 0 ? v.weightedSum / v.totalQty : v.rates[0] || 0
    }));
    const globalMin = list.length ? Math.min(...list.map((v) => v.lowestRate)) : 0;
    const globalMax = list.length ? Math.max(...list.map((v) => v.latestRate)) : 1;

    return list
      .sort((a, b) => a.lowestRate - b.lowestRate)
      .map((v) => ({
        ...v,
        isLowest: list.length > 0 && v.lowestRate === globalMin,
        barPct: globalMax > 0 ? Math.max(25, Math.min(100, Math.round((v.latestRate / globalMax) * 100))) : 100
      }));
  }, [purchaseLines]);

  const handleExportCSV = () => {
    if (!activeProduct) return;
    const headers = "Date,Vendor,PO No,GRN No,Invoice,Qty,UOM,Rate,GST,Total\n";
    const rows = purchaseLines.map(
      (l) =>
        `"${l.date}","${l.vendorName}","${l.poNumber}","${l.grnNumber}","${l.invoiceNo}",${l.qty},"${l.uom}",${l.rate},${l.gstAmount.toFixed(2)},${l.total.toFixed(2)}`
    );
    const blob = new Blob([headers + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Price_History_${activeProduct.sku}_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // SVG Chart dimensions & scaling
  const svgW = 520;
  const svgH = 220;
  const padL = 56;
  const padR = 26;
  const padT = 22;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const yDomain = useMemo(() => {
    if (chartPoints.length === 0) return { min: 0, max: 100, ticks: [0, 25, 50, 75, 100] };
    const vals = chartPoints.map((p) => p.rate);
    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    const span = rawMax - rawMin;
    const pad = span > 0 ? Math.max(2, Math.ceil(span * 0.2)) : Math.max(5, Math.round(rawMax * 0.05));
    const min = Math.max(0, Math.floor(rawMin - pad));
    const max = Math.ceil(rawMax + pad);
    const step = (max - min) / 4;
    const ticks = [0, 1, 2, 3, 4].map((i) => Math.round(min + step * i));
    return { min, max, ticks };
  }, [chartPoints]);

  const mappedSvgPoints = chartPoints.map((pt, i) => {
    const x =
      chartPoints.length === 1
        ? padL + plotW / 2
        : padL + (i / (chartPoints.length - 1)) * plotW;
    const ratio = yDomain.max > yDomain.min ? (pt.rate - yDomain.min) / (yDomain.max - yDomain.min) : 0.5;
    const y = padT + plotH - ratio * plotH;
    return { ...pt, x, y, idx: i };
  });

  return (
    <div className="space-y-4">
      {/* ── HEADER ROW ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div>
          <h2 className="text-lg font-black text-slate-900 tracking-tight">
            Product Price History
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select category → sub category → product to view purchase rate &amp; price history
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCSV}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition shadow-2xs cursor-pointer self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5 text-slate-500" />
          <span>Export</span>
        </button>
      </div>

      {/* ── CASCADING FILTER CARD ── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Category
            </label>
            <select
              value={selectedCategoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Sub Category
            </label>
            <select
              value={selectedSubCategoryId}
              onChange={(e) => handleSubCategoryChange(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            >
              <option value="all">All Sub Categories</option>
              {filteredSubCategories.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Product
            </label>
            <select
              value={activeProduct ? String(activeProduct.id) : ""}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-blue-400 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            >
              {filteredProducts.length === 0 ? (
                <option value="">No products in filter</option>
              ) : (
                filteredProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {/* Product Info Spec Bar */}
        {activeProduct && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
            <span className="font-bold text-slate-900">{activeProduct.name}</span>
            <span className="text-slate-300">|</span>
            <span>
              Code: <strong className="font-mono text-blue-600">{activeProduct.sku}</strong>
            </span>
            <span className="text-slate-300">|</span>
            <span>
              UOM: <strong className="text-slate-800">{activeProduct.uom || "NOS"}</strong>
            </span>
            <span className="text-slate-300">|</span>
            <span>
              GST: <strong className="text-slate-800">{activeProduct.gstRate ?? 18}%</strong>
            </span>
            <span className="text-slate-300">|</span>
            <span>
              Base Price: <strong className="text-slate-900">{formatINR(activeProduct.costPrice)}</strong>
            </span>
          </div>
        )}
      </div>

      {/* ── 5 KPI SUMMARY CARDS ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <IndianRupee className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">LATEST RATE</div>
            <div className="text-lg font-black text-slate-900 truncate">{formatINR(metrics.latest)}</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">LOWEST RATE</div>
            <div className="text-lg font-black text-slate-900 truncate">{formatINR(metrics.lowest)}</div>
            <div className="text-[10px] text-slate-400 truncate">Best price achieved</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">HIGHEST RATE</div>
            <div className="text-lg font-black text-slate-900 truncate">{formatINR(metrics.highest)}</div>
            <div className="text-[10px] text-slate-400 truncate">Peak price</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">AVERAGE RATE</div>
            <div className="text-lg font-black text-slate-900 truncate">{formatINR(metrics.weightedAvg)}</div>
            <div className="text-[10px] text-slate-400 truncate">Weighted avg</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">TOTAL PURCHASES</div>
            <div className="text-lg font-black text-slate-900">{metrics.totalPurchases}</div>
          </div>
        </div>
      </div>

      {/* ── TREND CHART + VENDOR RATE COMPARISON ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Purchase Price Trend SVG Line Chart */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900">Purchase Price Trend</h3>
            {hoveredIdx !== null && mappedSvgPoints[hoveredIdx] && (
              <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
                {mappedSvgPoints[hoveredIdx].date}: {formatINR(mappedSvgPoints[hoveredIdx].rate)}
              </span>
            )}
          </div>

          {mappedSvgPoints.length === 0 ? (
            <div className="h-52 flex flex-col items-center justify-center text-slate-400 text-xs">
              <Package className="w-7 h-7 mb-2 text-slate-300" />
              <span>No purchase orders recorded for this product yet.</span>
            </div>
          ) : (
            <div className="w-full overflow-hidden">
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-56 select-none">
                {/* Horizontal gridlines + Y labels */}
                {yDomain.ticks.map((tickVal, tIdx) => {
                  const ratio =
                    yDomain.max > yDomain.min ? (tickVal - yDomain.min) / (yDomain.max - yDomain.min) : 0.5;
                  const yPos = padT + plotH - ratio * plotH;
                  return (
                    <g key={tIdx}>
                      <line
                        x1={padL}
                        x2={svgW - padR}
                        y1={yPos}
                        y2={yPos}
                        stroke="#e2e8f0"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={padL - 8}
                        y={yPos + 4}
                        textAnchor="end"
                        className="fill-slate-400 text-[11px]"
                      >
                        ₹{tickVal.toLocaleString("en-IN")}
                      </text>
                    </g>
                  );
                })}

                {/* Axes */}
                <line x1={padL} x2={padL} y1={padT} y2={padT + plotH} stroke="#cbd5e1" />
                <line x1={padL} x2={svgW - padR} y1={padT + plotH} y2={padT + plotH} stroke="#cbd5e1" />

                {/* Line Path */}
                {mappedSvgPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={mappedSvgPoints.map((p) => `${p.x},${p.y}`).join(" ")}
                  />
                )}

                {/* Dots + X-axis date labels */}
                {mappedSvgPoints.map((pt, idx) => (
                  <g
                    key={idx}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={hoveredIdx === idx ? 7 : 5}
                      fill="#1d4ed8"
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y={padT + plotH + 18}
                      textAnchor="middle"
                      className="fill-slate-400 text-[10px]"
                    >
                      {pt.date}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          )}
        </div>

        {/* Right: Vendor Rate Comparison */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Vendor Rate Comparison</h3>

          {vendorComparisons.length === 0 ? (
            <div className="h-52 flex flex-col items-center justify-center text-slate-400 text-xs">
              <span>No vendor purchase comparisons available for this product yet.</span>
            </div>
          ) : (
            <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
              {vendorComparisons.map((v) => (
                <div
                  key={v.vendorName}
                  className={`rounded-xl p-3.5 border transition ${
                    v.isLowest
                      ? "bg-emerald-50/45 border-emerald-400/70"
                      : "bg-slate-50/60 border-slate-200/80"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {(v.vendorName || "V").charAt(0).toUpperCase()}
                      </span>
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {v.vendorName}
                      </span>
                      {v.isLowest && (
                        <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-extrabold uppercase tracking-wider shrink-0">
                          LOWEST
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-black text-slate-900 whitespace-nowrap">
                      {formatINR(v.latestRate)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 mt-2">
                    <span>
                      Avg: <strong className="text-slate-700">{formatINR(v.avgRate)}</strong>
                    </span>
                    <span>
                      Lowest: <strong className="text-emerald-700">{formatINR(v.lowestRate)}</strong>
                    </span>
                    <span>
                      Purchases: <strong className="text-slate-700">{v.purchases}</strong>
                    </span>
                  </div>

                  <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden mt-2.5">
                    <div
                      className={`h-full rounded-full ${v.isLowest ? "bg-blue-600" : "bg-indigo-500"}`}
                      style={{ width: `${v.barPct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── PURCHASE HISTORY TABLE CARD ── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            Purchase History — {activeProduct ? activeProduct.name : "Select Product"}
          </h3>
          <span className="text-[11px] text-slate-400 font-medium">
            Every purchase recorded — no overwriting
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">DATE</th>
                <th className="py-3 px-4">VENDOR</th>
                <th className="py-3 px-4">PO NO.</th>
                <th className="py-3 px-4">GRN NO.</th>
                <th className="py-3 px-4">INVOICE</th>
                <th className="py-3 px-4 text-right">QTY</th>
                <th className="py-3 px-4 text-right">RATE</th>
                <th className="py-3 px-4 text-right">GST</th>
                <th className="py-3 px-4 text-right">TOTAL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {purchaseLines.length === 0 ? (
                <tr>
                  <td colSpan="9" className="p-8 text-center text-slate-400 font-medium">
                    No purchases recorded for this product yet.
                  </td>
                </tr>
              ) : (
                purchaseLines.map((line, idx) => {
                  const hasSpread = metrics.highest > metrics.lowest;
                  const isHigh = hasSpread && line.rate === metrics.highest;
                  const isLow = hasSpread && line.rate === metrics.lowest;
                  return (
                    <tr key={`${line.poNumber}-${idx}`} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">{fmtDisplayDate(line.date)}</td>
                      <td className="py-3.5 px-4 font-medium text-slate-800">{line.vendorName}</td>
                      <td className="py-3.5 px-4 font-mono font-medium text-blue-600 whitespace-nowrap">{line.poNumber}</td>
                      <td className="py-3.5 px-4 font-mono font-medium text-emerald-600 whitespace-nowrap">{line.grnNumber}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-500 whitespace-nowrap">{line.invoiceNo}</td>
                      <td className="py-3.5 px-4 text-right font-semibold text-slate-800">{fmtQty(line.qty)}</td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <span className="font-bold text-slate-900">{formatINR(line.rate)}</span>
                        {isHigh && <span className="ml-1.5 text-[10px] font-extrabold text-red-500">HIGH</span>}
                        {isLow && <span className="ml-1.5 text-[10px] font-extrabold text-emerald-600">LOW</span>}
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-600 whitespace-nowrap">{formatINR(line.gstAmount)}</td>
                      <td className="py-3.5 px-4 text-right font-bold text-blue-600 whitespace-nowrap">{formatINR(line.total)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
