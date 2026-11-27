import apiClient from "@/lib/axios";
import { useAuthStore } from "@/features/auth/store";
import { env } from "@/lib/env";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  AudioUpload,
  AudioUploadListResponse,
  AudioUploadPaginationMeta,
  GetAudioUploadsParams,
  UploadAudioMeetingDto,
  UploadAudioProgressEvent,
} from "./types";

export const audioUploadService = {
  async getAll(params?: GetAudioUploadsParams): Promise<AudioUploadListResponse> {
    const requestParams =
      params && (params.page !== undefined || params.limit !== undefined || params.meetingId || params.id)
        ? params
        : { page: 1, limit: 100 };

    const response = await apiClient.get<AudioUploadListResponse>(
      API_ENDPOINTS.AUDIO_UPLOADS.BASE,
      { params: requestParams }
    );
    const resObj = response as unknown as {
      data?: AudioUpload[];
      items?: AudioUpload[];
      meta?: Partial<AudioUploadPaginationMeta>;
    };
    const rawList: AudioUpload[] = Array.isArray(response)
      ? response
      : Array.isArray(resObj?.data)
        ? resObj.data
        : Array.isArray(resObj?.items)
          ? resObj.items
          : [];

    const rawMeta = resObj?.meta;
    const attachMeta = (list: AudioUpload[]): AudioUploadListResponse => {
      const result = [...list] as AudioUploadListResponse;
      if (rawMeta) {
        const total = Number(rawMeta.total ?? result.length);
        const page = Number(rawMeta.page ?? requestParams.page ?? 1);
        const limit = Number(rawMeta.limit ?? requestParams.limit ?? 10);
        const totalPages = Number(
          rawMeta.totalPages ?? Math.max(1, Math.ceil(total / Math.max(1, limit)))
        );
        result.meta = {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: Boolean(rawMeta.hasNextPage ?? page < totalPages),
          hasPrevPage: Boolean(rawMeta.hasPrevPage ?? page > 1),
        };
      }
      return result;
    };

    if (params?.meetingId) {
      const targetMeetingId = String(params.meetingId).trim().toLowerCase();
      const filtered = rawList.filter((u) => {
        const uRec = u as unknown as Record<string, unknown>;
        const mObj = (uRec.meeting || uRec.meetingRecord || uRec.meeting_record) as
          | { id?: string | number }
          | undefined;
        const uMeetingId = String(
          u.meetingId ||
            uRec.meeting_id ||
            uRec.meetingInformationId ||
            uRec.meeting_record_id ||
            mObj?.id ||
            ""
        )
          .trim()
          .toLowerCase();
        return uMeetingId === targetMeetingId;
      });
      // Sort newest upload first by uploadedAt / createdAt
      return attachMeta(
        [...filtered].sort((a, b) => {
          const aRec = a as unknown as Record<string, unknown>;
          const bRec = b as unknown as Record<string, unknown>;
          const tA = new Date(
            String(a.uploadedAt || aRec.createdAt || aRec.uploaded_at || 0)
          ).getTime();
          const tB = new Date(
            String(b.uploadedAt || bRec.createdAt || bRec.uploaded_at || 0)
          ).getTime();
          if (!isNaN(tA) && !isNaN(tB) && tA !== tB) return tB - tA;
          return 0;
        })
      );
    }

    return attachMeta(rawList);
  },

  async getById(id: string | number): Promise<AudioUpload> {
    const response = await apiClient.get<AudioUpload | AudioUpload[]>(
      API_ENDPOINTS.AUDIO_UPLOADS.BY_ID(id)
    );
    if (Array.isArray(response)) {
      const found = response.find((u) => String(u.id).trim() === String(id).trim());
      return (found || response[0]) as AudioUpload;
    }
    return response as unknown as AudioUpload;
  },

  async upload({ file, meetingId }: UploadAudioMeetingDto): Promise<AudioUpload> {
    const formData = new FormData();
    formData.append("file", file);
    if (meetingId) {
      formData.append("meetingId", meetingId);
    }

    const response = await apiClient.post<AudioUpload>(
      API_ENDPOINTS.AUDIO_UPLOADS.UPLOAD,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response as unknown as AudioUpload;
  },

  async uploadWithSSE({
    file,
    meetingId,
    onProgress,
    onMessage,
    onError,
    onComplete,
    signal,
  }: {
    file: File;
    meetingId: string;
    onProgress?: (percent: number, message?: string, stage?: string, raw?: unknown) => void;
    onMessage?: (eventData: UploadAudioProgressEvent | unknown) => void;
    onError?: (error: unknown) => void;
    onComplete?: (result: unknown) => void;
    signal?: AbortSignal;
  }): Promise<unknown> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("meetingId", meetingId);

    const token = useAuthStore.getState().access_token;
    const baseUrl = env.API_URL.replace(/\/+$/, "");
    const url = `${baseUrl}${API_ENDPOINTS.UPLOAD.AUDIO}`;

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", url, true);
      // timeout = 0: Không giới hạn thời gian chờ ở phía trình duyệt (No client timeout)
      xhr.timeout = 0;

      if (token) {
        xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      }

      // 1. Giám sát tiến độ tải file lên server theo số byte thực tế (0% -> 95%)
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && e.total > 0) {
          const uploadPct = Math.min(95, Math.round((e.loaded / e.total) * 100));
          const loadedMb = (e.loaded / (1024 * 1024)).toFixed(1);
          const totalMb = (e.total / (1024 * 1024)).toFixed(1);
          onProgress?.(
            uploadPct,
            `Đang tải tệp lên máy chủ: ${uploadPct}% (${loadedMb} MB / ${totalMb} MB)...`,
            "uploading"
          );
        }
      };

      xhr.upload.onload = () => {
        onProgress?.(
          96,
          "Đã truyền dữ liệu xong, đang chờ máy chủ xử lý phân tích âm thanh...",
          "processing"
        );
      };

      let lastIndex = 0;
      let buffer = "";
      let completedResult: unknown = null;
      let lastParsed: unknown = null;

      const parseSSEChunk = () => {
        const newText = xhr.responseText.slice(lastIndex);
        if (!newText) return;
        lastIndex = xhr.responseText.length;

        buffer += newText;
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

          const dataStr = dataLines.join("");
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
              onProgress?.(100, msg || "Tải lên thành công!", stage || "completed", parsed);
              onComplete?.(parsed);
            } else if (eventType === "error") {
              throw new Error(msg || "Có lỗi xảy ra khi xử lý file âm thanh");
            }
          } catch (err: unknown) {
            if (err instanceof Error && err.message.includes("Có lỗi")) {
              throw err;
            }
            onMessage?.(dataStr);
          }
        }
      };

      // 2. Nhận các gói tin SSE stream từ backend
      xhr.onprogress = () => {
        const contentType = xhr.getResponseHeader("content-type") || "";
        if (contentType.includes("text/event-stream")) {
          try {
            parseSSEChunk();
          } catch (streamErr) {
            onError?.(streamErr);
            reject(streamErr);
          }
        }
      };

      // 3. Xử lý phản hồi khi kết thúc request
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const contentType = xhr.getResponseHeader("content-type") || "";
          if (contentType.includes("text/event-stream")) {
            try {
              parseSSEChunk();
            } catch (streamErr) {
              onError?.(streamErr);
              reject(streamErr);
              return;
            }
          }

          if (!completedResult) {
            let resData: unknown;
            try {
              resData = JSON.parse(xhr.responseText);
            } catch {
              resData = xhr.responseText;
            }
            completedResult = resData || lastParsed;
            onProgress?.(100, "Tải lên thành công!", "completed", completedResult);
            onComplete?.(completedResult);
          }
          resolve(completedResult);
        } else {
          let errMessage = `Lỗi tải lên (${xhr.status}): ${xhr.statusText || "Máy chủ phản hồi lỗi"}`;
          try {
            const errJson = JSON.parse(xhr.responseText);
            errMessage = errJson.message || errMessage;
          } catch {
            // keep fallback
          }
          const err = new Error(errMessage);
          onError?.(err);
          reject(err);
        }
      };

      xhr.onerror = () => {
        const netErr = new Error(
          "Kết nối tới máy chủ bị ngắt đột ngột sau thời gian truyền dữ liệu (Server Socket / Proxy Timeout hoặc gián đoạn mạng). Vui lòng kiểm tra timeout trên Server."
        );
        onError?.(netErr);
        reject(netErr);
      };

      xhr.ontimeout = () => {
        const timeoutErr = new Error("Quá thời gian chờ phản hồi từ máy chủ (Timeout).");
        onError?.(timeoutErr);
        reject(timeoutErr);
      };

      if (signal) {
        if (signal.aborted) {
          xhr.abort();
          reject(new Error("Yêu cầu tải lên đã bị hủy."));
          return;
        }
        signal.addEventListener("abort", () => {
          xhr.abort();
          reject(new Error("Yêu cầu tải lên đã bị hủy."));
        });
      }

      xhr.send(formData);
    });
  },

  async remove(id: string | number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.AUDIO_UPLOADS.DELETE(id));
  },
};

