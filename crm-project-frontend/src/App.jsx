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
import { registerGlobalWebMcpTools } from "./utils/webmcp";

const Navbar               = lazy(() => import("./components/Navbar"));
const Sidebar              = lazy(() => import("./components/Sidebar"));
const ChatbotWidget        = lazy(() => import("./components/ChatbotWidget"));
const Dashboard            = lazy(() => import("./pages/Dashboard"));
const Register             = lazy(() => import("./components/Register"));
const ProfileSection       = lazy(() => import("./components/ProfileSection"));
const ForgotPassword       = lazy(() => import("./components/ForgotPassword"));
const ResetPasswordConfirm = lazy(() => import("./components/ResetPasswordConfirm"));
const Accounts             = lazy(() => import("./pages/Accounts"));
const Customer             = lazy(() => import("./pages/Customer"));
const Lead                 = lazy(() => import("./pages/Lead"));
const Quotation            = lazy(() => import("./pages/Quotation"));
const Invoice              = lazy(() => import("./pages/Invoice"));
const AmcPage              = lazy(() => import("./pages/Amc"));
const ParkingProducts      = lazy(() => import("./pages/ParkingProducts"));
const TermsManagement      = lazy(() => import("./pages/TermsManagement"));
const FollowupManagement   = lazy(() => import("./pages/FollowupManagement"));
const RoleAccessManagement = lazy(() => import("./pages/RoleAccessManagement"));
const ReportsAnalytics     = lazy(() => import("./pages/ReportsAnalytics"));
const DesignManagement     = lazy(() => import("./pages/DesignManagement"));
const DesignerQueue        = lazy(() => import("./pages/DesignerQueue"));
const DesignerSend         = lazy(() => import("./pages/DesignerSend"));
const TechnicianPage       = lazy(() => import("./pages/TechnicianPage"));
const ServicePage          = lazy(() => import("./pages/ServicePage"));
const TemplateManagement   = lazy(() => import("./pages/TemplateManagement"));
const TechnicianWorkList   = lazy(() => import("./pages/TechnicianWorkList"));
const CompletedWorkList    = lazy(() => import("./pages/CompletedWorkList"));
const TechnicianDashboard  = lazy(() => import("./pages/TechnicianDashboard"));

// ── Inventory ERP Module Pages ──
const InventoryDashboard        = lazy(() => import("./pages/inventory/InventoryDashboard"));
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
        <main id="main-content" className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-slate-200 p-8 text-center">
            <h1 className="text-xl font-bold text-slate-900 mb-2">Something went wrong</h1>
            <p className="text-sm text-slate-600 mb-6">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#0F4C81] text-white font-semibold cursor-pointer"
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
    <div className="w-full h-full min-h-[240px] flex items-center justify-center p-8 text-slate-700" role="status" aria-live="polite">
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
  const [isLoggedIn, setIsLoggedIn] = useState(() => !!localStorage.getItem("access"));

  useEffect(() => {
    const handleAuthChange = () => {
      setIsLoggedIn(!!localStorage.getItem("access"));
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

  // close mobile sidebar on route change
  useEffect(() => { setSidebarOpen(false); }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* ── Fixed Navbar ── */}
      {!hideNavbar && (
        <header className="w-full shrink-0 fixed top-0 left-0 right-0 z-[1000]">
          <Suspense fallback={null}>
            <Navbar onMenuClick={() => setSidebarOpen(true)} />
          </Suspense>
        </header>
      )}

      {/* ── Body: sidebar + main ── */}
      <div className={`flex flex-1 ${!hideNavbar ? "pt-[62px] h-screen overflow-hidden" : "min-h-screen"}`}>

        {/* Desktop sidebar */}
        {!hideNavbar && (
          <aside className="hidden md:flex md:flex-col w-72 shrink-0 h-full overflow-y-auto bg-white border-r border-slate-200/70" aria-label="Primary navigation">
            <Suspense fallback={null}>
              <Sidebar />
            </Suspense>
          </aside>
        )}

        {/* Main content */}
        <main
          id="main-content"
          tabIndex={-1}
          className={`flex-1 ${hideNavbar ? "min-h-screen" : "overflow-hidden"}`}
        >
          <div className={hideNavbar ? "w-full min-h-screen" : "w-full h-full overflow-auto"}>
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
                <Route path="/profile" element={<ProtectedRoute isLoggedIn={isLoggedIn}><ProfileSection /></ProtectedRoute>} />
                <Route path="/accounts" element={<ProtectedRoute isLoggedIn={isLoggedIn}><Accounts /></ProtectedRoute>} />
                <Route path="/customer" element={<ProtectedRoute isLoggedIn={isLoggedIn}><Customer /></ProtectedRoute>} />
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

                {/* ── Inventory ERP Module Routes ── */}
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
          </div>
        </main>
      </div>

      {/* ── System AI Chatbot Widget (Only when logged in) ── */}
      {!hideNavbar && (
        <Suspense fallback={null}>
          <ChatbotWidget />
        </Suspense>
      )}

      {/* ── Mobile sidebar overlay ── */}
      {sidebarOpen && !hideNavbar && (
        <div className="fixed inset-0 z-[1100] flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 bg-white h-full shadow-2xl overflow-y-auto pt-[62px] z-10" aria-label="Mobile navigation">
            <Suspense fallback={null}>
              <Sidebar onNavigate={() => setSidebarOpen(false)} />
            </Suspense>
          </aside>
        </div>
      )}
    </div>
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
