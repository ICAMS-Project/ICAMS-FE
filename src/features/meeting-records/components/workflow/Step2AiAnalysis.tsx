import React, { useEffect, useState, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Cpu,
  CheckCircle2,
  Loader2,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { toast } from "sonner";
import { transcriptsService } from "@/features/transcripts/services";
import { meetingMinuteService } from "@/features/meeting-minutes/services";
import { QUERY_KEYS } from "@/shared/constants";
import { useTranslation } from "@/shared/i18n";

interface Step2AiAnalysisProps {
  meetingId?: string;
  meetingTitle: string;
  audioFileName?: string;
  onGoToReview: (mode?: string) => void;
  onAnalysisComplete?: () => void;
  audioUploadId?: string;
  onBackToStep1?: () => void;
  isInitialComplete?: boolean;
  autoStart?: boolean;
}

export const Step2AiAnalysis: React.FC<Step2AiAnalysisProps> = ({
  meetingId,
  meetingTitle,
  audioFileName = "Bản ghi âm cuộc họp",
  onGoToReview,
  onAnalysisComplete,
  audioUploadId,
  onBackToStep1,
  isInitialComplete = false,
  autoStart = false,
}) => {
  const { tr } = useTranslation();
  const queryClient = useQueryClient();
  const [hasStarted, setHasStarted] = useState(isInitialComplete);
  const [progress, setProgress] = useState(isInitialComplete ? 100 : 0);
  const [statusMessage, setStatusMessage] = useState(
    isInitialComplete
      ? "Phân tích AI hoàn tất 100%!"
      : "Chưa xử lý AI — sẵn sàng phân tích & nhận diện người nói"
  );
  const [isDone, setIsDone] = useState(isInitialComplete);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortCtrlRef = useRef<AbortController | null>(null);
  const hasAutoStartedForUploadRef = useRef<string | null>(null);
  const onAnalysisCompleteRef = useRef(onAnalysisComplete);

  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summaryProgress, setSummaryProgress] = useState(0);

  useEffect(() => {
    onAnalysisCompleteRef.current = onAnalysisComplete;
  }, [onAnalysisComplete]);

  // Only abort active SSE requests when Step2AiAnalysis actually unmounts
  useEffect(() => {
    return () => {
      abortCtrlRef.current?.abort();
    };
  }, []);

  const [prevInitialComplete, setPrevInitialComplete] = useState(isInitialComplete);
  if (isInitialComplete !== prevInitialComplete) {
    setPrevInitialComplete(isInitialComplete);
    if (isInitialComplete && !isReanalyzing && !isAnalyzing) {
      setIsDone(true);
      setProgress(100);
      setHasStarted(true);
    }
  }

  const runAiAnalysis = useCallback(
    async (options?: { reanalyze?: boolean }) => {
      const isReanalyze = Boolean(options?.reanalyze);
      if (!isReanalyze && (isInitialComplete || isDone)) return;

      if (!audioUploadId) {
        setError(
          "Không tìm thấy mã tải lên bản ghi âm (audioUploadId). Vui lòng quay lại Bước 1 để tải file lên."
        );
        setIsAnalyzing(false);
        setIsReanalyzing(false);
        return;
      }

      // Abort any previous in-flight request before starting a new one
      if (abortCtrlRef.current) {
        abortCtrlRef.current.abort();
      }
      const abortCtrl = new AbortController();
      abortCtrlRef.current = abortCtrl;

      setHasStarted(true);
      setIsAnalyzing(true);
      setError(null);
      setProgress(15);
      setStatusMessage("Đọc dữ liệu DB lấy audio segments và profiles người tham gia...");

      try {
        const analyzeResult = await transcriptsService.analyzeWithSSE({
          audioUploadId,
          reanalyze: isReanalyze,
          signal: abortCtrl.signal,
          onProgress: (p, msg, stage) => {
            const currentP = Math.min(100, Math.max(10, Math.round(p)));
            setProgress((prev) => Math.max(prev, currentP));
            if (msg) {
              setStatusMessage(msg);
            } else if (stage) {
              setStatusMessage(stage);
            }
          },
          onMessage: (data) => {
            console.log("AI Analyze SSE event:", data);
          },
        });

        if (abortCtrl.signal.aborted) return;

        console.log("AI Analyze completed:", analyzeResult);

        const analyzeObj = analyzeResult as { message?: string } | undefined;

        // Cập nhật hoàn tất phân tích nhận diện người nói
        setProgress(100);
        setIsAnalyzing(false);
        setIsReanalyzing(false);
        setStatusMessage(
          analyzeObj?.message ||
            tr("Phân tích nhận diện người nói hoàn tất 100%!", "Speaker diarization 100% complete!")
        );
        setIsDone(true);
        onAnalysisCompleteRef.current?.();

        // Đồng bộ lại cache dữ liệu thực từ Backend (transcripts, audio_segments, uploads, meeting_records)
        Promise.all([
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUDIO_UPLOADS }),
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TRANSCRIPTS }),
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUDIO_SEGMENTS }),
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_RECORDS }),
        ]).catch(() => {});
      } catch (err: unknown) {
        const errorObj = err as { name?: string; message?: string } | undefined;
        if (
          abortCtrl.signal.aborted ||
          errorObj?.name === "AbortError" ||
          errorObj?.message?.includes("aborted")
        ) {
          console.log("AI analysis aborted:", errorObj?.message);
          return;
        }
        console.error("AI analysis error:", err);
        setIsAnalyzing(false);
        setIsReanalyzing(false);
        setError(errorObj?.message || "Quá trình phân tích AI gặp sự cố. Vui lòng thử lại!");
      }
    },
    [audioUploadId, isInitialComplete, isDone, queryClient]
  );

  const handleGenerateMinutesInStep2 = async () => {
    if (!audioUploadId) {
      toast.error(
        tr(
          "Không tìm thấy mã tải lên bản ghi âm (audioUploadId) để tạo biên bản!",
          "audioUploadId not found to generate meeting minutes!"
        )
      );
      return;
    }

    setIsSummarizing(true);
    setSummaryProgress(15);
    try {
      const result = await meetingMinuteService.summaryWithSSE({
        meetingRecordId: meetingId,
        audioUploadId: String(audioUploadId),
        signal: abortCtrlRef.current?.signal,
        onProgress: (p) => {
          setSummaryProgress(Math.max(15, Math.min(100, Math.round(p))));
        },
      });

      await Promise.allSettled([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES_MY }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_RECORDS }),
      ]);

      const isQueued = Boolean((result as Record<string, unknown> | null)?.isBackgroundQueued);
      if (isQueued) {
        toast.info(
          tr(
            "Yêu cầu tạo biên bản đã được gửi đến AI. Hệ thống đang tổng hợp nội dung trong nền và sẽ tự động hiển thị khi hoàn tất!",
            "Minutes generation request sent to AI. The system is summarizing in background and will update automatically once completed!"
          )
        );
      } else {
        toast.success(
          tr("Đã tạo biên bản cuộc họp thành công!", "Meeting minutes generated successfully!")
        );
      }
      onGoToReview(isQueued ? "generating" : undefined);
    } catch (err: unknown) {
      console.warn("Summary SSE warning, trying REST fallback:", err);
      try {
        await meetingMinuteService.summary({
          meetingRecordId: meetingId,
          audioUploadId: String(audioUploadId),
          sse: false,
        });
        await Promise.allSettled([
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES }),
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES_MY }),
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_RECORDS }),
        ]);
        toast.info(
          tr(
            "Đã gửi yêu cầu tạo biên bản đến hệ thống AI. Vui lòng kiểm tra lại tại Bước 3!",
            "Minutes generation request sent to AI. Please check Step 3!"
          )
        );
        onGoToReview("generating");
      } catch (fallbackErr: unknown) {
        const errorObj = fallbackErr as { message?: string } | undefined;
        toast.error(
          errorObj?.message ||
            tr("Tạo biên bản thất bại, vui lòng thử lại!", "Failed to generate minutes, please try again!")
        );
      }
    } finally {
      setIsSummarizing(false);
      setSummaryProgress(0);
    }
  };

  const handleReanalyze = () => {
    setIsReanalyzing(true);
    setIsDone(false);
    setHasStarted(true);
    setIsAnalyzing(true);
    setError(null);
    setProgress(15);
    setStatusMessage("Đọc dữ liệu DB lấy audio segments và profiles người tham gia...");
    runAiAnalysis({ reanalyze: true });
  };

  // Auto-start AI analysis once per audioUploadId when step mounts and not already complete
  useEffect(() => {
    if (!autoStart || isInitialComplete || isDone || isReanalyzing || !audioUploadId) {
      return;
    }
    if (hasAutoStartedForUploadRef.current === String(audioUploadId)) {
      return;
    }
    hasAutoStartedForUploadRef.current = String(audioUploadId);
    runAiAnalysis();
  }, [audioUploadId, autoStart, isInitialComplete, isDone, isReanalyzing, runAiAnalysis]);

  // If complete, show Image 4 screen
  if (isDone) {
    return (
      <div className="max-w-2xl mx-auto py-6 animate-in fade-in zoom-in-95 duration-300">
        <div className="bg-card border border-border/80 rounded-3xl p-6 sm:p-8 shadow-xs text-center space-y-6">
          {/* Big Green Checkmark Icon */}
          <div className="size-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-2xs">
            <CheckCircle2 className="size-9 stroke-[2.2]" />
          </div>

          <div className="space-y-2 max-w-lg mx-auto">
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
              {tr("Phân Tích Nhận Diện Người Nói Hoàn Tất 100%!", "Speaker Diarization 100% Complete!")}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {tr(
                "Đoạn hội thoại và nhận diện người nói đã được bóc tách thành công. Bạn có thể nhấn 'Tạo Biên Bản Bằng AI' ngay bên dưới hoặc vào Bước 3 để tự tạo và thẩm định biên bản.",
                "Speaker transcripts and voice identities have been successfully extracted. You can click 'Generate Minutes with AI' below, or proceed to Step 3 to generate and review minutes."
              )}
            </p>
          </div>

          {/* Meeting Metadata Summary Box */}
          <div className="bg-slate-50 dark:bg-muted/30 border border-border/80 rounded-2xl p-4 text-xs space-y-2.5 text-left max-w-lg mx-auto">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground shrink-0">{tr("Thông tin cuộc họp:", "Meeting Information:")}</span>
              <span className="font-bold text-foreground text-right truncate max-w-[320px]">
                {meetingTitle || tr("Cuộc họp", "Meeting")}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground shrink-0">{tr("Trạng thái:", "Status:")}</span>
              <span className="font-semibold text-blue-600 dark:text-blue-400">
                {tr("Chờ thẩm định & phê duyệt", "Pending review & approval")}
              </span>
            </div>
          </div>

          {/* Action Buttons: 2-tier clean layout, completely inside the card without overflowing */}
          <div className="pt-2 max-w-lg mx-auto space-y-3">
            {/* Primary Action Button: Generate Minutes */}
            <Button
              type="button"
              onClick={handleGenerateMinutesInStep2}
              disabled={isSummarizing}
              className="w-full h-11 sm:h-12 bg-primary hover:bg-primary/90 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {isSummarizing ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>{tr("Đang tạo biên bản...", "Generating minutes...")} ({summaryProgress}%)</span>
                </>
              ) : (
                <>
                  <span>{tr("Tạo Biên Bản Cuộc Họp Bằng AI", "Generate Meeting Minutes with AI")}</span>
                </>
              )}
            </Button>

            {/* Secondary Action Buttons Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
              <Button
                type="button"
                variant="outline"
                onClick={handleReanalyze}
                disabled={isSummarizing}
                className="w-full h-10 sm:h-11 border-border/80 text-foreground hover:bg-muted font-semibold text-xs rounded-xl inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <RotateCcw className="size-3.5 text-blue-600 dark:text-blue-400" />
                <span>{tr("Phân Tích Lại Bằng AI", "Re-analyze with AI")}</span>
              </Button>

              <Button
                type="button"
                onClick={() => onGoToReview()}
                disabled={isSummarizing}
                variant="outline"
                className="w-full h-10 sm:h-11 bg-muted/40 hover:bg-muted text-foreground font-semibold text-xs rounded-xl border-border/80 inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <span>{tr("Vào Bước 3: Xem & Duyệt", "Go to Step 3: Review & Approve")}</span>
                <ArrowRight className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Otherwise, show Image 2 processing screen
  const _isStage4Done = progress >= 100;
  void _isStage4Done;

  return (
    <div className="max-w-2xl mx-auto py-6 animate-in fade-in duration-200">
      <div className="bg-card border border-border/80 rounded-3xl p-6 sm:p-10 shadow-xs space-y-7">
        {/* AI Icon */}
        <div className="size-16 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto shadow-2xs">
          <Cpu className="size-8" />
        </div>

        {/* Title & Subtitle */}
        <div className="text-center space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
            {!hasStarted
              ? tr("Chưa Xử Lý Phân Tích AI", "AI Analysis Not Started")
              : tr("Hệ Thống AI Đang Phân Tích Cuộc Họp", "AI System Is Analyzing the Meeting")}
          </h2>
          <p className="text-xs text-muted-foreground font-mono">
            {audioFileName} •{" "}
            {!hasStarted
              ? tr("Bấm nút bên dưới để bắt đầu phân tích người nói", "Click below to start speaker analysis")
              : tr("Đang xử lý trên cụm máy chủ AI", "Processing on AI cluster")}
          </p>
        </div>

        {/* Progress Bar Container */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-muted-foreground">
              {statusMessage || tr("Tiến trình xử lý", "Processing progress")}
            </span>
            <span className="text-blue-600 dark:text-blue-400">{progress}%</span>
          </div>
          <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Error message if upload/processing failed */}
        {error && (
          <div className="p-4 rounded-2xl bg-destructive/10 border border-destructive/20 text-xs text-destructive flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              <span>{error}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onBackToStep1 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onBackToStep1}
                  className="h-8 text-xs font-semibold rounded-xl"
                >
                  <ArrowLeft className="size-3 mr-1" />
                  {tr("Về bước 1", "Back to Step 1")}
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => runAiAnalysis({ reanalyze: true })}
                className="h-8 text-xs font-semibold rounded-xl text-destructive hover:bg-destructive/10"
              >
                {tr("Thử lại", "Retry")}
              </Button>
            </div>
          </div>
        )}

        {/* 4 Pipeline Stages matching Swagger API in Image 1 */}
        <div className="space-y-3">
          {/* Stage 1: Đọc DB lấy audio segments và profiles */}
          <div
            className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all ${
              !hasStarted
                ? "bg-card border-border/80"
                : progress >= 25
                ? "bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60"
                : "bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800/70"
            }`}
          >
            <div className="flex items-center gap-3">
              {!hasStarted ? (
                <div className="size-5 rounded-full border-2 border-blue-500/40 shrink-0" />
              ) : progress >= 25 ? (
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <Loader2 className="size-5 text-blue-600 dark:text-blue-400 animate-spin shrink-0" />
              )}
              <div>
                <p className="text-xs font-bold text-foreground">
                  {tr("1. Đọc DB lấy audio segments và voice profiles", "1. Read DB audio segments and voice profiles")}
                </p>
                <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                  Fetch DB audio segments & speaker profiles
                </p>
              </div>
            </div>
            <span
              className={`text-xs font-semibold shrink-0 ${
                !hasStarted
                  ? "text-muted-foreground"
                  : progress >= 25
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-blue-600 dark:text-blue-400 animate-pulse"
              }`}
            >
              {!hasStarted ? tr("Sẵn sàng", "Ready") : progress >= 25 ? tr("Hoàn tất", "Completed") : tr("Đang đọc DB...", "Reading DB...")}
            </span>
          </div>

          {/* Stage 2: Gửi task lên RabbitMQ Identification */}
          <div
            className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all ${
              !hasStarted
                ? "bg-muted/30 border-border/70 opacity-60"
                : progress >= 50
                ? "bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60"
                : progress >= 25
                ? "bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800/70"
                : "bg-muted/30 border-border/70 opacity-60"
            }`}
          >
            <div className="flex items-center gap-3">
              {!hasStarted ? (
                <div className="size-5 rounded-full border-2 border-muted-foreground/30 shrink-0" />
              ) : progress >= 50 ? (
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : progress >= 25 ? (
                <Loader2 className="size-5 text-blue-600 dark:text-blue-400 animate-spin shrink-0" />
              ) : (
                <div className="size-5 rounded-full border-2 border-muted-foreground/30 shrink-0" />
              )}
              <div>
                <p className="text-xs font-bold text-foreground">
                  {tr("2. Gửi task lên RabbitMQ Identification", "2. Dispatch task to RabbitMQ Identification")}
                </p>
                <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                  Queue task to RabbitMQ broker
                </p>
              </div>
            </div>
            <span
              className={`text-xs font-semibold shrink-0 ${
                !hasStarted
                  ? "text-muted-foreground"
                  : progress >= 50
                  ? "text-emerald-700 dark:text-emerald-400"
                  : progress >= 25
                  ? "text-blue-600 dark:text-blue-400 animate-pulse"
                  : "text-muted-foreground"
              }`}
            >
              {!hasStarted
                ? tr("Chờ xử lý", "Queued")
                : progress >= 50
                ? tr("Hoàn tất", "Completed")
                : progress >= 25
                ? tr("Đang gửi task...", "Dispatching...")
                : tr("Chờ xử lý", "Queued")}
            </span>
          </div>

          {/* Stage 3: Đợi và nhận kết quả từ AI lại Identification-result */}
          <div
            className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all ${
              !hasStarted
                ? "bg-muted/30 border-border/70 opacity-60"
                : progress >= 75
                ? "bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60"
                : progress >= 50
                ? "bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800/70"
                : "bg-muted/30 border-border/70 opacity-60"
            }`}
          >
            <div className="flex items-center gap-3">
              {!hasStarted ? (
                <div className="size-5 rounded-full border-2 border-muted-foreground/30 shrink-0" />
              ) : progress >= 75 ? (
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : progress >= 50 ? (
                <Loader2 className="size-5 text-blue-600 dark:text-blue-400 animate-spin shrink-0" />
              ) : (
                <div className="size-5 rounded-full border-2 border-muted-foreground/30 shrink-0" />
              )}
              <div>
                <p className="text-xs font-bold text-foreground">
                  {tr("3. Đợi & nhận kết quả từ AI (Identification-result)", "3. Await & receive AI results (Identification-result)")}
                </p>
                <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                  Biometric speaker diarization & voice matching
                </p>
              </div>
            </div>
            <span
              className={`text-xs font-semibold shrink-0 ${
                !hasStarted
                  ? "text-muted-foreground"
                  : progress >= 75
                  ? "text-emerald-700 dark:text-emerald-400"
                  : progress >= 50
                  ? "text-blue-600 dark:text-blue-400 animate-pulse"
                  : "text-muted-foreground"
              }`}
            >
              {!hasStarted
                ? tr("Chờ xử lý", "Queued")
                : progress >= 75
                ? tr("Hoàn tất", "Completed")
                : progress >= 50
                ? tr("Đang nhận dạng giọng...", "Matching voices...")
                : tr("Chờ xử lý", "Queued")}
            </span>
          </div>

          {/* Stage 4: Tự động lưu person vào bảng audio_segments -> Bắn event complete */}
          <div
            className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all ${
              !hasStarted
                ? "bg-muted/30 border-border/70 opacity-60"
                : progress >= 100
                ? "bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60"
                : progress >= 75
                ? "bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800/70"
                : "bg-muted/30 border-border/70 opacity-60"
            }`}
          >
            <div className="flex items-center gap-3">
              {!hasStarted ? (
                <div className="size-5 rounded-full border-2 border-muted-foreground/30 shrink-0" />
              ) : progress >= 100 ? (
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : progress >= 75 ? (
                <Loader2 className="size-5 text-blue-600 dark:text-blue-400 animate-spin shrink-0" />
              ) : (
                <div className="size-5 rounded-full border-2 border-muted-foreground/30 shrink-0" />
              )}
              <div>
                <p className="text-xs font-bold text-foreground">
                  {tr("4. Tự động lưu person vào bảng audio_segments & hoàn tất", "4. Save speaker identities to audio_segments & complete")}
                </p>
                <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                  Save speaker identities & emit complete event
                </p>
              </div>
            </div>
            <span
              className={`text-xs font-semibold shrink-0 ${
                !hasStarted
                  ? "text-muted-foreground"
                  : progress >= 100
                  ? "text-emerald-700 dark:text-emerald-400"
                  : progress >= 75
                  ? "text-blue-600 dark:text-blue-400 animate-pulse"
                  : "text-muted-foreground"
              }`}
            >
              {!hasStarted
                ? tr("Chờ xử lý", "Queued")
                : progress >= 100
                ? tr("Hoàn tất", "Completed")
                : progress >= 75
                ? tr("Đang lưu kết quả...", "Saving results...")
                : tr("Chờ xử lý", "Queued")}
            </span>
          </div>
        </div>

        {/* Main Action Area */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          {onBackToStep1 && (
            <Button
              type="button"
              variant="outline"
              onClick={onBackToStep1}
              disabled={isAnalyzing}
              className="h-11 px-5 rounded-xl font-semibold text-xs cursor-pointer"
            >
              <ArrowLeft className="size-4 mr-1.5" />
              {tr("Quay lại Bước 1", "Back to Step 1")}
            </Button>
          )}

          {!hasStarted ? (
            <Button
              type="button"
              onClick={() => runAiAnalysis()}
              className="w-full sm:w-auto min-w-[240px] h-11 sm:h-12 px-8 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] transition-all"
            >
              <Cpu className="size-4" />
              <span>{tr("Bắt đầu phân tích AI", "Start AI Analysis")}</span>
              <ArrowRight className="size-4" />
            </Button>
          ) : isAnalyzing && progress < 100 ? (
            <Button
              type="button"
              disabled
              className="w-full sm:w-auto min-w-[240px] h-11 sm:h-12 px-8 rounded-xl bg-blue-600/80 text-white font-bold text-sm shadow-xs flex items-center justify-center gap-2 cursor-not-allowed"
            >
              <Loader2 className="size-4 animate-spin" />
              <span>{tr("AI đang phân tích", "AI analyzing")} ({progress}%)...</span>
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
};
