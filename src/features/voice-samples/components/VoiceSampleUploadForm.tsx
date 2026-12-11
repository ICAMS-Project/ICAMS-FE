import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  UploadCloud,
  Music,
  FileAudio,
  User as UserIcon,
  X,
  Loader2,
  ShieldCheck,
  Volume2,
  Mic,
  Square,
  RotateCcw,
  Radio,
  AlertCircle,
} from "lucide-react";

import { Label } from "@/shared/components/ui/label";
import { Button } from "@/shared/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar";
import { Badge } from "@/shared/components/ui/badge";
import { useUsers } from "@/features/users/hooks";
import { useAuthStore } from "@/features/auth/store";
import { useGetMeQuery } from "@/features/auth/hooks";
import { useTranslation } from "@/shared/i18n";
import { isCustomer, hasAdminAccess, getRoleDisplayName } from "@/shared/utils/role";
import type { UploadVoiceSampleDto } from "../types";

const uploadSchema = z.object({
  userId: z.string().optional(),
});

export interface VoiceSampleUploadFormProps {
  onSubmit: (data: UploadVoiceSampleDto) => void;
  isPending?: boolean;
}

const getAvatarBg = (name: string) => {
  const colors = [
    "bg-blue-600 text-white",
    "bg-amber-600 text-white",
    "bg-emerald-600 text-white",
    "bg-purple-600 text-white",
    "bg-indigo-600 text-white",
    "bg-rose-600 text-white",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

const MIN_AUDIO_DURATION = 10;
const MAX_AUDIO_DURATION = 20;
const MIN_AUDIO_PEAK = 0.005;
const MIN_SNR_DB = 8;
const HIGH_NOISE_FLOOR_RMS = 0.04;
const HIGH_NOISE_MIN_SNR_DB = 12;
const MAX_CLIPPED_RATIO = 0.05;

/**
 * Analyzes decoded PCM audio for silence, clipping distortion, and background noise (SNR).
 */
function analyzeAudioQuality(audioBuffer: AudioBuffer) {
  let maxPeak = 0;
  for (let ch = 0; ch < audioBuffer.numberOfChannels; ch++) {
    const channelData = audioBuffer.getChannelData(ch);
    for (let i = 0; i < channelData.length; i++) {
      const abs = Math.abs(channelData[i]);
      if (abs > maxPeak) maxPeak = abs;
    }
  }

  const data = audioBuffer.getChannelData(0);
  const frameSize = Math.max(1, Math.floor(audioBuffer.sampleRate * 0.02));
  const frameRmsList: number[] = [];
  let clippedCount = 0;

  for (let start = 0; start < data.length; start += frameSize) {
    const end = Math.min(start + frameSize, data.length);
    let sumSq = 0;
    for (let i = start; i < end; i++) {
      const sample = data[i];
      if (Math.abs(sample) >= 0.99) clippedCount++;
      sumSq += sample * sample;
    }
    frameRmsList.push(Math.sqrt(sumSq / (end - start)));
  }

  frameRmsList.sort((a, b) => a - b);
  const noiseFloorRms = frameRmsList[Math.floor(frameRmsList.length * 0.1)] ?? 0;
  const speechLevelRms = frameRmsList[Math.floor(frameRmsList.length * 0.9)] ?? 0;
  const snrDb = 20 * Math.log10((speechLevelRms + 1e-8) / (noiseFloorRms + 1e-8));
  const clippedRatio = data.length > 0 ? clippedCount / data.length : 0;

  return { maxPeak, noiseFloorRms, snrDb, clippedRatio };
}

export function VoiceSampleUploadForm({
  onSubmit,
  isPending,
}: VoiceSampleUploadFormProps) {
  const { t, tr } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Tab mode: "file" (Tải file từ máy) hoặc "record" (Ghi âm trực tiếp)
  const [uploadMode, setUploadMode] = useState<"file" | "record">("file");

  // User & Role State
  const { data: meUser } = useGetMeQuery();
  const storeUser = useAuthStore((state) => state.user);
  const currentUser = meUser || storeUser;
  const storeRole = useAuthStore((state) => state.role);
  const userRole = currentUser?.role || storeRole;

  const isAdminUser = hasAdminAccess(userRole, currentUser?.roles);
  const isCustomerUser = isCustomer(userRole) || !isAdminUser;

  const { data: users, isLoading: isLoadingUsers } = useUsers();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileDuration, setFileDuration] = useState<number | null>(null);
  const [isValidatingFile, setIsValidatingFile] = useState(false);
  const [fileError, setFileError] = useState<{
    key: string;
    params?: Record<string, string | number>;
    message?: string;
  } | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const validationIdRef = useRef(0);

  // Live Recording States
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(uploadSchema),
    defaultValues: {
      userId: currentUser?.id || "",
    },
  });

  const selectedUserId = watch("userId");

  // Quản lý audio preview URL
  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedFile]);

  // Cập nhật giá trị mặc định cho userId khi currentUser thay đổi
  useEffect(() => {
    if (currentUser?.id && !selectedUserId) {
      setValue("userId", currentUser.id);
    }
  }, [currentUser, selectedUserId, setValue]);

  // Dọn dẹp stream & recorder khi component unmount
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        audioContextRef.current.close().catch(() => {});
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Format thời lượng ghi âm (MM:SS)
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Khởi động ghi âm từ Microphone
  const startRecording = async () => {
    try {
      setFileError(null);
      setSelectedFile(null);

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      // Thiết lập Web Audio Analyser để hiển thị sóng âm thanh động
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioContextRef.current = ctx;
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          analyserRef.current = analyser;
          const source = ctx.createMediaStreamSource(stream);
          source.connect(analyser);

          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const updateVolume = () => {
            if (analyserRef.current) {
              analyserRef.current.getByteFrequencyData(dataArray);
              let sum = 0;
              for (let i = 0; i < dataArray.length; i++) {
                sum += dataArray[i];
              }
              const avg = sum / dataArray.length;
              setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)));
              animFrameRef.current = requestAnimationFrame(updateVolume);
            }
          };
          updateVolume();
        }
      } catch (e) {
        console.warn("AudioContext visualization not available:", e);
      }

      // MIME type tương thích trình duyệt
      let options: MediaRecorderOptions = {};
      if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
        options = { mimeType: "audio/webm;codecs=opus" };
      } else if (MediaRecorder.isTypeSupported("audio/webm")) {
        options = { mimeType: "audio/webm" };
      } else if (MediaRecorder.isTypeSupported("audio/mp4")) {
        options = { mimeType: "audio/mp4" };
      }

      const recorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        if (audioChunksRef.current.length === 0) {
          return;
        }
        const mimeType = recorder.mimeType || "audio/webm";
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        const ext = mimeType.includes("mp4") ? "m4a" : mimeType.includes("wav") ? "wav" : "webm";
        const file = new File(
          [audioBlob],
          `ghi-am-truc-tiep-${Date.now()}.${ext}`,
          { type: mimeType }
        );
        void validateAndSetFile(file);
      };

      recorder.start(250);
      setIsRecording(true);
      setRecordingDuration(0);

      timerIntervalRef.current = setInterval(() => {
        setRecordingDuration((prev) => {
          const next = prev + 1;
          if (next >= MAX_AUDIO_DURATION) {
            stopRecording(false);
            return MAX_AUDIO_DURATION;
          }
          return next;
        });
      }, 1000);
    } catch (err) {
      console.error("Microphone access error:", err);
      setFileError({ key: "voiceProfiles.micPermissionError" });
    }
  };

  // Dừng ghi âm
  const stopRecording = (cancel = false) => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      if (cancel) {
        audioChunksRef.current = [];
      }
      mediaRecorderRef.current.stop();
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    setIsRecording(false);
    setAudioLevel(0);
  };

  const validateAndSetFile = async (file: File) => {
    const currentValidationId = ++validationIdRef.current;

    if (
      !file.type.startsWith("audio/") &&
      !file.type.startsWith("video/mp4") &&
      !file.name.endsWith(".wav") &&
      !file.name.endsWith(".mp3") &&
      !file.name.endsWith(".m4a") &&
      !file.name.endsWith(".webm") &&
      !file.name.endsWith(".mp4") &&
      !file.name.endsWith(".flac")
    ) {
      setFileError({ key: "voiceProfiles.invalidFormat" });
      setSelectedFile(null);
      setFileDuration(null);
      return false;
    }

    if (file.size === 0) {
      setFileError({ key: "voiceProfiles.emptyFile" });
      setSelectedFile(null);
      setFileDuration(null);
      return false;
    }

    if (file.size > 50 * 1024 * 1024) {
      setFileError({ key: "voiceProfiles.fileTooLarge" });
      setSelectedFile(null);
      setFileDuration(null);
      return false;
    }

    setIsValidatingFile(true);
    setFileError(null);
    setSelectedFile(null);
    setFileDuration(null);

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    if (!AudioCtx) {
      setIsValidatingFile(false);
      setFileError({ key: "voiceProfiles.audioUnsupported" });
      return false;
    }

    const audioCtx = new AudioCtx();
    try {
      const arrayBuffer = await file.arrayBuffer();
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);

      if (validationIdRef.current !== currentValidationId) {
        return false;
      }

      const duration = audioBuffer.duration;
      if (!Number.isFinite(duration) || duration < MIN_AUDIO_DURATION) {
        setFileError({
          key: "voiceProfiles.invalidDuration",
          params: {
            min: MIN_AUDIO_DURATION,
            current: Number.isFinite(duration) ? duration.toFixed(1) : "0",
          },
        });
        return false;
      }

      if (duration > MAX_AUDIO_DURATION) {
        setFileError({
          key: "voiceProfiles.durationTooLong",
          message: tr(
            `Thời lượng âm thanh vượt quá ${MAX_AUDIO_DURATION} giây (${duration.toFixed(1)}s). Vui lòng chọn hoặc ghi âm file dưới ${MAX_AUDIO_DURATION} giây (từ ${MIN_AUDIO_DURATION} - ${MAX_AUDIO_DURATION} giây).`,
            `Audio duration exceeds ${MAX_AUDIO_DURATION} seconds (${duration.toFixed(1)}s). Please upload or record audio between ${MIN_AUDIO_DURATION} and ${MAX_AUDIO_DURATION} seconds.`
          ),
        });
        return false;
      }

      if (audioBuffer.numberOfChannels === 0 || audioBuffer.length === 0) {
        setFileError({ key: "voiceProfiles.noAudioData" });
        return false;
      }

      const { maxPeak, noiseFloorRms, snrDb, clippedRatio } = analyzeAudioQuality(audioBuffer);

      if (maxPeak < MIN_AUDIO_PEAK) {
        setFileError({ key: "voiceProfiles.silentAudio" });
        return false;
      }

      if (clippedRatio > MAX_CLIPPED_RATIO) {
        setFileError({ key: "voiceProfiles.excessiveClipping" });
        return false;
      }

      if (snrDb < MIN_SNR_DB || (noiseFloorRms > HIGH_NOISE_FLOOR_RMS && snrDb < HIGH_NOISE_MIN_SNR_DB)) {
        setFileError({ key: "voiceProfiles.excessiveNoise" });
        return false;
      }

      setSelectedFile(file);
      setFileDuration(duration);
      return true;
    } catch {
      if (validationIdRef.current === currentValidationId) {
        setFileError({ key: "voiceProfiles.unreadableAudio" });
      }
      return false;
    } finally {
      audioCtx.close().catch(() => {});
      if (validationIdRef.current === currentValidationId) {
        setIsValidatingFile(false);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void validateAndSetFile(file);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      void validateAndSetFile(file);
    }
  };

  const handleRemoveFile = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    validationIdRef.current += 1;
    setIsValidatingFile(false);
    if (isRecording) {
      stopRecording(true);
    }
    setSelectedFile(null);
    setFileDuration(null);
    setFileError(null);
    setRecordingDuration(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFormSubmit = (data: { userId?: string }) => {
    if (isRecording) {
      setFileError({ key: "voiceProfiles.stopBeforeUpload" });
      return;
    }

    if (!selectedFile) {
      setFileError({ key: "voiceProfiles.fileRequired" });
      return;
    }

    if (fileDuration !== null && fileDuration > MAX_AUDIO_DURATION) {
      setFileError({
        key: "voiceProfiles.durationTooLong",
        message: tr(
          `Thời lượng âm thanh vượt quá ${MAX_AUDIO_DURATION} giây (${fileDuration.toFixed(1)}s). Vui lòng chọn file dưới ${MAX_AUDIO_DURATION} giây.`,
          `Audio duration exceeds ${MAX_AUDIO_DURATION} seconds (${fileDuration.toFixed(1)}s). Please upload audio under ${MAX_AUDIO_DURATION} seconds.`
        ),
      });
      return;
    }

    const finalTargetUserId = isCustomerUser
      ? (currentUser?.id || undefined)
      : (data.userId || currentUser?.id || undefined);

    const payload: UploadVoiceSampleDto = {
      userId: finalTargetUserId,
      file: selectedFile,
      sse: false,
    };

    onSubmit(payload);
  };

  const activeUsers = (users || []).filter((u) => u.isActive === "active");

  const displayName = currentUser?.fullName || currentUser?.email || tr("Người dùng", "User");
  const initials = currentUser?.fullName
    ? currentUser.fullName
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .slice(-2)
        .join("")
        .toUpperCase()
    : currentUser?.email
      ? currentUser.email.charAt(0).toUpperCase()
      : "U";

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      {/* ================= USER OWNER SECTION ================= */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="flex items-center gap-2 text-xs font-bold text-foreground uppercase tracking-wider">
            <UserIcon className="size-4 text-blue-600 dark:text-blue-400" />
            {t("voiceProfiles.ownerUser")}
          </Label>
          {isCustomerUser && (
            <Badge
              variant="secondary"
              className="gap-1 px-2.5 py-0.5 text-[10px] font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20"
            >
              <ShieldCheck className="size-3" />
              {t("voiceProfiles.yourAccount")}
            </Badge>
          )}
        </div>

        {isCustomerUser ? (
          /* Card hiển thị tài khoản khách hàng chuẩn chỉ */
          <div className="p-4 rounded-2xl bg-card border border-border/80 flex items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-3.5 min-w-0">
              <Avatar className="size-11 ring-2 ring-primary/20 shrink-0">
                <AvatarImage src="" alt={displayName} />
                <AvatarFallback
                  className={`font-bold text-xs ${getAvatarBg(displayName)}`}
                >
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-sm text-foreground truncate">
                    {displayName}
                  </p>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-muted text-muted-foreground border border-border shrink-0">
                    {getRoleDisplayName(userRole)}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground font-mono mt-0.5 truncate">
                  {currentUser?.email || tr("Không có email", "No email")}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0 hidden sm:block">
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500 inline-block" />
                {tr("Đang kích hoạt", "Active")}
              </span>
            </div>
          </div>
        ) : (
          /* Dropdown dành cho Admin */
          <div className="space-y-1.5">
            <select
              id="userId"
              {...register("userId")}
              className="flex h-11 w-full items-center justify-between rounded-2xl border border-input bg-card px-4 py-2 text-xs font-medium ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50 transition-all cursor-pointer shadow-2xs"
              disabled={isLoadingUsers}
            >
              {currentUser && (
                <option value={currentUser.id}>
                  {t("voiceProfiles.yourAccount")}: {currentUser.fullName} ({currentUser.email})
                </option>
              )}
              <option value="">{t("voiceProfiles.defaultCurrentUser")}</option>
              {activeUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName || "User"} ({u.email})
                </option>
              ))}
            </select>
            <p className="text-[11px] text-muted-foreground px-1">
              {t("voiceProfiles.defaultCurrentUser")}
            </p>
          </div>
        )}
      </div>

      {/* ================= AUDIO INPUT METHOD TABS ================= */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Label className="flex items-center gap-2 text-xs font-bold text-foreground uppercase tracking-wider">
            <Music className="size-4 text-blue-600 dark:text-blue-400" />
            {t("voiceProfiles.audioFile")}
          </Label>

          {/* Mode Switcher Buttons */}
          <div className="flex items-center p-1 rounded-2xl bg-muted/60 border border-border/70 w-full sm:w-fit gap-1">
            <button
              type="button"
              onClick={() => {
                if (isRecording) stopRecording(true);
                setUploadMode("file");
              }}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                uploadMode === "file"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <UploadCloud className="size-3.5" />
              <span>{t("voiceProfiles.uploadModeFile")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setUploadMode("record");
              }}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                uploadMode === "record"
                  ? "bg-background text-blue-600 dark:text-blue-400 shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Mic className="size-3.5 text-blue-600 dark:text-blue-400" />
              <span>{t("voiceProfiles.uploadModeRecord")}</span>
            </button>
          </div>
        </div>

        {/* ── MODE 1: TẢI FILE ÂM THANH TỪ MÁY TÍNH ── */}
        {uploadMode === "file" && (
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*, video/mp4, .wav, .mp3, .m4a, .webm, .flac"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Dropzone Container */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-3xl p-8 flex flex-col items-center justify-center text-center transition-all bg-card ${
                isDragOver
                  ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/20 scale-[0.99]"
                  : "border-blue-200 dark:border-blue-900/60 hover:border-blue-300 dark:hover:border-blue-800"
              }`}
            >
              <div className="size-16 rounded-full flex items-center justify-center mb-4 shadow-2xs bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <UploadCloud className="size-8" />
              </div>

              <h3 className="text-base font-bold text-foreground">
                {tr("Kéo & thả file mẫu giọng nói tại đây", "Drag & drop your voice sample file here")}
              </h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                {t("voiceProfiles.audioFormatHint")}
              </p>

              <div className="flex items-center gap-2.5 mt-5">
                <Button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="font-semibold text-xs h-10 px-5 rounded-xl shadow-xs gap-2 transition-all bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  <Music className="size-4 shrink-0" />
                  <span>
                    {selectedFile
                      ? `${tr("Đã chọn", "Selected")}: ${selectedFile.name}`
                      : tr("Duyệt file từ máy tính", "Browse from computer")}
                  </span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setUploadMode("record")}
                  className="font-semibold text-xs h-10 px-4 rounded-xl gap-2 text-muted-foreground hover:text-foreground hover:border-blue-300"
                >
                  <Mic className="size-3.5 text-blue-600 dark:text-blue-400" />
                  <span>{tr("Hoặc ghi âm trực tiếp", "Or record directly")}</span>
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ── MODE 2: GHI ÂM TRỰC TIẾP TỪ MICROPHONE ── */}
        {uploadMode === "record" && (
          <div className="space-y-4">
            {!isRecording ? (
              /* Trạng thái chưa ghi âm hoặc đã dừng */
              <div className="border-2 border-dashed border-blue-200 dark:border-blue-900/60 rounded-3xl p-8 flex flex-col items-center justify-center text-center transition-all bg-card">
                {/* Big pulsating record button */}
                <button
                  type="button"
                  onClick={startRecording}
                  className="group relative size-20 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer mb-4"
                  title={tr("Nhấn để bắt đầu ghi âm", "Click to start recording")}
                >
                  <span className="absolute -inset-1.5 rounded-full bg-blue-400/30 animate-pulse" />
                  <Mic className="size-9 relative z-10 transition-transform group-hover:scale-110" />
                </button>

                <h3 className="text-base font-bold text-foreground">
                  {t("voiceProfiles.startRecord")}
                </h3>
                <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                  {tr("Nhấn nút micro để bắt đầu. Hãy nói rõ ràng từ 10 – 20 giây trong môi trường yên tĩnh.", "Click the microphone button to start. Speak clearly for 10 – 20 seconds in a quiet environment.")}
                </p>

                {/* Suggested Reading Text Box */}
                <div className="mt-5 w-full max-w-lg p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/25 border border-blue-200/70 dark:border-blue-900/40 text-left">
                  <p className="text-xs font-bold text-blue-700 dark:text-blue-300 flex items-center gap-1.5 mb-1.5">
                    <Mic className="size-3.5 text-blue-600 dark:text-blue-400" />
                    {t("voiceProfiles.readingGuide")}
                  </p>
                  <p className="text-xs text-foreground/90 italic leading-relaxed">
                    {t("voiceProfiles.readingSampleText")}
                  </p>
                </div>
              </div>
            ) : (
              /* Trạng thái đang ghi âm (Live Recording with Visualizer) */
              <div className="border-2 border-red-300 dark:border-red-900/60 bg-red-50/40 dark:bg-red-950/20 rounded-3xl p-8 flex flex-col items-center justify-center text-center transition-all shadow-xs space-y-5 animate-in fade-in">
                {/* Status Indicator */}
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-bold">
                  <Radio className="size-3.5 animate-pulse text-red-600" />
                  <span>{t("voiceProfiles.recording")}</span>
                </div>

                {/* Big Live Timer */}
                <div className="flex flex-col items-center gap-1">
                  <span className="text-5xl font-black font-mono tracking-wider text-foreground">
                    {formatTime(recordingDuration)}
                  </span>
                  <div>
                    {recordingDuration < 10 ? (
                      <Badge variant="outline" className="text-amber-600 border-amber-300 text-[10px] font-bold">
                        {t("voiceProfiles.tooShort")} ({recordingDuration}/10s)
                      </Badge>
                    ) : (
                      <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px] font-bold">
                        {t("voiceProfiles.optimalDuration")} ({recordingDuration}/{MAX_AUDIO_DURATION}s)
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Live Soundwave Audio Visualizer */}
                <div className="flex items-center justify-center gap-1.5 h-14 w-full max-w-sm px-4">
                  {[...Array(18)].map((_, i) => {
                    const waveHeight = Math.max(
                      15,
                      Math.min(
                        100,
                        audioLevel * (0.8 + 0.6 * Math.sin((i / 18) * Math.PI)) + (i % 2 === 0 ? 10 : 5)
                      )
                    );
                    return (
                      <div
                        key={i}
                        className="w-1.5 rounded-full bg-red-500/90 dark:bg-red-400 transition-all duration-75"
                        style={{ height: `${waveHeight}%` }}
                      />
                    );
                  })}
                </div>

                {/* Suggested Reading Text Box (always visible while recording) */}
                <div className="w-full max-w-xl p-4 rounded-2xl bg-background/95 border border-red-200/80 dark:border-red-900/50 text-left shadow-2xs">
                  <p className="text-xs font-bold text-red-600 dark:text-red-400 flex items-center gap-1.5 mb-1.5">
                    <Mic className="size-3.5" />
                    {t("voiceProfiles.readingGuide")}
                  </p>
                  <p className="text-sm text-foreground font-medium leading-relaxed">
                    {t("voiceProfiles.readingSampleText")}
                  </p>
                </div>

                {/* Stop & Cancel Controls */}
                <div className="flex items-center gap-3 pt-2">
                  <Button
                    type="button"
                    onClick={() => stopRecording(false)}
                    className="h-11 px-6 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs gap-2 shadow-md cursor-pointer transition-all active:scale-95"
                  >
                    <Square className="size-4 fill-white" />
                    <span>{t("voiceProfiles.stopRecord")}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => stopRecording(true)}
                    className="h-11 px-4 rounded-2xl text-xs font-semibold text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-4 mr-1.5" />
                    <span>{tr("Hủy", "Cancel")}</span>
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {isValidatingFile && (
          <p className="text-blue-600 dark:text-blue-400 text-xs font-medium px-1 flex items-center gap-2 animate-in fade-in">
            <Loader2 className="size-3.5 animate-spin" />
            <span>{tr("Đang kiểm tra thời lượng và âm thanh của file...", "Validating audio duration and sound...")}</span>
          </p>
        )}

        {fileError && (
          <div className="flex items-start gap-2 rounded-xl border border-red-300 dark:border-red-800/70 bg-red-50/90 dark:bg-red-950/35 px-3.5 py-2.5 text-red-600 dark:text-red-400 text-xs font-semibold animate-in fade-in">
            <AlertCircle className="size-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
            <p className="leading-relaxed">
              {fileError.message || t(fileError.key, fileError.params)}
            </p>
          </div>
        )}
      </div>

      {/* ================= SELECTED / RECORDED FILE PREVIEW CARD ================= */}
      {selectedFile && !isRecording && (
        <div className="p-5 rounded-3xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200 dark:border-blue-900/60 space-y-3.5 shadow-2xs animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="size-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <FileAudio className="size-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-xs text-foreground truncate max-w-[220px] sm:max-w-xs">
                    {selectedFile.name}
                  </p>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/25 shrink-0">
                    {tr("Sẵn sàng", "Ready")}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {tr("Dung lượng:", "Size:")} {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                  {fileDuration !== null && ` • ${fileDuration.toFixed(1)}s`} • {tr("Mẫu âm thanh giọng nói", "Voice audio sample")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {uploadMode === "record" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPending || isSubmitting}
                  onClick={startRecording}
                  className="rounded-xl text-xs gap-1.5 text-blue-600 border-blue-200 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                  title={tr("Ghi âm lại", "Re-record")}
                >
                  <RotateCcw className="size-3.5" />
                  <span className="hidden sm:inline">{t("voiceProfiles.reRecord")}</span>
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={isPending || isSubmitting}
                onClick={handleRemoveFile}
                className="size-9 rounded-xl text-muted-foreground hover:text-destructive hover:border-destructive/50 shrink-0 cursor-pointer"
                title={tr("Hủy chọn file", "Remove file")}
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>

          {/* Audio Player Preview */}
          {previewUrl && (
            <div className="pt-2 border-t border-blue-200/60 dark:border-blue-900/40">
              <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-foreground">
                <Volume2 className="size-3.5 text-blue-600 dark:text-blue-400" />
                <span>{tr("Nghe thử bản ghi âm trước khi tải lên:", "Preview recording before uploading:")}</span>
              </div>
              <audio controls src={previewUrl} className="w-full h-9 rounded-lg" />
            </div>
          )}
        </div>
      )}

      {/* ================= TIPS / QUALITY GUIDANCE CARD ================= */}
      <div className="p-4 rounded-2xl bg-muted/30 border border-border/70 flex items-start gap-3 shadow-2xs">
        <div className="size-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
          <Volume2 className="size-4" />
        </div>
        <div className="space-y-1 text-xs">
          <p className="font-semibold text-foreground">
            {tr("Mẹo ghi âm mẫu giọng nói đạt độ chuẩn AI", "Tips for recording an AI-ready voice sample")}
          </p>
          <p className="text-muted-foreground leading-relaxed text-[11px]">
            {tr(
              "File âm thanh phải dài từ 10 - 20 giây và có âm thanh rõ ràng của đúng một người nói trong môi trường yên tĩnh, không tiếng nhạc nền giúp hệ thống nhận diện chính xác nhất khi tham gia cuộc họp.",
              "The audio file must be 10 - 20 seconds with clear audio of a single speaker in a quiet environment without background music for accurate speaker identification during meetings."
            )}
          </p>
        </div>
      </div>

      {/* ================= SUBMIT BUTTON ================= */}
      <Button
        type="submit"
        disabled={isPending || isSubmitting || isValidatingFile || !selectedFile || isRecording}
        className="w-full h-11 rounded-2xl font-bold text-xs shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed bg-blue-600 hover:bg-blue-700 text-white"
      >
        {isPending || isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            <span>{t("voiceProfiles.uploadAndProcess")}</span>
          </>
        ) : (
          <>
            <UploadCloud className="size-4" />
            <span>{t("voiceProfiles.uploadNew")}</span>
          </>
        )}
      </Button>
    </form>
  );
}
