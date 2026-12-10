import React, { useState, useEffect, useMemo } from "react";
import {
  LayoutDashboard,
  Building2,
  Package,
  ArrowLeftRight,
  RefreshCw,
  Download,
  Search,
  IndianRupee,
  TrendingUp,
  Layers,
  ShoppingCart,
  Truck,
  CheckCircle2,
  Sliders,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  Activity,
  Maximize2,
  Users,
  X
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  LineChart,
  ComposedChart,
  BarChart,
  Bar,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";
import { InventoryService } from "../../services/inventoryService";

const TABS = [
  { id: "overview", label: "Overview Dashboard", icon: LayoutDashboard },
  { id: "branch", label: "Branch Analysis", icon: Building2 },
  { id: "product", label: "Product Analysis", icon: Package },
  { id: "movement", label: "Inventory Movement", icon: ArrowLeftRight }
];

const VIBRANT_COLORS = [
  "#3b82f6",
  "#10b981",
  "#8b5cf6",
  "#f59e0b",
  "#06b6d4",
  "#ec4899",
  "#6366f1",
  "#14b8a6"
];

const HEALTH_COLORS = {
  Healthy: "#10b981",
  "Low Stock": "#f59e0b",
  "Out of Stock": "#ef4444"
};

const HEADER_THEMES = {
  cyan: "bg-[#00acc1]",
  blue: "bg-[#0277bd]",
  rose: "bg-[#d81b60]",
  amber: "bg-[#f59e0b]"
};

function formatCompactINR(value) {
  const num = Number(value) || 0;
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)}Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}k`;
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
}

function formatAxisNumber(value) {
  return (Number(value) || 0).toLocaleString("en-IN");
}

function formatFullINR(value) {
  return `₹ ${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function truncateLabel(text, max = 22) {
  const s = String(text || "");
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

function isWithinDateRange(dateStr, range) {
  if (range === "all" || !dateStr) return true;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return true;
  const days = range === "30d" ? 30 : range === "90d" ? 90 : 180;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return d >= cutoff;
}

function getMonthKey(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(monthKey) {
  const [y, m] = monthKey.split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
}

function getStockForBranch(product, branchId) {
  if (!product?.stocks) return 0;
  if (branchId && branchId !== "all") {
    return Math.max(0, Number(product.stocks[branchId]) || 0);
  }
  return Math.max(
    0,
    Object.values(product.stocks).reduce((sum, v) => sum + (Number(v) || 0), 0)
  );
}

function getStockStatus(qty, minStock) {
  const min = Number(minStock) || 5;
  if (qty <= 0) return "Out of Stock";
  if (qty <= min) return "Low Stock";
  return "Healthy";
}

function exportRowsToCsv(filename, headers, rows) {
  const escape = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function ChartTooltip({ active, payload, label, currency = false }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-900/95 text-white rounded-xl border border-slate-700/80 shadow-2xl px-3.5 py-2.5 text-xs z-50">
      {label && <p className="font-bold text-slate-100 mb-1.5 pb-1 border-b border-slate-700/70">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const nameLower = String(entry.name || "").toLowerCase();
          const isCount =
            nameLower.includes("unit") ||
            nameLower.includes("qty") ||
            nameLower.includes("count") ||
            nameLower.includes("item") ||
            nameLower.includes("stock") && !nameLower.includes("value") ||
            nameLower.includes("opening") ||
            nameLower.includes("closing") ||
            nameLower.includes("added") ||
            nameLower.includes("used") ||
            nameLower.includes("healthy") ||
            nameLower.includes("empty") ||
            nameLower.includes("good") ||
            nameLower.includes("low");
          const formatted =
            currency && !isCount
              ? formatFullINR(entry.value)
              : Number(entry.value || 0).toLocaleString("en-IN");
          return (
            <div key={idx} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-slate-300 font-medium">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color || entry.payload?.fill || "#3b82f6" }}
                />
                {entry.name}
              </span>
              <span className="font-bold text-white">{formatted}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function KpiCard({ title, value, subtitle, icon, badge, accent = "blue" }) {
  const accents = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    indigo: "bg-indigo-50 text-indigo-600 border-indigo-100",
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
    amber: "bg-amber-50 text-amber-600 border-amber-100",
    rose: "bg-rose-50 text-rose-600 border-rose-100",
    cyan: "bg-cyan-50 text-cyan-600 border-cyan-100"
  };
  const accentStyle = accents[accent] || accents.blue;
  return (
    <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-3">
        <div className={`p-2 rounded-lg border ${accentStyle}`}>
          {icon ? React.createElement(icon, { className: "w-5 h-5" }) : null}
        </div>
        {badge && (
          <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${accentStyle}`}>
            {badge}
          </span>
        )}
      </div>
      <div>
        <div className="text-2xl font-black text-slate-900 tracking-tight truncate" title={String(value)}>
          {value}
        </div>
        <div className="text-xs font-semibold text-slate-600 mt-1">{title}</div>
        {subtitle && <div className="text-[11px] text-slate-400 mt-0.5 truncate">{subtitle}</div>}
      </div>
    </div>
  );
}

function ChartCard({
  title,
  theme = "blue",
  rightControl,
  hasData,
  emptyMessage,
  onExpand,
  children
}) {
  const headerBg = HEADER_THEMES[theme] || HEADER_THEMES.blue;
  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col h-full">
      <div className={`${headerBg} px-4 py-2.5 flex items-center justify-between gap-3 min-h-[44px]`}>
        <h2 className="text-sm font-bold text-white tracking-wide truncate">{title}</h2>
        <div className="flex items-center gap-1.5 shrink-0">
          {rightControl}
          {onExpand && (
            <button
              type="button"
              onClick={onExpand}
              title="Expand chart"
              className="p-1.5 rounded-md bg-white/20 hover:bg-white/30 text-white transition cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-5 flex-1">
        <div className="h-[360px] sm:h-[380px] w-full">
          {hasData ? (
            children
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs gap-2 bg-slate-50/70 rounded-lg border border-dashed border-slate-200">
              <BarChart3 className="w-8 h-8 text-slate-300" />
              <span>{emptyMessage || "No data found for selected filters."}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function HeaderToggle({ options, value, onChange }) {
  return (
    <div className="flex items-center gap-0.5 bg-white/20 p-0.5 rounded-md text-[11px] font-semibold">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`px-2 py-1 rounded transition cursor-pointer ${
            value === opt.value
              ? "bg-white text-slate-900 shadow-2xs"
              : "text-white/90 hover:text-white hover:bg-white/10"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export default function InventoryIntelligenceDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedBranchId, setSelectedBranchId] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [dateRange, setDateRange] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  // Simple chart toggles
  const [movementMetric, setMovementMetric] = useState("value"); // "value" | "count"
  const [expandedChart, setExpandedChart] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [pos, setPos] = useState([]);
  const [grns, setGrns] = useState([]);
  const [requisitions, setRequisitions] = useState([]);
  const [challans, setChallans] = useState([]);
  const [mtns, setMtns] = useState([]);
  const [materialReturns, setMaterialReturns] = useState([]);
  const [stockAdjustments, setStockAdjustments] = useState([]);
  const [rawStockRecords, setRawStockRecords] = useState([]);
  const [vendors, setVendors] = useState([]);

  const fetchAllData = async (initial = false) => {
    if (initial) setLoading(true);
    setRefreshing(true);
    try {
      const results = await Promise.allSettled([
        InventoryService.getProducts(),
        InventoryService.getWarehouses(),
        InventoryService.getPurchaseOrders(),
        InventoryService.getGRNs(),
        InventoryService.getRequisitions(),
        InventoryService.getDeliveryChallans(),
        InventoryService.getMTNs(),
        InventoryService.getMaterialReturns(),
        InventoryService.getStockAdjustments(),
        InventoryService.getRawWarehouseStockRecords(),
        InventoryService.getVendors()
      ]);
      const getVal = (idx, fallback = []) =>
        results[idx]?.status === "fulfilled" && Array.isArray(results[idx].value)
          ? results[idx].value
          : fallback;

      setProducts(getVal(0));
      setWarehouses(getVal(1));
      setPos(getVal(2));
      setGrns(getVal(3));
      setRequisitions(getVal(4));
      setChallans(getVal(5));
      setMtns(getVal(6));
      setMaterialReturns(getVal(7));
      setStockAdjustments(getVal(8));
      setRawStockRecords(getVal(9));
      setVendors(getVal(10));
    } catch (err) {
      console.error("Failed to load inventory dashboard:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllData(true);
  }, []);

  const categoryOptions = useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ["all", ...Array.from(set).sort()];
  }, [products]);

  const scopedProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== "all" && p.category !== selectedCategory) return false;
      if (q) {
        const hay = `${p.sku} ${p.name} ${p.category} ${p.brand}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, selectedCategory, searchTerm]);

  const scopedPos = useMemo(
    () =>
      pos.filter(
        (p) =>
          (selectedBranchId === "all" || String(p.warehouseId) === String(selectedBranchId)) &&
          isWithinDateRange(p.orderDate, dateRange)
      ),
    [pos, selectedBranchId, dateRange]
  );

  const scopedGrns = useMemo(
    () =>
      grns.filter(
        (g) =>
          (selectedBranchId === "all" || String(g.warehouseId) === String(selectedBranchId)) &&
          isWithinDateRange(g.receivedDate, dateRange)
      ),
    [grns, selectedBranchId, dateRange]
  );

  const scopedChallans = useMemo(
    () =>
      challans.filter(
        (c) =>
          (selectedBranchId === "all" || String(c.dispatchWarehouseId) === String(selectedBranchId)) &&
          isWithinDateRange(c.dispatchDate, dateRange)
      ),
    [challans, selectedBranchId, dateRange]
  );

  const scopedMtns = useMemo(
    () =>
      mtns.filter(
        (m) =>
          (selectedBranchId === "all" ||
            String(m.sourceWarehouseId) === String(selectedBranchId) ||
            String(m.destinationWarehouseId) === String(selectedBranchId)) &&
          isWithinDateRange(m.date, dateRange)
      ),
    [mtns, selectedBranchId, dateRange]
  );

  const scopedReturns = useMemo(
    () =>
      materialReturns.filter(
        (r) =>
          (selectedBranchId === "all" || String(r.receivingWarehouseId) === String(selectedBranchId)) &&
          isWithinDateRange(r.returnDate, dateRange)
      ),
    [materialReturns, selectedBranchId, dateRange]
  );

  const scopedAdjustments = useMemo(
    () =>
      stockAdjustments.filter(
        (a) =>
          (selectedBranchId === "all" || String(a.warehouseId) === String(selectedBranchId)) &&
          isWithinDateRange(a.date, dateRange)
      ),
    [stockAdjustments, selectedBranchId, dateRange]
  );

  const scopedRequisitions = useMemo(
    () =>
      requisitions.filter(
        (r) =>
          (selectedBranchId === "all" || String(r.warehouseId) === String(selectedBranchId)) &&
          isWithinDateRange(r.requestDate || r.requiredDate, dateRange)
      ),
    [requisitions, selectedBranchId, dateRange]
  );

  const scopedStockRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rawStockRecords.filter((r) => {
      if (selectedBranchId !== "all" && String(r.warehouseId) !== String(selectedBranchId)) return false;
      if (selectedCategory !== "all" && r.category !== selectedCategory) return false;
      if (q) {
        const hay = `${r.sku} ${r.name} ${r.category} ${r.warehouseName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rawStockRecords, selectedBranchId, selectedCategory, searchTerm]);

  const productAnalytics = useMemo(() => {
    const movementMap = new Map();
    const ensure = (key) => {
      if (!movementMap.has(key)) {
        movementMap.set(key, { receivedQty: 0, issuedQty: 0, returnedQty: 0 });
      }
      return movementMap.get(key);
    };

    scopedGrns.forEach((g) => {
      (g.items || []).forEach((it) => {
        const key = it.sku || String(it.product);
        if (!key) return;
        ensure(key).receivedQty += Number(it.acceptedQty || it.receivedQty || 0);
      });
    });

    scopedChallans.forEach((c) => {
      (c.items || []).forEach((it) => {
        const key = it.sku || String(it.product);
        if (!key) return;
        ensure(key).issuedQty += Number(it.qty || 0);
      });
    });

    scopedReturns.forEach((r) => {
      (r.items || []).forEach((it) => {
        const key = it.sku || String(it.product);
        if (!key) return;
        ensure(key).returnedQty += Number(it.qty || 0);
      });
    });

    const ledgerBySku = new Map();
    scopedStockRecords.forEach((r) => {
      const key = r.sku || String(r.productId);
      if (!key) return;
      const prev = ledgerBySku.get(key) || { receipt: 0, sent: 0 };
      ledgerBySku.set(key, {
        receipt: prev.receipt + (Number(r.receipt) || 0),
        sent: prev.sent + (Number(r.sent) || 0)
      });
    });

    return scopedProducts.map((p) => {
      const qty = getStockForBranch(p, selectedBranchId);
      const cost = Number(p.costPrice) || 0;
      const sell = Number(p.sellingPrice) || 0;
      const valuation = qty * cost;
      const potentialRevenue = qty * sell;
      const marginPct = sell > 0 ? ((sell - cost) / sell) * 100 : 0;
      const healthStatus = getStockStatus(qty, p.minStock);

      const mv = movementMap.get(p.sku) || movementMap.get(String(p.id)) || {
        receivedQty: 0,
        issuedQty: 0,
        returnedQty: 0
      };
      const ledger = ledgerBySku.get(p.sku) || ledgerBySku.get(String(p.id)) || { receipt: 0, sent: 0 };
      const addedQty = Math.max(mv.receivedQty, ledger.receipt);
      const usedQty = Math.max(mv.issuedQty, ledger.sent);
      const totalMoved = addedQty + usedQty + mv.returnedQty;

      return {
        ...p,
        onHandQty: qty,
        valuation,
        potentialRevenue,
        marginPct: Number(marginPct.toFixed(1)),
        healthStatus,
        addedQty,
        usedQty,
        totalMoved
      };
    });
  }, [scopedProducts, selectedBranchId, scopedGrns, scopedChallans, scopedReturns, scopedStockRecords]);

  const branchAnalytics = useMemo(() => {
    return warehouses.map((wh, idx) => {
      let totalUnits = 0;
      let valuation = 0;
      let healthyCount = 0;
      let lowStockCount = 0;
      let emptyCount = 0;

      scopedProducts.forEach((p) => {
        const qty = getStockForBranch(p, wh.id);
        totalUnits += qty;
        valuation += qty * (Number(p.costPrice) || 0);
        const st = getStockStatus(qty, p.minStock);
        if (st === "Healthy") healthyCount++;
        else if (st === "Low Stock") lowStockCount++;
        else emptyCount++;
      });

      const whDcs = challans.filter(
        (c) => String(c.dispatchWarehouseId) === String(wh.id) && isWithinDateRange(c.dispatchDate, dateRange)
      );
      const dcIssuedQty = whDcs.reduce(
        (s, d) => s + (d.items || []).reduce((sum, it) => sum + (Number(it.qty) || 0), 0),
        0
      );
      const ledgerSentQty = rawStockRecords
        .filter((r) => String(r.warehouseId) === String(wh.id))
        .reduce((s, r) => s + (Number(r.sent) || 0), 0);

      return {
        ...wh,
        shortName: truncateLabel(wh.name, 20),
        totalUnits,
        valuation,
        healthyCount,
        lowStockCount,
        emptyCount,
        usedQty: Math.max(dcIssuedQty, ledgerSentQty),
        fill: VIBRANT_COLORS[idx % VIBRANT_COLORS.length]
      };
    });
  }, [warehouses, scopedProducts, challans, rawStockRecords, dateRange]);

  const overviewStats = useMemo(() => {
    const totalValuation = productAnalytics.reduce((s, p) => s + p.valuation, 0);
    const totalSellingValue = productAnalytics.reduce((s, p) => s + p.potentialRevenue, 0);
    const totalUnits = productAnalytics.reduce((s, p) => s + p.onHandQty, 0);
    const healthySkus = productAnalytics.filter((p) => p.healthStatus === "Healthy").length;
    const lowStockSkus = productAnalytics.filter((p) => p.healthStatus === "Low Stock").length;
    const outOfStockSkus = productAnalytics.filter((p) => p.healthStatus === "Out of Stock").length;
    const totalSkus = productAnalytics.length;

    const poValue = scopedPos.reduce((s, p) => s + (Number(p.total) || 0), 0);
    const openPos = scopedPos.filter((p) => p.status !== "Completed" && p.status !== "Cancelled").length;
    const mrValue = scopedRequisitions.reduce((s, r) => s + (Number(r.totalValue) || 0), 0);
    const grnValue = scopedGrns.reduce((s, g) => s + (Number(g.totalValue) || 0), 0);
    const dcValue = scopedChallans.reduce((s, d) => s + (Number(d.totalValue) || 0), 0);
    const mtnValue = scopedMtns.reduce((s, m) => s + (Number(m.totalValue) || 0), 0);
    const returnValue = scopedReturns.reduce((s, r) => s + (Number(r.totalValue) || 0), 0);

    return {
      totalValuation,
      totalSellingValue,
      totalUnits,
      totalSkus,
      healthySkus,
      lowStockSkus,
      outOfStockSkus,
      healthPct: totalSkus > 0 ? Math.round((healthySkus / totalSkus) * 100) : 0,
      poValue,
      openPos,
      poCount: scopedPos.length,
      mrValue,
      grnValue,
      grnCount: scopedGrns.length,
      dcValue,
      dcCount: scopedChallans.length,
      mtnValue,
      mtnCount: scopedMtns.length,
      returnValue
    };
  }, [productAnalytics, scopedPos, scopedRequisitions, scopedGrns, scopedChallans, scopedMtns, scopedReturns]);

  // Tab 1 Chart 1: Monthly Stock In vs Out (AreaChart)
  const monthlyInOutData = useMemo(() => {
    const map = new Map();
    const ensureMonth = (key) => {
      if (!key) return null;
      if (!map.has(key)) {
        map.set(key, { monthKey: key, month: formatMonthLabel(key), stockIn: 0, stockOut: 0 });
      }
      return map.get(key);
    };
    scopedGrns.forEach((g) => {
      const b = ensureMonth(getMonthKey(g.receivedDate));
      if (b) b.stockIn += Number(g.totalValue) || 0;
    });
    scopedChallans.forEach((c) => {
      const b = ensureMonth(getMonthKey(c.dispatchDate));
      if (b) b.stockOut += Number(c.totalValue) || 0;
    });
    return Array.from(map.values()).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  }, [scopedGrns, scopedChallans]);

  // Tab 4 Chart 1: Monthly Transfers, Returns & Adjustments (LineChart)
  const monthlyInternalFlowData = useMemo(() => {
    const map = new Map();
    const ensureMonth = (key) => {
      if (!key) return null;
      if (!map.has(key)) {
        map.set(key, { monthKey: key, month: formatMonthLabel(key), transfers: 0, returns: 0, adjustments: 0 });
      }
      return map.get(key);
    };
    scopedMtns.forEach((m) => {
      const b = ensureMonth(getMonthKey(m.date));
      if (b) b.transfers += Number(m.totalValue) || 0;
    });
    scopedReturns.forEach((r) => {
      const b = ensureMonth(getMonthKey(r.returnDate));
      if (b) b.returns += Number(r.totalValue) || 0;
    });
    scopedAdjustments.forEach((a) => {
      const b = ensureMonth(getMonthKey(a.date));
      if (b) b.adjustments += Number(a.totalValue) || 0;
    });
    return Array.from(map.values()).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  }, [scopedMtns, scopedReturns, scopedAdjustments]);

  // Tab 1 Chart 2: Stock Health Donut
  const healthPieData = useMemo(
    () =>
      [
        { name: "Healthy", value: overviewStats.healthySkus, fill: HEALTH_COLORS.Healthy },
        { name: "Low Stock", value: overviewStats.lowStockSkus, fill: HEALTH_COLORS["Low Stock"] },
        { name: "Out of Stock", value: overviewStats.outOfStockSkus, fill: HEALTH_COLORS["Out of Stock"] }
      ].filter((d) => d.value > 0),
    [overviewStats]
  );

  // Tab 1 Chart 3: Purchase Pipeline
  const pipelineData = useMemo(
    () => [
      { stage: "Requests", value: overviewStats.mrValue, fill: "#06b6d4" },
      { stage: "Orders", value: overviewStats.poValue, fill: "#3b82f6" },
      { stage: "Received", value: overviewStats.grnValue, fill: "#10b981" },
      { stage: "Dispatched", value: overviewStats.dcValue, fill: "#f59e0b" }
    ],
    [overviewStats]
  );

  // Tab 1 Chart 4: Top Vendors by Spend
  const topVendorsData = useMemo(() => {
    const map = new Map();
    scopedPos.forEach((po) => {
      const name = po.vendorName || "Other Vendor";
      map.set(name, (map.get(name) || 0) + (Number(po.total) || 0));
    });
    return Array.from(map.entries())
      .map(([name, spend], idx) => ({
        name: truncateLabel(name, 16),
        spend,
        fill: VIBRANT_COLORS[idx % VIBRANT_COLORS.length]
      }))
      .sort((a, b) => b.spend - a.spend)
      .slice(0, 7);
  }, [scopedPos]);

  // Tab 3 Chart 2: Category Value Donut
  const categoryDonutData = useMemo(() => {
    const map = new Map();
    productAnalytics.forEach((p) => {
      const cat = p.category || "Other";
      map.set(cat, (map.get(cat) || 0) + p.valuation);
    });
    return Array.from(map.entries())
      .map(([name, value], idx) => ({
        name,
        value,
        fill: VIBRANT_COLORS[idx % VIBRANT_COLORS.length]
      }))
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 7);
  }, [productAnalytics]);

  // Tab 3 Chart 3: Top Brands by Units
  const brandUnitsData = useMemo(() => {
    const map = new Map();
    productAnalytics.forEach((p) => {
      const brand = p.brand || "Unbranded";
      map.set(brand, (map.get(brand) || 0) + p.onHandQty);
    });
    return Array.from(map.entries())
      .map(([name, units], idx) => ({
        name: truncateLabel(name, 16),
        units,
        fill: VIBRANT_COLORS[idx % VIBRANT_COLORS.length]
      }))
      .sort((a, b) => b.units - a.units)
      .slice(0, 8);
  }, [productAnalytics]);

  // Tab 4 Chart 2: Movement by Type
  const movementTypeData = useMemo(() => {
    const grnVal = scopedGrns.reduce((s, g) => s + (Number(g.totalValue) || 0), 0);
    const dcVal = scopedChallans.reduce((s, c) => s + (Number(c.totalValue) || 0), 0);
    const mtnVal = scopedMtns.reduce((s, m) => s + (Number(m.totalValue) || 0), 0);
    const retVal = scopedReturns.reduce((s, r) => s + (Number(r.totalValue) || 0), 0);
    const adjVal = scopedAdjustments.reduce((s, a) => s + (Number(a.totalValue) || 0), 0);
    return [
      { type: "Goods In", count: scopedGrns.length, value: grnVal, fill: "#10b981" },
      { type: "Dispatched", count: scopedChallans.length, value: dcVal, fill: "#3b82f6" },
      { type: "Transfers", count: scopedMtns.length, value: mtnVal, fill: "#8b5cf6" },
      { type: "Returns", count: scopedReturns.length, value: retVal, fill: "#06b6d4" },
      { type: "Adjusted", count: scopedAdjustments.length, value: adjVal, fill: "#f59e0b" }
    ];
  }, [scopedGrns, scopedChallans, scopedMtns, scopedReturns, scopedAdjustments]);

  const handleExportCurrentTab = () => {
    if (activeTab === "branch") {
      exportRowsToCsv(
        "branch-analysis.csv",
        ["Code", "Branch", "Available Units", "Items Used", "Stock Value", "Good Stock", "Low Stock", "Empty"],
        branchAnalytics.map((b) => [
          b.code,
          b.name,
          b.totalUnits,
          b.usedQty,
          b.valuation,
          b.healthyCount,
          b.lowStockCount,
          b.emptyCount
        ])
      );
      return;
    }
    if (activeTab === "movement") {
      exportRowsToCsv(
        "inventory-movement.csv",
        ["Type", "Count", "Value"],
        movementTypeData.map((m) => [m.type, m.count, m.value])
      );
      return;
    }
    exportRowsToCsv(
      "inventory-products.csv",
      ["SKU", "Name", "Category", "Brand", "Units", "Buy Price", "Sell Price", "Stock Value", "Status"],
      productAnalytics.map((p) => [
        p.sku,
        p.name,
        p.category,
        p.brand,
        p.onHandQty,
        p.costPrice,
        p.sellingPrice,
        p.valuation,
        p.healthStatus
      ])
    );
  };

  const resetFilters = () => {
    setSelectedBranchId("all");
    setSelectedCategory("all");
    setDateRange("all");
    setSearchTerm("");
  };

  const hasActiveFilters =
    selectedBranchId !== "all" ||
    selectedCategory !== "all" ||
    dateRange !== "all" ||
    searchTerm.trim() !== "";

  if (loading) {
    return (
      <div className="p-6 w-full space-y-6">
        <div className="h-12 bg-slate-200/70 rounded-xl animate-pulse" />
        <div className="h-24 bg-slate-200/70 rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-200/70 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-[430px] bg-slate-200/70 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-100/70">
      {/* ── Top Tab Navigation Bar ── */}
      <div className="bg-blue-50/80 border-b border-slate-200 sticky top-0 z-20 backdrop-blur-sm">
        <div className="w-full px-4 sm:px-6">
          <div className="flex items-center overflow-x-auto scrollbar-none">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center gap-2 px-5 py-3.5 text-sm whitespace-nowrap transition-all cursor-pointer border-b-2 ${
                    isActive
                      ? "bg-white text-slate-900 font-semibold border-blue-600 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/50 font-medium border-transparent"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-blue-600" : "text-slate-400"}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 py-5 space-y-5">
        {/* ── Header & Filters ── */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  Inventory Dashboard
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Clear visual charts for stock health, branch performance, top products, and daily movement.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fetchAllData(false)}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={handleExportCurrentTab}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-slate-100">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                <Building2 className="w-3 h-3 text-blue-600" />
                <span>Branch</span>
              </label>
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                <option value="all">All Branches ({warehouses.length})</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} {w.city ? `(${w.city})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                <Layers className="w-3 h-3 text-blue-600" />
                <span>Category</span>
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === "all" ? "All Categories" : cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                <Filter className="w-3 h-3 text-blue-600" />
                <span>Time Period</span>
              </label>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                <option value="all">All Time</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
                <option value="180d">Last 6 Months</option>
              </select>
            </div>

            <div className="flex flex-col gap-1 lg:col-span-2">
              <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                <Search className="w-3 h-3 text-blue-600" />
                <span>Search</span>
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search item name, SKU, category, or brand..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ===================================================================
            TAB 1: OVERVIEW DASHBOARD (4 Unique Charts)
            =================================================================== */}
        {activeTab === "overview" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard
                title="Total Stock Value"
                value={formatCompactINR(overviewStats.totalValuation)}
                subtitle={`Sell value: ${formatCompactINR(overviewStats.totalSellingValue)}`}
                icon={IndianRupee}
                badge="Value"
                accent="blue"
              />
              <KpiCard
                title="Total Items in Stock"
                value={overviewStats.totalUnits.toLocaleString("en-IN")}
                subtitle={`${overviewStats.totalSkus} items • ${overviewStats.outOfStockSkus + overviewStats.lowStockSkus} need reorder`}
                icon={Layers}
                badge={`${overviewStats.healthPct}% Good`}
                accent="indigo"
              />
              <KpiCard
                title="Purchase Orders"
                value={formatCompactINR(overviewStats.poValue)}
                subtitle={`${overviewStats.poCount} total orders • ${overviewStats.openPos} open`}
                icon={ShoppingCart}
                badge="Orders"
                accent="emerald"
              />
              <KpiCard
                title="Active Vendors"
                value={vendors.length.toLocaleString("en-IN")}
                subtitle={`${overviewStats.grnCount} deliveries received`}
                icon={Users}
                badge="Suppliers"
                accent="cyan"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {(() => {
                const renderMonthlyInOut = () => (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyInOutData} margin={{ top: 16, right: 20, left: 10, bottom: 10 }}>
                      <defs>
                        <linearGradient id="ovInGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.38} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="ovOutGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#475569" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#475569" }} tickFormatter={formatAxisNumber} width={75} />
                      <Tooltip content={<ChartTooltip currency />} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Area type="monotone" dataKey="stockIn" name="Stock In" stroke="#10b981" strokeWidth={2.5} fill="url(#ovInGrad)" />
                      <Area type="monotone" dataKey="stockOut" name="Stock Out" stroke="#3b82f6" strokeWidth={2.5} fill="url(#ovOutGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                );

                const renderHealthPie = () => (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={healthPieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={78}
                        outerRadius={128}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {healthPieData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip content={<ChartTooltip />} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                );

                const renderPipeline = () => (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={pipelineData}
                      layout="vertical"
                      margin={{ top: 10, right: 24, left: 10, bottom: 10 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: "#475569" }} tickFormatter={formatAxisNumber} />
                      <YAxis type="category" dataKey="stage" width={105} tick={{ fontSize: 12, fill: "#334155" }} />
                      <Tooltip content={<ChartTooltip currency />} />
                      <Bar dataKey="value" name="Amount" radius={[0, 6, 6, 0]} maxBarSize={36}>
                        {pipelineData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                );

                const renderTopVendors = () => (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topVendorsData} margin={{ top: 16, right: 20, left: 10, bottom: 12 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#475569" }} tickFormatter={formatAxisNumber} width={75} />
                      <Tooltip content={<ChartTooltip currency />} />
                      <Bar dataKey="spend" name="Order Value" radius={[6, 6, 0, 0]} maxBarSize={52}>
                        {topVendorsData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                );

                return (
                  <>
                    <ChartCard
                      title="Monthly Stock In vs Out"
                      theme="cyan"
                      hasData={monthlyInOutData.length > 0}
                      emptyMessage="No monthly stock in or out records yet."
                      onExpand={() => setExpandedChart({ title: "Monthly Stock In vs Out", theme: "cyan", render: renderMonthlyInOut })}
                    >
                      {renderMonthlyInOut()}
                    </ChartCard>

                    <ChartCard
                      title="Stock Health Status"
                      theme="blue"
                      hasData={healthPieData.length > 0}
                      onExpand={() => setExpandedChart({ title: "Stock Health Status", theme: "blue", render: renderHealthPie })}
                    >
                      {renderHealthPie()}
                    </ChartCard>

                    <ChartCard
                      title="Purchase Pipeline"
                      theme="rose"
                      hasData={pipelineData.some((d) => d.value > 0)}
                      emptyMessage="No purchase or dispatch pipeline data yet."
                      onExpand={() => setExpandedChart({ title: "Purchase Pipeline", theme: "rose", render: renderPipeline })}
                    >
                      {renderPipeline()}
                    </ChartCard>

                    <ChartCard
                      title="Top Vendors by Spend"
                      theme="amber"
                      hasData={topVendorsData.length > 0}
                      emptyMessage="No vendor purchase orders yet."
                      onExpand={() => setExpandedChart({ title: "Top Vendors by Spend", theme: "amber", render: renderTopVendors })}
                    >
                      {renderTopVendors()}
                    </ChartCard>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* ===================================================================
            TAB 2: BRANCH ANALYSIS (4 Unique Branch Charts)
            =================================================================== */}
        {activeTab === "branch" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard
                title="Active Branches"
                value={warehouses.filter((w) => w.status === "Active").length}
                subtitle={`${warehouses.length} total warehouses`}
                icon={Building2}
                badge="Branches"
                accent="blue"
              />
              <KpiCard
                title="Branch Stock Value"
                value={formatCompactINR(overviewStats.totalValuation)}
                subtitle={`${overviewStats.totalUnits.toLocaleString("en-IN")} total units`}
                icon={IndianRupee}
                badge="Value"
                accent="indigo"
              />
              <KpiCard
                title="Items Received"
                value={formatCompactINR(overviewStats.grnValue)}
                subtitle={`${overviewStats.grnCount} receipts`}
                icon={ArrowDownRight}
                badge="Stock In"
                accent="emerald"
              />
              <KpiCard
                title="Items Sent Out"
                value={formatCompactINR(overviewStats.dcValue)}
                subtitle={`${overviewStats.dcCount} dispatches`}
                icon={ArrowUpRight}
                badge="Stock Out"
                accent="amber"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {(() => {
                const renderBranchVal = () => (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={branchAnalytics} margin={{ top: 16, right: 20, left: 12, bottom: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="shortName" tick={{ fontSize: 11, fill: "#475569" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#475569" }} tickFormatter={formatAxisNumber} width={75} />
                      <Tooltip content={<ChartTooltip currency />} />
                      <Bar dataKey="valuation" name="Stock Value" radius={[6, 6, 0, 0]} maxBarSize={54}>
                        {branchAnalytics.map((entry, idx) => (
                          <Cell key={idx} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                );

                const renderBranchUsed = () => (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={[...branchAnalytics].sort((a, b) => b.usedQty - a.usedQty)}
                      layout="vertical"
                      margin={{ top: 10, right: 24, left: 10, bottom: 12 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: "#475569" }} tickFormatter={formatAxisNumber} />
                      <YAxis type="category" dataKey="shortName" width={160} tick={{ fontSize: 11, fill: "#334155" }} />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar dataKey="usedQty" name="Items Used" radius={[0, 6, 6, 0]} maxBarSize={34}>
                        {[...branchAnalytics]
                          .sort((a, b) => b.usedQty - a.usedQty)
                          .map((entry, idx) => (
                            <Cell key={idx} fill={entry.fill} />
                          ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                );

                const renderBranchUnitShare = () => (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={branchAnalytics.filter((b) => b.totalUnits > 0)}
                        dataKey="totalUnits"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={78}
                        outerRadius={128}
                        paddingAngle={4}
                      >
                        {branchAnalytics
                          .filter((b) => b.totalUnits > 0)
                          .map((entry, idx) => (
                            <Cell key={idx} fill={entry.fill} />
                          ))}
                      </Pie>
                      <Tooltip content={<ChartTooltip />} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                );

                const renderBranchCondition = () => (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={branchAnalytics} margin={{ top: 16, right: 20, left: 12, bottom: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="shortName" tick={{ fontSize: 11, fill: "#475569" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#475569" }} width={50} />
                      <Tooltip content={<ChartTooltip />} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey="healthyCount" name="Good Stock" stackId="a" fill="#10b981" maxBarSize={48} />
                      <Bar dataKey="lowStockCount" name="Low Stock" stackId="a" fill="#f59e0b" maxBarSize={48} />
                      <Bar dataKey="emptyCount" name="Empty" stackId="a" fill="#ef4444" radius={[6, 6, 0, 0]} maxBarSize={48} />
                    </BarChart>
                  </ResponsiveContainer>
                );

                return (
                  <>
                    <ChartCard
                      title="Stock Value by Branch"
                      theme="cyan"
                      hasData={branchAnalytics.length > 0}
                      onExpand={() => setExpandedChart({ title: "Stock Value by Branch", theme: "cyan", render: renderBranchVal })}
                    >
                      {renderBranchVal()}
                    </ChartCard>

                    <ChartCard
                      title="Items Used by Branch"
                      theme="blue"
                      hasData={branchAnalytics.length > 0}
                      onExpand={() => setExpandedChart({ title: "Items Used by Branch", theme: "blue", render: renderBranchUsed })}
                    >
                      {renderBranchUsed()}
                    </ChartCard>

                    <ChartCard
                      title="Branch Stock Share"
                      theme="rose"
                      hasData={branchAnalytics.some((b) => b.totalUnits > 0)}
                      emptyMessage="No units stocked in branches yet."
                      onExpand={() => setExpandedChart({ title: "Branch Stock Share", theme: "rose", render: renderBranchUnitShare })}
                    >
                      {renderBranchUnitShare()}
                    </ChartCard>

                    <ChartCard
                      title="Branch Stock Condition"
                      theme="amber"
                      hasData={branchAnalytics.length > 0}
                      onExpand={() => setExpandedChart({ title: "Branch Stock Condition", theme: "amber", render: renderBranchCondition })}
                    >
                      {renderBranchCondition()}
                    </ChartCard>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* ===================================================================
            TAB 3: PRODUCT ANALYSIS (4 Unique Product Charts)
            =================================================================== */}
        {activeTab === "product" && (
          <div className="space-y-5">
            {(() => {
              const topValProd = [...productAnalytics].sort((a, b) => b.valuation - a.valuation)[0];
              const topMoveProd = [...productAnalytics].sort((a, b) => b.totalMoved - a.totalMoved)[0];
              const avgMargin =
                productAnalytics.length > 0
                  ? (productAnalytics.reduce((s, p) => s + p.marginPct, 0) / productAnalytics.length).toFixed(1)
                  : "0.0";
              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <KpiCard
                    title="Total Products"
                    value={productAnalytics.length.toLocaleString("en-IN")}
                    subtitle={`${overviewStats.totalUnits.toLocaleString("en-IN")} units available`}
                    icon={Package}
                    badge="Catalog"
                    accent="blue"
                  />
                  <KpiCard
                    title="Average Margin"
                    value={`${avgMargin}%`}
                    subtitle={`Sell value: ${formatCompactINR(overviewStats.totalSellingValue)}`}
                    icon={TrendingUp}
                    badge="Profit"
                    accent="emerald"
                  />
                  <KpiCard
                    title="Highest Value Item"
                    value={topValProd ? formatCompactINR(topValProd.valuation) : "₹0"}
                    subtitle={topValProd ? topValProd.name : "No items"}
                    icon={IndianRupee}
                    badge="Top Item"
                    accent="indigo"
                  />
                  <KpiCard
                    title="Fastest Moving Item"
                    value={topMoveProd ? `${topMoveProd.totalMoved.toLocaleString("en-IN")} units` : "0 units"}
                    subtitle={topMoveProd ? topMoveProd.name : "No movement"}
                    icon={Activity}
                    badge="Fastest"
                    accent="cyan"
                  />
                </div>
              );
            })()}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {(() => {
                const top8Val = [...productAnalytics]
                  .sort((a, b) => b.valuation - a.valuation)
                  .slice(0, 8)
                  .map((p, idx) => ({
                    ...p,
                    shortName: truncateLabel(p.name, 22),
                    fill: VIBRANT_COLORS[idx % VIBRANT_COLORS.length]
                  }));

                const renderTopProducts = () => (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={top8Val} layout="vertical" margin={{ top: 10, right: 24, left: 10, bottom: 12 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: "#475569" }} tickFormatter={formatAxisNumber} />
                      <YAxis type="category" dataKey="shortName" width={155} tick={{ fontSize: 11, fill: "#334155" }} />
                      <Tooltip content={<ChartTooltip currency />} />
                      <Bar dataKey="valuation" name="Stock Value" radius={[0, 6, 6, 0]} maxBarSize={30}>
                        {top8Val.map((entry, idx) => (
                          <Cell key={idx} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                );

                const renderCategoryDonut = () => (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryDonutData}
                        cx="50%"
                        cy="50%"
                        innerRadius={78}
                        outerRadius={128}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {categoryDonutData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip content={<ChartTooltip currency />} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                );

                const renderBrandsUnits = () => (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={brandUnitsData} margin={{ top: 16, right: 20, left: 10, bottom: 12 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#475569" }} width={60} />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar dataKey="units" name="Total Units" radius={[6, 6, 0, 0]} maxBarSize={48}>
                        {brandUnitsData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                );

                const renderBuySell = () => (
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={top8Val.map((p) => ({ ...p, shortName: truncateLabel(p.name, 14) }))}
                      margin={{ top: 16, right: 20, left: 10, bottom: 12 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="shortName" tick={{ fontSize: 11, fill: "#475569" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#475569" }} tickFormatter={formatAxisNumber} width={70} />
                      <Tooltip content={<ChartTooltip currency />} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey="costPrice" name="Buy Price" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={36} />
                      <Line type="monotone" dataKey="sellingPrice" name="Sell Price" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                );

                return (
                  <>
                    <ChartCard
                      title="Top 8 Products by Value"
                      theme="cyan"
                      hasData={top8Val.some((p) => p.valuation > 0)}
                      onExpand={() => setExpandedChart({ title: "Top 8 Products by Value", theme: "cyan", render: renderTopProducts })}
                    >
                      {renderTopProducts()}
                    </ChartCard>

                    <ChartCard
                      title="Stock Value by Category"
                      theme="blue"
                      hasData={categoryDonutData.length > 0}
                      onExpand={() => setExpandedChart({ title: "Stock Value by Category", theme: "blue", render: renderCategoryDonut })}
                    >
                      {renderCategoryDonut()}
                    </ChartCard>

                    <ChartCard
                      title="Top Brands by Units"
                      theme="rose"
                      hasData={brandUnitsData.some((b) => b.units > 0)}
                      onExpand={() => setExpandedChart({ title: "Top Brands by Units", theme: "rose", render: renderBrandsUnits })}
                    >
                      {renderBrandsUnits()}
                    </ChartCard>

                    <ChartCard
                      title="Buy vs Sell Price"
                      theme="amber"
                      hasData={top8Val.some((p) => p.costPrice > 0 || p.sellingPrice > 0)}
                      onExpand={() => setExpandedChart({ title: "Buy vs Sell Price", theme: "amber", render: renderBuySell })}
                    >
                      {renderBuySell()}
                    </ChartCard>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* ===================================================================
            TAB 4: INVENTORY MOVEMENT (4 Unique Movement Charts)
            =================================================================== */}
        {activeTab === "movement" && (
          <div className="space-y-5">
            {(() => {
              const totalReceiptUnits = scopedStockRecords.reduce((s, r) => s + (Number(r.receipt) || 0), 0);
              const totalSentUnits = scopedStockRecords.reduce((s, r) => s + (Number(r.sent) || 0), 0);
              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <KpiCard
                    title="Stock Added"
                    value={`+${totalReceiptUnits.toLocaleString("en-IN")} units`}
                    subtitle={`${scopedGrns.length} deliveries • ${formatCompactINR(overviewStats.grnValue)}`}
                    icon={CheckCircle2}
                    badge="In"
                    accent="emerald"
                  />
                  <KpiCard
                    title="Stock Sent Out"
                    value={`-${totalSentUnits.toLocaleString("en-IN")} units`}
                    subtitle={`${scopedChallans.length} dispatches • ${formatCompactINR(overviewStats.dcValue)}`}
                    icon={Truck}
                    badge="Out"
                    accent="blue"
                  />
                  <KpiCard
                    title="Branch Transfers"
                    value={scopedMtns.length.toLocaleString("en-IN")}
                    subtitle={`Worth ${formatCompactINR(overviewStats.mtnValue)}`}
                    icon={ArrowLeftRight}
                    badge="Moved"
                    accent="indigo"
                  />
                  <KpiCard
                    title="Stock Checks & Returns"
                    value={`${scopedAdjustments.length} / ${scopedReturns.length}`}
                    subtitle="Adjustments / Returns"
                    icon={Sliders}
                    badge="Checks"
                    accent="amber"
                  />
                </div>
              );
            })()}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {(() => {
                const renderInternalTrend = () => (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlyInternalFlowData} margin={{ top: 16, right: 20, left: 10, bottom: 12 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#475569" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#475569" }} tickFormatter={formatAxisNumber} width={75} />
                      <Tooltip content={<ChartTooltip currency />} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Line type="monotone" dataKey="transfers" name="Transfers" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="returns" name="Returns" stroke="#06b6d4" strokeWidth={3} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="adjustments" name="Adjustments" stroke="#f59e0b" strokeWidth={3} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                );

                const renderMovementByType = () => (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={movementTypeData} margin={{ top: 16, right: 20, left: 10, bottom: 12 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="type" tick={{ fontSize: 11, fill: "#475569" }} />
                      <YAxis
                        tick={{ fontSize: 11, fill: "#475569" }}
                        tickFormatter={formatAxisNumber}
                        width={movementMetric === "value" ? 75 : 50}
                      />
                      <Tooltip content={<ChartTooltip currency={movementMetric === "value"} />} />
                      <Bar
                        dataKey={movementMetric}
                        name={movementMetric === "value" ? "Total Value" : "Document Count"}
                        radius={[6, 6, 0, 0]}
                        maxBarSize={54}
                      >
                        {movementTypeData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                );

                const topLedger = [...scopedStockRecords]
                  .sort((a, b) => b.receipt + b.sent + b.closing - (a.receipt + a.sent + a.closing))
                  .slice(0, 8)
                  .map((r) => ({ ...r, shortName: truncateLabel(r.name || r.sku, 14) }));

                const renderOpenVsClose = () => (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topLedger} margin={{ top: 16, right: 20, left: 10, bottom: 12 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="shortName" tick={{ fontSize: 11, fill: "#475569" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#475569" }} width={55} />
                      <Tooltip content={<ChartTooltip />} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey="opening" name="Opening Stock" fill="#94a3b8" radius={[6, 6, 0, 0]} maxBarSize={30} />
                      <Bar dataKey="closing" name="Closing Stock" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={30} />
                    </BarChart>
                  </ResponsiveContainer>
                );

                const topFastMoving = [...productAnalytics]
                  .sort((a, b) => b.totalMoved - a.totalMoved)
                  .slice(0, 8)
                  .map((p) => ({ ...p, shortName: truncateLabel(p.name, 20) }));

                const renderTopMoving = () => (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={topFastMoving}
                      layout="vertical"
                      margin={{ top: 10, right: 24, left: 10, bottom: 12 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: "#475569" }} tickFormatter={formatAxisNumber} />
                      <YAxis type="category" dataKey="shortName" width={150} tick={{ fontSize: 11, fill: "#334155" }} />
                      <Tooltip content={<ChartTooltip />} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey="addedQty" name="Added" fill="#10b981" radius={[0, 4, 4, 0]} maxBarSize={18} />
                      <Bar dataKey="usedQty" name="Used" fill="#f59e0b" radius={[0, 4, 4, 0]} maxBarSize={18} />
                    </BarChart>
                  </ResponsiveContainer>
                );

                return (
                  <>
                    <ChartCard
                      title="Monthly Transfers & Returns"
                      theme="cyan"
                      hasData={monthlyInternalFlowData.length > 0}
                      emptyMessage="No monthly transfer, return, or adjustment records yet."
                      onExpand={() => setExpandedChart({ title: "Monthly Transfers & Returns", theme: "cyan", render: renderInternalTrend })}
                    >
                      {renderInternalTrend()}
                    </ChartCard>

                    <ChartCard
                      title="Movement by Type"
                      theme="blue"
                      hasData={movementTypeData.some((m) => m.value > 0 || m.count > 0)}
                      rightControl={
                        <HeaderToggle
                          value={movementMetric}
                          onChange={setMovementMetric}
                          options={[
                            { value: "value", label: "Value" },
                            { value: "count", label: "Count" }
                          ]}
                        />
                      }
                      onExpand={() => setExpandedChart({ title: "Movement by Type", theme: "blue", render: renderMovementByType })}
                    >
                      {renderMovementByType()}
                    </ChartCard>

                    <ChartCard
                      title="Opening vs Closing Stock"
                      theme="rose"
                      hasData={topLedger.length > 0}
                      emptyMessage="No stock records available yet."
                      onExpand={() => setExpandedChart({ title: "Opening vs Closing Stock", theme: "rose", render: renderOpenVsClose })}
                    >
                      {renderOpenVsClose()}
                    </ChartCard>

                    <ChartCard
                      title="Top Moving Products"
                      theme="amber"
                      hasData={topFastMoving.some((p) => p.totalMoved > 0)}
                      emptyMessage="No product movement recorded yet."
                      onExpand={() => setExpandedChart({ title: "Top Moving Products", theme: "amber", render: renderTopMoving })}
                    >
                      {renderTopMoving()}
                    </ChartCard>
                  </>
                );
              })()}
            </div>
          </div>
        )}
      </div>

      {/* ── Expand Chart Modal ── */}
      {expandedChart && (
        <div
          className="fixed inset-0 z-[1200] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
          onClick={() => setExpandedChart(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-6xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`${HEADER_THEMES[expandedChart.theme] || HEADER_THEMES.blue} px-5 py-3 flex items-center justify-between`}>
              <h3 className="text-base font-bold text-white">{expandedChart.title}</h3>
              <button
                type="button"
                onClick={() => setExpandedChart(null)}
                className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 h-[520px] w-full">
              {expandedChart.render()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
