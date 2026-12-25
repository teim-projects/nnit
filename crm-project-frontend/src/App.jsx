// App.jsx
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
  Navigate,
} from "react-router-dom";
import { Component, Suspense, lazy, useEffect, useState } from "react";

import Login from "./components/Login";
import { getStoredToken } from "./utils/auth";
import { registerGlobalWebMcpTools } from "./utils/webmcp";

const AuthenticatedLayout  = lazy(() => import("./components/AuthenticatedLayout"));
const Dashboard            = lazy(() => import("./pages/Dashboard"));
const Register             = lazy(() => import("./components/Register"));
const ProfileSection       = lazy(() => import("./components/ProfileSection"));
const ForgotPassword       = lazy(() => import("./components/ForgotPassword"));
const ResetPasswordConfirm = lazy(() => import("./components/ResetPasswordConfirm"));
const Accounts             = lazy(() => import("./pages/Accounts"));
const Customer             = lazy(() => import("./pages/Customer"));
const CustomerIntelligence = lazy(() => import("./pages/CustomerIntelligence"));
const Lead                 = lazy(() => import("./pages/Lead"));
const Quotation            = lazy(() => import("./pages/Quotation"));
const Invoice              = lazy(() => import("./pages/Invoice"));
const AmcPage              = lazy(() => import("./pages/Amc"));
const ParkingProducts      = lazy(() => import("./pages/ParkingProducts"));
const TermsManagement      = lazy(() => import("./pages/TermsManagement"));
const FollowupManagement   = lazy(() => import("./pages/FollowupManagement"));
const RoleAccessManagement = lazy(() => import("./pages/RoleAccessManagement"));
const ReportsAnalytics     = lazy(() => import("./pages/ReportsAnalytics"));
const AIAnalyticsPage      = lazy(() => import("./pages/AIAnalyticsPage"));
const DesignManagement     = lazy(() => import("./pages/DesignManagement"));
const DesignerQueue        = lazy(() => import("./pages/DesignerQueue"));
const DesignerSend         = lazy(() => import("./pages/DesignerSend"));
const TechnicianPage       = lazy(() => import("./pages/TechnicianPage"));
const ServicePage          = lazy(() => import("./pages/ServicePage"));
const TemplateManagement   = lazy(() => import("./pages/TemplateManagement"));
const TechnicianWorkList   = lazy(() => import("./pages/TechnicianWorkList"));
const CompletedWorkList    = lazy(() => import("./pages/CompletedWorkList"));
const TechnicianDashboard  = lazy(() => import("./pages/TechnicianDashboard"));
const CpaasConsole         = lazy(() => import("./pages/CpaasConsole"));

// ── Inventory ERP Module Pages ──
const InventoryDashboard            = lazy(() => import("./pages/inventory/InventoryDashboard"));
const InventoryIntelligenceDashboard = lazy(() => import("./pages/inventory/InventoryIntelligenceDashboard"));
const InventoryMasters          = lazy(() => import("./pages/inventory/InventoryMasters"));
const InventoryProcurement      = lazy(() => import("./pages/inventory/InventoryProcurement"));
const InventoryMaterialMovement = lazy(() => import("./pages/inventory/InventoryMaterialMovement"));
const StockSummaryPage          = lazy(() => import("./pages/inventory/StockSummaryPage"));
const StockRecordPage           = lazy(() => import("./pages/inventory/StockRecordPage"));
const BOMManagementPage         = lazy(() => import("./pages/inventory/BOMManagementPage"));
const InventoryReportsPage      = lazy(() => import("./pages/inventory/InventoryReportsPage"));

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || "Unexpected error" };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main id="main-content" style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f8fafc", padding: "24px", fontFamily: "system-ui, sans-serif" }}>
          <div style={{ maxWidth: "420px", width: "100%", background: "#ffffff", borderRadius: "16px", boxShadow: "0 10px 25px rgba(0,0,0,0.08)", border: "1px solid #e2e8f0", padding: "32px", textAlign: "center" }}>
            <h1 style={{ fontSize: "20px", fontWeight: 700, color: "#0f172a", marginBottom: "8px" }}>Something went wrong</h1>
            <p style={{ fontSize: "14px", color: "#475569", marginBottom: "24px" }}>{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{ padding: "10px 20px", borderRadius: "8px", background: "#0F4C81", color: "#ffffff", fontWeight: 600, border: "none", cursor: "pointer" }}
            >
              Reload Application
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

function RouteFallback() {
  return (
    <div style={{ width: "100%", minHeight: "240px", display: "flex", alignItems: "center", justifyContent: "center", padding: "32px", color: "#334155", fontFamily: "system-ui, sans-serif" }} role="status" aria-live="polite">
      <span>Loading NNIT CRM…</span>
    </div>
  );
}

