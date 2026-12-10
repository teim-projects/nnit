import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Base from "../components/Base";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
  LineChart,
  Line,
  RadialBarChart,
  RadialBar,
  ScatterChart,
  Scatter,
  ZAxis,
  Treemap
} from "recharts";
import {
  FiRefreshCw,
  FiDownload,
  FiCalendar,
  FiTrash2,
  FiUsers,
  FiFileText,
  FiPackage,
  FiUser,
  FiDollarSign,
  FiTrendingUp,
  FiCheckCircle,
  FiSearch,
  FiPieChart,
  FiBarChart2,
  FiLayers,
  FiClock,
  FiMapPin,
  FiUserCheck,
  FiShield,
  FiKey,
  FiTag,
  FiGlobe,
  FiTarget,
  FiActivity,
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiMaximize2
} from "react-icons/fi";
import { motion, AnimatePresence } from "framer-motion";
import Swal from "sweetalert2";

const CHART_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#06b6d4", "#f97316", "#14b8a6", "#3b82f6"];

const CustomTooltip = ({ active, payload, label, unit = "" }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-slate-900/95 backdrop-blur-md text-white px-3.5 py-2.5 rounded-xl shadow-xl border border-slate-700/60 text-xs z-50">
      {label && <p className="font-bold text-slate-200 mb-1 border-b border-slate-700/60 pb-1">{label}</p>}
      {payload.map((entry, index) => (
        <div key={index} className="flex items-center gap-2 py-0.5">
          <span className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: entry.color || entry.fill || "#6366f1" }} />
          <span className="text-slate-300 font-medium">{entry.name || "Value"}:</span>
          <span className="font-extrabold text-white">
            {typeof entry.value === "number" ? entry.value.toLocaleString("en-IN") : entry.value} {unit}
          </span>
        </div>
      ))}
    </div>
  );
};

const CustomTreemapContent = (props) => {
  const { x, y, width, height, index, name, value } = props;
  if (!width || !height || width < 35 || height < 25) return null;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        style={{
          fill: CHART_COLORS[index % CHART_COLORS.length],
          stroke: "#ffffff",
          strokeWidth: 2,
          rx: 6,
          ry: 6
        }}
      />
      <text
        x={x + width / 2}
        y={y + height / 2 - 4}
        textAnchor="middle"
        fill="#ffffff"
        fontSize={11}
        fontWeight="bold"
      >
        {name}
      </text>
      <text
        x={x + width / 2}
        y={y + height / 2 + 12}
        textAnchor="middle"
        fill="rgba(255,255,255,0.85)"
        fontSize={10}
        fontWeight="medium"
      >
        {value}
      </text>
    </g>
  );
};

const REPORT_HEADER_THEMES = {
  cyan: "bg-[#00acc1]",
  blue: "bg-[#0277bd]",
  rose: "bg-[#d81b60]",
  amber: "bg-[#f59e0b]"
};

