declare global {
  interface Window {
    __ENV__?: {
      VITE_API_URL?: string;
    };
  }
}

// 1. Ưu tiên lấy từ window.__ENV__ (biến môi trường runtime truyền từ Portainer / Docker run -e)
// 2. Tiếp theo lấy từ import.meta.env.VITE_API_URL (file .env)
// 3. Dự phòng về http://localhost:7894/
const runtimeApiUrl = typeof window !== "undefined" ? window.__ENV__?.VITE_API_URL : undefined;
const API_URL = runtimeApiUrl || import.meta.env.VITE_API_URL || "http://localhost:7894/";

if (!API_URL) {
  throw new Error(
    "MISSING ENVIRONMENT VARIABLE: VITE_API_URL\n" +
      " Please set it in your .env file or container environment: VITE_API_URL=http://localhost:7894/",
  );
}

export const env = {
  API_URL,
} as const;
