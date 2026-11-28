declare global {
  interface Window {
    __ENV__?: {
      VITE_API_URL?: string;
    };
  }
}

// 1. Kiểm tra runtimeApiUrl (từ window.__ENV__ khi chạy container Docker)
const runtimeApiUrl =
  typeof window !== "undefined" && window.__ENV__?.VITE_API_URL
    ? window.__ENV__.VITE_API_URL
    : undefined;

// 2. Logic ưu tiên:
// - Trong môi trường local dev (Vite dev server: import.meta.env.DEV = true): Ưu tiên file .env (import.meta.env.VITE_API_URL)
// - Trong môi trường Docker container production: Ưu tiên runtimeApiUrl được sinh từ container entrypoint.sh
// - Fallback dự phòng: "http://localhost:7894/"
const API_URL =
  (import.meta.env.DEV
    ? import.meta.env.VITE_API_URL || runtimeApiUrl
    : runtimeApiUrl || import.meta.env.VITE_API_URL) || "http://localhost:7894/";

if (!API_URL) {
  throw new Error(
    "MISSING ENVIRONMENT VARIABLE: VITE_API_URL\n" +
      " Please set it in your .env file or container environment: VITE_API_URL=http://localhost:7894/",
  );
}

export const env = {
  API_URL,
} as const;
