# Hướng Dẫn Tích Hợp FE — RAG Chatbox (`rag-chat-sessions` & `rag-chat-messages`)

Tài liệu mô tả đầy đủ API, kiểu dữ liệu TypeScript và luồng UX để Frontend xây dựng giao diện **Chatbox AI tìm kiếm cuộc họp theo ngữ nghĩa (RAG)** dựa trên 2 module backend:

- **`/rag-chat-sessions`**: Quản lý danh sách phiên chat (sidebar lịch sử, tạo mới, đổi tên, xóa).
- **`/rag-chat-messages`**: Gửi câu hỏi AI (`/ask`), tìm kiếm ngữ nghĩa nhanh (`/search`), và lấy lịch sử tin nhắn trong phiên (`/session/:sessionId`).

---

## 1. Xác thực & Phân quyền chung

- **Header bắt buộc** cho tất cả endpoint:
  ```http
  Authorization: Bearer <access_token>
  Content-Type: application/json
  ```
- **Roles được phép**: `system admin`, `customer`, `Mana`, `member`, `Manager`, `Participant`, `Secretary`.
- **Phạm vi dữ liệu tìm kiếm (Security)**:
  - Backend tự động lọc dữ liệu theo `userId` từ JWT: user chỉ tìm thấy transcript của các cuộc họp mà mình có quyền truy cập (thuộc workspace của mình và là creator / uploader / thành viên cuộc họp / workspace `Mana`).
  - `system admin` tìm được toàn bộ cuộc họp chưa bị xóa.
  - Các cuộc họp / transcript / workspace đã bị xóa mềm (`deleted`) sẽ tự động bị loại trừ.
- **Thời hạn phiên chat (Session TTL)**:
  - Phiên chat và tin nhắn lưu vĩnh viễn trong PostgreSQL (`rag_chat_sessions`, `rag_chat_messages`), **không tự hết hạn**. Chỉ mất khi user gọi `DELETE /rag-chat-sessions/:id`.

---

## 2. TypeScript Interfaces (Copy trực tiếp sang FE)

```ts
export interface RagChatSession {
  id: string;
  userId?: string;
  workspaceId: string | null;
  title: string;
  createdAt: string;
  updatedAt: string;
  /** Chỉ có khi gọi GET /rag-chat-sessions */
  messageCount?: number;
}

export interface RagContextUtterance {
  speaker: string;
  startTime: number | null; // giây (vd: 125.4 -> 02:05)
  text: string;
}

export interface RagSourceItem {
  transcriptId: string;
  transcriptText: string;
  version: number;
  score: number; // 0 -> 1 (độ tương đồng, nhân 100 để hiển thị %)
  speaker: string;
  startTime: number | null;
  endTime: number | null;
  meetingInformationId: string | null;
  meetingTitle: string | null;
  meetingDate: string | null; // ISO string
  workspaceId: string | null;
  workspaceName: string | null;
  audioUploadId: string | null;
  contextBefore: RagContextUtterance[];
  contextAfter: RagContextUtterance[];
}

export interface RagMatchedMeeting {
  meetingInformationId: string;
  meetingTitle: string | null;
  meetingDate: string | null;
  workspaceId: string | null;
  workspaceName: string | null;
  bestScore: number;
  matchedSegmentsCount: number;
  topSnippet: string;
  topStartTime: number | null;
  topSpeaker: string;
}

export type RagSearchMode = 'vector_bge_m3' | 'keyword_fallback';

export interface RagChatMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  sources: RagSourceItem[]; // tin nhắn của user là []
  searchMode: RagSearchMode | null;
  createdAt: string;
}

export interface AskRagChatPayload {
  question: string;
  sessionId?: string;             // Bỏ trống để BE tự tạo session mới
  workspaceId?: string;           // Tùy chọn: giới hạn tìm trong 1 workspace
  meetingInformationId?: string;  // Tùy chọn: giới hạn tìm trong 1 cuộc họp
  topK?: number;                  // 1..20 (mặc định: 6)
  minScore?: number;              // 0..1  (mặc định: 0.3)
  contextWindow?: number;         // 0..5  (mặc định: 2 câu trước & sau)
}

export interface AskRagChatResponse {
  sessionId: string;
  question: string;
  searchMode: RagSearchMode;
  llmProvider: string; // vd: 'gemini:gemini-2.5-flash' | 'ollama:qwen2.5:3b' | 'openai:gpt-4o-mini' | 'extractive_fallback' | 'none'
  answer: string;
  matchedMeetings: RagMatchedMeeting[];
  sources: RagSourceItem[];
}

export interface SearchRagPayload extends Omit<AskRagChatPayload, 'sessionId'> {}

export interface SearchRagResponse {
  searchMode: RagSearchMode;
  totalSources: number;
  matchedMeetings: RagMatchedMeeting[];
  sources: RagSourceItem[];
}
```

