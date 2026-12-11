<h1 align="center">ICAMS Meeting — Frontend</h1>

<h3 align="center">Nền tảng Quản lý Cuộc họp Thông minh &amp; Biên bản AI</h3>

<p align="center">
ICAMS Meeting biến file ghi âm cuộc họp thành biên bản chuẩn hóa có đối soát người nói, quyết định trọng tâm và đầu việc theo dõi được.<br>
React 19 · TypeScript · Vite 8 · TanStack Query v5 · Tailwind CSS v4
</p>

<p align="center">
<a href="https://icams.tanhuynh.me/"><b>Live UI</b></a> ·
<a href="https://drive.google.com/file/d/1JrwFFVWtyyMs9dPOrsBFjjQCsjvIPMPf/view?usp=sharing"><b>Video</b></a> ·
<a href="https://github.com/ICAMS-Project/ICAMS-BE"><b>Backend API (ICAMS-BE)</b></a> ·
<a href="https://github.com/ICAMS-Project/AI-Engine"><b>AI Engine</b></a>
</p>

<p align="center">
  <a href="https://icams.tanhuynh.me/">
    <img src="docs/images/icams-preview.jpg" alt="ICAMS Meeting Preview" width="100%" />
  </a>
</p>

---

## Vì sao có ICAMS Meeting (Why)

Các cuộc họp nội bộ và làm việc với khách hàng thường tạo ra hàng giờ ghi âm nhưng việc bóc băng, xác định đúng ai đã nói gì và tổng hợp thành biên bản hành động vẫn tốn nhiều công sức thủ công. **ICAMS Meeting** chuẩn hóa toàn bộ vòng đời cuộc họp thành một luồng khép kín: tải lên bản ghi âm, tách và nhận diện giọng nói sinh trắc học từng người tham gia, chuyển lời thoại thành văn bản, sinh biên bản bằng LLM và thẩm định – phê duyệt – xuất PDF ngay trên một giao diện thống nhất.

## Hệ thống làm được gì (What it does)

Mỗi cuộc họp được xử lý qua quy trình 3 bước kết hợp cùng bảng điều khiển quản trị vận hành doanh nghiệp:

- **Tự động hóa từ Audio → Biên bản**: Tách người nói (Speaker Diarization), đối soát mẫu giọng (Voice Biometrics), chuyển giọng nói thành văn bản (STT) và tổng hợp biên bản (`Summary`, `Conclusions`, `Key Decisions`, `Action Items`).
- **Truy vết ngược lời thoại**: Nhấn vào từng **Key Decision** hoặc **Action Item** trong biên bản để nhảy thẳng tới đoạn audio/transcript gốc và tô sáng các lời thoại liên quan.
- **Trợ lý AI Cuộc họp (RAG Chatbot)**: Hỏi đáp tự nhiên và tìm kiếm ngữ nghĩa trên toàn bộ lịch sử cuộc họp, trả về câu trả lời kèm trích dẫn đoạn hội thoại và nhảy thẳng tới biên bản/mốc thời gian tương ứng.
- **Giám sát hạ tầng & AI Workers trực tiếp**: Theo dõi trạng thái kết nối Backend, PostgreSQL, RabbitMQ, RustFS S3 và từng AI Worker (`wk-payannote`, `wk-speechbrain`, `wk-stt`, `wk-llm`, `wk-tran-embedding`) theo thời gian thực.

## Cách hoạt động (How it works)

1. **Đăng ký mẫu giọng (Voice Profile)**. Người dùng tải file âm thanh hoặc ghi âm trực tiếp; trình duyệt kiểm tra chất lượng PCM/SNR, độ dài tối thiểu 10 giây, phát hiện im lặng/clipping bằng Web Audio API trước khi gửi lên server.
2. **Tạo cuộc họp & Gán thành viên**. Host/Manager tải lên tệp ghi âm cuộc họp, cấu hình thành viên trong Workspace (`Host/Manager`, `Secretary`, `Participant`) và khách mời (`guest-meeting`).
3. **Phân tích AI (AI Pipeline)**. Theo dõi tiến trình xử lý qua SSE/polling từ bước tách người nói, nhận diện giọng nói, STT cho tới khi LLM sinh xong biên bản.
4. **Thẩm định & Phê duyệt (Review & Approve)**. Nghe lại audio theo timestamp, sửa nội dung transcript (`PATCH /transcripts/{id}`), gán lại nhãn người nói (`PATCH /audio-segments/{id}`), xử lý quy trình **Yêu cầu sửa đổi** giữa Thư ký và Quản lý (`request-revisions`).
5. **Xuất bản & Vận hành (Export & Operate)**. Xem trước, tải xuống hoặc gửi email biên bản PDF; quản trị viên giám sát Audit Logs realtime, cấu hình runtime, sao lưu DB lên S3 và hỗ trợ qua Ticket Rooms.

