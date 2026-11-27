import apiClient from "@/lib/axios";
import { env } from "@/lib/env";
import { useAuthStore } from "@/features/auth/store";
import type {
  CreateGuestMeetingDto,
  GetGuestMeetingsParams,
  GuestMeeting,
  GuestMeetingListResponse,
  GuestMeetingPaginationMeta,
  GuestMeetingSseCallbacks,
  GuestMeetingSseEvent,
  UpdateGuestMeetingDto,
} from "./types";

export const GUEST_MEETING_ENDPOINTS = {
  BASE: "/guest-meetings",
  BY_ID: (id: string) => `/guest-meetings/${id}`,
  BY_MEETING: (meetingInformationId: string) =>
    `/guest-meetings/meeting/${meetingInformationId}`,
};

export const getGuestAudioUrl = (
  guest?: Partial<GuestMeeting> | null
): string | null => {
  if (!guest) return null;
  return (
    guest.audioUrl ||
    guest.url ||
    guest.downloadUrl ||
    guest.linkAudio ||
    guest.audioLink ||
    guest.fileUrl ||
    guest.storageObject?.audioUrl ||
    guest.storageObject?.url ||
    guest.storageObject?.downloadUrl ||
    null
  );
};

const extractGuestEntity = (payload: unknown): GuestMeeting => {
  const obj = payload as Record<string, unknown> | null | undefined;
  if (!obj || typeof obj !== "object") {
    return payload as GuestMeeting;
  }

  // Handle nested SSE complete payloads: { data: { data: GuestMeeting, voiceSample } } or { data: GuestMeeting }
  if ("data" in obj && obj.data && typeof obj.data === "object") {
    const inner = obj.data as Record<string, unknown>;
    if ("data" in inner && inner.data && typeof inner.data === "object") {
      return inner.data as GuestMeeting;
    }
    if ("id" in inner && "meetingInformationId" in inner) {
      return inner as unknown as GuestMeeting;
    }
  }

  return obj as unknown as GuestMeeting;
};

const buildGuestFormData = (
  data: CreateGuestMeetingDto | UpdateGuestMeetingDto,
  useSse: boolean
): FormData => {
  const formData = new FormData();
  if (data.meetingInformationId) {
    formData.append("meetingInformationId", data.meetingInformationId);
  }
  if (data.name !== undefined) {
    formData.append("name", data.name.trim());
  }
  if (data.email !== undefined && data.email.trim() !== "") {
    formData.append("email", data.email.trim());
  }
  if (data.note !== undefined && data.note.trim() !== "") {
    formData.append("note", data.note.trim());
  }
  if (data.file instanceof File) {
    formData.append("file", data.file);
  }
  if (useSse) {
    formData.append("sse", "true");
  }
  return formData;
};

