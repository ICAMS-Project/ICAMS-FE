import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  VoiceSample,
  VoiceSampleListResponse,
  VoiceSamplePaginationMeta,
  GetVoiceSamplesParams,
  UploadVoiceSampleDto,
  CreateProfileDto,
  UpdateProfileDto,
} from "./types";
import { isDeletedVoiceSampleStatus } from "./utils/status";

const extractVoiceSampleListAndMeta = (
  response: unknown,
  fallbackPage: number,
  fallbackLimit: number
): { items: VoiceSample[]; meta?: VoiceSamplePaginationMeta } => {
  const resObj = response as {
    data?: VoiceSample[];
    meta?: Partial<VoiceSamplePaginationMeta>;
  };
  const items: VoiceSample[] = Array.isArray(response)
    ? (response as VoiceSample[])
    : Array.isArray(resObj?.data)
      ? resObj.data
      : [];

  const rawMeta = resObj?.meta;
  if (!rawMeta) {
    return { items };
  }

  const total = Number(rawMeta.total ?? items.length);
  const page = Number(rawMeta.page ?? fallbackPage);
  const limit = Number(rawMeta.limit ?? fallbackLimit);
  const totalPages = Number(
    rawMeta.totalPages ?? Math.max(1, Math.ceil(total / Math.max(1, limit)))
  );

  return {
    items,
    meta: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: Boolean(rawMeta.hasNextPage ?? page < totalPages),
      hasPrevPage: Boolean(rawMeta.hasPrevPage ?? page > 1),
    },
  };
};

