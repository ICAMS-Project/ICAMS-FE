import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type {
  GetGuestMeetingsParams,
  GuestMeeting,
  GuestMeetingSseStage,
  GuestMeetingUploadState,
} from "./types";

interface GuestMeetingStoreState {
  filters: GetGuestMeetingsParams;
  selectedGuestId: string | null;
  uploadState: GuestMeetingUploadState;

  setFilters: (partial: Partial<GetGuestMeetingsParams>) => void;
  resetFilters: (meetingInformationId?: string) => void;
  setSelectedGuestId: (id: string | null) => void;

  startProcessing: (message?: string) => void;
  updateProgress: (
    progress: number,
    message?: string,
    stage?: GuestMeetingSseStage
  ) => void;
  completeProcessing: (guest: GuestMeeting | null, message?: string) => void;
  failProcessing: (error: string) => void;
  resetProcessing: () => void;
}

const initialUploadState: GuestMeetingUploadState = {
  isProcessing: false,
  progress: 0,
  stage: "idle",
  message: "",
  error: null,
  lastGuest: null,
};

const initialFilters: GetGuestMeetingsParams = {
  meetingInformationId: undefined,
  search: "",
  page: 1,
  limit: 20,
};

export const useGuestMeetingStore = create<GuestMeetingStoreState>()(
  devtools(
    (set) => ({
      filters: initialFilters,
      selectedGuestId: null,
      uploadState: initialUploadState,

      setFilters: (partial) =>
        set((state) => ({
          filters: {
            ...state.filters,
            ...partial,
          },
        })),

      resetFilters: (meetingInformationId) =>
        set({
          filters: {
            ...initialFilters,
            ...(meetingInformationId ? { meetingInformationId } : {}),
          },
        }),

      setSelectedGuestId: (selectedGuestId) => set({ selectedGuestId }),

      startProcessing: (message = "Đang khởi tạo...") =>
        set({
          uploadState: {
            isProcessing: true,
            progress: 0,
            stage: "start",
            message,
            error: null,
            lastGuest: null,
          },
        }),

      updateProgress: (progress, message, stage) =>
        set((state) => ({
          uploadState: {
            ...state.uploadState,
            isProcessing: true,
            progress: Math.max(0, Math.min(100, progress)),
            ...(message !== undefined ? { message } : {}),
            ...(stage !== undefined ? { stage } : {}),
          },
        })),

      completeProcessing: (lastGuest, message = "Hoàn tất!") =>
        set({
          uploadState: {
            isProcessing: false,
            progress: 100,
            stage: "completed",
            message,
            error: null,
            lastGuest,
          },
        }),

      failProcessing: (error) =>
        set((state) => ({
          uploadState: {
            ...state.uploadState,
            isProcessing: false,
            stage: "error",
            error,
          },
        })),

      resetProcessing: () => set({ uploadState: initialUploadState }),
    }),
    { name: "guest-meeting-store" }
  )
);
