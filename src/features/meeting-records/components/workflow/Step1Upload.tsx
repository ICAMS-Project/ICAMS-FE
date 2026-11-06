import React, { useState, useRef, useMemo, useCallback } from "react";
import {
  UploadCloud,
  Music,
  Search,
  Calendar,
  Clock,
  ArrowRight,
  Check,
  X,
  Lock,
  ShieldAlert,
  FileSignature,
  Loader2,
  CheckCircle2,
  Headphones,
  RotateCcw,
  FileAudio,
  Mic,
  MicOff,
  AlertTriangle,
  UserX,
  ExternalLink,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/shared/components/ui/dialog";
import { toast } from "sonner";
import { MeetingAudioPlayer } from "../MeetingAudioPlayer";
import { useVoiceSamples, useMyDefaultVoiceProfile } from "@/features/voice-samples/hooks/useVoiceSamples";
import { useAuthStore } from "@/features/auth/store";
import { useTranslation } from "@/shared/i18n";
import type { MeetingAudioInfo } from "../../utils/audio";

export interface Step1FormData {
  title: string;
  date: string;
  workspaceName: string;
  startTime: string;
  endTime?: string;
  description: string;
  autoSummary?: boolean;
  notifyEmail?: boolean;
  audioFile: {
    name: string;
    size: string;
    duration?: string;
    file?: File;
  } | null;
  selectedParticipantIds: string[];
}

export interface ParticipantItem {
  id: string;
  name: string;
  role: string;
  email?: string;
  avatarUrl?: string;
}

interface Step1UploadProps {
  formData: Step1FormData;
  setFormData: React.Dispatch<React.SetStateAction<Step1FormData>>;
  availableParticipants: ParticipantItem[];
  onStartAnalysis: () => void;
  canUpload?: boolean;
  userMeetingRole?: string | null;
  secretaryName?: string | null;
  onOpenManageUsers?: () => void;
  isUploading?: boolean;
  uploadProgress?: number;
  uploadMessage?: string;
  uploadStage?: string;
  isAudioUploaded?: boolean;
  onGoToStep2?: () => void;
  audioInfo?: MeetingAudioInfo;
  audioUrl?: string | null;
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

const getStageBadge = (stage?: string, tr?: (vi: string, en: string) => string) => {
  if (!stage) return null;
  const _tr = tr || ((vi: string) => vi);
  switch (stage) {
    case "start":
      return { label: _tr("Bắt đầu khởi tạo", "Initializing"), color: "bg-blue-500/10 text-blue-600 border-blue-500/20" };
    case "converting_init":
    case "converting":
    case "converting_done":
      return { label: _tr("FFmpeg • Bóc tách & Chuẩn hóa WAV 16kHz", "FFmpeg • Extract & Normalize WAV 16kHz"), color: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/20" };
    case "probing":
    case "converted":
      return { label: _tr("Audio Probing • Trích xuất thời lượng", "Audio Probing • Extracting duration"), color: "bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-500/20" };
    case "storage_init":
    case "storage_check":
    case "storage_uploading":
    case "storage_url":
      return { label: _tr("RustFS NAS • Lưu trữ đám mây", "RustFS NAS • Cloud storage"), color: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20" };
    case "database_saving":
    case "audio_upload_saving":
      return { label: _tr("PostgreSQL • Lưu thông tin DB", "PostgreSQL • Saving DB metadata"), color: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20" };
    case "diarization_dispatched":
    case "diarization_waiting":
      return { label: _tr("RabbitMQ • Phân tách người nói (Diarization)", "RabbitMQ • Speaker Diarization"), color: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20" };
    case "completed":
      return { label: _tr("Hoàn tất tải lên • Sẵn sàng AI", "Upload Complete • Ready for AI"), color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20" };
    default:
      return { label: stage, color: "bg-blue-500/10 text-blue-600 border-blue-500/20" };
  }
};

export const Step1Upload: React.FC<Step1UploadProps> = ({
  formData,
  setFormData,
  availableParticipants,
  onStartAnalysis,
  canUpload = true,
  userMeetingRole,
  secretaryName,
  onOpenManageUsers,
  isUploading = false,
  uploadProgress,
  uploadMessage,
  uploadStage,
  isAudioUploaded = false,
  onGoToStep2,
  audioInfo,
  audioUrl,
}) => {
  const { tr } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [showReuploadForm, setShowReuploadForm] = useState(false);
  const [showMissingVoiceModal, setShowMissingVoiceModal] = useState(false);

  const currentUserId = useAuthStore((s) => s.userId || s.user?.id);
  const currentUserEmail = useAuthStore((s) => s.user?.email);

  // Lấy Profile mặc định của người dùng hiện tại từ API GET /profiles/my-default (Ảnh 4)
  const { data: myDefaultVoiceProfile } = useMyDefaultVoiceProfile();
  // Lấy toàn bộ danh sách voice samples từ API GET /profiles
  const { data: voiceSamples } = useVoiceSamples();

  const activeAudioUrl = audioUrl || audioInfo?.audioUrl;
  const hasExistingAudio = Boolean(activeAudioUrl || isAudioUploaded || audioInfo?.hasAudio);

  // Helper kiểm tra xem một participant đã có voice profile hợp lệ được chọn để sử dụng chưa
  const checkHasVoiceProfile = useCallback((participant: ParticipantItem): boolean => {
    const targetId = String(participant.id).trim();
    const targetEmail = (participant.email || "").trim().toLowerCase();

    // 1. Nếu participant là người dùng hiện tại: Sử dụng API GET /profiles/my-default (Ảnh 4)
    const isMe = (currentUserId && String(currentUserId).trim() === targetId) ||
                 (currentUserEmail && currentUserEmail.toLowerCase().trim() === targetEmail);

    if (isMe) {
      if (
        myDefaultVoiceProfile &&
        myDefaultVoiceProfile.sampleStatus?.toLowerCase() !== "deleted" &&
        (myDefaultVoiceProfile.isDefault !== false)
      ) {
        return true;
      }
    }

    // 2. Với các thành viên khác: Kiểm tra profile được chọn làm mặc định (isDefault: true)
    if (!voiceSamples || !Array.isArray(voiceSamples) || voiceSamples.length === 0) {
      return false;
    }

    return voiceSamples.some((s) => {
      // Loại trừ các profile đã bị xóa (deleted)
      if (s.sampleStatus?.toLowerCase() === "deleted") return false;

      // Người dùng chỉ được chọn 1 profile duy nhất để sử dụng (có isDefault là true)
      if (s.isDefault !== undefined && s.isDefault === false) return false;

      const sUserId = s.userId ? String(s.userId).trim() : "";
      const sObjUserId = s.user?.id ? String(s.user.id).trim() : "";
      const sSpeakerId = s.speakerId ? String(s.speakerId).trim() : "";
      const sSpeakerObjId = s.speaker?.id ? String(s.speaker.id).trim() : "";

      if (
        (sUserId && sUserId === targetId) ||
        (sObjUserId && sObjUserId === targetId) ||
        (sSpeakerId && sSpeakerId === targetId) ||
        (sSpeakerObjId && sSpeakerObjId === targetId)
      ) {
        return true;
      }

      if (targetEmail) {
        const sEmail = (s.user?.email || s.speaker?.email || "").trim().toLowerCase();
        if (sEmail && sEmail === targetEmail) {
          return true;
        }
      }

      return false;
    });
  }, [voiceSamples, myDefaultVoiceProfile, currentUserId, currentUserEmail]);

  // Danh sách các thành viên đang được tích chọn
  const selectedParticipants = useMemo(() => {
    return availableParticipants.filter((p) =>
      formData.selectedParticipantIds.includes(p.id)
    );
  }, [availableParticipants, formData.selectedParticipantIds]);

  // Danh sách các thành viên được tích chọn nhưng CHƯA CÓ voice profile
  const missingVoiceParticipants = useMemo(() => {
    return selectedParticipants.filter((p) => !checkHasVoiceProfile(p));
  }, [selectedParticipants, checkHasVoiceProfile]);

  // Thao tác nhanh: Bỏ chọn tất cả những người chưa có voice profile
  const handleDeselectMissingVoiceUsers = () => {
    const missingIds = new Set(missingVoiceParticipants.map((p) => p.id));
    setFormData((prev) => ({
      ...prev,
      selectedParticipantIds: prev.selectedParticipantIds.filter(
        (id) => !missingIds.has(id)
      ),
    }));
    setShowMissingVoiceModal(false);
    toast.info(
      `Đã bỏ chọn ${missingVoiceParticipants.length} người chưa có mẫu giọng nói.`
    );
  };

  // Xử lý khi nhấn nút Tải bản ghi & Bắt đầu xử lý AI
  const handleStartUploadAndAnalysis = () => {
    if (!canUpload) {
      toast.error(
        "Chỉ Thư ký cuộc họp (Secretary) mới có quyền tải lên file ghi âm và bắt đầu xử lý AI!"
      );
      return;
    }
    if (!formData.audioFile?.file) {
      toast.warning(
        "Vui lòng chọn file ghi âm cuộc họp trước khi bấm Tải bản ghi!"
      );
      return;
    }
    if (formData.selectedParticipantIds.length === 0) {
      toast.warning(
        "Vui lòng chọn ít nhất một người tham gia cuộc họp để AI phân tích giọng nói!"
      );
      return;
    }

    // KIỂM TRA VOICE PROFILE CỦA NHỮNG NGƯỜI ĐƯỢC TÍCH CHỌN
    if (missingVoiceParticipants.length > 0) {
      const missingNames = missingVoiceParticipants.map((p) => p.name).join(", ");
      toast.error(
        `Không thể tải lên bản ghi: Có ${missingVoiceParticipants.length} người tham gia chưa có mẫu giọng nói (Voice Profile): ${missingNames}. Vui lòng tạo mẫu giọng cho họ hoặc bỏ chọn trước khi tiếp tục!`
      );
      setShowMissingVoiceModal(true);
      return;
    }

    // Đã có đầy đủ voice profile cho tất cả người được tích -> Tiến hành tải lên
    onStartAnalysis();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!canUpload) {
      toast.error("Chỉ Thư ký cuộc họp (Secretary) mới có quyền tải lên file ghi âm!");
      return;
    }
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      setFormData((prev) => ({
        ...prev,
        audioFile: {
          name: file.name,
          size: `${sizeMb} MB`,
          duration: "48:20",
          file: file,
        },
      }));
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (!canUpload) {
      toast.error("Chỉ Thư ký cuộc họp (Secretary) mới có quyền tải lên file ghi âm!");
      return;
    }
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      setFormData((prev) => ({
        ...prev,
        audioFile: {
          name: file.name,
          size: `${sizeMb} MB`,
          duration: "48:20",
          file: file,
        },
      }));
    }
  };

  const toggleParticipant = (id: string) => {
    setFormData((prev) => {
      const isSelected = prev.selectedParticipantIds.includes(id);
      return {
        ...prev,
        selectedParticipantIds: isSelected
          ? prev.selectedParticipantIds.filter((pId) => pId !== id)
          : [...prev.selectedParticipantIds, id],
      };
    });
  };

  const filteredParticipants = availableParticipants.filter(
    (p) =>
      p.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
      p.role.toLowerCase().includes(memberSearch.toLowerCase()) ||
      (p.email && p.email.toLowerCase().includes(memberSearch.toLowerCase()))
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* ================= LEFT COLUMN (AUDIO & PARTICIPANTS) ================= */}
      <div className="lg:col-span-7 space-y-6">
        {/* ================= SECTION 1: AUDIO RECORDING (PLAYBACK OR UPLOAD) ================= */}
        {hasExistingAudio && !showReuploadForm ? (
          /* Cuộc họp ĐÃ CÓ BẢN GHI ÂM: Mọi thành viên (Participant / Manager / Secretary) đều nghe lại được */
          <div className="space-y-4 animate-in fade-in duration-300">
            {/* Banner: Thông báo bản ghi âm sẵn sàng */}
            <div className="p-4 sm:p-5 rounded-3xl bg-blue-50/80 dark:bg-blue-950/25 border border-blue-200/80 dark:border-blue-900/60 shadow-2xs space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="size-9 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Headphones className="size-4.5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-sm text-foreground">
                        {tr("Bản ghi âm cuộc họp đã sẵn sàng", "Meeting Recording Ready")}
                      </h3>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 shrink-0">
                        {tr("Đã tải lên", "Uploaded")}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {audioInfo?.uploadedBy
                        ? tr(
                            `Thư ký ${audioInfo.uploadedBy} đã tải lên bản ghi âm cho cuộc họp này.`,
                            `Secretary ${audioInfo.uploadedBy} uploaded the recording for this meeting.`
                          )
                        : tr(
                            "Thư ký cuộc họp đã tải lên bản ghi âm.",
                            "The meeting secretary uploaded the recording."
                          )}{" "}
                      {tr("Người tham gia có thể nghe lại bên dưới.", "Participants can listen below.")}
                    </p>
                  </div>
                </div>

                {/* Option for Secretary to re-upload / replace file */}
                {canUpload && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowReuploadForm(true)}
                    className="text-xs font-semibold rounded-xl h-8 gap-1.5 shrink-0 border-blue-200 dark:border-blue-900 hover:bg-blue-100/50 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-300"
                    title={tr("Tải lên bản ghi mới để thay thế file hiện tại", "Upload a new recording to replace the current file")}
                  >
                    <RotateCcw className="size-3.5" />
                    <span>{tr("Đổi file khác", "Replace File")}</span>
                  </Button>
                )}
              </div>
            </div>

            {/* Rich Audio Player */}
            {activeAudioUrl ? (
              <MeetingAudioPlayer
                src={activeAudioUrl}
                title={audioInfo?.fileName || formData.audioFile?.name || tr("Bản ghi âm cuộc họp", "Meeting Recording")}
                fileSize={audioInfo?.fileSize || formData.audioFile?.size}
                duration={audioInfo?.durationSeconds}
                uploadedBy={audioInfo?.uploadedBy || secretaryName || undefined}
                uploadedAt={audioInfo?.uploadedAt}
                variant="card"
              />
            ) : (
              <div className="p-5 rounded-3xl bg-muted/30 border border-border text-center text-xs text-muted-foreground">
                <FileAudio className="size-8 mx-auto text-muted-foreground/60 mb-2" />
                <p>{tr("Đang chuẩn bị file âm thanh để phát trực tiếp...", "Preparing audio file for playback...")}</p>
              </div>
            )}

            {/* Ready for AI Notice */}
            <div className="p-4 rounded-3xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-900/50 flex items-center gap-3 shadow-2xs">
              <div className="size-8 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="size-4.5" />
              </div>
              <div className="text-xs">
                <p className="font-bold text-foreground">{tr("Sẵn sàng để xử lý AI", "Ready for AI Processing")}</p>
                <p className="text-muted-foreground text-[11px]">
                  {tr(
                    'Bản ghi âm đã được đồng bộ với hệ thống. Nhấn "Chuyển sang bước Phân tích AI" ở cột bên phải để tiếp tục.',
                    'The recording is synced with the system. Click "Proceed to AI Analysis" in the right column to continue.'
                  )}
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Cuộc họp CHƯA CÓ BẢN GHI ÂM (hoặc Secretary muốn re-upload) */
          <div className="space-y-4">
            {/* If in Re-upload mode, show cancel button */}
            {hasExistingAudio && showReuploadForm && (
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-muted/40 border border-border text-xs">
                <span className="font-medium text-foreground">
                  {tr("Đang ở chế độ tải lên file âm thanh mới để thay thế", "In new audio file replacement mode")}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowReuploadForm(false)}
                  className="h-7 text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  {tr("Hủy & Quay lại nghe bản ghi hiện tại", "Cancel & Return to Current Recording")}
                </Button>
              </div>
            )}

            {/* Secretary Permission Alert for Users without Secretary Role */}
            {!canUpload && (
              <div className="p-4 rounded-3xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-3 shadow-2xs">
                <ShieldAlert className="size-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-sm text-foreground">
                      {tr("Chờ Thư ký (Secretary) tải lên bản ghi âm", "Waiting for Secretary to upload recording")}
                    </p>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 shrink-0">
                      {tr("Chưa có bản ghi", "No recording")}
                    </span>
                  </div>
                  <p className="leading-relaxed text-xs opacity-90 text-muted-foreground">
                    {tr(
                      "Cuộc họp này hiện chưa có file ghi âm. Khi Thư ký tải lên bản ghi, bạn và các thành viên tham gia sẽ có thể nghe lại và xem biên bản tóm tắt tự động.",
                      "This meeting does not have an audio recording yet. Once the Secretary uploads the recording, you and other participants can listen and view the automated meeting minutes."
                    )}
                  </p>
                  <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="text-muted-foreground">
                      {tr("Vai trò của bạn:", "Your role:")}{" "}
                      <strong className="text-foreground">
                        {userMeetingRole || tr("Người tham gia", "Participant")}
                      </strong>
                    </span>
                    {secretaryName ? (
                      <span className="text-muted-foreground border-l border-border pl-2">
                        {tr("Thư ký cuộc họp:", "Meeting Secretary:")}{" "}
                        <strong className="text-foreground">{secretaryName}</strong>
                      </span>
                    ) : (
                      <span className="text-amber-600 dark:text-amber-400 border-l border-border pl-2 font-medium">
                        {tr("Cuộc họp này chưa có Thư ký", "This meeting has no Secretary yet")}
                      </span>
                    )}
                  </div>
                  {onOpenManageUsers && (
                    <div className="pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onOpenManageUsers}
                        className="h-8 text-xs font-semibold rounded-xl border-amber-500/30 hover:bg-amber-500/10 text-amber-900 dark:text-amber-200"
                      >
                        <FileSignature className="mr-1.5 size-3.5" />
                        {tr("Phân công Thư ký cuộc họp", "Assign Meeting Secretary")}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Upload Dropzone */}
            <div
              onDragOver={(e) => {
                if (!canUpload) return;
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-3xl p-8 flex flex-col items-center justify-center text-center transition-all bg-card ${
                !canUpload
                  ? "border-border/60 bg-muted/20 opacity-75 cursor-not-allowed"
                  : isDragOver
                  ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/20 scale-[0.99]"
                  : "border-blue-200 dark:border-blue-900/60 hover:border-blue-300 dark:hover:border-blue-800"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".mp3,.wav,.m4a,.flac,.mp4,audio/*,video/mp4"
                disabled={!canUpload}
                onChange={handleFileChange}
                className="hidden"
              />

              {/* Cloud Upload / Lock Icon */}
              <div
                className={`size-16 rounded-full flex items-center justify-center mb-4 shadow-2xs ${
                  !canUpload
                    ? "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400"
                    : "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400"
                }`}
              >
                {!canUpload ? (
                  <Lock className="size-8" />
                ) : (
                  <UploadCloud className="size-8" />
                )}
              </div>

              <h3 className="text-base font-bold text-foreground">
                {!canUpload
                  ? tr("Quyền tải lên bị khóa (Chỉ Secretary)", "Upload Restricted (Secretary Only)")
                  : tr("Kéo & thả file ghi âm cuộc họp tại đây", "Drag & drop meeting recording file here")}
              </h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                {!canUpload
                  ? tr(
                      "Vui lòng đăng nhập với tài khoản Thư ký (Secretary) hoặc phân công Thư ký để tải file ghi âm.",
                      "Please sign in with a Secretary account or assign a Secretary to upload the recording."
                    )
                  : tr(
                      "Hỗ trợ định dạng MP3, WAV, M4A, FLAC, MP4 (Hỗ trợ file dung lượng lớn >800MB, không giới hạn timeout)",
                      "Supports MP3, WAV, M4A, FLAC, MP4 (Supports large files >800MB, no timeout limit)"
                    )}
              </p>

              <div className="flex items-center gap-2 mt-5 max-w-full">
                <Button
                  type="button"
                  disabled={!canUpload}
                  onClick={() => {
                    if (!canUpload) {
                      toast.error(
                        tr(
                          "Chỉ Thư ký cuộc họp (Secretary) mới có quyền tải lên file ghi âm!",
                          "Only the Meeting Secretary has permission to upload recording files!"
                        )
                      );
                      return;
                    }
                    fileInputRef.current?.click();
                  }}
                  className={`font-semibold text-xs h-10 px-5 rounded-xl shadow-xs gap-2 transition-all max-w-full ${
                    !canUpload
                      ? "bg-muted text-muted-foreground cursor-not-allowed border border-border"
                      : "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                  }`}
                >
                  {!canUpload ? (
                    <Lock className="size-4 shrink-0" />
                  ) : (
                    <Music className="size-4 shrink-0" />
                  )}
                  <span className="truncate max-w-[240px] sm:max-w-xs">
                    {!canUpload
                      ? tr("Khóa tải lên (Cần vai trò Secretary)", "Upload Locked (Requires Secretary Role)")
                      : formData.audioFile
                      ? `${tr("Đã chọn:", "Selected:")} ${formData.audioFile.name} (${formData.audioFile.size})`
                      : tr("Duyệt file từ máy tính", "Browse from computer")}
                  </span>
                </Button>
                {formData.audioFile && canUpload && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={isUploading}
                    onClick={(e) => {
                      e.stopPropagation();
                      setFormData((prev) => ({ ...prev, audioFile: null }));
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="size-10 rounded-xl text-muted-foreground hover:text-destructive hover:border-destructive/50 shrink-0"
                    title={tr("Hủy chọn file", "Deselect file")}
                  >
                    <X className="size-4" />
                  </Button>
                )}
              </div>
            </div>

            {/* Live Upload & Processing Progress Card */}
            {isUploading && (
              <div className="p-5 rounded-3xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/60 space-y-3.5 shadow-2xs animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="size-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                      <Loader2 className="size-4 animate-spin" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-foreground truncate">
                        {tr("Đang tải lên:", "Uploading:")} {formData.audioFile?.name || tr("Bản ghi âm", "Recording")}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {tr("Dung lượng:", "Size:")} {formData.audioFile?.size || tr("Đang xử lý...", "Processing...")}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-base font-black text-blue-600 dark:text-blue-400 font-mono">
                      {uploadProgress ?? 0}%
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-2.5 bg-blue-100 dark:bg-blue-950/80 rounded-full overflow-hidden p-0.5">
                  <div
                    className="h-full bg-linear-to-r from-blue-600 to-indigo-600 rounded-full transition-all duration-300 ease-out shadow-xs"
                    style={{ width: `${Math.min(100, Math.max(0, uploadProgress ?? 0))}%` }}
                  />
                </div>

                {/* Status Message & Stage Badge */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs pt-0.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="size-2 rounded-full bg-blue-600 animate-ping shrink-0" />
                    <span className="text-xs text-foreground font-medium truncate">
                      {uploadMessage || tr("Hệ thống đang chuẩn bị xử lý file...", "Preparing file for processing...")}
                    </span>
                  </div>
                  {uploadStage && (() => {
                    const badge = getStageBadge(uploadStage, tr);
                    return badge ? (
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${badge.color}`}>
                        {badge.label}
                      </span>
                    ) : null;
                  })()}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Member Voice Selection */}
        <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm font-bold text-foreground">
                  {tr("Thành viên tham gia", "Participants")} ({formData.selectedParticipantIds.length} {tr("người", "selected")})
                </h4>
                {missingVoiceParticipants.length > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/25">
                    <AlertTriangle className="size-3" />
                    {missingVoiceParticipants.length} {tr("người chưa có mẫu giọng", "missing voice profile")}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {tr(
                  "AI sẽ dùng mẫu giọng nói (Voice Profile) để tự động định danh người phát biểu.",
                  "AI will use Voice Profiles to automatically identify speakers."
                )}
              </p>
            </div>

            {missingVoiceParticipants.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDeselectMissingVoiceUsers}
                className="h-7 px-2.5 text-[11px] font-semibold rounded-lg text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800 hover:bg-amber-100/50 dark:hover:bg-amber-950/50 shrink-0 self-start sm:self-auto"
                title={tr("Bỏ chọn nhanh những người chưa có mẫu giọng để có thể tải lên ngay", "Quickly deselect members without voice samples to upload immediately")}
              >
                <UserX className="size-3 mr-1" />
                {tr("Bỏ chọn người thiếu giọng", "Deselect missing voice")}
              </Button>
            )}
          </div>

          {/* Search Member */}
          <div className="relative">
            <Search className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder={tr("Tìm theo tên hoặc email...", "Search by name or email...")}
              className="w-full pl-9 pr-4 py-2 bg-muted/30 border border-border/80 rounded-xl text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          {/* Members 2-Column Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
            {filteredParticipants.length === 0 ? (
              <div className="col-span-full py-8 text-center text-xs text-muted-foreground border border-dashed border-border/80 rounded-2xl">
                {tr("Không tìm thấy thành viên phù hợp", "No matching participants found")}
              </div>
            ) : (
              filteredParticipants.map((member) => {
                const isChecked = formData.selectedParticipantIds.includes(
                  member.id
                );
                const hasVoice = checkHasVoiceProfile(member);

                return (
                  <div
                    key={member.id}
                    onClick={() => toggleParticipant(member.id)}
                    className={`flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer ${
                      isChecked
                        ? hasVoice
                          ? "bg-blue-50/30 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800/80 shadow-2xs"
                          : "bg-amber-50/40 dark:bg-amber-950/20 border-amber-300/80 dark:border-amber-800/70 shadow-2xs"
                        : "bg-muted/10 border-border/70 hover:bg-muted/30"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 pr-2">
                      <Avatar className="size-8 shrink-0">
                        {member.avatarUrl && (
                          <AvatarImage
                            src={member.avatarUrl}
                            alt={member.name}
                          />
                        )}
                        <AvatarFallback
                          className={`text-[11px] font-bold ${getAvatarBg(
                            member.name
                          )}`}
                        >
                          {member.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-foreground truncate">
                          {member.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          <span
                            className={`inline-flex items-center px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                              member.role.toLowerCase() === "manager"
                                ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20"
                                : member.role.toLowerCase() === "secretary"
                                ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20"
                                : "bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20"
                            }`}
                          >
                            {member.role}
                          </span>

                          {/* Trạng thái Voice Profile của thành viên */}
                          {hasVoice ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[9px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              <Mic className="size-2.5" />
                              {tr("Có mẫu giọng", "Voice ready")}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[9px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                              <MicOff className="size-2.5" />
                              {tr("Chưa có mẫu giọng", "No voice sample")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Circular / Rounded Checkbox */}
                    <div
                      className={`size-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isChecked
                          ? hasVoice
                            ? "bg-blue-600 text-white"
                            : "bg-amber-600 text-white"
                          : "border-2 border-slate-300 dark:border-slate-600 bg-transparent"
                      }`}
                    >
                      {isChecked && <Check className="size-3 stroke-[3]" />}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Cảnh báo chi tiết danh sách người dùng chưa có Voice Profile */}
          {missingVoiceParticipants.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs space-y-2 animate-in fade-in duration-200">
              <div className="flex items-start gap-2.5">
                <div className="size-6 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                  <AlertTriangle className="size-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-amber-900 dark:text-amber-200">
                    {tr(
                      `Cảnh báo: ${missingVoiceParticipants.length} người được chọn chưa có hồ sơ giọng nói (Voice Profile)`,
                      `Warning: ${missingVoiceParticipants.length} selected participant(s) do not have a Voice Profile`
                    )}
                  </p>
                  <p className="text-[11px] text-amber-800/90 dark:text-amber-300/80 mt-0.5 leading-relaxed">
                    {tr("AI không thể phân tách người nói nếu thành viên chưa có mẫu giọng:", "AI cannot identify speakers if participants lack a voice sample:")}{" "}
                    <strong className="text-amber-900 dark:text-amber-100">
                      {missingVoiceParticipants.map((p) => p.name).join(", ")}
                    </strong>
                    {tr(". Vui lòng tạo mẫu giọng cho họ hoặc bỏ chọn trước khi tải bản ghi.", ". Please create voice samples for them or deselect them before uploading.")}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1 pl-8">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDeselectMissingVoiceUsers}
                  className="h-7 px-2.5 text-[11px] font-semibold rounded-lg bg-amber-100/70 dark:bg-amber-900/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 hover:bg-amber-200/80 shadow-2xs"
                >
                  <UserX className="size-3 mr-1" />
                  {tr(`Bỏ chọn ${missingVoiceParticipants.length} người này`, `Deselect ${missingVoiceParticipants.length} participant(s)`)}
                </Button>
                <a
                  href="/voice-samples/upload"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline px-2"
                >
                  <span>{tr("Tới trang tạo mẫu giọng nói", "Go to Voice Sample Upload")}</span>
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ================= RIGHT COLUMN (MEETING INFO FORM) ================= */}
      <div className="lg:col-span-5">
        <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-5">
          <h3 className="text-base font-bold text-foreground">
            {tr("Thông Tin Cuộc Họp", "Meeting Information")}
          </h3>

          <div className="space-y-4">
            {/* Tiêu đề cuộc họp */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {tr("Tiêu đề cuộc họp", "Meeting Title")}
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder={tr("Nhập tiêu đề cuộc họp...", "Enter meeting title...")}
                className="w-full px-3.5 py-2.5 bg-muted/20 border border-border/80 rounded-xl text-xs font-medium text-foreground focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>

            {/* Không gian làm việc (Workspace) */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {tr("Không gian làm việc (Workspace)", "Workspace")}
              </label>
              <div className="relative flex items-center">
                <select
                  value={formData.workspaceName}
                  disabled
                  className="w-full px-3.5 py-2.5 bg-muted/20 border border-border/80 rounded-xl text-xs font-medium text-foreground appearance-none cursor-default pr-8"
                >
                  <option value={formData.workspaceName}>
                    {formData.workspaceName || "Workspace"}
                  </option>
                </select>
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground">
                  <svg className="size-3.5 fill-current" viewBox="0 0 20 20">
                    <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Ngày diễn ra & Giờ bắt đầu */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Ngày diễn ra */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {tr("Ngày diễn ra", "Date")}
                </label>
                <div className="relative flex items-center">
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className="w-full pl-3.5 pr-10 py-2.5 bg-muted/20 border border-border/80 rounded-xl text-xs font-medium text-foreground focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer cursor-pointer"
                  />
                  <Calendar className="size-4 text-muted-foreground absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Giờ bắt đầu */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {tr("Giờ bắt đầu", "Start Time")}
                </label>
                <div className="relative flex items-center">
                  <input
                    type="time"
                    value={formData.startTime}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        startTime: e.target.value,
                      }))
                    }
                    className="w-full pl-3 pr-8 py-2.5 bg-muted/20 border border-border/80 rounded-xl text-xs font-medium text-foreground focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer cursor-pointer"
                  />
                  <Clock className="size-3.5 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Mô tả mục tiêu */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {tr("Mô tả mục tiêu", "Objectives / Description")}
              </label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder={tr("Nhập mục tiêu cuộc họp...", "Enter meeting objectives...")}
                className="w-full p-3 bg-muted/20 border border-border/80 rounded-xl text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none"
              />
            </div>
          </div>

          {/* Primary CTA Button */}
          <div className="pt-2">
            {hasExistingAudio && !isUploading ? (
              <Button
                type="button"
                onClick={onGoToStep2}
                className="w-full h-11 font-bold text-xs sm:text-sm rounded-xl shadow-xs flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white cursor-pointer active:scale-[0.99] transition-all"
              >
                <span>{tr("Chuyển sang bước Phân tích AI", "Proceed to AI Analysis")}</span>
                <ArrowRight className="size-4" />
              </Button>
            ) : (
              <Button
                type="button"
                disabled={!canUpload || isUploading}
                onClick={handleStartUploadAndAnalysis}
                className={`w-full h-11 font-bold text-xs sm:text-sm rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all ${
                  !canUpload || isUploading
                    ? "bg-muted text-muted-foreground cursor-not-allowed border border-border"
                    : missingVoiceParticipants.length > 0
                    ? "bg-amber-600 hover:bg-amber-700 text-white cursor-pointer active:scale-[0.99]"
                    : "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer active:scale-[0.99]"
                }`}
              >
                {!canUpload && <Lock className="size-4 shrink-0 text-muted-foreground" />}
                {isUploading && (
                  <Loader2 className="size-4 shrink-0 animate-spin text-white" />
                )}
                {canUpload && !isUploading && missingVoiceParticipants.length > 0 && (
                  <AlertTriangle className="size-4 shrink-0 text-white" />
                )}
                <span>
                  {!canUpload
                    ? tr("Chờ Thư ký tải lên bản ghi âm", "Waiting for Secretary to Upload")
                    : isUploading
                    ? `${tr("Đang tải bản ghi", "Uploading recording")} (${uploadProgress ?? 0}%)...`
                    : missingVoiceParticipants.length > 0
                    ? tr(`Cần bổ sung ${missingVoiceParticipants.length} mẫu giọng nói`, `Requires ${missingVoiceParticipants.length} voice sample(s)`)
                    : tr("Tải bản ghi & Bắt đầu xử lý AI", "Upload Recording & Start AI Processing")}
                </span>
                {canUpload && !isUploading && <ArrowRight className="size-4" />}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* MODAL CẢNH BÁO THÀNH VIÊN CHƯA CÓ VOICE PROFILE */}
      <Dialog
        open={showMissingVoiceModal}
        onOpenChange={setShowMissingVoiceModal}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-base font-bold text-amber-600 dark:text-amber-400">
              <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                <AlertTriangle className="size-4.5" />
              </div>
              {tr("Chưa đủ điều kiện tải lên bản ghi", "Missing Voice Profiles")}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
              {tr(
                "Hệ thống AI yêu cầu tất cả người tham gia được chọn phải có mẫu giọng nói (Voice Profile) để phân tách và định danh người nói. Các thành viên sau chưa có mẫu giọng:",
                "The AI system requires all selected participants to have a Voice Profile for speaker diarization and identification. The following members do not have a voice sample:"
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2 max-h-56 overflow-y-auto custom-scrollbar">
            {missingVoiceParticipants.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between p-2.5 rounded-xl border border-amber-200/60 dark:border-amber-900/40 bg-amber-50/50 dark:bg-amber-950/20"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar className="size-7 shrink-0">
                    <AvatarFallback className="bg-amber-200 text-amber-800 text-[10px] font-bold">
                      {member.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">
                      {member.name}
                    </p>
                    <p className="text-[10px] text-muted-foreground truncate font-mono">
                      {member.email || member.role}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/25 shrink-0">
                  <MicOff className="size-2.5" />
                  {tr("Chưa có mẫu giọng", "No voice sample")}
                </span>
              </div>
            ))}
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2 pt-2 border-t border-border/40">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowMissingVoiceModal(false)}
              className="text-xs font-semibold rounded-xl"
            >
              {tr("Đóng & Kiểm tra lại", "Close & Review")}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleDeselectMissingVoiceUsers}
              className="text-xs font-semibold rounded-xl bg-amber-600 hover:bg-amber-700 text-white gap-1.5 shadow-xs"
            >
              <UserX className="size-3.5" />
              {tr(`Bỏ chọn ${missingVoiceParticipants.length} người này để tiếp tục`, `Deselect ${missingVoiceParticipants.length} participant(s) to continue`)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