---

## 3. Module 1: `rag-chat-sessions` (Quản lý phiên chat)

### 3.1. Lấy danh sách phiên chat (Sidebar)
- **Endpoint**: `GET /rag-chat-sessions`
- **Mô tả**: Trả về tối đa 50 phiên chat gần nhất của user hiện tại, sắp xếp theo `updatedAt DESC`, kèm `messageCount`.
- **Response (`200 OK`)**:
  ```json
  [
    {
      "id": "8e1c2a90-1234-4b56-9a78-112233445566",
      "title": "Hôm trước có đơn hàng bánh nào bị giao thiếu số lượng không?",
      "workspaceId": "3f9a1b2c-0000-4000-8000-000000000001",
      "createdAt": "2026-12-04T10:15:00.000Z",
      "updatedAt": "2026-12-04T10:22:18.000Z",
      "messageCount": 4
    }
  ]
  ```

### 3.2. Tạo phiên chat mới (tùy chọn)
- **Endpoint**: `POST /rag-chat-sessions`
- **Lưu ý**: FE **không bắt buộc** phải gọi API này trước khi hỏi. Nếu FE gọi `POST /rag-chat-messages/ask` mà **không truyền `sessionId`**, BE sẽ tự động tạo session mới và lấy 80 ký tự đầu của câu hỏi làm `title`. Chỉ cần gọi endpoint này khi user bấm nút *"Tạo phiên chat mới"* có sẵn tiêu đề hoặc gắn sẵn `workspaceId`.
- **Request Body**:
  ```json
  {
    "title": "Tra cứu cuộc họp tuần này",
    "workspaceId": "3f9a1b2c-0000-4000-8000-000000000001"
  }
  ```
  *(Cả 2 trường đều tùy chọn; `title` tối đa 255 ký tự, mặc định `'Cuộc trò chuyện mới'`)*
- **Response (`201 Created`)**: Trả về object `RagChatSession`.

### 3.3. Xem chi tiết một phiên chat
- **Endpoint**: `GET /rag-chat-sessions/:id`
- **Response (`200 OK`)**: Trả về object `RagChatSession`.
- **Lỗi**: `404 Not Found` nếu không tồn tại hoặc không thuộc user hiện tại.

### 3.4. Đổi tên / cập nhật workspace của phiên chat
- **Endpoint**: `PATCH /rag-chat-sessions/:id`
- **Request Body**:
  ```json
  {
    "title": "Đơn hàng giao thiếu tháng 12"
  }
  ```
- **Response (`200 OK`)**: Trả về `RagChatSession` đã cập nhật.

