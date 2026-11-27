import { create } from "zustand";
import type { QueryClient } from "@tanstack/react-query";
import { transcriptsService } from "@/features/transcripts/services";
import { QUERY_KEYS } from "@/shared/constants";

export interface AiAnalysisJobState {
  hasStarted: boolean;
  isAnalyzing: boolean;
  isReanalyzing: boolean;
  isDone: boolean;
  progress: number;
  statusMessage: string;
  error: string | null;
}

interface StartAnalysisParams {
  jobKey: string;
  audioUploadId: string;
  reanalyze?: boolean;
  queryClient: QueryClient;
  completeMessage?: string;
  onComplete?: () => void;
}

interface AiAnalysisStore {
  jobs: Record<string, AiAnalysisJobState>;
  startAnalysis: (params: StartAnalysisParams) => Promise<void>;
}

const activeControllers = new Map<string, AbortController>();

export const useAiAnalysisStore = create<AiAnalysisStore>((set, get) => ({
  jobs: {},

  startAnalysis: async ({
    jobKey,
    audioUploadId,
    reanalyze = false,
    queryClient,
    completeMessage,
    onComplete,
  }) => {
    const existing = get().jobs[jobKey];
    if (existing?.isAnalyzing) {
      return;
    }
    if (!reanalyze && existing && (existing.isDone || (existing.hasStarted && !existing.error))) {
      return;
    }

    const prevController = activeControllers.get(jobKey);
    if (prevController) {
      prevController.abort();
    }
    const abortCtrl = new AbortController();
    activeControllers.set(jobKey, abortCtrl);

    set((state) => ({
      jobs: {
        ...state.jobs,
        [jobKey]: {
          hasStarted: true,
          isAnalyzing: true,
          isReanalyzing: reanalyze,
          isDone: false,
          progress: 15,
          statusMessage:
            "Đọc dữ liệu DB lấy audio segments và profiles người tham gia...",
          error: null,
        },
      },
    }));

    try {
      const analyzeResult = await transcriptsService.analyzeWithSSE({
        audioUploadId,
        reanalyze,
        signal: abortCtrl.signal,
        onProgress: (p, msg, stage) => {
          const currentP = Math.min(100, Math.max(10, Math.round(p)));
          set((state) => {
            const cur = state.jobs[jobKey];
            if (!cur) return state;
            return {
              jobs: {
                ...state.jobs,
                [jobKey]: {
                  ...cur,
                  progress: Math.max(cur.progress, currentP),
                  statusMessage: msg || stage || cur.statusMessage,
                },
              },
            };
          });
        },
      });

      if (abortCtrl.signal.aborted) return;

      const analyzeObj = analyzeResult as { message?: string } | undefined;

      set((state) => ({
        jobs: {
          ...state.jobs,
          [jobKey]: {
            hasStarted: true,
            isAnalyzing: false,
            isReanalyzing: false,
            isDone: true,
            progress: 100,
            statusMessage:
              analyzeObj?.message ||
              completeMessage ||
              "Phân tích nhận diện người nói hoàn tất 100%!",
            error: null,
          },
        },
      }));

      onComplete?.();

      Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUDIO_UPLOADS }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TRANSCRIPTS }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUDIO_SEGMENTS }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_INFORMATION }),
      ]).catch(() => {});
    } catch (err: unknown) {
      const errorObj = err as { name?: string; message?: string } | undefined;
      if (
        abortCtrl.signal.aborted ||
        errorObj?.name === "AbortError" ||
        errorObj?.message?.includes("aborted")
      ) {
        return;
      }
      set((state) => ({
        jobs: {
          ...state.jobs,
          [jobKey]: {
            hasStarted: true,
            isAnalyzing: false,
            isReanalyzing: false,
            isDone: false,
            progress: state.jobs[jobKey]?.progress ?? 15,
            statusMessage: state.jobs[jobKey]?.statusMessage ?? "",
            error:
              errorObj?.message ||
              "Quá trình phân tích AI gặp sự cố. Vui lòng thử lại!",
          },
        },
      }));
    } finally {
      if (activeControllers.get(jobKey) === abortCtrl) {
        activeControllers.delete(jobKey);
      }
    }
  },
}));
