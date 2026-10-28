import { useAuthStore } from "@/features/auth/store";
import { isSystemAdmin } from "@/shared/utils/role";
import { Navigate } from "react-router-dom";

interface GuestRouteProps {
  children: React.ReactNode;
}

export function GuestRoute({ children }: GuestRouteProps) {
  const { access_token, role, user } = useAuthStore();
  const currentRole = user?.role || role;

  if (access_token) {
    const redirectTo = isSystemAdmin(currentRole) ? "/admin" : "/dashboard";
    return <Navigate to={redirectTo} replace />;
  }
  return <>{children}</>;
}
