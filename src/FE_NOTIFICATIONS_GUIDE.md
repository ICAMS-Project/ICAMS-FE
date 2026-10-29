# TÀI LIỆU HỆ THỐNG THÔNG BÁO TOÀN DIỆN CHO FRONTEND (ICAMS NOTIFICATIONS GUIDE)

> **Dành cho đội ngũ phát triển Frontend (React / Vue / Next.js / Mobile App)**  
> **Phiên bản:** 2.0 (Cập nhật đầy đủ 9 loại thông báo, REST API, WebSocket realtime và luồng điều hướng UI)  
> **Backend Host:** `http://localhost:7894` *(hoặc IP Server theo môi trường)*  
> **Swagger API Document:** `http://localhost:7894/api`  

---

## MỤC LỤC
1. [Kiến trúc & Cơ chế hoạt động](#1-kiến-trúc--cơ-chế-hoạt-động)
2. [Cấu trúc dữ liệu & TypeScript Interfaces](#2-cấu-trúc-dữ-liệu--typescript-interfaces)
3. [Bảng tra cứu toàn bộ 9 loại thông báo (`type`)](#3-bảng-tra-cứu-toàn-bộ-9-loại-thông-báo-type)
4. [Các thông báo vệ tinh & Email liên quan](#4-các-thông-báo-vệ-tinh--email-liên-quan)
5. [Đặc tả REST API chi tiết](#5-đặc-tả-rest-api-chi-tiết)
6. [Đặc tả WebSocket Realtime (Socket.io)](#6-đặc-tả-websocket-realtime-socketio)
7. [Quy chuẩn UI/UX & Routing khi tương tác](#7-quy-chuẩn-uiux--routing-khi-tương-tác)
8. [Code mẫu Frontend hoàn chỉnh (React Hook + Component)](#8-code-mẫu-frontend-hoàn-chỉnh-react-hook--component)
9. [Checklist kiểm thử tích hợp cho FE](#9-checklist-kiểm-thử-tích-hợp-cho-fe)

---

## 1. KIẾN TRÚC & CƠ CHẾ HOẠT ĐỘNG

Hệ thống thông báo của ICAMS hoạt động theo mô hình **Hybrid (REST API + WebSocket Realtime)**:
1. **Lưu trữ bền vững (Persistence)**: Mọi thông báo đều được lưu vào cơ sở dữ liệu (PostgreSQL) qua bảng `notifications`.
2. **Đẩy tức thời (Push Notification)**: Đồng thời khi tạo xong, Backend dùng EventEmitter phát sự kiện cho `ChatGateway` (Socket.IO) để gửi thẳng đến phòng riêng của người nhận `user_{userId}`.
3. **Đồng bộ trạng thái**:
   - Khi vừa tải trang / F5: FE gọi REST API `GET /notifications` và `GET /notifications/unread-count`.
   - Khi đang sử dụng app: FE lắng nghe sự kiện Socket `new_notification` để cập nhật badge số đỏ (+1) và hiện Toast thông báo.

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng thao tác
    participant Service as Backend Service (Upload/AI/Meeting...)
    participant NotifService as NotificationsService
    participant DB as PostgreSQL (notifications)
    participant Gateway as ChatGateway (Socket.IO)
    actor FE as Frontend Client

    User->>Service: Thực hiện hành động (Mời họp, duyệt biên bản, AI xong...)
    Service->>NotifService: createAndSend({ userId, title, message, type, meetingRecordId })
    NotifService->>DB: Lưu bản ghi thông báo (is_read = false)
    DB-->>NotifService: Saved Notification Object
    NotifService->>Gateway: notificationEmitter.emit('send_notification')
    Gateway->>FE: socket.to("user_{userId}").emit("new_notification", data)
    Note over FE: 1. Tăng Badge unreadCount (+1)<br/>2. Hiện popup Toast góc màn hình<br/>3. Chèn vào đầu Notification Dropdown
```

---

## 2. CẤU TRÚC DỮ LIỆU & TYPESCRIPT INTERFACES

Frontend nên khai báo các TypeScript type chuẩn dưới đây để đảm bảo Type-safety:

```typescript
// 1. Toàn bộ 9 loại type thông báo trong hệ thống
export type NotificationType =
  | 'chat_message'              // Có tin nhắn chat hỗ trợ mới
  | 'support_ticket'            // Có ticket hỗ trợ mới (dành cho Admin)
  | 'workspace_invite'          // Lời mời tham gia Workspace
  | 'meeting_invite'            // Lời mời tham gia cuộc họp
  | 'upload_completed'          // Tải lên audio & phân tách âm thanh thành công
  | 'analyze_completed'         // AI bóc băng (STT) & nhận diện người nói hoàn tất
  | 'summary_completed'         // AI LLM tóm tắt cuộc họp & Action Items hoàn tất
  | 'request_revision_created'  // Có yêu cầu chỉnh sửa biên bản mới (gửi cho Manager)
  | 'request_revision_updated'; // Yêu cầu chỉnh sửa biên bản được cập nhật (gửi cho Secretary)

// 2. Object chi tiết của 1 thông báo
export interface MeetingRecordRef {
  id: string;
  title?: string;
  createdAt?: string;
  [key: string]: any;
}

export interface UserRef {
  id: string;
  fullName?: string;
  email?: string;
  [key: string]: any;
}

export interface AppNotification {
  id: string;                         // UUID
  title: string;                      // Tiêu đề ngắn gọn
  message: string;                    // Nội dung chi tiết
  type: NotificationType | string;    // Phân loại thông báo
  isRead: boolean;                    // Trạng thái đã đọc hay chưa
  createdAt: string;                  // ISO 8601 Timestamp
  meetingRecord?: MeetingRecordRef | null; // Tham chiếu cuộc họp (nếu có)
  user?: UserRef;                     // Người nhận
}

// 3. Phản hồi API lấy danh sách phân trang
export interface NotificationListResponse {
  data: AppNotification[];
  total: number;
  unreadCount: number;
  page: number;
  limit: number;
  totalPages: number;
}

// 4. Phản hồi API đếm số lượng chưa đọc
export interface UnreadCountResponse {
  unreadCount: number;
}
```

---

## 3. BẢNG TRA CỨU TOÀN BỘ 9 LOẠI THÔNG BÁO (`type`)

Dưới đây là chi tiết cụ thể 9 loại thông báo được phát sinh từ Backend:

| # | Mã `type` | Người nhận | Điều kiện kích hoạt trong Backend | Tiêu đề (`title`) | Mẫu nội dung (`message`) | Dữ liệu đính kèm |
|---|---|---|---|---|---|---|
| **1** | **`chat_message`** | Khách hàng hoặc Admin phụ trách | Khi có tin nhắn mới trong Ticket Room (`chat-messages.service.ts`):<br/>- Khách nhắn -> gửi cho Admin<br/>- Admin nhắn -> gửi cho Khách | `Tin nhắn mới từ khách hàng` hoặc `Tin nhắn mới từ bộ phận hỗ trợ` | `[Tên người gửi]: [Nội dung rút gọn 60 ký tự...]` | Không có `meetingRecordId` |
| **2** | **`support_ticket`** | Tất cả tài khoản có role `system admin` | Khi khách hàng mở mới 1 Ticket hỗ trợ (`ticket-rooms.service.ts`) | `Yêu cầu hỗ trợ mới` | `Khách hàng [Họ Tên] đã mở yêu cầu hỗ trợ: "[Tiêu đề ticket]"` | Không có `meetingRecordId` |
| **3** | **`workspace_invite`** | Người dùng được mời | Khi Admin/Manager gán user vào Workspace qua API `POST /workspaces/:id/users` | `Lời mời tham gia Workspace` | `Bạn đã được thêm vào không gian làm việc "[Tên Workspace]" với vai trò [Mana / member].` | Không có `meetingRecordId` |
| **4** | **`meeting_invite`** | Người dùng được mời | Khi người dùng được thêm vào cuộc họp qua API `POST /meeting-records/:id/users` | `Lời mời tham gia cuộc họp` | `Bạn đã được thêm vào cuộc họp "[Tên cuộc họp]" với vai trò [Manager / Secretary / Participant].` | Có `meetingRecord.id` |
| **5** | **`upload_completed`** | Người thực hiện upload (`uploadedById`) | Khi upload file audio lên RustFS và phân tách người nói xong (`upload.service.ts`) | `Upload âm thanh hoàn tất` | `File âm thanh đã được tải lên và phân tách giọng nói (X đoạn) thành công.` | Có `meetingRecord.id` (nếu có) |
| **6** | **`analyze_completed`** | Người upload cuộc họp | Khi AI hoàn tất bóc băng lời thoại (STT) và gán định danh giọng nói (`transcripts.service.ts`) | `Phân tích & Nhận diện người nói hoàn tất` | `Quá trình phân tích giọng nói và nhận diện người nói cho cuộc họp đã hoàn thành.` | Có `meetingRecord.id` |
| **7** | **`summary_completed`** | Người upload cuộc họp | Khi AI LLM hoàn tất sinh bản tóm tắt và Action Items (`meeting-minutes.service.ts`) | `Tóm tắt cuộc họp hoàn tất` | `Bản tóm tắt cuộc họp "[Tên biên bản]" đã được tạo thành công cùng X công việc cần làm.` | Có `meetingRecord.id` |
| **8** | **`request_revision_created`** | **Manager** của cuộc họp | Khi thư ký/người dùng tạo yêu cầu chỉnh sửa biên bản qua API `POST /request-revisions` | `Yêu cầu chỉnh sửa biên bản mới` | `Có một yêu cầu chỉnh sửa biên bản mới cho cuộc họp "[Tên cuộc họp]". Trạng thái: New.` | Có `meetingRecord.id` |
| **9** | **`request_revision_updated`** | **Secretary** của cuộc họp | Khi Manager cập nhật trạng thái/duyệt yêu cầu chỉnh sửa qua `PATCH /request-revisions/:id` | `Yêu cầu chỉnh sửa biên bản đã được cập nhật` | `Người quản lý đã cập nhật yêu cầu chỉnh sửa biên bản cho cuộc họp "[Tên cuộc họp]". Trạng thái: [Updated / Yes / No].` | Có `meetingRecord.id` |

---

## 4. CÁC THÔNG BÁO VỆ TINH & EMAIL LIÊN QUAN

Ngoài bảng thông báo in-app chính, hệ thống còn phát ra các sự kiện bổ trợ mà FE cần lưu ý:

### 4.1. Email tự động gửi biên bản PDF khi được duyệt (`status: Yes`)
* **Thời điểm**: Khi một `request-revision` được cập nhật với trạng thái `status = 'Yes'` (được duyệt).
* **Cơ chế**: Backend tự động dùng Puppeteer xuất file PDF biên bản chính thức (`vX`) kèm bảng Action Items, sau đó gửi email hàng loạt tới toàn bộ thành viên trong cuộc họp (`meeting_users`).
* **Hiển thị trên FE**: Trong màn hình chi tiết cuộc họp / lịch sử email, FE có thể gọi `GET /email-logs?meetingMinutesId=...` để hiển thị lịch sử gửi email cho user xem.

### 4.2. Các sự kiện WebSocket hỗ trợ phòng chat (Ticket Chat Events)
Nếu Frontend đang mở màn hình Chat Support, hãy lắng nghe thêm các sự kiện socket đặc thù:
* `ticket_status_changed`: Cập nhật trạng thái ticket (`open`, `in_progress`, `resolved`, `closed`).
* `user_typing`: Hiển thị "Đối phương đang soạn tin nhắn...".
* `messages_read`: Cập nhật trạng thái "Đã xem" cho tin nhắn.
* `new_ticket_room`: Bắn riêng vào `admin_channel` cho System Admin khi có phòng chat mới.

---

## 5. ĐẶC TẢ REST API CHI TIẾT

Tất cả các API dưới đây đều yêu cầu Header:
```http
Authorization: Bearer <access_token>
Content-Type: application/json
```

### 5.1. Lấy danh sách thông báo của người dùng
* **Endpoint**: `GET /notifications`
* **Query Parameters**:
  * `page` *(number, tùy chọn, mặc định: 1)*: Trang hiện tại.
  * `limit` *(number, tùy chọn, mặc định: 20, tối đa: 100)*: Số lượng mỗi trang.
  * `isRead` *(boolean, tùy chọn)*: 
    * `isRead=false`: Chỉ lấy thông báo chưa đọc.
    * `isRead=true`: Chỉ lấy thông báo đã đọc.
    * Để trống: Lấy tất cả.
* **Mẫu Request**:
  ```http
  GET /notifications?page=1&limit=10&isRead=false HTTP/1.1
  Host: localhost:7894
  Authorization: Bearer eyJhbGciOi...
  ```
* **Mẫu Response thành công (200 OK)**:
  ```json
  {
    "data": [
      {
        "id": "c71a3964-b0cf-4e76-8025-f7614f14d8e5",
        "title": "Tóm tắt cuộc họp hoàn tất",
        "message": "Bản tóm tắt cuộc họp \"Họp Đánh Giá Quý 3\" đã được tạo thành công cùng 4 công việc cần làm.",
        "type": "summary_completed",
        "isRead": false,
        "createdAt": "2026-10-29T10:15:30.000Z",
        "meetingRecord": {
          "id": "e0b8d234-a698-4c8d-b0ad-5421fbc34d91",
          "title": "Họp Đánh Giá Quý 3",
          "meetingDate": "2026-10-29T08:00:00.000Z"
        }
      },
      {
        "id": "4a2d8e90-c124-4f22-9df7-28d88e05a8d1",
        "title": "Yêu cầu chỉnh sửa biên bản mới",
        "message": "Có một yêu cầu chỉnh sửa biên bản mới cho cuộc họp \"Họp Đánh Giá Quý 3\". Trạng thái: New.",
        "type": "request_revision_created",
        "isRead": false,
        "createdAt": "2026-10-29T10:20:00.000Z",
        "meetingRecord": {
          "id": "e0b8d234-a698-4c8d-b0ad-5421fbc34d91"
        }
      }
    ],
    "total": 15,
    "unreadCount": 2,
    "page": 1,
    "limit": 10,
    "totalPages": 2
  }
  ```

---

### 5.2. Lấy số lượng thông báo chưa đọc (Unread Count)
Dùng để render chấm đỏ hoặc số badge trên biểu tượng Quả chuông.
* **Endpoint**: `GET /notifications/unread-count`
* **Mẫu Response (200 OK)**:
  ```json
  {
    "unreadCount": 5
  }
  ```

---

### 5.3. Đánh dấu 1 thông báo là đã đọc
Gọi khi người dùng bấm chuột vào 1 dòng thông báo trong danh sách.
* **Endpoint**: `PATCH /notifications/:id/read`
* **URL Params**: `id` - UUID của thông báo.
* **Mẫu Response (200 OK)**:
  ```json
  {
    "id": "c71a3964-b0cf-4e76-8025-f7614f14d8e5",
    "title": "Tóm tắt cuộc họp hoàn tất",
    "message": "...",
    "type": "summary_completed",
    "isRead": true,
    "createdAt": "2026-10-29T10:15:30.000Z"
  }
  ```

---

### 5.4. Đánh dấu TẤT CẢ thông báo là đã đọc
Gọi khi người dùng nhấn nút "Đánh dấu tất cả là đã đọc" (Mark all as read).
* **Endpoint**: `PATCH /notifications/read-all`
* **Mẫu Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Đã đánh dấu tất cả thông báo là đã đọc"
  }
  ```

---

### 5.5. Xóa một thông báo
Gọi khi người dùng nhấn icon Thùng rác để xóa 1 thông báo khỏi danh sách.
* **Endpoint**: `DELETE /notifications/:id`
* **URL Params**: `id` - UUID của thông báo.
* **Mẫu Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Đã xóa thông báo"
  }
  ```

---

## 6. ĐẶC TẢ WEBSOCKET REALTIME (SOCKET.IO)

### 6.1. Khởi tạo kết nối & Xác thực
* **Thư viện**: `socket.io-client` (`npm i socket.io-client`)
* **Endpoint**: `http://localhost:7894`
* **Cách truyền JWT Token**:
  ```typescript
  import { io } from "socket.io-client";

  const socket = io("http://localhost:7894", {
    auth: {
      token: localStorage.getItem("access_token"), // Token JWT sau khi login
    },
    transports: ["websocket"], // Buộc dùng websocket thuần để đạt hiệu năng cao nhất
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 2000,
  });
  ```

### 6.2. Các sự kiện vòng đời kết nối
* `connect`: Kết nối vật lý socket thành công.
* `connected`: Server đã giải mã JWT thành công và đưa socket vào room riêng `user_{userId}`:
  ```json
  {
    "message": "Kết nối WebSocket thành công",
    "userId": "e4f8d3c2-1234-5678-abcd-123456789abc",
    "role": "customer"
  }
  ```
* `auth_error`: Token hết hạn, sai hoặc user bị khóa (`inactive` / `ban`). FE nên logout hoặc refresh token.

### 6.3. Sự kiện nhận thông báo mới: `new_notification`
Khi có bất kỳ sự kiện nào xảy ra trên server liên quan tới user, server sẽ bắn sự kiện `new_notification`:

```typescript
socket.on("new_notification", (notification: AppNotification) => {
  console.log("Nhận thông báo realtime:", notification);
  
  // 1. Tăng unread count trên badge quả chuông
  setUnreadCount((prev) => prev + 1);

  // 2. Thêm thông báo này lên đầu danh sách đang hiển thị
  setNotifications((prev) => [notification, ...prev]);

  // 3. Kích hoạt Toast thông báo góc phải màn hình
  toast.info(notification.title, {
    description: notification.message,
    onClick: () => handleNotificationClick(notification),
  });

  // 4. (Tùy chọn) Phát âm thanh báo hiệu (Chime sound)
  playNotificationAudio();
});
```

---

## 7. QUY CHUẨN UI/UX & ROUTING KHI TƯƠNG TÁC

Bảng quy định giao diện (Icon, Màu sắc chủ đạo) và hành vi điều hướng (Navigation Routing) khi người dùng click vào thông báo:

| Loại `type` | Icon khuyến nghị | Màu sắc UI | Hành vi điều hướng khi User click vào thông báo |
|---|---|---|---|
| **`chat_message`** | `MessageSquare` / `ChatBubble` | Xanh dương (`#2563EB`) | Chuyển đến trang hỗ trợ: `/support` hoặc mở Drawer Chat với nhân viên hỗ trợ |
| **`support_ticket`** | `Headphones` / `HelpCircle` | Đỏ cam (`#EA580C`) | *(Dành cho Admin)* Chuyển đến trang quản trị ticket: `/admin/support` |
| **`workspace_invite`** | `Briefcase` / `FolderPlus` | Xanh lá (`#16A34A`) | Chuyển đến màn hình danh sách Workspace: `/workspaces` |
| **`meeting_invite`** | `Calendar` / `Video` | Tím (`#9333EA`) | Chuyển đến chi tiết cuộc họp: `/meetings/${notification.meetingRecord?.id}` |
| **`upload_completed`** | `UploadCloud` / `CheckCircle2` | Xanh cyan (`#0891B2`) | Chuyển đến cuộc họp, mở tab Audio/File: `/meetings/${notification.meetingRecord?.id}?tab=audio` |
| **`analyze_completed`** | `Mic` / `FileAudio` | Xanh dương đậm (`#1D4ED8`) | Chuyển đến cuộc họp, mở tab Lời thoại: `/meetings/${notification.meetingRecord?.id}?tab=transcripts` |
| **`summary_completed`** | `Sparkles` / `FileText` | Vàng đồng (`#D97706`) | Chuyển đến cuộc họp, mở tab Tóm tắt: `/meetings/${notification.meetingRecord?.id}?tab=minutes` |
| **`request_revision_created`**| `FileEdit` / `AlertCircle` | Cam đào (`#F97316`) | Chuyển đến tab Yêu cầu chỉnh sửa: `/meetings/${notification.meetingRecord?.id}?tab=revisions` |
| **`request_revision_updated`**| `FileCheck2` / `Check` | Xanh ngọc (`#0D9488`) | Chuyển đến tab Yêu cầu chỉnh sửa: `/meetings/${notification.meetingRecord?.id}?tab=revisions` |

---

## 8. CODE MẪU FRONTEND HOÀN CHỈNH (REACT HOOK + COMPONENT)

### 8.1. Custom Hook `useNotifications.ts`
Hook này quản lý toàn bộ logic: kết nối Socket, lấy dữ liệu REST API, cập nhật realtime, đánh dấu đã đọc và xóa thông báo.

```typescript
import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import axios from 'axios';
import { AppNotification, NotificationListResponse } from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7894';

export function useNotifications() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const socketRef = useRef<Socket | null>(null);

  const getAuthHeader = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` },
  });

  // 1. Tải danh sách thông báo từ REST API
  const fetchNotifications = useCallback(async (pageNum = 1, isReadFilter?: boolean) => {
    try {
      setLoading(true);
      const params: any = { page: pageNum, limit: 15 };
      if (typeof isReadFilter === 'boolean') params.isRead = isReadFilter;

      const res = await axios.get<NotificationListResponse>(
        `${API_BASE_URL}/notifications`,
        { ...getAuthHeader(), params }
      );

      if (pageNum === 1) {
        setNotifications(res.data.data);
      } else {
        setNotifications((prev) => [...prev, ...res.data.data]);
      }
      setUnreadCount(res.data.unreadCount);
      setPage(res.data.page);
      setTotalPages(res.data.totalPages);
    } catch (error) {
      console.error('Lỗi khi tải thông báo:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // 2. Lấy riêng số lượng chưa đọc
  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await axios.get<{ unreadCount: number }>(
        `${API_BASE_URL}/notifications/unread-count`,
        getAuthHeader()
      );
      setUnreadCount(res.data.unreadCount);
    } catch (error) {
      console.error('Lỗi lấy unread count:', error);
    }
  }, []);

  // 3. Đánh dấu 1 thông báo đã đọc
  const markAsRead = async (id: string) => {
    try {
      await axios.patch(`${API_BASE_URL}/notifications/${id}/read`, {}, getAuthHeader());
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Lỗi markAsRead:', error);
    }
  };

  // 4. Đánh dấu tất cả thông báo là đã đọc
  const markAllAsRead = async () => {
    try {
      await axios.patch(`${API_BASE_URL}/notifications/read-all`, {}, getAuthHeader());
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Lỗi markAllAsRead:', error);
    }
  };

  // 5. Xóa thông báo
  const deleteNotification = async (id: string) => {
    try {
      await axios.delete(`${API_BASE_URL}/notifications/${id}`, getAuthHeader());
      setNotifications((prev) => {
        const item = prev.find((n) => n.id === id);
        if (item && !item.isRead) {
          setUnreadCount((c) => Math.max(0, c - 1));
        }
        return prev.filter((n) => n.id !== id);
      });
    } catch (error) {
      console.error('Lỗi xóa thông báo:', error);
    }
  };

  // 6. Lắng nghe WebSocket Realtime
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) return;

    fetchNotifications(1);

    const socket = io(API_BASE_URL, {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
    });
    socketRef.current = socket;

    socket.on('new_notification', (newNotif: AppNotification) => {
      // Đưa thông báo mới lên đầu mảng
      setNotifications((prev) => [newNotif, ...prev]);
      setUnreadCount((prev) => prev + 1);

      // Phát âm thanh báo hiệu nhẹ
      try {
        const audio = new Audio('/sounds/notification.mp3');
        audio.play();
      } catch {
        // Trình duyệt có thể chặn autoplay nếu user chưa tương tác
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [fetchNotifications]);

  return {
    notifications,
    unreadCount,
    loading,
    page,
    totalPages,
    fetchNotifications,
    fetchUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  };
}
```

---

### 8.2. Component quả chuông thông báo (Notification Bell Dropdown)

```tsx
import React, { useState } from 'react';
import { Bell, CheckCheck, Trash2, Calendar, FileText, UploadCloud, MessageSquare } from 'lucide-react';
import { useNotifications } from './useNotifications';
import { AppNotification } from './types';
import { useNavigate } from 'react-router-dom';

export const NotificationDropdown: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [filterUnread, setFilterUnread] = useState(false);
  const navigate = useNavigate();

  const {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  // Xử lý chuyển hướng router dựa theo type
  const handleClickItem = async (notif: AppNotification) => {
    if (!notif.isRead) {
      await markAsRead(notif.id);
    }

    const meetingId = notif.meetingRecord?.id;

    switch (notif.type) {
      case 'chat_message':
        navigate('/support');
        break;
      case 'support_ticket':
        navigate('/admin/support');
        break;
      case 'workspace_invite':
        navigate('/workspaces');
        break;
      case 'meeting_invite':
        if (meetingId) navigate(`/meetings/${meetingId}`);
        break;
      case 'upload_completed':
        if (meetingId) navigate(`/meetings/${meetingId}?tab=audio`);
        break;
      case 'analyze_completed':
        if (meetingId) navigate(`/meetings/${meetingId}?tab=transcripts`);
        break;
      case 'summary_completed':
        if (meetingId) navigate(`/meetings/${meetingId}?tab=minutes`);
        break;
      case 'request_revision_created':
      case 'request_revision_updated':
        if (meetingId) navigate(`/meetings/${meetingId}?tab=revisions`);
        break;
      default:
        if (meetingId) navigate(`/meetings/${meetingId}`);
        break;
    }

    setIsOpen(false);
  };

  const displayedList = filterUnread
    ? notifications.filter((n) => !n.isRead)
    : notifications;

  return (
    <div className="relative">
      {/* Nút quả chuông trên Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-600 hover:text-gray-900 focus:outline-none"
        aria-label="Thông báo"
      >
        <Bell className="w-6 h-6" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-xs font-bold text-white bg-red-500 rounded-full">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-96 bg-white border border-gray-200 rounded-lg shadow-xl z-50 overflow-hidden">
          {/* Header của Popup */}
          <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200">
            <h3 className="font-semibold text-gray-800 text-sm">Thông báo</h3>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Đọc tất cả
                </button>
              )}
            </div>
          </div>

          {/* Bộ lọc Tất cả / Chưa đọc */}
          <div className="flex border-b border-gray-100 text-xs font-medium">
            <button
              onClick={() => {
                setFilterUnread(false);
                fetchNotifications(1);
              }}
              className={`flex-1 py-2 text-center border-b-2 ${
                !filterUnread
                  ? 'border-blue-600 text-blue-600 font-semibold'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Tất cả
            </button>
            <button
              onClick={() => {
                setFilterUnread(true);
                fetchNotifications(1, false);
              }}
              className={`flex-1 py-2 text-center border-b-2 ${
                filterUnread
                  ? 'border-blue-600 text-blue-600 font-semibold'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Chưa đọc ({unreadCount})
            </button>
          </div>

          {/* Danh sách thông báo */}
          <div className="max-h-96 overflow-y-auto divide-y divide-gray-100">
            {loading && displayedList.length === 0 ? (
              <div className="p-4 text-center text-xs text-gray-400">Đang tải...</div>
            ) : displayedList.length === 0 ? (
              <div className="p-6 text-center text-sm text-gray-500">
                Không có thông báo nào.
              </div>
            ) : (
              displayedList.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleClickItem(item)}
                  className={`flex items-start gap-3 p-3 text-left transition cursor-pointer hover:bg-gray-50 ${
                    !item.isRead ? 'bg-blue-50/50' : 'bg-white'
                  }`}
                >
                  {/* Dấu chấm xanh báo chưa đọc */}
                  <div className="mt-1 flex-shrink-0">
                    {!item.isRead ? (
                      <span className="block w-2 h-2 rounded-full bg-blue-600" />
                    ) : (
                      <span className="block w-2 h-2" />
                    )}
                  </div>

                  {/* Nội dung thông báo */}
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs ${!item.isRead ? 'font-bold text-gray-900' : 'font-medium text-gray-700'}`}>
                      {item.title}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                      {item.message}
                    </p>
                    <span className="text-[10px] text-gray-400 mt-1 block">
                      {new Date(item.createdAt).toLocaleString('vi-VN')}
                    </span>
                  </div>

                  {/* Nút xóa nhanh */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteNotification(item.id);
                    }}
                    className="text-gray-400 hover:text-red-500 p-1 rounded"
                    title="Xóa"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
```

---

## 9. CHECKLIST KIỂM THỬ TÍCH HỢP CHO FE

Sau khi tích hợp vào dự án Frontend, hãy kiểm tra danh sách các kịch bản sau:

- [ ] **Khởi tạo và Badge số lượng**:
  - Khi đăng nhập vào app, số unread count trên quả chuông có hiển thị đúng với DB không?
  - Nếu `unreadCount = 0`, badge có tự động ẩn đi không?
- [ ] **Nhận thông báo Realtime qua WebSocket**:
  - Khi mở 2 trình duyệt (User A và User B): User A mời User B vào cuộc họp -> Quả chuông User B có lập tức nhảy số (+1) và hiện Toast không cần F5 không?
  - Dữ liệu thông báo mới có tự động chèn vào đầu danh sách dropdown không?
- [ ] **Đọc thông báo**:
  - Bấm vào một dòng thông báo chưa đọc -> chuyển trạng thái thành đã đọc, giảm `unreadCount` đi 1, và điều hướng đến đúng tab/màn hình chi tiết.
  - Bấm nút "Đánh dấu tất cả là đã đọc" -> `unreadCount` về 0, toàn bộ item đổi màu sang đã đọc.
- [ ] **Xóa thông báo**:
  - Bấm icon thùng rác -> Item biến mất khỏi UI và DB. Nếu item đó chưa đọc, `unreadCount` tự động giảm 1.
- [ ] **Mất mạng & Reconnect**:
  - Thử ngắt mạng Wifi và bật lại -> WebSocket tự động kết nối lại (`reconnect`) và đồng bộ lại danh sách mới nhất.
