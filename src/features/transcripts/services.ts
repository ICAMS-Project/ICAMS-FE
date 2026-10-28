import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import { useAuthStore } from "@/features/auth/store";
import { env } from "@/lib/env";
import type { Transcript, CreateTranscriptPayload, UpdateTranscriptPayload } from "./types";

export const transcriptsService = {
  getTranscripts: async (): Promise<Transcript[]> => {
    const response = await apiClient.get<Transcript[]>(API_ENDPOINTS.TRANSCRIPTS.BASE);
    return response as unknown as Transcript[];
  },

  getTranscriptDetail: async (id: string | number): Promise<Transcript> => {
    const response = await apiClient.get<Transcript>(API_ENDPOINTS.TRANSCRIPTS.BY_ID(id));
    return response as unknown as Transcript;
  },

  createTranscript: async (payload: CreateTranscriptPayload): Promise<Transcript> => {
    const response = await apiClient.post<Transcript>(API_ENDPOINTS.TRANSCRIPTS.BASE, payload);
    return response as unknown as Transcript;
  },

  updateTranscript: async (id: string | number, payload: UpdateTranscriptPayload): Promise<Transcript> => {
    const response = await apiClient.patch<Transcript>(API_ENDPOINTS.TRANSCRIPTS.UPDATE(id), payload);
    return response as unknown as Transcript;
  },

  deleteTranscript: async (id: string | number): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.TRANSCRIPTS.DELETE(id));
  },

  sendSttAll: async (audioUploadId: string | number): Promise<void> => {
    await apiClient.post(API_ENDPOINTS.TRANSCRIPTS.SEND_STT_ALL(audioUploadId));
  },

  analyzeWithSSE: async ({
    audioUploadId,
    reanalyze = false,
    onProgress,
    onMessage,
    onError,
    onComplete,
    signal,
  }: {
    audioUploadId: string | number;
    reanalyze?: boolean;
    onProgress?: (percent: number, message?: string, stage?: string, raw?: unknown) => void;
    onMessage?: (eventData: unknown) => void;
    onError?: (error: unknown) => void;
    onComplete?: (result: unknown) => void;
    signal?: AbortSignal;
  }): Promise<unknown> => {
    const token = useAuthStore.getState().access_token;
    const baseUrl = env.API_URL.replace(/\/+$/, "");
    const url = `${baseUrl}${API_ENDPOINTS.TRANSCRIPTS.ANALYZE}?sse=true`;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({
          audioUploadId: String(audioUploadId).trim(),
          reanalyze: Boolean(reanalyze),
        }),
        signal,
      });

      if (!response.ok) {
        let errMessage = `Lỗi phân tích AI (${response.status})`;
        try {
          const errJson = await response.json();
          errMessage = errJson.message || errMessage;
        } catch {
          // fallback
        }
        throw new Error(errMessage);
      }

      let completedResult: unknown = null;
      let lastParsed: unknown = null;

      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("text/event-stream") && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";

        while (true) {
          if (completedResult) break;
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split(/\r?\n\r?\n/);
          buffer = blocks.pop() || "";

          for (const block of blocks) {
            if (!block.trim()) continue;

            let eventName = "message";
            const eventMatch = block.match(/^event:\s*([^\r\n]+)/m);
            if (eventMatch) {
              eventName = eventMatch[1].trim();
            }

            const dataLines = block
              .split(/\r?\n/)
              .filter((line) => line.startsWith("data:"))
              .map((line) => line.replace(/^data:\s*/, "").trim());

            const dataStr = dataLines.join("\n");
            if (!dataStr) continue;

            try {
              const parsed = JSON.parse(dataStr);
              lastParsed = parsed;
              onMessage?.(parsed);

              const eventType = parsed.event || eventName;
              const p =
                typeof parsed.percent === "number"
                  ? parsed.percent
                  : typeof parsed.progress === "number"
                  ? parsed.progress
                  : typeof parsed.percentage === "number"
                  ? parsed.percentage
                  : undefined;
              const msg = parsed.message || parsed.status || "";
              const stage = parsed.stage || "";

              if (typeof p === "number") {
                onProgress?.(p, msg, stage, parsed);
              }

              if (eventType === "complete" || p === 100 || parsed.isComplete) {
                completedResult = parsed;
                onProgress?.(100, msg || "Phân tích AI hoàn tất!", stage || "completed", parsed);
                onComplete?.(parsed);
                try {
                  await reader.cancel();
                } catch {
                  // ignore
                }
                break;
              } else if (eventType === "error") {
                throw new Error(msg || "Có lỗi xảy ra khi phân tích AI");
              }
            } catch (err: unknown) {
              if (err instanceof Error && err.message.includes("Có lỗi")) {
                throw err;
              }
              onMessage?.(dataStr);
            }
          }
        }

        if (!completedResult && lastParsed) {
          completedResult = lastParsed;
          onProgress?.(100, "Phân tích AI hoàn tất!", "completed", lastParsed);
          onComplete?.(lastParsed);
        }
        return completedResult;
      } else {
        let result = null;
        try {
          result = await response.json();
        } catch {
          result = await response.text();
        }
        onProgress?.(100, "Phân tích hoàn tất!", "completed", result);
        onComplete?.(result);
        return result;
      }
    } catch (err: unknown) {
      onError?.(err);
      throw err;
    }
  },
};

