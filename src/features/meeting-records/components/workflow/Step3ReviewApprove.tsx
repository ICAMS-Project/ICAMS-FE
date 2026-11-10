import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  FileDown,
  Mail,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Search,
  Check,
  Loader2,
  FileText,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  FileEdit,
  Clock,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/shared/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { meetingMinuteService } from "@/features/meeting-minutes/services";

import { MeetingAudioPlayer } from "../MeetingAudioPlayer";

import {
  useTranscripts,
  useUpdateTranscript,
} from "@/features/transcripts/hooks/useTranscripts";
import {
  useAudioSegments,
  useAudioSegmentsByUpload,
} from "@/features/audio-segments/hooks/useAudioSegments";
import type { AudioSegment } from "@/features/audio-segments/types";
import type { ParticipantItem } from "./Step1Upload";
import { useVoiceSamples } from "@/features/voice-samples/hooks/useVoiceSamples";
import { useAudioUploadsByMeeting } from "@/features/audio-uploads/hooks/useAudioUploads";
import {
  useMeetingMinutes,
  useMyMeetingMinutes,
  useMeetingMinuteDetail,
  useUpdateMeetingMinute,
} from "@/features/meeting-minutes/hooks/useMeetingMinutes";
import type { UpdateMeetingMinuteDto } from "@/features/meeting-minutes/types";
import {
  MeetingRevisionsCard,
  CreateRevisionModal,
} from "@/features/request-revisions";
import { useAuthStore } from "@/features/auth/store";
import { useMeetingRecordUsers } from "@/features/meeting-records/hooks";
import { isSecretary, isManager, isSystemAdmin } from "@/shared/utils/role";
import { useTranslation } from "@/shared/i18n";
import { exportMeetingMinutesToPdf } from "../../utils/exportPdf";

export interface ActionItem {
  id: string;
  task: string;
  assigneeName: string;
  dueDate: string;
  completed: boolean;
}

export interface MeetingMinutesData {
  executiveSummary: string;
  keyDiscussions: string[];
  keyDecisions: string[];
  actionItems: ActionItem[];
  isApproved: boolean;
  approvedBy?: string;
  approvedAt?: string;
}

