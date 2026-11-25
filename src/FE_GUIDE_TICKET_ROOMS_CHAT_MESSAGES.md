# Hướng dẫn Tích hợp Frontend: Module `ticket-rooms` & `chat-messages`

Tài liệu này mô tả đầy đủ toàn bộ **REST APIs**, **Cơ chế chống Spam**, **Luồng định tuyến Notification** và **WebSocket (Socket.IO) Realtime Events** của 2 module `ticket-rooms` và `chat-messages` để phục vụ xây dựng giao diện Frontend.

---

## 1. Tổng quan Luồng nghiệp vụ & Định tuyến Thông báo

1. **Mở phòng yêu cầu hỗ trợ (`Ticket Room`):**
   - **Cách 1 — Công khai (`POST /ticket-rooms/public`):** Ai cũng có thể gọi (cả khách chưa đăng nhập lẫn bất kỳ tài khoản nào). Nếu có Bearer Token hoặc truyền `email` trùng với user trong hệ thống, backend tự động gắn `customer_id`. Nếu là khách vãng lai chưa có tài khoản (`customer_id = null`), backend tự động đính kèm thông tin liên hệ (`Họ tên | Email | SĐT`) vào đầu tin nhắn mở đầu.
   - **Cách 2 — Đã đăng nhập (`POST /ticket-rooms`):** Dành cho người dùng đã đăng nhập có JWT Token.
2. **Định tuyến Notification thông minh:**
   - **Khi phòng mới được mở:** Hệ thống bắn Notification (`type: "support_ticket"`) và WebSocket event `new_ticket_room` tới **toàn bộ `system admin`**.
   - **Khi có người đầu tiên trả lời tin nhắn:** Ngay khi một `system admin` (hoặc người hỗ trợ) gửi tin nhắn trả lời đầu tiên vào phòng, hệ thống **tự động gán người đó làm người phụ trách phòng (`room.admin`)**, chuyển trạng thái phòng từ `open` sang `in_progress`, và phát sự kiện WebSocket `ticket_assigned`.
   - **Các tin nhắn về sau:**
     - Khi **Khách hàng / Người mở phòng** nhắn tin mới: Hệ thống **CHỈ bắn Notification và WebSocket (`new_ticket_message`) cho duy nhất người đã trả lời/phụ trách phòng đó (`room.admin.id`)** — không làm phiền các System Admin khác.
     - Khi **Người phụ trách (`room.admin`)** trả lời: Hệ thống chỉ bắn Notification cho người mở phòng (`room.customer.id` nếu có tài khoản).

---

## 2. REST APIs — Module `ticket-rooms`

### 2.1. Tạo phòng hỗ trợ công khai (Ai cũng dùng được — Có chống Spam)
- **Endpoint:** `POST /ticket-rooms/public`
- **Auth:** `@Public()` (Không bắt buộc JWT Token; nếu gửi kèm Bearer Token thì tự động nhận diện user).
- **Request Body (`CreatePublicTicketRoomDto`):**
  ```json
  {
    "title": "Yêu cầu hỗ trợ kỹ thuật về tài khoản và biên bản cuộc họp",
    "initialMessage": "Xin chào Admin, tôi cần hỗ trợ kiểm tra quyền truy cập vào cuộc họp.",
    "fullName": "Nguyễn Văn A",
    "email": "nguyenvana@gmail.com",
    "phoneNumber": "0901234567",
    "storageObjectId": "a4dfd1c3-294b-449e-b7d1-ea0d0d828bf7",
    "website": ""
  }
  ```
  > **Lưu ý về trường `website` (Honeypot chống Bot):** Trên giao diện FE, nếu có render input này thì ẩn hoàn toàn bằng CSS (`display: none` / `tabIndex={-1}` / `autoComplete="off"`) và luôn để giá trị rỗng `""`. Nếu bot spam tự động điền giá trị vào trường `website`, Backend sẽ chặn ngay lập tức.

- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Đã gửi yêu cầu hỗ trợ và tạo phòng hỗ trợ (Ticket Room) thành công!",
    "antiSpamProtection": {
      "cooldownSeconds": 60,
      "maxPer15Minutes": 3,
      "maxPer24Hours": 10,
      "maxOpenTickets": 3
    },
    "room": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "[Nguyễn Văn A] Yêu cầu hỗ trợ kỹ thuật về tài khoản và biên bản cuộc họp",
      "status": "open",
      "createdAt": "2026-11-25T09:40:00.000Z",
      "updatedAt": "2026-11-25T09:40:00.000Z",
      "customer": null,
      "admin": null
    },
    "initialMessage": {
      "id": "770e8400-e29b-41d4-a716-446655440111",
      "messageType": "text",
      "content": "[Thông tin người gửi: Họ tên: Nguyễn Văn A | Email: nguyenvana@gmail.com | SĐT: 0901234567]\nXin chào Admin, tôi cần hỗ trợ kiểm tra quyền truy cập vào cuộc họp.",
      "isRead": false,
      "createdAt": "2026-11-25T09:40:00.000Z",
      "sender": null,
      "storageObject": null
    }
  }
  ```

- **Các quy tắc Chống Spam & Mã lỗi cần xử lý trên FE:**
  | Tầng bảo vệ | Quy tắc giới hạn | HTTP Status | Cách xử lý trên FE |
  | :--- | :--- | :---: | :--- |
  | **Cooldown** | Phải cách nhau tối thiểu **60 giây** giữa 2 lần tạo ticket | `429` | Đọc `err.response.data.retryAfterSeconds` để hiển thị bộ đếm ngược |
  | **Rate Limit ngắn hạn** | Tối đa **3 ticket / 15 phút** trên mỗi IP / Email / User | `429` | Hiển thị thông báo `err.response.data.message` |
  | **Rate Limit ngày** | Tối đa **10 ticket / 24 giờ** trên mỗi IP / Email / User | `429` | Hiển thị thông báo `err.response.data.message` |
  | **Chống trùng nội dung** | Chặn gửi trùng `title` + `initialMessage` trong vòng **30 phút** | `429` | Thông báo yêu cầu đã được gửi trước đó |
  | **Giới hạn Ticket `open`** | Tối đa **3 phòng đang `open`** (chưa xử lý) trên mỗi người dùng | `429` | Điều hướng người dùng sang danh sách phòng hỗ trợ hiện có |
  | **Lọc nội dung & Link** | `title` từ 5–200 ký tự, `initialMessage` <= 3000 ký tự, tối đa 3 URL, không lặp ký tự rác | `400` | Validate form trước khi submit |

---

### 2.2. Tạo phòng hỗ trợ (Dành cho User đã đăng nhập)
- **Endpoint:** `POST /ticket-rooms`
- **Auth:** `Bearer <JWT_TOKEN>`
- **Request Body (`CreateTicketRoomDto`):**
  ```json
  {
    "title": "Lỗi không tải được tài liệu biên bản họp",
    "initialMessage": "Chào admin, tôi bị lỗi khi nhấn vào nút xuất file PDF biên bản.",
    "storageObjectId": "a4dfd1c3-294b-449e-b7d1-ea0d0d828bf7"
  }
  ```
- **Response (`201 Created`):**
  ```json
  {
    "room": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "Lỗi không tải được tài liệu biên bản họp",
      "status": "open",
      "createdAt": "2026-11-25T09:40:00.000Z",
      "updatedAt": "2026-11-25T09:40:00.000Z",
      "customer": {
        "id": "886c9520-d774-4f4b-b6f9-2a25dd4c225a",
        "fullName": "Tan Huynh",
        "email": "tanthmse184812@fpt.edu.vn"
      },
      "admin": null
    },
    "initialMessage": { "...": "..." }
  }
  ```

---

### 2.3. Lấy danh sách phòng hỗ trợ (Có phân trang & lọc trạng thái)
- **Endpoint:** `GET /ticket-rooms`
- **Auth:** `Bearer <JWT_TOKEN>`
  - Nếu là **`system admin`**: Xem được toàn bộ các phòng hỗ trợ trong hệ thống.
  - Nếu là **User khác**: Xem được các phòng do chính mình tạo (`customer`) hoặc được phân công xử lý (`admin`).
- **Query Params:**
  - `status` *(tuỳ chọn)*: `open` | `in_progress` | `resolved` | `closed`
  - `page` *(tuỳ chọn, mặc định `1`)*: Số trang
  - `limit` *(tuỳ chọn, mặc định `20`)*: Số bản ghi mỗi trang
- **Response (`200 OK`):**
  ```json
  {
    "data": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "title": "Lỗi không tải được tài liệu biên bản họp",
        "status": "in_progress",
        "createdAt": "2026-11-25T09:40:00.000Z",
        "updatedAt": "2026-11-25T09:45:00.000Z",
        "customer": {
          "id": "886c9520-d774-4f4b-b6f9-2a25dd4c225a",
          "fullName": "Tan Huynh",
          "email": "tanthmse184812@fpt.edu.vn"
        },
        "admin": {
          "id": "e771e2d6-0960-4ae2-90c7-1fbd6edebb28",
          "fullName": "Khang Lanh",
          "email": "lanhvkse184686@fpt.edu.vn"
        }
      }
    ],
    "meta": {
      "total": 1,
      "page": 1,
      "limit": 20,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
  ```

---

### 2.4. Lấy chi tiết một phòng hỗ trợ
- **Endpoint:** `GET /ticket-rooms/:id`
- **Auth:** `Bearer <JWT_TOKEN>`

---

### 2.5. Cập nhật trạng thái phòng hỗ trợ
- **Endpoint:** `PATCH /ticket-rooms/:id/status`
- **Auth:** `Bearer <JWT_TOKEN>`
  - Khách hàng tạo ticket có quyền đóng ticket (`status: "closed"`).
  - Người phụ trách (`admin`) hoặc `system admin` có thể chuyển mọi trạng thái.
- **Request Body:**
  ```json
  {
    "status": "resolved"
  }
  ```
  *(Các giá trị hợp lệ: `"open"`, `"in_progress"`, `"resolved"`, `"closed"`)*

---

### 2.6. Phân công / Chuyển giao người phụ trách Ticket
- **Endpoint:** `PATCH /ticket-rooms/:id/assign`
- **Auth:** `Bearer <JWT_TOKEN>`
- **Request Body:**
  ```json
  {
    "adminId": "e771e2d6-0960-4ae2-90c7-1fbd6edebb28"
  }
  ```
  *(Có thể truyền `adminId` hoặc `assigneeId`)*

---

## 3. REST APIs — Module `chat-messages`

### 3.1. Lấy lịch sử tin nhắn của một phòng hỗ trợ
- **Endpoint:** `GET /ticket-rooms/:ticketRoomId/messages`
- **Auth:** `@Public()` (Hỗ trợ cả khách mở phòng từ `/ticket-rooms/public` lẫn người dùng đăng nhập có JWT Token).
- **Query Params:**
  - `page` *(mặc định `1`)*
  - `limit` *(mặc định `20`, tối đa `100`)*
- **Response (`200 OK`):**
  ```json
  {
    "ticketRoom": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "Lỗi không tải được tài liệu biên bản họp",
      "status": "in_progress",
      "customer": { "...": "..." },
      "admin": { "...": "..." }
    },
    "data": [
      {
        "id": "770e8400-e29b-41d4-a716-446655440111",
        "messageType": "text",
        "content": "Chào admin, tôi bị lỗi khi nhấn vào nút xuất file PDF biên bản.",
        "isRead": true,
        "createdAt": "2026-11-25T09:40:00.000Z",
        "sender": {
          "id": "886c9520-d774-4f4b-b6f9-2a25dd4c225a",
          "fullName": "Tan Huynh",
          "email": "tanthmse184812@fpt.edu.vn"
        },
        "storageObject": null
      }
    ],
    "total": 1,
    "page": 1,
    "limit": 20,
    "totalPages": 1
  }
  ```

---

### 3.2. Gửi tin nhắn mới trong phòng hỗ trợ (REST API)
- **Endpoint:** `POST /ticket-rooms/:ticketRoomId/messages`
- **Auth:** `@Public()` (Hỗ trợ cả khách từ phòng public lẫn người dùng/Admin có JWT Token).
  - **Lưu ý quan trọng:** Nếu một `system admin` gửi tin nhắn trả lời đầu tiên vào phòng chưa có người nhận (`admin === null`), Backend sẽ **tự động gán `admin` của phòng là `system admin` đó** và từ đó về sau mọi tin nhắn mới từ khách hàng trong phòng này chỉ nổ thông báo cho duy nhất `system admin` đó.
- **Request Body:**
  ```json
  {
    "content": "Tôi đã kiểm tra và cấp lại quyền cho tài khoản của bạn.",
    "messageType": "text",
    "storageObjectId": null
  }
  ```
  *(Trong đó `messageType` có thể là `"text"`, `"image"`, `"file"`, `"audio"`)*

---

### 3.3. Đánh dấu đã đọc tất cả tin nhắn trong phòng
- **Endpoint:** `PATCH /ticket-rooms/:ticketRoomId/messages/read`
- **Auth:** `Bearer <JWT_TOKEN>`
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "ticketRoomId": "550e8400-e29b-41d4-a716-446655440000"
  }
  ```

