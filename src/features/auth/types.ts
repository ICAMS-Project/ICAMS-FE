import type { UserRole } from "@/shared/types";

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
}

export type RegisterDto = RegisterRequest;

export interface ResendOtpRequest {
  email: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface VerifyEmailRequest {
  email: string;
  otp: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  otp: string;
  newPassword: string;
}

export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
}

export interface RoleInfo {
  id: string;
  name: string;
  isActive: string;
}

export interface CurrentUser {
  id: string;
  fullName: string;
  email: string;
  passwordHash?: string;
  isActive: string;
  createdAt: string;
  updatedAt: string;
  phoneNumber?: string | null;
  phone?: string | null;
  birthday?: string;
  profilePicture?: string;
  refreshToken?: string;
  refreshTokenExpiresAt?: string;
  profiles?: unknown[];
  role: RoleInfo | UserRole;
  roles?: (RoleInfo | UserRole)[];
}

export type User = CurrentUser;

export interface AuthResponse {
  access_token?: string;
  accessToken?: string;
  refresh_token?: string;
  refreshToken?: string;
  userId?: string;
  role?: UserRole;
  roles?: UserRole[];
  user?: CurrentUser | {
    id: string;
    email: string;
    fullName?: string;
    role?: UserRole;
  };
  subcription?: {
    hasActiveSubscription: boolean;
    subscriptionType?: string;
  };
  isVerify?: boolean;
}

export interface RegisterResponse {
  access_token?: string;
  refresh_token?: string;
  message?: string;
}

export interface AuthState {
  access_token: string | null;
  refresh_token: string | null;
  userId: string | null;
  role: UserRole | null;
  roles: UserRole[];
  isVerify: boolean;
  user: CurrentUser | null;
}

export interface AuthActions {
  setAuth: (payload: {
    access_token: string;
    refresh_token?: string;
    userId?: string;
    role: UserRole | null;
    roles?: UserRole[];
    isVerify?: boolean;
    user?: CurrentUser | null;
  }) => void;
  setUser: (user: CurrentUser | null) => void;
  setIsVerify: (isVerify: boolean) => void;
  clearAuth: () => void;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  roles?: UserRole[];
}
