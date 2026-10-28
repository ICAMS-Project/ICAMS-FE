# TÀI LIỆU TÍCH HỢP WEBSOCKET: CHAT HỖ TRỢ & HỆ THỐNG THÔNG BÁO (DÀNH CHO FRONTEND)

Tài liệu này cung cấp toàn bộ đặc tả kết nối, danh sách các sự kiện (Events), cấu trúc dữ liệu (Payload) và ví dụ code mẫu cho đội ngũ Frontend để tích hợp hệ thống **Chat hỗ trợ realtime (Support Chat)** và **Thông báo đẩy thời gian thực (Realtime Notifications)**.

---

## 1. THÔNG TIN KẾT NỐI CHUNG (SOCKET.IO)

* **Server URL**: `http://localhost:7894` *(hoặc domain API môi trường Staging/Production)*
* **Thư viện khuyến nghị**: `socket.io-client` phiên bản `^4.7.x`
* **Xác thực**: WebSocket yêu cầu truyền **JWT Access Token** của người dùng sau khi đăng nhập.
* **Cổng Swagger API**: `http://localhost:7894/api`

### Cách khởi tạo kết nối từ FE (Khuyên dùng):
```typescript
import { io, Socket } from "socket.io-client";

const socket: Socket = io("http://localhost:7894", {
  auth: {
    token: localStorage.getItem("access_token"), // JWT token sau khi login
  },
  transports: ["websocket"], // Ưu tiên websocket thuần để tối ưu tốc độ
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
});
```

*(Ghi chú: Socket server cũng hỗ trợ nhận token qua Header `Authorization: Bearer <token>` hoặc Query param `?token=<token>`)*.

---

## 2. CƠ CHẾ KÊNH (CHANNELS / ROOMS) TRÊN SERVER

Khi client kết nối thành công, hệ thống server tự động đưa client vào các kênh phù hợp:

1. **Kênh cá nhân `user_{userId}`**:
   * Tất cả mọi tài khoản người dùng đều tự động tham gia kênh này.
   * Dùng để nhận các thông báo cá nhân theo thời gian thực (`new_notification`).
2. **Kênh quản trị viên `admin_channel`**:
   * Tự động gán nếu tài khoản người dùng có quyền **System Admin**.
   * Dùng để nhận alert khi có khách hàng tạo ticket hỗ trợ mới (`new_ticket_room`, `new_ticket_message`).
3. **Kênh phòng hỗ trợ `ticket_{ticketRoomId}`**:
   * Được tham gia khi người dùng gọi sự kiện `join_room`.
   * Khách hàng sở hữu ticket và System Admin mới có quyền truy cập kênh này.

---

## 3. DANH SÁCH SỰ KIỆN KẾT NỐI & XÁC THỰC (LIFECYCLE EVENTS)

| Tên sự kiện | Chiều | Ý nghĩa | Payload nhận |
| :--- | :--- | :--- | :--- |
| **`connect`** | Built-in | Socket kết nối thành công tới server | Không có |
| **`connected`** | Server -> Client | Server đã verify JWT và xác thực user hợp lệ | `{ message: string, userId: string, role: string }` |
| **`auth_error`** | Server -> Client | Token không hợp lệ / hết hạn / tài khoản bị khóa | `{ message: string }` *(Server sẽ ngắt socket ngay sau đó)* |
| **`disconnect`** | Built-in | Kết nối bị ngắt | `(reason: string)` |

---

## 4. CHI TIẾT SỰ KIỆN CHAT HỖ TRỢ (TICKET ROOM CHAT)

### 4.1. Client Gửi Lên Server (Client Emit)

#### ① `join_room` (Vào phòng chat & tải lại toàn bộ lịch sử)
* **Khi nào gọi**: Khi người dùng hoặc admin nhấn mở màn hình phòng chat của một Ticket.
* **Payload gửi lên**:
  ```json
  {
    "ticketRoomId": "8f9024f3-4d7a-4228-8547-750519bfb70c"
  }
  ```
* **Ack Callback từ Server**:
  ```json
  {
    "status": "ok",
    "ticketRoomId": "8f9024f3-4d7a-4228-8547-750519bfb70c",
    "roomStatus": "open",
    "history_chat": [ /* Danh sách mảng tin nhắn cũ */ ]
  }
  ```
  *(Đồng thời server cũng bắn sự kiện `history_chat` về client).*

#### ② `leave_room` (Rời phòng chat)
* **Khi nào gọi**: Khi người dùng đóng cửa sổ chat hoặc chuyển sang xem ticket khác.
* **Payload gửi lên**:
  ```json
  {
    "ticketRoomId": "8f9024f3-4d7a-4228-8547-750519bfb70c"
  }
  ```

