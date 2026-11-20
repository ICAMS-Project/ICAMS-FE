import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import Header from "./Header";
import { Sidebar } from "./Sidebar";
import { useAuthStore } from "@/features/auth/store";
import { useGetMeQuery } from "@/features/auth/hooks";
import { isSystemAdmin } from "@/shared/utils/role";
import { WorkspaceBackground } from "@/shared/components/common/WorkspaceBackground";
import { CustomerOnboardingGuide } from "@/shared/components/common/CustomerOnboardingGuide";

export function UserLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { access_token, role, user } = useAuthStore();
  const { data: meUser, isLoading } = useGetMeQuery();
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const currentUser = meUser || user;
  const currentRole = currentUser?.role || role;
  const isAdmin = isSystemAdmin(currentRole);

  useEffect(() => {
    if (access_token && isAdmin) {
      navigate("/admin", { replace: true });
    }
  }, [access_token, isAdmin, navigate]);

  // 1. Kiểm tra xác thực đăng nhập
  if (!access_token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 2. Nếu là System Admin, tuyệt đối không được chuyển qua UserLayout, chuyển ngay sang AdminLayout
  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  // 3. Nếu đang load user lần đầu mà chưa xác định được vai trò, hiển thị loading nhẹ nhàng để tránh nhấp nháy
  if (isLoading && !user && !role) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-xs font-semibold text-muted-foreground">Đang tải không gian làm việc...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      {/* Fixed Sidebar */}
      <div className="hidden lg:block shrink-0 h-full">
        <Sidebar />
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative flex w-fit max-w-[85vw] flex-col bg-background shadow-2xl h-full">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="absolute right-3 top-4 z-50 rounded-lg p-1.5 text-muted-foreground hover:bg-muted cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="size-5" />
            </button>
            <Sidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex flex-1 flex-col w-full min-w-0 h-full overflow-hidden">
        <Header
          onOpenGuide={() => setIsGuideOpen(true)}
          onToggleMobileSidebar={() => setMobileSidebarOpen(true)}
        />
        
        <main className="relative flex-1 w-full overflow-y-auto">
          <WorkspaceBackground />
          <div className="relative z-10">
            <Outlet />
          </div>
        </main>
      </div>

      <CustomerOnboardingGuide
        open={isGuideOpen}
        onOpenChange={setIsGuideOpen}
      />
    </div>
  );
}
