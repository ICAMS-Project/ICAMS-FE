import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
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
      {/* Main Content Wrapper */}
      <div className="flex flex-1 flex-col w-full min-w-0 h-full overflow-hidden">
        <Header onOpenGuide={() => setIsGuideOpen(true)} />
        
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
