import React, { useState, useRef, useMemo, useCallback, useEffect } from "react";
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
  FileAudio,
  Mic,
  MicOff,
  AlertTriangle,
  UserX,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  UserPlus,
  Edit,
  Trash2,
  Mail,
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
import {
  useVoiceSamples,
  useMyVoiceProfiles,
  useMyDefaultVoiceProfile,
  useVoiceSamplesByUserIds,
} from "@/features/voice-samples/hooks/useVoiceSamples";
import type { VoiceSample } from "@/features/voice-samples/types";
import {
  getCosineSimilarity,
  parseEmbeddingVector,
  DUPLICATE_VOICE_SIMILARITY_THRESHOLD,
} from "@/features/voice-samples/utils/similarity";
import { useAuthStore } from "@/features/auth/store";
import { useTranslation } from "@/shared/i18n";
import {
  getMeetingRoleDisplayName,
  isManager,
  isSecretary,
} from "@/shared/utils/role";
import type { MeetingAudioInfo } from "../../utils/audio";
import {
  useMeetingGuests,
  useDeleteGuestMeeting,
  getGuestAudioUrl,
  GuestMeetingFormModal,
  GuestMeetingDetailModal,
  GuestMeetingDeleteModal,
  GuestMeetingStatusBadge,
  type GuestMeeting,
} from "@/features/guest-meeting";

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
  meetingId?: string;
  formData: Step1FormData;
  setFormData: React.Dispatch<React.SetStateAction<Step1FormData>>;
  availableParticipants: ParticipantItem[];
  onStartAnalysis: () => void;
  canUpload?: boolean;
  isReadOnly?: boolean;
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
  meetingId,
  formData,
  setFormData,
  availableParticipants,
  onStartAnalysis,
  canUpload = true,
  isReadOnly = false,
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
  const [showMissingVoiceModal, setShowMissingVoiceModal] = useState(false);
  const [showDuplicateVoiceModal, setShowDuplicateVoiceModal] = useState(false);
  const [similaritySearch, setSimilaritySearch] = useState("");
  const [similarityFilter, setSimilarityFilter] = useState<"all" | "duplicate">("all");
  const [isSimilarityExpanded, setIsSimilarityExpanded] = useState(false);
  const [isGuestModalOpen, setIsGuestModalOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<GuestMeeting | null>(null);
  const [detailGuest, setDetailGuest] = useState<GuestMeeting | null>(null);
  const [isGuestDetailOpen, setIsGuestDetailOpen] = useState(false);
  const [deletingGuest, setDeletingGuest] = useState<GuestMeeting | null>(null);

  const isUserSecretary = isSecretary(userMeetingRole);
  const { data: meetingGuests = [] } = useMeetingGuests(meetingId);
  const deleteGuestMutation = useDeleteGuestMeeting({
    onSuccess: () => {
      setDeletingGuest(null);
    },
  });

  const currentUserId = useAuthStore((s) => s.userId || s.user?.id);
  const currentUserEmail = useAuthStore((s) => s.user?.email);

  // Lấy Profile mặc định của người dùng hiện tại từ API GET /profiles/my-default (Ảnh 4)
  const { data: myDefaultVoiceProfile, isLoading: isLoadingMyDefault } =
    useMyDefaultVoiceProfile();
  // Lấy danh sách Profile của người dùng hiện tại từ API GET /profiles/my-profile
  const { data: myVoiceProfiles, isLoading: isLoadingMyProfiles } =
    useMyVoiceProfiles();

  const hasOwnVoiceProfile = useMemo(() => {
    const hasDefault =
      Boolean(myDefaultVoiceProfile) &&
      myDefaultVoiceProfile?.sampleStatus?.toLowerCase() !== "deleted";
    const hasActiveProfile =
      Array.isArray(myVoiceProfiles) &&
      myVoiceProfiles.some((p) => p && p.sampleStatus?.toLowerCase() !== "deleted");
    return hasDefault || hasActiveProfile;
  }, [myDefaultVoiceProfile, myVoiceProfiles]);

  const isMissingOwnVoiceProfile =
    Boolean(currentUserId) &&
    !isLoadingMyDefault &&
    !isLoadingMyProfiles &&
    !hasOwnVoiceProfile;

  useEffect(() => {
    if (isMissingOwnVoiceProfile) {
      toast.info(
        tr(
          "Bạn chưa có hồ sơ giọng nói (Voice Profile). Hãy cập nhật để AI nhận diện giọng của bạn trong cuộc họp.",
          "You don't have a Voice Profile yet. Please update it so AI can identify your voice in this meeting."
        ),
        { id: "missing-own-voice-profile", duration: 6000 }
      );
    }
  }, [isMissingOwnVoiceProfile, tr]);
  // Lấy toàn bộ danh sách voice samples từ API GET /profiles (đã hỗ trợ gom tất cả các trang)
  const { data: voiceSamples } = useVoiceSamples();
  // Lấy trực tiếp voice samples theo userId của toàn bộ thành viên trong cuộc họp để đảm bảo đủ 100% khi cuộc họp có nhiều người tham gia
  const participantIdsForQuery = useMemo(
    () => availableParticipants.map((p) => String(p.id).trim()).filter(Boolean),
    [availableParticipants]
  );
  const { data: participantVoiceSamples } = useVoiceSamplesByUserIds(participantIdsForQuery);

  // Hợp nhất tất cả nguồn dữ liệu VoiceSample, ưu tiên giữ bản ghi có đầy đủ vector embedding
  const allVoiceSamples = useMemo(() => {
    const map = new Map<string, VoiceSample>();
    const mergeSample = (sample?: VoiceSample | null) => {
      if (!sample || sample.id === undefined || sample.id === null) return;
      const key = String(sample.id);
      const existing = map.get(key);
      if (!existing) {
        map.set(key, sample);
        return;
      }
      const existingHasEmb = parseEmbeddingVector(existing.embedding) !== null;
      const newHasEmb = parseEmbeddingVector(sample.embedding) !== null;
      map.set(key, {
        ...existing,
        ...sample,
        embedding: newHasEmb
          ? sample.embedding
          : existingHasEmb
          ? existing.embedding
          : sample.embedding ?? existing.embedding,
        userId: sample.userId || existing.userId,
        user: sample.user || existing.user,
      });
    };

    if (Array.isArray(voiceSamples)) voiceSamples.forEach(mergeSample);
    if (Array.isArray(participantVoiceSamples)) participantVoiceSamples.forEach(mergeSample);
    if (Array.isArray(myVoiceProfiles)) myVoiceProfiles.forEach(mergeSample);
    if (myDefaultVoiceProfile) mergeSample(myDefaultVoiceProfile);

    return Array.from(map.values());
  }, [voiceSamples, participantVoiceSamples, myVoiceProfiles, myDefaultVoiceProfile]);

  const activeAudioUrl = audioUrl || audioInfo?.audioUrl;
  const hasExistingAudio = Boolean(activeAudioUrl || isAudioUploaded || audioInfo?.hasAudio);

  // Helper lấy Voice Profile đang sử dụng của một participant (ưu tiên profile mặc định có embedding, sau đó tới profile bất kỳ có embedding)
  const getParticipantVoiceSample = useCallback((participant: ParticipantItem): VoiceSample | null => {
    const targetId = String(participant.id).trim();
    const targetEmail = (participant.email || "").trim().toLowerCase();
    const targetName = (participant.name || "").trim().toLowerCase();

    const isMe = (currentUserId && String(currentUserId).trim() === targetId) ||
                 (currentUserEmail && currentUserEmail.toLowerCase().trim() === targetEmail);

    let allMatchedForParticipant: VoiceSample[] = [];
    if (allVoiceSamples.length > 0) {
      allMatchedForParticipant = allVoiceSamples.filter((s) => {
        if (s.sampleStatus?.toLowerCase() === "deleted") return false;

        const sUserId = s.userId ? String(s.userId).trim() : "";
        const sObjUserId = s.user?.id ? String(s.user.id).trim() : "";
        const sSpeakerId = s.speakerId ? String(s.speakerId).trim() : "";
        const sSpeakerObjId = s.speaker?.id ? String(s.speaker.id).trim() : "";
        const sUploadedBy = s.storageObject?.uploadedBy
          ? String(s.storageObject.uploadedBy).trim()
          : "";

        if (
          (sUserId && sUserId === targetId) ||
          (sObjUserId && sObjUserId === targetId) ||
          (sSpeakerId && sSpeakerId === targetId) ||
          (sSpeakerObjId && sSpeakerObjId === targetId) ||
          (sUploadedBy && sUploadedBy === targetId)
        ) {
          return true;
        }

        if (targetEmail) {
          const sEmail = (s.user?.email || s.speaker?.email || "").trim().toLowerCase();
          if (sEmail && sEmail === targetEmail) {
            return true;
          }
          if (sUploadedBy && sUploadedBy.toLowerCase() === targetEmail) {
            return true;
          }
        }

        // Dự phòng khớp theo họ tên nếu bản ghi mẫu giọng chưa có userId/email khác
        const hasOtherUserId =
          Boolean(sUserId || sObjUserId) &&
          sUserId !== targetId &&
          sObjUserId !== targetId;
        if (!hasOtherUserId && targetName) {
          const sName = (s.user?.fullName || s.speaker?.fullName || "").trim().toLowerCase();
          if (sName && sName === targetName) {
            return true;
          }
        }

        return false;
      });
    }

    // Sắp xếp ưu tiên bản ghi mới nhất
    const sortedMatched = [...allMatchedForParticipant].sort((a, b) => {
      const tA = new Date(a.createdAt || 0).getTime();
      const tB = new Date(b.createdAt || 0).getTime();
      return tB - tA;
    });

    // 1. Ưu tiên cao nhất: Profile mặc định (isDefault === true) có vector embedding hợp lệ
    const defaultWithEmbedding = sortedMatched.find(
      (s) => s.isDefault === true && parseEmbeddingVector(s.embedding) !== null
    );
    if (defaultWithEmbedding) return defaultWithEmbedding;

    // 2. Nếu là chính người dùng đang đăng nhập và myDefaultVoiceProfile có vector embedding
    if (
      isMe &&
      myDefaultVoiceProfile &&
      myDefaultVoiceProfile.sampleStatus?.toLowerCase() !== "deleted" &&
      parseEmbeddingVector(myDefaultVoiceProfile.embedding) !== null
    ) {
      return myDefaultVoiceProfile;
    }

    // 3. Bất kỳ profile hợp lệ nào của thành viên này có vector embedding
    const anyWithEmbedding = sortedMatched.find(
      (s) => parseEmbeddingVector(s.embedding) !== null
    );
    if (anyWithEmbedding) return anyWithEmbedding;

    // 4. Profile được đánh dấu mặc định (kể cả khi chưa có embedding)
    const defaultSample = sortedMatched.find((s) => s.isDefault === true);
    if (defaultSample) return defaultSample;

    if (
      isMe &&
      myDefaultVoiceProfile &&
      myDefaultVoiceProfile.sampleStatus?.toLowerCase() !== "deleted" &&
      myDefaultVoiceProfile.isDefault !== false
    ) {
      return myDefaultVoiceProfile;
    }

    return sortedMatched[0] || null;
  }, [allVoiceSamples, myDefaultVoiceProfile, currentUserId, currentUserEmail]);

  // Helper kiểm tra xem một participant đã có voice profile hợp lệ được chọn để sử dụng chưa
  const checkHasVoiceProfile = useCallback((participant: ParticipantItem): boolean => {
    return getParticipantVoiceSample(participant) !== null;
  }, [getParticipantVoiceSample]);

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

  // Thông tin mẫu giọng và vector embedding của toàn bộ thành viên + khách mời trong cuộc họp
  const participantVoiceItems = useMemo(() => {
    const memberItems = availableParticipants.map((participant) => {
      const sample = getParticipantVoiceSample(participant);
      const vector = sample ? parseEmbeddingVector(sample.embedding) : null;
      return { participant, sample, vector };
    });

    const guestItems = meetingGuests.map((guest) => {
      const vector = parseEmbeddingVector(guest.embedding);
      const participant: ParticipantItem = {
        id: `guest:${guest.id}`,
        name: `${guest.name} (${tr("Khách mời", "Guest")})`,
        email: guest.email || undefined,
        role: tr("Khách mời", "Guest"),
      };
      return { participant, sample: null as VoiceSample | null, vector };
    });

    return [...memberItems, ...guestItems];
  }, [availableParticipants, getParticipantVoiceSample, meetingGuests, tr]);

  // So sánh Cosine Similarity giữa TẤT CẢ các cặp thành viên & khách mời trong cuộc họp (N người -> N*(N-1)/2 cặp)
  const pairwiseVoiceComparisons = useMemo(() => {
    const pairs: Array<{
      participantA: ParticipantItem;
      participantB: ParticipantItem;
      sampleA: VoiceSample | null;
      sampleB: VoiceSample | null;
      similarity: number;
      hasBothVectors: boolean;
      hasBothSamples: boolean;
      isDuplicate: boolean;
      bothSelected: boolean;
    }> = [];

    const isItemActive = (id: string) =>
      id.startsWith("guest:") || formData.selectedParticipantIds.includes(id);

    for (let i = 0; i < participantVoiceItems.length; i++) {
      for (let j = i + 1; j < participantVoiceItems.length; j++) {
        const a = participantVoiceItems[i];
        const b = participantVoiceItems[j];
        if (String(a.participant.id) === String(b.participant.id)) continue;

        const hasBothVectors = a.vector !== null && b.vector !== null;
        const hasBothSamples =
          (a.sample !== null || a.vector !== null) &&
          (b.sample !== null || b.vector !== null);
        const similarity =
          a.vector && b.vector ? getCosineSimilarity(a.vector, b.vector) : 0;
        const isDuplicate =
          hasBothVectors && similarity >= DUPLICATE_VOICE_SIMILARITY_THRESHOLD;
        const bothSelected =
          isItemActive(a.participant.id) && isItemActive(b.participant.id);

        pairs.push({
          participantA: a.participant,
          participantB: b.participant,
          sampleA: a.sample,
          sampleB: b.sample,
          similarity,
          hasBothVectors,
          hasBothSamples,
          isDuplicate,
          bothSelected,
        });
      }
    }

    return pairs.sort((x, y) => {
      if (x.isDuplicate !== y.isDuplicate) return x.isDuplicate ? -1 : 1;
      if (x.hasBothVectors !== y.hasBothVectors) return x.hasBothVectors ? -1 : 1;
      return y.similarity - x.similarity;
    });
  }, [participantVoiceItems, formData.selectedParticipantIds]);

  // Nhóm kết quả so sánh theo từng thành viên (1 người bên trái so sánh với các thành viên còn lại bên phải)
  const participantVoiceMatrix = useMemo(() => {
    return participantVoiceItems.map((item) => {
      const pid = String(item.participant.id);
      const comparisons = pairwiseVoiceComparisons
        .filter(
          (pair) =>
            String(pair.participantA.id) === pid ||
            String(pair.participantB.id) === pid
        )
        .map((pair) => {
          const other =
            String(pair.participantA.id) === pid
              ? pair.participantB
              : pair.participantA;
          return {
            other,
            similarity: pair.similarity,
            hasBothVectors: pair.hasBothVectors,
            hasBothSamples: pair.hasBothSamples,
            isDuplicate: pair.isDuplicate,
          };
        })
        .sort((a, b) => {
          if (a.isDuplicate !== b.isDuplicate) return a.isDuplicate ? -1 : 1;
          if (a.hasBothVectors !== b.hasBothVectors) return a.hasBothVectors ? -1 : 1;
          return b.similarity - a.similarity;
        });

      const hasDuplicate = comparisons.some((c) => c.isDuplicate);
      return {
        participant: item.participant,
        hasSample: item.sample !== null || item.vector !== null,
        hasVector: item.vector !== null,
        hasDuplicate,
        comparisons,
      };
    });
  }, [participantVoiceItems, pairwiseVoiceComparisons]);

  // Các cặp thành viên đang được tích chọn nhưng bị trùng lặp mẫu giọng (Cosine Similarity >= ngưỡng)
  const duplicateVoicePairs = useMemo(() => {
    return pairwiseVoiceComparisons.filter((p) => p.isDuplicate && p.bothSelected);
  }, [pairwiseVoiceComparisons]);

  // Danh sách cặp hiển thị trong modal sau khi lọc theo từ khóa và bộ lọc trạng thái
  const filteredModalPairs = useMemo(() => {
    return pairwiseVoiceComparisons.filter((pair) => {
      if (similarityFilter === "duplicate" && !pair.isDuplicate) return false;
      if (similaritySearch.trim()) {
        const q = similaritySearch.trim().toLowerCase();
        const matchA =
          pair.participantA.name.toLowerCase().includes(q) ||
          (pair.participantA.email || "").toLowerCase().includes(q);
        const matchB =
          pair.participantB.name.toLowerCase().includes(q) ||
          (pair.participantB.email || "").toLowerCase().includes(q);
        if (!matchA && !matchB) return false;
      }
      return true;
    });
  }, [pairwiseVoiceComparisons, similarityFilter, similaritySearch]);

  // Map tra cứu nhanh theo participant.id để hiển thị cảnh báo trùng giọng ngay trên thẻ thành viên
  const participantDuplicateMap = useMemo(() => {
    const map = new Map<
      string,
      Array<{ other: ParticipantItem; similarity: number; bothSelected: boolean }>
    >();
    for (const pair of pairwiseVoiceComparisons) {
      if (!pair.isDuplicate) continue;
      const listA = map.get(pair.participantA.id) || [];
      listA.push({
        other: pair.participantB,
        similarity: pair.similarity,
        bothSelected: pair.bothSelected,
      });
      map.set(pair.participantA.id, listA);

      const listB = map.get(pair.participantB.id) || [];
      listB.push({
        other: pair.participantA,
        similarity: pair.similarity,
        bothSelected: pair.bothSelected,
      });
      map.set(pair.participantB.id, listB);
    }
    return map;
  }, [pairwiseVoiceComparisons]);

  // Thao tác nhanh: Bỏ chọn các tài khoản bị trùng mẫu giọng (giữ lại người đầu tiên trong mỗi cặp)
  const handleDeselectDuplicateVoiceUsers = () => {
    const idsToRemove = new Set<string>();
    for (const pair of duplicateVoicePairs) {
      if (!idsToRemove.has(pair.participantA.id)) {
        idsToRemove.add(pair.participantB.id);
      }
    }
    if (idsToRemove.size === 0) return;

    setFormData((prev) => ({
      ...prev,
      selectedParticipantIds: prev.selectedParticipantIds.filter(
        (id) => !idsToRemove.has(id)
      ),
    }));
    setShowDuplicateVoiceModal(false);
    toast.info(
      tr(
        `Đã bỏ chọn ${idsToRemove.size} tài khoản bị trùng mẫu giọng nói.`,
        `Deselected ${idsToRemove.size} account(s) with duplicate voice samples.`
      )
    );
  };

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

    // KIỂM TRA TRÙNG LẶP MẪU GIỌNG (COSINE SIMILARITY) GIỮA CÁC ACCOUNT ĐƯỢC CHỌN
    if (duplicateVoicePairs.length > 0) {
      const pairSummary = duplicateVoicePairs
        .map(
          (p) =>
            `${p.participantA.name} & ${p.participantB.name} (${(
              p.similarity * 100
            ).toFixed(1)}%)`
        )
        .join(", ");
      toast.error(
        tr(
          `Phát hiện ${duplicateVoicePairs.length} cặp tài khoản có mẫu giọng trùng lặp: ${pairSummary}. Vui lòng kiểm tra lại trước khi phân tích AI!`,
          `Detected ${duplicateVoicePairs.length} account pair(s) with duplicate voice profiles: ${pairSummary}. Please review before starting AI analysis!`
        )
      );
      setShowDuplicateVoiceModal(true);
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

  const isInteractive = canUpload && !isReadOnly;
  const isParticipantRole = Boolean(
    userMeetingRole &&
      !isSecretary(userMeetingRole) &&
      !isManager(userMeetingRole) &&
      !canUpload
  );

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
        {hasExistingAudio ? (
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
            {isMissingOwnVoiceProfile && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="size-9 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                    <Mic className="size-4.5" />
                  </div>
                  <div className="space-y-0.5 text-xs">
                    <p className="font-bold text-amber-900 dark:text-amber-200">
                      {tr(
                        "Bạn chưa cập nhật hồ sơ giọng nói (Voice Profile)",
                        "You haven't updated your Voice Profile yet"
                      )}
                    </p>
                    <p className="text-[11px] text-amber-800/90 dark:text-amber-300/80">
                      {tr(
                        "Vui lòng tải lên hoặc ghi âm mẫu giọng của bạn để hệ thống AI nhận diện chính xác khi tham gia cuộc họp.",
                        "Please upload or record your voice sample so AI can accurately identify you in this meeting."
                      )}
                    </p>
                  </div>
                </div>
                <Button
                  asChild
                  size="sm"
                  className="h-8 text-xs font-semibold rounded-xl shrink-0"
                >
                  <a href="/voice-samples/upload">
                    <Mic className="size-3.5 mr-1.5" />
                    {tr("Cập nhật Voice Profile", "Update Voice Profile")}
                  </a>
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
                        {getMeetingRoleDisplayName(userMeetingRole || "Participant")}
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
              data-tour-id="step1-upload-area"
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
                  ? tr("Quyền tải lên bị khóa (Chỉ Thư ký)", "Upload Restricted (Secretary Only)")
                  : tr("Kéo & thả file ghi âm cuộc họp tại đây", "Drag & drop meeting recording file here")}
              </h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                {!canUpload
                  ? tr(
                      "Vui lòng đăng nhập với tài khoản Thư ký hoặc phân công Thư ký để tải file ghi âm.",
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
                          "Chỉ Thư ký cuộc họp mới có quyền tải lên file ghi âm!",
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
                      ? tr("Khóa tải lên (Cần vai trò Thư ký)", "Upload Locked (Requires Secretary Role)")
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
        <div
          data-tour-id="step1-participants-panel"
          className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm font-bold text-foreground">
                  {tr("Thành viên tham gia", "Participants")} ({formData.selectedParticipantIds.length} {tr("người", "selected")})
                </h4>
                {!isParticipantRole && missingVoiceParticipants.length > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/25">
                    <AlertTriangle className="size-3" />
                    {missingVoiceParticipants.length} {tr("người chưa có mẫu giọng", "missing voice profile")}
                  </span>
                )}
                {!isParticipantRole && pairwiseVoiceComparisons.length > 0 && (
                  duplicateVoicePairs.length > 0 ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/25">
                      <AlertTriangle className="size-3" />
                      {tr(
                        `Phát hiện ${duplicateVoicePairs.length} cặp trùng mẫu giọng`,
                        `${duplicateVoicePairs.length} duplicate voice pair(s)`
                      )}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                      <Check className="size-3 stroke-[2.5]" />
                      {tr("Không trùng mẫu giọng", "No duplicate voices")}
                    </span>
                  )
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isParticipantRole
                  ? tr(
                      "Danh sách thành viên tham gia cuộc họp.",
                      "List of participants in this meeting."
                    )
                  : tr(
                      "AI sẽ dùng mẫu giọng nói (Voice Profile) để tự động định danh người phát biểu.",
                      "AI will use Voice Profiles to automatically identify speakers."
                    )}
              </p>
            </div>

            {isInteractive && isUserSecretary && Boolean(meetingId) && (
              <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-tour-id="step1-add-guest-btn"
                  onClick={() => {
                    setEditingGuest(null);
                    setIsGuestModalOpen(true);
                  }}
                  className="h-7 px-2.5 text-[11px] font-semibold rounded-lg border-primary/30 text-primary hover:bg-primary/10 cursor-pointer"
                >
                  <UserPlus className="size-3 mr-1" />
                  {tr("Thêm khách mời", "Add Guest")}
                </Button>
              </div>
            )}
          </div>

          {/* Search Member (ẩn với role participant) */}
          {!isParticipantRole && (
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
          )}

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
                const duplicateMatches = participantDuplicateMap.get(member.id) || [];
                const activeDuplicateMatch = duplicateMatches.find((m) => m.bothSelected) || duplicateMatches[0];
                const hasActiveDuplicate = Boolean(isChecked && duplicateMatches.some((m) => m.bothSelected));

                return (
                  <div
                    key={member.id}
                    className={`flex items-center justify-between p-3 rounded-2xl border transition-all cursor-default ${
                      isChecked
                        ? !isParticipantRole && hasActiveDuplicate
                          ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-300/80 dark:border-rose-800/80 shadow-2xs"
                          : isParticipantRole || hasVoice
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
                              isManager(member.role)
                                ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20"
                                : isSecretary(member.role)
                                ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20"
                                : "bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20"
                            }`}
                          >
                            {getMeetingRoleDisplayName(member.role)}
                          </span>

                          {/* Trạng thái Voice Profile của thành viên (ẩn với role participant) */}
                          {!isParticipantRole &&
                            (hasVoice ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[9px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                <Mic className="size-2.5" />
                                {tr("Có mẫu giọng", "Voice ready")}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[9px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                                <MicOff className="size-2.5" />
                                {tr("Chưa có mẫu giọng", "No voice sample")}
                              </span>
                            ))}

                          {/* Cảnh báo trùng mẫu giọng nói với tài khoản khác */}
                          {!isParticipantRole && activeDuplicateMatch && (
                            <span
                              className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30"
                              title={tr(
                                `Mẫu giọng trùng với ${activeDuplicateMatch.other.name} (${(activeDuplicateMatch.similarity * 100).toFixed(1)}%)`,
                                `Duplicate voice with ${activeDuplicateMatch.other.name} (${(activeDuplicateMatch.similarity * 100).toFixed(1)}%)`
                              )}
                            >
                              <AlertTriangle className="size-2.5" />
                              {tr("Trùng giọng", "Duplicate")}: {activeDuplicateMatch.other.name} ({(activeDuplicateMatch.similarity * 100).toFixed(1)}%)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 border ${
                        isChecked
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                          : "bg-muted text-muted-foreground border-border"
                      }`}
                    >
                      {isChecked
                        ? tr("Đã tham gia", "Joined")
                        : tr("Chưa tham gia", "Not joined")}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {/* KẾT QUẢ TỰ ĐỘNG KIỂM TRA ĐỘ TƯƠNG ĐỒNG MẪU GIỌNG (COSINE SIMILARITY) TRỰC TIẾP TRÊN GIAO DIỆN */}
          {!isParticipantRole && pairwiseVoiceComparisons.length > 0 && (() => {
            const hasRedVoicePair = pairwiseVoiceComparisons.some(
              (p) => p.hasBothVectors && p.similarity > 0.75
            );
            const hasOrangeVoicePair =
              !hasRedVoicePair &&
              pairwiseVoiceComparisons.some(
                (p) => p.hasBothVectors && p.similarity > 0.6
              );

            return (
              <div className="p-4 rounded-2xl border border-border/70 bg-muted/20 text-xs space-y-3 animate-in fade-in duration-200">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setIsSimilarityExpanded((prev) => !prev)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setIsSimilarityExpanded((prev) => !prev);
                    }
                  }}
                  className="flex items-start sm:items-center justify-between gap-3 flex-wrap cursor-pointer select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`size-7 rounded-xl flex items-center justify-center shrink-0 ${
                        hasRedVoicePair
                          ? "bg-rose-500/20 text-rose-700 dark:text-rose-400"
                          : hasOrangeVoicePair
                          ? "bg-amber-500/20 text-amber-700 dark:text-amber-400"
                          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                      }`}
                    >
                      {hasRedVoicePair || hasOrangeVoicePair ? (
                        <AlertTriangle className="size-4" />
                      ) : (
                        <Check className="size-4 stroke-[2.5]" />
                      )}
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p
                          className={`font-bold text-xs ${
                            hasRedVoicePair
                              ? "text-rose-900 dark:text-rose-200"
                              : hasOrangeVoicePair
                              ? "text-amber-900 dark:text-amber-200"
                              : "text-foreground"
                          }`}
                        >
                          {hasRedVoicePair
                            ? tr("Có mẫu giọng trùng lặp", "Duplicate voice profile detected")
                            : hasOrangeVoicePair
                            ? tr("Nghi vấn có mẫu giọng trùng lặp", "Suspected duplicate voice profile")
                            : tr(
                                "Kiểm tra tự động Cosine Similarity: Các mẫu giọng đều phân biệt tốt",
                                "Automatic Cosine Similarity Check: All voice profiles are distinct"
                              )}
                        </p>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {tr(
                          "Nhấn để xem chi tiết phân tích độ tương đồng mẫu giọng (> 60% Cam • > 75% Đỏ).",
                          "Click to view detailed voice similarity analysis (> 60% Orange • > 75% Red)."
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {duplicateVoicePairs.length > 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeselectDuplicateVoiceUsers();
                        }}
                        className="h-7.5 px-3 text-[11px] font-semibold rounded-xl bg-rose-100/80 dark:bg-rose-900/40 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200 hover:bg-rose-200/80 shadow-2xs shrink-0 cursor-pointer"
                      >
                        <UserX className="size-3.5 mr-1.5" />
                        {tr("Bỏ chọn tài khoản bị trùng giọng", "Deselect duplicate account(s)")}
                      </Button>
                    )}

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-background/80 border border-border/70 text-foreground hover:bg-muted/60 transition-colors">
                      {isSimilarityExpanded
                        ? tr("Thu gọn", "Collapse")
                        : tr("Xem chi tiết", "View details")}
                      {isSimilarityExpanded ? (
                        <ChevronUp className="size-3.5" />
                      ) : (
                        <ChevronDown className="size-3.5" />
                      )}
                    </span>
                  </div>
                </div>

                {isSimilarityExpanded && (
                  <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1 custom-scrollbar pt-1">
                    {participantVoiceMatrix.map((group) => (
                      <div
                        key={group.participant.id}
                        className="rounded-xl border border-border/70 bg-background/90 overflow-hidden grid grid-cols-1 md:grid-cols-[200px_1fr]"
                      >
                        {/* Bên trái: 1 thành viên gốc */}
                        <div className="p-3 flex md:flex-col items-center md:items-start justify-between md:justify-center gap-2 border-b md:border-b-0 md:border-r border-border/60 bg-muted/30">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="size-8 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                                {group.participant.name.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-xs text-foreground truncate">
                                  {group.participant.name}
                                </p>
                              </div>
                            </div>

                            {!group.hasSample ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                                {tr("Chưa có mẫu giọng", "No voice profile")}
                              </span>
                            ) : !group.hasVector ? (
                              <span
                                title={tr(
                                  "Tài khoản đã có mẫu giọng nhưng hệ thống chưa tạo vector embedding để so sánh",
                                  "Voice profile exists, but embedding vector is not generated yet"
                                )}
                                className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30"
                              >
                                {tr("Chưa có vector giọng", "No voice vector")}
                              </span>
                            ) : null}
                          </div>

                          {/* Bên phải: Danh sách các thành viên còn lại */}
                          <div className="divide-y divide-border/50">
                            {group.comparisons.map((comp) => {
                              const rawPct = Math.max(0, Math.min(100, comp.similarity * 100));
                              const percent = rawPct.toFixed(2);
                              const isRed = comp.hasBothVectors && comp.similarity > 0.75;
                              const isOrange =
                                comp.hasBothVectors && !isRed && comp.similarity > 0.6;

                              return (
                                <div
                                  key={`${group.participant.id}-${comp.other.id}`}
                                  className={`px-3 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3 text-[11px] ${
                                    isRed
                                      ? "bg-rose-50/70 dark:bg-rose-950/30"
                                      : isOrange
                                      ? "bg-amber-50/50 dark:bg-amber-950/20"
                                      : "hover:bg-muted/20"
                                  }`}
                                >
                                  <div className="flex items-center gap-1.5 min-w-0 w-full sm:w-[34%] shrink-0">
                                    <span className="text-muted-foreground shrink-0">↔</span>
                                    <span className="font-semibold text-foreground truncate">
                                      {comp.other.name}
                                    </span>
                                  </div>

                                  <div className="flex-1 min-w-[90px]">
                                    {comp.hasBothVectors ? (
                                      <div className="flex items-center gap-2">
                                        <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                                          <div
                                            className={`h-full rounded-full transition-all ${
                                              isRed
                                                ? "bg-rose-500"
                                                : isOrange
                                                ? "bg-amber-500"
                                                : "bg-emerald-500"
                                            }`}
                                            style={{ width: `${rawPct}%` }}
                                          />
                                        </div>
                                        <span className="font-mono font-bold text-[11px] text-foreground w-13 text-right shrink-0">
                                          {percent}%
                                        </span>
                                      </div>
                                    ) : (
                                      <span className="text-muted-foreground italic">—</span>
                                    )}
                                  </div>

                                  <div className="shrink-0">
                                    {!comp.hasBothSamples ? (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                                        {tr("Thiếu mẫu", "Missing")}
                                      </span>
                                    ) : !comp.hasBothVectors ? (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30">
                                        {tr("Chưa có vector", "No vector")}
                                      </span>
                                    ) : isRed ? (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                                        {tr("Trùng giọng", "Duplicate")}
                                      </span>
                                    ) : isOrange ? (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                                        {tr("Nghi vấn trùng", "Suspected")}
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                                        {tr("Phân biệt tốt", "Distinct")}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Danh sách khách mời (Guest Meeting) */}
          {meetingGuests.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-border/60">
              <div className="flex items-center justify-between gap-2">
                <h5 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <UserPlus className="size-3.5 text-primary" />
                  <span>
                    {tr("Khách mời ngoài hệ thống", "Meeting Guests")} ({meetingGuests.length})
                  </span>
                </h5>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {meetingGuests.map((guest) => {
                  const guestAudioUrl = getGuestAudioUrl(guest);
                  return (
                    <div
                      key={guest.id}
                      onClick={() => {
                        setDetailGuest(guest);
                        setIsGuestDetailOpen(true);
                      }}
                      className="flex flex-col gap-2 p-2.5 rounded-2xl border border-border/70 bg-muted/15 hover:bg-muted/35 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                            {guest.name?.charAt(0).toUpperCase() || "G"}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate">
                              {guest.name}
                            </p>
                            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                              {!isParticipantRole && (
                                <GuestMeetingStatusBadge
                                  embedding={guest.embedding}
                                  audioUrl={guestAudioUrl}
                                />
                              )}
                              {guest.email && (
                                <span className="text-[10px] text-muted-foreground truncate flex items-center gap-0.5 max-w-[140px]">
                                  <Mail className="size-2.5 shrink-0" />
                                  {guest.email}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                            {tr("Đã tham gia", "Joined")}
                          </span>

                          {isUserSecretary && isInteractive && (
                          <div
                            className="flex items-center gap-0.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setEditingGuest(guest);
                                setIsGuestModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                              title={tr("Chỉnh sửa khách mời", "Edit guest")}
                            >
                              <Edit className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={deleteGuestMutation.isPending}
                              onClick={() => setDeletingGuest(guest)}
                              className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10 cursor-pointer disabled:opacity-50"
                              title={tr("Xóa khách mời", "Delete guest")}
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Cảnh báo chi tiết danh sách người dùng chưa có Voice Profile */}
          {!isParticipantRole && missingVoiceParticipants.length > 0 && (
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
              {isInteractive && (
                <div className="flex flex-wrap items-center gap-2 pt-1 pl-8">
                  <a
                    href="/voice-samples/upload"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    <span>{tr("Tới trang tạo mẫu giọng nói", "Go to Voice Sample Upload")}</span>
                    <ExternalLink className="size-3" />
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ================= RIGHT COLUMN (MEETING INFO FORM) ================= */}
      <div className="lg:col-span-5" data-tour-id="step1-meeting-info-fields">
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
                    disabled={!isInteractive}
                    value={formData.date}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className={`w-full pl-3.5 pr-10 py-2.5 bg-muted/20 border border-border/80 rounded-xl text-xs font-medium text-foreground focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:w-full ${
                      isInteractive
                        ? "[&::-webkit-calendar-picker-indicator]:cursor-pointer cursor-pointer"
                        : "opacity-75 cursor-not-allowed"
                    }`}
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
                    disabled={!isInteractive}
                    value={formData.startTime}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        startTime: e.target.value,
                      }))
                    }
                    className={`w-full pl-3 pr-8 py-2.5 bg-muted/20 border border-border/80 rounded-xl text-xs font-medium text-foreground focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:w-full ${
                      isInteractive
                        ? "[&::-webkit-calendar-picker-indicator]:cursor-pointer cursor-pointer"
                        : "opacity-75 cursor-not-allowed"
                    }`}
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
                disabled={!isInteractive}
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder={tr("Nhập mục tiêu cuộc họp...", "Enter meeting objectives...")}
                className="w-full p-3 bg-muted/20 border border-border/80 rounded-xl text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none disabled:opacity-75 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          {/* Primary CTA Button */}
          <div className="pt-2">
            {hasExistingAudio && !isUploading ? (
              isInteractive ? (
                <Button
                  type="button"
                  onClick={onGoToStep2}
                  className="w-full h-11 font-bold text-xs sm:text-sm rounded-xl shadow-xs flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white cursor-pointer active:scale-[0.99] transition-all"
                >
                  <span>{tr("Chuyển sang bước Phân tích AI", "Proceed to AI Analysis")}</span>
                  <ArrowRight className="size-4" />
                </Button>
              ) : (
                <div className="w-full h-11 font-semibold text-xs rounded-xl flex items-center justify-center gap-2 bg-muted text-muted-foreground border border-border cursor-not-allowed">
                  <Lock className="size-4 shrink-0" />
                  <span>
                    {isReadOnly
                      ? tr("Biên bản đã phê duyệt • Chỉ xem", "Minutes approved • View Only")
                      : tr("Chế độ chỉ xem", "View Only Mode")}
                  </span>
                </div>
              )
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
                    : duplicateVoicePairs.length > 0
                    ? "bg-rose-600 hover:bg-rose-700 text-white cursor-pointer active:scale-[0.99]"
                    : "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer active:scale-[0.99]"
                }`}
              >
                {!canUpload && <Lock className="size-4 shrink-0 text-muted-foreground" />}
                {isUploading && (
                  <Loader2 className="size-4 shrink-0 animate-spin text-white" />
                )}
                {canUpload && !isUploading && (missingVoiceParticipants.length > 0 || duplicateVoicePairs.length > 0) && (
                  <AlertTriangle className="size-4 shrink-0 text-white" />
                )}
                <span>
                  {!canUpload
                    ? tr("Chờ Thư ký tải lên bản ghi âm", "Waiting for Secretary to Upload")
                    : isUploading
                    ? `${tr("Đang tải bản ghi", "Uploading recording")} (${uploadProgress ?? 0}%)...`
                    : missingVoiceParticipants.length > 0
                    ? tr(`Cần bổ sung ${missingVoiceParticipants.length} mẫu giọng nói`, `Requires ${missingVoiceParticipants.length} voice sample(s)`)
                    : duplicateVoicePairs.length > 0
                    ? tr(`Phát hiện ${duplicateVoicePairs.length} cặp trùng mẫu giọng`, `Detected ${duplicateVoicePairs.length} duplicate voice pair(s)`)
                    : tr("Tải bản ghi", "Upload Recording")}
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

      {/* MODAL KIỂM TRA TRÙNG LẶP MẪU GIỌNG NÓI (COSINE SIMILARITY) */}
      <Dialog
        open={showDuplicateVoiceModal}
        onOpenChange={setShowDuplicateVoiceModal}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle
              className={`flex items-center gap-2.5 text-base font-bold ${
                duplicateVoicePairs.length > 0
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-blue-600 dark:text-blue-400"
              }`}
            >
              <div
                className={`flex size-9 items-center justify-center rounded-xl border ${
                  duplicateVoicePairs.length > 0
                    ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                    : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                }`}
              >
                <Mic className="size-4.5" />
              </div>
              {duplicateVoicePairs.length > 0
                ? tr(
                    "Phát hiện trùng lặp mẫu giọng nói giữa các tài khoản",
                    "Duplicate Voice Profiles Detected Across Accounts"
                  )
                : tr(
                    "Kiểm tra độ tương đồng mẫu giọng (Cosine Similarity)",
                    "Voice Profile Cosine Similarity Check"
                  )}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
              {tr(
                `Hệ thống tự động so sánh vector đặc trưng âm thanh (embedding) giữa toàn bộ ${availableParticipants.length} thành viên (${pairwiseVoiceComparisons.length} cặp đối chiếu) bằng công thức Cosine Similarity. Các cặp có độ tương đồng ≥ ${(DUPLICATE_VOICE_SIMILARITY_THRESHOLD * 100).toFixed(0)}% được đánh dấu là trùng mẫu giọng.`,
                `The system compares voice embedding vectors across all ${availableParticipants.length} participants (${pairwiseVoiceComparisons.length} pairs) using Cosine Similarity. Pairs with similarity ≥ ${(DUPLICATE_VOICE_SIMILARITY_THRESHOLD * 100).toFixed(0)}% are flagged as duplicate voice profiles.`
              )}
            </DialogDescription>
          </DialogHeader>

          {/* Thanh tổng quan các thành viên tham gia & bộ lọc khi có nhiều thành viên */}
          {availableParticipants.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <div className="flex flex-wrap items-center gap-1.5 p-2.5 rounded-xl bg-muted/30 border border-border/70">
                <span className="text-[11px] font-bold text-muted-foreground mr-1">
                  {tr("Thành viên", "Participants")} ({availableParticipants.length}):
                </span>
                {participantVoiceItems.map(({ participant, vector }) => (
                  <span
                    key={participant.id}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                      vector
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
                    }`}
                  >
                    <span className="truncate max-w-[120px]">{participant.name}</span>
                    {!vector && (
                      <span className="text-[9px] opacity-80">
                        ({tr("Chưa có vector", "No vector")})
                      </span>
                    )}
                  </span>
                ))}
              </div>

              {pairwiseVoiceComparisons.length > 3 && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                  <div className="relative flex-1">
                    <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={similaritySearch}
                      onChange={(e) => setSimilaritySearch(e.target.value)}
                      placeholder={tr("Lọc cặp so sánh theo tên hoặc email...", "Filter pairs by name or email...")}
                      className="w-full pl-8 pr-3 py-1.5 bg-muted/20 border border-border/80 rounded-xl text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSimilarityFilter("all")}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        similarityFilter === "all"
                          ? "bg-blue-600 text-white border-blue-600"
                          : "bg-muted/30 text-muted-foreground border-border/70 hover:text-foreground"
                      }`}
                    >
                      {tr("Tất cả", "All")} ({pairwiseVoiceComparisons.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimilarityFilter("duplicate")}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        similarityFilter === "duplicate"
                          ? "bg-rose-600 text-white border-rose-600"
                          : "bg-muted/30 text-muted-foreground border-border/70 hover:text-foreground"
                      }`}
                    >
                      {tr("Trùng giọng", "Duplicates")} (
                      {pairwiseVoiceComparisons.filter((p) => p.isDuplicate).length})
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2.5 py-1 max-h-80 overflow-y-auto custom-scrollbar pr-1">
            {filteredModalPairs.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground border border-dashed border-border/80 rounded-xl">
                {pairwiseVoiceComparisons.length === 0
                  ? tr(
                      "Cần ít nhất 2 thành viên trong cuộc họp để so sánh mẫu giọng.",
                      "Need at least 2 participants in the meeting to compare voice profiles."
                    )
                  : tr(
                      "Không có cặp thành viên nào khớp với bộ lọc hiện tại.",
                      "No participant pairs match the current filter."
                    )}
              </div>
            ) : (
              filteredModalPairs.map((pair) => {
                const percent = (pair.similarity * 100).toFixed(2);
                return (
                  <div
                    key={`${pair.participantA.id}-${pair.participantB.id}`}
                    className={`p-3 rounded-xl border transition-all ${
                      pair.isDuplicate
                        ? "border-rose-300/80 dark:border-rose-800/70 bg-rose-50/60 dark:bg-rose-950/25"
                        : !pair.hasBothVectors
                        ? "border-amber-200/80 dark:border-amber-900/50 bg-amber-50/30 dark:bg-amber-950/15"
                        : "border-border/70 bg-muted/20"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <Avatar className="size-7 shrink-0">
                          <AvatarFallback
                            className={`text-[10px] font-bold ${getAvatarBg(
                              pair.participantA.name
                            )}`}
                          >
                            {pair.participantA.name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-foreground truncate">
                            {pair.participantA.name}
                          </p>
                          <p className="text-[10px] text-muted-foreground truncate">
                            {pair.participantA.email || getMeetingRoleDisplayName(pair.participantA.role)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-center px-2 shrink-0">
                        {pair.hasBothVectors ? (
                          <>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-mono border ${
                                pair.isDuplicate
                                  ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30"
                                  : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                              }`}
                            >
                              {percent}%
                            </span>
                            <span className="text-[9px] text-muted-foreground mt-0.5">
                              {pair.isDuplicate
                                ? tr("Trùng giọng", "Duplicate")
                                : tr("Khác biệt", "Distinct")}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                              N/A
                            </span>
                            <span className="text-[9px] text-amber-700 dark:text-amber-400 mt-0.5">
                              {tr("Thiếu mẫu giọng", "Missing voice")}
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-2 min-w-0 flex-1 text-right">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-foreground truncate">
                            {pair.participantB.name}
                          </p>
                          <p className="text-[10px] text-muted-foreground truncate">
                            {pair.participantB.email || getMeetingRoleDisplayName(pair.participantB.role)}
                          </p>
                        </div>
                        <Avatar className="size-7 shrink-0">
                          <AvatarFallback
                            className={`text-[10px] font-bold ${getAvatarBg(
                              pair.participantB.name
                            )}`}
                          >
                            {pair.participantB.name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2 pt-2 border-t border-border/40">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowDuplicateVoiceModal(false)}
              className="text-xs font-semibold rounded-xl"
            >
              {tr("Đóng", "Close")}
            </Button>
            {duplicateVoicePairs.length > 0 && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-tour-id="step1-add-guest-btn"
                  onClick={() => {
                    setShowDuplicateVoiceModal(false);
                    if (
                      canUpload &&
                      formData.audioFile?.file &&
                      formData.selectedParticipantIds.length > 0 &&
                      missingVoiceParticipants.length === 0
                    ) {
                      onStartAnalysis();
                    }
                  }}
                  className="text-xs font-semibold rounded-xl border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  {tr("Vẫn tiếp tục tải lên", "Proceed Anyway")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleDeselectDuplicateVoiceUsers}
                  className="text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white gap-1.5 shadow-xs"
                >
                  <UserX className="size-3.5" />
                  {tr("Bỏ chọn tài khoản bị trùng giọng", "Deselect Duplicate Account(s)")}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {meetingId && (
        <>
          <GuestMeetingFormModal
            open={isGuestModalOpen}
            onOpenChange={(open) => {
              setIsGuestModalOpen(open);
              if (!open) setEditingGuest(null);
            }}
            guest={editingGuest}
            defaultMeetingInformationId={meetingId}
          />
          <GuestMeetingDetailModal
            guest={detailGuest}
            open={isGuestDetailOpen}
            onOpenChange={setIsGuestDetailOpen}
            onEditClick={
              isUserSecretary
                ? (guest) => {
                    setEditingGuest(guest);
                    setIsGuestModalOpen(true);
                  }
                : undefined
            }
            onDeleteClick={
              isUserSecretary
                ? (guest) => setDeletingGuest(guest)
                : undefined
            }
          />
          <GuestMeetingDeleteModal
            guest={deletingGuest}
            open={Boolean(deletingGuest)}
            onOpenChange={(open) => {
              if (!open) setDeletingGuest(null);
            }}
            isDeleting={deleteGuestMutation.isPending}
            onConfirm={(guest) => deleteGuestMutation.mutate(guest.id)}
          />
        </>
      )}
    </div>
  );
};

