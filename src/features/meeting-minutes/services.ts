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
    if (Array.isArray(response)) return response;
    if (response && typeof response === "object" && Array.isArray((response as unknown as { items?: MeetingMinute[] }).items)) {
      return (response as unknown as { items: MeetingMinute[] }).items;
    }
    return [];
  },

  async getMyMinutes(): Promise<MeetingMinute[]> {
    const response = await apiClient.get<MeetingMinute[]>(
      API_ENDPOINTS.MEETING_MINUTES.MY_MINUTES
    );
    if (Array.isArray(response)) return response;
    if (response && typeof response === "object" && Array.isArray((response as unknown as { items?: MeetingMinute[] }).items)) {
      return (response as unknown as { items: MeetingMinute[] }).items;
    }
    return [];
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

  async summary(
    options:
      | {
          meetingInformationId?: string | number;
          audioUploadId?: string | number;
          sse?: boolean;
        }
      | string
      | number,
    sseParam: boolean = false
  ): Promise<unknown> {
    let meetingInformationId: string | number | undefined;
    let audioUploadId: string | number | undefined;
    let sse = sseParam;

    if (options && typeof options === "object") {
      meetingInformationId = options.meetingInformationId;
      audioUploadId = options.audioUploadId;
      sse = options.sse ?? false;
    } else {
      audioUploadId = options;
    }

    const payload: Record<string, unknown> = {};
    if (audioUploadId) {
      payload["audio-upload-id"] = String(audioUploadId).trim();
      payload["audioUploadId"] = String(audioUploadId).trim();
    }
    if (meetingInformationId) {
      payload["meeting-information-id"] = String(meetingInformationId).trim();
      payload["meetingInformationId"] = String(meetingInformationId).trim();
    }

    // Theo Swagger Image 3: hỗ trợ path param meetingInformationId hoặc route gốc /meeting-minutes/summary
    if (meetingInformationId) {
      try {
        const response = await apiClient.post(
          `${API_ENDPOINTS.MEETING_MINUTES.SUMMARY}/${meetingInformationId}`,
          payload,
          { params: { sse } }
        );
        return response;
      } catch (err: unknown) {
        if ((err as { response?: { status?: number } })?.response?.status !== 404) {
          throw err;
        }
      }
    }

    const response = await apiClient.post(
      API_ENDPOINTS.MEETING_MINUTES.SUMMARY,
      payload,
      { params: { sse } }
    );
    return response;
  },

  async summaryWithSSE({
    meetingInformationId,
    audioUploadId,
    onProgress,
    onMessage,
    onError,
    onComplete,
    signal,
  }: {
    meetingInformationId?: string | number;
    audioUploadId?: string | number;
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
      
      const payload: Record<string, unknown> = {};
      if (audioUploadId) {
        payload["audio-upload-id"] = String(audioUploadId).trim();
        payload["audioUploadId"] = String(audioUploadId).trim();
      }
      if (meetingInformationId) {
        payload["meeting-information-id"] = String(meetingInformationId).trim();
        payload["meetingInformationId"] = String(meetingInformationId).trim();
      }

      // Theo Swagger Image 3: Path param meetingInformationId hoặc fallback /meeting-minutes/summary
      let url = `${baseUrl}${API_ENDPOINTS.MEETING_MINUTES.SUMMARY}?sse=true`;
      if (meetingInformationId) {
        url = `${baseUrl}${API_ENDPOINTS.MEETING_MINUTES.SUMMARY}/${meetingInformationId}?sse=true`;
      }

      let response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream, application/json, */*",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: "include",
        body: JSON.stringify(payload),
        signal,
      });

      // Nếu đường dẫn có meetingInformationId bị 404, fallback sang route /meeting-minutes/summary
      if (response.status === 404 && meetingInformationId) {
        const fallbackUrl = `${baseUrl}${API_ENDPOINTS.MEETING_MINUTES.SUMMARY}?sse=true`;
        response = await fetch(fallbackUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "text/event-stream, application/json, */*",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          credentials: "include",
          body: JSON.stringify(payload),
          signal,
        });
      }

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

        const processBlock = (block: string) => {
          if (!block.trim() || completedResult) return;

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
          if (!dataStr) return;

          let parsed: Record<string, unknown>;
          try {
            parsed = JSON.parse(dataStr) as Record<string, unknown>;
          } catch {
            onMessage?.(dataStr);
            return;
          }

          lastParsed = parsed;
          onMessage?.(parsed);

          const eventType = String(parsed.event || eventName || "").trim().toLowerCase();
          const stage = String(parsed.stage || "").trim();
          const stageLower = stage.toLowerCase();
          const rawP = parsed.percent ?? parsed.progress ?? parsed.percentage;
          const p =
            rawP !== undefined && rawP !== null && !isNaN(Number(rawP))
              ? Number(rawP)
              : undefined;
          const parsedData = (
            parsed.data && typeof parsed.data === "object" ? parsed.data : {}
          ) as Record<string, unknown>;
          const msg = String(parsed.message || parsedData.message || parsed.status || "");

          if (typeof p === "number") {
            onProgress?.(p, msg, stage, parsed);
          }

          // Xử lý khi tác vụ được gửi vào RabbitMQ xử lý ngầm (chưa hoàn tất ngay, không coi là complete)
          if (stageLower === "processing_background" || eventType === "queued") {
            onProgress?.(30, msg || "Đang chuyển tác vụ vào hàng đợi AI xử lý ngầm...", stage, parsed);
            return;
          }

          const isCompletedEvent =
            eventType === "complete" ||
            eventType === "completed" ||
            stageLower === "completed" ||
            stageLower === "complete" ||
            stageLower === "done" ||
            p === 100 ||
            Boolean(parsed.alreadyCompleted) ||
            Boolean(parsed.isComplete) ||
            Boolean(parsedData.alreadyCompleted) ||
            Boolean(parsedData.isComplete) ||
            (Boolean(parsedData.success) && p !== undefined && p >= 99);

          if (isCompletedEvent) {
            completedResult = parsed;
            onProgress?.(
              100,
              msg || "Tóm tắt cuộc họp hoàn tất!",
              stage || "completed",
              parsed
            );
            onComplete?.(parsed);
            return;
          }

          if (eventType === "error" || stageLower === "error") {
            throw new Error(msg || "Có lỗi xảy ra khi tóm tắt cuộc họp");
          }
        };

        while (true) {
          if (completedResult) break;
          const { done, value } = await reader.read();
          if (done) {
            buffer += decoder.decode();
            if (buffer.trim()) {
              const remainingBlocks = buffer.split(/\r?\n\r?\n/);
              for (const b of remainingBlocks) {
                processBlock(b);
                if (completedResult) break;
              }
            }
            break;
          }

          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split(/\r?\n\r?\n/);
          buffer = blocks.pop() || "";

          for (const block of blocks) {
            processBlock(block);
            if (completedResult) break;
          }

          if (completedResult) {
            reader.cancel().catch(() => {});
            break;
          }
        }

        if (!completedResult && lastParsed) {
          const lp = lastParsed as Record<string, unknown>;
          const isBackgroundQueued =
            String(lp.stage || "").toLowerCase() === "processing_background" ||
            String(lp.event || "").toLowerCase() === "queued";

          if (isBackgroundQueued) {
            completedResult = { ...lp, isBackgroundQueued: true };
          } else {
            completedResult = lastParsed;
            onProgress?.(100, "Tóm tắt hoàn tất!", "completed", lastParsed);
            onComplete?.(lastParsed);
          }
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