### 3.5. Xóa phiên chat
- **Endpoint**: `DELETE /rag-chat-sessions/:id`
- **Mô tả**: Xóa phiên chat và toàn bộ tin nhắn bên trong (`ON DELETE CASCADE`).
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Đã xóa phiên chat thành công",
    "id": "8e1c2a90-1234-4b56-9a78-112233445566"
  }
  ```

---

## 4. Module 2: `rag-chat-messages` (Hỏi đáp & Tìm kiếm)

### 4.1. Gửi câu hỏi cho Chatbox RAG
- **Endpoint**: `POST /rag-chat-messages/ask`
- **Mô tả**:
  1. Nếu không truyền `sessionId` -> tự tạo phiên mới. Nếu truyền `sessionId` -> kiểm tra quyền sở hữu và lấy tối đa 6 tin nhắn gần nhất làm ngữ cảnh hội thoại.
  2. Embed câu hỏi bằng `BAAI/bge-m3` (1024 chiều) và tìm đoạn transcript khớp nhất trong `pgvector` (nếu không có kết quả vector thì tự fallback sang tìm từ khóa thông minh).
  3. Mở rộng thêm `±contextWindow` câu thoại liền kề theo dòng thời gian.
  4. Gọi LLM tổng hợp câu trả lời tiếng Việt kèm trích dẫn cuộc họp + người nói + mốc thời gian (`mm:ss`).
  5. Lưu cả tin nhắn `user` và `assistant` (kèm `sources`) vào `rag_chat_messages`, cập nhật `updated_at` của session.
- **Request Body**:
  ```json
  {
    "question": "Hôm trước có đơn hàng bánh nào bị giao thiếu số lượng không?",
    "sessionId": "8e1c2a90-1234-4b56-9a78-112233445566",
    "workspaceId": "3f9a1b2c-0000-4000-8000-000000000001",
    "topK": 6,
    "minScore": 0.3,
    "contextWindow": 2
  }
  ```
  *(Chỉ `question` là bắt buộc; các trường còn lại đều tùy chọn)*
- **Response (`201 Created`)**:
  ```json
  {
    "sessionId": "8e1c2a90-1234-4b56-9a78-112233445566",
    "question": "Hôm trước có đơn hàng bánh nào bị giao thiếu số lượng không?",
    "searchMode": "vector_bge_m3",
    "llmProvider": "gemini:gemini-2.5-flash",
    "answer": "Trong cuộc họp **Giao ban vận hành tuần 48**, anh Minh (tại mốc 04:12) có nhắc đến đơn hàng bánh gửi chi nhánh Quận 3 bị giao thiếu 5 hộp...",
    "matchedMeetings": [
      {
        "meetingInformationId": "a1b2c3d4-1111-4222-8333-444455556666",
        "meetingTitle": "Giao ban vận hành tuần 48",
        "meetingDate": "2026-12-02T02:00:00.000Z",
        "workspaceId": "3f9a1b2c-0000-4000-8000-000000000001",
        "workspaceName": "Phòng Vận Hành",
        "bestScore": 0.8421,
        "matchedSegmentsCount": 2,
        "topSnippet": "Đơn bánh giao sang chi nhánh Quận 3 hôm qua bị thiếu mất 5 hộp...",
        "topStartTime": 252.4,
        "topSpeaker": "Nguyễn Văn Minh"
      }
    ],
    "sources": [
      {
        "transcriptId": "t-001",
        "transcriptText": "Đơn bánh giao sang chi nhánh Quận 3 hôm qua bị thiếu mất 5 hộp...",
        "version": 1,
        "score": 0.8421,
        "speaker": "Nguyễn Văn Minh",
        "startTime": 252.4,
        "endTime": 261.0,
        "meetingInformationId": "a1b2c3d4-1111-4222-8333-444455556666",
        "meetingTitle": "Giao ban vận hành tuần 48",
        "meetingDate": "2026-12-02T02:00:00.000Z",
        "workspaceId": "3f9a1b2c-0000-4000-8000-000000000001",
        "workspaceName": "Phòng Vận Hành",
        "audioUploadId": "au-001",
        "contextBefore": [
          { "speaker": "Trần Thị Lan", "startTime": 245.1, "text": "Bên kho kiểm tra lại đơn hôm qua chưa?" }
        ],
        "contextAfter": [
          { "speaker": "Trần Thị Lan", "startTime": 262.3, "text": "Vậy chiều nay bù luôn cho khách nhé." }
        ]
      }
    ]
  }
  ```

### 4.2. Tìm kiếm ngữ nghĩa nhanh (Không gọi LLM)
- **Endpoint**: `POST /rag-chat-messages/search`
- **Mô tả**: Dùng cho thanh **Quick Search / Spotlight** hoặc chế độ *"Chỉ tìm đoạn khớp"* (tốc độ nhanh hơn `/ask` vì không chờ LLM sinh câu trả lời và không lưu lịch sử chat).
- **Request Body**: Giống `/ask` nhưng **không có `sessionId`**.
- **Response (`201 Created`)**:
  ```json
  {
    "searchMode": "vector_bge_m3",
    "totalSources": 3,
    "matchedMeetings": [ ... ],
    "sources": [ ... ]
  }
  ```

### 4.3. Lấy lịch sử tin nhắn của một phiên chat
- **Endpoint**: `GET /rag-chat-messages/session/:sessionId`
- **Mô tả**: Gọi khi user click vào một phiên chat ở Sidebar để tải lại toàn bộ đoạn hội thoại (sắp xếp `createdAt ASC`).
- **Response (`200 OK`)**:
  ```json
  {
    "session": {
      "id": "8e1c2a90-1234-4b56-9a78-112233445566",
      "userId": "...",
      "workspaceId": "3f9a1b2c-0000-4000-8000-000000000001",
      "title": "Hôm trước có đơn hàng bánh nào bị giao thiếu số lượng không?",
      "createdAt": "2026-12-04T10:15:00.000Z",
      "updatedAt": "2026-12-04T10:22:18.000Z"
    },
    "messages": [
      {
        "id": "m-001",
        "sessionId": "8e1c2a90-1234-4b56-9a78-112233445566",
        "role": "user",
        "content": "Hôm trước có đơn hàng bánh nào bị giao thiếu số lượng không?",
        "sources": [],
        "searchMode": "vector_bge_m3",
        "createdAt": "2026-12-04T10:15:01.000Z"
      },
      {
        "id": "m-002",
        "sessionId": "8e1c2a90-1234-4b56-9a78-112233445566",
        "role": "assistant",
        "content": "Trong cuộc họp **Giao ban vận hành tuần 48**...",
        "sources": [ ... ],
        "searchMode": "vector_bge_m3",
        "createdAt": "2026-12-04T10:15:03.000Z"
      }
    ]
  }
  ```

---

## 5. Luồng UI/UX gợi ý cho Frontend

```mermaid
flowchart LR
    A[Mở màn hình Chatbox] --> B["GET /rag-chat-sessions\nHiển thị Sidebar lịch sử"]
    B --> C{User chọn gì?}
    C -->|Click 1 phiên cũ| D["GET /rag-chat-messages/session/:id\nRender lịch sử + sources"]
    C -->|Bấm 'Cuộc trò chuyện mới'| E["Reset activeSessionId = null\nHiển thị màn hình chào"]
    D --> F[User nhập câu hỏi & gửi]
    E --> F
    F --> G["Optimistic UI: hiện bong bóng user\n+ hiệu ứng AI đang tìm kiếm..."]
    G --> H["POST /rag-chat-messages/ask\n(kèm sessionId nếu có)"]
    H --> I["Lưu activeSessionId = res.sessionId\nRender answer (Markdown) + matchedMeetings + sources"]
    I --> J["Nếu là phiên mới: refresh GET /rag-chat-sessions\nđể phiên mới xuất hiện trên đầu Sidebar"]
