# ICAMS Meeting — Frontend Application

**ICAMS Meeting** là nền tảng quản lý cuộc họp thông minh tích hợp AI xử lý âm thanh đa người nói (Speaker Diarization), nhận diện giọng nói sinh trắc học (Voice Biometrics), chuyển giọng nói thành văn bản (STT), tự động tổng hợp biên bản cuộc họp (LLM Meeting Minutes) và hệ thống quản trị vận hành doanh nghiệp.

---

## Mục lục

- [Công nghệ sử dụng](#công-nghệ-sử-dụng)
- [Kiến trúc thư mục](#kiến-trúc-thư-mục)
- [Các phân hệ chức năng](#các-phân-hệ-chức-năng)
- [Hướng dẫn cài đặt & Chạy dự án](#hướng-dẫn-cài-đặt--chạy-dự-án)
- [Triển khai với Docker](#triển-khai-với-docker)
- [Quy ước phát triển & Chất lượng code](#quy-ước-phát-triển--chất-lượng-code)

---

## Công nghệ sử dụng

| Nhóm | Công nghệ |
| :--- | :--- |
| **Core** | React 19 (`19.2.x`), TypeScript (`6.0.x`), Vite 8 |
| **Routing & Server State** | React Router DOM v7, TanStack Query v5 |
| **Client State** | Zustand v5 |
| **Form & Validation** | React Hook Form, Zod v4 |
| **UI & Styling** | Tailwind CSS v4, Radix UI / shadcn, Lucide Icons, Framer Motion, Sonner, Next Themes |
| **Networking & Realtime** | Axios (JWT Bearer + Refresh Token Queue Interceptor), Socket.IO Client |
| **Document Export** | jsPDF, html2canvas |
| **Code Quality** | ESLint 10, TypeScript ESLint, React Hooks & React Refresh plugins |

---

## Kiến trúc thư mục

Dự án tổ chức theo mô hình **Feature-based Modular Architecture**, tách biệt rõ ràng giữa business domain (`features`), thành phần dùng chung (`shared`) và cấu hình hạ tầng (`lib`, `app`):

```text
src/
├── app/                    # Khởi tạo ứng dụng, providers và định tuyến (router.tsx)
├── assets/                 # Tài nguyên tĩnh (hình ảnh, biểu tượng)
├── lib/                    # Cấu hình cốt lõi: Axios client (interceptors, refresh token)
├── shaders/                # Hiệu ứng đồ họa / landing shaders
├── shared/                 # Thành phần & tiện ích dùng chung toàn hệ thống
│   ├── components/         # UI primitives (Button, Badge, Avatar, Table, Dialog...)
│   ├── constants/          # API_ENDPOINTS và QUERY_KEYS tập trung
│   ├── i18n/               # Hệ thống đa ngôn ngữ (Tiếng Việt / Tiếng Anh)
│   ├── layouts/            # Layout cho Workspace người dùng và Admin Console
│   └── utils/              # Helpers phân quyền (role.ts), format, validation
├── styles/                 # Global styles & Tailwind CSS v4 tokens
└── features/               # Các module nghiệp vụ độc lập
    ├── admin/              # Dashboard tổng quan, quản lý users, roles, logs, settings
    ├── audio-segments/     # Phân đoạn âm thanh & gán nhãn người nói (speaker label)
    ├── audio-upload-speakers/ # Ánh xạ người nói theo từng file audio upload
    ├── audio-uploads/      # Tải lên và theo dõi trạng thái xử lý file ghi âm
    ├── auditlogs/          # Luồng Audit Logs realtime (cursor polling 2s)
    ├── auth/               # Đăng nhập, đăng ký, OTP, quên mật khẩu, đổi mật khẩu
    ├── backups/            # Quản lý sao lưu DB lên S3 (.dump), backup thủ công & tải xuống
    ├── dashboard/          # Trang tổng quan người dùng
    ├── guest-meeting/      # Quản lý khách mời tham gia cuộc họp
    ├── health/             # Giám sát sức khỏe hệ thống (PostgreSQL, RabbitMQ, RustFS S3, AI Workers)
    ├── landing/            # Trang giới thiệu sản phẩm
    ├── meeting-information/# Luồng xử lý cuộc họp 3 bước (Upload → AI Analysis → Review & Approve)
    ├── meeting-minutes/    # Biên bản cuộc họp (Summary, Key Decisions, Action Items, duyệt biên bản)
    ├── notifications/      # Thông báo hệ thống & cập nhật tiến trình
    ├── pdf/                # Xem trước, tải xuống và gửi email biên bản PDF
    ├── request-revisions/  # Yêu cầu chỉnh sửa biên bản (gửi, chấp nhận, từ chối kèm lý do)
    ├── roles/              # Quản lý vai trò hệ thống
    ├── search/             # Tìm kiếm toàn cục cuộc họp & nội dung transcript
    ├── system-setting/     # Cấu hình runtime hệ thống (Bảo mật, Anti-spam Ticket, Backup & Audit)
    ├── ticket-rooms/       # Phòng hỗ trợ trực tuyến & nhắn tin realtime
    ├── transcripts/        # Quản lý & chỉnh sửa nội dung lời thoại theo phân đoạn
    ├── users/              # Quản lý hồ sơ và tài khoản người dùng
    ├── voice-samples/      # Hồ sơ mẫu giọng nói (kiểm tra chất lượng PCM/SNR, ghi âm trực tiếp)
    └── workspaces/         # Không gian làm việc & phân quyền thành viên
```

---

## Các phân hệ chức năng

### 1. Luồng xử lý Cuộc họp thông minh (`meeting-information`)
- **Bước 1 — Tải file & Thành viên**: Tải lên tệp ghi âm cuộc họp, cấu hình danh sách thành viên (Host/Manager, Secretary, Participant) và khách mời.
- **Bước 2 — Phân tích AI**: Theo dõi tiến trình tách người nói (Diarization), đối soát sinh trắc học giọng nói và tạo transcript/biên bản qua SSE/polling.
- **Bước 3 — Thẩm định & Phê duyệt**:
  - Xem và chỉnh sửa biên bản (`Summary`, `Conclusions`, `Key Decisions`, `Action Items`).
  - Nhấn vào từng **Key Decision** hoặc **Action Item** để nhảy sang tab **Âm thanh và Nội Dung** và tự động tô vàng các đoạn transcript liên quan.
  - Nghe lại từng đoạn lời thoại theo timestamp, chỉnh sửa đồng thời nội dung transcript (`PATCH /transcripts/{id}`) và nhãn người nói (`PATCH /audio-segments/{id}`) từ danh sách người tham gia.
  - Quy trình **Yêu cầu sửa đổi** (`request-revisions`): Thư ký gửi yêu cầu, Host/Manager xem chi tiết để chấp nhận hoặc từ chối kèm lý do.
  - Xuất và gửi email biên bản PDF (`pdf`).

### 2. Hồ sơ giọng nói (`voice-samples`)
- Hỗ trợ tải file âm thanh hoặc ghi âm trực tiếp trên trình duyệt với trình kiểm tra chất lượng client-side bằng Web Audio API (thời lượng tối thiểu 10 giây, phát hiện file im lặng, clipping và tỷ lệ nhiễu nền SNR).

### 3. Hỗ trợ trực tuyến (`ticket-rooms`)
- Nhắn tin trao đổi giữa khách hàng và quản trị viên, lọc phòng theo trạng thái (`open`, `in_progress`, `closed`), chỉ System Admin có quyền thay đổi trạng thái / đóng ticket.

### 4. Bảng điều khiển Quản trị (`admin`, `health`, `system-setting`, `backups`, `auditlogs`)
- **System Overview**: Theo dõi chỉ số người dùng, không gian làm việc, cuộc họp và trạng thái trực tiếp của hạ tầng (`PostgreSQL`, `RabbitMQ`, `RustFS S3`) cùng từng AI Worker (`wk-payannote`, `wk-speechbrain`, `wk-stt`, `wk-llm`, `wk-tran-embedding`).
- **System Logs (`auditlogs`)**: Theo dõi luồng Audit Logs realtime (polling mỗi 2 giây qua `since`/`before` cursor), lọc theo `level`, `action`, `method`, mở rộng xem chi tiết `request`/`response` JSON và xuất file.
- **System Settings & Backups (`system-setting`, `backups`)**:
  - Cấu hình runtime áp dụng tức thì không cần restart server (bảo mật đăng nhập, chống spam ticket, lịch backup & retention audit log), hỗ trợ reset mặc định từng mục hoặc toàn bộ.
  - Quản lý sao lưu S3 `.dump`, kích hoạt backup thủ công (`POST /backups/run`), theo dõi tiến trình và tải tệp backup về để khôi phục bằng `pg_restore`.

### 5. Đa ngôn ngữ & Giao diện
- Hỗ trợ chuyển đổi trực tiếp **Tiếng Việt (`vi`)** và **Tiếng Anh (`en`)** qua `useTranslation()`.
- Hỗ trợ giao diện **Sáng / Tối (Light / Dark mode)** qua `next-themes`.

---

## Hướng dẫn cài đặt & Chạy dự án

Yêu cầu **Node.js >= 20** và **npm**.

```bash
# 1. Cài đặt dependencies
npm install

# 2. Chạy môi trường development (Vite HMR)
npm run dev

# 3. Kiểm tra lint toàn dự án
npm run lint

# 4. Build production (TypeScript check + Vite bundle)
npm run build

# 5. Xem trước bản build production
npm run preview
```

---

## Triển khai với Docker

Dự án đi kèm cấu hình sẵn sàng cho container hóa tại `dockerfile`, `docker-compose.yml` và `nginx.conf`:

```bash
docker compose up -d --build
```

---

## Quy ước phát triển & Chất lượng code

- **API & Cache**: Mọi endpoint và query key được khai báo tập trung tại `src/shared/constants/index.ts`. Các mutation đều thực hiện cập nhật/invalidate cache React Query đồng bộ.
- **Networking**: Toàn bộ request đi qua `apiClient` (`src/lib/axios.ts`) tự động đính kèm JWT Bearer token và xử lý hàng đợi refresh token khi gặp `401`.
- **Cấu trúc Feature**: Mỗi feature mới tuân thủ layout chuẩn: `types.ts`, `services.ts`, `hooks/`, `components/`, `pages/`, và `index.ts` làm public barrel export.
