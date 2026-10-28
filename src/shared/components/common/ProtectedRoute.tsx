import { useAuthStore } from "@/features/auth/store";
import type { UserRole } from "@/shared/types";
import { isSystemAdmin, extractRoleName } from "@/shared/utils/role";
import { Navigate, useLocation } from "react-router-dom";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  const location = useLocation();
  const { access_token, role, user, isVerify } = useAuthStore();
  const currentRole = user?.role || role;

  if (!access_token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const isIdentifyRoute = location.pathname.startsWith("/identify");
  if (!isVerify && !isSystemAdmin(currentRole) && !isIdentifyRoute) {
    return <Navigate to="/identify/create" replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const isAllowed = allowedRoles.some((allowed) => {
      if (isSystemAdmin(allowed)) return isSystemAdmin(currentRole);
      return (
        extractRoleName(allowed).toLowerCase() ===
        extractRoleName(currentRole).toLowerCase()
      );
    });

    if (!isAllowed) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  return <>{children}</>;
}