function ProtectedRoute({ isLoggedIn, children }) {
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function AppRoutes() {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(() => !!getStoredToken());

  useEffect(() => {
    const handleAuthChange = () => {
      setIsLoggedIn(!!getStoredToken());
    };

    window.addEventListener("authChange", handleAuthChange);
    window.addEventListener("storage", handleAuthChange);

    return () => {
      window.removeEventListener("authChange", handleAuthChange);
      window.removeEventListener("storage", handleAuthChange);
    };
  }, []);

  useEffect(() => {
    return registerGlobalWebMcpTools();
  }, []);

  const noNavPaths = ["/login", "/register", "/forgot-password"];

  const hideNavbar =
    !isLoggedIn ||
    noNavPaths.includes(location.pathname) ||
    location.pathname.startsWith("/password-reset-confirm/");

  useEffect(() => { setSidebarOpen(false); }, [location.pathname]);

  useEffect(() => {
    const cleanPath = location.pathname === "/" ? "/login" : location.pathname;
    const url = `${window.location.origin}${cleanPath}`;
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute("href", url);
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => {
      el.setAttribute("href", url);
    });
  }, [location.pathname]);

  const routeElements = (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={isLoggedIn ? (localStorage.getItem("user_role") === "technician" ? <Navigate to="/technician-dashboard" replace /> : <Navigate to="/dashboard" replace />) : <Navigate to="/login" replace />} />
        <Route path="/login" element={isLoggedIn ? (localStorage.getItem("user_role") === "technician" ? <Navigate to="/technician-dashboard" replace /> : <Navigate to="/dashboard" replace />) : <Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/password-reset-confirm/:uid/:token" element={<ResetPasswordConfirm />} />

        {/* Protected Routes */}
        <Route path="/dashboard" element={<ProtectedRoute isLoggedIn={isLoggedIn}><Dashboard /></ProtectedRoute>} />
        <Route path="/technician-dashboard" element={<ProtectedRoute isLoggedIn={isLoggedIn}><TechnicianDashboard /></ProtectedRoute>} />
        <Route path="/technician-work-list" element={<ProtectedRoute isLoggedIn={isLoggedIn}><TechnicianWorkList /></ProtectedRoute>} />
        <Route path="/work-list" element={<ProtectedRoute isLoggedIn={isLoggedIn}><TechnicianWorkList /></ProtectedRoute>} />
        <Route path="/completed-work-list" element={<ProtectedRoute isLoggedIn={isLoggedIn}><CompletedWorkList /></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute isLoggedIn={isLoggedIn}><ReportsAnalytics /></ProtectedRoute>} />
        <Route path="/reports-analytics" element={<ProtectedRoute isLoggedIn={isLoggedIn}><ReportsAnalytics /></ProtectedRoute>} />
        {/* AI Analytics */}
        <Route path="/ai-analytics/leads" element={<ProtectedRoute isLoggedIn={isLoggedIn}><AIAnalyticsPage /></ProtectedRoute>} />
        <Route path="/ai-analytics/quotations" element={<ProtectedRoute isLoggedIn={isLoggedIn}><AIAnalyticsPage /></ProtectedRoute>} />
        <Route path="/ai-analytics/churn" element={<ProtectedRoute isLoggedIn={isLoggedIn}><AIAnalyticsPage /></ProtectedRoute>} />
        <Route path="/ai-analytics/clv" element={<ProtectedRoute isLoggedIn={isLoggedIn}><AIAnalyticsPage /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute isLoggedIn={isLoggedIn}><ProfileSection /></ProtectedRoute>} />
        <Route path="/accounts" element={<ProtectedRoute isLoggedIn={isLoggedIn}><Accounts /></ProtectedRoute>} />
        <Route path="/customer" element={<ProtectedRoute isLoggedIn={isLoggedIn}><Customer /></ProtectedRoute>} />
        <Route path="/customer-intelligence" element={<ProtectedRoute isLoggedIn={isLoggedIn}><CustomerIntelligence /></ProtectedRoute>} />
        <Route path="/leads" element={<ProtectedRoute isLoggedIn={isLoggedIn}><Lead /></ProtectedRoute>} />
        <Route path="/quotation" element={<ProtectedRoute isLoggedIn={isLoggedIn}><Quotation /></ProtectedRoute>} />
        <Route path="/invoice" element={<ProtectedRoute isLoggedIn={isLoggedIn}><Invoice /></ProtectedRoute>} />
        <Route path="/parking-products" element={<ProtectedRoute isLoggedIn={isLoggedIn}><ParkingProducts /></ProtectedRoute>} />
        <Route path="/terms-conditions" element={<ProtectedRoute isLoggedIn={isLoggedIn}><TermsManagement /></ProtectedRoute>} />
        <Route path="/amc" element={<ProtectedRoute isLoggedIn={isLoggedIn}><AmcPage /></ProtectedRoute>} />
        <Route path="/services" element={<ProtectedRoute isLoggedIn={isLoggedIn}><ServicePage /></ProtectedRoute>} />
        <Route path="/technicians" element={<ProtectedRoute isLoggedIn={isLoggedIn}><TechnicianPage /></ProtectedRoute>} />
        <Route path="/followup-management" element={<ProtectedRoute isLoggedIn={isLoggedIn}><FollowupManagement /></ProtectedRoute>} />
        <Route path="/role-access" element={<ProtectedRoute isLoggedIn={isLoggedIn}><RoleAccessManagement /></ProtectedRoute>} />
        <Route path="/designer-send" element={<ProtectedRoute isLoggedIn={isLoggedIn}><DesignerSend /></ProtectedRoute>} />
        <Route path="/design-drawings" element={<ProtectedRoute isLoggedIn={isLoggedIn}><DesignManagement /></ProtectedRoute>} />
        <Route path="/designer-queue" element={<ProtectedRoute isLoggedIn={isLoggedIn}><DesignerQueue /></ProtectedRoute>} />
        <Route path="/templates" element={<ProtectedRoute isLoggedIn={isLoggedIn}><TemplateManagement /></ProtectedRoute>} />
        <Route path="/cpaas" element={<ProtectedRoute isLoggedIn={isLoggedIn}><CpaasConsole /></ProtectedRoute>} />

        {/* ── Inventory ERP Module Routes ── */}
        <Route path="/inventory-intelligence" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryIntelligenceDashboard /></ProtectedRoute>} />
        <Route path="/inventory" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryDashboard /></ProtectedRoute>} />
        <Route path="/inventory/dashboard" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryDashboard /></ProtectedRoute>} />

        {/* Masters */}
        <Route path="/inventory/products" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryMasters /></ProtectedRoute>} />
        <Route path="/inventory/categories" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryMasters /></ProtectedRoute>} />
        <Route path="/inventory/sub-categories" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryMasters /></ProtectedRoute>} />
        <Route path="/inventory/brands" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryMasters /></ProtectedRoute>} />
        <Route path="/inventory/uom" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryMasters /></ProtectedRoute>} />
        <Route path="/inventory/warehouses" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryMasters /></ProtectedRoute>} />

        {/* Procurement */}
        <Route path="/inventory/vendors" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryProcurement /></ProtectedRoute>} />
        <Route path="/inventory/material-requisitions" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryProcurement /></ProtectedRoute>} />
        <Route path="/inventory/purchase-orders" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryProcurement /></ProtectedRoute>} />
        <Route path="/inventory/grn" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryProcurement /></ProtectedRoute>} />

        {/* Material Movement */}
        <Route path="/inventory/mtn" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryMaterialMovement /></ProtectedRoute>} />
        <Route path="/inventory/delivery-challan" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryMaterialMovement /></ProtectedRoute>} />
        <Route path="/inventory/material-return" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryMaterialMovement /></ProtectedRoute>} />
        <Route path="/inventory/stock-transfer" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryMaterialMovement /></ProtectedRoute>} />
        <Route path="/inventory/stock-adjustment" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryMaterialMovement /></ProtectedRoute>} />

        {/* Stock Summary & Records */}
        <Route path="/inventory/stock-summary" element={<ProtectedRoute isLoggedIn={isLoggedIn}><StockSummaryPage /></ProtectedRoute>} />
        <Route path="/inventory/stock-record" element={<ProtectedRoute isLoggedIn={isLoggedIn}><StockRecordPage /></ProtectedRoute>} />

        {/* BOM */}
        <Route path="/inventory/bom" element={<ProtectedRoute isLoggedIn={isLoggedIn}><BOMManagementPage /></ProtectedRoute>} />
        <Route path="/inventory/bom/create" element={<ProtectedRoute isLoggedIn={isLoggedIn}><BOMManagementPage /></ProtectedRoute>} />

        {/* Reports */}
        <Route path="/inventory/reports/*" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryReportsPage /></ProtectedRoute>} />
        <Route path="/inventory/reports/purchase-register" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryReportsPage /></ProtectedRoute>} />
        <Route path="/inventory/reports/product-purchase-history" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryReportsPage /></ProtectedRoute>} />
        <Route path="/inventory/reports/product-price-history" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryReportsPage /></ProtectedRoute>} />
        <Route path="/inventory/reports/vendor-purchase-history" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryReportsPage /></ProtectedRoute>} />
        <Route path="/inventory/reports/product-price-comparison" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryReportsPage /></ProtectedRoute>} />
        <Route path="/inventory/reports/low-stock" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryReportsPage /></ProtectedRoute>} />
        <Route path="/inventory/reports/valuation" element={<ProtectedRoute isLoggedIn={isLoggedIn}><InventoryReportsPage /></ProtectedRoute>} />

        {/* Fallback route */}
        <Route path="*" element={<Navigate to={isLoggedIn ? "/dashboard" : "/login"} replace />} />
      </Routes>
    </Suspense>
  );

  if (hideNavbar) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "#f8fafc" }}>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <main id="main-content" tabIndex={-1} style={{ flex: 1, width: "100%", minHeight: "100vh" }}>
          {routeElements}
        </main>
      </div>
    );
  }

  return (
    <Suspense fallback={<RouteFallback />}>
      <AuthenticatedLayout sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen}>
        {routeElements}
      </AuthenticatedLayout>
    </Suspense>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <Router>
        <AppRoutes />
      </Router>
    </AppErrorBoundary>
  );
}