function ReportChartCard({ title, theme = "blue", badge, onExpand, children }) {
  const headerBg = REPORT_HEADER_THEMES[theme] || REPORT_HEADER_THEMES.blue;
  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col h-full">
      <div className={`${headerBg} px-4 py-2.5 flex items-center justify-between gap-3 min-h-[44px]`}>
        <h3 className="text-sm font-bold text-white tracking-wide truncate">{title}</h3>
        <div className="flex items-center gap-1.5 shrink-0">
          {badge && (
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-white/20 text-white">
              {badge}
            </span>
          )}
          {onExpand && (
            <button
              type="button"
              onClick={onExpand}
              title="Expand chart"
              className="p-1.5 rounded-md bg-white/20 hover:bg-white/30 text-white transition cursor-pointer"
            >
              <FiMaximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
      <div className="p-4 sm:p-5 flex-1">
        <div className="h-[360px] sm:h-[380px] w-full">{children}</div>
      </div>
    </div>
  );
}

export default function ReportsAnalytics() {
  const navigate = useNavigate();
  const BASE_API = import.meta.env.VITE_BASE_API_URL;
  const token = localStorage.getItem("access") || "";

  // 5 Analysis Tabs
  const [activeTab, setActiveTab] = useState("revenue"); // revenue, lead, product, segment, role_access
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedChart, setExpandedChart] = useState(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Database State
  const [dbLeads, setDbLeads] = useState([]);
  const [dbCustomers, setDbCustomers] = useState([]);
  const [dbQuotations, setDbQuotations] = useState([]);
  const [dbProducts, setDbProducts] = useState([]);
  const [dbStaff, setDbStaff] = useState([]);
  const [dbRoles, setDbRoles] = useState([]);

  // Tab-Specific Filters State
  const [filters, setFilters] = useState({
    salesperson: "All",
    product: "All",
    leadSource: "All",
    leadStatus: "All",
    category: "All",
    priceRange: "All",
    city: "All",
    customerType: "All",
    role: "All",
    accountStatus: "All",
    dateRange: "All"
  });

  // Reset page when tab or filters or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, filters, searchTerm]);

  // 1. Fetch Records from REST APIs
  const loadDatabaseRecords = async () => {
    setLoading(true);
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    const safeFetch = async (url) => {
      try {
        const res = await fetch(url, { headers });
        if (!res.ok) return [];
        const data = await res.json();
        if (Array.isArray(data)) return data;
        if (data && Array.isArray(data.results)) return data.results;
        return [];
      } catch {
        return [];
      }
    };

    try {
      const [leads, customers, quotations, products, staff, roles] = await Promise.all([
        safeFetch(`${BASE_API}/lead/lead/?page_size=1000`),
        safeFetch(`${BASE_API}/lead/customer/?page_size=1000`),
        safeFetch(`${BASE_API}/api/quotation/quotation/?page_size=1000`),
        safeFetch(`${BASE_API}/parking/products/?page_size=1000`),
        safeFetch(`${BASE_API}/auth/staff/?page_size=1000`),
        safeFetch(`${BASE_API}/auth/roles/?page_size=1000`)
      ]);

      setDbLeads(leads);
      setDbCustomers(customers);
      setDbQuotations(quotations);
      setDbProducts(products);
      setDbStaff(staff);
      setDbRoles(roles);
    } catch (err) {
      console.error("API Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDatabaseRecords();
  }, [BASE_API, token]);

  // 2. Extract Real Salespersons
  const realSalespersonsList = useMemo(() => {
    const spSet = new Set();
    dbStaff.forEach((s) => {
      const name = `${s.first_name || ""} ${s.last_name || ""}`.trim() || s.username || s.email;
      if (name) spSet.add(name);
    });
    dbQuotations.forEach((q) => {
      const sp = q.created_by_name || q.salesperson || q.sales_person_name || q.assigned_to_name;
      if (sp) spSet.add(sp);
    });
    return Array.from(spSet);
  }, [dbStaff, dbQuotations]);

  // 3. Dynamic Tab-Specific Filter Options
  const filterOptions = useMemo(() => {
    const salespersons = new Set(["All", ...realSalespersonsList]);

    const products = new Set(["All"]);
    dbProducts.forEach((p) => {
      const pName = p.product_name || p.name;
      if (pName) products.add(pName);
    });

    const leadSources = new Set(["All"]);
    dbLeads.forEach((l) => {
      if (l.lead_source) leadSources.add(l.lead_source.replace(/_/g, " ").toUpperCase());
    });

    const categories = new Set(["All"]);
    dbProducts.forEach((p) => {
      const cat = p.category || p.product_name;
      if (cat) categories.add(cat);
    });

    const cities = new Set(["All"]);
    dbCustomers.forEach((c) => {
      const city = c.city || c.address;
      if (city) cities.add(city);
    });

    const roles = new Set(["All"]);
    dbRoles.forEach((r) => {
      if (r.name) roles.add(r.name);
    });
    dbStaff.forEach((s) => {
      const rName = s.role_name || (typeof s.role === "object" ? s.role?.name : s.role);
      if (rName) roles.add(rName);
    });

    return {
      salespersons: Array.from(salespersons),
      products: Array.from(products),
      leadSources: Array.from(leadSources),
      leadStatuses: ["All", "Open", "In Process", "Closed Won", "Closed Loss"],
      categories: Array.from(categories),
      priceRanges: ["All", "Under ₹1L", "₹1L - ₹5L", "Above ₹5L"],
      cities: Array.from(cities),
      customerTypes: ["All", "Direct Clients", "Lead Conversions", "AMC Clients"],
      roles: Array.from(roles),
      accountStatuses: ["All", "Active Accounts", "Inactive Accounts"],
      dates: ["All", "Today", "This Week", "This Month", "Q1 2026", "Year 2026"]
    };
  }, [realSalespersonsList, dbProducts, dbLeads, dbCustomers, dbRoles, dbStaff]);

  // Count active non-All filters
  const activeFilterCount = useMemo(() => {
    return Object.values(filters).filter((val) => val !== "All").length;
  }, [filters]);

  const resetAllFilters = () => {
    setFilters({
      salesperson: "All",
      product: "All",
      leadSource: "All",
      leadStatus: "All",
      category: "All",
      priceRange: "All",
      city: "All",
      customerType: "All",
      role: "All",
      accountStatus: "All",
      dateRange: "All"
    });
    setSearchTerm("");
  };

  // 4. Tab-Specific Filtered Datasets
  const filteredDatasets = useMemo(() => {
    const matchesDateRange = (item) => {
      if (filters.dateRange === "All") return true;
      const rawDate = item?.created_at || item?.date || item?.updated_at;
      if (!rawDate) return true;
      const d = new Date(rawDate);
      if (isNaN(d.getTime())) return true;
      const now = new Date();
      if (filters.dateRange === "Today") {
        return d.toDateString() === now.toDateString();
      }
      if (filters.dateRange === "This Week") {
        const weekAgo = new Date(now);
        weekAgo.setDate(now.getDate() - 7);
        return d >= weekAgo;
      }
      if (filters.dateRange === "This Month") {
        return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
      }
      if (filters.dateRange === "Q1 2026") {
        return d.getFullYear() === 2026 && d.getMonth() >= 0 && d.getMonth() <= 2;
      }
      if (filters.dateRange === "Year 2026") {
        return d.getFullYear() === 2026;
      }
      return true;
    };

    let leads = dbLeads.filter((l) => {
      if (!matchesDateRange(l)) return false;
      if (filters.leadSource !== "All") {
        const src = l.lead_source ? l.lead_source.replace(/_/g, " ").toUpperCase() : "DIRECT";
        if (src !== filters.leadSource) return false;
      }
      if (filters.leadStatus !== "All") {
        const st = (l.status || "open").toLowerCase();
        const filterSt = filters.leadStatus.toLowerCase().replace(/ /g, "_");
        if (!st.includes(filterSt)) return false;
      }
      return true;
    });

    let quotations = dbQuotations.filter((q) => {
      if (!matchesDateRange(q)) return false;
      if (filters.salesperson !== "All") {
        const sp = q.created_by_name || q.salesperson || q.sales_person_name || q.assigned_to_name || "Unassigned";
        if (sp !== filters.salesperson) return false;
      }
      return true;
    });

    let products = dbProducts.filter((p) => {
      if (filters.category !== "All") {
        const cat = p.category || p.product_name || "";
        if (cat !== filters.category) return false;
      }
      if (filters.priceRange !== "All") {
        const price = parseFloat(p.price || 0);
        if (filters.priceRange === "Under ₹1L" && price >= 100000) return false;
        if (filters.priceRange === "₹1L - ₹5L" && (price < 100000 || price > 500000)) return false;
        if (filters.priceRange === "Above ₹5L" && price <= 500000) return false;
      }
      return true;
    });

    let customers = dbCustomers.filter((c) => {
      if (!matchesDateRange(c)) return false;
      if (filters.city !== "All") {
        const city = c.city || c.address || "";
        if (!city.includes(filters.city)) return false;
      }
      if (filters.customerType !== "All") {
        if (filters.customerType === "Lead Conversions" && c.is_lead_only) return false;
      }
      return true;
    });

    let staff = dbStaff.filter((s) => {
      if (filters.role !== "All") {
        const rName = s.role_name || (typeof s.role === "object" ? s.role?.name : s.role) || "";
        if (rName !== filters.role) return false;
      }
      if (filters.accountStatus !== "All") {
        if (filters.accountStatus === "Active Accounts" && s.is_active === false) return false;
        if (filters.accountStatus === "Inactive Accounts" && s.is_active !== false) return false;
      }
      return true;
    });

    return { leads, customers, quotations, products, staff };
  }, [dbLeads, dbCustomers, dbQuotations, dbProducts, dbStaff, filters]);

  // 5. Analytics Calculation
  const realAnalytics = useMemo(() => {
    const { leads, customers, quotations, products, staff } = filteredDatasets;

    const getQuotationValue = (q) => {
      if (!q) return 0;
      let val = parseFloat(q.grand_total || q.total_amount || q.subtotal || q.amount || 0);
      if (val > 0) return val;

      const versions = q.versions || [];
      const latest = versions.find((v) => v.is_active) || versions[0] || q.latest_version;
      if (latest) {
        val = parseFloat(latest.grand_total || latest.total_amount || latest.subtotal || latest.amount || 0);
        if (val > 0) return val;
      }
      return 0;
    };

    const calculatedRev = quotations.reduce((acc, q) => acc + getQuotationValue(q), 0);
    const totalRevenueSum = calculatedRev;

    const formatCurrency = (num) => {
      if (num >= 10000000) return "₹" + (num / 10000000).toFixed(2) + "Cr";
      if (num >= 100000) return "₹" + (num / 100000).toFixed(2) + "L";
      return "₹" + Math.round(num).toLocaleString("en-IN");
    };

    // Salesperson revenue (100% real quotations)
    const salespersonMap = {};
    const salespersonQuotesMap = {};
    quotations.forEach((q) => {
      const sp = q.created_by_name || q.salesperson || q.sales_person_name || q.assigned_to_name || "Unassigned";
      const val = getQuotationValue(q);
      salespersonMap[sp] = (salespersonMap[sp] || 0) + val;
      salespersonQuotesMap[sp] = (salespersonQuotesMap[sp] || 0) + 1;
    });

    let salespersonsList = Object.keys(salespersonMap).map((spName, i) => ({
      id: i + 1,
      name: spName,
      amount: salespersonMap[spName],
      quotes: salespersonQuotesMap[spName] || 0
    })).sort((a, b) => b.amount - a.amount);

    // TAB 1: REVENUE CHARTS (100% real data)
    const monMap = {};
    const monthsList = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const mName = d.toLocaleDateString("en-IN", { month: "short" });
      monthsList.push(k);
      monMap[k] = { month: mName, revenue: 0, leads: 0, leadsConverted: 0, customers: 0, customersConverted: 0 };
    }

    quotations.forEach((q) => {
      const d = new Date(q.created_at || q.date);
      if (isNaN(d.getTime())) return;
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (monMap[k]) monMap[k].revenue += getQuotationValue(q);
    });

    leads.forEach((l) => {
      const d = new Date(l.created_at || l.date);
      if (isNaN(d.getTime())) return;
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (monMap[k]) {
        monMap[k].leads += 1;
        const st = (l.status || "").toLowerCase();
        if (st.includes("win") || st === "closed") monMap[k].leadsConverted += 1;
      }
    });

    customers.forEach((c) => {
      const d = new Date(c.created_at || c.date);
      if (isNaN(d.getTime())) return;
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (monMap[k]) {
        if (c.is_lead_only) monMap[k].customers += 1;
        else monMap[k].customersConverted += 1;
      }
    });

    const monthlyTrendChart = monthsList.map((k) => ({
      ...monMap[k],
      revenue: monMap[k].revenue
    }));

    let smallDeals = 0, medDeals = 0, largeDeals = 0;
    quotations.forEach((q) => {
      const val = getQuotationValue(q);
      if (val < 100000) smallDeals++;
      else if (val <= 500000) medDeals++;
      else largeDeals++;
    });
    const dealSizeBarChart = [
      { name: "Small (<₹1L)", deals: smallDeals, fill: "#3b82f6" },
      { name: "Medium (₹1L-₹5L)", deals: medDeals, fill: "#8b5cf6" },
      { name: "Large (>₹5L)", deals: largeDeals, fill: "#10b981" }
    ];

    const salespersonHorizontalChart = salespersonsList.slice(0, 6);

    const revenueScatterChart = quotations.slice(0, 20).map((q, i) => ({
      x: getQuotationValue(q),
      y: i + 1,
      z: 100,
      name: q.quotation_number || `Quote #${i + 1}`
    }));

    // TAB 2: LEAD CHARTS (100% real data)
    const statusMap = { open: 0, closed: 0, close_win: 0, close_loss: 0, in_process: 0 };
    leads.forEach((l) => {
      const st = (l.status || "open").toLowerCase();
      if (st.includes("win") || st === "closed") statusMap.closed++;
      else if (st.includes("loss")) statusMap.close_loss++;
      else if (st.includes("process")) statusMap.in_process++;
      else statusMap.open++;
    });

    const leadStatusDonutChart = [
      { name: "Open Pipeline", value: statusMap.open, color: "#3b82f6" },
      { name: "Closed Won", value: statusMap.closed, color: "#10b981" },
      { name: "In Process", value: statusMap.in_process, color: "#f59e0b" },
      { name: "Closed Loss", value: statusMap.close_loss, color: "#ef4444" }
    ].filter((d) => d.value > 0);

    const monthlyLeadLineChart = monthlyTrendChart.map((m) => ({
      month: m.month,
      leads: m.leads,
      converted: m.leadsConverted
    }));

    const leadSourceStackedMap = {};
    leads.forEach((l) => {
      const src = l.lead_source ? l.lead_source.replace(/_/g, " ").toUpperCase() : "DIRECT";
      if (!leadSourceStackedMap[src]) leadSourceStackedMap[src] = { open: 0, closed: 0 };
      const st = (l.status || "").toLowerCase();
      if (st.includes("win") || st === "closed") leadSourceStackedMap[src].closed++;
      else leadSourceStackedMap[src].open++;
    });

    const leadSourceStackedChart = Object.keys(leadSourceStackedMap).map((src) => ({
      name: src,
      open: leadSourceStackedMap[src].open,
      closed: leadSourceStackedMap[src].closed
    }));

    const leadFunnelStageChart = [
      { stage: "1. Total Leads", count: leads.length, fill: "#3b82f6" },
      { stage: "2. Open", count: statusMap.open, fill: "#8b5cf6" },
      { stage: "3. In Process", count: statusMap.in_process, fill: "#f59e0b" },
      { stage: "4. Closed Won", count: statusMap.closed, fill: "#10b981" }
    ];

    // TAB 3: PRODUCT CHARTS (100% real data)
    const prodCategoryMap = {};
    let totalPrice = 0;
    let maxPrice = 0;
    products.forEach((p) => {
      const cat = p.category || p.product_name || "General Product";
      prodCategoryMap[cat] = (prodCategoryMap[cat] || 0) + 1;
      const price = parseFloat(p.price || 0);
      totalPrice += price;
      if (price > maxPrice) maxPrice = price;
    });

    const productCategoryTreemapChart = Object.keys(prodCategoryMap).map((cat, i) => ({
      name: cat,
      value: prodCategoryMap[cat],
      color: CHART_COLORS[i % CHART_COLORS.length]
    }));

    let under1L = 0, midPrice = 0, highPrice = 0;
    products.forEach((p) => {
      const pr = parseFloat(p.price || 0);
      if (pr < 100000) under1L++;
      else if (pr <= 500000) midPrice++;
      else highPrice++;
    });
    const productPricePieChart = [
      { name: "Economy (<₹1L)", value: under1L, color: "#06b6d4" },
      { name: "Standard (₹1L-₹5L)", value: midPrice, color: "#ec4899" },
      { name: "Premium (>₹5L)", value: highPrice, color: "#8b5cf6" }
    ].filter((d) => d.value > 0);

    const topProductsHorizontalChart = [...products]
      .sort((a, b) => parseFloat(b.price || 0) - parseFloat(a.price || 0))
      .slice(0, 8)
      .map((p, i) => ({
        name: (p.product_name || p.name || "Product").slice(0, 20),
        price: parseFloat(p.price || 0),
        color: CHART_COLORS[i % CHART_COLORS.length]
      }));

    const productCategoryColumnChart = Object.keys(prodCategoryMap).map((cat, i) => ({
      name: cat,
      count: prodCategoryMap[cat],
      fill: CHART_COLORS[i % CHART_COLORS.length]
    }));

    const avgPrice = products.length > 0 ? totalPrice / products.length : 0;

    // TAB 4: CUSTOMER SEGMENT CHARTS (100% real data)
    const monthlyCustomerMultiLineChart = monthlyTrendChart.map((m) => ({
      month: m.month,
      direct: m.customers,
      converted: m.customersConverted
    }));

    const cityMap = {};
    customers.forEach((c) => {
      const city = c.city || c.address || "Unspecified";
      cityMap[city] = (cityMap[city] || 0) + 1;
    });

    const customerRegionPieChart = Object.keys(cityMap).map((city, i) => ({
      name: city,
      value: cityMap[city],
      color: CHART_COLORS[i % CHART_COLORS.length]
    }));

    const customerCityHorizontalChart = Object.keys(cityMap)
      .sort((a, b) => cityMap[b] - cityMap[a])
      .map((city, i) => ({
        name: city,
        value: cityMap[city],
        color: CHART_COLORS[i % CHART_COLORS.length]
      }))
      .slice(0, 8);

    const leadConversionsCount = customers.filter((c) => !c.is_lead_only).length;
    const directAccountsCount = customers.filter((c) => c.is_lead_only).length;
    const customerTypeDonutChart = [
      { name: "Converted Customers", value: leadConversionsCount, color: "#10b981" },
      { name: "Lead-Only Accounts", value: directAccountsCount, color: "#3b82f6" }
    ].filter((d) => d.value > 0);

    // TAB 5: ROLE & ACCOUNTS CHARTS (100% real data)
    const roleDistributionMap = {};
    let activeUsersCount = 0, inactiveUsersCount = 0;
    staff.forEach((s) => {
      const rName = s.role_name || (typeof s.role === "object" ? s.role?.name : s.role) || "Staff User";
      if (!roleDistributionMap[rName]) roleDistributionMap[rName] = { active: 0, inactive: 0 };
      if (s.is_active !== false) {
        roleDistributionMap[rName].active++;
        activeUsersCount++;
      } else {
        roleDistributionMap[rName].inactive++;
        inactiveUsersCount++;
      }
    });

    const staffRoleStackedBarChart = Object.keys(roleDistributionMap).map((r) => ({
      role: r,
      active: roleDistributionMap[r].active,
      inactive: roleDistributionMap[r].inactive
    }));

    const activeRatioVal =
      activeUsersCount + inactiveUsersCount > 0
        ? Math.round((activeUsersCount / (activeUsersCount + inactiveUsersCount)) * 100)
        : 0;
    const accountSecurityRadialGaugeChart = [
      { name: "Active Account Rate", value: activeRatioVal, fill: "#10b981" }
    ];

    const roleAccessHorizontalChart = Object.keys(roleDistributionMap).map((r, i) => ({
      name: r,
      count: roleDistributionMap[r].active + roleDistributionMap[r].inactive,
      color: CHART_COLORS[i % CHART_COLORS.length]
    }));

    const accessHierarchyDonutChart = Object.keys(roleDistributionMap).map((r, i) => ({
      name: r,
      value: roleDistributionMap[r].active + roleDistributionMap[r].inactive,
      color: CHART_COLORS[i % CHART_COLORS.length]
    }));

    const resetRequests = JSON.parse(localStorage.getItem("nnit_password_reset_requests") || "[]");
    const pendingResetsCount = resetRequests.filter((r) => r.status === "pending").length;

    const avgQuoteVal = quotations.length > 0 ? totalRevenueSum / quotations.length : 0;

    return {
      totalRevenueStr: formatCurrency(totalRevenueSum),
      quotationPriceStr: formatCurrency(totalRevenueSum),
      avgQuoteValStr: formatCurrency(avgQuoteVal),
      avgProductPriceStr: formatCurrency(avgPrice),
      maxProductPriceStr: formatCurrency(maxPrice),
      totalRevenueNum: totalRevenueSum,
      totalLeadsNum: leads.length,
      totalCustomersNum: customers.length,
      totalStaffNum: staff.length,
      totalRolesNum: dbRoles.length || Object.keys(roleDistributionMap).length,
      pendingResetsCount,
      prodCategoryCount: Object.keys(prodCategoryMap).length,
      cityCount: Object.keys(cityMap).length,
      salespersonsList,
      monthlyTrendChart,
      dealSizeBarChart,
      salespersonHorizontalChart,
      revenueScatterChart,
      statusMap,
      leadStatusDonutChart,
      monthlyLeadLineChart,
      leadSourceStackedChart,
      leadFunnelStageChart,
      productCategoryTreemapChart,
      productPricePieChart,
      topProductsHorizontalChart,
      productCategoryColumnChart,
      monthlyCustomerMultiLineChart,
      customerRegionPieChart,
      customerCityHorizontalChart,
      customerTypeDonutChart,
      staffRoleStackedBarChart,
      accountSecurityRadialGaugeChart,
      roleAccessHorizontalChart,
      accessHierarchyDonutChart
    };
  }, [filteredDatasets, dbRoles]);

  // Deletion Handler
  const handleDeleteItem = async (id, type, name = "Item") => {
    const confirm = await Swal.fire({
      title: `Delete ${name}?`,
      text: "Remove this record from database?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "Yes, Delete"
    });

    if (confirm.isConfirmed) {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      try {
        let url = "";
        if (type === "lead") url = `${BASE_API}/lead/lead/${id}/`;
        else if (type === "customer") url = `${BASE_API}/lead/customer/${id}/`;
        else if (type === "quotation") url = `${BASE_API}/api/quotation/quotation/${id}/`;
        else if (type === "product") url = `${BASE_API}/parking/products/${id}/`;
        else if (type === "staff") url = `${BASE_API}/auth/staff/${id}/`;

        if (url) await fetch(url, { method: "DELETE", headers });
        Swal.fire("Deleted!", `${name} removed.`, "success");
        loadDatabaseRecords();
      } catch {
        Swal.fire("Error", "Failed to delete record.", "error");
      }
    }
  };

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  // CSV Export Handler
  const handleExportCSV = () => {
    let csvRows = [];
    const todayStr = new Date().toISOString().slice(0, 10);

    if (activeTab === "revenue") {
      csvRows.push(["Salesperson Name", "Quotations Count", "Total Revenue (INR)"]);
      realAnalytics.salespersonsList.forEach((sp) => {
        csvRows.push([`"${sp.name}"`, sp.quotes, sp.amount]);
      });
    } else if (activeTab === "lead") {
      csvRows.push(["Customer Name", "Lead Source", "Status"]);
      filteredDatasets.leads.forEach((l) => {
        csvRows.push([`"${l.contact_person_name || l.customer_name || 'Lead'}"`, `"${l.lead_source || 'Direct'}"`, `"${l.status || 'open'}"`]);
      });
    } else if (activeTab === "product") {
      csvRows.push(["Product Name", "Category", "Price (INR)"]);
      filteredDatasets.products.forEach((p) => {
        csvRows.push([`"${p.product_name || p.name}"`, `"${p.category || 'General'}"`, p.price || 0]);
      });
    } else if (activeTab === "segment") {
      csvRows.push(["Customer Name", "Contact Phone", "City / Location"]);
      filteredDatasets.customers.forEach((c) => {
        csvRows.push([`"${c.name}"`, `"${c.contact_number || 'N/A'}"`, `"${c.city || c.address || 'N/A'}"`]);
      });
    } else if (activeTab === "role_access") {
      csvRows.push(["Staff Name", "Username / Email", "Role", "Active Status"]);
      filteredDatasets.staff.forEach((s) => {
        const name = `${s.first_name || ""} ${s.last_name || ""}`.trim() || s.username || "Staff Account";
        const role = s.role_name || (typeof s.role === "object" ? s.role?.name : s.role) || "Staff User";
        csvRows.push([`"${name}"`, `"${s.email || s.username || 'N/A'}"`, `"${role}"`, s.is_active !== false ? "Active" : "Inactive"]);
      });
    }

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.map((e) => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `NNIT_${activeTab}_report_${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  // JSON Export Handler
  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(realAnalytics, null, 2));
    const a = document.createElement("a");
    a.href = dataStr;
    a.download = `NNIT_Report_Analytics_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  // Table Search Filters
  const searchedLeads = useMemo(() => {
    if (!searchTerm) return filteredDatasets.leads;
    return filteredDatasets.leads.filter((l) => {
      const name = (l.contact_person_name || l.customer_name || "").toLowerCase();
      const source = (l.lead_source || "").toLowerCase();
      return name.includes(searchTerm.toLowerCase()) || source.includes(searchTerm.toLowerCase());
    });
  }, [filteredDatasets.leads, searchTerm]);

  const searchedProducts = useMemo(() => {
    if (!searchTerm) return filteredDatasets.products;
    return filteredDatasets.products.filter((p) => {
      const name = (p.product_name || p.name || "").toLowerCase();
      return name.includes(searchTerm.toLowerCase());
    });
  }, [filteredDatasets.products, searchTerm]);

  const searchedCustomers = useMemo(() => {
    if (!searchTerm) return filteredDatasets.customers;
    return filteredDatasets.customers.filter((c) => {
      const name = (c.name || "").toLowerCase();
      const phone = (c.contact_number || "").toLowerCase();
      return name.includes(searchTerm.toLowerCase()) || phone.includes(searchTerm.toLowerCase());
    });
  }, [filteredDatasets.customers, searchTerm]);

  const searchedStaff = useMemo(() => {
    if (!searchTerm) return filteredDatasets.staff;
    return filteredDatasets.staff.filter((s) => {
      const name = `${s.first_name || ""} ${s.last_name || ""}`.toLowerCase();
      const email = (s.email || "").toLowerCase();
      const username = (s.username || "").toLowerCase();
      const role = (s.role_name || (typeof s.role === "object" ? s.role?.name : s.role) || "").toLowerCase();
      return (
        name.includes(searchTerm.toLowerCase()) ||
        email.includes(searchTerm.toLowerCase()) ||
        username.includes(searchTerm.toLowerCase()) ||
        role.includes(searchTerm.toLowerCase())
      );
    });
  }, [filteredDatasets.staff, searchTerm]);

  // Paginated Helper
  const paginateList = (list) => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return list.slice(startIndex, startIndex + itemsPerPage);
  };

  const renderPaginationControls = (totalItems) => {
    const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
    if (totalPages <= 1) return null;
    return (
      <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/50 text-xs">
        <span className="text-slate-500 font-medium">
          Showing <span className="font-bold text-slate-700">{Math.min((currentPage - 1) * itemsPerPage + 1, totalItems)}</span> to{" "}
          <span className="font-bold text-slate-700">{Math.min(currentPage * itemsPerPage, totalTotal(totalItems))}</span> of{" "}
          <span className="font-bold text-slate-700">{totalItems}</span> entries
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <FiChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 py-1 font-bold text-indigo-700 bg-indigo-50 rounded-lg">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <FiChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  const totalTotal = (val) => val;

  return (
    <Base title="Sales Dashboard">
      <div className="min-h-full bg-slate-100/70">

        {/* ── Top Tab Navigation Bar (Matching Inventory Dashboard) ── */}
        <div className="bg-blue-50/80 border-b border-slate-200 sticky top-0 z-20 backdrop-blur-sm">
          <div className="w-full px-4 sm:px-6">
            <div className="flex items-center overflow-x-auto scrollbar-none">
              {[
                { id: "revenue", label: "Revenue Analysis", icon: FiTrendingUp },
                { id: "lead", label: "Lead Analysis", icon: FiUsers },
                { id: "product", label: "Product Analysis", icon: FiPackage },
                { id: "segment", label: "Customer Segment", icon: FiLayers },
                { id: "role_access", label: "Account & Role Access", icon: FiShield }
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex items-center gap-2 px-5 py-3.5 text-sm whitespace-nowrap transition-all cursor-pointer border-b-2 ${
                      active
                        ? "bg-white text-slate-900 font-semibold border-blue-600 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-white/50 font-medium border-transparent"
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? "text-blue-600" : "text-slate-400"}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="w-full px-4 sm:px-6 py-5 space-y-5 pb-12">

        {/* ── Top Header Bar ── */}
        <div className="bg-white p-4 sm:p-5 rounded-xl shadow-xs border border-slate-200 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
                <span>Sales Dashboard</span>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                  ● Live
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Real-time insights across {dbQuotations.length} Quotations, {dbLeads.length} Leads, {dbCustomers.length} Customers, {dbProducts.length} Products, and {dbStaff.length} Accounts.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-slate-100 rounded-lg p-1 text-xs">
                {["All", "Today", "This Month", "Year 2026"].map((dOption) => (
                  <button
                    key={dOption}
                    onClick={() => handleFilterChange("dateRange", dOption)}
                    className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                      filters.dateRange === dOption
                        ? "bg-white text-blue-700 shadow-2xs font-bold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {dOption}
                  </button>
                ))}
              </div>

              <button
                onClick={loadDatabaseRecords}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition cursor-pointer"
                title="Sync latest live data from database"
              >
                <FiRefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-blue-600" : ""}`} />
                <span>Refresh</span>
              </button>

              <button
                onClick={handleExportCSV}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition shadow-xs cursor-pointer"
                title="Download active view dataset as CSV"
              >
                <FiFileText className="w-3.5 h-3.5" />
                <span>CSV Export</span>
              </button>

              <button
                onClick={handleExportJSON}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition shadow-xs cursor-pointer"
                title="Download full analytics JSON report"
              >
                <FiDownload className="w-3.5 h-3.5" />
                <span>JSON Report</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <div className="text-xs text-slate-500 font-medium">
              Showing analytics for <span className="font-bold text-slate-800">{activeTab === "revenue" ? "Revenue Analysis" : activeTab === "lead" ? "Lead Analysis" : activeTab === "product" ? "Product Analysis" : activeTab === "segment" ? "Customer Segment" : "Account & Role Access"}</span>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {activeFilterCount > 0 && (
                <button
                  onClick={resetAllFilters}
                  className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-lg text-xs font-semibold border border-rose-200 transition shrink-0 cursor-pointer"
                >
                  <FiX className="w-3.5 h-3.5" />
                  <span>Reset ({activeFilterCount})</span>
                </button>
              )}

              <div className="relative w-full sm:w-72">
                <input
                  type="text"
                  placeholder="Search report records..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                />
                <FiSearch className="absolute left-3 top-2.5 text-slate-400 w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        </div>

        {/* ── TAB CONTENT WITH 4 DISTINCT SIMPLE GRAPH TYPES PER TAB (2x2 Grid) ── */}
        <AnimatePresence mode="wait">

          {/* TAB 1: REVENUE ANALYSIS */}
          {activeTab === "revenue" && (
            <motion.div key="revenue" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">

              {/* TAB 1 FILTERS */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <FiUser className="w-3 h-3 text-indigo-500" />
                    <span>Salesperson Filter:</span>
                  </label>
                  <select
                    value={filters.salesperson}
                    onChange={(e) => handleFilterChange("salesperson", e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-xs font-medium"
                  >
                    {filterOptions.salespersons.map((op) => (
                      <option key={op} value={op}>
                        {op === "All" ? "- Select Salesperson -" : op}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <FiPackage className="w-3 h-3 text-indigo-500" />
                    <span>Product Filter:</span>
                  </label>
                  <select
                    value={filters.product}
                    onChange={(e) => handleFilterChange("product", e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-xs font-medium"
                  >
                    {filterOptions.products.map((op) => (
                      <option key={op} value={op}>
                        {op === "All" ? "- Select Product -" : op}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <FiCalendar className="w-3 h-3 text-indigo-500" />
                    <span>Date Period:</span>
                  </label>
                  <select
                    value={filters.dateRange}
                    onChange={(e) => handleFilterChange("dateRange", e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-xs font-medium"
                  >
                    {filterOptions.dates.map((op) => (
                      <option key={op} value={op}>
                        {op === "All" ? "- Select Period -" : op}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* REVENUE CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                      <FiDollarSign className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-50 text-blue-700">
                      Total Revenue
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{realAnalytics.totalRevenueStr}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Total Sales Revenue</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
                      <FiFileText className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-purple-50 text-purple-700">
                      Quotation Value
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{realAnalytics.quotationPriceStr}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Total Quotations Sum</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                      <FiTrendingUp className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                      Avg Deal Size
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{realAnalytics.avgQuoteValStr}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Avg Revenue per Quotation</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
                      <FiLayers className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-50 text-amber-700">
                      Quotations
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{filteredDatasets.quotations.length}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Filtered Quotations</div>
                </div>
              </div>

              {/* 4 EXCLUSIVE REVENUE CHARTS (2x2 GRID) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {(() => {
                  const renderRevTrend = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={realAnalytics.monthlyTrendChart} margin={{ top: 16, right: 20, left: 10, bottom: 10 }}>
                        <defs>
                          <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="month" tick={{ fill: "#475569", fontSize: 11 }} />
                        <YAxis tick={{ fill: "#475569", fontSize: 11 }} width={70} />
                        <Tooltip content={<CustomTooltip unit="₹" />} />
                        <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#0891b2" strokeWidth={3} fill="url(#revGrad)" dot={{ r: 4, fill: "#0891b2" }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  );

                  const renderSalespersonRank = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart layout="vertical" data={realAnalytics.salespersonHorizontalChart} margin={{ top: 10, right: 24, left: 10, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                        <XAxis type="number" tick={{ fill: "#475569", fontSize: 11 }} />
                        <YAxis dataKey="name" type="category" tick={{ fill: "#334155", fontSize: 11 }} width={130} />
                        <Tooltip content={<CustomTooltip unit="₹" />} />
                        <Bar dataKey="amount" name="Revenue" fill="#3b82f6" radius={[0, 6, 6, 0]} maxBarSize={30} />
                      </BarChart>
                    </ResponsiveContainer>
                  );

                  const renderDealSizes = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={realAnalytics.dealSizeBarChart} margin={{ top: 16, right: 20, left: 10, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fill: "#475569", fontSize: 11 }} />
                        <YAxis tick={{ fill: "#475569", fontSize: 11 }} width={50} />
                        <Tooltip content={<CustomTooltip unit="Deals" />} />
                        <Bar dataKey="deals" name="Deals Count" radius={[6, 6, 0, 0]} maxBarSize={48}>
                          {realAnalytics.dealSizeBarChart.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  );

                  const renderQuoteScatter = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 16, right: 20, left: 10, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis type="number" dataKey="x" name="Amount (₹)" tick={{ fill: "#475569", fontSize: 11 }} />
                        <YAxis type="number" dataKey="y" name="Quote Index" tick={{ fill: "#475569", fontSize: 11 }} width={50} />
                        <ZAxis type="number" dataKey="z" range={[70, 220]} name="Score" />
                        <Tooltip cursor={{ strokeDasharray: "3 3" }} content={<CustomTooltip unit="₹" />} />
                        <Scatter name="Quotations" data={realAnalytics.revenueScatterChart} fill="#f59e0b" />
                      </ScatterChart>
                    </ResponsiveContainer>
                  );

                  return (
                    <>
                      <ReportChartCard title="Monthly Revenue" theme="cyan" badge="Trend" onExpand={() => setExpandedChart({ title: "Monthly Revenue", theme: "cyan", render: renderRevTrend })}>
                        {renderRevTrend()}
                      </ReportChartCard>
                      <ReportChartCard title="Salesperson Revenue" theme="blue" badge="Ranking" onExpand={() => setExpandedChart({ title: "Salesperson Revenue", theme: "blue", render: renderSalespersonRank })}>
                        {renderSalespersonRank()}
                      </ReportChartCard>
                      <ReportChartCard title="Deal Size Breakdown" theme="rose" badge="Volume" onExpand={() => setExpandedChart({ title: "Deal Size Breakdown", theme: "rose", render: renderDealSizes })}>
                        {renderDealSizes()}
                      </ReportChartCard>
                      <ReportChartCard title="Quotation Values" theme="amber" badge="Spread" onExpand={() => setExpandedChart({ title: "Quotation Values", theme: "amber", render: renderQuoteScatter })}>
                        {renderQuoteScatter()}
                      </ReportChartCard>
                    </>
                  );
                })()}
              </div>

              {/* Salesperson Table */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Salesperson Revenue Details ({realAnalytics.salespersonsList.length})
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100/70 text-slate-600 font-semibold border-b border-slate-200">
                        <th className="py-3 px-4">Salesperson Name</th>
                        <th className="py-3 px-4">Quotations Count</th>
                        <th className="py-3 px-4">Total Revenue</th>
                        <th className="py-3 px-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {paginateList(realAnalytics.salespersonsList).length > 0 ? (
                        paginateList(realAnalytics.salespersonsList).map((sp) => (
                          <tr key={sp.name} className="hover:bg-slate-50 transition">
                            <td className="py-3 px-4 font-semibold text-slate-900 flex items-center gap-2">
                              <span className="w-7 h-7 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs">
                                {sp.name.charAt(0)}
                              </span>
                              <span>{sp.name}</span>
                            </td>
                            <td className="py-3 px-4 font-medium">{sp.quotes}</td>
                            <td className="py-3 px-4 font-bold text-emerald-600">₹{sp.amount.toLocaleString("en-IN")}</td>
                            <td className="py-3 px-4 flex items-center justify-center gap-2">
                              <button onClick={() => handleDeleteItem(sp.id, "lead", sp.name)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition" title="Delete record">
                                <FiTrash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-slate-400 font-medium">No records found</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {renderPaginationControls(realAnalytics.salespersonsList.length)}
              </div>
            </motion.div>
          )}

          {/* TAB 2: LEAD ANALYSIS */}
          {activeTab === "lead" && (
            <motion.div key="lead" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">

              {/* TAB 2 FILTERS */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <FiGlobe className="w-3 h-3 text-indigo-500" />
                    <span>Lead Source Filter:</span>
                  </label>
                  <select
                    value={filters.leadSource}
                    onChange={(e) => handleFilterChange("leadSource", e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-xs font-medium"
                  >
                    {filterOptions.leadSources.map((op) => (
                      <option key={op} value={op}>
                        {op === "All" ? "- Select Source -" : op}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <FiTag className="w-3 h-3 text-indigo-500" />
                    <span>Lead Status Filter:</span>
                  </label>
                  <select
                    value={filters.leadStatus}
                    onChange={(e) => handleFilterChange("leadStatus", e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-xs font-medium"
                  >
                    {filterOptions.leadStatuses.map((op) => (
                      <option key={op} value={op}>
                        {op === "All" ? "- Select Status -" : op}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <FiCalendar className="w-3 h-3 text-indigo-500" />
                    <span>Date Period:</span>
                  </label>
                  <select
                    value={filters.dateRange}
                    onChange={(e) => handleFilterChange("dateRange", e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-xs font-medium"
                  >
                    {filterOptions.dates.map((op) => (
                      <option key={op} value={op}>
                        {op === "All" ? "- Select Period -" : op}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* LEAD CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                      <FiUsers className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-50 text-blue-700">
                      Total Leads
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{realAnalytics.totalLeadsNum}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Filtered Lead Count</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                      <FiCheckCircle className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                      Closed Won
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{realAnalytics.statusMap.closed}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Successfully Converted</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
                      <FiClock className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-50 text-amber-700">
                      Open / Active
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{realAnalytics.statusMap.open + realAnalytics.statusMap.in_process}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">In Pipeline</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
                      <FiTrendingUp className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-purple-50 text-purple-700">
                      Conversion Rate
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">
                    {realAnalytics.totalLeadsNum > 0 ? ((realAnalytics.statusMap.closed / realAnalytics.totalLeadsNum) * 100).toFixed(1) : 0}%
                  </div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Leads to Customers %</div>
                </div>
              </div>

              {/* 4 EXCLUSIVE LEAD CHARTS (2x2 GRID) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {(() => {
                  const renderLeadDonut = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={realAnalytics.leadStatusDonutChart} cx="50%" cy="50%" innerRadius={76} outerRadius={126} paddingAngle={4} dataKey="value">
                          {realAnalytics.leadStatusDonutChart.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip unit="Leads" />} />
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                      </PieChart>
                    </ResponsiveContainer>
                  );

                  const renderLeadLine = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={realAnalytics.monthlyLeadLineChart} margin={{ top: 16, right: 20, left: 10, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="month" tick={{ fill: "#475569", fontSize: 11 }} />
                        <YAxis tick={{ fill: "#475569", fontSize: 11 }} width={50} />
                        <Tooltip content={<CustomTooltip unit="Leads" />} />
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                        <Line type="monotone" dataKey="leads" name="Total Leads" stroke="#3b82f6" strokeWidth={3} dot={{ r: 5, fill: "#3b82f6" }} />
                        <Line type="monotone" dataKey="converted" name="Converted" stroke="#10b981" strokeWidth={3} dot={{ r: 5, fill: "#10b981" }} />
                      </LineChart>
                    </ResponsiveContainer>
                  );

                  const renderLeadSources = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={realAnalytics.leadSourceStackedChart} margin={{ top: 16, right: 20, left: 10, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fill: "#475569", fontSize: 11 }} />
                        <YAxis tick={{ fill: "#475569", fontSize: 11 }} width={50} />
                        <Tooltip content={<CustomTooltip unit="Leads" />} />
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                        <Bar dataKey="open" name="Open Leads" stackId="a" fill="#3b82f6" maxBarSize={44} />
                        <Bar dataKey="closed" name="Closed Won" stackId="a" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={44} />
                      </BarChart>
                    </ResponsiveContainer>
                  );

                  const renderLeadStages = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={realAnalytics.leadFunnelStageChart} margin={{ top: 16, right: 20, left: 10, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="stage" tick={{ fill: "#475569", fontSize: 11 }} />
                        <YAxis tick={{ fill: "#475569", fontSize: 11 }} width={50} />
                        <Tooltip content={<CustomTooltip unit="Leads" />} />
                        <Bar dataKey="count" name="Leads" radius={[6, 6, 0, 0]} maxBarSize={48}>
                          {realAnalytics.leadFunnelStageChart.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  );

                  return (
                    <>
                      <ReportChartCard title="Lead Status" theme="cyan" badge="Status" onExpand={() => setExpandedChart({ title: "Lead Status", theme: "cyan", render: renderLeadDonut })}>
                        {renderLeadDonut()}
                      </ReportChartCard>
                      <ReportChartCard title="Monthly Leads" theme="blue" badge="Growth" onExpand={() => setExpandedChart({ title: "Monthly Leads", theme: "blue", render: renderLeadLine })}>
                        {renderLeadLine()}
                      </ReportChartCard>
                      <ReportChartCard title="Lead Sources" theme="rose" badge="Channels" onExpand={() => setExpandedChart({ title: "Lead Sources", theme: "rose", render: renderLeadSources })}>
                        {renderLeadSources()}
                      </ReportChartCard>
                      <ReportChartCard title="Pipeline Stages" theme="amber" badge="Stages" onExpand={() => setExpandedChart({ title: "Pipeline Stages", theme: "amber", render: renderLeadStages })}>
                        {renderLeadStages()}
                      </ReportChartCard>
                    </>
                  );
                })()}
              </div>

              {/* Leads Table */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Database Leads ({searchedLeads.length})</h3>
                </div>
                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100/70 text-slate-600 font-semibold border-b border-slate-200">
                        <th className="py-3 px-4">Customer Name</th>
                        <th className="py-3 px-4">Source</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {paginateList(searchedLeads).length > 0 ? (
                        paginateList(searchedLeads).map((l) => (
                          <tr key={l.id} className="hover:bg-slate-50 transition">
                            <td className="py-3 px-4 font-semibold text-slate-900">{l.contact_person_name || l.customer_name || `Lead #${l.id}`}</td>
                            <td className="py-3 px-4 uppercase text-[10px] font-bold text-slate-600">{l.lead_source || "Direct"}</td>
                            <td className="py-3 px-4">
                              <span className="px-2.5 py-1 bg-blue-50 text-blue-700 font-bold rounded-full text-[10px] uppercase border border-blue-200">
                                {l.status || "open"}
                              </span>
                            </td>
                            <td className="py-3 px-4 flex items-center justify-center gap-2">
                              <button onClick={() => handleDeleteItem(l.id, "lead", l.contact_person_name || "Lead")} className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition" title="Delete lead">
                                <FiTrash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr><td colSpan={4} className="py-8 text-center text-slate-400 font-medium">No matching lead records</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {renderPaginationControls(searchedLeads.length)}
              </div>
            </motion.div>
          )}

          {/* TAB 3: PRODUCT ANALYSIS (FULLY REDESIGNED) */}
          {activeTab === "product" && (
            <motion.div key="product" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">

              {/* TAB 3 FILTERS & CONTROLS */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <FiLayers className="w-3 h-3 text-pink-500" />
                    <span>Product Category Filter:</span>
                  </label>
                  <select
                    value={filters.category}
                    onChange={(e) => handleFilterChange("category", e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-xs font-medium"
                  >
                    {filterOptions.categories.map((op) => (
                      <option key={op} value={op}>
                        {op === "All" ? "- Select Category -" : op}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <FiDollarSign className="w-3 h-3 text-pink-500" />
                    <span>Price Range Filter:</span>
                  </label>
                  <select
                    value={filters.priceRange}
                    onChange={(e) => handleFilterChange("priceRange", e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-xs font-medium"
                  >
                    {filterOptions.priceRanges.map((op) => (
                      <option key={op} value={op}>
                        {op === "All" ? "- Select Price Range -" : op}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <FiCalendar className="w-3 h-3 text-pink-500" />
                    <span>Date Period:</span>
                  </label>
                  <select
                    value={filters.dateRange}
                    onChange={(e) => handleFilterChange("dateRange", e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-xs font-medium"
                  >
                    {filterOptions.dates.map((op) => (
                      <option key={op} value={op}>
                        {op === "All" ? "- Select Period -" : op}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* PRODUCT TOP 4 KPI METRIC CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-pink-50 text-pink-600 rounded-xl">
                      <FiPackage className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-pink-50 text-pink-700">
                      Total Products
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{filteredDatasets.products.length}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Active Catalog Models</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
                      <FiLayers className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-purple-50 text-purple-700">
                      Categories
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{realAnalytics.prodCategoryCount}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Defined Catalog Groups</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                      <FiDollarSign className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                      Avg Price
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{realAnalytics.avgProductPriceStr}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Average Product Unit Cost</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                      <FiTrendingUp className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-50 text-blue-700">
                      Max Price
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{realAnalytics.maxProductPriceStr}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Highest System Unit Price</div>
                </div>
              </div>

              {/* FEATURED PRODUCT MODELS SHOWCASE CARDS */}
              {filteredDatasets.products.length > 0 && (
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                      <FiPackage className="text-pink-600" />
                      Featured Parking Product Models ({Math.min(filteredDatasets.products.length, 3)})
                    </h3>
                    <button
                      onClick={() => navigate("/parking-products")}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition flex items-center gap-1"
                    >
                      Manage Product Master ➔
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {filteredDatasets.products.slice(0, 3).map((prod, idx) => {
                      const priceVal = parseFloat(prod.price || 0);
                      const priceTag = priceVal < 100000 ? "Economy Tier" : priceVal <= 500000 ? "Standard Tier" : "Premium Tier";
                      const tagBg = priceVal < 100000 ? "bg-teal-50 text-teal-700 border-teal-200" : priceVal <= 500000 ? "bg-indigo-50 text-indigo-700 border-indigo-200" : "bg-purple-50 text-purple-700 border-purple-200";

                      return (
                        <div key={prod.id || idx} className="bg-slate-50/70 rounded-xl p-4 border border-slate-200/80 hover:bg-slate-100/70 transition flex flex-col justify-between space-y-3">
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <span className="text-xs font-bold text-slate-900 line-clamp-1">{prod.product_name || prod.name}</span>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tagBg} shrink-0`}>
                                {priceTag}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 font-medium">Category: <span className="font-semibold text-slate-700">{prod.category || "Parking System"}</span></p>
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                            <span className="text-sm font-extrabold text-indigo-700">₹{priceVal.toLocaleString("en-IN")}</span>
                            <span className="text-[10px] font-semibold text-slate-400">ID #{prod.id}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 4 EXCLUSIVE PRODUCT CHARTS (2x2 GRID) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {(() => {
                  const renderProdTreemap = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <Treemap
                        data={realAnalytics.productCategoryTreemapChart}
                        dataKey="value"
                        aspectRatio={4 / 3}
                        stroke="#fff"
                        fill="#ec4899"
                        content={<CustomTreemapContent />}
                      >
                        <Tooltip content={<CustomTooltip unit="Items" />} />
                      </Treemap>
                    </ResponsiveContainer>
                  );

                  const renderPricePie = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={realAnalytics.productPricePieChart} cx="50%" cy="50%" innerRadius={76} outerRadius={126} paddingAngle={3} dataKey="value">
                          {realAnalytics.productPricePieChart.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip unit="Products" />} />
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                      </PieChart>
                    </ResponsiveContainer>
                  );

                  const renderTopProdPrices = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart layout="vertical" data={realAnalytics.topProductsHorizontalChart} margin={{ top: 10, right: 24, left: 10, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                        <XAxis type="number" tick={{ fill: "#475569", fontSize: 11 }} />
                        <YAxis dataKey="name" type="category" tick={{ fill: "#334155", fontSize: 11 }} width={130} />
                        <Tooltip content={<CustomTooltip unit="₹" />} />
                        <Bar dataKey="price" name="Unit Price" fill="#10b981" radius={[0, 6, 6, 0]} maxBarSize={30} />
                      </BarChart>
                    </ResponsiveContainer>
                  );

                  const renderCatItems = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={realAnalytics.productCategoryColumnChart} margin={{ top: 16, right: 20, left: 10, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fill: "#475569", fontSize: 11 }} />
                        <YAxis tick={{ fill: "#475569", fontSize: 11 }} width={50} />
                        <Tooltip content={<CustomTooltip unit="Items" />} />
                        <Bar dataKey="count" name="Items Count" radius={[6, 6, 0, 0]} maxBarSize={48}>
                          {realAnalytics.productCategoryColumnChart.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  );

                  return (
                    <>
                      <ReportChartCard title="Product Categories" theme="cyan" badge="Share" onExpand={() => setExpandedChart({ title: "Product Categories", theme: "cyan", render: renderProdTreemap })}>
                        {renderProdTreemap()}
                      </ReportChartCard>
                      <ReportChartCard title="Price Ranges" theme="blue" badge="Tiers" onExpand={() => setExpandedChart({ title: "Price Ranges", theme: "blue", render: renderPricePie })}>
                        {renderPricePie()}
                      </ReportChartCard>
                      <ReportChartCard title="Top Product Prices" theme="rose" badge="Pricing" onExpand={() => setExpandedChart({ title: "Top Product Prices", theme: "rose", render: renderTopProdPrices })}>
                        {renderTopProdPrices()}
                      </ReportChartCard>
                      <ReportChartCard title="Items per Category" theme="amber" badge="Count" onExpand={() => setExpandedChart({ title: "Items per Category", theme: "amber", render: renderCatItems })}>
                        {renderCatItems()}
                      </ReportChartCard>
                    </>
                  );
                })()}
              </div>

              {/* Products Table */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Database Products Catalog ({searchedProducts.length})</h3>
                </div>
                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100/70 text-slate-600 font-semibold border-b border-slate-200">
                        <th className="py-3 px-4">#</th>
                        <th className="py-3 px-4">Product Name</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Price (INR)</th>
                        <th className="py-3 px-4">Price Tier</th>
                        <th className="py-3 px-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {paginateList(searchedProducts).length > 0 ? (
                        paginateList(searchedProducts).map((p, idx) => {
                          const priceVal = parseFloat(p.price || 0);
                          const tier = priceVal < 100000 ? "Economy" : priceVal <= 500000 ? "Standard" : "Premium";
                          const tierBadge = priceVal < 100000 ? "bg-teal-50 text-teal-700 border-teal-200" : priceVal <= 500000 ? "bg-indigo-50 text-indigo-700 border-indigo-200" : "bg-purple-50 text-purple-700 border-purple-200";

                          return (
                            <tr key={p.id} className="hover:bg-slate-50 transition">
                              <td className="py-3 px-4 font-bold text-slate-500">{(currentPage - 1) * itemsPerPage + idx + 1}</td>
                              <td className="py-3 px-4 font-semibold text-slate-900">{p.product_name || p.name}</td>
                              <td className="py-3 px-4 font-medium text-slate-600">{p.category || "General"}</td>
                              <td className="py-3 px-4 font-bold text-indigo-600">₹{priceVal.toLocaleString("en-IN")}</td>
                              <td className="py-3 px-4">
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${tierBadge}`}>
                                  {tier}
                                </span>
                              </td>
                              <td className="py-3 px-4 flex items-center justify-center gap-2">
                                <button onClick={() => handleDeleteItem(p.id, "product", p.product_name || "Product")} className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition" title="Delete product">
                                  <FiTrash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr><td colSpan={6} className="py-8 text-center text-slate-400 font-medium">No matching products found</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {renderPaginationControls(searchedProducts.length)}
              </div>
            </motion.div>
          )}

          {/* TAB 4: CUSTOMER SEGMENT ANALYSIS */}
          {activeTab === "segment" && (
            <motion.div key="segment" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">

              {/* TAB 4 FILTERS */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <FiMapPin className="w-3 h-3 text-amber-500" />
                    <span>Location / City Filter:</span>
                  </label>
                  <select
                    value={filters.city}
                    onChange={(e) => handleFilterChange("city", e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-xs font-medium"
                  >
                    {filterOptions.cities.map((op) => (
                      <option key={op} value={op}>
                        {op === "All" ? "- Select Location -" : op}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <FiUsers className="w-3 h-3 text-amber-500" />
                    <span>Customer Type Filter:</span>
                  </label>
                  <select
                    value={filters.customerType}
                    onChange={(e) => handleFilterChange("customerType", e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-xs font-medium"
                  >
                    {filterOptions.customerTypes.map((op) => (
                      <option key={op} value={op}>
                        {op === "All" ? "- Select Type -" : op}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <FiCalendar className="w-3 h-3 text-amber-500" />
                    <span>Date Period:</span>
                  </label>
                  <select
                    value={filters.dateRange}
                    onChange={(e) => handleFilterChange("dateRange", e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-xs font-medium"
                  >
                    {filterOptions.dates.map((op) => (
                      <option key={op} value={op}>
                        {op === "All" ? "- Select Period -" : op}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* CUSTOMER SEGMENT CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
                      <FiUsers className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-50 text-amber-700">
                      Total Customers
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{filteredDatasets.customers.length}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Customer Accounts</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                      <FiMapPin className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-50 text-blue-700">
                      Locations
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{realAnalytics.cityCount}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Cities / Regions</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                      <FiCheckCircle className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                      Active Accounts
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{filteredDatasets.customers.length}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Verified Accounts</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
                      <FiUserCheck className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-purple-50 text-purple-700">
                      Converted
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{filteredDatasets.customers.filter((c) => !c.is_lead_only).length || filteredDatasets.customers.length}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Active Client Contracts</div>
                </div>
              </div>

              {/* 4 EXCLUSIVE CUSTOMER CHARTS (2x2 GRID) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {(() => {
                  const renderCustGrowth = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={realAnalytics.monthlyCustomerMultiLineChart} margin={{ top: 16, right: 20, left: 10, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="month" tick={{ fill: "#475569", fontSize: 11 }} />
                        <YAxis tick={{ fill: "#475569", fontSize: 11 }} width={50} />
                        <Tooltip content={<CustomTooltip unit="Accounts" />} />
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                        <Line type="monotone" dataKey="direct" name="Direct Customers" stroke="#10b981" strokeWidth={3} dot={{ r: 5 }} />
                        <Line type="monotone" dataKey="converted" name="Converted Leads" stroke="#3b82f6" strokeWidth={3} dot={{ r: 5 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  );

                  const renderCustRegion = () =>
                    realAnalytics.customerRegionPieChart.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={realAnalytics.customerRegionPieChart} cx="50%" cy="50%" innerRadius={76} outerRadius={126} paddingAngle={4} dataKey="value">
                            {realAnalytics.customerRegionPieChart.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip content={<CustomTooltip unit="Accounts" />} />
                          <Legend wrapperStyle={{ fontSize: "12px" }} />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-slate-400 text-xs font-semibold">
                        No location data available
                      </div>
                    );

                  const renderCustCities = () =>
                    realAnalytics.customerCityHorizontalChart.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart layout="vertical" data={realAnalytics.customerCityHorizontalChart} margin={{ top: 10, right: 24, left: 10, bottom: 10 }}>
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                          <XAxis type="number" tick={{ fill: "#475569", fontSize: 11 }} />
                          <YAxis dataKey="name" type="category" tick={{ fill: "#334155", fontSize: 11 }} width={130} />
                          <Tooltip content={<CustomTooltip unit="Accounts" />} />
                          <Bar dataKey="value" name="Customers" fill="#f59e0b" radius={[0, 6, 6, 0]} maxBarSize={30} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-slate-400 text-xs font-semibold">
                        No location data
                      </div>
                    );

                  const renderCustTypes = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={realAnalytics.customerTypeDonutChart} cx="50%" cy="50%" innerRadius={76} outerRadius={126} paddingAngle={4} dataKey="value">
                          {realAnalytics.customerTypeDonutChart.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip unit="Accounts" />} />
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                      </PieChart>
                    </ResponsiveContainer>
                  );

                  return (
                    <>
                      <ReportChartCard title="Customer Growth" theme="cyan" badge="Monthly" onExpand={() => setExpandedChart({ title: "Customer Growth", theme: "cyan", render: renderCustGrowth })}>
                        {renderCustGrowth()}
                      </ReportChartCard>
                      <ReportChartCard title="Customer Regions" theme="blue" badge="Share" onExpand={() => setExpandedChart({ title: "Customer Regions", theme: "blue", render: renderCustRegion })}>
                        {renderCustRegion()}
                      </ReportChartCard>
                      <ReportChartCard title="Top Cities" theme="rose" badge="Location" onExpand={() => setExpandedChart({ title: "Top Cities", theme: "rose", render: renderCustCities })}>
                        {renderCustCities()}
                      </ReportChartCard>
                      <ReportChartCard title="Account Types" theme="amber" badge="Split" onExpand={() => setExpandedChart({ title: "Account Types", theme: "amber", render: renderCustTypes })}>
                        {renderCustTypes()}
                      </ReportChartCard>
                    </>
                  );
                })()}
              </div>

              {/* Customers Table */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Database Customers ({searchedCustomers.length})</h3>
                </div>
                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100/70 text-slate-600 font-semibold border-b border-slate-200">
                        <th className="py-3 px-4">Customer Name</th>
                        <th className="py-3 px-4">Contact Phone</th>
                        <th className="py-3 px-4">City / Address</th>
                        <th className="py-3 px-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {paginateList(searchedCustomers).length > 0 ? (
                        paginateList(searchedCustomers).map((c) => (
                          <tr key={c.id} className="hover:bg-slate-50 transition">
                            <td className="py-3 px-4 font-semibold text-slate-900">{c.name}</td>
                            <td className="py-3 px-4 font-medium text-slate-600">{c.contact_number || "N/A"}</td>
                            <td className="py-3 px-4 font-medium text-slate-600">{c.city || c.address || "N/A"}</td>
                            <td className="py-3 px-4 flex items-center justify-center gap-2">
                              <button onClick={() => handleDeleteItem(c.id, "customer", c.name)} className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition" title="Delete customer">
                                <FiTrash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr><td colSpan={4} className="py-8 text-center text-slate-400 font-medium">No matching customer accounts</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {renderPaginationControls(searchedCustomers.length)}
              </div>
            </motion.div>
          )}

          {/* TAB 5: ROLE & ACCOUNTS ANALYSIS */}
          {activeTab === "role_access" && (
            <motion.div key="role_access" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">

              {/* TAB 5 FILTERS */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <FiShield className="w-3 h-3 text-purple-500" />
                    <span>Role Access Filter:</span>
                  </label>
                  <select
                    value={filters.role}
                    onChange={(e) => handleFilterChange("role", e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-xs font-medium"
                  >
                    {filterOptions.roles.map((op) => (
                      <option key={op} value={op}>
                        {op === "All" ? "- Select Role -" : op}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <FiCheckCircle className="w-3 h-3 text-purple-500" />
                    <span>Account Status Filter:</span>
                  </label>
                  <select
                    value={filters.accountStatus}
                    onChange={(e) => handleFilterChange("accountStatus", e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-xs font-medium"
                  >
                    {filterOptions.accountStatuses.map((op) => (
                      <option key={op} value={op}>
                        {op === "All" ? "- Select Account Status -" : op}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <FiCalendar className="w-3 h-3 text-purple-500" />
                    <span>Date Period:</span>
                  </label>
                  <select
                    value={filters.dateRange}
                    onChange={(e) => handleFilterChange("dateRange", e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-xs font-medium"
                  >
                    {filterOptions.dates.map((op) => (
                      <option key={op} value={op}>
                        {op === "All" ? "- Select Period -" : op}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* ACCOUNTS & ROLES CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                      <FiUsers className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-50 text-blue-700">
                      Staff Accounts
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{filteredDatasets.staff.length}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Filtered System Users</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
                      <FiShield className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-purple-50 text-purple-700">
                      Defined Roles
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{realAnalytics.totalRolesNum}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Access Control Roles</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                      <FiCheckCircle className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                      Active Users
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">
                    {filteredDatasets.staff.filter((s) => s.is_active !== false).length}
                  </div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Verified Active Logins</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
                      <FiKey className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-50 text-amber-700">
                      Reset Requests
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-800 tracking-tight">{realAnalytics.pendingResetsCount}</div>
                  <div className="text-xs font-medium text-slate-400 mt-1">Pending Password Resets</div>
                </div>
              </div>

              {/* 4 EXCLUSIVE ROLE ACCESS CHARTS (2x2 GRID) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {(() => {
                  const renderStaffRole = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={realAnalytics.staffRoleStackedBarChart} margin={{ top: 16, right: 20, left: 10, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="role" tick={{ fill: "#475569", fontSize: 11 }} />
                        <YAxis tick={{ fill: "#475569", fontSize: 11 }} width={50} />
                        <Tooltip content={<CustomTooltip unit="Users" />} />
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                        <Bar dataKey="active" name="Active Users" stackId="a" fill="#10b981" maxBarSize={44} />
                        <Bar dataKey="inactive" name="Inactive Users" stackId="a" fill="#ef4444" radius={[6, 6, 0, 0]} maxBarSize={44} />
                      </BarChart>
                    </ResponsiveContainer>
                  );

                  const renderActiveRatio = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <RadialBarChart cx="50%" cy="58%" innerRadius="40%" outerRadius="95%" barSize={28} data={realAnalytics.accountSecurityRadialGaugeChart} startAngle={180} endAngle={0}>
                        <RadialBar minAngle={15} background clockWise dataKey="value" cornerRadius={10} />
                        <Legend iconSize={10} layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontSize: "12px" }} />
                        <Tooltip content={<CustomTooltip unit="%" />} />
                      </RadialBarChart>
                    </ResponsiveContainer>
                  );

                  const renderRoleCount = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart layout="vertical" data={realAnalytics.roleAccessHorizontalChart} margin={{ top: 10, right: 24, left: 10, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                        <XAxis type="number" tick={{ fill: "#475569", fontSize: 11 }} />
                        <YAxis dataKey="name" type="category" tick={{ fill: "#334155", fontSize: 11 }} width={130} />
                        <Tooltip content={<CustomTooltip unit="Accounts" />} />
                        <Bar dataKey="count" name="Users" fill="#8b5cf6" radius={[0, 6, 6, 0]} maxBarSize={30} />
                      </BarChart>
                    </ResponsiveContainer>
                  );

                  const renderAccessShare = () => (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={realAnalytics.accessHierarchyDonutChart} cx="50%" cy="50%" innerRadius={76} outerRadius={126} paddingAngle={4} dataKey="value">
                          {realAnalytics.accessHierarchyDonutChart.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip unit="Accounts" />} />
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                      </PieChart>
                    </ResponsiveContainer>
                  );

                  return (
                    <>
                      <ReportChartCard title="Staff by Role" theme="cyan" badge="Status" onExpand={() => setExpandedChart({ title: "Staff by Role", theme: "cyan", render: renderStaffRole })}>
                        {renderStaffRole()}
                      </ReportChartCard>
                      <ReportChartCard title="Active Account Ratio" theme="blue" badge="Gauge" onExpand={() => setExpandedChart({ title: "Active Account Ratio", theme: "blue", render: renderActiveRatio })}>
                        {renderActiveRatio()}
                      </ReportChartCard>
                      <ReportChartCard title="Users by Role" theme="rose" badge="Count" onExpand={() => setExpandedChart({ title: "Users by Role", theme: "rose", render: renderRoleCount })}>
                        {renderRoleCount()}
                      </ReportChartCard>
                      <ReportChartCard title="Role Access Share" theme="amber" badge="Share" onExpand={() => setExpandedChart({ title: "Role Access Share", theme: "amber", render: renderAccessShare })}>
                        {renderAccessShare()}
                      </ReportChartCard>
                    </>
                  );
                })()}
              </div>

              {/* Staff Accounts Table */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                      <FiShield className="text-purple-600" />
                      Database Staff Accounts & Access Roles ({searchedStaff.length})
                    </h3>
                  </div>
                </div>
                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100/70 text-slate-600 font-semibold border-b border-slate-200">
                        <th className="py-3 px-4">Staff Name</th>
                        <th className="py-3 px-4">Email / Username</th>
                        <th className="py-3 px-4">Contact Phone</th>
                        <th className="py-3 px-4">Role</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {paginateList(searchedStaff).length > 0 ? (
                        paginateList(searchedStaff).map((s) => {
                          const fullName = `${s.first_name || ""} ${s.last_name || ""}`.trim() || s.username || "Staff Account";
                          const roleName = s.role_name || (typeof s.role === "object" ? s.role?.name : s.role) || "Staff User";
                          return (
                            <tr key={s.id} className="hover:bg-slate-50 transition">
                              <td className="py-3 px-4 font-semibold text-slate-900 flex items-center gap-2">
                                <span className="w-7 h-7 rounded-full bg-purple-50 text-purple-700 font-bold flex items-center justify-center text-xs">
                                  {fullName.charAt(0).toUpperCase()}
                                </span>
                                <span>{fullName}</span>
                              </td>
                              <td className="py-3 px-4 font-medium text-slate-600">{s.email || s.username || "N/A"}</td>
                              <td className="py-3 px-4 font-medium text-slate-600">{s.contact_number || s.phone_number || "N/A"}</td>
                              <td className="py-3 px-4">
                                <span className="px-2.5 py-1 bg-purple-50 text-purple-700 font-bold rounded-lg text-[10px] uppercase border border-purple-200">
                                  {roleName}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <span className={`px-2.5 py-0.5 font-bold rounded-full text-[10px] uppercase ${s.is_active !== false ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-rose-50 text-rose-700 border border-rose-200"}`}>
                                  {s.is_active !== false ? "Active" : "Inactive"}
                                </span>
                              </td>
                              <td className="py-3 px-4 flex items-center justify-center gap-2">
                                <button onClick={() => handleDeleteItem(s.id, "staff", fullName)} className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition" title="Delete Account">
                                  <FiTrash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-400 font-medium">No staff accounts in database</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {renderPaginationControls(searchedStaff.length)}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        </div>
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
            <div className={`${REPORT_HEADER_THEMES[expandedChart.theme] || REPORT_HEADER_THEMES.blue} px-5 py-3 flex items-center justify-between`}>
              <h3 className="text-base font-bold text-white">{expandedChart.title}</h3>
              <button
                type="button"
                onClick={() => setExpandedChart(null)}
                className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white transition cursor-pointer"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 h-[520px] w-full">
              {expandedChart.render()}
            </div>
          </div>
        </div>
      )}
    </Base>
  );
}