| Thành phần | Vị trí | Chức năng chính |
| :--- | :--- | :--- |
| `meeting-information` | `src/features/meeting-information/` | Luồng xử lý cuộc họp 3 bước (Upload → AI Analysis → Review & Approve) |
| `meeting-minutes`, `request-revisions` | `src/features/meeting-minutes/`, `request-revisions/` | Biên bản cuộc họp (`Summary`, `Key Decisions`, `Action Items`), duyệt & yêu cầu chỉnh sửa |
| `transcripts`, `audio-segments`, `audio-uploads` | `src/features/transcripts/`, `audio-segments/`, `audio-uploads/` | Tải file ghi âm, phân đoạn audio, sửa lời thoại & gán nhãn người nói |
| `voice-samples` | `src/features/voice-samples/` | Hồ sơ mẫu giọng nói, kiểm tra chất lượng Web Audio API (>= 10s), trạng thái sử dụng |
| `pdf` | `src/features/pdf/` | Xem trước, xuất file PDF (`jsPDF`, `html2canvas`) và gửi email biên bản |
| `rag-chat-message`, `rag-chat-session` | `src/features/rag-chat-message/`, `rag-chat-session/` | Trợ lý AI Cuộc họp (RAG hỏi đáp, tìm kiếm ngữ nghĩa, trích dẫn & lịch sử phiên chat) |
| `workspaces`, `guest-meeting`, `recurring-meetings` | `src/features/workspaces/`, `guest-meeting/`, `recurring-meetings/` | Quản lý Workspace, phân quyền thành viên, khách mời, lịch họp định kỳ & tìm kiếm transcript |
| `ticket-rooms`, `notifications` | `src/features/ticket-rooms/`, `notifications/` | Phòng hỗ trợ trực tuyến, nhắn tin realtime (Socket.IO) & thông báo hệ thống |
| `admin`, `health` | `src/features/admin/`, `health/` | Admin Console, giám sát DB/RabbitMQ/RustFS/AI Workers & cảnh báo mất kết nối BE |
| `auditlogs`, `email-logs`, `system-setting`, `backups` | `src/features/auditlogs/`, `email-logs/`, `system-setting/`, `backups/` | Audit Logs realtime, nhật ký Email, cấu hình runtime không cần restart & backup `.dump` lên S3 |
| `auth`, `users`, `roles` | `src/features/auth/`, `users/`, `roles/` | Đăng nhập, đăng ký, OTP, quên/đổi mật khẩu, quản lý người dùng & vai trò |
| `lib/axios.ts`, `shared/` | `src/lib/`, `src/shared/` | Axios client (JWT + hàng đợi refresh token), `API_ENDPOINTS`, `QUERY_KEYS`, i18n (`vi`/`en`), UI primitives |

## Cấu trúc thư mục (Repository layout)

```text
src/
├── app/                  Khởi tạo ứng dụng, providers và định tuyến (router.tsx)
├── assets/               Tài nguyên tĩnh (hình ảnh, biểu tượng)
├── lib/                  Axios client (JWT Bearer + refresh token queue interceptor)
├── shaders/              Hiệu ứng đồ họa cho trang landing
├── shared/               UI primitives (Radix/shadcn), layouts (User & Admin), constants, i18n, role utils
├── styles/               Global CSS & Tailwind CSS v4 tokens
└── features/             28 module nghiệp vụ độc lập (admin, auth, health, meeting-information,
                          meeting-minutes, rag-chat-message, voice-samples, ticket-rooms, auditlogs, ...)
public/                   env-config.js (runtime env injection), favicon, icons
dockerfile                Multi-stage build (Node 22 builder -> serve runner tạo dist/env-config.js)
docker-compose.yml        Cấu hình chạy container
nginx.conf                Cấu hình Nginx phục vụ SPA
```

## Công nghệ &amp; Yêu cầu hệ thống (Tech Stack &amp; Requirements)

### Công nghệ phần mềm sử dụng
| Nhóm | Công nghệ / Phiên bản |
| :--- | :--- |
| **Core** | React `19.2.x`, TypeScript `~6.0.x`, Vite `8.x` |
| **Routing &amp; Server State** | React Router DOM `v7`, TanStack Query `v5` |
| **Client State &amp; Form** | Zustand `v5`, React Hook Form `v7`, Zod `v4` |
| **UI &amp; Styling** | Tailwind CSS `v4`, Radix UI / shadcn, Lucide Icons, Framer Motion, Sonner, Next Themes |
| **Networking &amp; Export** | Axios (JWT + Refresh Token Queue), Socket.IO Client, jsPDF, html2canvas |
| **Lint &amp; Runtime** | ESLint `10`, TypeScript ESLint, Node.js `20+` (khuyến nghị `22 LTS`), Docker, Nginx |