---

## 3.5. LUỒNG RIÊNG CHO GUEST CHƯA CÓ TÀI KHOẢN / CHƯA ĐĂNG NHẬP ĐƯỢC

> Toàn bộ luồng cũ dành cho User đã đăng nhập (có JWT Token) ở mục 2, 3, 4 vẫn **giữ nguyên 100%**.  
> Đối với **Guest chưa có tài khoản hoặc bị lỗi không đăng nhập được**, Frontend sử dụng **luồng Guest riêng biệt** dưới đây (không cần tài khoản, không cần JWT Token):

### A. Các REST API dành riêng cho Guest (`@Public()`)

#### 1) Guest mở phòng yêu cầu hỗ trợ mới
- **Endpoint:** `POST /ticket-rooms/guest` *(hoặc `POST /ticket-rooms/public`)*
- **Auth:** Không cần đăng nhập
- **Request Body:**
  ```json
  {
    "title": "Không đăng nhập được tài khoản",
    "initialMessage": "Xin chào Admin, tôi quên mật khẩu / bị khóa tài khoản cần hỗ trợ.",
    "fullName": "Nguyễn Văn A",
    "email": "nguyenvana@gmail.com",
    "phoneNumber": "0901234567",
    "website": ""
  }
  ```
- **Response:** Trả về `room.id` (`ticketRoomId`). Frontend lưu `room.id` này vào `localStorage` (ví dụ `guest_ticket_room_id`) để Guest tiếp tục chat với System Admin.