```

### Chi tiết các thành phần giao diện nên có

1. **Sidebar bên trái (Quản lý phiên chat)**
   - Nút **`+ Cuộc trò chuyện mới`**: chỉ cần set `activeSessionId = null` và xóa danh sách `messages` hiện tại (không cần gọi API tạo rỗng).
   - Danh sách phiên từ `GET /rag-chat-sessions`, hiển thị `title`, `messageCount`, thời gian `updatedAt`.
   - Menu `...` trên từng item:
     - **Đổi tên** -> gọi `PATCH /rag-chat-sessions/:id` với `{ title }`.
     - **Xóa** -> confirm modal -> gọi `DELETE /rag-chat-sessions/:id` (nếu đang mở đúng phiên đó thì reset về màn hình mới).

2. **Thanh bộ lọc ngữ cảnh (Header khung chat)**
   - Dropdown chọn **Workspace** (`workspaceId`) và/hoặc **Cuộc họp cụ thể** (`meetingInformationId`) — tùy chọn. Khi user chọn, truyền thẳng vào body của `POST /rag-chat-messages/ask` hoặc `/search`.

3. **Khung hiển thị tin nhắn (Chat Feed)**
   - Render `answer` / `message.content` bằng thư viện **Markdown** (`react-markdown`, `marked`,...) vì LLM thường định dạng đậm/danh sách.
   - Bên dưới mỗi tin nhắn `assistant` (khi `sources.length > 0`):
     - **Thẻ Cuộc họp liên quan** (dùng `matchedMeetings` khi vừa gọi `/ask`, hoặc gom nhóm từ `message.sources` theo `meetingInformationId` khi load lịch sử từ `GET /rag-chat-messages/session/:sessionId`):
       - Hiển thị: `meetingTitle`, ngày họp (`meetingDate`), `workspaceName`, độ khớp (`Math.round(score * 100)%`).
       - Cho phép click để mở trang chi tiết cuộc họp `/meetings/:meetingInformationId?t=<Math.floor(startTime)>` (nhảy thẳng tới đúng mốc thời gian audio).
     - **Accordion "Xem các đoạn trích dẫn (N)"** (từ `sources`):
       - Hiển thị `contextBefore` (màu nhạt) -> `transcriptText` (highlight) -> `contextAfter` (màu nhạt).
       - Kèm tên `speaker` và mốc thời gian đã format `mm:ss`:
         ```ts
         export function formatTimestamp(seconds: number | null): string {
           if (seconds === null || Number.isNaN(seconds)) return '00:00';
           const total = Math.max(0, Math.floor(seconds));
           const mm = String(Math.floor(total / 60)).padStart(2, '0');
           const ss = String(total % 60).padStart(2, '0');
           return `${mm}:${ss}`;
         }
         ```

4. **Hiển thị trạng thái & xử lý lỗi**
   - **Timeout**: `POST /rag-chat-messages/ask` có thể mất **3–15 giây** (embed + tìm vector + gọi LLM). Nên cấu hình axios/fetch timeout tối thiểu **60 giây** và disable nút gửi trong lúc đang xử lý để tránh gửi trùng.
   - **Badge chế độ tìm kiếm** (tùy chọn cho debug hoặc tooltip):
     - `searchMode === 'vector_bge_m3'`: Tìm kiếm ngữ nghĩa AI.
     - `searchMode === 'keyword_fallback'`: Tìm kiếm theo từ khóa (khi câu hỏi chưa khớp vector hoặc dịch vụ embedding tạm bận).
   - **Mã lỗi thường gặp**:
     - `400 Bad Request`: `question` rỗng hoặc UUID (`sessionId`, `workspaceId`, `meetingInformationId`) sai định dạng.
     - `401 Unauthorized`: Token hết hạn -> refresh token / chuyển về trang đăng nhập.
     - `404 Not Found`: `sessionId` không tồn tại hoặc thuộc user khác -> reset `activeSessionId = null` và thông báo.
