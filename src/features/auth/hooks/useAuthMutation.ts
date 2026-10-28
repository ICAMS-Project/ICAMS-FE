import { authService } from "../services";
import { useAuthStore } from "../store";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import type {
  AuthResponse,
  CurrentUser,
  JwtPayload,
  LoginRequest,
  RegisterRequest,
  ResendOtpRequest,
  VerifyEmailRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  ChangePasswordRequest,
} from "../types";
import { jwtDecode } from "jwt-decode";
import type { AxiosError } from "axios";
import { QUERY_KEYS } from "@/shared/constants";
import type { UserRole } from "@/shared/types";
import { isSystemAdmin, hasAdminAccess } from "@/shared/utils/role";

const ROLE_CLAIM_KEY =
  "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";

const isUserRole = (value: unknown): value is UserRole => {
  return typeof value === "string" && value.trim().length > 0;
};

const normalizeClaimRoles = (value: unknown): UserRole[] => {
  if (Array.isArray(value)) {
    return value.filter(isUserRole);
  }

  return isUserRole(value) ? [value] : [];
};

const getPreferredRole = (claims: JwtClaims): UserRole | null => {
  const roles = [
    ...normalizeClaimRoles(claims.role),
    ...normalizeClaimRoles(claims.Role),
    ...normalizeClaimRoles(claims[ROLE_CLAIM_KEY]),
  ];

  if (!roles.length) return null;
  const adminRole = roles.find((r) => isSystemAdmin(r));
  if (adminRole) return adminRole;
  return roles[0];
};

type JwtClaims = JwtPayload & {
  role?: UserRole | UserRole[];
  Role?: UserRole | UserRole[];
  [ROLE_CLAIM_KEY]?: UserRole | UserRole[];
};

export const useRegisterMutation = (options?: {
  onSuccess?: (data: unknown) => void;
  onError?: (
    error: AxiosError<{
      errors?: Record<string, string[]>;
      title?: string;
      message?: string;
    }>,
  ) => void;
}) => {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: (userData: RegisterRequest) => authService.register(userData),
    onSuccess: (data: unknown) => {
      const message =
        (data as { message?: string })?.message ||
        "Đăng ký tài khoản thành công!";
      toast.success(message, {
        id: "register-success",
        description:
          "Hệ thống đã gửi mã OTP xác thực về email của bạn. Vui lòng nhập mã để kích hoạt tài khoản.",
        duration: 6000,
      });
      if (options?.onSuccess) {
        options.onSuccess(data);
      } else {
        navigate("/login");
      }
    },
    onError: (
      error: AxiosError<{
        errors?: Record<string, string[]>;
        title?: string;
        message?: string;
      }>,
    ) => {
      const validationErrors = error.response?.data?.errors;
      const firstValidationMessage = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : undefined;

      const errorMessage =
        firstValidationMessage ||
        error.response?.data?.message ||
        error.response?.data?.title ||
        "Đăng ký thất bại, vui lòng thử lại";

      toast.error(errorMessage, { id: "register-error" });
      options?.onError?.(error);
    },
  });
};

export const useLoginMutation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { setAuth, setUser } = useAuthStore();
  const from =
    (location.state as { from?: { pathname: string } })?.from?.pathname ||
    "/dashboard";

  return useMutation<AuthResponse, AxiosError<{ errors?: Record<string, string[]>; title?: string; message?: string }>, LoginRequest>({
    mutationFn: (data) => authService.login(data),
    onSuccess: async (response) => {
      const token = response.access_token || response.accessToken;
      if (!token) {
        toast.error("Không nhận được token xác thực từ máy chủ");
        return;
      }
      const refreshToken = response.refresh_token || response.refreshToken;

      let decoded: JwtClaims | null = null;
      try {
        decoded = jwtDecode<JwtClaims>(token);
      } catch (err) {
        console.warn("Unable to decode JWT token:", err);
      }

      let role = decoded ? getPreferredRole(decoded) : (response.role ?? null);
      const roles = decoded
        ? [
            ...normalizeClaimRoles(decoded.role),
            ...normalizeClaimRoles(decoded.Role),
            ...normalizeClaimRoles(decoded[ROLE_CLAIM_KEY]),
          ]
        : (response.roles || (role ? [role] : []));

      // 1. Lưu token để axios request interceptor nhận token
      setAuth({
        access_token: token,
        refresh_token: refreshToken,
        userId: response.userId || decoded?.sub,
        role,
        roles: response.roles || (roles.length > 0 ? roles : undefined),
        isVerify: response.isVerify ?? true,
      });

      // 2. Fetch profile người dùng ngay lập tức để lấy role chính xác từ backend
      let fetchedUser: CurrentUser | null = null;
      try {
        fetchedUser = await authService.getMe();
        if (fetchedUser) {
          setUser(fetchedUser);
          if (fetchedUser.role) {
            const roleName =
              typeof fetchedUser.role === "object"
                ? fetchedUser.role.name
                : fetchedUser.role;
            if (roleName) role = roleName;
          }
        }
      } catch (err) {
        console.warn("Could not fetch user profile immediately on login:", err);
      }

      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUTH_ME });
      toast.success("Đăng nhập thành công");

      const isAdmin =
        isSystemAdmin(role) ||
        isSystemAdmin(fetchedUser?.role) ||
        isSystemAdmin(response.user?.role) ||
        hasAdminAccess(role, roles);

      if (isAdmin) {
        navigate("/admin", { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    },
    onError: (error) => {
      const validationErrors = error.response?.data?.errors;
      const firstValidationMessage = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : undefined;

      toast.error(
        firstValidationMessage ||
          error.response?.data?.message ||
          error.response?.data?.title ||
          "Đăng nhập thất bại, vui lòng kiểm tra email và mật khẩu",
      );
    },
  });
};