#### 2) Guest xem thông tin phòng & trạng thái Admin tiếp nhận
- **Endpoint:** `GET /ticket-rooms/guest/:ticketRoomId` *(hoặc `GET /ticket-rooms/public/:ticketRoomId`)*
- **Auth:** Không cần đăng nhập

#### 3) Guest lấy lịch sử tin nhắn trong phòng
- **Endpoint:** `GET /ticket-rooms/guest/:ticketRoomId/messages?page=1&limit=50` *(hoặc `GET /ticket-rooms/public/:ticketRoomId/messages`)*
- **Auth:** Không cần đăng nhập

#### 4) Guest gửi tin nhắn chat với System Admin
- **Endpoint:** `POST /ticket-rooms/guest/:ticketRoomId/messages` *(hoặc `POST /ticket-rooms/public/:ticketRoomId/messages`)*
- **Auth:** Không cần đăng nhập
- **Request Body:**
  ```json
  {
    "content": "Admin ơi kiểm tra giúp mình email nguyenvana@gmail.com nhé!",
    "guestName": "Nguyễn Văn A",
    "messageType": "text",
    "storageObjectId": null
  }
  ```
  - Tự động phát realtime `new_message` qua WebSocket tới khung chat của System Admin.
  - Nếu phòng chưa có ai nhận -> nổ Notification cho toàn bộ `system admin`.
  - Nếu phòng đã có `system admin` trả lời -> mọi tin nhắn về sau của Guest **chỉ nổ Notification cho duy nhất `system admin` đó**.

