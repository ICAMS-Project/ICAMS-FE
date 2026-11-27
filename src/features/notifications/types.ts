// 1. Toàn bộ 9 loại type thông báo trong hệ thống (theo FE_NOTIFICATIONS_GUIDE.md)
export type NotificationType =
  | "chat_message"              // Có tin nhắn chat hỗ trợ mới
  | "support_ticket"            // Có ticket hỗ trợ mới (dành cho Admin)
  | "workspace_invite"          // Lời mời tham gia Workspace
  | "meeting_invite"            // Lời mời tham gia cuộc họp
  | "upload_completed"          // Tải lên audio & phân tách âm thanh thành công
  | "analyze_completed"         // AI bóc băng (STT) & nhận diện người nói hoàn tất
  | "summary_completed"         // AI LLM tóm tắt cuộc họp & Action Items hoàn tất
  | "request_revision_created"  // Có yêu cầu chỉnh sửa biên bản mới (gửi cho Manager)
  | "request_revision_updated"; // Yêu cầu chỉnh sửa biên bản được cập nhật (gửi cho Secretary)

// 2. Object tham chiếu cuộc họp & người dùng
export interface MeetingInformationRef {
  id: string;
  title?: string;
  meetingDate?: string;
  scheduledStart?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export interface UserRef {
  id: string;
  fullName?: string;
  email?: string;
  [key: string]: unknown;
}

// 3. Object chi tiết của 1 thông báo
export interface AppNotification {
  id: string;                              // UUID
  title: string;                           // Tiêu đề ngắn gọn
  message: string;                         // Nội dung chi tiết
  type: NotificationType | string;         // Phân loại thông báo
  isRead: boolean;                         // Trạng thái đã đọc hay chưa
  createdAt: string;                       // ISO 8601 Timestamp
  meetingInformationId?: string | null;         // ID cuộc họp (nếu có)
  meetingInformation?: MeetingInformationRef | null; // Tham chiếu cuộc họp (nếu có)
  user?: UserRef;                          // Người nhận
}

// 4. Query Parameters cho GET /notifications
export interface GetNotificationsQueryParams {
  isRead?: boolean;
  page?: number;
  limit?: number;
}

// 5. Phản hồi API lấy danh sách phân trang (GET /notifications)
export interface NotificationListResponse {
  data: AppNotification[];
  total: number;
  unreadCount: number;
  page: number;
  limit: number;
  totalPages: number;
}

// 6. Phản hồi API đếm số lượng chưa đọc (GET /notifications/unread-count)
export interface UnreadCountResponse {
  unreadCount: number;
}

// 7. Phản hồi API đánh dấu tất cả đã đọc (PATCH /notifications/read-all)
export interface MarkAllReadResponse {
  success?: boolean;
  message?: string;
}

// 8. Phản hồi API xóa thông báo (DELETE /notifications/{id})
export interface DeleteNotificationResponse {
  success?: boolean;
  message?: string;
}

