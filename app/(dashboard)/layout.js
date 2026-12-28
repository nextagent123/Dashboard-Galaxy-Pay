"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AuthProvider, useAuth } from "@/components/AuthProvider";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import UserAdminModal from "@/components/UserAdminModal";
import ChatBot from "@/components/ChatBot";
import HoverTip from "@/components/ui/HoverTip";
import { syncDashboardData } from "@/lib/syncData";

function LoadingSpinner() {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "center",
      height: "100vh", background: "var(--bg)",
    }}>
      <div role="status" aria-label="Đang tải" style={{
        width: 40, height: 40, border: "3px solid var(--accent-soft-bg)",
        borderTopColor: "var(--accent)", borderRadius: "50%",
        animation: "spin 0.8s linear infinite",
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

function Gate({ children }) {
  const { ready, user, allowedRoutes } = useAuth();
  const [dataReady, setDataReady] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!user) return;
    syncDashboardData()
      .then(() => setDataReady(true))
      .catch(() => {
        setSyncError(true);
        setDataReady(true);
      });
  }, [user]);

  // Chưa đăng nhập hoặc vừa đăng xuất: sang trang đăng nhập, xong quay lại đúng trang.
  useEffect(() => {
    if (!ready || user) return;
    const here = window.location.pathname + window.location.search;
    window.location.replace(here === "/" ? "/login" : `/login?next=${encodeURIComponent(here)}`);
  }, [ready, user]);

  useEffect(() => {
    if (ready && user && allowedRoutes && !allowedRoutes.some((r) => pathname === r || (r !== "/" && pathname.startsWith(r + "/")))) {
      router.replace(allowedRoutes[0]);
    }
  }, [ready, user, allowedRoutes, pathname, router]);

  if (!ready || !user || !dataReady) return <LoadingSpinner />;
  if (allowedRoutes && !allowedRoutes.some((r) => pathname === r || (r !== "/" && pathname.startsWith(r + "/")))) return <LoadingSpinner />;
  return (
    <div className="app-shell">
      <Sidebar
        desktopHidden={sidebarHidden}
        onDesktopToggle={() => setSidebarHidden((v) => !v)}
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
      />
      <UserAdminModal />
      <main className="main-content" style={sidebarHidden ? { marginLeft: 0 } : undefined}>
        <Topbar
          onMenu={() => setMobileNavOpen(true)}
          sidebarHidden={sidebarHidden}
          onShowSidebar={() => setSidebarHidden(false)}
        />
        {syncError && (
          <div style={{
            padding: "10px 16px", borderRadius: 14,
            background: "var(--amber-bg)", border: "none",
            color: "var(--amber)", fontSize: 13, fontWeight: 500,
          }}>
            Dữ liệu có thể chưa được cập nhật. Vui lòng tải lại trang nếu cần.
          </div>
        )}
        {children}
      </main>
      <ChatBot />
      <HoverTip />
    </div>
  );
}

export default function DashboardLayout({ children }) {
  return (
    <AuthProvider>
      <Gate>{children}</Gate>
    </AuthProvider>
  );
}