#### 5) Guest chủ động đóng phòng hỗ trợ khi đã xong
- **Endpoint:** `PATCH /ticket-rooms/guest/:ticketRoomId/close` *(hoặc `PATCH /ticket-rooms/public/:ticketRoomId/close`)*
- **Auth:** Không cần đăng nhập

---

### B. Kết nối WebSocket (Socket.IO) Realtime dành riêng cho Guest (Không cần JWT Token)

Guest chưa đăng nhập có thể kết nối trực tiếp vào Socket.IO bằng cách truyền `isGuest: true` và `ticketRoomId` trong `auth` (hoặc `query`):

```typescript
import { io, Socket } from 'socket.io-client';

const guestSocket: Socket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7894', {
  auth: {
    isGuest: true,
    ticketRoomId: guestTicketRoomId, // ID phòng lấy từ POST /ticket-rooms/guest
    guestName: 'Nguyễn Văn A',
  },
  transports: ['websocket'],
});

// 1. Tham gia phòng & lấy lịch sử chat
guestSocket.emit('guest_join_room', {
  ticketRoomId: guestTicketRoomId,
  guestName: 'Nguyễn Văn A',
});

// 2. Nhận lịch sử chat khi vừa vào phòng
guestSocket.on('history_chat', ({ messages }) => {
  console.log('Lịch sử chat của Guest:', messages);
});

// 3. Lắng nghe tin nhắn mới realtime (cả tin của Guest lẫn câu trả lời từ System Admin)
guestSocket.on('new_message', (msg) => {
  console.log('Tin nhắn mới:', msg);
});

// 4. Gửi tin nhắn realtime cho System Admin
guestSocket.emit('guest_send_message', {
  ticketRoomId: guestTicketRoomId,
  content: 'Cảm ơn Admin, mình nhận được phản hồi rồi!',
  guestName: 'Nguyễn Văn A',
  messageType: 'text',
});

// 5. Báo hiệu Guest đang nhập phím
guestSocket.emit('guest_typing', {
  ticketRoomId: guestTicketRoomId,
  isTyping: true,
  guestName: 'Nguyễn Văn A',
});
```

---

## 4. WebSocket (Socket.IO) Realtime — `ChatGateway` (Luồng User đã đăng nhập & System Admin)

### 4.1. Kết nối tới Socket.IO Server
```typescript
import { io, Socket } from 'socket.io-client';

const socket: Socket = io( process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002', {
  auth: {
    token: accessToken, // JWT Bearer Token
  },
  transports: ['websocket'],
});
```

Khi kết nối thành công:
- Server tự động đưa user vào kênh cá nhân `user_${userId}`.
- Nếu user có role `system admin`, server tự động đưa vào kênh `admin_channel` để nhận thông báo khi có phòng hỗ trợ mới mở.

---

### 4.2. Các sự kiện Client gửi lên Server (`socket.emit`)

| Tên sự kiện | Payload gửi đi | Mô tả |
| :--- | :--- | :--- |
| **`join_room`** | `{ ticketRoomId: string }` | Tham gia vào phòng chat khi user mở khung chat của ticket đó. Server tự động đánh dấu đã đọc (`markAsRead`) và bắn trả sự kiện `history_chat`. |
| **`leave_room`** | `{ ticketRoomId: string }` | Rời khỏi phòng chat khi user đóng khung chat hoặc chuyển sang phòng khác. |
| **`send_message`** | `{ ticketRoomId: string, content?: string, messageType?: 'text' \| 'image' \| 'file' \| 'audio', storageObjectId?: string }` | Gửi tin nhắn realtime trong phòng. Nếu là Admin trả lời lần đầu, tự động nhận phòng (`ticket_assigned`). |
| **`typing`** | `{ ticketRoomId: string, isTyping: boolean }` | Báo hiệu người dùng đang gõ phím trong phòng chat. |
| **`mark_read`** | `{ ticketRoomId: string }` | Đánh dấu toàn bộ tin nhắn đối phương gửi trong phòng là đã đọc. |

