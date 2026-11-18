import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  AppNotification,
  GetNotificationsQueryParams,
  NotificationListResponse,
  UnreadCountResponse,
  MarkAllReadResponse,
  DeleteNotificationResponse,
} from "./types";

export const notificationService = {
  /**
   * GET /notifications - Lấy danh sách thông báo của người dùng hiện tại
   * Hỗ trợ phân trang (page, limit) và lọc theo trạng thái đã đọc (isRead)
   */
  async getAll(
    params?: GetNotificationsQueryParams
  ): Promise<NotificationListResponse> {
    const queryParams: Record<string, string | number | boolean> = {
      page: params?.page ?? 1,
      limit: params?.limit ?? 20,
    };

    if (typeof params?.isRead === "boolean") {
      queryParams.isRead = params.isRead;
    }

    const response = (await apiClient.get<NotificationListResponse>(
      API_ENDPOINTS.NOTIFICATIONS.BASE,
      { params: queryParams }
    )) as unknown as
      | AppNotification[]
      | {
          data?: AppNotification[];
          notifications?: AppNotification[];
          total?: number;
          unreadCount?: number;
          page?: number;
          limit?: number;
          totalPages?: number;
        };

    // Xử lý chuẩn cấu trúc trả về từ BE (hoặc trường hợp trả mảng trực tiếp)
    if (Array.isArray(response)) {
      const unreadCount = response.filter((n: AppNotification) => !n.isRead).length;
      return {
        data: response,
        total: response.length,
        unreadCount,
        page: Number(queryParams.page),
        limit: Number(queryParams.limit),
        totalPages: 1,
      };
    }

    const list: AppNotification[] = Array.isArray(response?.data)
      ? response.data
      : Array.isArray(response?.notifications)
      ? response.notifications
      : [];

    const total =
      typeof response?.total === "number" ? response.total : list.length;
    const unreadCount =
      typeof response?.unreadCount === "number"
        ? response.unreadCount
        : list.filter((n) => !n.isRead).length;
    const page =
      typeof response?.page === "number"
        ? response.page
        : Number(queryParams.page);
    const limit =
      typeof response?.limit === "number"
        ? response.limit
        : Number(queryParams.limit);
    const totalPages =
      typeof response?.totalPages === "number"
        ? response.totalPages
        : Math.max(1, Math.ceil(total / limit));

    return {
      data: list,
      total,
      unreadCount,
      page,
      limit,
      totalPages,
    };
  },

  /**
   * GET /notifications/unread-count - Lấy số lượng thông báo chưa đọc của người dùng hiện tại
   */
  async getUnreadCount(): Promise<UnreadCountResponse> {
    const response = (await apiClient.get<UnreadCountResponse>(
      API_ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT
    )) as unknown as
      | number
      | { unreadCount?: number; data?: { unreadCount?: number } };

    if (typeof response === "number") {
      return { unreadCount: response };
    }

    return {
      unreadCount:
        typeof response?.unreadCount === "number"
          ? response.unreadCount
          : typeof response?.data?.unreadCount === "number"
          ? response.data.unreadCount
          : 0,
    };
  },

  /**
   * PATCH /notifications/{id}/read - Đánh dấu 1 thông báo cụ thể là đã đọc
   */
  async markAsRead(id: string): Promise<AppNotification> {
    const response = (await apiClient.patch<AppNotification>(
      API_ENDPOINTS.NOTIFICATIONS.MARK_READ(id)
    )) as unknown as { data?: AppNotification; notification?: AppNotification } | AppNotification;
    const resObj = response as { data?: AppNotification; notification?: AppNotification };
    return (resObj?.data || resObj?.notification || response) as AppNotification;
  },

  /**
   * PATCH /notifications/read-all - Đánh dấu TẤT CẢ thông báo của người dùng là đã đọc
   */
  async markAllAsRead(): Promise<MarkAllReadResponse> {
    const response = (await apiClient.patch<MarkAllReadResponse>(
      API_ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ
    )) as unknown as { data?: MarkAllReadResponse } | MarkAllReadResponse;
    const resObj = response as { data?: MarkAllReadResponse };
    return (resObj?.data || response || { success: true }) as MarkAllReadResponse;
  },

  /**
   * DELETE /notifications/{id} - Xóa 1 thông báo theo ID
   */
  async delete(id: string): Promise<DeleteNotificationResponse> {
    const response = (await apiClient.delete<DeleteNotificationResponse>(
      API_ENDPOINTS.NOTIFICATIONS.DELETE(id)
    )) as unknown as { data?: DeleteNotificationResponse } | DeleteNotificationResponse;
    const resObj = response as { data?: DeleteNotificationResponse };
    return (resObj?.data || response || { success: true }) as DeleteNotificationResponse;
  },
};