#### ③ `send_message` (Gửi tin nhắn mới)
* **Payload gửi lên**:
  ```json
  {
    "ticketRoomId": "8f9024f3-4d7a-4228-8547-750519bfb70c",
    "content": "Tôi cần hỗ trợ xử lý lỗi upload âm thanh",
    "messageType": "text",       // "text" | "image" | "file"
    "storageObjectId": null      // UUID của bảng storage_objects nếu có đính kèm file
  }
  ```
* **Ack Callback từ Server**:
  ```json
  {
    "status": "ok",
    "data": { /* Object tin nhắn vừa được lưu thành công trong Database */ }
  }
  ```

#### ④ `typing` (Hiệu ứng đang nhập tin nhắn)
* **Payload gửi lên**:
  ```json
  {
    "ticketRoomId": "8f9024f3-4d7a-4228-8547-750519bfb70c",
    "isTyping": true             // true khi user đang gõ, false khi dừng gõ
  }
  ```

#### ⑤ `mark_read` (Đánh dấu đã đọc tin nhắn trong phòng)
* **Payload gửi lên**:
  ```json
  {
    "ticketRoomId": "8f9024f3-4d7a-4228-8547-750519bfb70c"
  }
  ```

---

### 4.2. Server Bắn Về Client (Client Listen)

#### ① `history_chat` (Nhận danh sách lịch sử trò chuyện)
* **Kích hoạt**: Bắn ngay cho client sau khi tham gia phòng.
* **Payload**:
  ```json
  {
    "ticketRoomId": "8f9024f3-4d7a-4228-8547-750519bfb70c",
    "history_chat": [
      {
        "id": "e0d0a7a2-f8c6-455b-bfdb-1b1f9b33a25d",
        "ticketRoomId": "8f9024f3-4d7a-4228-8547-750519bfb70c",
        "content": "Xin chào, tôi cần được hỗ trợ",
        "messageType": "text",
        "isRead": true,
        "createdAt": "2026-10-27T13:45:00.000Z",
        "storageObject": null,
        "sender": {
          "id": "c1f71df9-775f-46fa-90f7-5ca07c4bc354",
          "fullName": "Nguyễn Văn A",
          "email": "user@example.com",
          "role": {
            "name": "customer"
          }
        }
      }
    ]
  }
  ```

#### ② `new_message` (Có tin nhắn mới gửi đến)
* **Kích hoạt**: Bắn tới tất cả người đang ở trong phòng `ticket_{ticketRoomId}`.
* **Payload**:
  ```json
  {
    "id": "e5c6a1e2-1234-4567-89ab-abcdef123456",
    "ticketRoomId": "8f9024f3-4d7a-4228-8547-750519bfb70c",
    "content": "Chào bạn, mình là Admin phụ trách hỗ trợ bạn hôm nay.",
    "messageType": "text",
    "isRead": false,
    "createdAt": "2026-10-27T13:46:15.000Z",
    "storageObject": null,
    "sender": {
      "id": "a9b8c7d6-admin-uuid",
      "fullName": "System Admin",
      "role": {
        "name": "system admin"
      }
    }
  }
  ```

#### ③ `user_typing` (Đối phương đang soạn tin nhắn)
* **Payload**:
  ```json
  {
    "ticketRoomId": "8f9024f3-4d7a-4228-8547-750519bfb70c",
    "userId": "a9b8c7d6-admin-uuid",
    "fullName": "System Admin",
    "isTyping": true
  }
  ```

#### ④ `messages_read` (Đối phương đã đọc tin nhắn)
* **Payload**:
  ```json
  {
    "ticketRoomId": "8f9024f3-4d7a-4228-8547-750519bfb70c",
    "readBy": "a9b8c7d6-admin-uuid"
  }
  ```

#### ⑤ `ticket_status_changed` (Trạng thái ticket được cập nhật)
* **Kích hoạt**: Khi admin cập nhật trạng thái hoặc đóng ticket (`open` -> `in_progress` -> `resolved` -> `closed`).
* **Payload**:
  ```json
  {
    "ticketRoomId": "8f9024f3-4d7a-4228-8547-750519bfb70c",
    "status": "closed",
    "updatedBy": "System Admin"
  }
  ```

#### ⑥ `new_ticket_room` *(Kênh quản trị System Admin)*
* **Kích hoạt**: Khi có khách hàng tạo một yêu cầu hỗ trợ mới trên hệ thống.
* **Payload**:
  ```json
  {
    "ticketRoom": {
      "id": "room-uuid",
      "title": "Lỗi thanh toán gói cước",
      "status": "open",
      "customer": {
        "id": "cust-uuid",
        "fullName": "Trần Thị B",
        "email": "customer@gmail.com"
      }
    },
    "initialMessage": { /* Tin nhắn mở đầu nếu có */ }
  }
  ```