---

### 4.3. Các sự kiện Server bắn về Client (`socket.on`)

| Tên sự kiện | Kênh nhận | Payload nhận về | Mô tả & Cách cập nhật UI trên FE |
| :--- | :--- | :--- | :--- |
| **`connected`** | Client vừa kết nối | `{ message, userId, role }` | Xác nhận kết nối WebSocket thành công. |
| **`history_chat`** | Client vừa `join_room` | `{ ticketRoomId, history_chat: ChatMessage[], messages: ChatMessage[] }` | Toàn bộ lịch sử tin nhắn của phòng hỗ trợ để render ngay khi mở phòng. |
| **`new_message`** | `ticket_${ticketRoomId}` | `ChatMessage` (kèm `sender`, `storageObject`, `assignedAdminId`) | Có tin nhắn mới trong phòng đang mở -> Append vào danh sách tin nhắn. |
| **`new_ticket_room`** | `admin_channel` (Toàn bộ System Admin) | `{ ticketRoom, initialMessage, guestInfo }` | Có phòng hỗ trợ mới vừa được mở (qua `/ticket-rooms/public` hoặc `/ticket-rooms`) -> Thêm vào đầu danh sách Ticket của Admin. |
| **`new_ticket_message`** | - Nếu đã có người trả lời: **Chỉ bắn về `user_${assignedAdminId}`**<br>- Nếu chưa có ai trả lời: Bắn về `admin_channel` | `{ ticketRoomId, message: ChatMessage }` | Dùng để cập nhật badge số tin nhắn chưa đọc trên danh sách Ticket bên ngoài khi Admin đang không mở trực tiếp phòng đó. |
| **`ticket_assigned`** | `ticket_${ticketRoomId}` & `admin_channel` | `{ ticketRoomId, assignedTo: { id, fullName, email, role }, assignedBy }` | Phòng hỗ trợ vừa được nhận xử lý (khi Admin trả lời tin nhắn đầu tiên hoặc gọi API assign) -> Cập nhật tên người phụ trách trên UI. |
| **`ticket_status_changed`** | `ticket_${ticketRoomId}` | `{ ticketRoomId, status, updatedBy }` | Trạng thái phòng thay đổi (`open`, `in_progress`, `resolved`, `closed`). Nếu `status === 'closed'`, khóa ô nhập tin nhắn. |
| **`user_typing`** | `ticket_${ticketRoomId}` | `{ ticketRoomId, userId, fullName, isTyping }` | Hiển thị hiệu ứng `"${fullName} đang nhập..."`. |
| **`messages_read`** | `ticket_${ticketRoomId}` | `{ ticketRoomId, readBy }` | Đối phương đã xem tin nhắn -> Chuyển trạng thái các tin nhắn sang `"Đã xem"`. |
| **`new_notification`** | `user_${userId}` | `Notification` | Thông báo chuông realtime trên thanh Header (khi có phòng mới mở hoặc có tin nhắn mới dành riêng cho người phụ trách / khách hàng). |

---

## 5. Ví dụ Code Mẫu cho Frontend (React / TypeScript)

