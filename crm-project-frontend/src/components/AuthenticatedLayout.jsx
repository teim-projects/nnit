import { Suspense, lazy } from "react";
import "../index.css";

const Navbar        = lazy(() => import("./Navbar"));
const Sidebar       = lazy(() => import("./Sidebar"));
const ChatbotWidget = lazy(() => import("./ChatbotWidget"));

export default function AuthenticatedLayout({
  sidebarOpen,
  setSidebarOpen,
  children,
}) {
  return (
    <div className="h-screen flex flex-col bg-slate-50 overflow-hidden">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="w-full shrink-0 fixed top-0 left-0 right-0 z-[1000]">
        <Suspense fallback={null}>
          <Navbar onMenuClick={() => setSidebarOpen(true)} />
        </Suspense>
      </header>

      <div className="flex flex-1 overflow-hidden pt-[62px]">
        <aside className="hidden md:flex md:flex-col w-72 shrink-0 h-full overflow-y-auto bg-white border-r border-slate-200/70" aria-label="Primary navigation">
          <Suspense fallback={null}>
            <Sidebar />
          </Suspense>
        </aside>

        <main id="main-content" tabIndex={-1} className="flex-1 overflow-hidden">
          <div className="w-full h-full overflow-auto">
            {children}
          </div>
        </main>
      </div>

      <Suspense fallback={null}>
        <ChatbotWidget />
      </Suspense>

      {sidebarOpen && (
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
