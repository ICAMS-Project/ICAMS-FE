import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import { env } from "@/lib/env";
import { useAuthStore } from "@/features/auth/store";
import type {
  MeetingMinute,
  UpdateMeetingMinuteDto,
  MeetingMinutesSummaryEvent,
} from "./types";

export const meetingMinuteService = {
  async getAll(): Promise<MeetingMinute[]> {
    const response = await apiClient.get<MeetingMinute[]>(
      API_ENDPOINTS.MEETING_MINUTES.BASE
    );
    return response as unknown as MeetingMinute[];
  },

  async getMyMinutes(): Promise<MeetingMinute[]> {
    const response = await apiClient.get<MeetingMinute[]>(
      API_ENDPOINTS.MEETING_MINUTES.MY_MINUTES
    );
    return response as unknown as MeetingMinute[];
  },

  async getById(id: string | number): Promise<MeetingMinute> {
    const response = await apiClient.get<MeetingMinute>(
      API_ENDPOINTS.MEETING_MINUTES.BY_ID(id)
    );
    return response as unknown as MeetingMinute;
  },

  async getByAudioUploadId(audioUploadId: string | number): Promise<MeetingMinute | null> {
    const all = await this.getAll();
    const strId = String(audioUploadId).trim();
    const match = all.find((m) => String(m.audioUploadId || "").trim() === strId);
    return match || null;
  },

  async generate(audioUploadId: string | number): Promise<void> {
    await apiClient.post(API_ENDPOINTS.MEETING_MINUTES.GENERATE(audioUploadId));
  },

  async summary(audioUploadId: string | number, sse: boolean = false): Promise<unknown> {
    const response = await apiClient.post(
      API_ENDPOINTS.MEETING_MINUTES.SUMMARY,
      {
        "audio-upload-id": String(audioUploadId),
      },
      {
        params: { sse },
      }
    );
    return response;
  },

  async summaryWithSSE({
    audioUploadId,
    onProgress,
    onMessage,
    onError,
    onComplete,
    signal,
  }: {
    audioUploadId: string | number;
    onProgress?: (
      percent: number,
      message?: string,
      stage?: string,
      raw?: MeetingMinutesSummaryEvent | unknown
    ) => void;
    onMessage?: (eventData: MeetingMinutesSummaryEvent | unknown) => void;
    onError?: (error: unknown) => void;
    onComplete?: (result: unknown) => void;
    signal?: AbortSignal;
  }): Promise<unknown> {
    try {
      const token = useAuthStore.getState().access_token;
      const baseUrl = env.API_URL.replace(/\/+$/, "");
      const url = `${baseUrl}${API_ENDPOINTS.MEETING_MINUTES.SUMMARY}?sse=true`;

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream, application/json, */*",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: "include",
        body: JSON.stringify({
          "audio-upload-id": String(audioUploadId).trim(),
        }),
        signal,
      });

      if (!response.ok) {
        let errMessage = `Lỗi tóm tắt cuộc họp (${response.status})`;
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

              if (eventType === "complete" || p === 100 || parsed.alreadyCompleted) {
                completedResult = parsed;
                onProgress?.(100, msg || "Tóm tắt cuộc họp hoàn tất!", stage || "completed", parsed);
                onComplete?.(parsed);
                try {
                  await reader.cancel();
                } catch {
                  // ignore
                }
                break;
              } else if (eventType === "error") {
                throw new Error(msg || "Có lỗi xảy ra khi tóm tắt cuộc họp");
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
          onProgress?.(100, "Tóm tắt hoàn tất!", "completed", lastParsed);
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
        onProgress?.(100, "Tóm tắt thành công!", "completed", result);
        onComplete?.(result);
        return result;
      }
    } catch (err: unknown) {
      onError?.(err);
      throw err;
    }
  },

  async update(id: string | number, data: UpdateMeetingMinuteDto): Promise<MeetingMinute> {
    const response = await apiClient.patch<MeetingMinute>(
      API_ENDPOINTS.MEETING_MINUTES.UPDATE(id),
      data
    );
    return response as unknown as MeetingMinute;
  },

  async remove(id: string | number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.MEETING_MINUTES.DELETE(id));
  },
};
