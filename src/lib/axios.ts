import axios from "axios";
import { useAuthStore } from "@/features/auth/store";
import { env } from "./env";
import { API_ENDPOINTS } from "@/shared/constants";
import { toast } from "sonner";

//Create axios instance
const apiClient = axios.create({
  baseURL: env.API_URL,
  timeout: 0, // 0 = Không giới hạn thời gian chờ (No timeout) để hỗ trợ tải tệp dung lượng lớn (>800MB)
  withCredentials: true, // cho phép gửi cookie (refresh token) trong các request
});

//request Interceptor: attach token
apiClient.interceptors.request.use((config) => {
  const access_token = useAuthStore.getState().access_token; // dung getState vi ts la tinh chi lay gia tri, kh phai tsx nen kh dc dung hook, dung hook no re render
  if (access_token) {
    config.headers.Authorization = `Bearer ${access_token}`;
  }
  return config;
});

/**
 * Response Interceptor
 *
 *
 *
 */

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const proccessQueue = (error: unknown, token: string | null) => {
  failedQueue.forEach((p) => {
    if (token) {
      p.resolve(token);
    } else {
      p.reject(error);
    }
  });
  failedQueue = [];
};
//response Interceptor
apiClient.interceptors.response.use(
  //xu li data BE tra
  (response) => {
    if (
      response.data &&
      typeof response.data === "object" &&
      response.data.data !== undefined
    ) {
      // Gắn meta trực tiếp vào response.data.data nếu backend trả kèm meta phân trang
      if (
        response.data.meta !== undefined &&
        typeof response.data.data === "object" &&
        response.data.data !== null
      ) {
        try {
          (response.data.data as { meta?: unknown }).meta = response.data.meta;
        } catch {
          // ignore
        }
      }
      return response.data.data;
    }
    return response.data;
  },

  //
  async (error) => {
    const originalRequest = error.config;
    const hasAccessToken = !!useAuthStore.getState().access_token;
    const isExcludedFromRefresh =
      originalRequest.url?.includes("/auth/login") ||
      originalRequest.url?.includes("/auth/register") ||
      originalRequest.url?.includes("/auth/refresh") ||
      originalRequest.url?.includes("/auth/resend-otp") ||
      originalRequest.url?.includes("/auth/verify-email") ||
      originalRequest.url?.includes("/auth/forgot-password") ||
      originalRequest.url?.includes("/auth/reset-password");
    const is401 = error.response?.status === 401;
    const is403 = error.response?.status === 403;
    const notRetriedYet = !originalRequest._retry;
    // tránh loop vô hạn
    if ((is401 || is403) && hasAccessToken && !isExcludedFromRefresh && notRetriedYet) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          //Luu resolve va reject vao queue de cho
          failedQueue.push({ resolve, reject });
          //Promise nay se treo cho toi khi
          //ProccessQueue duoc goi sau khi refresh xong
        }).then((token) => {
          //khi refresh xong,retry request nay vs token moi
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return apiClient(originalRequest);
        });
      }
      originalRequest._retry = true;
      isRefreshing = true;
      try {
        const storedRefreshToken = useAuthStore.getState().refresh_token;
        const refreshUrl = `${env.API_URL.replace(/\/+$/, "")}${API_ENDPOINTS.AUTH.REFRESH}`;
        const res = await axios.post(
          refreshUrl,
          storedRefreshToken ? { refreshToken: storedRefreshToken } : {},
          { withCredentials: true },
        );
        const data = res.data?.data ?? res.data;
        const newToken: string = data?.access_token ?? data?.accessToken;
        const newRefreshToken: string | undefined =
          data?.refresh_token ?? data?.refreshToken ?? storedRefreshToken ?? undefined;
        useAuthStore.getState().setAuth({
          access_token: newToken,
          refresh_token: newRefreshToken,
          userId: useAuthStore.getState().userId ?? undefined,
          role: useAuthStore.getState().role,
          isVerify: useAuthStore.getState().isVerify,
          user: useAuthStore.getState().user,
        });
        proccessQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        proccessQueue(refreshError, null);
        useAuthStore.getState().clearAuth();
        toast.error("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại");
        window.location.href = "/login";
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
    const message =
      error.response?.data?.message ??
      error.message ??
      "Đã có lỗi xảy ra, vui lòng thử lại"; //?? la chap nhan cho rong, rong thi chay qua cai sau
    const isLogoutEndpoint = originalRequest.url?.includes("/auth/logout");
    const isAuthEndpoint = originalRequest.url?.includes("/auth");
    const isMissingDefaultVoiceProfile =
      originalRequest.url?.includes("/profiles/my-default") &&
      error.response?.status === 404;
    if (!isLogoutEndpoint && !isAuthEndpoint && !isMissingDefaultVoiceProfile) {
      toast.error(message, { id: message });
    }
    return Promise.reject(error);
  },
);

export default apiClient;