### Yêu cầu phần cứng &amp; môi trường tối thiểu
- **Máy phát triển / Build Frontend**: CPU `2+ cores`, RAM tối thiểu `4 GB` (khuyến nghị `8 GB+` khi chạy `npm run build` hoặc `docker compose up --build`), dung lượng trống `>= 2 GB`.
- **Phần mềm cần cài đặt**: `Node.js >= 20` (hoặc `Node 22`), `npm >= 10`, `Git`; nếu triển khai container cần thêm `Docker` và `Docker Compose`.
- **Thiết bị người dùng cuối**: Trình duyệt hiện đại (Chrome, Edge, Firefox) hỗ trợ Web Audio API và **Microphone** (để ghi âm trực tiếp hồ sơ giọng nói `>= 10s`).
- **Backend &amp; AI phụ thuộc**: Cần có [**ICAMS Backend API**](https://github.com/ICAMS-Project/ICAMS-BE) (mặc định cổng `7894`, cùng PostgreSQL, RabbitMQ, RustFS S3) và [**ICAMS AI Engine**](https://github.com/ICAMS-Project/AI-Engine) (các AI Workers xử lý âm thanh, STT, embedding &amp; LLM) đang chạy.

## Chạy ở môi trường local (Run it locally)

```bash
# Bước 1: Cài đặt thư viện
npm install

# Bước 2: Cấu hình biến môi trường
# Tạo hoặc chỉnh sửa file .env ở thư mục gốc:
#   VITE_API_URL=http://localhost:7894/
#   VITE_PORT=5173
# (Hoặc chỉnh trực tiếp public/env-config.js khi test runtime config)

# Bước 3: Chạy chế độ phát triển (Vite HMR tại http://localhost:5173)
npm run dev

# Bước 4: Kiểm tra chất lượng code & build thử production
npm run lint
npm run build
npm run preview
```

## Triển khai &amp; Deploy (Deployment)

### Cách 1: Triển khai nhanh bằng Docker Compose (Khuyến nghị)
Dự án sử dụng `dockerfile` 2 giai đoạn (`node:22-alpine` build `dist/` rồi phục vụ bằng `serve` ở cổng `5173`). Khi container khởi động, `entrypoint.sh` tự động ghi `VITE_API_URL` vào `/app/dist/env-config.js` nên **có thể đổi URL Backend mà không cần build lại image**.

```bash
# Chỉnh VITE_API_URL trong docker-compose.yml (mặc định http://192.168.20.195:7894/)
docker compose up -d --build

# Xem log container
docker logs -f icam_frontend
```

### Cách 2: Docker Run / Portainer (truyền biến môi trường runtime)
```bash
docker build -f dockerfile -t icams-meeting-fe:latest .
docker run -d \
  --name icam_frontend \
  --restart always \
  -p 5173:5173 \
  -e VITE_API_URL=https://api.your-domain.com/ \
  icams-meeting-fe:latest
```

### Cách 3: Deploy file tĩnh với Nginx
```bash
# 1. Build thư mục dist/
npm run build

# 2. Copy toàn bộ dist/ lên /usr/share/nginx/html/ và sử dụng cấu hình nginx.conf đi kèm
#    (đã cấu hình sẵn try_files cho React Router SPA, nén Gzip, cache assets 1 năm và no-cache index.html)
```

## Lưu ý kỹ thuật quan trọng (Things worth knowing)

- **Hàng đợi Refresh Token đơn luồng (`src/lib/axios.ts`)**: Khi nhiều request cùng gặp `401 Unauthorized`, chỉ một request `/auth/refresh` được gọi; các request còn lại chờ trong hàng đợi và tự động retry với token mới.
- **Kiểm tra chất lượng âm thanh ngay trên trình duyệt**: Module `voice-samples` dùng Web Audio API phân tích thời lượng (>= 10s), mức độ im lặng, clipping và SNR trước khi cho phép tải mẫu giọng lên.
- **Cảnh báo hạ tầng ưu tiên trạng thái BE**: Header Admin và Dashboard đồng bộ trực tiếp `/health/*`; nếu mất kết nối tới server Backend, giao diện ưu tiên chuyển đỏ (`Backend Unreachable`) ngay lập tức.
- **Quy ước Feature-based**: Mọi endpoint và cache key tập trung tại `src/shared/constants/index.ts`; mỗi feature tổ chức nhất quán theo `types.ts`, `services.ts`, `hooks/`, `components/`, `pages/` và `index.ts`.
- **Đa ngôn ngữ & Giao diện**: Hỗ trợ chuyển đổi tức thì **Tiếng Việt (`vi`) / Tiếng Anh (`en`)** qua `useTranslation()` và **Light / Dark mode** qua `next-themes`.
