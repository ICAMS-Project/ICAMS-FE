import React, { useEffect, useState, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Sparkles,
  CheckCircle2,
  Loader2,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { transcriptsService } from "@/features/transcripts/services";
import { meetingMinuteService } from "@/features/meeting-minutes/services";
import { QUERY_KEYS } from "@/shared/constants";
import { useTranslation } from "@/shared/i18n";

interface Step2AiAnalysisProps {
  meetingTitle: string;
  audioFileName?: string;
  onGoToReview: () => void;
  onAnalysisComplete?: () => void;
  audioUploadId?: string;
  onBackToStep1?: () => void;
  isInitialComplete?: boolean;
  autoStart?: boolean;
}

export const Step2AiAnalysis: React.FC<Step2AiAnalysisProps> = ({
  meetingTitle,
  audioFileName = "Bản ghi âm cuộc họp",
  onGoToReview,
  onAnalysisComplete,
  audioUploadId,
  onBackToStep1,
  isInitialComplete = false,
  autoStart = true,
}) => {
  const { tr } = useTranslation();
  const queryClient = useQueryClient();
  const [hasStarted, setHasStarted] = useState(isInitialComplete);
  const [progress, setProgress] = useState(isInitialComplete ? 100 : 0);
  const [statusMessage, setStatusMessage] = useState(
    isInitialComplete
      ? "Phân tích AI hoàn tất 100%!"
      : "Đang kết nối hệ thống AI để phân tích & nhận diện người nói..."
  );
  const [isDone, setIsDone] = useState(isInitialComplete);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortCtrlRef = useRef<AbortController | null>(null);
  const hasAutoStartedForUploadRef = useRef<string | null>(null);
  const onAnalysisCompleteRef = useRef(onAnalysisComplete);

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
            const scaledProgress = Math.min(78, Math.max(15, Math.round(15 + p * 0.63)));
            setProgress((prev) => Math.max(prev, scaledProgress));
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
        setProgress(80);
        setStatusMessage(
          "Đã nhận diện người nói! Đang tổng hợp biên bản cuộc họp & nhiệm vụ bằng AI..."
        );

        let summaryResult: unknown = null;
        try {
          summaryResult = await meetingMinuteService.summaryWithSSE({
            audioUploadId: String(audioUploadId),
            signal: abortCtrl.signal,
            onProgress: (p, msg, stage) => {
              const summaryScaled = Math.min(99, Math.max(80, Math.round(80 + p * 0.19)));
              setProgress((prev) => Math.max(prev, summaryScaled));
              if (msg) {
                setStatusMessage(msg);
              } else if (stage) {
                setStatusMessage(stage);
              }
            },
            onMessage: (data) => {
              console.log("Summary SSE event:", data);
            },
          });
        } catch (summaryErr: unknown) {
          if (abortCtrl.signal.aborted) return;
          const sumErrObj = summaryErr as { name?: string; message?: string } | undefined;
          if (sumErrObj?.name === "AbortError" || sumErrObj?.message?.includes("aborted")) {
            return;
          }
          console.warn("Summary SSE warning, trying REST fallback:", summaryErr);
          try {
            summaryResult = await meetingMinuteService.summary(String(audioUploadId), false);
          } catch (fallbackErr) {
            console.warn("Summary REST fallback warning:", fallbackErr);
          }
        }

        if (abortCtrl.signal.aborted) return;

        console.log("AI Summary completed:", summaryResult);

        const sumObj = summaryResult as
          | { message?: string; data?: { message?: string } }
          | undefined;
        const analyzeObj = analyzeResult as { message?: string } | undefined;

        // Cập nhật trạng thái hoàn tất 100% ngay lập tức khi nhận được phản hồi thành công từ API summary
        setProgress(100);
        setIsAnalyzing(false);
        setIsReanalyzing(false);
        setStatusMessage(
          sumObj?.message ||
            sumObj?.data?.message ||
            analyzeObj?.message ||
            "Phân tích sinh trắc học & tổng hợp biên bản hoàn tất 100%!"
        );
        setIsDone(true);
        onAnalysisCompleteRef.current?.();

        // Đồng bộ lại toàn bộ cache dữ liệu thực từ Backend
        Promise.all([
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUDIO_UPLOADS }),
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TRANSCRIPTS }),
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUDIO_SEGMENTS }),
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES }),
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES_MY }),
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
      <div className="max-w-xl mx-auto py-8 animate-in fade-in zoom-in-95 duration-300">
        <div className="bg-card border border-border/80 rounded-3xl p-8 sm:p-10 shadow-xs text-center space-y-6">
          {/* Big Green Checkmark Icon */}
          <div className="size-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-2xs">
            <CheckCircle2 className="size-9 stroke-[2.2]" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-black tracking-tight text-foreground">
              {tr("Phân Tích AI Hoàn Tất 100%!", "AI Analysis 100% Complete!")}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-md mx-auto">
              {tr(
                "Đoạn hội thoại của các diễn giả và bản thảo biên bản cuộc họp đã được trích xuất thành công. Bây giờ bạn có thể xem lại, chỉnh sửa hoặc phê duyệt biên bản chính thức.",
                "Speaker transcripts and the draft meeting minutes have been successfully extracted. You can now review, edit, or approve the official minutes."
              )}
            </p>
          </div>

          {/* Meeting Metadata Summary Box */}
          <div className="bg-slate-50 dark:bg-muted/30 border border-border/80 rounded-2xl p-4 text-xs space-y-2.5 text-left">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">{tr("Cuộc họp:", "Meeting:")}</span>
              <span className="font-bold text-foreground text-right truncate">
                {meetingTitle || tr("Cuộc họp", "Meeting")}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">{tr("Trạng thái:", "Status:")}</span>
              <span className="font-semibold text-blue-600 dark:text-blue-400">
                {tr("Chờ thẩm định & phê duyệt", "Pending review & approval")}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleReanalyze}
              className="w-full sm:w-auto min-w-[200px] h-11 border-border/80 text-foreground hover:bg-muted font-semibold text-xs sm:text-sm rounded-xl inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <RotateCcw className="size-4 text-blue-600 dark:text-blue-400" />
              <span>{tr("Phân Tích Lại Bằng AI", "Re-analyze with AI")}</span>
            </Button>

            <Button
              type="button"
              onClick={onGoToReview}
              className="w-full sm:w-auto min-w-[240px] h-11 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>{tr("Xem Kết Quả & Thẩm Định Biên Bản", "View Results & Review Minutes")}</span>
              <ArrowRight className="size-4" />
            </Button>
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
        {/* Sparkle Icon */}
        <div className="size-16 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto shadow-2xs">
          <Sparkles className="size-8" />
        </div>

        {/* Title & Subtitle */}
        <div className="text-center space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
            {tr("Hệ Thống AI Đang Phân Tích Cuộc Họp", "AI System Is Analyzing the Meeting")}
          </h2>
          <p className="text-xs text-muted-foreground font-mono">
            {audioFileName} • {tr("Đang xử lý trên cụm máy chủ AI", "Processing on AI cluster")}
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
              <Sparkles className="size-4" />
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