const submitMultipartWithSSE = (
  method: "POST" | "PATCH",
  endpoint: string,
  formData: FormData,
  callbacks?: GuestMeetingSseCallbacks
): Promise<GuestMeeting> => {
  const token = useAuthStore.getState().access_token;
  const baseUrl = env.API_URL.replace(/\/+$/, "");
  const separator = endpoint.includes("?") ? "&" : "?";
  const url = `${baseUrl}${endpoint}${separator}sse=true`;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url, true);
    xhr.timeout = 0;

    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }

    let lastIndex = 0;
    let buffer = "";
    let completedGuest: GuestMeeting | null = null;
    let lastEvent: GuestMeetingSseEvent | null = null;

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
          const parsed = JSON.parse(dataStr) as GuestMeetingSseEvent;
          lastEvent = parsed;
          callbacks?.onMessage?.(parsed);

          const eventType = parsed.event || eventName;
          const percent =
            typeof parsed.percent === "number"
              ? parsed.percent
              : typeof parsed.progress === "number"
              ? parsed.progress
              : typeof parsed.percentage === "number"
              ? parsed.percentage
              : undefined;
          const message = parsed.message || "";
          const stage = parsed.stage || eventType;

          if (typeof percent === "number") {
            callbacks?.onProgress?.(percent, message, stage, parsed);
          }

          if (eventType === "complete" || (percent === 100 && parsed.data)) {
            const guest = extractGuestEntity(parsed);
            if (guest && guest.id) {
              completedGuest = guest;
            }
            callbacks?.onProgress?.(
              100,
              message || "Hoàn tất xử lý khách mời!",
              stage || "completed",
              parsed
            );
            callbacks?.onComplete?.(completedGuest || guest, parsed);
          } else if (eventType === "error") {
            throw new Error(message || "Có lỗi xảy ra khi xử lý khách mời");
          }
        } catch (err) {
          if (err instanceof SyntaxError) {
            callbacks?.onMessage?.(dataStr);
          } else {
            throw err;
          }
        }
      }
    };

    xhr.onprogress = () => {
      const contentType = xhr.getResponseHeader("content-type") || "";
      if (contentType.includes("text/event-stream")) {
        try {
          parseSSEChunk();
        } catch (streamErr) {
          const error =
            streamErr instanceof Error
              ? streamErr
              : new Error("Lỗi xử lý luồng SSE");
          callbacks?.onError?.(error);
          xhr.abort();
          reject(error);
        }
      }
    };

    xhr.onload = () => {
      const contentType = xhr.getResponseHeader("content-type") || "";
      if (xhr.status >= 200 && xhr.status < 300) {
        if (contentType.includes("text/event-stream")) {
          try {
            if (buffer.trim()) {
              buffer += "\n\n";
              parseSSEChunk();
            }
          } catch (streamErr) {
            const error =
              streamErr instanceof Error
                ? streamErr
                : new Error("Lỗi xử lý kết quả SSE");
            callbacks?.onError?.(error);
            reject(error);
            return;
          }
          if (completedGuest) {
            resolve(completedGuest);
            return;
          }
          if (lastEvent) {
            resolve(extractGuestEntity(lastEvent));
            return;
          }
        }

        try {
          const json = JSON.parse(xhr.responseText || "{}");
          const guest = extractGuestEntity(json);
          callbacks?.onComplete?.(guest);
          resolve(guest);
        } catch {
          reject(new Error("Phản hồi máy chủ không hợp lệ"));
        }
      } else {
        let errMsg = `Yêu cầu thất bại (${xhr.status})`;
        try {
          const errJson = JSON.parse(xhr.responseText || "{}");
          if (errJson?.message) {
            errMsg = Array.isArray(errJson.message)
              ? errJson.message.join(", ")
              : String(errJson.message);
          }
        } catch {
          // keep default message
        }
        const error = new Error(errMsg);
        callbacks?.onError?.(error);
        reject(error);
      }
    };

    xhr.onerror = () => {
      const error = new Error("Không thể kết nối tới máy chủ");
      callbacks?.onError?.(error);
      reject(error);
    };

    if (callbacks?.signal) {
      if (callbacks.signal.aborted) {
        xhr.abort();
        reject(new Error("Đã hủy yêu cầu"));
        return;
      }
      callbacks.signal.addEventListener("abort", () => {
        xhr.abort();
        reject(new Error("Đã hủy yêu cầu"));
      });
    }

    xhr.send(formData);
  });
};

