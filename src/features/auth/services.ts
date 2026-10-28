import apiClient from "@/lib/axios";
import type {
  RegisterRequest,
  LoginRequest,
  AuthResponse,
  CurrentUser,
  ResendOtpRequest,
  RefreshTokenRequest,
  VerifyEmailRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  ChangePasswordRequest,
} from "./types";
import { API_ENDPOINTS } from "@/shared/constants";
import { useAuthStore } from "./store";

export const authService = {
  // Lấy thông tin tài khoản hiện tại
  async getMe(): Promise<CurrentUser> {
    const response = await apiClient.get<CurrentUser>(API_ENDPOINTS.AUTH.ME);
    return response as unknown as CurrentUser;
  },

  // Đăng nhập (chỉ khi tài khoản đã xác thực)
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>(
      API_ENDPOINTS.AUTH.LOGIN,
      credentials,
    );
    return response as unknown as AuthResponse;
  },

  // Đăng ký tài khoản (hệ thống sẽ gửi OTP về email)
  async register(data: RegisterRequest): Promise<AuthResponse | unknown> {
    const response = await apiClient.post(
      API_ENDPOINTS.AUTH.REGISTER,
      data,
    );
    return response;
  },

  // Đăng xuất
  async logout(): Promise<void> {
    await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT);
  },

  // Cấp lại Access Token mới bằng Refresh Token
  async refresh(payload?: RefreshTokenRequest): Promise<AuthResponse> {
    const refreshToken =
      payload?.refreshToken || useAuthStore.getState().refresh_token || "";
    const response = await apiClient.post<AuthResponse>(
      API_ENDPOINTS.AUTH.REFRESH,
      refreshToken ? { refreshToken } : {},
    );
    return response as unknown as AuthResponse;
  },

  // Gửi lại mã OTP qua email (nếu chưa xác thực)
  async resendOtp(data: ResendOtpRequest): Promise<unknown> {
    const response = await apiClient.post(
      API_ENDPOINTS.AUTH.RESEND_OTP,
      data,
    );
    return response;
  },

  // Xác thực email bằng OTP và kích hoạt tài khoản
  async verifyEmail(data: VerifyEmailRequest): Promise<unknown> {
    const response = await apiClient.post(
      API_ENDPOINTS.AUTH.VERIFY_EMAIL,
      data,
    );
    return response;
  },

  // Bước 1: Quên mật khẩu (Yêu cầu gửi mã OTP)
  async forgotPassword(data: ForgotPasswordRequest): Promise<unknown> {
    const response = await apiClient.post(
      API_ENDPOINTS.AUTH.FORGOT_PASSWORD,
      data,
    );
    return response;
  },

  // Bước 2: Đặt lại mật khẩu mới bằng mã OTP
  async resetPassword(data: ResetPasswordRequest): Promise<unknown> {
    const response = await apiClient.post(
      API_ENDPOINTS.AUTH.RESET_PASSWORD,
      data,
    );
    return response;
  },

  // Đổi mật khẩu (dành cho user đã đăng nhập)
  async changePassword(data: ChangePasswordRequest): Promise<unknown> {
    const response = await apiClient.post(
      API_ENDPOINTS.AUTH.CHANGE_PASSWORD,
      data,
    );
    return response;
  },
};
