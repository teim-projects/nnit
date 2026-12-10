import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

const MotionDiv = motion.div;
import {
  Layers,
  Box,
  AlertTriangle,
  ShoppingCart,
  CheckCircle2,
  Warehouse,
  IndianRupee,
  Plus,
  RefreshCw,
  ClipboardList,
  Truck,
  GitBranch,
  ChevronRight,
  Search,
  BarChart3,
  PieChart as PieChartIcon,
  Activity,
  ArrowLeftRight,
  PackageCheck,
  Filter,
  TrendingUp,
  Clock,
  Download,
  Building2,
  RotateCcw,
  Sparkles,
  Award,
  ShieldCheck
} from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { InventoryService } from "../../services/inventoryService";

const PALETTE = ["#2563eb", "#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"];

const HEALTH_COLORS = {
  inStock: "#10b981",
  lowStock: "#f59e0b",
  outOfStock: "#ef4444"
};

const ABC_COLORS = {
  A: "#2563eb",
  B: "#8b5cf6",
  C: "#0ea5e9"
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06 } }
};

const cardVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }
};

function useCountUp(target, duration = 850) {
  const [val, setVal] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    const num = Number(target) || 0;
    if (!num) {
      setVal(0);
      return;
    }
    let start = null;
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      setVal(Math.round(easeOut(progress) * num));
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setVal(num);
      }
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, duration]);

  return val;
}

function formatCompactINR(value) {
  const num = Number(value) || 0;
  if (num >= 10000000) return `₹ ${(num / 10000000).toFixed(2)}Cr`;
  if (num >= 100000) return `₹ ${(num / 100000).toFixed(2)}L`;
  if (num >= 1000) return `₹ ${(num / 1000).toFixed(1)}k`;
  return `₹ ${Math.round(num).toLocaleString("en-IN")}`;
}