export const voiceSampleService = {
  // Lấy danh sách Profile / Voice Sample - GET /profiles (hỗ trợ phân trang page, limit)
  async getAll(params?: GetVoiceSamplesParams): Promise<VoiceSampleListResponse> {
    if (params?.page !== undefined || params?.limit !== undefined) {
      const reqPage = params.page ?? 1;
      const reqLimit = params.limit ?? 10;
      const response = await apiClient.get<VoiceSampleListResponse>(
        API_ENDPOINTS.VOICE_SAMPLES.BASE,
        { params: { page: reqPage, limit: reqLimit } }
      );
      const { items, meta } = extractVoiceSampleListAndMeta(
        response,
        reqPage,
        reqLimit
      );
      const result = [...items] as VoiceSampleListResponse;
      if (meta) {
        result.meta = meta;
      }
      return result;
    }

    const firstPage = await apiClient.get<VoiceSampleListResponse>(
      API_ENDPOINTS.VOICE_SAMPLES.BASE,
      { params: { page: 1, limit: 100 } }
    );
    const firstPageObj = firstPage as unknown as {
      data?: VoiceSample[];
      meta?: { totalPages?: number; limit?: number };
    };
    const firstList: VoiceSample[] = Array.isArray(firstPage)
      ? (firstPage as unknown as VoiceSample[])
      : Array.isArray(firstPageObj?.data)
      ? firstPageObj.data
      : [];

    const meta = firstPageObj?.meta;
    const totalPages = Number(meta?.totalPages || 1);

    if (totalPages > 1) {
      const pagePromises: Promise<VoiceSample[]>[] = [];
      for (let page = 2; page <= totalPages; page++) {
        pagePromises.push(
          apiClient
            .get<VoiceSampleListResponse>(API_ENDPOINTS.VOICE_SAMPLES.BASE, {
              params: { page, limit: Number(meta?.limit || 100) },
            })
            .then((res) => {
              const resObj = res as unknown as { data?: VoiceSample[] };
              return Array.isArray(res)
                ? (res as unknown as VoiceSample[])
                : Array.isArray(resObj?.data)
                ? resObj.data
                : [];
            })
            .catch(() => [])
        );
      }

      const otherPages = await Promise.all(pagePromises);
      const map = new Map<string, VoiceSample>();
      for (const item of firstList) {
        if (item && item.id !== undefined && item.id !== null) {
          map.set(String(item.id), item);
        }
      }
      for (const pageItems of otherPages) {
        for (const item of pageItems) {
          if (item && item.id !== undefined && item.id !== null) {
            map.set(String(item.id), item);
          }
        }
      }
      return Array.from(map.values());
    }

    return firstList;
  },

  // Lấy danh sách Profile theo userId - GET /profiles?userId=...
  async getByUserId(userId: string): Promise<VoiceSample[]> {
    try {
      const response = await apiClient.get<VoiceSampleListResponse>(
        API_ENDPOINTS.VOICE_SAMPLES.BASE,
        { params: { userId, page: 1, limit: 100 } }
      );
      if (Array.isArray(response)) return response as unknown as VoiceSample[];
      const resObj = response as unknown as { data?: VoiceSample[] };
      if (Array.isArray(resObj?.data)) return resObj.data;
      return [];
    } catch {
      return [];
    }
  },

  // Lấy Profile của người dùng hiện tại (kèm liên kết storage và link tải trực tiếp) - GET /profiles/my-profile
  async getMyProfiles(): Promise<VoiceSample[]> {
    try {
      const response = await apiClient.get<unknown>(
        API_ENDPOINTS.VOICE_SAMPLES.MY_PROFILE
      );
      if (Array.isArray(response)) return response as VoiceSample[];
      if (response && typeof response === "object") {
        const obj = response as unknown as Record<string, unknown>;

        // 1. Phản hồi mới: Đối tượng người dùng chứa danh sách voiceProfiles / profiles
        const profileList = (
          Array.isArray(obj.voiceProfiles)
            ? obj.voiceProfiles
            : Array.isArray(obj.profiles)
            ? obj.profiles
            : Array.isArray(obj.items)
            ? obj.items
            : Array.isArray(obj.data)
            ? obj.data
            : null
        ) as VoiceSample[] | null;

        if (profileList && Array.isArray(profileList)) {
          const defaultObj = (
            obj.defaultVoiceProfile && typeof obj.defaultVoiceProfile === "object"
              ? (obj.defaultVoiceProfile as Record<string, unknown>)
              : null
          );
          const defaultId =
            defaultObj?.id && defaultObj.isDefault === true
              ? String(defaultObj.id)
              : null;

          const userInfo = {
            id: (obj.id || obj.userId ? String(obj.id || obj.userId) : undefined) as string | undefined,
            fullName: (obj.fullName as string) || undefined,
            email: (obj.email as string) || undefined,
          };

          return profileList.map((p) => {
            const isDef = Boolean(p.isDefault) || (defaultId ? String(p.id) === defaultId : false);
            return {
              ...p,
              isDefault: isDef,
              user: p.user || (userInfo.id ? userInfo : undefined),
              userId: p.userId || userInfo.id,
            };
          }) as VoiceSample[];
        }

        // 2. Phản hồi cũ: Bản ghi profile đơn lẻ
        if (obj.storageObjectId || obj.sampleStatus) {
          return [obj as unknown as VoiceSample];
        }
      }
      return [];
    } catch {
      return [];
    }
  },

  // Lấy Profile mặc định của người dùng hiện tại (isDefault: true) - GET /profiles/my-default (Ảnh 4)
  async getMyDefault(): Promise<VoiceSample | null> {
    try {
      const response = await apiClient.get<unknown>(
        API_ENDPOINTS.VOICE_SAMPLES.MY_DEFAULT
      );
      if (response && typeof response === "object") {
        const obj = response as unknown as Record<string, unknown>;
        if (obj.defaultVoiceProfile && typeof obj.defaultVoiceProfile === "object") {
          const def = obj.defaultVoiceProfile as unknown as VoiceSample;
          return def.isDefault === true && !isDeletedVoiceSampleStatus(def.sampleStatus)
            ? def
            : null;
        }
        // Nếu phản hồi là đối tượng User nhưng defaultVoiceProfile là null, kiểm tra danh sách voiceProfiles đi kèm
        if ("defaultVoiceProfile" in obj) {
          const list = Array.isArray(obj.voiceProfiles)
            ? (obj.voiceProfiles as VoiceSample[])
            : Array.isArray(obj.profiles)
            ? (obj.profiles as VoiceSample[])
            : [];
          const active = list.filter((p) => p && !isDeletedVoiceSampleStatus(p.sampleStatus));
          return active.find((p) => p.isDefault === true) || null;
        }
        // Chỉ trả về trực tiếp nếu thực sự là đối tượng VoiceSample (có sampleStatus, storageObjectId hoặc embedding)
        if ("sampleStatus" in obj || "storageObjectId" in obj || "embedding" in obj) {
          return response as unknown as VoiceSample;
        }
      }
      return null;
    } catch {
      return null;
    }
  },

  // Đặt một Profile làm mặc định cho người dùng - PATCH /profiles/{id}/set-default
  async setDefault(id: string | number): Promise<VoiceSample> {
    const response = await apiClient.patch<VoiceSample>(
      API_ENDPOINTS.VOICE_SAMPLES.SET_DEFAULT(id)
    );
    return response as unknown as VoiceSample;
  },

  // Tìm Profile theo ID - GET /profiles/{id}
  async getById(id: string | number): Promise<VoiceSample> {
    const response = await apiClient.get<VoiceSample>(
      API_ENDPOINTS.VOICE_SAMPLES.BY_ID(id)
    );
    return response as unknown as VoiceSample;
  },

  // Tạo Profile mới - POST /profiles (System Admin & Customer)
  async create(data: CreateProfileDto): Promise<VoiceSample> {
    const response = await apiClient.post<VoiceSample>(
      API_ENDPOINTS.VOICE_SAMPLES.BASE,
      data
    );
    return response as unknown as VoiceSample;
  },

  // Upload voice sample mẫu âm thanh giọng nói - POST /profiles/upload-voice-sample
  async upload({
    file,
    userId,
    speakerId,
    sse = false,
  }: UploadVoiceSampleDto): Promise<VoiceSample> {
    const formData = new FormData();
    formData.append("file", file);

    const targetUserId = userId || (speakerId ? String(speakerId) : undefined);
    if (targetUserId) {
      formData.append("userId", targetUserId);
    }

    const url = `${API_ENDPOINTS.VOICE_SAMPLES.UPLOAD}?sse=${sse}`;
    const response = await apiClient.post<VoiceSample>(url, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response as unknown as VoiceSample;
  },

  // Cập nhật Profile theo ID - PATCH /profiles/{id} (System Admin & Customer)
  async update(
    id: string | number,
    data: UpdateProfileDto
  ): Promise<VoiceSample> {
    const response = await apiClient.patch<VoiceSample>(
      API_ENDPOINTS.VOICE_SAMPLES.UPDATE(id),
      data
    );
    return response as unknown as VoiceSample;
  },

  // Xóa Profile theo ID - DELETE /profiles/{id}
  async remove(id: string | number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.VOICE_SAMPLES.DELETE(id));
  },
};