export const useResendOtpMutation = () => {
  return useMutation({
    mutationFn: (data: ResendOtpRequest) => authService.resendOtp(data),
    onSuccess: () => {
      toast.success("Gửi lại mã OTP thành công!", {
        description: "Vui lòng kiểm tra hộp thư email của bạn để lấy mã OTP.",
      });
    },
    onError: (
      error: AxiosError<{
        errors?: Record<string, string[]>;
        title?: string;
        message?: string;
      }>,
    ) => {
      const validationErrors = error.response?.data?.errors;
      const firstValidationMessage = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : undefined;

      toast.error(
        firstValidationMessage ||
          error.response?.data?.message ||
          error.response?.data?.title ||
          "Gửi lại mã OTP thất bại, vui lòng thử lại sau",
      );
    },
  });
};

export const useRefreshMutation = () => {
  const { setAuth } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => authService.refresh(),
    onSuccess: (response) => {
      const token = response.access_token || response.accessToken;
      if (!token) return;
      const refreshToken = response.refresh_token || response.refreshToken;

      let decoded: JwtClaims | null = null;
      try {
        decoded = jwtDecode<JwtClaims>(token);
      } catch (err) {
        console.warn("Unable to decode JWT token:", err);
      }

      const role = decoded ? getPreferredRole(decoded) : (response.role ?? null);
      const roles = decoded
        ? [
            ...normalizeClaimRoles(decoded.role),
            ...normalizeClaimRoles(decoded.Role),
            ...normalizeClaimRoles(decoded[ROLE_CLAIM_KEY]),
          ]
        : (response.roles || (role ? [role] : []));

      setAuth({
        access_token: token,
        refresh_token: refreshToken,
        userId: response.userId || decoded?.sub,
        role,
        roles: response.roles || (roles.length > 0 ? roles : undefined),
        isVerify: response.isVerify ?? true,
      });

      // Refetch user related data
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
};

export const useLogoutMutation = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { clearAuth } = useAuthStore();

  return useMutation({
    mutationFn: () => authService.logout(),

    onSuccess: () => {
      // 1. xoá token
      clearAuth();

      // 2. xoá toàn bộ cache react-query
      queryClient.clear();

      // 3. scroll to top then redirect về login
      if (typeof window !== "undefined") {
        try {
          window.scrollTo({ top: 0, left: 0 });
        } catch {
          // ignore
        }
      }
      navigate("/login");
      toast.info("Đăng xuất thành công");
    },

    onError: () => {
      // Dù API lỗi vẫn logout để đảm bảo UX
      clearAuth();
      queryClient.clear();
      if (typeof window !== "undefined") {
        try {
          window.scrollTo({ top: 0, left: 0 });
        } catch {
          // ignore
        }
      }
      navigate("/login");
    },
  });
};

