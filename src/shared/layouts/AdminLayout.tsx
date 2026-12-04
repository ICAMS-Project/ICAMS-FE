import { useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { AdminHeader } from "./AdminHeader";
import { AdminSidebar } from "./AdminSidebar";
import { useAuthStore } from "@/features/auth/store";
import { useGetMeQuery } from "@/features/auth/hooks";
import { isSystemAdmin } from "@/shared/utils/role";
import { WorkspaceBackground } from "@/shared/components/common/WorkspaceBackground";
import { RagFloatingWidget } from "@/features/rag-chat-message";
import { X } from "lucide-react";

export function AdminLayout() {
  const location = useLocation();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const { access_token, role, user } = useAuthStore();
  const { data: meUser } = useGetMeQuery();

  const currentUser = meUser || user;
  const currentRole = currentUser?.role || role;

  // 1. Kiểm tra xác thực đăng nhập: chưa đăng nhập thì chuyển hướng về trang login
  if (!access_token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 2. Kiểm tra role: nếu KHÔNG PHẢI system admin thì chuyển hướng về /dashboard của UserLayout
  if (!isSystemAdmin(currentRole)) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      {/* Desktop Fixed Sidebar */}
      <div className="hidden lg:block shrink-0 h-full">
        <AdminSidebar />
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileSidebarOpen(false)}
          />
          {/* Drawer content */}
          <div className="relative flex w-full max-w-xs flex-1 flex-col bg-card shadow-2xl h-full">
            <button
              onClick={() => setMobileSidebarOpen(false)}
              className="absolute right-3 top-3 z-50 rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
            >
              <X className="size-5" />
            </button>
            <AdminSidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col w-full min-w-0 h-full overflow-hidden">
        <AdminHeader onToggleMobileSidebar={() => setMobileSidebarOpen(true)} />

        <main className="relative flex-1 w-full overflow-y-auto">
          <WorkspaceBackground />
          <div className="relative z-10">
            <Outlet />
          </div>
        </main>
      </div>

      <RagFloatingWidget />
    </div>
  );
}
export default AdminLayout;