### 5.1. Gọi API mở phòng hỗ trợ công khai (`POST /ticket-rooms/public`) kèm xử lý Cooldown chống Spam
```tsx
import axios from 'axios';

export async function createPublicSupportTicket(formData: {
  title: string;
  initialMessage: string;
  fullName?: string;
  email?: string;
  phoneNumber?: string;
}) {
  try {
    const token = localStorage.getItem('accessToken');
    const res = await axios.post(
      `${process.env.NEXT_PUBLIC_API_URL}/ticket-rooms/public`,
      {
        ...formData,
        website: '', // Trường Honeypot chống bot: luôn để chuỗi rỗng
      },
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      },
    );

    // Lưu lại roomId vào localStorage nếu là khách chưa đăng nhập để tiếp tục chat
    if (res.data?.room?.id) {
      localStorage.setItem('guest_active_ticket_room_id', res.data.room.id);
    }
    return res.data;
  } catch (err: any) {
    if (err.response?.status === 429) {
      const retryAfter = err.response.data?.retryAfterSeconds;
      const msg = err.response.data?.message || 'Bạn thao tác quá nhanh, vui lòng thử lại sau.';
      throw new Error(retryAfter ? `${msg} (Thử lại sau ${retryAfter}s)` : msg);
    }
    throw new Error(err.response?.data?.message || 'Không thể tạo yêu cầu hỗ trợ');
  }
}
```

### 5.2. Hook kết nối Phòng Chat Realtime (`useTicketChat`)
```tsx
import { useEffect, useState, useCallback } from 'react';
import { Socket } from 'socket.io-client';

export function useTicketChat(socket: Socket | null, ticketRoomId: string | null) {
  const [messages, setMessages] = useState<any[]>([]);
  const [roomStatus, setRoomStatus] = useState<string>('open');
  const [assignedAdmin, setAssignedAdmin] = useState<any>(null);
  const [typingUser, setTypingUser] = useState<string | null>(null);

  useEffect(() => {
    if (!socket || !ticketRoomId) return;

    // 1. Tham gia vào phòng hỗ trợ
    socket.emit('join_room', { ticketRoomId });

    // 2. Nhận toàn bộ lịch sử tin nhắn khi vừa vào phòng
    const onHistoryChat = (payload: any) => {
      if (payload.ticketRoomId === ticketRoomId) {
        setMessages(payload.messages || payload.history_chat || []);
      }
    };

    // 3. Nhận tin nhắn mới realtime
    const onNewMessage = (msg: any) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
    };

    // 4. Khi có Admin trả lời lần đầu và nhận phụ trách phòng
    const onTicketAssigned = (payload: any) => {
      if (payload.ticketRoomId === ticketRoomId) {
        setAssignedAdmin(payload.assignedTo);
        setRoomStatus('in_progress');
      }
    };

    // 5. Khi trạng thái phòng thay đổi
    const onStatusChanged = (payload: any) => {
      if (payload.ticketRoomId === ticketRoomId) {
        setRoomStatus(payload.status);
      }
    };

    // 6. Hiệu ứng đang nhập tin nhắn
    const onUserTyping = (payload: any) => {
      if (payload.ticketRoomId === ticketRoomId) {
        setTypingUser(payload.isTyping ? payload.fullName : null);
      }
    };

    socket.on('history_chat', onHistoryChat);
    socket.on('new_message', onNewMessage);
    socket.on('ticket_assigned', onTicketAssigned);
    socket.on('ticket_status_changed', onStatusChanged);
    socket.on('user_typing', onUserTyping);

    return () => {
      socket.emit('leave_room', { ticketRoomId });
      socket.off('history_chat', onHistoryChat);
      socket.off('new_message', onNewMessage);
      socket.off('ticket_assigned', onTicketAssigned);
      socket.off('ticket_status_changed', onStatusChanged);
      socket.off('user_typing', onUserTyping);
    };
  }, [socket, ticketRoomId]);

  const sendMessage = useCallback(
    (content: string, storageObjectId?: string) => {
      if (!socket || !ticketRoomId) return;
      socket.emit('send_message', {
        ticketRoomId,
        content,
        messageType: 'text',
        storageObjectId,
      });
    },
    [socket, ticketRoomId],
  );

  return {
    messages,
    roomStatus,
    assignedAdmin,
    typingUser,
    sendMessage,
  };
}
```