---

## 5. CHI TIẾT SỰ KIỆN THÔNG BÁO THỜI GIAN THỰC (REALTIME NOTIFICATIONS)

### 5.1. Tên sự kiện Socket duy nhất: `new_notification`

Server sẽ bắn thông báo cá nhân vào room `user_{userId}` của đúng người nhận qua sự kiện:
```typescript
socket.on("new_notification", (notification) => {
  // 1. Tăng badge số lượng chưa đọc (+1)
  // 2. Hiển thị Toast / Popup góc màn hình
  // 3. Đưa thông báo mới lên đầu danh sách thông báo
});
```

### 5.2. Cấu trúc chuẩn của một Notification Object
```json
{
  "id": "8a3d82d4-4721-4d9e-990c-0d32bb3f8bc9",
  "title": "Lời mời tham gia cuộc họp",
  "message": "Bạn đã được thêm vào cuộc họp: Họp Sprint Review quý 4",
  "type": "meeting_invite",
  "isRead": false,
  "createdAt": "2026-10-27T14:20:00.000Z",
  "meetingRecord": {
    "id": "meeting-record-uuid"
  },
  "user": {
    "id": "user-uuid"
  }
}
```

---

### 5.3. Bảng phân loại 7 loại sự kiện thông báo (`type`) & Hành động UX cho FE:

| # | Giá trị `type` | Tiêu đề mẫu (`title`) | Kích hoạt khi nào? | Hành động gợi ý cho Frontend (UX) |
|---|---|---|---|---|
| **1** | **`chat_message`** | *"Tin nhắn mới từ khách hàng"* / *"Phản hồi từ hỗ trợ viên"* | Khi có tin nhắn mới trong phòng hỗ trợ | Hiển thị Toast, nhấp vào chuyển đến khung chat của ticket tương ứng. |
| **2** | **`support_ticket`** | *"Yêu cầu hỗ trợ mới"* | Khi người dùng gửi ticket hỗ trợ mới *(Gửi tới tất cả System Admin)* | Admin nhận thông báo âm thanh / popup, bấm vào mở danh sách ticket chờ nhận. |
| **3** | **`workspace_invite`** | *"Lời mời tham gia Workspace"* | Khi user được mời vào Workspace (`POST /workspaces/:id/users`) | Toast thông báo, click vào chuyển hướng đến trang Workspace đó. |
| **4** | **`meeting_invite`** | *"Lời mời tham gia cuộc họp"* | Khi user được gán vào cuộc họp (`POST /meeting-records/:id/users`) | Kèm `meetingRecord.id`, nhấp vào điều hướng tới phòng họp chi tiết. |
| **5** | **`upload_completed`** | *"Tải lên âm thanh thành công"* | File audio hoàn tất upload lên Cloud và convert WAV | Cập nhật thanh tiến trình (Progress bar) từ uploading sang hoàn thành. |
| **6** | **`analyze_completed`** | *"Phân tích âm thanh hoàn tất"* | AI hoàn tất bóc băng giọng nói (STT) & nhận diện người nói | Reload danh sách transcript và bật sáng tab Xem biên bản lời thoại. |
| **7** | **`summary_completed`** | *"Tóm tắt cuộc họp hoàn tất"* | AI LLM hoàn thành tóm tắt biên bản cuộc họp | Bật tab Summary / Meeting Minutes, hiển thị nội dung tóm tắt cho user. |

---

## 6. DANH SÁCH REST API BỔ TRỢ

Ngoài WebSocket, Frontend sử dụng các REST API sau để lấy dữ liệu ban đầu hoặc thao tác CRUD:

### 6.1. Quản lý Thông báo (Notifications)
* **`GET /notifications`**: Lấy danh sách thông báo của user hiện tại.
  * *Query params*: `page` (mặc định 1), `limit` (mặc định 10), `isRead` (boolean, tùy chọn), `type` (tùy chọn).
* **`GET /notifications/unread-count`**: Lấy số lượng thông báo chưa đọc (để render số đỏ trên icon quả chuông).
  * *Response*: `{ "unreadCount": 5 }`
* **`PATCH /notifications/:id/read`**: Đánh dấu 1 thông báo cụ thể là đã đọc.
* **`PATCH /notifications/read-all`**: Đánh dấu **tất cả** thông báo của user là đã đọc.
* **`DELETE /notifications/:id`**: Xóa một thông báo.

### 6.2. Quản lý Phòng Hỗ Trợ (Ticket Rooms)
* **`POST /ticket-rooms`**: Tạo ticket hỗ trợ mới.
  * *Body*:
    ```json
    {
      "title": "Tôi cần hỗ trợ lỗi",
      "initialMessage": "Nội dung tin nhắn đầu tiên (tùy chọn)",
      "storageObjectId": "uuid đính kèm (tùy chọn)"
    }
    ```