export const guestMeetingService = {
  // GET /guest-meetings - Lấy danh sách khách mời các cuộc họp (có phân trang)
  async getAll(
    params?: GetGuestMeetingsParams
  ): Promise<GuestMeetingListResponse> {
    const reqPage = params?.page ?? 1;
    const reqLimit = params?.limit ?? 20;

    const response = await apiClient.get<
      GuestMeetingListResponse | GuestMeeting[]
    >(GUEST_MEETING_ENDPOINTS.BASE, {
      params: {
        meetingInformationId: params?.meetingInformationId || undefined,
        search: params?.search?.trim() || undefined,
        page: reqPage,
        limit: reqLimit,
      },
    });

    if (Array.isArray(response)) {
      return {
        data: response,
        meta: {
          total: response.length,
          page: reqPage,
          limit: reqLimit,
          totalPages: Math.max(1, Math.ceil(response.length / reqLimit)),
          hasNextPage: false,
          hasPrevPage: reqPage > 1,
        },
      };
    }

    const resObj = response as Partial<GuestMeetingListResponse>;
    const items = Array.isArray(resObj?.data) ? resObj.data : [];
    const rawMeta = resObj?.meta as Partial<GuestMeetingPaginationMeta> | undefined;
    const total = Number(rawMeta?.total ?? items.length);
    const page = Number(rawMeta?.page ?? reqPage);
    const limit = Number(rawMeta?.limit ?? reqLimit);
    const totalPages = Number(
      rawMeta?.totalPages ?? Math.max(1, Math.ceil(total / Math.max(1, limit)))
    );

    return {
      data: items,
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: Boolean(rawMeta?.hasNextPage ?? page < totalPages),
        hasPrevPage: Boolean(rawMeta?.hasPrevPage ?? page > 1),
      },
    };
  },

  // GET /guest-meetings/{id} - Lấy chi tiết thông tin một khách mời theo ID
  async getById(id: string): Promise<GuestMeeting> {
    const response = await apiClient.get<GuestMeeting>(
      GUEST_MEETING_ENDPOINTS.BY_ID(id)
    );
    return extractGuestEntity(response);
  },

  // GET /guest-meetings/meeting/{meetingInformationId} - Lấy toàn bộ khách mời của một cuộc họp cụ thể
  async getByMeetingInformationId(
    meetingInformationId: string
  ): Promise<GuestMeeting[]> {
    const response = await apiClient.get<
      GuestMeeting[] | { data?: GuestMeeting[] }
    >(GUEST_MEETING_ENDPOINTS.BY_MEETING(meetingInformationId));

    if (Array.isArray(response)) return response;
    return Array.isArray(response?.data) ? response.data : [];
  },

  // POST /guest-meetings - Tạo mới khách mời (multipart/form-data, không SSE)
  async create(data: CreateGuestMeetingDto): Promise<GuestMeeting> {
    const formData = buildGuestFormData(data, Boolean(data.sse));
    const response = await apiClient.post<GuestMeeting>(
      GUEST_MEETING_ENDPOINTS.BASE,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return extractGuestEntity(response);
  },

  // POST /guest-meetings?sse=true - Tạo mới khách mời kèm theo dõi tiến trình SSE
  createWithSSE(
    data: CreateGuestMeetingDto,
    callbacks?: GuestMeetingSseCallbacks
  ): Promise<GuestMeeting> {
    const formData = buildGuestFormData(data, true);
    return submitMultipartWithSSE(
      "POST",
      GUEST_MEETING_ENDPOINTS.BASE,
      formData,
      callbacks
    );
  },

  // PATCH /guest-meetings/{id} - Cập nhật thông tin khách mời (multipart/form-data, không SSE)
  async update(
    id: string,
    data: UpdateGuestMeetingDto
  ): Promise<GuestMeeting> {
    const formData = buildGuestFormData(data, Boolean(data.sse));
    const response = await apiClient.patch<GuestMeeting>(
      GUEST_MEETING_ENDPOINTS.BY_ID(id),
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return extractGuestEntity(response);
  },

  // PATCH /guest-meetings/{id}?sse=true - Cập nhật khách mời kèm theo dõi tiến trình SSE
  updateWithSSE(
    id: string,
    data: UpdateGuestMeetingDto,
    callbacks?: GuestMeetingSseCallbacks
  ): Promise<GuestMeeting> {
    const formData = buildGuestFormData(data, true);
    return submitMultipartWithSSE(
      "PATCH",
      GUEST_MEETING_ENDPOINTS.BY_ID(id),
      formData,
      callbacks
    );
  },

  // DELETE /guest-meetings/{id} - Xóa mềm (soft delete) khách mời khỏi cuộc họp
  async remove(id: string): Promise<void> {
    await apiClient.delete(GUEST_MEETING_ENDPOINTS.BY_ID(id));
  },
};