const splitPoints = (text?: unknown): string[] => {
  if (!text) return [];
  if (Array.isArray(text)) {
    return text
      .map((item) => String(item ?? "").trim())
      .filter((s) => s.length > 0 && s.toLowerCase() !== "chưa xác định");
  }
  if (typeof text !== "string") return [];
  const cleaned = text.replace(/^"|"$/g, "").trim();
  if (!cleaned || cleaned.toLowerCase() === "chưa xác định") return [];
  if (cleaned.includes("\n")) {
    return cleaned
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }
  const sentences = cleaned
    .split(/(?<=[.;])\s+(?=[A-ZÀ-Ỹ0-9])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return sentences.length > 0 ? sentences : [cleaned];
};

const parseMinuteData = (
  currentMinute: unknown,
  participants: ParticipantItem[],
  tr?: (vi: string, en: string) => string
): MeetingMinutesData => {
  const _tr = tr || ((vi: string) => vi);
  if (!currentMinute || typeof currentMinute !== "object") {
    return {
      executiveSummary: _tr(
        "Chưa có bản thảo biên bản cuộc họp nào cho cuộc họp này. Vui lòng hoàn thành phân tích AI ở Bước 2 để tạo biên bản tự động.",
        "No draft meeting minutes available for this meeting yet. Please complete AI Analysis in Step 2 to generate minutes automatically."
      ),
      keyDiscussions: [],
      keyDecisions: [],
      actionItems: [],
      isApproved: false,
    };
  }

  const m = currentMinute as Record<string, unknown>;
  const decisions = splitPoints(m.keyDecisions ?? m.key_decisions);
  const discussions = splitPoints(m.conclusions ?? m.keyDiscussions ?? m.key_discussions);

  const rawActionItems = (m.actionItems || m.action_items || []) as unknown[];
  let mappedActions: ActionItem[] = [];

  if (Array.isArray(rawActionItems) && rawActionItems.length > 0) {
    mappedActions = rawActionItems.map((itemUnknown: unknown, idx: number) => {
      const item = (itemUnknown && typeof itemUnknown === "object" ? itemUnknown : {}) as Record<string, unknown>;
      return {
        id: String(item.id || `act-${idx}`),
        task: String(item.description || item.task || ""),
        assigneeName: String(item.personResponsible || item.assigneeName || (participants[0]?.name ?? _tr("Thành viên cuộc họp", "Meeting Participant"))),
        dueDate: item.deadline
          ? new Date(String(item.deadline)).toLocaleDateString("vi-VN")
          : String(item.dueDate || _tr("Chưa xác định", "TBD")),
        completed: item.status === "completed" || Boolean(item.completed),
      };
    });
  }

  const isApproved = m.status === "approved" || m.status === "completed" || Boolean(m.isApproved);
  const approvedBy =
    typeof m.approvedBy === "string" && m.approvedBy
      ? m.approvedBy
      : isApproved
      ? _tr("Quản lý cuộc họp (Manager)", "Meeting Manager")
      : undefined;
  const approvedAt = m.approvedAt
    ? new Date(String(m.approvedAt)).toLocaleString("vi-VN")
    : isApproved && m.updatedAt
    ? new Date(String(m.updatedAt)).toLocaleString("vi-VN")
    : undefined;

  const rawSummary = String(m.summary || m.executiveSummary || m.content || "").trim();

  return {
    executiveSummary:
      rawSummary ||
      _tr("Chưa có nội dung tóm tắt cho biên bản cuộc họp này.", "No executive summary available for these meeting minutes yet."),
    keyDiscussions: discussions,
    keyDecisions: decisions,
    actionItems: mappedActions,
    isApproved,
    approvedBy,
    approvedAt,
  };
};

interface Step3ReviewApproveProps {
  meetingId?: string;
  meetingMinuteId?: string;
  meetingTitle: string;
  audioFileName?: string;
  workspaceName?: string;
  audioUrl?: string | null;
  durationSeconds?: number;
  audioUploadId?: string;
  participants?: ParticipantItem[];
  userMeetingRole?: string | null;
  isSecretary?: boolean;
  isManager?: boolean;
}

export const Step3ReviewApprove: React.FC<Step3ReviewApproveProps> = ({
  meetingId,
  meetingMinuteId,
  meetingTitle = "Biên bản cuộc họp",
  audioFileName = "reviewNhomLan1.wav",
  workspaceName,
  audioUrl,
  durationSeconds = 2545,
  audioUploadId,
  participants = [],
  userMeetingRole: propUserMeetingRole,
  isSecretary: propIsSecretary,
  isManager: propIsManager,
}) => {
  const { tr } = useTranslation();
  const currentUserId = useAuthStore((s) => s.userId || s.user?.id);
  const currentUserSystemRole = useAuthStore((s) => s.role);
  const { data: meetingUsersData } = useMeetingRecordUsers(meetingId || "");

  const currentUserMeetingMember = React.useMemo(() => {
    if (!currentUserId || !meetingUsersData?.meetingUsers) return null;
    return meetingUsersData.meetingUsers.find(
      (m: any) => String(m.userId) === String(currentUserId)
    );
  }, [currentUserId, meetingUsersData]);

  const effectiveRole = propUserMeetingRole ?? currentUserMeetingMember?.meetingRole ?? null;
  const isUserSecretary = propIsSecretary ?? isSecretary(effectiveRole);
  const isUserManager =
    propIsManager !== undefined
      ? propIsManager
      : !isUserSecretary && (isManager(effectiveRole) || isSystemAdmin(currentUserSystemRole));
  const canEditMinutes = isUserSecretary || isUserManager || !effectiveRole;

  const meetingManagers = React.useMemo(() => {
    const members = meetingUsersData?.meetingUsers || [];
    const mgrList = members.filter((m: any) => isManager(m.meetingRole));
    if (mgrList.length > 0) {
      return mgrList.map((s: any) => ({
        id: String(s.userId || s.user?.id),
        fullName: s.user?.fullName,
        email: s.user?.email,
      }));
    }
    const nonSecList = members.filter((m: any) => !isSecretary(m.meetingRole));
    if (nonSecList.length > 0) {
      return nonSecList.map((m: any) => ({
        id: String(m.userId || m.user?.id),
        fullName: m.user?.fullName,
        email: m.user?.email,
      }));
    }
    return [];
  }, [meetingUsersData]);

  const { data: apiTranscripts, isLoading: isLoadingTranscripts } = useTranscripts();
  const updateTranscriptMutation = useUpdateTranscript();
  const { data: allSegments, isLoading: isLoadingAllSegments } = useAudioSegments();
  const { data: meetingUploads } = useAudioUploadsByMeeting(meetingId);
  const { data: voiceSamples } = useVoiceSamples();
  const {
    data: allMeetingMinutes,
    isLoading: isLoadingAllMinutes,
    refetch: refetchAllMinutes,
  } = useMeetingMinutes();
  const {
    data: myMeetingMinutes,
    isLoading: isLoadingMyMinutes,
    refetch: refetchMyMinutes,
  } = useMyMeetingMinutes();

  const combinedMeetingMinutes = React.useMemo(() => {
    const map = new Map<string, NonNullable<typeof allMeetingMinutes>[number]>();
    if (Array.isArray(allMeetingMinutes)) {
      allMeetingMinutes.forEach((m) => {
        if (m?.id !== undefined) map.set(String(m.id), m);
      });
    }
    if (Array.isArray(myMeetingMinutes)) {
      myMeetingMinutes.forEach((m) => {
        if (m?.id !== undefined) map.set(String(m.id), m);
      });
    }
    return Array.from(map.values());
  }, [allMeetingMinutes, myMeetingMinutes]);

  const validMeetingUploadIds = React.useMemo(() => {
    const set = new Set<string>();
    if (audioUploadId) {
      set.add(String(audioUploadId).trim().toLowerCase());
    }
    if (Array.isArray(meetingUploads)) {
      meetingUploads.forEach((u) => {
        if (u?.id) set.add(String(u.id).trim().toLowerCase());
      });
    }
    const targetMeetingId = String(meetingId || "").trim().toLowerCase();
    if (targetMeetingId && combinedMeetingMinutes.length > 0) {
      combinedMeetingMinutes.forEach((m) => {
        const mRec = m as unknown as Record<string, unknown>;
        const mAudioObj = m.audioUpload as unknown as Record<string, unknown> | undefined;
        const mMeetingObj = (m.meeting || mRec.meetingRecord || mAudioObj?.meeting) as
          | { id?: string | number }
          | undefined;
        const mMeetingId = String(
          m.meetingId ||
            mRec.meeting_id ||
            mRec.meetingRecordId ||
            mMeetingObj?.id ||
            mAudioObj?.meetingId ||
            mAudioObj?.meeting_id ||
            ""
        )
          .trim()
          .toLowerCase();
        const mUploadId = String(
          m.audioUploadId || m.audioUpload?.id || mRec.audio_upload_id || ""
        )
          .trim()
          .toLowerCase();
        if (mMeetingId === targetMeetingId && mUploadId) {
          set.add(mUploadId);
        }
      });
    }
    return set;
  }, [audioUploadId, meetingUploads, meetingId, combinedMeetingMinutes]);

  const [searchParams, setSearchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState<
    "minutes" | "audio_transcript" | "participants" | "overview"
  >(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "transcripts" || tabParam === "audio_transcript") {
      return "audio_transcript";
    }
    return "minutes";
  });

  React.useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "transcripts" || tabParam === "audio_transcript") {
      setActiveTab("audio_transcript");
    } else if (tabParam === "minutes" || tabParam === "revisions") {
      setActiveTab("minutes");
    }
  }, [searchParams]);

  // Dedicated audio player for playing only the specific clicked utterance/segment
  const snippetAudioRef = React.useRef<HTMLAudioElement | null>(null);
  const [playingSnippet, setPlayingSnippet] = useState<{
    id: string;
    startTime: number;
    endTime: number;
  } | null>(null);

  const handlePlaySnippet = (utt: {
    id: string;
    startTime?: number;
    endTime?: number;
    segmentUrl?: string;
  }) => {
    const audio = snippetAudioRef.current;
    if (!audio) return;

    // Toggle pause if clicking the one currently playing
    if (playingSnippet && playingSnippet.id === utt.id) {
      audio.pause();
      setPlayingSnippet(null);
      return;
    }

    const soundUrl = utt.segmentUrl || audioUrl;
    if (!soundUrl) {
      toast.error("Không tìm thấy tệp âm thanh của đoạn này!");
      return;
    }

    // Pause any other playing audio in the page so they don't overlap
    document.querySelectorAll("audio").forEach((a) => {
      if (a !== audio && !a.paused) {
        a.pause();
      }
    });

    const start = typeof utt.startTime === "number" ? Math.max(0, utt.startTime) : 0;
    const end =
      typeof utt.endTime === "number" && utt.endTime > start
        ? utt.endTime
        : start + 4;

    if (audio.src !== soundUrl) {
      audio.src = soundUrl;
    }

    // If dedicated segment file, it starts at 0. If whole meeting file, start at snippet startTime
    if (utt.segmentUrl) {
      audio.currentTime = 0;
    } else {
      audio.currentTime = start;
    }

    setPlayingSnippet({
      id: utt.id,
      startTime: start,
      endTime: end,
    });

    audio
      .play()
      .then(() => {
        // Snippet started
      })
      .catch((err) => {
        console.warn("Snippet play error:", err);
        setPlayingSnippet(null);
      });
  };

  // Pause snippet player on unmount or tab switch
  React.useEffect(() => {
    const audio = snippetAudioRef.current;
    return () => {
      if (audio) {
        audio.pause();
        setPlayingSnippet(null);
      }
    };
  }, [activeTab]);

  // Minutes State
  const [minutes, setMinutes] = useState<MeetingMinutesData>({
    executiveSummary: tr("Đang tải tóm tắt biên bản cuộc họp từ hệ thống AI...", "Loading meeting minutes summary from AI system..."),
    keyDiscussions: [],
    keyDecisions: [],
    actionItems: [],
    isApproved: false,
  });

  // Selected meeting minute ID (allow user to switch if multiple exist for this meeting)
  const [selectedMinuteId, setSelectedMinuteId] = useState<string>(() => {
    return searchParams.get("minuteId") || searchParams.get("minute") || meetingMinuteId || "";
  });

  // Strictly filter minutes belonging to THIS meeting record
  const currentMeetingMinutes = React.useMemo(() => {
    if (combinedMeetingMinutes.length === 0) return [];
    const targetMeetingId = String(meetingId || "").trim().toLowerCase();
    const targetAudioUploadId = String(audioUploadId || "").trim().toLowerCase();

    const matched = combinedMeetingMinutes.filter((m) => {
      const mRec = m as unknown as Record<string, unknown>;
      const mAudioObj = m.audioUpload as unknown as Record<string, unknown> | undefined;
      const mMeetingObj = (m.meeting || mRec.meetingRecord || mAudioObj?.meeting) as
        | { id?: string | number }
        | undefined;

      const mMeetingId = String(
        m.meetingId ||
          mRec.meeting_id ||
          mRec.meetingRecordId ||
          mMeetingObj?.id ||
          mAudioObj?.meetingId ||
          mAudioObj?.meeting_id ||
          ""
      )
        .trim()
        .toLowerCase();

      const mAudioUploadId = String(
        m.audioUploadId || m.audioUpload?.id || mRec.audio_upload_id || ""
      )
        .trim()
        .toLowerCase();

      if (targetMeetingId && mMeetingId && mMeetingId === targetMeetingId) return true;
      if (targetAudioUploadId && mAudioUploadId && mAudioUploadId === targetAudioUploadId) return true;
      if (mAudioUploadId && validMeetingUploadIds.has(mAudioUploadId)) return true;
      return false;
    });

    // Sort: prioritize matching targetAudioUploadId first, then version desc, then generatedAt/createdAt desc
    return [...matched].sort((a, b) => {
      const aRec = a as unknown as Record<string, unknown>;
      const bRec = b as unknown as Record<string, unknown>;
      const aUploadId = String(a.audioUploadId || a.audioUpload?.id || aRec.audio_upload_id || "")
        .trim()
        .toLowerCase();
      const bUploadId = String(b.audioUploadId || b.audioUpload?.id || bRec.audio_upload_id || "")
        .trim()
        .toLowerCase();

      if (targetAudioUploadId) {
        const aMatch = aUploadId === targetAudioUploadId ? 1 : 0;
        const bMatch = bUploadId === targetAudioUploadId ? 1 : 0;
        if (aMatch !== bMatch) return bMatch - aMatch;
      }

      const vA = Number(a.version || 0);
      const vB = Number(b.version || 0);
      if (vA !== vB) return vB - vA;

      const tA = new Date(
        String(a.generatedAt || aRec.createdAt || aRec.updatedAt || 0)
      ).getTime();
      const tB = new Date(
        String(b.generatedAt || bRec.createdAt || bRec.updatedAt || 0)
      ).getTime();
      if (!isNaN(tA) && !isNaN(tB) && tA !== tB) return tB - tA;
      return 0;
    });
  }, [combinedMeetingMinutes, meetingId, audioUploadId, validMeetingUploadIds]);

  // Determine best matching minute from currentMeetingMinutes ONLY
  const defaultMinute = React.useMemo(() => {
    if (currentMeetingMinutes.length === 0) {
      if (meetingMinuteId && combinedMeetingMinutes.length > 0) {
        const found = combinedMeetingMinutes.find(
          (m) => String(m.id).trim() === meetingMinuteId.trim()
        );
        if (found) return found;
      }
      return null;
    }
    if (selectedMinuteId) {
      const match = currentMeetingMinutes.find(
        (m) => String(m.id).trim() === selectedMinuteId.trim()
      );
      if (match) return match;
    }
    if (meetingMinuteId) {
      const match = currentMeetingMinutes.find(
        (m) => String(m.id).trim() === meetingMinuteId.trim()
      );
      if (match) return match;
    }
    return currentMeetingMinutes[0];
  }, [currentMeetingMinutes, combinedMeetingMinutes, selectedMinuteId, meetingMinuteId]);

  const initialMinuteId =
    selectedMinuteId ||
    (defaultMinute?.id ? String(defaultMinute.id) : "") ||
    (meetingMinuteId ? String(meetingMinuteId) : "");

  // Fetch full minute details from GET /meeting-minutes/{id} (exactly as executed in Swagger)
  const { data: detailMinute, isLoading: isLoadingDetailMinute } =
    useMeetingMinuteDetail(initialMinuteId);

  const currentMinute = detailMinute || defaultMinute;
  const activeMinuteId = initialMinuteId || (currentMinute?.id ? String(currentMinute.id) : "");

  // Resolve the active audioUploadId for this meeting record
  const effectiveAudioUploadId = React.useMemo(() => {
    if (audioUploadId && String(audioUploadId).trim()) {
      return String(audioUploadId).trim();
    }
    const minRec = currentMinute as unknown as Record<string, unknown> | undefined;
    const minUploadId =
      currentMinute?.audioUploadId ||
      currentMinute?.audioUpload?.id ||
      minRec?.audio_upload_id;
    if (minUploadId && String(minUploadId).trim()) {
      return String(minUploadId).trim();
    }
    if (Array.isArray(meetingUploads) && meetingUploads.length > 0 && meetingUploads[0]?.id) {
      return String(meetingUploads[0].id).trim();
    }
    return "";
  }, [audioUploadId, currentMinute, meetingUploads]);

  const { data: uploadSegments } = useAudioSegmentsByUpload(effectiveAudioUploadId);

  const queryClient = useQueryClient();
  const [isGeneratingMinutes, setIsGeneratingMinutes] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [isPollingForMinutes, setIsPollingForMinutes] = useState(() => {
    return searchParams.get("generating") === "true";
  });

  const refetchAllMinutesRef = React.useRef(refetchAllMinutes);
  refetchAllMinutesRef.current = refetchAllMinutes;
  const refetchMyMinutesRef = React.useRef(refetchMyMinutes);
  refetchMyMinutesRef.current = refetchMyMinutes;

  const handleGenerateMinutesInStep3 = async () => {
    const uploadIdToUse = effectiveAudioUploadId;
    if (!uploadIdToUse && !meetingId) {
      toast.error(
        tr(
          "Không tìm thấy thông tin cuộc họp hoặc bản ghi âm để tạo biên bản!",
          "No meeting info or audio recording found to generate minutes!"
        )
      );
      return;
    }

    setIsGeneratingMinutes(true);
    setGenerationProgress(15);
    try {
      // Gọi đúng API theo Swagger Image 3: POST /meeting-minutes/summary (kèm meetingRecordId và audioUploadId)
      const result = await meetingMinuteService.summaryWithSSE({
        meetingRecordId: meetingId,
        audioUploadId: uploadIdToUse,
        onProgress: (p) => {
          setGenerationProgress(Math.max(15, Math.min(100, Math.round(p))));
        },
      });

      await Promise.allSettled([
        refetchAllMinutes(),
        refetchMyMinutes(),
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
        setIsPollingForMinutes(true);
      } else {
        toast.success(
          tr("Đã tạo biên bản cuộc họp thành công!", "Meeting minutes generated successfully!")
        );
      }
    } catch (err: unknown) {
      console.warn("SSE summary failed, attempting REST fallback:", err);
      try {
        await meetingMinuteService.summary({
          meetingRecordId: meetingId,
          audioUploadId: uploadIdToUse,
          sse: false,
        });
        await Promise.allSettled([
          refetchAllMinutes(),
          refetchMyMinutes(),
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES }),
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES_MY }),
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_RECORDS }),
        ]);
        toast.info(
          tr(
            "Đã gửi yêu cầu tạo biên bản đến hệ thống AI. Hệ thống đang tự động kiểm tra cho đến khi hoàn tất!",
            "Minutes generation request sent to AI. System is monitoring until completed!"
          )
        );
        setIsPollingForMinutes(true);
      } catch (fallbackErr: unknown) {
        const errorObj = fallbackErr as { message?: string } | undefined;
        toast.error(
          errorObj?.message ||
            tr("Tạo biên bản thất bại, vui lòng thử lại!", "Failed to generate minutes, please try again!")
        );
      }
    } finally {
      setIsGeneratingMinutes(false);
      setGenerationProgress(0);
    }
  };

  const isLoadingMinutes = isLoadingAllMinutes && isLoadingMyMinutes;

  React.useEffect(() => {
    if (currentMinute) {
      setMinutes(parseMinuteData(currentMinute, participants, tr));
    } else if (!isLoadingMinutes && !isLoadingDetailMinute) {
      setMinutes(parseMinuteData(null, participants, tr));
    }
  }, [currentMinute, isLoadingMinutes, isLoadingDetailMinute, participants, tr]);

  const hasFoundMinute = Boolean(currentMinute) || currentMeetingMinutes.length > 0;

  // Dừng polling ngay lập tức khi đã nhận được biên bản từ DB
  React.useEffect(() => {
    if (hasFoundMinute && isPollingForMinutes) {
      setIsPollingForMinutes(false);
      const newParams = new URLSearchParams(searchParams);
      if (newParams.has("generating")) {
        newParams.delete("generating");
        setSearchParams(newParams, { replace: true });
      }
      toast.success(
        tr("Đã nhận diện biên bản cuộc họp từ hệ thống AI!", "Meeting minutes loaded from AI system!")
      );
    }
  }, [hasFoundMinute, isPollingForMinutes, searchParams, setSearchParams, tr]);

  // Polling liên tục khi đang chờ AI tạo biên bản, tự động dừng ngay khi biên bản xuất hiện trong DB
  React.useEffect(() => {
    if (!isPollingForMinutes || hasFoundMinute) return;

    let isRequesting = false;
    const interval = setInterval(async () => {
      if (isRequesting) return;
      isRequesting = true;
      try {
        await Promise.allSettled([
          refetchAllMinutesRef.current(),
          refetchMyMinutesRef.current(),
        ]);
      } finally {
        isRequesting = false;
      }
    }, 4500);

    return () => clearInterval(interval);
  }, [isPollingForMinutes, hasFoundMinute]);

  // Audio Player State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(45);
  const duration = 2892; // ~48 mins
  const [volume, setVolume] = useState(80);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [transcriptSearch, setTranscriptSearch] = useState("");
  const [editingUtteranceId, setEditingUtteranceId] = useState<string | null>(null);
  const [editingUtteranceText, setEditingUtteranceText] = useState<string>("");
  const [localTranscriptOverrides, setLocalTranscriptOverrides] = useState<Record<string, string>>({});

  const handleStartEditUtterance = (utt: { id: string; text: string }) => {
    setEditingUtteranceId(utt.id);
    setEditingUtteranceText(utt.text);
  };

  const handleSaveEditUtterance = async (utt: {
    id: string;
    transcriptId?: string;
    audioSegmentId?: string;
    audioUploadId?: string;
    segmentId?: string;
  }) => {
    const trimmed = editingUtteranceText.trim();
    if (!trimmed) {
      toast.warning("Nội dung lời thoại không được để trống!");
      return;
    }

    const targetTranscriptId = utt.transcriptId || utt.id;
    const targetSegmentId = String(utt.audioSegmentId || utt.segmentId || "");
    const targetUploadId = String(utt.audioUploadId || effectiveAudioUploadId || audioUploadId || "");

    try {
      await updateTranscriptMutation.mutateAsync({
        id: targetTranscriptId,
        payload: {
          transcriptText: trimmed,
          audioSegmentId: targetSegmentId,
          audioUploadId: targetUploadId,
        },
      });
      setLocalTranscriptOverrides((prev) => ({
        ...prev,
        [utt.id]: trimmed,
      }));
      setEditingUtteranceId(null);
      setEditingUtteranceText("");
      toast.success("Cập nhật nội dung transcript thành công!");
    } catch (err: any) {
      console.error("Lỗi cập nhật transcript:", err);
      toast.error(
        err?.response?.data?.message ||
          "Không thể cập nhật nội dung transcript. Vui lòng thử lại!"
      );
    }
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Mutation to persist meeting minute changes via PATCH /meeting-minutes/{id} (Image 3)
  const updateMinuteMutation = useUpdateMeetingMinute();

  // Central function to persist minute changes directly to backend using PATCH /meeting-minutes/{id} (Image 3)
  const saveMinuteToBackend = async (
    partialUpdates?: {
      executiveSummary?: string;
      keyDiscussions?: string[];
      keyDecisions?: string[];
      actionItems?: ActionItem[];
    },
    overrideStatus?: string
  ): Promise<boolean> => {
    const targetId = activeMinuteId || (currentMinute?.id ? String(currentMinute.id) : "");
    if (!targetId) {
      toast.warning("Chưa xác định ID biên bản cuộc họp để lưu xuống cơ sở dữ liệu!");
      return false;
    }

    const nextSummary =
      partialUpdates?.executiveSummary !== undefined
        ? partialUpdates.executiveSummary
        : minutes.executiveSummary;
    const nextDiscussions =
      partialUpdates?.keyDiscussions !== undefined
        ? partialUpdates.keyDiscussions
        : minutes.keyDiscussions;
    const nextDecisions =
      partialUpdates?.keyDecisions !== undefined
        ? partialUpdates.keyDecisions
        : minutes.keyDecisions;
    const nextActions =
      partialUpdates?.actionItems !== undefined
        ? partialUpdates.actionItems
        : minutes.actionItems;
    const nextStatus =
      overrideStatus || (minutes.isApproved ? "approved" : "active");

    const payload: UpdateMeetingMinuteDto = {
      title: currentMinute?.title || meetingTitle || "Biên bản cuộc họp",
      summary: nextSummary,
      conclusions: nextDiscussions.join("\n"),
      keyDecisions: nextDecisions.join("\n"),
      status: nextStatus,
      participants:
        typeof currentMinute?.participants === "string"
          ? currentMinute.participants
          : participants.map((p) => p.name).join(", "),
      audioUploadId:
        currentMinute?.audioUploadId ||
        (effectiveAudioUploadId ? String(effectiveAudioUploadId) : undefined),
      meetingId: currentMinute?.meetingId || (meetingId ? String(meetingId) : undefined),
      version: currentMinute?.version || 1,
    };

    if (nextActions && nextActions.length > 0) {
      payload.actionItems = nextActions.map((act) => ({
        id: String(act.id).startsWith("act-") ? undefined : act.id,
        description: act.task,
        personResponsible: act.assigneeName,
        deadline: act.dueDate,
        status: act.completed ? "completed" : "pending",
      })) as any;
    }

    try {
      await updateMinuteMutation.mutateAsync({
        id: targetId,
        data: payload,
      });
      return true;
    } catch (err: any) {
      // If 400 Bad Request happens because actionItems is not in backend DTO, retry with Swagger Image 3 schema
      if (err?.response?.status === 400 && payload.actionItems) {
        try {
          const fallbackPayload = { ...payload };
          delete fallbackPayload.actionItems;
          await updateMinuteMutation.mutateAsync({
            id: targetId,
            data: fallbackPayload,
          });
          return true;
        } catch (fallbackErr) {
          console.error("Lỗi lưu biên bản (fallback):", fallbackErr);
          toast.error("Không thể lưu biên bản xuống hệ thống!");
          return false;
        }
      }
      console.error("Lỗi lưu biên bản:", err);
      toast.error("Không thể lưu biên bản xuống hệ thống!");
      return false;
    }
  };

  // Approval Handlers: Only Manager / Admin can approve
  const handleApprove = async () => {
    try {
      const ok = await saveMinuteToBackend(undefined, "approved");
      if (ok) {
        setMinutes((prev) => ({
          ...prev,
          isApproved: true,
          approvedBy: "Quản lý cuộc họp (Manager)",
          approvedAt: new Date().toLocaleString("vi-VN"),
        }));
        toast.success("Phê duyệt biên bản cuộc họp thành công!");
      }
    } catch (err) {
      console.error("Lỗi phê duyệt:", err);
      toast.error("Không thể phê duyệt biên bản cuộc họp!");
    }
  };

  const [isRevisionModalOpen, setIsRevisionModalOpen] = useState(false);

  const handleRequestRevision = () => {
    setIsRevisionModalOpen(true);
  };

  // PDF Export State & Handler
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const handleExportPdf = async () => {
    try {
      setIsExportingPdf(true);
      toast.info("Đang xử lý và tạo tệp PDF biên bản cuộc họp...");
      const secretaryPerson = (participants || []).find((p) =>
        p && typeof p.role === "string" && (p.role.toLowerCase().includes("thư ký") || p.role.toLowerCase().includes("secretary"))
      );

      await exportMeetingMinutesToPdf({
        meetingTitle,
        workspaceName,
        minutes,
        participants,
        approvedBy: minutes.approvedBy,
        approvedAt: minutes.approvedAt,
        secretaryName: secretaryPerson?.name,
      });
      toast.success("Đã xuất và tải tệp PDF biên bản cuộc họp thành công!");
    } catch (err: any) {
      console.error("Lỗi xuất PDF:", err);
      toast.error(`Có lỗi xảy ra khi tạo tệp PDF: ${err?.message || "Vui lòng thử lại!"}`);
    } finally {
      setIsExportingPdf(false);
    }
  };

  // 1. Executive Summary inline editing
  const [isEditingSummary, setIsEditingSummary] = useState(false);
  const [editSummaryText, setEditSummaryText] = useState("");

  const handleSaveSummary = async () => {
    const newSummary = editSummaryText.trim();
    setMinutes((prev) => ({
      ...prev,
      executiveSummary: newSummary,
    }));
    setIsEditingSummary(false);
    await saveMinuteToBackend({ executiveSummary: newSummary });
  };

  // 2. Key Discussions inline editing & adding
  const [isAddingDiscussion, setIsAddingDiscussion] = useState(false);
  const [newDiscussionText, setNewDiscussionText] = useState("");
  const [editingDiscussionIndex, setEditingDiscussionIndex] = useState<number | null>(null);
  const [editingDiscussionText, setEditingDiscussionText] = useState("");

  const handleStartAddDiscussion = () => {
    setIsAddingDiscussion(true);
    setNewDiscussionText("");
  };

  const handleSaveNewDiscussion = async () => {
    if (!newDiscussionText.trim()) {
      toast.warning("Vui lòng nhập nội dung ý kiến thảo luận!");
      return;
    }
    const newDiscussions = [...minutes.keyDiscussions, newDiscussionText.trim()];
    setMinutes((prev) => ({
      ...prev,
      keyDiscussions: newDiscussions,
    }));
    setNewDiscussionText("");
    setIsAddingDiscussion(false);
    await saveMinuteToBackend({ keyDiscussions: newDiscussions });
  };

  const handleStartEditDiscussion = (index: number, currentText: string) => {
    setEditingDiscussionIndex(index);
    setEditingDiscussionText(currentText);
  };

  const handleSaveEditDiscussion = async (index: number) => {
    if (!editingDiscussionText.trim()) {
      toast.warning("Nội dung không được để trống!");
      return;
    }
    const newDiscussions = minutes.keyDiscussions.map((d, i) =>
      i === index ? editingDiscussionText.trim() : d
    );
    setMinutes((prev) => ({
      ...prev,
      keyDiscussions: newDiscussions,
    }));
    setEditingDiscussionIndex(null);
    await saveMinuteToBackend({ keyDiscussions: newDiscussions });
  };

  const handleDeleteDiscussion = async (index: number) => {
    const newDiscussions = minutes.keyDiscussions.filter((_, i) => i !== index);
    setMinutes((prev) => ({
      ...prev,
      keyDiscussions: newDiscussions,
    }));
    await saveMinuteToBackend({ keyDiscussions: newDiscussions });
  };

  // 3. Key Decisions inline editing & adding
  const [isAddingDecision, setIsAddingDecision] = useState(false);
  const [newDecisionText, setNewDecisionText] = useState("");
  const [editingDecisionIndex, setEditingDecisionIndex] = useState<number | null>(null);
  const [editingDecisionText, setEditingDecisionText] = useState("");

  const handleStartAddDecision = () => {
    setIsAddingDecision(true);
    setNewDecisionText("");
  };

  const handleSaveNewDecision = async () => {
    if (!newDecisionText.trim()) {
      toast.warning("Vui lòng nhập nội dung quyết định!");
      return;
    }
    const newDecisions = [...minutes.keyDecisions, newDecisionText.trim()];
    setMinutes((prev) => ({
      ...prev,
      keyDecisions: newDecisions,
    }));
    setNewDecisionText("");
    setIsAddingDecision(false);
    await saveMinuteToBackend({ keyDecisions: newDecisions });
  };

  const handleStartEditDecision = (index: number, currentText: string) => {
    setEditingDecisionIndex(index);
    setEditingDecisionText(currentText);
  };

  const handleSaveEditDecision = async (index: number) => {
    if (!editingDecisionText.trim()) {
      toast.warning("Nội dung quyết định không được để trống!");
      return;
    }
    const newDecisions = minutes.keyDecisions.map((d, i) =>
      i === index ? editingDecisionText.trim() : d
    );
    setMinutes((prev) => ({
      ...prev,
      keyDecisions: newDecisions,
    }));
    setEditingDecisionIndex(null);
    await saveMinuteToBackend({ keyDecisions: newDecisions });
  };

  const handleDeleteDecision = async (index: number) => {
    const newDecisions = minutes.keyDecisions.filter((_, i) => i !== index);
    setMinutes((prev) => ({
      ...prev,
      keyDecisions: newDecisions,
    }));
    await saveMinuteToBackend({ keyDecisions: newDecisions });
  };

  // 4. Action Items inline editing & adding
  const [isAddingAction, setIsAddingAction] = useState(false);
  const [newAction, setNewAction] = useState({
    task: "",
    assigneeName: "",
    dueDate: "",
    completed: false,
  });

  const [editingActionId, setEditingActionId] = useState<string | null>(null);
  const [editActionData, setEditActionData] = useState<ActionItem | null>(null);

  const handleStartAddActionItem = () => {
    setIsAddingAction(true);
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 7);
    const dueFormatted = targetDate.toLocaleDateString("vi-VN");
    setNewAction({
      task: "",
      assigneeName: participants[0]?.name || "Thành viên cuộc họp",
      dueDate: dueFormatted,
      completed: false,
    });
  };

  const handleSaveNewAction = async () => {
    if (!newAction.task.trim()) {
      toast.warning("Vui lòng nhập tên việc cần làm / nhiệm vụ!");
      return;
    }
    const newActions = [
      ...minutes.actionItems,
      {
        id: `act-${Date.now()}`,
        task: newAction.task.trim(),
        assigneeName: newAction.assigneeName || participants[0]?.name || "Thành viên cuộc họp",
        dueDate: newAction.dueDate || new Date().toLocaleDateString("vi-VN"),
        completed: newAction.completed,
      },
    ];
    setMinutes((prev) => ({
      ...prev,
      actionItems: newActions,
    }));
    setIsAddingAction(false);
    await saveMinuteToBackend({ actionItems: newActions });
  };

  const handleStartEditAction = (item: ActionItem) => {
    setEditingActionId(item.id);
    setEditActionData({ ...item });
  };

  const handleSaveEditAction = async () => {
    if (!editActionData) return;
    if (!editActionData.task.trim()) {
      toast.warning("Tên nhiệm vụ không được để trống!");
      return;
    }
    const newActions = minutes.actionItems.map((act) =>
      act.id === editActionData.id ? editActionData : act
    );
    setMinutes((prev) => ({
      ...prev,
      actionItems: newActions,
    }));
    setEditingActionId(null);
    setEditActionData(null);
    await saveMinuteToBackend({ actionItems: newActions });
  };

  const handleDeleteAction = async (id: string) => {
    const newActions = minutes.actionItems.filter((act) => act.id !== id);
    setMinutes((prev) => ({
      ...prev,
      actionItems: newActions,
    }));
    await saveMinuteToBackend({ actionItems: newActions });
  };

  const toggleActionItem = async (id: string) => {
    const newActions = minutes.actionItems.map((act) =>
      act.id === id ? { ...act, completed: !act.completed } : act
    );
    setMinutes((prev) => ({
      ...prev,
      actionItems: newActions,
    }));
    await saveMinuteToBackend({ actionItems: newActions });
  };

  const handleSaveAllMinutes = async () => {
    await saveMinuteToBackend();
  };

  // Map segments STRICTLY for this meeting's audioUploadId (never fallback to allSegments of other meetings)
  const meetingSegments = React.useMemo<AudioSegment[]>(() => {
    if (uploadSegments && Array.isArray(uploadSegments) && uploadSegments.length > 0) {
      return [...uploadSegments].sort(
        (a, b) => Number(a.startTime || 0) - Number(b.startTime || 0)
      );
    }
    if (allSegments && Array.isArray(allSegments)) {
      const targetUploadId = String(effectiveAudioUploadId || "").trim().toLowerCase();
      if (targetUploadId) {
        const filtered = allSegments.filter((s) => {
          const sRec = s as unknown as Record<string, unknown>;
          const sUploadObj = sRec.audioUpload as { id?: string | number } | undefined;
          const sUploadId = String(
            s.audioUploadId || sRec.audio_upload_id || sUploadObj?.id || ""
          )
            .trim()
            .toLowerCase();
          return sUploadId === targetUploadId;
        });
        return [...filtered].sort(
          (a, b) => Number(a.startTime || 0) - Number(b.startTime || 0)
        );
      }
      if (validMeetingUploadIds.size > 0) {
        const filtered = allSegments.filter((s) => {
          const sRec = s as unknown as Record<string, unknown>;
          const sUploadObj = sRec.audioUpload as { id?: string | number } | undefined;
          const sUploadId = String(
            s.audioUploadId || sRec.audio_upload_id || sUploadObj?.id || ""
          )
            .trim()
            .toLowerCase();
          return Boolean(sUploadId && validMeetingUploadIds.has(sUploadId));
        });
        return [...filtered].sort(
          (a, b) => Number(a.startTime || 0) - Number(b.startTime || 0)
        );
      }
    }
    return [];
  }, [uploadSegments, allSegments, effectiveAudioUploadId, validMeetingUploadIds]);

  // Map audio segment by id (lowercased) ONLY from meetingSegments belonging to THIS meeting
  const segmentMap = React.useMemo(() => {
    const map = new Map<string, AudioSegment>();
    if (meetingSegments && Array.isArray(meetingSegments)) {
      meetingSegments.forEach((s) => {
        if (s.id) {
          map.set(String(s.id).trim().toLowerCase(), s);
        }
      });
    }
    return map;
  }, [meetingSegments]);

  // Map real transcripts from GET /transcripts strictly matching current meeting's audioUploadId or meetingSegments
  const meetingTranscripts = React.useMemo(() => {
    if (!apiTranscripts || !Array.isArray(apiTranscripts) || apiTranscripts.length === 0) {
      return [];
    }
    const targetUploadId = String(effectiveAudioUploadId || "").trim().toLowerCase();
    if (!targetUploadId && validMeetingUploadIds.size === 0 && segmentMap.size === 0) {
      return [];
    }

    const filtered = apiTranscripts.filter((t) => {
      const tRec = t as unknown as Record<string, unknown>;
      const tAudioUpload = t.audioUpload as { id?: string | number } | undefined;
      const tAudioSeg = (t.audioSegment || tRec.segment) as
        | { id?: string | number; audioUploadId?: string | number; audio_upload_id?: string | number }
        | undefined;

      const tUploadId = String(
        t.audioUploadId ||
          tRec.audio_upload_id ||
          tAudioUpload?.id ||
          tAudioSeg?.audioUploadId ||
          tAudioSeg?.audio_upload_id ||
          ""
      )
        .trim()
        .toLowerCase();

      const segId = String(
        t.audioSegmentId || tRec.audio_segment_id || tAudioSeg?.id || ""
      )
        .trim()
        .toLowerCase();

      // If we have a specific targetUploadId for the newly uploaded/selected recording:
      if (targetUploadId) {
        if (tUploadId) {
          return tUploadId === targetUploadId;
        }
        if (segId && segmentMap.has(segId)) {
          return true;
        }
        return false;
      }

      // Fallback if targetUploadId is empty: check validMeetingUploadIds or segmentMap of this meeting
      if (tUploadId && validMeetingUploadIds.has(tUploadId)) return true;
      if (!tUploadId && segId && segmentMap.has(segId)) return true;
      return false;
    });

    // Sort chronologically by audio segment startTime ascending, then createdAt ascending
    return [...filtered].sort((a, b) => {
      const aRec = a as unknown as Record<string, unknown>;
      const bRec = b as unknown as Record<string, unknown>;
      const aSegId = String(
        a.audioSegmentId || aRec.audio_segment_id || (a.audioSegment as { id?: string } | undefined)?.id || ""
      )
        .trim()
        .toLowerCase();
      const bSegId = String(
        b.audioSegmentId || bRec.audio_segment_id || (b.audioSegment as { id?: string } | undefined)?.id || ""
      )
        .trim()
        .toLowerCase();

      const segA = aSegId ? segmentMap.get(aSegId) : undefined;
      const segB = bSegId ? segmentMap.get(bSegId) : undefined;

      const stA = segA?.startTime !== undefined ? Number(segA.startTime) : NaN;
      const stB = segB?.startTime !== undefined ? Number(segB.startTime) : NaN;
      if (!isNaN(stA) && !isNaN(stB) && stA !== stB) {
        return stA - stB;
      }

      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (timeA !== timeB) return timeA - timeB;
      return 0;
    });
  }, [apiTranscripts, effectiveAudioUploadId, validMeetingUploadIds, segmentMap]);

  // Utterances combining transcripts and audio-segments speaker profile
  const activeUtterances = React.useMemo(() => {
    if (meetingTranscripts.length > 0) {
      return meetingTranscripts.map((t, idx) => {
        const segId = String(t.audioSegmentId || "").trim().toLowerCase();
        const seg = segId ? segmentMap.get(segId) : undefined;

        let speakerName: string;
        let isUnknown = false;

        // Extract speaker from audio-segment person
        if (seg?.person && seg.person.trim()) {
          if (seg.person.trim().toLowerCase() === "unknown") {
            speakerName = tr("Người nói (Chưa nhận diện)", "Speaker (Unidentified)");
            isUnknown = true;
          } else {
            speakerName = seg.person.trim();
          }
        } else if (t.person && String(t.person).trim().toLowerCase() !== "unknown") {
          speakerName = String(t.person).trim();
        } else if (t.speaker) {
          speakerName =
            typeof t.speaker === "string"
              ? t.speaker
              : (t.speaker as { fullName?: string }).fullName || tr("Người phát biểu", "Speaker");
        } else {
          speakerName = segId
            ? `${tr("Đoạn phát biểu", "Segment")} (${segId.slice(0, 8)})`
            : `${tr("Người phát biểu", "Speaker")} #${idx + 1}`;
        }

        // Confidence score percentage
        let confidencePercent: string | undefined = undefined;
        if (seg?.confidenceScore !== undefined && seg?.confidenceScore !== null) {
          const rawScore = Number(seg.confidenceScore);
          if (!isNaN(rawScore) && rawScore > 0) {
            const pct = rawScore <= 1 ? rawScore * 100 : rawScore;
            confidencePercent = pct.toFixed(1);
          }
        }

        // Audio timestamps (start / end in seconds)
        const startTime = seg?.startTime !== undefined ? Number(seg.startTime) : undefined;
        const endTime = seg?.endTime !== undefined ? Number(seg.endTime) : undefined;

        let timelineStr = "";
        if (startTime !== undefined && !isNaN(startTime)) {
          if (endTime !== undefined && !isNaN(endTime)) {
            timelineStr = `${formatSeconds(startTime)} - ${formatSeconds(endTime)}`;
          } else {
            timelineStr = formatSeconds(startTime);
          }
        }

        const createdAtStr = t.createdAt
          ? new Date(t.createdAt).toLocaleTimeString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })
          : `Đoạn #${idx + 1}`;

        const segmentUrl = seg?.url || (seg?.segmentStorageObject as { url?: string } | undefined)?.url || undefined;

        const uttId = String(t.id || idx);
        return {
          id: uttId,
          transcriptId: t.id ? String(t.id) : undefined,
          audioSegmentId: t.audioSegmentId
            ? String(t.audioSegmentId)
            : seg?.id
            ? String(seg.id)
            : undefined,
          audioUploadId: t.audioUploadId
            ? String(t.audioUploadId)
            : effectiveAudioUploadId
            ? String(effectiveAudioUploadId)
            : undefined,
          speaker: speakerName,
          isUnknown,
          confidencePercent,
          timeline: timelineStr,
          startTime,
          endTime,
          segmentUrl,
          time: createdAtStr,
          text:
            localTranscriptOverrides[uttId] !== undefined
              ? localTranscriptOverrides[uttId]
              : t.transcriptText || "",
          segmentId: segId || undefined,
        };
      });
    }

    return [];
  }, [meetingTranscripts, segmentMap, effectiveAudioUploadId, localTranscriptOverrides]);

  // Aggregate speaker statistics from audio-segments
  interface SpeakerStat {
    person: string;
    segmentCount: number;
    totalDurationSeconds: number;
    scores: number[];
    avgConfidence: number;
    maxConfidence: number;
  }

  const speakerStats = React.useMemo(() => {
    const map = new Map<string, SpeakerStat>();
    meetingSegments.forEach((seg) => {
      const rawPerson = (seg.person || "Unknown").trim();
      const personKey = rawPerson.toLowerCase();
      if (!map.has(personKey)) {
        map.set(personKey, {
          person: rawPerson,
          segmentCount: 0,
          totalDurationSeconds: 0,
          scores: [],
          avgConfidence: 0,
          maxConfidence: 0,
        });
      }
      const stat = map.get(personKey)!;
      stat.segmentCount += 1;
      const st = Number(seg.startTime || 0);
      const et = Number(seg.endTime || 0);
      if (et > st) stat.totalDurationSeconds += et - st;
      const score = Number(seg.confidenceScore || 0);
      if (!isNaN(score) && score > 0) {
        stat.scores.push(score <= 1 ? score * 100 : score);
      }
    });

    map.forEach((stat) => {
      if (stat.scores.length > 0) {
        stat.avgConfidence =
          stat.scores.reduce((a, b) => a + b, 0) / stat.scores.length;
        stat.maxConfidence = Math.max(...stat.scores);
      }
    });

    return map;
  }, [meetingSegments]);

  // Dynamic participant cards linking meeting participants with recognized voice profiles
  const participantCards = React.useMemo(() => {
    const matchedPersonKeys = new Set<string>();

    // 1. Process members in participants prop
    const list = participants.map((p) => {
      const pNameLower = p.name.trim().toLowerCase();
      const pEmailLower = (p.email || "").trim().toLowerCase();

      // Find speakerStat that matches participant name or email
      let matchedStat: SpeakerStat | undefined;
      for (const [key, stat] of speakerStats.entries()) {
        if (key === "unknown") continue;
        if (
          key === pNameLower ||
          pNameLower.includes(key) ||
          key.includes(pNameLower) ||
          (pEmailLower && pEmailLower.includes(key))
        ) {
          matchedStat = stat;
          matchedPersonKeys.add(key);
          break;
        }
      }

      // Check if participant has registered voice profile sample
      const hasVoiceSample = voiceSamples?.some((s: any) => {
        if (s.sampleStatus?.toLowerCase() === "deleted") return false;
        const sUserId = s.userId ? String(s.userId).trim() : "";
        const sSpeakerId = s.speakerId ? String(s.speakerId).trim() : "";
        const pId = String(p.id).trim();
        const sEmail = (s.user?.email || s.speaker?.email || "").trim().toLowerCase();
        return (
          sUserId === pId ||
          sSpeakerId === pId ||
          (pEmailLower && sEmail === pEmailLower)
        );
      });

      const voiceMatched = Boolean(matchedStat && matchedStat.segmentCount > 0);
      const similarityStr =
        matchedStat && matchedStat.segmentCount > 0
          ? `${(matchedStat.avgConfidence > 0 ? matchedStat.avgConfidence : 95.0).toFixed(1)}%`
          : hasVoiceSample
          ? tr("Chưa phát biểu trong cuộc họp", "No speech in meeting")
          : tr("Chưa có mẫu giọng nói", "No voice sample");

      return {
        id: p.id,
        name: p.name,
        role: p.role || tr("Thành viên cuộc họp", "Meeting Participant"),
        email: p.email,
        avatarUrl: p.avatarUrl,
        voiceMatched,
        hasVoiceSample,
        similarity: similarityStr,
        segmentCount: matchedStat?.segmentCount || 0,
        speakingDuration: matchedStat
          ? formatSeconds(matchedStat.totalDurationSeconds)
          : undefined,
        isFromRoster: true,
        isUnknown: false,
      };
    });

    // 2. Add recognized speakers from audio-segments that were not in participants roster
    speakerStats.forEach((stat, key) => {
      if (key === "unknown" || matchedPersonKeys.has(key)) return;
      list.push({
        id: `recognized-${key}`,
        name: stat.person,
        role: tr("Diễn giả nhận diện qua Voice Profile", "Speaker identified via Voice Profile"),
        email: undefined,
        avatarUrl: undefined,
        voiceMatched: true,
        hasVoiceSample: true,
        similarity: `${(stat.avgConfidence > 0 ? stat.avgConfidence : 95.0).toFixed(1)}%`,
        segmentCount: stat.segmentCount,
        speakingDuration: formatSeconds(stat.totalDurationSeconds),
        isFromRoster: false,
        isUnknown: false,
      });
    });

    // 3. Add Unknown speaker card if there are unassigned segments
    const unknownStat = speakerStats.get("unknown");
    if (unknownStat && unknownStat.segmentCount > 0) {
      list.push({
        id: "recognized-unknown",
        name: tr("Người nói chưa định danh (Unknown)", "Unidentified Speaker (Unknown)"),
        role: tr(`${unknownStat.segmentCount} đoạn phát biểu chưa gán được hồ sơ giọng`, `${unknownStat.segmentCount} utterance(s) without matched voice profile`),
        email: undefined,
        avatarUrl: undefined,
        voiceMatched: false,
        hasVoiceSample: false,
        similarity:
          unknownStat.avgConfidence > 0
            ? `${unknownStat.avgConfidence.toFixed(1)}% (${tr("Thấp", "Low")})`
            : tr("Dưới ngưỡng", "Below threshold"),
        segmentCount: unknownStat.segmentCount,
        speakingDuration: formatSeconds(unknownStat.totalDurationSeconds),
        isFromRoster: false,
        isUnknown: true,
      });
    }

    // Fallback if list is empty
    if (list.length === 0) {
      return [
        {
          id: "default-1",
          name: tr("Chưa có danh sách người tham gia", "No participants listed yet"),
          role: tr("Vui lòng thêm thành viên cuộc họp ở Bước 1", "Please add meeting participants in Step 1"),
          email: undefined,
          avatarUrl: undefined,
          voiceMatched: false,
          hasVoiceSample: false,
          similarity: "0%",
          segmentCount: 0,
          speakingDuration: undefined,
          isFromRoster: false,
          isUnknown: false,
        },
      ];
    }

    return list;
  }, [participants, speakerStats, voiceSamples, tr]);

  const filteredUtterances = activeUtterances.filter(
    (u) =>
      u.text.toLowerCase().includes(transcriptSearch.toLowerCase()) ||
      u.speaker.toLowerCase().includes(transcriptSearch.toLowerCase()) ||
      (u.segmentId && u.segmentId.toLowerCase().includes(transcriptSearch.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* ================= TABS BAR (MATCHING IMAGE 4) ================= */}
      <div className="border-b border-border/80 flex items-center gap-2 overflow-x-auto">
        {(
          [
            { key: "minutes", label: tr("Biên Bản Họp", "Meeting Minutes") },
            { key: "audio_transcript", label: tr("Âm thanh và Nội Dung", "Audio & Transcript") },
            { key: "participants", label: tr("Người Tham Gia", "Participants") },
            { key: "overview", label: tr("Tổng Quan", "Overview") },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
              activeTab === tab.key
                ? "border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/20 dark:bg-blue-950/20"
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ================= TAB 1: BIÊN BẢN HỌP (MATCHING IMAGE 4) ================= */}
      {activeTab === "minutes" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Content (Left 8 Cols) */}
          <div className="lg:col-span-8 bg-card border border-border/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-7">
            {/* Header & Version Switcher */}
            <div className="border-b border-border/60 pb-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-foreground">
                    {currentMinute?.title || tr("Nội Dung Biên Bản Cuộc Họp", "Meeting Minutes Content")}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {isUserSecretary
                      ? tr("Bạn đang xem và chỉnh sửa biên bản với vai trò Thư ký cuộc họp.", "You are viewing and editing the minutes as Meeting Secretary.")
                      : isUserManager
                      ? tr("Bản thảo do Thư ký nộp. Quản lý thẩm định, phê duyệt hoặc yêu cầu chỉnh sửa.", "Draft submitted by Secretary. Manager can review, approve, or request revisions.")
                      : tr("Biên bản cuộc họp đang chờ Quản lý thẩm định & phê duyệt.", "Meeting minutes are pending Manager review & approval.")}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {canEditMinutes && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleGenerateMinutesInStep3}
                      disabled={isGeneratingMinutes || updateMinuteMutation.isPending}
                      size="sm"
                      className="h-8.5 px-3 text-xs font-semibold rounded-xl text-primary border-primary/30 hover:bg-primary/10 gap-1.5 cursor-pointer shrink-0"
                      title={tr("Tạo / Tạo lại biên bản bằng AI", "Generate / Regenerate minutes with AI")}
                    >
                      {isGeneratingMinutes ? (
                        <>
                          <Loader2 className="size-3.5 animate-spin" />
                          <span>{tr("Đang tạo...", "Generating...")} ({generationProgress}%)</span>
                        </>
                      ) : (
                        <>
                          <span>
                            {currentMinute
                              ? tr("Tạo Lại Bằng AI", "Regenerate with AI")
                              : tr("Tạo Biên Bản Bằng AI", "Generate Minutes with AI")}
                          </span>
                        </>
                      )}
                    </Button>
                  )}

                  {!minutes.isApproved && canEditMinutes && (
                    <Button
                      type="button"
                      onClick={handleSaveAllMinutes}
                      disabled={updateMinuteMutation.isPending || isGeneratingMinutes}
                      size="sm"
                      className="h-8.5 px-3.5 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-xs gap-1.5 cursor-pointer shrink-0"
                    >
                      {updateMinuteMutation.isPending ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Save className="size-3.5" />
                      )}
                      <span>{tr("Lưu Thay Đổi", "Save Changes")}</span>
                    </Button>
                  )}
                </div>
              </div>

              {currentMeetingMinutes && currentMeetingMinutes.length > 1 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-muted/20 border border-border/80 rounded-2xl p-3.5">
                  <div className="flex items-center gap-2">
                    <FileText className="size-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span className="text-xs font-semibold text-foreground">
                      {tr("Chọn biên bản cuộc họp:", "Select meeting minutes:")}
                    </span>
                  </div>
                  <select
                    value={activeMinuteId}
                    onChange={(e) => {
                      const newId = e.target.value;
                      setSelectedMinuteId(newId);
                      setSearchParams((prev) => {
                        const next = new URLSearchParams(prev);
                        next.set("minuteId", newId);
                        return next;
                      });
                    }}
                    className="text-xs font-semibold bg-card border border-border/80 rounded-xl px-3 py-1.5 text-foreground focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer shadow-xs max-w-full sm:max-w-md truncate"
                  >
                    {currentMeetingMinutes.map((m) => (
                      <option key={m.id} value={String(m.id)}>
                        {m.title || `${tr("Biên bản", "Minutes")} #${String(m.id).slice(0, 8)}`} (
                        {Array.isArray(m.actionItems) ? m.actionItems.length : 0} {tr("việc cần làm", "action items")})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Banner kêu gọi tạo biên bản bằng AI nếu cuộc họp chưa có biên bản */}
            {!currentMinute && (
              isPollingForMinutes || isGeneratingMinutes ? (
                <div className="py-10 px-6 text-center rounded-2xl border border-primary/40 bg-primary/5 space-y-4 animate-in fade-in duration-300">
                  <div className="size-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto shadow-xs">
                    <Loader2 className="size-7 text-primary animate-spin" />
                  </div>
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h4 className="text-base font-bold text-foreground">
                      {tr("AI Đang Xử Lý & Tổng Hợp Biên Bản Cuộc Họp", "AI Is Processing & Summarizing Minutes")}
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {tr(
                        "Mô hình AI đang tổng hợp nội dung cuộc họp trong nền. Hệ thống đang tự động theo dõi và sẽ hiển thị biên bản ngay khi có kết quả từ AI...",
                        "AI model is summarizing meeting content in background. The system is monitoring and will display the minutes as soon as AI completes..."
                      )}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-primary bg-primary/10 px-4 py-2 rounded-full">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                    </span>
                    <span>{tr("Đang đợi kết quả từ AI...", "Waiting for AI results...")}</span>
                  </div>
                </div>
              ) : (
                <div className="py-10 px-6 text-center rounded-2xl border border-dashed border-primary/40 bg-primary/5 space-y-4 animate-in fade-in duration-300">
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h4 className="text-base font-bold text-foreground">
                      {tr("Chưa Có Biên Bản Cuộc Họp", "No Meeting Minutes Yet")}
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {tr(
                        "Quá trình bóc tách nhận diện người nói đã hoàn tất. Bạn có thể nhấn nút bên dưới để AI tự động tổng hợp nội dung, quyết định và phân công nhiệm vụ vào biên bản cuộc họp.",
                        "Speaker diarization is complete. Click the button below to have AI automatically summarize discussions, extract key decisions, and assign action items."
                      )}
                    </p>
                  </div>
                  <Button
                    type="button"
                    onClick={handleGenerateMinutesInStep3}
                    disabled={isGeneratingMinutes}
                    className="h-11 px-6 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs sm:text-sm shadow-md inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>{tr("Tạo Biên Bản Cuộc Họp Bằng AI", "Generate Meeting Minutes with AI")}</span>
                  </Button>
                </div>
              )
            )}

            {/* 1. Tóm tắt nội dung chính */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono">
                  {tr("1. TÓM TẮT NỘI DUNG CHÍNH (EXECUTIVE SUMMARY)", "1. EXECUTIVE SUMMARY")}
                </h4>
                {!isEditingSummary && canEditMinutes && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingSummary(true);
                      setEditSummaryText(minutes.executiveSummary);
                    }}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Pencil className="size-3" />
                    <span>{tr("Sửa tóm tắt", "Edit summary")}</span>
                  </button>
                )}
              </div>
              {isEditingSummary ? (
                <div className="space-y-2 animate-in fade-in">
                  <textarea
                    value={editSummaryText}
                    onChange={(e) => setEditSummaryText(e.target.value)}
                    rows={4}
                    className="w-full bg-background border border-blue-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 rounded-2xl p-4 text-xs sm:text-sm text-foreground leading-relaxed"
                    autoFocus
                  />
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsEditingSummary(false)}
                      className="h-8 px-3 text-xs text-muted-foreground rounded-lg"
                    >
                      {tr("Hủy", "Cancel")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleSaveSummary}
                      className="h-8 px-3 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-lg gap-1.5"
                    >
                      <Check className="size-3.5" />
                      <span>{tr("Lưu tóm tắt", "Save summary")}</span>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="w-full bg-slate-50 dark:bg-muted/30 border border-border/80 rounded-2xl p-4 text-xs sm:text-sm text-foreground leading-relaxed">
                  {minutes.executiveSummary}
                </div>
              )}
            </div>

            {/* 2. Các điểm thảo luận trọng tâm */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono">
                  {tr("2. CÁC ĐIỂM THẢO LUẬN TRỌNG TÂM (KEY DISCUSSIONS)", "2. KEY DISCUSSIONS")}
                </h4>
                {!isAddingDiscussion && canEditMinutes && (
                  <button
                    type="button"
                    onClick={handleStartAddDiscussion}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="size-3" />
                    <span>{tr("Thêm ý kiến", "Add discussion")}</span>
                  </button>
                )}
              </div>

              <div className="space-y-2 pl-1">
                {minutes.keyDiscussions.map((point, index) => (
                  <div key={index} className="group flex items-start gap-2.5">
                    <span className="size-1.5 rounded-sm bg-blue-600 mt-2 shrink-0" />
                    {editingDiscussionIndex === index ? (
                      <div className="flex-1 flex items-center gap-2 animate-in fade-in">
                        <input
                          type="text"
                          value={editingDiscussionText}
                          onChange={(e) => setEditingDiscussionText(e.target.value)}
                          className="flex-1 bg-background text-xs px-2.5 py-1.5 rounded-xl border border-blue-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSaveEditDiscussion(index);
                            if (e.key === "Escape") setEditingDiscussionIndex(null);
                          }}
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleSaveEditDiscussion(index)}
                          className="h-7 px-2.5 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-lg gap-1 shrink-0"
                        >
                          <Check className="size-3" />
                          <span>{tr("Lưu", "Save")}</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingDiscussionIndex(null)}
                          className="h-7 px-2 text-xs text-muted-foreground hover:bg-muted rounded-lg shrink-0"
                        >
                          <X className="size-3" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex-1 flex items-start justify-between gap-2">
                        <p className="text-xs text-foreground leading-relaxed">
                          {point}
                        </p>
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            title={tr("Sửa ý kiến này", "Edit discussion")}
                            onClick={() => handleStartEditDiscussion(index, point)}
                            className="p-1 text-muted-foreground hover:text-blue-600 rounded-md hover:bg-muted cursor-pointer"
                          >
                            <Pencil className="size-3" />
                          </button>
                          <button
                            type="button"
                            title={tr("Xóa ý kiến này", "Delete discussion")}
                            onClick={() => handleDeleteDiscussion(index)}
                            className="p-1 text-muted-foreground hover:text-red-600 rounded-md hover:bg-muted cursor-pointer"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                {isAddingDiscussion && (
                  <div className="flex items-center gap-2 p-2 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-xl animate-in fade-in">
                    <span className="size-1.5 rounded-sm bg-blue-600 shrink-0" />
                    <input
                      type="text"
                      value={newDiscussionText}
                      onChange={(e) => setNewDiscussionText(e.target.value)}
                      placeholder={tr("Nhập nội dung ý kiến thảo luận mới...", "Enter new discussion point...")}
                      className="flex-1 bg-background text-xs px-2.5 py-1.5 rounded-lg border border-border focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSaveNewDiscussion();
                        if (e.key === "Escape") setIsAddingDiscussion(false);
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleSaveNewDiscussion}
                      className="h-7 px-2.5 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-lg gap-1 shrink-0"
                    >
                      <Check className="size-3" />
                      <span>{tr("Lưu", "Save")}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsAddingDiscussion(false)}
                      className="h-7 px-2 text-xs text-muted-foreground hover:bg-muted rounded-lg shrink-0"
                    >
                      <X className="size-3" />
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Các quyết định đã thông qua */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono">
                  {tr("3. CÁC QUYẾT ĐỊNH ĐÃ THÔNG QUA (KEY DECISIONS)", "3. KEY DECISIONS")}
                </h4>
                {!isAddingDecision && canEditMinutes && (
                  <button
                    type="button"
                    onClick={handleStartAddDecision}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="size-3" />
                    <span>{tr("Thêm quyết định", "Add decision")}</span>
                  </button>
                )}
              </div>

              <div className="space-y-2 pl-1">
                {minutes.keyDecisions.length === 0 && !isAddingDecision ? (
                  <p className="text-xs text-muted-foreground italic pl-1">
                    {tr("Chưa xác định quyết định chính thức nào trong cuộc họp này.", "No official decisions identified in this meeting yet.")}
                  </p>
                ) : (
                  minutes.keyDecisions.map((decision, index) => (
                    <div key={index} className="group flex items-start gap-2">
                      <Check className="size-3.5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0 stroke-[2.5]" />
                      {editingDecisionIndex === index ? (
                        <div className="flex-1 flex items-center gap-2 animate-in fade-in">
                          <input
                            type="text"
                            value={editingDecisionText}
                            onChange={(e) => setEditingDecisionText(e.target.value)}
                            className="flex-1 bg-background text-xs px-2.5 py-1.5 rounded-xl border border-emerald-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleSaveEditDecision(index);
                              if (e.key === "Escape") setEditingDecisionIndex(null);
                            }}
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleSaveEditDecision(index)}
                            className="h-7 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg gap-1 shrink-0"
                          >
                            <Check className="size-3" />
                            <span>{tr("Lưu", "Save")}</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingDecisionIndex(null)}
                            className="h-7 px-2 text-xs text-muted-foreground hover:bg-muted rounded-lg shrink-0"
                          >
                            <X className="size-3" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex-1 flex items-start justify-between gap-2">
                          <p className="text-xs text-foreground leading-relaxed">
                            {decision}
                          </p>
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              title={tr("Sửa quyết định này", "Edit decision")}
                              onClick={() => handleStartEditDecision(index, decision)}
                              className="p-1 text-muted-foreground hover:text-emerald-600 rounded-md hover:bg-muted cursor-pointer"
                            >
                              <Pencil className="size-3" />
                            </button>
                            <button
                              type="button"
                              title={tr("Xóa quyết định này", "Delete decision")}
                              onClick={() => handleDeleteDecision(index)}
                              className="p-1 text-muted-foreground hover:text-red-600 rounded-md hover:bg-muted cursor-pointer"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}

                {isAddingDecision && (
                  <div className="flex items-center gap-2 p-2 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-xl animate-in fade-in">
                    <Check className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 stroke-[2.5]" />
                    <input
                      type="text"
                      value={newDecisionText}
                      onChange={(e) => setNewDecisionText(e.target.value)}
                      placeholder={tr("Nhập nội dung quyết định mới đã thông qua...", "Enter new approved decision...")}
                      className="flex-1 bg-background text-xs px-2.5 py-1.5 rounded-lg border border-border focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSaveNewDecision();
                        if (e.key === "Escape") setIsAddingDecision(false);
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleSaveNewDecision}
                      className="h-7 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg gap-1 shrink-0"
                    >
                      <Check className="size-3" />
                      <span>{tr("Lưu", "Save")}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsAddingDecision(false)}
                      className="h-7 px-2 text-xs text-muted-foreground hover:bg-muted rounded-lg shrink-0"
                    >
                      <X className="size-3" />
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* 4. Kế hoạch hành động & nhiệm vụ */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono">
                  {tr("4. KẾ HOẠCH HÀNH ĐỘNG & NHIỆM VỤ (ACTION ITEMS)", "4. ACTION ITEMS")}
                </h4>
                {!isAddingAction && canEditMinutes && (
                  <button
                    type="button"
                    onClick={handleStartAddActionItem}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="size-3" />
                    <span>{tr("Thêm việc cần làm", "Add action item")}</span>
                  </button>
                )}
              </div>

              {/* Action Items Table */}
              <div className="border border-border/80 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 dark:bg-muted/40 border-b border-border/80 text-muted-foreground font-mono uppercase text-[11px]">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold w-12 text-center">
                        {tr("XONG", "DONE")}
                      </th>
                      <th className="py-2.5 px-3 font-semibold">{tr("NHIỆM VỤ", "TASK")}</th>
                      <th className="py-2.5 px-3 font-semibold">
                        {tr("NGƯỜI CHỊU TRÁCH NHIỆM", "ASSIGNEE")}
                      </th>
                      <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                        {tr("HẠN CHÓT", "DEADLINE")}
                      </th>
                      <th className="py-2.5 px-3 font-semibold w-20 text-right">
                        {tr("THAO TÁC", "ACTIONS")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {/* Inline Add Action Item Row */}
                    {isAddingAction && (
                      <tr className="bg-blue-50/60 dark:bg-blue-950/30 border-b border-blue-200 dark:border-blue-800 animate-in fade-in">
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={newAction.completed}
                            onChange={(e) =>
                              setNewAction((prev) => ({
                                ...prev,
                                completed: e.target.checked,
                              }))
                            }
                            className="size-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            placeholder={tr("Nhập tên việc cần làm / nhiệm vụ...", "Enter task description...")}
                            value={newAction.task}
                            onChange={(e) =>
                              setNewAction((prev) => ({
                                ...prev,
                                task: e.target.value,
                              }))
                            }
                            className="w-full text-xs px-2.5 py-1.5 bg-background border border-border focus:border-blue-500 rounded-lg focus:outline-hidden"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleSaveNewAction();
                              if (e.key === "Escape") setIsAddingAction(false);
                            }}
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <select
                            value={newAction.assigneeName}
                            onChange={(e) =>
                              setNewAction((prev) => ({
                                ...prev,
                                assigneeName: e.target.value,
                              }))
                            }
                            className="w-full text-xs px-2 py-1.5 bg-background border border-border focus:border-blue-500 rounded-lg focus:outline-hidden cursor-pointer"
                          >
                            {participants.length > 0 ? (
                              participants.map((p) => (
                                <option key={p.id} value={p.name}>
                                  {p.name} {p.role ? `(${p.role})` : ""}
                                </option>
                              ))
                            ) : (
                              <option value="Thành viên cuộc họp">{tr("Thành viên cuộc họp", "Meeting Participant")}</option>
                            )}
                          </select>
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            placeholder="dd/mm/yyyy"
                            value={newAction.dueDate}
                            onChange={(e) =>
                              setNewAction((prev) => ({
                                ...prev,
                                dueDate: e.target.value,
                              }))
                            }
                            className="w-28 text-xs font-mono px-2 py-1.5 bg-background border border-border focus:border-blue-500 rounded-lg focus:outline-hidden"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              size="sm"
                              onClick={handleSaveNewAction}
                              className="h-7 px-2.5 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-lg gap-1"
                            >
                              <Check className="size-3" />
                              <span>{tr("Lưu", "Save")}</span>
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setIsAddingAction(false)}
                              className="h-7 px-2 text-xs text-muted-foreground hover:bg-muted rounded-lg"
                            >
                              <X className="size-3" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )}

                    {minutes.actionItems.length === 0 && !isAddingAction ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 text-center text-xs text-muted-foreground"
                        >
                          {tr("Chưa có nhiệm vụ hành động nào được phân công. Bấm", "No action items assigned yet. Click")}{" "}
                          <span className="font-semibold text-blue-600 dark:text-blue-400">
                            {tr('"+ Thêm việc cần làm"', '"+ Add action item"')}
                          </span>{" "}
                          {tr("để giao nhiệm vụ mới.", "to assign a new task.")}
                        </td>
                      </tr>
                    ) : (
                      minutes.actionItems.map((item) => {
                        const isEditingThisRow = editingActionId === item.id;
                        return (
                          <tr
                            key={item.id}
                            className={`group hover:bg-muted/20 transition-colors ${
                              isEditingThisRow ? "bg-blue-50/40 dark:bg-blue-950/20" : ""
                            }`}
                          >
                            <td className="py-3 px-3 text-center">
                              <input
                                type="checkbox"
                                checked={isEditingThisRow ? editActionData?.completed : item.completed}
                                onChange={(e) => {
                                  if (isEditingThisRow && editActionData) {
                                    setEditActionData({
                                      ...editActionData,
                                      completed: e.target.checked,
                                    });
                                  } else {
                                    toggleActionItem(item.id);
                                  }
                                }}
                                className="size-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                              />
                            </td>

                            {isEditingThisRow && editActionData ? (
                              <>
                                <td className="py-2.5 px-3">
                                  <input
                                    type="text"
                                    value={editActionData.task}
                                    onChange={(e) =>
                                      setEditActionData({
                                        ...editActionData,
                                        task: e.target.value,
                                      })
                                    }
                                    className="w-full text-xs px-2 py-1 bg-background border border-blue-400 rounded-lg focus:outline-hidden"
                                    autoFocus
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") handleSaveEditAction();
                                      if (e.key === "Escape") setEditingActionId(null);
                                    }}
                                  />
                                </td>
                                <td className="py-2.5 px-3">
                                  <select
                                    value={editActionData.assigneeName}
                                    onChange={(e) =>
                                      setEditActionData({
                                        ...editActionData,
                                        assigneeName: e.target.value,
                                      })
                                    }
                                    className="w-full text-xs px-2 py-1 bg-background border border-blue-400 rounded-lg focus:outline-hidden"
                                  >
                                    {participants.length > 0 ? (
                                      participants.map((p) => (
                                        <option key={p.id} value={p.name}>
                                          {p.name} {p.role ? `(${p.role})` : ""}
                                        </option>
                                      ))
                                    ) : (
                                      <option value={editActionData.assigneeName}>
                                        {editActionData.assigneeName}
                                      </option>
                                    )}
                                  </select>
                                </td>
                                <td className="py-2.5 px-3">
                                  <input
                                    type="text"
                                    value={editActionData.dueDate}
                                    onChange={(e) =>
                                      setEditActionData({
                                        ...editActionData,
                                        dueDate: e.target.value,
                                      })
                                    }
                                    className="w-28 text-xs font-mono px-2 py-1 bg-background border border-blue-400 rounded-lg focus:outline-hidden"
                                  />
                                </td>
                                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                  <div className="flex items-center justify-end gap-1">
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={handleSaveEditAction}
                                      className="h-7 px-2 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                                    >
                                      <Check className="size-3" />
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => setEditingActionId(null)}
                                      className="h-7 px-2 text-xs text-muted-foreground hover:bg-muted rounded-lg"
                                    >
                                      <X className="size-3" />
                                    </Button>
                                  </div>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="py-3 px-3">
                                  <span
                                    className={`text-xs text-foreground ${
                                      item.completed
                                        ? "line-through text-muted-foreground"
                                        : ""
                                    }`}
                                  >
                                    {item.task}
                                  </span>
                                </td>
                                <td className="py-3 px-3 font-medium text-foreground whitespace-nowrap">
                                  {item.assigneeName}
                                </td>
                                <td className="py-3 px-3 font-mono text-muted-foreground whitespace-nowrap">
                                  {item.dueDate}
                                </td>
                                <td className="py-3 px-3 text-right whitespace-nowrap">
                                  <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-end gap-1">
                                    <button
                                      type="button"
                                      title={tr("Sửa nhiệm vụ này", "Edit task")}
                                      onClick={() => handleStartEditAction(item)}
                                      className="p-1 text-muted-foreground hover:text-blue-600 rounded-md hover:bg-muted cursor-pointer"
                                    >
                                      <Pencil className="size-3" />
                                    </button>
                                    <button
                                      type="button"
                                      title={tr("Xóa nhiệm vụ này", "Delete task")}
                                      onClick={() => handleDeleteAction(item.id)}
                                      className="p-1 text-muted-foreground hover:text-red-600 rounded-md hover:bg-muted cursor-pointer"
                                    >
                                      <Trash2 className="size-3" />
                                    </button>
                                  </div>
                                </td>
                              </>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Sidebar: Status & Approval Box (Right 4 Cols) */}
          <div className="lg:col-span-4 space-y-5">
            <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono flex items-center gap-2">
                {isUserSecretary && !minutes.isApproved ? (
                  <FileEdit className="size-4 text-purple-600" />
                ) : (
                  <ShieldCheck className="size-4 text-blue-600" />
                )}
                <span>
                  {minutes.isApproved
                    ? tr("TRẠNG THÁI THẨM ĐỊNH BIÊN BẢN", "MINUTES REVIEW STATUS")
                    : isUserSecretary
                    ? tr("BẢN THẢO BIÊN BẢN (THƯ KÝ)", "DRAFT MINUTES (SECRETARY)")
                    : tr("TRẠNG THÁI THẨM ĐỊNH BIÊN BẢN", "MINUTES REVIEW STATUS")}
                </span>
              </h4>

              {minutes.isApproved ? (
                /* Approved State */
                <div className="space-y-4 animate-in fade-in">
                  <div className="p-4 bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl space-y-2">
                    <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-400 font-bold text-xs">
                      <CheckCircle2 className="size-4 shrink-0" />
                      <span>{tr("ĐÃ ĐƯỢC PHÊ DUYỆT CHÍNH THỨC", "OFFICIALLY APPROVED")}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {tr("Phê duyệt bởi:", "Approved by:")}{" "}
                      <strong className="text-foreground">
                        {minutes.approvedBy}
                      </strong>
                    </p>
                    <p className="text-[10px] font-mono text-muted-foreground">
                      {tr("Thời gian:", "Time:")} {minutes.approvedAt}
                    </p>
                  </div>

                  <div className="space-y-2 pt-1">
                    <Button
                      type="button"
                      disabled={isExportingPdf}
                      onClick={handleExportPdf}
                      className="w-full h-10 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 text-white font-semibold text-xs rounded-xl shadow-xs gap-2 cursor-pointer"
                    >
                      {isExportingPdf ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <FileDown className="size-3.5" />
                      )}
                      <span>{isExportingPdf ? tr("Đang tạo tệp PDF...", "Generating PDF...") : tr("Xuất Tệp PDF Biên Bản", "Export Minutes as PDF")}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        toast.success(tr("Đã gửi email biên bản đến tất cả thành viên!", "Minutes emailed to all participants!"))
                      }
                      className="w-full h-10 text-xs font-semibold rounded-xl gap-2 cursor-pointer"
                    >
                      <Mail className="size-3.5 text-blue-600" />
                      <span>{tr("Gửi Email Cho Thành Viên", "Email to Participants")}</span>
                    </Button>
                  </div>
                </div>
              ) : isUserManager ? (
                /* Pending Approval State: ONLY for Manager role */
                <div className="p-4 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900 rounded-2xl space-y-3">
                  <div className="flex items-center gap-2 text-blue-800 dark:text-blue-300 font-bold text-xs">
                    <AlertCircle className="size-4 shrink-0 text-blue-600" />
                    <span>{tr("CHỜ QUẢN LÝ PHÊ DUYỆT", "PENDING MANAGER APPROVAL")}</span>
                  </div>

                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {tr(
                      "Vui lòng rà soát nội dung trước khi bấm phê duyệt để xuất bản tệp PDF và gửi email cho người tham gia.",
                      "Please review the content before approving to publish the PDF and email participants."
                    )}
                  </p>

                  <div className="space-y-2 pt-1">
                    <div className="flex items-center gap-2.5">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleRequestRevision}
                        className="flex-1 h-9 text-xs font-semibold rounded-xl bg-card hover:bg-muted/40 cursor-pointer"
                      >
                        {tr("Yêu cầu sửa đổi", "Request Revision")}
                      </Button>
                      <Button
                        type="button"
                        onClick={handleApprove}
                        className="flex-1 h-9 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-xs cursor-pointer"
                      >
                        {tr("Phê duyệt", "Approve")}
                      </Button>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSaveAllMinutes}
                      disabled={updateMinuteMutation.isPending}
                      className="w-full h-9 text-xs font-semibold rounded-xl bg-card hover:bg-muted/40 cursor-pointer gap-1.5 border-dashed border-blue-300 dark:border-blue-800 text-blue-600 dark:text-blue-400"
                    >
                      {updateMinuteMutation.isPending ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Save className="size-3.5" />
                      )}
                      <span>{tr("Lưu Thay Đổi Biên Bản", "Save Minutes Changes")}</span>
                    </Button>
                  </div>
                </div>
              ) : isUserSecretary ? (
                /* Secretary view: ONLY editing & save changes, NO approval buttons */
                <div className="p-4 bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200/70 dark:border-purple-900 rounded-2xl space-y-3">
                  <div className="flex items-center gap-2 text-purple-800 dark:text-purple-300 font-bold text-xs">
                    <FileText className="size-4 shrink-0 text-purple-600" />
                    <span>{tr("ĐANG CHỈNH SỬA BẢN THẢO", "EDITING DRAFT")}</span>
                  </div>

                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {tr(
                      "Thư ký là người trực tiếp biên soạn & hiệu chỉnh biên bản. Sau khi hoàn tất cập nhật các mục, hãy bấm lưu để chuyển Quản lý thẩm định và phê duyệt.",
                      "The Secretary drafts and edits the meeting minutes. After updating the sections, click save so the Manager can review and approve."
                    )}
                  </p>

                  <div className="space-y-2 pt-1">
                    <Button
                      type="button"
                      onClick={handleSaveAllMinutes}
                      disabled={updateMinuteMutation.isPending}
                      className="w-full h-9.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-xs gap-1.5 cursor-pointer"
                    >
                      {updateMinuteMutation.isPending ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Save className="size-3.5" />
                      )}
                      <span>{tr("Lưu Thay Đổi Biên Bản", "Save Minutes Changes")}</span>
                    </Button>
                  </div>
                </div>
              ) : (
                /* Participant view: Read-only status */
                <div className="p-4 bg-muted/40 border border-border/80 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2 text-muted-foreground font-bold text-xs">
                    <Clock className="size-4 shrink-0" />
                    <span>{tr("CHỜ QUẢN LÝ PHÊ DUYỆT", "PENDING MANAGER APPROVAL")}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {tr(
                      "Biên bản cuộc họp đang trong quá trình hoàn thiện bởi Thư ký và chờ Quản lý phê duyệt chính thức.",
                      "Meeting minutes are being finalized by the Secretary and awaiting official Manager approval."
                    )}
                  </p>
                </div>
              )}

              {/* Meeting Revisions Card */}
              {meetingId && (
                <div className="pt-2">
                  <MeetingRevisionsCard
                    meetingRecordId={meetingId}
                    meetingTitle={meetingTitle}
                    managers={meetingManagers}
                    canCreate={isUserSecretary || isUserManager}
                    onApproved={async () => {
                      setMinutes((prev) => ({
                        ...prev,
                        isApproved: true,
                        approvedBy: tr("Quản lý cuộc họp (Manager)", "Meeting Manager"),
                        approvedAt: new Date().toLocaleString("vi-VN"),
                      }));
                      await saveMinuteToBackend(undefined, "approved");
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: ÂM THANH VÀ NỘI DUNG ================= */}
      {activeTab === "audio_transcript" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Audio Player Card for Full Meeting Audio */}
          {audioUrl ? (
            <MeetingAudioPlayer
              src={audioUrl}
              title={audioFileName}
              duration={durationSeconds}
              variant="card"
            />
          ) : (
            <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
                <div>
                  <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                    <Volume2 className="size-4 text-blue-600" />
                    <span>{tr("Trình Phát Âm Thanh Cuộc Họp", "Meeting Audio Player")}</span>
                  </h3>
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">
                    {audioFileName} • 48.2 MB
                  </p>
                </div>

                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  {tr("Đã tải lên hoàn tất", "Upload complete")}
                </span>
              </div>

              {/* Progress Slider */}
              <div className="space-y-1.5">
                <input
                  type="range"
                  min={0}
                  max={duration}
                  value={currentTime}
                  onChange={(e) => setCurrentTime(Number(e.target.value))}
                  className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
                  <span className="font-bold text-blue-600">
                    {formatSeconds(currentTime)}
                  </span>
                  <span>{formatSeconds(duration)}</span>
                </div>
              </div>

              {/* Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setCurrentTime(Math.max(0, currentTime - 10))}
                    className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-xl transition-colors cursor-pointer"
                    title={tr("Lùi 10 giây", "Rewind 10s")}
                  >
                    <RotateCcw className="size-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="size-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-xs transition-all cursor-pointer"
                  >
                    {isPlaying ? (
                      <Pause className="size-5" />
                    ) : (
                      <Play className="size-5 ml-0.5" />
                    )}
                  </button>

                  <div className="flex items-center gap-1.5 pl-2">
                    <Volume2 className="size-4 text-muted-foreground" />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={volume}
                      onChange={(e) => setVolume(Number(e.target.value))}
                      className="w-20 sm:w-28 h-1 bg-muted rounded-lg cursor-pointer accent-blue-600"
                    />
                  </div>
                </div>

                {/* Speed buttons */}
                <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-xl text-xs font-semibold">
                  {[1, 1.25, 1.5, 2].map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setPlaybackSpeed(spd)}
                      className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                        playbackSpeed === spd
                          ? "bg-card text-blue-600 shadow-2xs font-bold"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Dedicated Hidden Audio Element for Isolated Snippet Playback */}
          <audio
            ref={snippetAudioRef}
            onTimeUpdate={() => {
              if (!playingSnippet || !snippetAudioRef.current) return;
              const cur = snippetAudioRef.current.currentTime;
              // If playing full meeting audio sliced by start/end, auto-pause as soon as it reaches endTime
              if (
                !snippetAudioRef.current.src.includes("temp_seg_") &&
                cur >= playingSnippet.endTime
              ) {
                snippetAudioRef.current.pause();
                setPlayingSnippet(null);
              }
            }}
            onEnded={() => {
              setPlayingSnippet(null);
            }}
            onError={() => {
              setPlayingSnippet(null);
            }}
          />

          {/* Transcript List */}
          <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
              <div>
                <h4 className="text-sm font-bold text-foreground">
                  {tr("Nội Dung Hội Thoại & Nhận Diện Người Nói", "Conversation Transcript & Speaker Identification")}
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {tr(
                    "Người nói và timeline được tự động trích xuất từ dữ liệu phân đoạn âm thanh (Audio Segments) và hồ sơ giọng.",
                    "Speakers and timeline are automatically extracted from audio segments and voice profiles."
                  )}
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={transcriptSearch}
                  onChange={(e) => setTranscriptSearch(e.target.value)}
                  placeholder={tr("Tìm kiếm lời thoại, người nói...", "Search transcript, speaker...")}
                  className="w-full pl-8 pr-3 py-1.5 bg-muted/20 border border-border/80 rounded-xl text-xs text-foreground focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {(isLoadingTranscripts || isLoadingAllSegments) && activeUtterances.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
                  <Loader2 className="size-4 animate-spin text-blue-600" />
                  <span>{tr("Đang tải và kết nối dữ liệu lời thoại từ hệ thống...", "Loading and connecting transcript data from system...")}</span>
                </div>
              ) : filteredUtterances.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  {tr("Không tìm thấy nội dung phù hợp", "No matching transcript found")}
                </div>
              ) : (
                filteredUtterances.map((utt) => {
                  const isPlayingThis = playingSnippet?.id === utt.id;
                  const isEditingThis = editingUtteranceId === utt.id;

                  return (
                    <div
                      key={utt.id}
                      className={`group p-3.5 rounded-2xl border transition-all space-y-1.5 ${
                        isPlayingThis || isEditingThis
                          ? "bg-blue-50/60 dark:bg-blue-950/40 border-blue-500 shadow-xs ring-1 ring-blue-500/30"
                          : "bg-muted/10 border-border/70 hover:bg-muted/20"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`font-bold truncate ${
                              utt.isUnknown
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-foreground"
                            }`}
                          >
                            {utt.speaker}
                          </span>
                          {utt.confidencePercent && (
                            <span
                              className={`px-1.5 py-0.5 rounded-md text-[9px] font-semibold border shrink-0 ${
                                Number(utt.confidencePercent) >= 50
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                              }`}
                              title={tr("Độ khớp sinh trắc học giọng nói", "Biometric voice match confidence")}
                            >
                              {tr("Khớp:", "Match:")} {utt.confidencePercent}%
                            </span>
                          )}
                          {isPlayingThis && (
                            <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-blue-600 text-white animate-pulse shrink-0">
                              {tr("Đang phát câu này", "Playing snippet")}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {!isEditingThis && utt.transcriptId && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStartEditUtterance(utt);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-muted-foreground hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-500/10 transition-colors cursor-pointer"
                              title={tr("Chỉnh sửa nội dung lời thoại này", "Edit this transcript utterance")}
                            >
                              <Pencil className="size-3" />
                              <span>{tr("Sửa", "Edit")}</span>
                            </button>
                          )}

                          {utt.timeline ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePlaySnippet(utt);
                              }}
                              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all cursor-pointer ${
                                isPlayingThis
                                  ? "bg-blue-600 text-white font-bold shadow-xs scale-105"
                                  : "text-blue-600 dark:text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 hover:scale-102"
                              }`}
                              title={
                                isPlayingThis
                                  ? tr("Bấm để tạm dừng", "Click to pause")
                                  : tr("Chỉ phát riêng đoạn câu nói này", "Play only this utterance segment")
                              }
                            >
                              {isPlayingThis ? (
                                <Pause className="size-3 fill-current" />
                              ) : (
                                <Play className="size-3 fill-current ml-0.5" />
                              )}
                              <span>{utt.timeline}</span>
                            </button>
                          ) : (
                            <span className="font-mono text-muted-foreground text-[11px]">
                              {utt.time}
                            </span>
                          )}
                        </div>
                      </div>

                      {isEditingThis ? (
                        <div className="pt-1 space-y-2 animate-in fade-in">
                          <textarea
                            rows={2}
                            value={editingUtteranceText}
                            onChange={(e) => setEditingUtteranceText(e.target.value)}
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                handleSaveEditUtterance(utt);
                              }
                              if (e.key === "Escape") {
                                setEditingUtteranceId(null);
                                setEditingUtteranceText("");
                              }
                            }}
                            placeholder={tr("Nhập nội dung lời thoại...", "Enter utterance text...")}
                            className="w-full resize-none rounded-xl border border-blue-400 bg-background px-3 py-2 text-xs text-foreground leading-relaxed focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={updateTranscriptMutation.isPending}
                              onClick={() => {
                                setEditingUtteranceId(null);
                                setEditingUtteranceText("");
                              }}
                              className="h-7 px-2.5 text-xs text-muted-foreground hover:bg-muted rounded-lg gap-1 cursor-pointer"
                            >
                              <X className="size-3" />
                              <span>{tr("Hủy", "Cancel")}</span>
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              disabled={
                                updateTranscriptMutation.isPending ||
                                !editingUtteranceText.trim()
                              }
                              onClick={() => handleSaveEditUtterance(utt)}
                              className="h-7 px-3 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-lg gap-1 cursor-pointer"
                            >
                              {updateTranscriptMutation.isPending ? (
                                <Loader2 className="size-3 animate-spin" />
                              ) : (
                                <Check className="size-3" />
                              )}
                              <span>{tr("Lưu", "Save")}</span>
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <p
                          onClick={() => {
                            if (utt.transcriptId) {
                              handleStartEditUtterance(utt);
                            }
                          }}
                          className={`text-xs text-muted-foreground leading-relaxed pl-0.5 ${
                            utt.transcriptId
                              ? "cursor-text hover:text-foreground transition-colors"
                              : ""
                          }`}
                          title={
                            utt.transcriptId
                              ? tr("Nhấn vào lời thoại hoặc bấm nút Sửa để chỉnh sửa nội dung", "Click utterance or Edit button to modify text")
                              : undefined
                          }
                        >
                          {utt.text}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 3: NGƯỜI THAM GIA ================= */}
      {activeTab === "participants" && (
        <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-5 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
            <div>
              <h4 className="text-sm font-bold text-foreground">
                {tr("Danh Sách Người Tham Gia & Nhận Diện Sinh Trắc Học", "Participants & Biometric Voice Identification")}
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                {tr(
                  "Thông tin người tham gia được đồng bộ với hồ sơ mẫu giọng nói (Voice Profile) từ hệ thống ASR & Diarization.",
                  "Participant info is synced with Voice Profiles from the ASR & Diarization system."
                )}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                {participantCards.filter((c) => c.voiceMatched).length} / {participantCards.length} {tr("nhận diện giọng thành công", "voices matched")}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {participantCards.map((card, idx) => (
              <div
                key={card.id || idx}
                className={`p-4 rounded-2xl border transition-all space-y-3 ${
                  card.isUnknown
                    ? "bg-amber-500/5 border-amber-500/30 dark:bg-amber-950/20"
                    : card.voiceMatched
                    ? "bg-card border-border/80 hover:border-blue-500/40 shadow-xs"
                    : "bg-muted/10 border-border/60 opacity-80"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Avatar className="size-10 shrink-0">
                    {card.avatarUrl && <AvatarImage src={card.avatarUrl} alt={card.name} />}
                    <AvatarFallback
                      className={`text-white font-bold text-xs ${
                        card.isUnknown
                          ? "bg-amber-600"
                          : card.voiceMatched
                          ? "bg-blue-600"
                          : "bg-slate-500"
                      }`}
                    >
                      {card.isUnknown ? "?" : card.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-foreground truncate" title={card.name}>
                      {card.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate" title={card.role}>
                      {card.role}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{tr("Độ khớp giọng:", "Voice match:")}</span>
                  <span
                    className={`font-bold ${
                      card.isUnknown
                        ? "text-amber-600 dark:text-amber-400"
                        : card.voiceMatched
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-muted-foreground"
                    }`}
                  >
                    {card.similarity}
                  </span>
                </div>

                {card.segmentCount > 0 && (
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground font-mono pt-0.5">
                    <span>{card.segmentCount} {tr("đoạn phát biểu", "utterances")}</span>
                    {card.speakingDuration && <span>{card.speakingDuration}</span>}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 4: TỔNG QUAN ================= */}
      {activeTab === "overview" && (
        <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-6 animate-in fade-in duration-200">
          <h4 className="text-sm font-bold text-foreground">
            {tr("Thông Số & Cấu Hình Phiên Họp", "Meeting Metrics & Configuration")}
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-muted/10 border border-border/80 space-y-1">
              <span className="text-muted-foreground">{tr("Thời lượng ghi âm", "Recording Duration")}</span>
              <p className="text-base font-bold text-foreground">
                {formatSeconds(durationSeconds || 2171)} {tr("phút", "min")}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-muted/10 border border-border/80 space-y-1">
              <span className="text-muted-foreground">{tr("Mô hình STT & Diarization", "STT & Diarization Model")}</span>
              <p className="text-base font-bold text-foreground">
                Whisper & PyAnnote AI
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-muted/10 border border-border/80 space-y-1">
              <span className="text-muted-foreground">{tr("Hạ tầng phân tích", "Analysis Infrastructure")}</span>
              <p className="text-base font-bold text-foreground">
                {tr("Hệ thống ASR & LLM Server", "ASR & LLM Server Cluster")}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Create Revision Modal */}
      <CreateRevisionModal
        open={isRevisionModalOpen}
        onOpenChange={setIsRevisionModalOpen}
        meetingRecordId={meetingId}
        meetingTitle={meetingTitle}
      />
    </div>
  );
};