* **`GET /ticket-rooms`**: Lấy danh sách ticket (User thường chỉ xem ticket của mình; Admin xem được toàn bộ).
  * *Query params*: `status` (`open` | `in_progress` | `resolved` | `closed`).
* **`GET /ticket-rooms/:id`**: Xem chi tiết thông tin 1 ticket.
* **`PATCH /ticket-rooms/:id/status`**: Đổi trạng thái ticket.
  * *Body*: `{ "status": "closed" }`
* **`PATCH /ticket-rooms/:id/assign`**: Admin tự gán mình hoặc gán admin khác phụ trách ticket.
  * *Body*: `{ "adminId": "admin-uuid" }`

### 6.3. Quản lý Tin Nhắn Phòng Chat (Messages Fallback)
* **`GET /ticket-rooms/:ticketRoomId/messages`**: Lấy toàn bộ lịch sử tin nhắn của ticket (phục vụ REST fetch ban đầu nếu không dùng `join_room` socket).
* **`POST /ticket-rooms/:ticketRoomId/messages`**: REST API gửi tin nhắn (dự phòng khi mất kết nối WebSocket).
* **`PATCH /ticket-rooms/:ticketRoomId/messages/read`**: REST API đánh dấu đã đọc.

---

## 7. CODE MẪU HOÀN CHỈNH CHO FRONTEND (REACT HOOK / VUE / JS)

```typescript
import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";

export function useChatAndNotifications(ticketRoomId?: string) {
  const socketRef = useRef<Socket | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState<number>(0);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token) return;

    // 1. Khởi tạo Socket
    const socket = io("http://localhost:7894", {
      auth: { token },
      transports: ["websocket"],
    });
    socketRef.current = socket;

    // 2. Lắng nghe xác thực
    socket.on("connected", (data) => {
      console.log("WebSocket connected:", data);
      
      // Nếu có ticketRoomId thì tham gia phòng chat ngay
      if (ticketRoomId) {
        socket.emit("join_room", { ticketRoomId });
      }
    });

    socket.on("auth_error", (err) => {
      console.error("Xác thực WebSocket thất bại:", err.message);
    });

    // 3. Nhận lịch sử chat khi join_room
    socket.on("history_chat", (data) => {
      if (data.ticketRoomId === ticketRoomId) {
        setMessages(data.history_chat || []);
      }
    });

    // 4. Nhận tin nhắn mới trong phòng
    socket.on("new_message", (message) => {
      if (message.ticketRoomId === ticketRoomId) {
        setMessages((prev) => [...prev, message]);
      }
    });

    // 5. Typing indicator
    socket.on("user_typing", (data) => {
      if (data.ticketRoomId === ticketRoomId) {
        setTypingUser(data.isTyping ? data.fullName : null);
      }
    });

    // 6. Nhận thông báo Realtime (Notifications)
    socket.on("new_notification", (notif) => {
      console.log("Thông báo mới nhận được:", notif);
      setUnreadNotifications((prev) => prev + 1);
      
      // Xử lý các loại thông báo khác nhau
      switch (notif.type) {
        case "chat_message":
          // Hiện toast tin nhắn mới
          break;
        case "upload_completed":
        case "analyze_completed":
        case "summary_completed":
          // Refresh dữ liệu audio / transcript / minutes
          break;
        case "workspace_invite":
        case "meeting_invite":
          // Báo user có lời mời mới
          break;
      }
    });

    // Dọn dẹp kết nối khi component unmount
    return () => {
      if (ticketRoomId) {
        socket.emit("leave_room", { ticketRoomId });
      }
      socket.disconnect();
    };
  }, [ticketRoomId]);

  // Hàm gửi tin nhắn
  const sendMessage = (content: string, storageObjectId?: string) => {
    if (!socketRef.current || !ticketRoomId) return;
    socketRef.current.emit(
      "send_message",
      { ticketRoomId, content, storageObjectId, messageType: "text" },
      (ack: any) => {
        if (ack?.status !== "ok") {
          alert("Lỗi gửi tin nhắn: " + ack?.message);
        }
      }
    );
  };

  // Hàm báo đang gõ
  const sendTyping = (isTyping: boolean) => {
    if (!socketRef.current || !ticketRoomId) return;
    socketRef.current.emit("typing", { ticketRoomId, isTyping });
  };

  return {
    messages,
    typingUser,
    unreadNotifications,
    sendMessage,
    sendTyping,
  };
}
```

---

> [!NOTE]
> File tài liệu này được lưu tại: `FE_CHAT_NOTIFICATION_GUIDE.md` ngay thư mục gốc của dự án. Bạn có thể gửi trực tiếp file này cho đội ngũ Frontend để tiến hành tích hợp.
