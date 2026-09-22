import apiClient from "@/lib/axios";
import type { RegisterDto, LoginRequest, AuthResponse } from "./types";
import { API_ENDPOINTS } from "@/shared/constants";
//1> dinh nghia

export const authService = {
  //Login
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    if (credentials.email === "mh1305@gmail.com" && credentials.password === "User123") {
      // Giả lập delay mạng
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve({
            access_token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJtb2NrX3VzZXJfaWRfMSIsImVtYWlsIjoibWgxMzA1QGdtYWlsLmNvbSIsInJvbGUiOiJVc2VyIn0.mock_signature",
            refresh_token: "mock_refresh_token_67890",
            userId: "mock_user_id_1",
            role: "User", // giả lập role
          } as AuthResponse);
        }, 1000);
      });
    }

    // Nếu không đúng thì gọi API thật hoặc mock lỗi
    return new Promise((_, reject) => {
      setTimeout(() => {
        reject(new Error("Invalid email or password"));
      }, 1000);
    });
    // return apiClient.post<AuthResponse>(
    //   API_ENDPOINTS.AUTH.LOGIN,
    //   credentials,
    // ) as unknown as Promise<AuthResponse>;
  },
  async register(data: RegisterDto): Promise<AuthResponse> {
    const formData = new FormData();
    formData.append("Email", data.email);
    formData.append("FullName", data.fullName ?? "");
    formData.append("Password", data.password);
    formData.append("PhoneNumber", data.phoneNumber);

    if (data.userName?.trim()) {
      formData.append("UserName", data.userName.trim());
    }

    return apiClient.post<AuthResponse>(API_ENDPOINTS.AUTH.REGISTER, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }) as unknown as Promise<AuthResponse>;
  },
  async logout(): Promise<void> {
    await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT);
  },
  async refresh(): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>(
      API_ENDPOINTS.AUTH.REFRESH
    ) as unknown as Promise<AuthResponse>;
  },
};
