const API_URL = import.meta.env.VITE_API_URL || "http://localhost:7894/";

if (!API_URL) {
  throw new Error(
    "MISSING ENVIRONMENT VARIABLE: VITE_API_URL\n" +
      " Please set it in your .env file: VITE_API_URL=http://localhost:7894/",
  );
}

export const env = {
  API_URL,
} as const;
