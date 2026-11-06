import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  VoiceSample,
  VoiceSampleListResponse,
  UploadVoiceSampleDto,
  CreateProfileDto,
  UpdateProfileDto,
} from "./types";

export const voiceSampleService = {
  // Lấy danh sách Profile / Voice Sample - GET /profiles
  async getAll(): Promise<VoiceSampleListResponse> {
    const response = await apiClient.get<VoiceSampleListResponse>(
      API_ENDPOINTS.VOICE_SAMPLES.BASE
    );
    return response as unknown as VoiceSampleListResponse;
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
          const defaultId = defaultObj?.id ? String(defaultObj.id) : null;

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
          return obj.defaultVoiceProfile as unknown as VoiceSample;
        }
        if ("id" in response) {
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