function formatFullINR(value) {
  return `₹ ${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function pluralize(count, singular, plural) {
  return `${Number(count || 0).toLocaleString("en-IN")} ${count === 1 ? singular : plural}`;
}

function truncateLabel(text, max = 14) {
  const s = String(text || "");
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

function getStockForScope(product, warehouseId) {
  if (!product?.stocks) return 0;
  if (warehouseId && warehouseId !== "all") {
    return Math.max(0, Number(product.stocks[warehouseId]) || 0);
  }
  return Math.max(
    0,
    Object.values(product.stocks).reduce((sum, v) => sum + (Number(v) || 0), 0)
  );
}

function isWithinTimeRange(dateStr, timeRange) {
  if (timeRange === "all" || !dateStr) return true;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return true;
  const days = timeRange === "30d" ? 30 : 90;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return d >= cutoff;
}

function DashboardTooltip({ active, payload, label, valueFormatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-900/95 text-white backdrop-blur-md border border-slate-700/80 rounded-xl shadow-2xl px-3.5 py-2.5 text-xs z-50">
      {label && <p className="font-bold text-slate-100 mb-1.5 pb-1 border-b border-slate-700/80">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-300 font-medium">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || entry.payload?.fill || "#60a5fa" }}
              />
              {entry.name}
            </span>
            <span className="font-extrabold text-white">
              {valueFormatter ? valueFormatter(entry.value, entry) : Number(entry.value || 0).toLocaleString("en-IN")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SkeletonBlock({ className = "" }) {
  return <div className={`animate-pulse bg-slate-200/75 rounded-2xl ${className}`} />;
}

function AnimatedINR({ value }) {
  const animated = useCountUp(Math.round(Number(value) || 0));
  return <>{formatFullINR(animated)}</>;
}

function AnimatedInt({ value }) {
  const animated = useCountUp(Math.round(Number(value) || 0));
  return <>{animated.toLocaleString("en-IN")}</>;
}

export default function InventoryDashboard() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [pos, setPos] = useState([]);
  const [grns, setGrns] = useState([]);
  const [requisitions, setRequisitions] = useState([]);
  const [challans, setChallans] = useState([]);
  const [boms, setBoms] = useState([]);
  const [mtns, setMtns] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [materialReturns, setMaterialReturns] = useState([]);
  const [stockAdjustments, setStockAdjustments] = useState([]);
  const [stockRecords, setStockRecords] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const [selectedWarehouseId, setSelectedWarehouseId] = useState("all");
  const [timeRange, setTimeRange] = useState("all"); // "all" | "90d" | "30d"
  const [categoryMetric, setCategoryMetric] = useState("valuation"); // "valuation" | "units" | "skus"
  const [donutMode, setDonutMode] = useState("health"); // "health" | "abc"
  const [flowMetric, setFlowMetric] = useState("value"); // "value" | "docs"
  const [warehouseChartMetric, setWarehouseChartMetric] = useState("totalValue"); // "totalValue" | "totalUnits"
  const [mixChartMode, setMixChartMode] = useState("activity"); // "activity" | "vendors"
  const [opsPanelTab, setOpsPanelTab] = useState("vendors"); // "vendors" | "bom"
  const [activeTab, setActiveTab] = useState("low_stock");
  const [tableSearch, setTableSearch] = useState("");

  const loadData = async (initial = false, whScope = selectedWarehouseId) => {
    if (initial) setIsLoading(true);
    setIsRefreshing(true);
    try {
      const results = await Promise.allSettled([
        InventoryService.getProducts(),
        InventoryService.getWarehouses(),
        InventoryService.getPurchaseOrders(),
        InventoryService.getGRNs(),
        InventoryService.getRequisitions(),
        InventoryService.getDeliveryChallans(),
        InventoryService.getBOMs(),
        InventoryService.getMTNs(),
        InventoryService.getVendors(),
        InventoryService.getMaterialReturns(),
        InventoryService.getStockAdjustments(),
        InventoryService.getStockRecords(whScope)
      ]);
      const val = (idx, fallback) =>
        results[idx]?.status === "fulfilled" && results[idx].value ? results[idx].value : fallback;

      setProducts(val(0, []));
      setWarehouses(val(1, []));
      setPos(val(2, []));
      setGrns(val(3, []));
      setRequisitions(val(4, []));
      setChallans(val(5, []));
      setBoms(val(6, []));
      setMtns(val(7, []));
      setVendors(val(8, []));
      setMaterialReturns(val(9, []));
      setStockAdjustments(val(10, []));
      setStockRecords(val(11, []));
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Failed to load inventory dashboard:", err);
    } finally {
      setIsLoading(false);
      setTimeout(() => setIsRefreshing(false), 250);
    }
  };

  useEffect(() => {
    loadData(true, "all");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    InventoryService.getStockRecords(selectedWarehouseId)
      .then((recs) => {
        if (!cancelled && Array.isArray(recs)) setStockRecords(recs);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedWarehouseId]);

  // Warehouse + Time scoped transactional lists
  const scopedPos = useMemo(
    () =>
      pos.filter(
        (p) =>
          (selectedWarehouseId === "all" || String(p.warehouseId) === String(selectedWarehouseId)) &&
          isWithinTimeRange(p.orderDate, timeRange)
      ),
    [pos, selectedWarehouseId, timeRange]
  );

  const scopedGrns = useMemo(
    () =>
      grns.filter(
        (g) =>
          (selectedWarehouseId === "all" || String(g.warehouseId) === String(selectedWarehouseId)) &&
          isWithinTimeRange(g.receivedDate, timeRange)
      ),
    [grns, selectedWarehouseId, timeRange]
  );

  const scopedRequisitions = useMemo(
    () =>
      requisitions.filter(
        (r) =>
          (selectedWarehouseId === "all" || String(r.warehouseId) === String(selectedWarehouseId)) &&
          isWithinTimeRange(r.requestDate || r.requiredDate, timeRange)
      ),
    [requisitions, selectedWarehouseId, timeRange]
  );

  const scopedChallans = useMemo(
    () =>
      challans.filter(
        (c) =>
          (selectedWarehouseId === "all" || String(c.dispatchWarehouseId) === String(selectedWarehouseId)) &&
          isWithinTimeRange(c.dispatchDate, timeRange)
      ),
    [challans, selectedWarehouseId, timeRange]
  );

  const scopedMtns = useMemo(
    () =>
      mtns.filter(
        (m) =>
          (selectedWarehouseId === "all" ||
            String(m.sourceWarehouseId) === String(selectedWarehouseId) ||
            String(m.destinationWarehouseId) === String(selectedWarehouseId)) &&
          isWithinTimeRange(m.date, timeRange)
      ),
    [mtns, selectedWarehouseId, timeRange]
  );

  const scopedReturns = useMemo(
    () =>
      materialReturns.filter(
        (r) =>
          (selectedWarehouseId === "all" || String(r.receivingWarehouseId) === String(selectedWarehouseId)) &&
          isWithinTimeRange(r.returnDate, timeRange)
      ),
    [materialReturns, selectedWarehouseId, timeRange]
  );

  const scopedAdjustments = useMemo(
    () =>
      stockAdjustments.filter(
        (a) =>
          (selectedWarehouseId === "all" || String(a.warehouseId) === String(selectedWarehouseId)) &&
          isWithinTimeRange(a.date, timeRange)
      ),
    [stockAdjustments, selectedWarehouseId, timeRange]
  );

  // Core Telemetry Metrics
  const telemetry = useMemo(() => {
    let totalValuation = 0;
    let potentialRetailValue = 0;
    let totalUnits = 0;
    let inStockCount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    products.forEach((p) => {
      const avail = getStockForScope(p, selectedWarehouseId);
      const cost = Number(p.costPrice) || 0;
      const sell = Number(p.sellingPrice) || cost;
      const minLvl = Number(p.minStock) || 5;
      totalUnits += avail;
      totalValuation += avail * cost;
      potentialRetailValue += avail * sell;
      if (avail <= 0) outOfStockCount++;
      else if (avail <= minLvl) lowStockCount++;
      else inStockCount++;
    });

    const openPOList = scopedPos.filter((po) => po.status !== "Completed" && po.status !== "Cancelled");
    const openPOValue = openPOList.reduce((sum, po) => sum + (Number(po.total) || 0), 0);
    const totalPOSpend = scopedPos
      .filter((po) => po.status !== "Cancelled")
      .reduce((sum, po) => sum + (Number(po.total) || 0), 0);
    const pendingMRs = scopedRequisitions.filter((mr) => mr.status === "Pending").length;
    const activeBOMs = boms.filter((b) => b.status !== "Inactive" && b.status !== "Archived").length;
    const totalDispatchedVal = scopedChallans.reduce((sum, c) => sum + (Number(c.totalValue) || 0), 0);

    return {
      totalValuation,
      potentialRetailValue,
      totalUnits,
      totalItemsTracked: products.length,
      inStockCount,
      lowStockCount,
      outOfStockCount,
      activePOs: openPOList.length,
      openPOValue,
      totalPOSpend,
      totalGRNs: scopedGrns.length,
      pendingMRs,
      totalBOMs: activeBOMs,
      totalWarehouses: warehouses.length,
      totalDispatchedVal,
      activeVendors: vendors.filter((v) => v.status !== "Inactive").length,
      healthPct: products.length > 0 ? Math.round((inStockCount / products.length) * 100) : 100
    };
  }, [
    products,
    selectedWarehouseId,
    scopedPos,
    scopedGrns,
    scopedRequisitions,
    scopedChallans,
    boms,
    warehouses,
    vendors
  ]);

  // ABC Inventory Classification (Class A = top 70% value, Class B = next 20%, Class C = remaining 10% or zero-stock)
  const abcAnalysis = useMemo(() => {
    const valued = products
      .map((p) => {
        const qty = getStockForScope(p, selectedWarehouseId);
        const valuation = qty * (Number(p.costPrice) || 0);
        return { ...p, qty, valuation };
      })
      .sort((a, b) => b.valuation - a.valuation);

    const totalVal = valued.reduce((s, p) => s + p.valuation, 0);
    let running = 0;

    const classified = valued.map((item) => {
      let tier = "C";
      if (totalVal > 0 && item.valuation > 0) {
        const shareBefore = running / totalVal;
        running += item.valuation;
        if (shareBefore < 0.7) tier = "A";
        else if (shareBefore < 0.9) tier = "B";
        else tier = "C";
      }
      return { ...item, abcTier: tier };
    });

    const summary = ["A", "B", "C"].map((tier) => {
      const items = classified.filter((i) => i.abcTier === tier);
      return {
        name: tier === "A" ? "High Value" : tier === "B" ? "Mid Value" : "Low Value",
        tier,
        value: items.length,
        valuation: items.reduce((s, i) => s + i.valuation, 0),
        fill: ABC_COLORS[tier]
      };
    });

    return { classified, summary };
  }, [products, selectedWarehouseId]);

  // Low stock items
  const lowStockItems = useMemo(() => {
    return products
      .map((p) => {
        const available = getStockForScope(p, selectedWarehouseId);
        const minStock = Number(p.minStock) || 5;
        const deficit = Math.max(0, minStock - available);
        return { ...p, available, minStock, deficit };
      })
      .filter((p) => p.available <= p.minStock)
      .sort((a, b) => a.available - b.available);
  }, [products, selectedWarehouseId]);

  const openPOsList = useMemo(
    () => scopedPos.filter((po) => po.status !== "Completed" && po.status !== "Cancelled"),
    [scopedPos]
  );

  // Category Breakdown + Cost vs Retail Margin Data
  const categoryChartData = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      const cat = (p.category || "Uncategorized").trim() || "Uncategorized";
      const qty = getStockForScope(p, selectedWarehouseId);
      const costVal = qty * (Number(p.costPrice) || 0);
      const sellVal = qty * (Number(p.sellingPrice) || Number(p.costPrice) || 0);
      const prev = map.get(cat) || {
        category: cat,
        valuation: 0,
        sellingValue: 0,
        marginValue: 0,
        units: 0,
        skus: 0
      };
      prev.valuation += costVal;
      prev.sellingValue += sellVal;
      prev.marginValue = Math.max(0, prev.sellingValue - prev.valuation);
      prev.units += qty;
      prev.skus += 1;
      map.set(cat, prev);
    });
    return Array.from(map.values())
      .sort((a, b) => b.valuation - a.valuation || b.skus - a.skus)
      .slice(0, 7);
  }, [products, selectedWarehouseId]);

  // Stock vs Min Safety Threshold Chart Data (up to 8 SKUs)
  const safetyComparisonData = useMemo(() => {
    return products
      .map((p) => {
        const available = getStockForScope(p, selectedWarehouseId);
        const minSafety = Number(p.minStock) || 5;
        const status = available <= 0 ? "out" : available <= minSafety ? "low" : "ok";
        return {
          sku: p.sku || p.name,
          shortSku: truncateLabel(p.sku || p.name, 12),
          name: p.name,
          available,
          minSafety,
          fill: status === "out" ? "#ef4444" : status === "low" ? "#f59e0b" : "#10b981"
        };
      })
      .sort((a, b) => (a.available - a.minSafety) - (b.available - b.minSafety))
      .slice(0, 8);
  }, [products, selectedWarehouseId]);

  // Stock Ledger Movement Chart Data (Opening, Receipts, Issued, Closing)
  const stockMovementChartData = useMemo(() => {
    return [...stockRecords]
      .sort((a, b) => (b.receipt + b.sent + b.closing) - (a.receipt + a.sent + a.closing))
      .slice(0, 6)
      .map((r) => ({
        sku: truncateLabel(r.sku || r.name, 12),
        name: r.name,
        opening: r.opening,
        receipt: r.receipt,
        sent: r.sent,
        closing: r.closing
      }));
  }, [stockRecords]);

  // Supply Chain Document Activity Mix Donut Data
  const documentMixData = useMemo(() => {
    return [
      { name: "Purchase Orders", value: scopedPos.length, fill: "#2563eb" },
      { name: "GRN Receipts", value: scopedGrns.length, fill: "#10b981" },
      { name: "Material Requests", value: scopedRequisitions.length, fill: "#6366f1" },
      { name: "Delivery Challans", value: scopedChallans.length, fill: "#0ea5e9" },
      { name: "Stock Transfers", value: scopedMtns.length, fill: "#8b5cf6" },
      { name: "Returns & Audits", value: scopedReturns.length + scopedAdjustments.length, fill: "#f59e0b" }
    ].filter((d) => d.value > 0);
  }, [scopedPos, scopedGrns, scopedRequisitions, scopedChallans, scopedMtns, scopedReturns, scopedAdjustments]);

  // Donut Chart Data (Health vs ABC)
  const donutData = useMemo(() => {
    if (donutMode === "abc") {
      return abcAnalysis.summary.filter((d) => d.value > 0);
    }
    return [
      { name: "In Stock", value: telemetry.inStockCount, fill: HEALTH_COLORS.inStock },
      { name: "Low Stock", value: telemetry.lowStockCount, fill: HEALTH_COLORS.lowStock },
      { name: "Out of Stock", value: telemetry.outOfStockCount, fill: HEALTH_COLORS.outOfStock }
    ].filter((d) => d.value > 0);
  }, [donutMode, abcAnalysis, telemetry]);

  // Warehouse Summary & Comparison
  const warehouseSummaryData = useMemo(() => {
    const totalAllVal = warehouses.reduce((acc, wh) => {
      return (
        acc +
        products.reduce((s, p) => s + (Number(p.stocks?.[wh.id]) || 0) * (Number(p.costPrice) || 0), 0)
      );
    }, 0);

    return warehouses.map((wh) => {
      let totalUnits = 0;
      let totalValue = 0;
      let skuCount = 0;
      products.forEach((p) => {
        const qty = Math.max(0, Number(p.stocks?.[wh.id]) || 0);
        if (qty > 0) skuCount += 1;
        totalUnits += qty;
        totalValue += qty * (Number(p.costPrice) || 0);
      });
      const sharePct = totalAllVal > 0 ? Math.round((totalValue / totalAllVal) * 100) : 0;
      return {
        ...wh,
        totalUnits,
        totalValue,
        skuCount,
        sharePct,
        shortLabel: wh.code || wh.name.slice(0, 12)
      };
    });
  }, [warehouses, products]);

  // Procurement & Material Movement Trend
  const movementTrendData = useMemo(() => {
    const events = [];
    const pushEvent = (dateStr, kind, value) => {
      if (!dateStr) return;
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return;
      events.push({ date: d, iso: dateStr.slice(0, 10), kind, value: Number(value) || 0 });
    };

    scopedPos.forEach((p) => pushEvent(p.orderDate, "po", p.total));
    scopedGrns.forEach((g) => pushEvent(g.receivedDate, "grn", g.totalValue));
    scopedChallans.forEach((c) => pushEvent(c.dispatchDate, "dc", c.totalValue));
    scopedMtns.forEach((m) => pushEvent(m.date, "mtn", m.totalValue));

    if (events.length === 0) return [];

    const uniqueMonths = new Set(events.map((e) => e.iso.slice(0, 7)));
    const groupByDay = uniqueMonths.size <= 1;

    const bucketMap = new Map();
    events.forEach((e) => {
      const key = groupByDay ? e.iso : e.iso.slice(0, 7);
      const label = groupByDay
        ? e.date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })
        : e.date.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
      if (!bucketMap.has(key)) {
        bucketMap.set(key, { key, label, inbound: 0, outbound: 0, inboundDocs: 0, outboundDocs: 0 });
      }
      const b = bucketMap.get(key);
      if (e.kind === "po" || e.kind === "grn") {
        b.inbound += e.value;
        b.inboundDocs += 1;
      } else {
        b.outbound += e.value;
        b.outboundDocs += 1;
      }
    });

    return Array.from(bucketMap.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-12);
  }, [scopedPos, scopedGrns, scopedChallans, scopedMtns]);

  // PO Pipeline
  const poPipeline = useMemo(() => {
    const statuses = [
      { label: "Draft", color: "#94a3b8", bg: "bg-slate-400" },
      { label: "Sent to Vendor", color: "#2563eb", bg: "bg-blue-600" },
      { label: "Partially Received", color: "#f59e0b", bg: "bg-amber-500" },
      { label: "Completed", color: "#10b981", bg: "bg-emerald-500" },
      { label: "Cancelled", color: "#ef4444", bg: "bg-rose-500" }
    ];
    const totalCount = scopedPos.length || 1;
    return statuses.map((s) => {
      const matching = scopedPos.filter((p) => p.status === s.label);
      const value = matching.reduce((sum, p) => sum + (Number(p.total) || 0), 0);
      return {
        ...s,
        count: matching.length,
        value,
        pct: Math.round((matching.length / totalCount) * 100)
      };
    });
  }, [scopedPos]);

  // Top Vendors Leaderboard
  const topVendors = useMemo(() => {
    const map = new Map();
    vendors.forEach((v) => {
      map.set(String(v.id), {
        id: v.id,
        name: v.name,
        code: v.code,
        rating: v.rating || 4.5,
        poCount: 0,
        spend: 0
      });
    });
    scopedPos.forEach((po) => {
      if (po.status === "Cancelled") return;
      const key = po.vendorId ? String(po.vendorId) : po.vendorName || "unknown";
      const existing = map.get(key) || {
        id: key,
        name: po.vendorName || "Direct Vendor",
        code: "VND",
        rating: 4.5,
        poCount: 0,
        spend: 0
      };
      existing.poCount += 1;
      existing.spend += Number(po.total) || 0;
      map.set(key, existing);
    });
    return Array.from(map.values())
      .filter((v) => v.poCount > 0 || v.spend > 0)
      .sort((a, b) => b.spend - a.spend)
      .slice(0, 5);
  }, [vendors, scopedPos]);

  // Live BOM Assembly Readiness
  const bomReadinessList = useMemo(() => {
    const whId = selectedWarehouseId === "all" ? null : selectedWarehouseId;
    return boms
      .map((bom) => InventoryService.computeBOMAvailability(bom, products, 1, whId))
      .filter(Boolean)
      .slice(0, 5);
  }, [boms, products, selectedWarehouseId]);

  // Top 5 High-Value SKUs with ABC tier
  const topValuedSkus = useMemo(
    () => abcAnalysis.classified.filter((p) => p.valuation > 0).slice(0, 5),
    [abcAnalysis]
  );

  const selectedWarehouse = useMemo(
    () => warehouses.find((w) => String(w.id) === String(selectedWarehouseId)) || null,
    [warehouses, selectedWarehouseId]
  );

  // Export Telemetry Snapshot CSV
  const handleExportSnapshot = () => {
    const headers = "SKU,Product Name,Category,ABC Class,Available Stock,UOM,Min Safety,Unit Cost,Total Valuation,Status\n";
    const rows = abcAnalysis.classified.map((p) => {
      const status = p.qty <= 0 ? "Out of Stock" : p.qty <= (Number(p.minStock) || 5) ? "Low Stock" : "In Stock";
      return `"${p.sku}","${p.name}","${p.category || "General"}","${p.abcTier}",${p.qty},"${p.uom}",${p.minStock || 5},${p.costPrice || 0},${p.valuation.toFixed(2)},"${status}"`;
    });
    const blob = new Blob([headers + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Inventory_Telemetry_${selectedWarehouse ? selectedWarehouse.code : "ALL"}_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Search filter for operational tables
  const q = tableSearch.trim().toLowerCase();
  const filteredLowStock = useMemo(
    () =>
      lowStockItems.filter(
        (i) =>
          !q ||
          (i.sku || "").toLowerCase().includes(q) ||
          (i.name || "").toLowerCase().includes(q) ||
          (i.category || "").toLowerCase().includes(q)
      ),
    [lowStockItems, q]
  );
  const filteredOpenPOs = useMemo(
    () =>
      openPOsList.filter(
        (p) =>
          !q ||
          (p.poNumber || "").toLowerCase().includes(q) ||
          (p.vendorName || "").toLowerCase().includes(q) ||
          (p.warehouseName || "").toLowerCase().includes(q)
      ),
    [openPOsList, q]
  );
  const filteredGrns = useMemo(
    () =>
      scopedGrns.filter(
        (g) =>
          !q ||
          (g.grnNumber || "").toLowerCase().includes(q) ||
          (g.poNumber || "").toLowerCase().includes(q) ||
          (g.vendorName || "").toLowerCase().includes(q) ||
          (g.warehouseName || "").toLowerCase().includes(q)
      ),
    [scopedGrns, q]
  );
  const filteredReqs = useMemo(
    () =>
      scopedRequisitions.filter(
        (r) =>
          !q ||
          (r.mrNumber || "").toLowerCase().includes(q) ||
          (r.requestedBy || "").toLowerCase().includes(q) ||
          (r.departmentProject || "").toLowerCase().includes(q)
      ),
    [scopedRequisitions, q]
  );
  const filteredChallans = useMemo(
    () =>
      scopedChallans.filter(
        (c) =>
          !q ||
          (c.dcNumber || "").toLowerCase().includes(q) ||
          (c.customerName || "").toLowerCase().includes(q) ||
          (c.siteName || "").toLowerCase().includes(q) ||
          (c.vehicleNumber || "").toLowerCase().includes(q)
      ),
    [scopedChallans, q]
  );
  const filteredMtns = useMemo(
    () =>
      scopedMtns.filter(
        (m) =>
          !q ||
          (m.mtnNumber || "").toLowerCase().includes(q) ||
          (m.sourceWarehouse || "").toLowerCase().includes(q) ||
          (m.destinationWarehouse || "").toLowerCase().includes(q) ||
          (m.issuedTo || "").toLowerCase().includes(q)
      ),
    [scopedMtns, q]
  );

  const warehouseGridCols =
    warehouses.length <= 1
      ? "grid-cols-1"
      : warehouses.length === 2
      ? "grid-cols-1 md:grid-cols-2"
      : warehouses.length === 3
      ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
      : "grid-cols-1 md:grid-cols-2 lg:grid-cols-4";

  if (isLoading) {
    return (
      <div className="p-4 sm:p-5 lg:p-6 space-y-5 w-full pb-16">
        <SkeletonBlock className="h-36" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <SkeletonBlock key={i} className="h-36" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <SkeletonBlock className="lg:col-span-2 h-80" />
          <SkeletonBlock className="h-80" />
        </div>
        <SkeletonBlock className="h-72" />
      </div>
    );
  }

  return (
    <MotionDiv
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="p-4 sm:p-5 lg:p-6 space-y-5 w-full pb-16"
    >
      {/* ── EXECUTIVE HERO COMMAND HEADER ── */}
      <MotionDiv
        variants={cardVariants}
        className="relative overflow-hidden rounded-3xl p-5 sm:p-6 border border-indigo-100/80 shadow-xs"
        style={{ background: "linear-gradient(135deg, #f8fafc 0%, #eff6ff 52%, #eef2ff 100%)" }}
      >
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-blue-400/10 blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 -bottom-16 w-56 h-56 rounded-full bg-indigo-400/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col xl:flex-row items-start xl:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-blue-700 bg-white/90 border border-blue-200/70 px-2.5 py-1 rounded-lg shadow-2xs uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                Inventory ERP • Supply Chain
              </span>
              {lastUpdated && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-white/75 px-2.5 py-1 rounded-lg border border-slate-200/70">
                  <Clock className="w-3 h-3 text-emerald-600" />
                  Synced {lastUpdated.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </span>
              )}
              {selectedWarehouse && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-700 bg-indigo-100/80 px-2.5 py-1 rounded-lg">
                  Scope: {selectedWarehouse.code}
                  <button
                    type="button"
                    onClick={() => setSelectedWarehouseId("all")}
                    className="ml-1 text-indigo-900 hover:underline cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              <span>Materials & Stock Telemetry</span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" title="Live telemetry active" />
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              Track stock value, low-stock alerts, purchase orders, warehouses, and daily material movement.
            </p>
          </div>

          {/* Right: Filters & Action Bar */}
          <div className="flex flex-col sm:flex-row xl:flex-col items-stretch sm:items-center xl:items-end gap-2.5 w-full xl:w-auto">
            {/* Filters Row */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-white/95 border border-slate-200/90 rounded-xl px-3 py-1.5 shadow-2xs">
                <Filter className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <select
                  value={selectedWarehouseId}
                  onChange={(e) => setSelectedWarehouseId(e.target.value)}
                  aria-label="Filter dashboard by warehouse"
                  className="bg-transparent text-xs font-bold text-slate-700 outline-none cursor-pointer pr-1"
                >
                  <option value="all">All Warehouses ({warehouses.length})</option>
                  {warehouses.map((wh) => (
                    <option key={wh.id} value={wh.id}>
                      {wh.code} — {wh.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-flex items-center bg-white/95 border border-slate-200/90 p-0.5 rounded-xl text-[11px] font-bold shadow-2xs">
                {[
                  { id: "all", label: "All Time" },
                  { id: "90d", label: "90D" },
                  { id: "30d", label: "30D" }
                ].map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setTimeRange(r.id)}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      timeRange === r.id
                        ? "bg-blue-600 text-white shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleExportSnapshot}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 border border-slate-200/90 text-slate-700 hover:bg-white hover:border-blue-300 text-xs font-bold transition shadow-2xs cursor-pointer"
                title="Export Telemetry Snapshot CSV"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                <span>Export CSV</span>
              </button>

              <button
                type="button"
                onClick={() => loadData(false)}
                className="p-2 rounded-xl bg-white/95 border border-slate-200/90 text-slate-600 hover:bg-white hover:text-blue-600 transition cursor-pointer shadow-2xs"
                title="Refresh Dashboard Data"
                aria-label="Refresh Dashboard Data"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin text-blue-600" : ""}`} />
              </button>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/inventory/purchase-orders"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New PO</span>
              </Link>

              <Link
                to="/inventory/grn"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shadow-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Receive GRN</span>
              </Link>

              <Link
                to="/inventory/bom/create"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold transition shadow-xs"
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>Create BOM</span>
              </Link>

              <Link
                to="/inventory/stock-summary"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold transition shadow-2xs"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Stock Summary</span>
              </Link>
            </div>
          </div>
        </div>
      </MotionDiv>

      {/* ── 4 PRIMARY METRIC CARDS ── */}
      <MotionDiv variants={cardVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Stock Valuation */}
        <MotionDiv
          whileHover={{ y: -4 }}
          onClick={() => navigate("/inventory/reports/valuation")}
          className="bg-gradient-to-br from-blue-600 via-indigo-600 to-indigo-700 text-white p-5 rounded-2xl shadow-md hover:shadow-xl transition-all cursor-pointer relative overflow-hidden group"
        >
          <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/15 group-hover:scale-125 transition-transform duration-500" />
          <div className="absolute right-6 -bottom-10 w-24 h-24 rounded-full bg-white/10 pointer-events-none" />
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-100">
                Total Stock Valuation
              </span>
              <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <IndianRupee className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="mt-3.5">
              <h2 className="text-3xl font-black tracking-tight">
                <AnimatedINR value={telemetry.totalValuation} />
              </h2>
              <p className="text-xs text-blue-100/90 mt-1 truncate">
                {selectedWarehouse
                  ? `${selectedWarehouse.code} • ${pluralize(telemetry.totalUnits, "Unit", "Units")}`
                  : `Across ${pluralize(telemetry.totalWarehouses, "Warehouse", "Warehouses")} • ${pluralize(telemetry.totalUnits, "Unit", "Units")}`}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-white/20 flex items-center justify-between text-[11px] text-blue-100">
              <span>Active SKUs: {telemetry.totalItemsTracked}</span>
              <span className="underline font-bold group-hover:text-white">Valuation Report →</span>
            </div>
          </div>
        </MotionDiv>

        {/* Card 2: Stock Health & Shortages */}
        <MotionDiv
          whileHover={{ y: -4 }}
          onClick={() => navigate("/inventory/reports/low-stock")}
          className="bg-white p-5 rounded-2xl border border-amber-200/90 shadow-xs hover:shadow-md hover:border-amber-300 transition-all cursor-pointer group relative overflow-hidden"
        >
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-amber-100/60 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
              Reorder & Low Stock
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 border border-amber-200/70 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3.5">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center flex-wrap gap-2">
              <span>
                <AnimatedInt value={telemetry.lowStockCount + telemetry.outOfStockCount} />{" "}
                {telemetry.lowStockCount + telemetry.outOfStockCount === 1 ? "Item" : "Items"}
              </span>
              {telemetry.outOfStockCount > 0 && (
                <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                  {telemetry.outOfStockCount} Out of Stock
                </span>
              )}
            </h2>
            <div className="mt-2.5 flex items-center gap-2">
              <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                  style={{ width: `${telemetry.healthPct}%` }}
                />
              </div>
              <span className="text-[11px] font-bold text-emerald-700">{telemetry.healthPct}% Healthy</span>
            </div>
          </div>
          <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-amber-700 font-semibold">{telemetry.lowStockCount} Need Reorder</span>
            <span className="text-blue-600 font-bold group-hover:underline">View Shortage List →</span>
          </div>
        </MotionDiv>

        {/* Card 3: Purchase Orders & Spend */}
        <MotionDiv
          whileHover={{ y: -4 }}
          onClick={() => navigate("/inventory/purchase-orders")}
          className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md hover:border-blue-300 transition-all cursor-pointer group relative overflow-hidden"
        >
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-blue-50 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Purchase Orders
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/60 flex items-center justify-center">
              <ShoppingCart className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3.5">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center flex-wrap gap-2">
              <span>
                <AnimatedInt value={telemetry.activePOs} /> Open {telemetry.activePOs === 1 ? "PO" : "POs"}
              </span>
              {telemetry.openPOValue > 0 && (
                <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                  {formatCompactINR(telemetry.openPOValue)}
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {pluralize(telemetry.totalGRNs, "GRN receipt", "GRN receipts")} • {telemetry.activeVendors} vendors
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">
              Total PO Spend: <strong className="text-slate-700">{formatCompactINR(telemetry.totalPOSpend)}</strong>
            </span>
            <span className="text-blue-600 font-bold group-hover:underline">Manage Orders →</span>
          </div>
        </MotionDiv>

        {/* Card 4: BOM Assembly Lines */}
        <MotionDiv
          whileHover={{ y: -4 }}
          onClick={() => navigate("/inventory/bom")}
          className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md hover:border-purple-300 transition-all cursor-pointer group relative overflow-hidden"
        >
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-purple-50 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              BOM Assembly Lines
            </span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 border border-purple-200/60 flex items-center justify-center">
              <GitBranch className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3.5">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">
              <AnimatedInt value={telemetry.totalBOMs} /> Active {telemetry.totalBOMs === 1 ? "BOM" : "BOMs"}
            </h2>
            <p className="text-xs text-slate-500 mt-1">Barrier cabinets, boom arms & Fastag kits</p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">
              {telemetry.pendingMRs > 0 ? `${telemetry.pendingMRs} Pending MRs` : "Availability Checker Ready"}
            </span>
            <span className="text-blue-600 font-bold group-hover:underline">Check Shortages →</span>
          </div>
        </MotionDiv>
      </MotionDiv>

      {/* ── 5-TILE SUPPLY CHAIN PULSE STRIP ── */}
      <MotionDiv variants={cardVariants} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {[
          {
            label: "Units On-Hand",
            value: telemetry.totalUnits.toLocaleString("en-IN"),
            sub: `${telemetry.inStockCount} SKUs healthy`,
            icon: Box,
            badge: "bg-emerald-50 text-emerald-600",
            path: "/inventory/stock-summary"
          },
          {
            label: "Material Requests",
            value: scopedRequisitions.length,
            sub: `${telemetry.pendingMRs} pending approval`,
            icon: ClipboardList,
            badge: "bg-indigo-50 text-indigo-600",
            path: "/inventory/material-requisitions"
          },
          {
            label: "Delivery Challans",
            value: scopedChallans.length,
            sub: `${formatCompactINR(telemetry.totalDispatchedVal)} dispatched`,
            icon: Truck,
            badge: "bg-sky-50 text-sky-600",
            path: "/inventory/delivery-challan"
          },
          {
            label: "Stock Transfers",
            value: scopedMtns.length,
            sub: "Inter-warehouse MTN",
            icon: ArrowLeftRight,
            badge: "bg-violet-50 text-violet-600",
            path: "/inventory/mtn"
          },
          {
            label: "Returns & Audits",
            value: scopedReturns.length + scopedAdjustments.length,
            sub: `${scopedReturns.length} returns • ${scopedAdjustments.length} audits`,
            icon: RotateCcw,
            badge: "bg-amber-50 text-amber-600",
            path: "/inventory/stock-adjustment"
          }
        ].map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.label}
              type="button"
              onClick={() => navigate(tile.path)}
              className="text-left bg-white p-3.5 rounded-xl border border-slate-200/80 hover:border-blue-300 hover:shadow-xs transition-all flex items-center gap-3 cursor-pointer group"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tile.badge}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-lg font-black text-slate-900 leading-tight">{tile.value}</div>
                <div className="text-[11px] font-bold text-slate-700 truncate group-hover:text-blue-600">
                  {tile.label}
                </div>
                <div className="text-[10px] text-slate-400 truncate">{tile.sub}</div>
              </div>
            </button>
          );
        })}
      </MotionDiv>

      {/* ── CHARTS ROW 1: CATEGORY ANALYTICS BAR + HEALTH / ABC DONUT ── */}
      <MotionDiv variants={cardVariants} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Category Valuation / Units / SKU Bar Chart */}
        <div className="lg:col-span-8 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-600" />
                <span>Category Wise Stock</span>
              </h2>
              <p className="text-xs text-slate-500">
                {categoryMetric === "valuation"
                  ? "Total stock value by category"
                  : categoryMetric === "units"
                  ? "Total stock quantity by category"
                  : "Total products by category"}
              </p>
            </div>
            <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold self-start sm:self-auto">
              {[
                { id: "valuation", label: "Value (₹)" },
                { id: "units", label: "Qty" },
                { id: "skus", label: "Items" }
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCategoryMetric(m.id)}
                  className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                    categoryMetric === m.id
                      ? "bg-white text-blue-700 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            {categoryChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} margin={{ top: 10, right: 12, left: 0, bottom: 6 }}>
                  <defs>
                    <linearGradient id="invAdvCatGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563eb" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0.75} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="category"
                    tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => truncateLabel(v, 14)}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) =>
                      categoryMetric === "valuation"
                        ? v >= 1000
                          ? `₹${(v / 1000).toFixed(0)}k`
                          : `₹${v}`
                        : v
                    }
                  />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    content={
                      <DashboardTooltip
                        valueFormatter={(val) =>
                          categoryMetric === "valuation"
                            ? formatFullINR(val)
                            : categoryMetric === "units"
                            ? pluralize(val, "Unit", "Units")
                            : pluralize(val, "SKU", "SKUs")
                        }
                      />
                    }
                  />
                  <Bar
                    dataKey={categoryMetric}
                    name={
                      categoryMetric === "valuation"
                        ? "Stock Value"
                        : categoryMetric === "units"
                        ? "Stock Qty"
                        : "Total Items"
                    }
                    fill="url(#invAdvCatGrad)"
                    radius={[10, 10, 0, 0]}
                    maxBarSize={54}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                <Box className="w-8 h-8 mb-2 text-slate-300" />
                <span>No category stock data available yet.</span>
              </div>
            )}
          </div>
        </div>

        {/* Stock Health / ABC Value Donut */}
        <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <PieChartIcon className="w-4 h-4 text-emerald-600" />
                <span>{donutMode === "health" ? "Stock Status" : "Value Wise Items"}</span>
              </h2>
              <p className="text-xs text-slate-500">
                {donutMode === "health"
                  ? "In stock, low stock & out of stock items"
                  : "High, medium & low value items"}
              </p>
            </div>
            <div className="inline-flex bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold shrink-0">
              <button
                type="button"
                onClick={() => setDonutMode("health")}
                className={`px-2 py-1 rounded-md cursor-pointer transition ${
                  donutMode === "health" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                }`}
              >
                Status
              </button>
              <button
                type="button"
                onClick={() => setDonutMode("abc")}
                className={`px-2 py-1 rounded-md cursor-pointer transition ${
                  donutMode === "abc" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                }`}
              >
                Value
              </button>
            </div>
          </div>

          <div className="relative h-48 flex items-center justify-center">
            {donutData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={3}
                      strokeWidth={0}
                      dataKey="value"
                    >
                      {donutData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={
                        <DashboardTooltip
                          valueFormatter={(v, entry) =>
                            donutMode === "abc" && entry?.payload?.valuation != null
                              ? `${pluralize(v, "SKU", "SKUs")} (${formatCompactINR(entry.payload.valuation)})`
                              : pluralize(v, "SKU", "SKUs")
                          }
                        />
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-black text-slate-900">{telemetry.totalItemsTracked}</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {donutMode === "health" ? `${telemetry.healthPct}% OK` : "Total Items"}
                  </span>
                </div>
              </>
            ) : (
              <div className="text-xs text-slate-400">No SKUs tracked yet</div>
            )}
          </div>

          {donutMode === "health" ? (
            <div className="grid grid-cols-3 gap-2 mt-2">
              {[
                { label: "In Stock", val: telemetry.inStockCount, color: HEALTH_COLORS.inStock, bg: "bg-emerald-50" },
                { label: "Low Stock", val: telemetry.lowStockCount, color: HEALTH_COLORS.lowStock, bg: "bg-amber-50" },
                { label: "Out", val: telemetry.outOfStockCount, color: HEALTH_COLORS.outOfStock, bg: "bg-rose-50" }
              ].map((item) => (
                <div
                  key={item.label}
                  onClick={() =>
                    navigate(item.label === "In Stock" ? "/inventory/stock-summary" : "/inventory/reports/low-stock")
                  }
                  className={`${item.bg} p-2.5 rounded-xl text-center cursor-pointer hover:opacity-90 transition`}
                >
                  <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold text-slate-600 uppercase">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                    <span>{item.label}</span>
                  </div>
                  <div className="text-base font-black text-slate-900 mt-0.5">{item.val}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 mt-2">
              {abcAnalysis.summary.map((tier) => (
                <div key={tier.tier} className="bg-slate-50 border border-slate-100 p-2 rounded-xl text-center">
                  <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-slate-600 uppercase">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: tier.fill }} />
                    <span>{tier.name}</span>
                  </div>
                  <div className="text-sm font-black text-slate-900 mt-0.5">{tier.value}</div>
                  <div className="text-[10px] font-semibold text-slate-500">{formatCompactINR(tier.valuation)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </MotionDiv>

      {/* ── CHARTS ROW 2: SUPPLY CHAIN FLOW + WAREHOUSE VALUATION ── */}
      <MotionDiv variants={cardVariants} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Inbound vs Outbound Flow */}
        <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-600" />
                <span>Purchase vs Dispatch Trend</span>
              </h2>
              <p className="text-xs text-slate-500">Stock received (PO & GRN) vs stock sent out (DC & MTN)</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setFlowMetric("value")}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition ${
                    flowMetric === "value" ? "bg-white text-blue-700 shadow-2xs" : "text-slate-500"
                  }`}
                >
                  Amount (₹)
                </button>
                <button
                  type="button"
                  onClick={() => setFlowMetric("docs")}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition ${
                    flowMetric === "docs" ? "bg-white text-blue-700 shadow-2xs" : "text-slate-500"
                  }`}
                >
                  Count
                </button>
              </div>
            </div>
          </div>

          <div className="h-60 w-full">
            {movementTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={movementTrendData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="invFlowIn" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) =>
                      flowMetric === "value" ? (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`) : v
                    }
                  />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    content={
                      <DashboardTooltip
                        valueFormatter={(val) =>
                          flowMetric === "value" ? formatFullINR(val) : pluralize(val, "Doc", "Docs")
                        }
                      />
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey={flowMetric === "value" ? "inbound" : "inboundDocs"}
                    stroke="none"
                    fill="url(#invFlowIn)"
                    tooltipType="none"
                  />
                  <Bar
                    dataKey={flowMetric === "value" ? "inbound" : "inboundDocs"}
                    name="Received (PO + GRN)"
                    fill="#2563eb"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={32}
                  />
                  <Bar
                    dataKey={flowMetric === "value" ? "outbound" : "outboundDocs"}
                    name="Sent Out (DC + MTN)"
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={32}
                  />
                  <Line
                    type="monotone"
                    dataKey={flowMetric === "value" ? "inbound" : "inboundDocs"}
                    name="Inbound Trend"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    dot={{ r: 3.5, fill: "#4f46e5" }}
                    tooltipType="none"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                <TrendingUp className="w-8 h-8 mb-2 text-slate-300" />
                <span>No procurement or dispatch transactions in this period.</span>
              </div>
            )}
          </div>
        </div>

        {/* Warehouse Valuation / Units Comparison */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Warehouse className="w-4 h-4 text-sky-600" />
                <span>Warehouse Wise Stock</span>
              </h2>
              <p className="text-xs text-slate-500">
                {warehouseChartMetric === "totalValue" ? "Stock value in each warehouse" : "Stock quantity in each warehouse"}
              </p>
            </div>
            <div className="inline-flex bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold shrink-0">
              <button
                type="button"
                onClick={() => setWarehouseChartMetric("totalValue")}
                className={`px-2 py-1 rounded-md cursor-pointer transition ${
                  warehouseChartMetric === "totalValue" ? "bg-white text-blue-700 shadow-2xs" : "text-slate-500"
                }`}
              >
                Value (₹)
              </button>
              <button
                type="button"
                onClick={() => setWarehouseChartMetric("totalUnits")}
                className={`px-2 py-1 rounded-md cursor-pointer transition ${
                  warehouseChartMetric === "totalUnits" ? "bg-white text-blue-700 shadow-2xs" : "text-slate-500"
                }`}
              >
                Qty
              </button>
            </div>
          </div>

          <div className="h-60 w-full">
            {warehouseSummaryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={warehouseSummaryData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) =>
                      warehouseChartMetric === "totalValue" ? (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`) : v
                    }
                  />
                  <YAxis
                    type="category"
                    dataKey="shortLabel"
                    width={88}
                    tick={{ fontSize: 11, fill: "#334155", fontWeight: 700 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    content={
                      <DashboardTooltip
                        valueFormatter={(val) =>
                          warehouseChartMetric === "totalValue"
                            ? formatFullINR(val)
                            : pluralize(val, "Unit", "Units")
                        }
                      />
                    }
                  />
                  <Bar
                    dataKey={warehouseChartMetric}
                    name={warehouseChartMetric === "totalValue" ? "Stock Valuation" : "Total Units"}
                    radius={[0, 8, 8, 0]}
                    maxBarSize={28}
                  >
                    {warehouseSummaryData.map((_, idx) => (
                      <Cell key={idx} fill={PALETTE[idx % PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                <Warehouse className="w-8 h-8 mb-2 text-slate-300" />
                <span>No warehouses configured yet.</span>
              </div>
            )}
          </div>
        </div>
      </MotionDiv>

      {/* ── CHARTS ROW 3: SAFETY STOCK VS ON-HAND + COST VS SELLING POTENTIAL ── */}
      <MotionDiv variants={cardVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart 5: Available Stock vs Min Safety Threshold */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span>Stock vs Minimum Level</span>
              </h2>
              <p className="text-xs text-slate-500">Current stock compared with minimum required stock</p>
            </div>
            <div className="flex items-center gap-2.5 text-[10px] font-bold text-slate-600">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                OK
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                Low / Out
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-0.5 bg-amber-600" />
                Min Required
              </span>
            </div>
          </div>

          <div className="h-60 w-full">
            {safetyComparisonData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={safetyComparisonData} margin={{ top: 10, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="shortSku"
                    tick={{ fontSize: 10, fill: "#64748b", fontWeight: 600 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={false} />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    content={<DashboardTooltip valueFormatter={(val) => pluralize(val, "Unit", "Units")} />}
                  />
                  <Bar dataKey="available" name="Current Stock" radius={[6, 6, 0, 0]} maxBarSize={36}>
                    {safetyComparisonData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                  <Line
                    type="monotone"
                    dataKey="minSafety"
                    name="Min Required"
                    stroke="#d97706"
                    strokeWidth={2.5}
                    strokeDasharray="4 4"
                    dot={{ r: 3.5, fill: "#d97706" }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                <Box className="w-8 h-8 mb-2 text-slate-300" />
                <span>No SKU stock threshold data available.</span>
              </div>
            )}
          </div>
        </div>

        {/* Chart 6: Cost Value vs Selling Potential by Category */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-emerald-600" />
                <span>Purchase Cost vs Selling Value</span>
              </h2>
              <p className="text-xs text-slate-500">Cost price value vs selling price value by category</p>
            </div>
            <div className="flex items-center gap-3 text-[10px] font-bold text-slate-600">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                Purchase Cost
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Selling Value
              </span>
            </div>
          </div>

          <div className="h-60 w-full">
            {categoryChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="category"
                    tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => truncateLabel(v, 14)}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                  />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    content={<DashboardTooltip valueFormatter={(val) => formatFullINR(val)} />}
                  />
                  <Bar dataKey="valuation" name="Purchase Cost" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={30} />
                  <Bar dataKey="sellingValue" name="Selling Value" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={30} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                <IndianRupee className="w-8 h-8 mb-2 text-slate-300" />
                <span>No valued inventory items available yet.</span>
              </div>
            )}
          </div>
        </div>
      </MotionDiv>

      {/* ── CHARTS ROW 4: STOCK LEDGER MOVEMENT + ACTIVITY MIX / VENDOR SPEND ── */}
      <MotionDiv variants={cardVariants} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Chart 7: Stock Ledger Movement (Opening / Receipt / Sent / Closing) */}
        <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-violet-600" />
                <span>Stock In & Out Summary</span>
              </h2>
              <p className="text-xs text-slate-500">Opening, received, sent out & closing stock by product</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-bold text-slate-600">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-slate-400" />
                Opening
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Received
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                Sent Out
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-blue-600" />
                Closing
              </span>
            </div>
          </div>

          <div className="h-60 w-full">
            {stockMovementChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stockMovementChartData} margin={{ top: 10, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="sku"
                    tick={{ fontSize: 10, fill: "#64748b", fontWeight: 600 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={false} />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    content={<DashboardTooltip valueFormatter={(val) => pluralize(val, "Unit", "Units")} />}
                  />
                  <Bar dataKey="opening" name="Opening" fill="#94a3b8" radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="receipt" name="Received" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="sent" name="Sent Out" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="closing" name="Closing" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                <Layers className="w-8 h-8 mb-2 text-slate-300" />
                <span>No stock ledger movement records yet.</span>
              </div>
            )}
          </div>
        </div>

        {/* Chart 8: Document Activity Mix / Vendor Spend Bar */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <PieChartIcon className="w-4 h-4 text-blue-600" />
                <span>{mixChartMode === "activity" ? "Orders & Activity Summary" : "Vendor Wise Purchase"}</span>
              </h2>
              <p className="text-xs text-slate-500">
                {mixChartMode === "activity"
                  ? "Total entries in each inventory section"
                  : "Total purchase amount by vendor"}
              </p>
            </div>
            <div className="inline-flex bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold shrink-0">
              <button
                type="button"
                onClick={() => setMixChartMode("activity")}
                className={`px-2 py-1 rounded-md cursor-pointer transition ${
                  mixChartMode === "activity" ? "bg-white text-blue-700 shadow-2xs" : "text-slate-500"
                }`}
              >
                Entries
              </button>
              <button
                type="button"
                onClick={() => setMixChartMode("vendors")}
                className={`px-2 py-1 rounded-md cursor-pointer transition ${
                  mixChartMode === "vendors" ? "bg-white text-blue-700 shadow-2xs" : "text-slate-500"
                }`}
              >
                Vendors
              </button>
            </div>
          </div>

          <div className="h-60 w-full">
            {mixChartMode === "activity" ? (
              documentMixData.length > 0 ? (
                <div className="h-full flex flex-col sm:flex-row items-center gap-3">
                  <div className="relative w-full sm:w-1/2 h-48 sm:h-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={documentMixData}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={72}
                          paddingAngle={3}
                          strokeWidth={0}
                          dataKey="value"
                        >
                          {documentMixData.map((entry, idx) => (
                            <Cell key={idx} fill={entry.fill} />
                          ))}
                        </Pie>
                        <Tooltip content={<DashboardTooltip valueFormatter={(val) => pluralize(val, "Doc", "Docs")} />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-xl font-black text-slate-900">
                        {documentMixData.reduce((s, d) => s + d.value, 0)}
                      </span>
                      <span className="text-[9px] font-bold uppercase text-slate-400">Docs</span>
                    </div>
                  </div>
                  <div className="w-full sm:w-1/2 space-y-1.5">
                    {documentMixData.map((d) => (
                      <div
                        key={d.name}
                        className="flex items-center justify-between text-[11px] bg-slate-50 px-2.5 py-1.5 rounded-lg"
                      >
                        <span className="flex items-center gap-1.5 text-slate-700 font-semibold truncate">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: d.fill }} />
                          <span className="truncate">{d.name}</span>
                        </span>
                        <span className="font-black text-slate-900 ml-2">{d.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No ERP activity documents recorded yet.
                </div>
              )
            ) : topVendors.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topVendors} layout="vertical" margin={{ top: 4, right: 20, left: 6, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={96}
                    tick={{ fontSize: 10, fill: "#334155", fontWeight: 700 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => truncateLabel(v, 14)}
                  />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    content={<DashboardTooltip valueFormatter={(val) => formatFullINR(val)} />}
                  />
                  <Bar dataKey="spend" name="Total PO Spend" radius={[0, 8, 8, 0]} maxBarSize={26}>
                    {topVendors.map((_, idx) => (
                      <Cell key={idx} fill={PALETTE[idx % PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No vendor spend recorded yet.
              </div>
            )}
          </div>
        </div>
      </MotionDiv>

      {/* ── WAREHOUSE STORAGE POSITIONS ── */}
      <MotionDiv variants={cardVariants} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Warehouse Storage Positions</h2>
            <p className="text-xs text-slate-500">
              Material distribution across centers — click any warehouse card to filter telemetry
            </p>
          </div>
          <div className="flex items-center gap-3">
            {selectedWarehouseId !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedWarehouseId("all")}
                className="text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-lg transition cursor-pointer"
              >
                Show All Warehouses
              </button>
            )}
            <Link
              to="/inventory/warehouses"
              className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1"
            >
              <span>All Warehouses</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {warehouseSummaryData.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 text-slate-400 text-xs">
            No warehouses found.{" "}
            <Link to="/inventory/warehouses" className="text-blue-600 font-bold hover:underline">
              Add your first warehouse →
            </Link>
          </div>
        ) : (
          <div className={`grid ${warehouseGridCols} gap-4`}>
            {warehouseSummaryData.map((wh) => {
              const isSelected = String(selectedWarehouseId) === String(wh.id);
              return (
                <div
                  key={wh.id}
                  onClick={() =>
                    setSelectedWarehouseId((prev) => (String(prev) === String(wh.id) ? "all" : String(wh.id)))
                  }
                  className={`p-4 rounded-xl border transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? "border-blue-500 bg-blue-50/40 ring-2 ring-blue-100 shadow-xs"
                      : "border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-blue-300 hover:shadow-xs"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                      {wh.code}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {wh.isPrimary && (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                          Primary Plant
                        </span>
                      )}
                      {isSelected && (
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">
                          Active Filter
                        </span>
                      )}
                    </div>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 truncate" title={wh.name}>
                    {wh.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {[wh.city, wh.state].filter(Boolean).join(", ") || "Location not specified"}
                  </p>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500 mb-1">
                      <span>{pluralize(wh.skuCount, "Active SKU", "Active SKUs")}</span>
                      <span>{wh.sharePct}% share</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-500"
                        style={{ width: `${Math.max(wh.totalUnits > 0 ? 4 : 0, wh.sharePct)}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-200/70 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Stock</span>
                      <span className="font-extrabold text-slate-800">{pluralize(wh.totalUnits, "Unit", "Units")}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Valuation</span>
                      <span className="font-extrabold text-blue-700">{formatCompactINR(wh.totalValue)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </MotionDiv>

      {/* ── ROW 3: PO PIPELINE + TOP VENDORS / BOM READINESS + TOP SKUS ── */}
      <MotionDiv variants={cardVariants} className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 1. Purchase Order Pipeline */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <PackageCheck className="w-4 h-4 text-blue-600" />
                <span>Purchase Order Status</span>
              </h2>
              <p className="text-xs text-slate-500">Orders by current stage</p>
            </div>
            <Link to="/inventory/purchase-orders" className="text-xs font-bold text-blue-600 hover:underline">
              View All →
            </Link>
          </div>

          <div className="space-y-3 flex-1">
            {poPipeline.map((stage) => (
              <div key={stage.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: stage.color }} />
                    {stage.label}
                  </span>
                  <span className="text-slate-500 font-semibold">
                    <strong className="text-slate-900">{stage.count}</strong> • {formatCompactINR(stage.value)}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${stage.bg} transition-all duration-500`}
                    style={{ width: `${stage.count > 0 ? Math.max(6, stage.pct) : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Top Vendors / BOM Readiness Switcher */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                {opsPanelTab === "vendors" ? (
                  <Building2 className="w-4 h-4 text-indigo-600" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                )}
                <span>{opsPanelTab === "vendors" ? "Top Vendors" : "BOM Stock Check"}</span>
              </h2>
              <p className="text-xs text-slate-500">
                {opsPanelTab === "vendors" ? "Vendors by total purchase amount" : "Ready-to-assemble stock check"}
              </p>
            </div>
            <div className="inline-flex bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold shrink-0">
              <button
                type="button"
                onClick={() => setOpsPanelTab("vendors")}
                className={`px-2 py-1 rounded-md cursor-pointer transition ${
                  opsPanelTab === "vendors" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                }`}
              >
                Vendors
              </button>
              <button
                type="button"
                onClick={() => setOpsPanelTab("bom")}
                className={`px-2 py-1 rounded-md cursor-pointer transition ${
                  opsPanelTab === "bom" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                }`}
              >
                BOMs
              </button>
            </div>
          </div>

          {opsPanelTab === "vendors" ? (
            topVendors.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-8 text-center text-xs text-slate-400">
                <Building2 className="w-7 h-7 mb-2 text-slate-300" />
                <span>No vendor PO spend recorded yet.</span>
                <Link to="/inventory/vendors" className="text-blue-600 font-bold hover:underline mt-1">
                  Manage Vendors →
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5 flex-1">
                {topVendors.map((v, idx) => (
                  <div
                    key={v.id}
                    onClick={() => navigate("/inventory/reports/vendor-purchase-history")}
                    className="p-2.5 rounded-xl bg-slate-50/70 hover:bg-indigo-50/50 border border-slate-100 transition cursor-pointer flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-indigo-100 text-indigo-700 font-black text-[10px] flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">{v.name}</div>
                        <div className="text-[10px] text-slate-500">
                          {pluralize(v.poCount, "PO", "POs")} • ★ {Number(v.rating || 4.5).toFixed(1)}
                        </div>
                      </div>
                    </div>
                    <div className="font-black text-slate-900 shrink-0">{formatCompactINR(v.spend)}</div>
                  </div>
                ))}
              </div>
            )
          ) : bomReadinessList.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center text-xs text-slate-400">
              <GitBranch className="w-7 h-7 mb-2 text-slate-300" />
              <span>No active BOM assemblies configured yet.</span>
              <Link to="/inventory/bom/create" className="text-violet-600 font-bold hover:underline mt-1">
                + Create First BOM →
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5 flex-1">
              {bomReadinessList.map((bom) => (
                <div
                  key={bom.bomId}
                  onClick={() => navigate("/inventory/bom")}
                  className="p-2.5 rounded-xl bg-slate-50/70 hover:bg-purple-50/50 border border-slate-100 transition cursor-pointer text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 truncate">{bom.bomName}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                        bom.canAssemble ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {bom.readinessScore}% Ready
                    </span>
                  </div>
                  <div className="mt-1.5 w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${bom.canAssemble ? "bg-emerald-500" : "bg-amber-500"}`}
                      style={{ width: `${bom.readinessScore}%` }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
                    <span>Max Build: {bom.maxAssemblableUnits} units</span>
                    <span>{bom.shortageCount} shortages</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3. Top High-Value SKUs with ABC Badges */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-600" />
                <span>Top Value Products</span>
              </h2>
              <p className="text-xs text-slate-500">Highest value items in stock</p>
            </div>
            <Link to="/inventory/stock-summary" className="text-xs font-bold text-blue-600 hover:underline">
              Ledger →
            </Link>
          </div>

          {topValuedSkus.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-8 text-xs text-slate-400">
              No valued stock on hand in the selected scope.
            </div>
          ) : (
            <div className="space-y-2.5 flex-1">
              {topValuedSkus.map((sku) => {
                const maxVal = topValuedSkus[0]?.valuation || 1;
                const barPct = Math.round((sku.valuation / maxVal) * 100);
                return (
                  <div
                    key={sku.id}
                    onClick={() => navigate("/inventory/stock-summary")}
                    className="p-2.5 rounded-xl bg-slate-50/70 hover:bg-blue-50/50 border border-slate-100 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0 flex items-center gap-2">
                        <span
                          className="w-5 h-5 rounded-md font-black text-[10px] flex items-center justify-center shrink-0 text-white"
                          style={{ backgroundColor: ABC_COLORS[sku.abcTier] || "#2563eb" }}
                          title={`ABC Class ${sku.abcTier}`}
                        >
                          {sku.abcTier}
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">{sku.name}</div>
                          <div className="text-[10px] text-slate-500 font-mono truncate">
                            {sku.sku} • {sku.category || "General"}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-black text-slate-900">{formatFullINR(sku.valuation)}</div>
                        <div className="text-[10px] font-semibold text-slate-500">
                          {sku.qty} {sku.uom}
                        </div>
                      </div>
                    </div>
                    <div className="w-full h-1 rounded-full bg-slate-200/70 overflow-hidden mt-2">
                      <div className="h-full rounded-full bg-blue-600" style={{ width: `${barPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </MotionDiv>

      {/* ── OPERATIONAL WORKFLOW TABS & SEARCHABLE TABLES ── */}
      <MotionDiv
        variants={cardVariants}
        className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 px-5 pt-3 border-b border-slate-200/80">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {[
              { id: "low_stock", label: `Low Stock Alerts (${lowStockItems.length})`, icon: AlertTriangle },
              { id: "open_pos", label: `Open POs (${openPOsList.length})`, icon: ShoppingCart },
              { id: "grn", label: `Recent GRNs (${scopedGrns.length})`, icon: CheckCircle2 },
              { id: "requisitions", label: `Material Requests (${scopedRequisitions.length})`, icon: ClipboardList },
              { id: "dispatches", label: `Delivery Challans (${scopedChallans.length})`, icon: Truck },
              { id: "mtn", label: `Stock Transfers (${scopedMtns.length})`, icon: ArrowLeftRight }
            ].map((tab) => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2.5 border-b-2 text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    active
                      ? "border-blue-600 text-blue-600"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="pb-2 md:pb-1.5">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 w-full md:w-64 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100 transition">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Filter active table..."
                className="bg-transparent text-xs text-slate-700 outline-none w-full placeholder:text-slate-400"
              />
            </div>
          </div>
        </div>

        <div className="p-4 overflow-x-auto">
          {activeTab === "low_stock" && (
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="p-3">SKU</th>
                  <th className="p-3">Product Name</th>
                  <th className="p-3">Category</th>
                  <th className="p-3 text-center">Available</th>
                  <th className="p-3 text-center">Min Safety</th>
                  <th className="p-3 text-center">Shortfall</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLowStock.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400 font-semibold">
                      {q
                        ? "No low-stock items match your search."
                        : "All inventory items are adequately stocked above safety threshold."}
                    </td>
                  </tr>
                ) : (
                  filteredLowStock.map((item) => {
                    const isOut = item.available <= 0;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3 font-mono font-bold text-slate-800">{item.sku}</td>
                        <td className="p-3 font-semibold text-slate-900">{item.name}</td>
                        <td className="p-3 text-slate-500">{item.category || "—"}</td>
                        <td className="p-3 text-center font-bold text-slate-900">
                          {item.available} {item.uom}
                        </td>
                        <td className="p-3 text-center font-bold text-slate-500">
                          {item.minStock} {item.uom}
                        </td>
                        <td className="p-3 text-center font-bold text-rose-600">
                          -{item.deficit} {item.uom}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              isOut ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {isOut ? "Out of Stock" : "Low Stock"}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <Link
                            to="/inventory/purchase-orders"
                            className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white font-bold transition text-[11px]"
                          >
                            + Raise PO
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}

          {activeTab === "open_pos" && (
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="p-3">PO Number</th>
                  <th className="p-3">Vendor</th>
                  <th className="p-3">Target Warehouse</th>
                  <th className="p-3">Order Date</th>
                  <th className="p-3 text-right">Total Value</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOpenPOs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 font-semibold">
                      No open purchase orders found.{" "}
                      <Link to="/inventory/purchase-orders" className="text-blue-600 font-bold hover:underline">
                        Create a PO →
                      </Link>
                    </td>
                  </tr>
                ) : (
                  filteredOpenPOs.map((po) => (
                    <tr key={po.id} className="hover:bg-slate-50 transition">
                      <td className="p-3 font-mono font-bold text-blue-700">{po.poNumber}</td>
                      <td className="p-3 font-semibold text-slate-800">{po.vendorName || "—"}</td>
                      <td className="p-3 text-slate-600">{po.warehouseName || "—"}</td>
                      <td className="p-3 text-slate-500">{po.orderDate || "—"}</td>
                      <td className="p-3 text-right font-bold text-slate-900">{formatFullINR(po.total)}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                          {po.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === "grn" && (
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="p-3">GRN No.</th>
                  <th className="p-3">PO Reference</th>
                  <th className="p-3">Vendor</th>
                  <th className="p-3">Warehouse Received</th>
                  <th className="p-3">Received Date</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredGrns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 font-semibold">
                      No GRN receipts recorded yet.{" "}
                      <Link to="/inventory/grn" className="text-blue-600 font-bold hover:underline">
                        Record a GRN →
                      </Link>
                    </td>
                  </tr>
                ) : (
                  filteredGrns.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-50 transition">
                      <td className="p-3 font-mono font-bold text-blue-700">{g.grnNumber}</td>
                      <td className="p-3 font-mono text-slate-600">{g.poNumber || "Direct GRN"}</td>
                      <td className="p-3 font-semibold text-slate-800">{g.vendorName || "—"}</td>
                      <td className="p-3 text-slate-600">{g.warehouseName || "—"}</td>
                      <td className="p-3 text-slate-500">{g.receivedDate || "—"}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          {g.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === "requisitions" && (
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="p-3">MR No.</th>
                  <th className="p-3">Requested By</th>
                  <th className="p-3">Department / Project Site</th>
                  <th className="p-3">Required Date</th>
                  <th className="p-3">Priority</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReqs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 font-semibold">
                      No material requests found.{" "}
                      <Link to="/inventory/material-requisitions" className="text-blue-600 font-bold hover:underline">
                        + Create Material Request →
                      </Link>
                    </td>
                  </tr>
                ) : (
                  filteredReqs.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50 transition">
                      <td className="p-3 font-mono font-bold text-indigo-700">{r.mrNumber}</td>
                      <td className="p-3 font-semibold text-slate-800">{r.requestedBy}</td>
                      <td className="p-3 text-slate-600">{r.departmentProject || "—"}</td>
                      <td className="p-3 text-slate-500">{r.requiredDate || "—"}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                            r.priority === "Urgent"
                              ? "bg-red-100 text-red-700"
                              : r.priority === "High"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {r.priority}
                        </span>
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            r.status === "Approved" || r.status === "Fulfilled"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === "dispatches" && (
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="p-3">DC Number</th>
                  <th className="p-3">Customer / Project</th>
                  <th className="p-3">Site Location</th>
                  <th className="p-3">Dispatch Date</th>
                  <th className="p-3">Vehicle No.</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredChallans.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 font-semibold">
                      No delivery challans recorded yet.{" "}
                      <Link to="/inventory/delivery-challan" className="text-blue-600 font-bold hover:underline">
                        + Create Delivery Challan →
                      </Link>
                    </td>
                  </tr>
                ) : (
                  filteredChallans.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50 transition">
                      <td className="p-3 font-mono font-bold text-blue-700">{c.dcNumber}</td>
                      <td className="p-3 font-semibold text-slate-800">{c.customerName || "—"}</td>
                      <td className="p-3 text-slate-600">{c.siteName || "—"}</td>
                      <td className="p-3 text-slate-500">{c.dispatchDate || "—"}</td>
                      <td className="p-3 font-mono text-slate-600">{c.vehicleNumber || "—"}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === "mtn" && (
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="p-3">MTN Number</th>
                  <th className="p-3">Source Warehouse</th>
                  <th className="p-3">Destination / Issued To</th>
                  <th className="p-3">Date</th>
                  <th className="p-3 text-right">Value</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMtns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 font-semibold">
                      No material transfers recorded yet.{" "}
                      <Link to="/inventory/mtn" className="text-blue-600 font-bold hover:underline">
                        + Transfer Stock →
                      </Link>
                    </td>
                  </tr>
                ) : (
                  filteredMtns.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50 transition">
                      <td className="p-3 font-mono font-bold text-violet-700">{m.mtnNumber}</td>
                      <td className="p-3 font-semibold text-slate-800">{m.sourceWarehouse || "—"}</td>
                      <td className="p-3 text-slate-600">{m.destinationWarehouse || m.issuedTo || "—"}</td>
                      <td className="p-3 text-slate-500">{m.date || "—"}</td>
                      <td className="p-3 text-right font-bold text-slate-900">{formatFullINR(m.totalValue)}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-100 text-violet-800">
                          {m.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </MotionDiv>
    </MotionDiv>
  );
}