export const useVerifyEmailMutation = (options?: {
  onSuccess?: () => void;
}) => {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: (data: VerifyEmailRequest) => authService.verifyEmail(data),
    onSuccess: (data: unknown) => {
      const message =
        (data as { message?: string })?.message ||
        "Xác thực email thành công! Tài khoản của bạn đã được kích hoạt.";
      toast.success(message, {
        id: "verify-success",
        description: "Hãy đăng nhập để tiếp tục sử dụng hệ thống.",
      });
      if (options?.onSuccess) {
        options.onSuccess();
      } else {
        navigate("/login");
      }
    },
    onError: (
      error: AxiosError<{
        errors?: Record<string, string[]>;
        title?: string;
        message?: string;
      }>,
    ) => {
      const validationErrors = error.response?.data?.errors;
      const firstValidationMessage = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : undefined;

      const errorMessage =
        firstValidationMessage ||
        error.response?.data?.message ||
        error.response?.data?.title ||
        "Xác thực email thất bại, vui lòng kiểm tra lại mã OTP";

      toast.error(errorMessage, { id: "verify-error" });
    },
  });
};

export const useForgotPasswordMutation = (options?: {
  onSuccess?: (data: unknown) => void;
  onError?: (
    error: AxiosError<{
      errors?: Record<string, string[]>;
      title?: string;
      message?: string;
    }>,
  ) => void;
}) => {
  return useMutation({
    mutationFn: (data: ForgotPasswordRequest) => authService.forgotPassword(data),
    onSuccess: (data) => {
      toast.success("Đã gửi yêu cầu đặt lại mật khẩu!", {
        id: "forgot-success",
        description: "Vui lòng kiểm tra email của bạn để lấy mã OTP đặt lại mật khẩu.",
      });
      options?.onSuccess?.(data);
    },
    onError: (
      error: AxiosError<{
        errors?: Record<string, string[]>;
        title?: string;
        message?: string;
      }>,
    ) => {
      const validationErrors = error.response?.data?.errors;
      const firstValidationMessage = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : undefined;

      const errorMessage =
        firstValidationMessage ||
        error.response?.data?.message ||
        error.response?.data?.title ||
        "Gửi yêu cầu thất bại, vui lòng kiểm tra lại email";

      toast.error(errorMessage, { id: "forgot-error" });
      options?.onError?.(error);
    },
  });
};


export const useResetPasswordMutation = (options?: {
  onSuccess?: (data: unknown) => void;
  onError?: (
    error: AxiosError<{
      errors?: Record<string, string[]>;
      title?: string;
      message?: string;
    }>,
  ) => void;
}) => {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: (data: ResetPasswordRequest) => authService.resetPassword(data),
    onSuccess: (data: unknown) => {
      const message =
        (data as { message?: string })?.message ||
        "Đặt lại mật khẩu thành công!";
      toast.success(message, {
        id: "reset-success",
        description: "Vui lòng đăng nhập với mật khẩu mới của bạn.",
      });
      options?.onSuccess?.(data);
      if (!options?.onSuccess) {
        navigate("/login");
      }
    },
    onError: (
      error: AxiosError<{
        errors?: Record<string, string[]>;
        title?: string;
        message?: string;
      }>,
    ) => {
      const validationErrors = error.response?.data?.errors;
      const firstValidationMessage = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : undefined;

      const errorMessage =
        firstValidationMessage ||
        error.response?.data?.message ||
        error.response?.data?.title ||
        "Đặt lại mật khẩu thất bại, vui lòng thử lại";

      toast.error(errorMessage, { id: "reset-error" });
      options?.onError?.(error);
    },
  });
};

export const useChangePasswordMutation = (options?: {
  onSuccess?: (data: unknown) => void;
  onError?: (
    error: AxiosError<{
      errors?: Record<string, string[]>;
      title?: string;
      message?: string;
    }>,
  ) => void;
}) => {
  return useMutation({
    mutationFn: (data: ChangePasswordRequest) => authService.changePassword(data),
    onSuccess: (data: unknown) => {
      const message =
        (data as { message?: string })?.message ||
        "Đổi mật khẩu thành công!";
      toast.success(message, { id: "change-success" });
      options?.onSuccess?.(data);
    },
    onError: (
      error: AxiosError<{
        errors?: Record<string, string[]>;
        title?: string;
        message?: string;
      }>,
    ) => {
      const validationErrors = error.response?.data?.errors;
      const firstValidationMessage = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : undefined;

      const errorMessage =
        firstValidationMessage ||
        error.response?.data?.message ||
        error.response?.data?.title ||
        "Đổi mật khẩu thất bại, vui lòng kiểm tra lại mật khẩu cũ";

      toast.error(errorMessage, { id: "change-error" });
      options?.onError?.(error);
    },
  });
};


