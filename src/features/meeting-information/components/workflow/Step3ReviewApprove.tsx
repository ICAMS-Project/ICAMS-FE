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
  Download,
  ExternalLink,
  RefreshCw,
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
  useUpdateAudioSegment,
} from "@/features/audio-segments/hooks/useAudioSegments";
import type { AudioSegment } from "@/features/audio-segments/types";
import { useMeetingGuests } from "@/features/guest-meeting";
import type { ParticipantItem } from "./Step1Upload";
import { useVoiceSamples } from "@/features/voice-samples/hooks/useVoiceSamples";
import { isDeletedVoiceSampleStatus } from "@/features/voice-samples/utils/status";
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
  useRequestRevisions,
} from "@/features/request-revisions";
import { useAuthStore } from "@/features/auth/store";
import {
  useMeetingInformationDetail,
  useMeetingInformationUsers,
} from "@/features/meeting-information/hooks";
import {
  isSecretary,
  isManager,
  isSystemAdmin,
  getMeetingRoleDisplayName,
} from "@/shared/utils/role";
import { useTranslation } from "@/shared/i18n";
import { exportMeetingMinutesToPdf } from "../../utils/exportPdf";
import {
  useMeetingPdfUrl,
  useDownloadMeetingPdf,
  useSendMeetingPdfEmail,
  resolvePdfUrl,
} from "@/features/pdf";

export interface ActionItem {
  id: string;
  task: string;
  assigneeName: string;
  dueDate: string;
  completed: boolean;
  transcriptIds?: string[];
}

export interface KeyDecisionMeta {
  id?: string;
  transcriptIds: string[];
}

export interface MeetingMinutesData {
  executiveSummary: string;
  keyDiscussions: string[];
  keyDecisions: string[];
  keyDecisionMeta?: KeyDecisionMeta[];
  actionItems: ActionItem[];
  isApproved: boolean;
  approvedBy?: string;
  approvedAt?: string;
}

const extractPointText = (item: unknown): string => {
  if (typeof item === "string") return item.trim();
  if (item && typeof item === "object") {
    const obj = item as Record<string, unknown>;
    const val = obj.content ?? obj.text ?? obj.description ?? obj.title ?? "";
    return typeof val === "string" ? val.trim() : "";
  }
  return String(item ?? "").trim();
};

const splitPoints = (text?: unknown): string[] => {
  if (!text) return [];
  if (Array.isArray(text)) {
    return text
      .map(extractPointText)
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

function HighlightedUtteranceText({
  text,
  keyword,
}: {
  text: string;
  keyword: string;
}) {
  const cleanQuery = keyword.trim();
  if (!cleanQuery || !text) {
    return <>{text}</>;
  }

  const escaped = cleanQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "gi");
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === cleanQuery.toLowerCase() ? (
          <mark
            key={index}
            className="rounded-md bg-amber-300/45 dark:bg-amber-400/25 px-1.5 py-0.5 font-semibold text-foreground ring-1 ring-amber-400/50"
          >
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </>
  );
}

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
  const rawKeyDecisions = m.keyDecisions ?? m.key_decisions;
  const decisions = splitPoints(rawKeyDecisions);
  const keyDecisionMeta: KeyDecisionMeta[] = Array.isArray(rawKeyDecisions)
    ? rawKeyDecisions
        .filter((kd) => {
          const text = extractPointText(kd);
          return text.length > 0 && text.toLowerCase() !== "chưa xác định";
        })
        .map((kd) => {
          if (kd && typeof kd === "object") {
            const obj = kd as Record<string, unknown>;
            const rawTranscripts = Array.isArray(obj.transcripts) ? obj.transcripts : [];
            const transcriptIds = rawTranscripts
              .map((t) =>
                t && typeof t === "object" ? String((t as Record<string, unknown>).id || "") : ""
              )
              .filter(Boolean);
            return {
              id: obj.id ? String(obj.id) : undefined,
              transcriptIds,
            };
          }
          return { transcriptIds: [] };
        })
    : [];
  const discussions = splitPoints(m.conclusions ?? m.keyDiscussions ?? m.key_discussions);

  const rawActionItems = (m.actionItems || m.action_items || []) as unknown[];
  let mappedActions: ActionItem[] = [];

  if (Array.isArray(rawActionItems) && rawActionItems.length > 0) {
    mappedActions = rawActionItems
      .filter((itemUnknown: unknown) => {
        const item = (itemUnknown && typeof itemUnknown === "object" ? itemUnknown : {}) as Record<string, unknown>;
        return String(item.status || "").toLowerCase() !== "inactive";
      })
      .map((itemUnknown: unknown, idx: number) => {
        const item = (itemUnknown && typeof itemUnknown === "object" ? itemUnknown : {}) as Record<string, unknown>;
        const rawTranscripts = Array.isArray(item.transcripts) ? item.transcripts : [];
        const transcriptIds = rawTranscripts
          .map((t) =>
            t && typeof t === "object" ? String((t as Record<string, unknown>).id || "") : ""
          )
          .filter(Boolean);
        return {
          id: String(item.id || `act-${idx}`),
          task: String(item.description || item.task || ""),
          assigneeName: String(item.personResponsible || item.assigneeName || (participants[0]?.name ?? _tr("Thành viên cuộc họp", "Meeting Participant"))),
          dueDate: item.deadline
            ? new Date(String(item.deadline)).toLocaleDateString("vi-VN")
            : String(item.dueDate || _tr("Chưa xác định", "TBD")),
          completed: item.status === "completed" || Boolean(item.completed),
          transcriptIds,
        };
      });
  }

  const isApproved =
    String(m.status || "").toLowerCase() === "approved" || Boolean(m.isApproved);
  const approvedBy =
    typeof m.approvedBy === "string" && m.approvedBy
      ? m.approvedBy
      : isApproved
      ? _tr("Quản lý", "Manager")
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
    keyDecisionMeta,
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
  isWorkspaceManager?: boolean;
  isReadOnly?: boolean;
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
  isWorkspaceManager,
  isReadOnly = false,
}) => {
  const { tr } = useTranslation();
  const currentUserId = useAuthStore((s) => s.userId || s.user?.id);
  const currentUserSystemRole = useAuthStore((s) => s.role);
  const { data: meetingUsersData } = useMeetingInformationUsers(meetingId || "");
  const { data: meetingGuests } = useMeetingGuests(meetingId);

  const currentUserMeetingMember = React.useMemo(() => {
    if (!currentUserId || !meetingUsersData?.meetingUsers) return null;
    return meetingUsersData.meetingUsers.find(
      (m) => String(m.userId) === String(currentUserId)
    );
  }, [currentUserId, meetingUsersData]);

  const effectiveRole = propUserMeetingRole ?? currentUserMeetingMember?.meetingRole ?? null;
  const isUserSecretary = propIsSecretary ?? isSecretary(effectiveRole);
  const isUserManager =
    propIsManager !== undefined
      ? propIsManager
      : !isUserSecretary && (isManager(effectiveRole) || isSystemAdmin(currentUserSystemRole));
  const isParticipantOnly = Boolean(
    effectiveRole && !isUserSecretary && !isUserManager
  );
  const { data: meetingRevisions = [] } = useRequestRevisions(
    meetingId ? { meetingInformationId: meetingId } : undefined
  );
  const { isSecretaryLockedByRequest, isHostLockedByRequest } = React.useMemo(() => {
    if (meetingRevisions.length === 0) {
      return { isSecretaryLockedByRequest: false, isHostLockedByRequest: false };
    }
    const sorted = [...meetingRevisions].sort((a, b) => {
      const tA = new Date(a.createdAt || 0).getTime();
      const tB = new Date(b.createdAt || 0).getTime();
      return tB - tA;
    });
    const latest = sorted[0];
    const latestStatus = String(latest?.status || "").trim().toLowerCase();

    const secLocked = Boolean(
      isUserSecretary && latestStatus && latestStatus !== "no"
    );

    // Chủ trì (Host): chỉ được chỉnh sửa khi chưa có request nào hoặc request mới nhất có status === "no"
    const hostLocked = Boolean(
      !isUserSecretary &&
        isUserManager &&
        latestStatus &&
        latestStatus !== "no"
    );

    return {
      isSecretaryLockedByRequest: secLocked,
      isHostLockedByRequest: hostLocked,
    };
  }, [meetingRevisions, isUserSecretary, isUserManager]);

  const isLockedByRevisionStatus =
    isSecretaryLockedByRequest || isHostLockedByRequest;

  const isEmailBlockedForParticipant = isParticipantOnly && !isWorkspaceManager;
  const canEditMinutes =
    !isReadOnly &&
    !isParticipantOnly &&
    !isLockedByRevisionStatus &&
    (isUserSecretary || isUserManager || !effectiveRole);
  const canEditTranscript =
    !isReadOnly && !isParticipantOnly && !isLockedByRevisionStatus;

  const meetingManagers = React.useMemo(() => {
    const members = meetingUsersData?.meetingUsers || [];
    const mgrList = members.filter((m) => isManager(m.meetingRole));
    if (mgrList.length > 0) {
      return mgrList.map((s) => ({
        id: String(s.userId || s.user?.id),
        fullName: s.user?.fullName,
        email: s.user?.email,
      }));
    }
    const nonSecList = members.filter((m) => !isSecretary(m.meetingRole));
    if (nonSecList.length > 0) {
      return nonSecList.map((m) => ({
        id: String(m.userId || m.user?.id),
        fullName: m.user?.fullName,
        email: m.user?.email,
      }));
    }
    return [];
  }, [meetingUsersData]);

  const { data: meetingDetail } = useMeetingInformationDetail(meetingId || "");
  const { data: apiTranscripts, isLoading: isLoadingTranscripts } = useTranscripts();
  const updateTranscriptMutation = useUpdateTranscript();
  const updateAudioSegmentMutation = useUpdateAudioSegment();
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

  const meetingDetailMinuteIds = React.useMemo(() => {
    const set = new Set<string>();
    if (Array.isArray(meetingDetail?.meetingMinutes)) {
      meetingDetail.meetingMinutes.forEach((m) => {
        if (m?.id !== undefined) set.add(String(m.id).trim());
      });
    }
    if (meetingDetail?.latestMeetingMinute?.id !== undefined) {
      set.add(String(meetingDetail.latestMeetingMinute.id).trim());
    }
    return set;
  }, [meetingDetail]);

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
    if (Array.isArray(meetingDetail?.meetingMinutes)) {
      meetingDetail.meetingMinutes.forEach((m) => {
        if (m?.id !== undefined) {
          const existing = map.get(String(m.id));
          map.set(String(m.id), existing ? { ...existing, ...m } : m);
        }
      });
    }
    if (meetingDetail?.latestMeetingMinute?.id !== undefined) {
      const latest = meetingDetail.latestMeetingMinute;
      const existing = map.get(String(latest.id));
      map.set(String(latest.id), existing ? { ...existing, ...latest } : latest);
    }
    return Array.from(map.values());
  }, [allMeetingMinutes, myMeetingMinutes, meetingDetail]);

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
        const mMeetingObj = (m.meeting || mRec.meetingInformation || mAudioObj?.meeting) as
          | { id?: string | number }
          | undefined;
        const mMeetingId = String(
          m.meetingId ||
            mRec.meeting_id ||
            mRec.meetingInformationId ||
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
    "minutes" | "audio_transcript" | "participants" | "overview" | "pdf"
  >(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "transcripts" || tabParam === "audio_transcript") {
      return "audio_transcript";
    }
    return "minutes";
  });

  const tabParam = searchParams.get("tab");
  const [prevTabParam, setPrevTabParam] = useState(tabParam);
  if (tabParam !== prevTabParam) {
    setPrevTabParam(tabParam);
    if (tabParam === "transcripts" || tabParam === "audio_transcript") {
      setActiveTab("audio_transcript");
    } else if (tabParam === "minutes" || tabParam === "revisions") {
      setActiveTab("minutes");
    }
  }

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

  // Selected meeting minute ID (empty by default so latest version is always shown first)
  const [selectedMinuteId, setSelectedMinuteId] = useState<string>(() => {
    return searchParams.get("minuteId") || searchParams.get("minute") || "";
  });

  // Strictly filter minutes belonging to THIS meeting information
  const currentMeetingMinutes = React.useMemo(() => {
    if (combinedMeetingMinutes.length === 0) return [];
    const targetMeetingId = String(meetingId || "").trim().toLowerCase();
    const targetAudioUploadId = String(audioUploadId || "").trim().toLowerCase();

    const matched = combinedMeetingMinutes.filter((m) => {
      if (m?.id !== undefined && meetingDetailMinuteIds.has(String(m.id).trim())) {
        return true;
      }
      const mRec = m as unknown as Record<string, unknown>;
      const mAudioObj = m.audioUpload as unknown as Record<string, unknown> | undefined;
      const mMeetingObj = (m.meeting || mRec.meetingInformation || mAudioObj?.meeting) as
        | { id?: string | number }
        | undefined;

      const mMeetingId = String(
        m.meetingId ||
          mRec.meeting_id ||
          mRec.meetingInformationId ||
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

    // Sort: highest version first (latest edited version at [0]), then matching audioUploadId, then timestamp desc
    return [...matched].sort((a, b) => {
      const vA = Number(a.version || 0);
      const vB = Number(b.version || 0);
      if (vA !== vB) return vB - vA;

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

      const tA = new Date(
        String(a.generatedAt || aRec.createdAt || aRec.updatedAt || 0)
      ).getTime();
      const tB = new Date(
        String(b.generatedAt || bRec.createdAt || bRec.updatedAt || 0)
      ).getTime();
      if (!isNaN(tA) && !isNaN(tB) && tA !== tB) return tB - tA;
      return 0;
    });
  }, [combinedMeetingMinutes, meetingDetailMinuteIds, meetingId, audioUploadId, validMeetingUploadIds]);

  // Determine best matching minute from currentMeetingMinutes (defaults to highest version)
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

  // Resolve the active audioUploadId for this meeting information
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
  const refetchMyMinutesRef = React.useRef(refetchMyMinutes);
  React.useEffect(() => {
    refetchAllMinutesRef.current = refetchAllMinutes;
    refetchMyMinutesRef.current = refetchMyMinutes;
  }, [refetchAllMinutes, refetchMyMinutes]);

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
      // Gọi đúng API theo Swagger Image 3: POST /meeting-minutes/summary (kèm meetingInformationId và audioUploadId)
      const result = await meetingMinuteService.summaryWithSSE({
        meetingInformationId: meetingId,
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
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_INFORMATION }),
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
          meetingInformationId: meetingId,
          audioUploadId: uploadIdToUse,
          sse: false,
        });
        await Promise.allSettled([
          refetchAllMinutes(),
          refetchMyMinutes(),
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES }),
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES_MY }),
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_INFORMATION }),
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

  const isLoadingAnyMinute = isLoadingMinutes || isLoadingDetailMinute;
  const [prevMinuteSync, setPrevMinuteSync] = useState<{
    currentMinute: unknown;
    isLoading: boolean;
    participants: ParticipantItem[];
  }>({
    currentMinute: undefined,
    isLoading: true,
    participants: [],
  });
  if (
    currentMinute !== prevMinuteSync.currentMinute ||
    isLoadingAnyMinute !== prevMinuteSync.isLoading ||
    participants !== prevMinuteSync.participants
  ) {
    setPrevMinuteSync({
      currentMinute,
      isLoading: isLoadingAnyMinute,
      participants,
    });
    if (currentMinute) {
      setMinutes(parseMinuteData(currentMinute, participants, tr));
    } else if (!isLoadingAnyMinute) {
      setMinutes(parseMinuteData(null, participants, tr));
    }
  }

  const hasFoundMinute = Boolean(currentMinute) || currentMeetingMinutes.length > 0;

  // Dừng polling ngay lập tức khi đã nhận được biên bản từ DB
  const wasPollingRef = React.useRef(isPollingForMinutes);
  if (hasFoundMinute && isPollingForMinutes) {
    setIsPollingForMinutes(false);
  }
  React.useEffect(() => {
    if (hasFoundMinute && wasPollingRef.current) {
      wasPollingRef.current = false;
      const newParams = new URLSearchParams(searchParams);
      if (newParams.has("generating")) {
        newParams.delete("generating");
        setSearchParams(newParams, { replace: true });
      }
      toast.success(
        tr("Đã nhận diện biên bản cuộc họp từ hệ thống AI!", "Meeting minutes loaded from AI system!")
      );
    } else if (isPollingForMinutes) {
      wasPollingRef.current = true;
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
  const urlTranscriptQuery = searchParams.get("q") || searchParams.get("keyword") || "";
  const [transcriptSearch, setTranscriptSearch] = useState(urlTranscriptQuery);
  const [prevUrlTranscriptQuery, setPrevUrlTranscriptQuery] = useState(urlTranscriptQuery);
  if (urlTranscriptQuery !== prevUrlTranscriptQuery) {
    setPrevUrlTranscriptQuery(urlTranscriptQuery);
    if (urlTranscriptQuery) {
      setTranscriptSearch(urlTranscriptQuery);
    }
  }
  const [editingUtteranceId, setEditingUtteranceId] = useState<string | null>(null);
  const [editingUtteranceText, setEditingUtteranceText] = useState<string>("");
  const [editingUtteranceSpeaker, setEditingUtteranceSpeaker] = useState<string>("");
  const [isCustomSpeakerMode, setIsCustomSpeakerMode] = useState<boolean>(false);
  const [localTranscriptOverrides, setLocalTranscriptOverrides] = useState<Record<string, string>>({});
  const [localSpeakerOverrides, setLocalSpeakerOverrides] = useState<Record<string, string>>({});
  const [highlightedTranscriptIds, setHighlightedTranscriptIds] = useState<string[]>([]);
  const [highlightSourceLabel, setHighlightSourceLabel] = useState<string>("");
  const utteranceRefs = React.useRef<Record<string, HTMLDivElement | null>>({});
  const pendingScrollHighlightRef = React.useRef<boolean>(false);

  const speakerOptions = React.useMemo(() => {
    const names = new Set<string>();
    const addName = (val?: string | null) => {
      const cleaned = val?.trim();
      if (
        cleaned &&
        cleaned.toLowerCase() !== "unknown" &&
        !cleaned.includes("@")
      ) {
        names.add(cleaned);
      }
    };

    participants.forEach((p) => addName(p.name));
    (meetingUsersData?.meetingUsers || []).forEach((m) =>
      addName(m.user?.fullName || m.user?.email)
    );
    (meetingGuests || []).forEach((g) => addName(g.name));

    return Array.from(names);
  }, [participants, meetingUsersData, meetingGuests]);

  const handleStartEditUtterance = (utt: {
    id: string;
    text: string;
    speaker: string;
  }) => {
    if (minutes.isApproved || !canEditTranscript) return;
    setEditingUtteranceId(utt.id);
    setEditingUtteranceText(utt.text);
    setEditingUtteranceSpeaker(utt.speaker);
    setIsCustomSpeakerMode(false);
  };

  const handleSaveEditUtterance = async (utt: {
    id: string;
    text: string;
    speaker: string;
    transcriptId?: string;
    audioSegmentId?: string;
    audioUploadId?: string;
    segmentId?: string;
    startTime?: number;
    endTime?: number;
    confidenceScore?: number;
  }) => {
    const trimmed = editingUtteranceText.trim();
    const trimmedSpeaker = editingUtteranceSpeaker.trim();
    if (utt.transcriptId && !trimmed) {
      toast.warning(
        tr(
          "Nội dung lời thoại không được để trống!",
          "Utterance text cannot be empty!"
        )
      );
      return;
    }

    const targetTranscriptId = utt.transcriptId || utt.id;
    const targetSegmentId = String(utt.audioSegmentId || utt.segmentId || "");
    const targetUploadId = String(utt.audioUploadId || effectiveAudioUploadId || audioUploadId || "");

    const textChanged = Boolean(utt.transcriptId) && trimmed !== utt.text;
    const speakerChanged =
      Boolean(targetSegmentId) &&
      Boolean(trimmedSpeaker) &&
      trimmedSpeaker !== utt.speaker;

    if (!textChanged && !speakerChanged) {
      setEditingUtteranceId(null);
      setEditingUtteranceText("");
      setEditingUtteranceSpeaker("");
      setIsCustomSpeakerMode(false);
      return;
    }

    try {
      if (textChanged) {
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
      }

      if (speakerChanged) {
        await updateAudioSegmentMutation.mutateAsync({
          id: targetSegmentId,
          payload: {
            person: trimmedSpeaker,
            startTime: utt.startTime ?? 0,
            endTime: utt.endTime ?? 0,
            confidenceScore: utt.confidenceScore ?? 0,
            audioUploadId: targetUploadId,
          },
        });
        if (targetUploadId) {
          queryClient.invalidateQueries({
            queryKey: ["audio-segments", "by-upload", targetUploadId],
          });
        }
        setLocalSpeakerOverrides((prev) => ({
          ...prev,
          [utt.id]: trimmedSpeaker,
        }));
      }

      setEditingUtteranceId(null);
      setEditingUtteranceText("");
      setEditingUtteranceSpeaker("");
      setIsCustomSpeakerMode(false);
      toast.success(
        textChanged && speakerChanged
          ? tr(
              "Cập nhật lời thoại và người nói thành công!",
              "Updated transcript and speaker label!"
            )
          : speakerChanged
          ? tr(
              "Cập nhật nhãn người nói thành công!",
              "Updated speaker label successfully!"
            )
          : tr(
              "Cập nhật nội dung transcript thành công!",
              "Updated transcript text successfully!"
            )
      );
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      console.error("Lỗi cập nhật transcript / speaker:", err);
      toast.error(
        error?.response?.data?.message ||
          tr(
            "Không thể cập nhật nội dung. Vui lòng thử lại!",
            "Could not update utterance. Please try again!"
          )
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
      keyDecisions: nextDecisions
        .map((d, idx) => ({
          content: d.trim(),
          transcriptIds: minutes.keyDecisionMeta?.[idx]?.transcriptIds || [],
        }))
        .filter((item) => item.content.length > 0),
      actionItems: (nextActions || []).map((act) => ({
        description: act.task,
        personResponsible: act.assigneeName?.trim() || undefined,
        deadline: parseActionDeadlineToIso(act.dueDate),
        status: act.completed ? "completed" : "pending",
        transcriptIds: act.transcriptIds || [],
      })),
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

    try {
      await updateMinuteMutation.mutateAsync({
        id: targetId,
        data: payload,
      });
      return true;
    } catch (err: unknown) {
      console.error("Lỗi lưu biên bản:", err);
      toast.error("Không thể lưu biên bản xuống hệ thống!");
      return false;
    }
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
    } catch (err: unknown) {
      const error = err as { message?: string };
      console.error("Lỗi xuất PDF:", err);
      toast.error(`Có lỗi xảy ra khi tạo tệp PDF: ${error?.message || "Vui lòng thử lại!"}`);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const [isEditingMinutes, setIsEditingMinutes] = useState(false);
  const [draftMinutes, setDraftMinutes] = useState<typeof minutes | null>(null);

  const handleStartEditAll = () => {
    setDraftMinutes({
      ...minutes,
      keyDiscussions: [...minutes.keyDiscussions],
      keyDecisions: [...minutes.keyDecisions],
      actionItems: minutes.actionItems.map((a) => ({ ...a })),
    });
    setIsEditingMinutes(true);
  };

  const handleCancelEditAll = () => {
    setIsEditingMinutes(false);
    setDraftMinutes(null);
  };

  const toDateInputValue = (raw?: string): string => {
    const trimmed = (raw || "").trim();
    if (
      !trimmed ||
      trimmed.toLowerCase() === "chưa xác định" ||
      trimmed.toLowerCase() === "tbd"
    ) {
      return "";
    }
    const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (isoMatch) {
      const [, yyyy, mm, dd] = isoMatch;
      return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
    }
    const vnMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (vnMatch) {
      const [, dd, mm, yyyy] = vnMatch;
      return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return "";
    const yyyy = parsed.getFullYear();
    const mm = String(parsed.getMonth() + 1).padStart(2, "0");
    const dd = String(parsed.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  const formatDateInputToDisplay = (dateStr: string): string => {
    const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return tr("Chưa xác định", "TBD");
    const [, yyyy, mm, dd] = match;
    return `${dd}/${mm}/${yyyy}`;
  };

  const parseActionDeadlineToIso = (raw?: string): string | undefined => {
    const trimmed = (raw || "").trim();
    if (
      !trimmed ||
      trimmed.toLowerCase() === "chưa xác định" ||
      trimmed.toLowerCase() === "tbd"
    ) {
      return undefined;
    }
    const isoDateMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (isoDateMatch) {
      const [, yyyy, mm, dd] = isoDateMatch;
      // Dùng giờ địa phương (local timezone) để không bị lệch ngày ở múi giờ UTC+7
      const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd), 0, 0, 0);
      return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
    }
    const vnMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (vnMatch) {
      const [, dd, mm, yyyy] = vnMatch;
      // Dùng giờ địa phương (local timezone) thay vì Date.UTC(..., 17, 0, 0) vốn bị cộng thành ngày hôm sau ở UTC+7
      const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd), 0, 0, 0);
      return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
    }
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
  };

  const handleSaveAllMinutes = async () => {
    if (isEditingMinutes && draftMinutes) {
      const cleaned = {
        ...draftMinutes,
        keyDiscussions: draftMinutes.keyDiscussions
          .map((d) => d.trim())
          .filter(Boolean),
        keyDecisions: draftMinutes.keyDecisions
          .map((d) => d.trim())
          .filter(Boolean),
        actionItems: draftMinutes.actionItems
          .filter((a) => a.task.trim() !== "")
          .map((a) => ({ ...a, task: a.task.trim() })),
      };
      setMinutes(cleaned);
      await saveMinuteToBackend(cleaned);
      setIsEditingMinutes(false);
      setDraftMinutes(null);
      return;
    }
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
        const overriddenSpeaker = localSpeakerOverrides[uttId];
        const finalSpeaker =
          overriddenSpeaker !== undefined ? overriddenSpeaker : speakerName;
        const finalIsUnknown =
          overriddenSpeaker !== undefined
            ? overriddenSpeaker.trim().toLowerCase() === "unknown"
            : isUnknown;
        const rawConfidenceScore =
          seg?.confidenceScore !== undefined &&
          seg?.confidenceScore !== null &&
          !isNaN(Number(seg.confidenceScore))
            ? Number(seg.confidenceScore)
            : 0;

        const rawExtra = t as unknown as Record<string, unknown>;
        return {
          id: uttId,
          transcriptId: t.id ? String(t.id) : undefined,
          keyDecisionId: rawExtra.keyDecisionId ? String(rawExtra.keyDecisionId) : undefined,
          actionItemId: rawExtra.actionItemId ? String(rawExtra.actionItemId) : undefined,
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
          speaker: finalSpeaker,
          isUnknown: finalIsUnknown,
          confidencePercent,
          confidenceScore: rawConfidenceScore,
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

  // Dynamic participant cards linking meeting participants (and guests) with recognized voice profiles
  const participantCards = React.useMemo(() => {
    const matchedPersonKeys = new Set<string>();

    const findMatchedStat = (nameLower: string, emailLower: string): SpeakerStat | undefined => {
      for (const [key, stat] of speakerStats.entries()) {
        if (key === "unknown") continue;
        if (
          key === nameLower ||
          nameLower.includes(key) ||
          key.includes(nameLower) ||
          (emailLower && emailLower.includes(key))
        ) {
          matchedPersonKeys.add(key);
          return stat;
        }
      }
      return undefined;
    };

    // 1. Process members in participants prop
    const list = participants.map((p) => {
      const pNameLower = p.name.trim().toLowerCase();
      const pEmailLower = (p.email || "").trim().toLowerCase();
      const matchedStat = findMatchedStat(pNameLower, pEmailLower);

      // Check if participant has registered voice profile sample
      const hasVoiceSample = voiceSamples?.some((s) => {
        if (isDeletedVoiceSampleStatus(s.sampleStatus)) return false;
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
        isGuest: false,
        isUnknown: false,
      };
    });

    // 1b. Include meeting guests regardless of whether they spoke in the audio
    (meetingGuests || []).forEach((g) => {
      if (g.deletedAt) return;
      const gName = (g.name || "").trim();
      if (!gName) return;
      const gNameLower = gName.toLowerCase();
      const gEmailLower = (g.email || "").trim().toLowerCase();

      const alreadyInList = list.some(
        (item) =>
          item.name.trim().toLowerCase() === gNameLower ||
          (gEmailLower && (item.email || "").trim().toLowerCase() === gEmailLower)
      );
      if (alreadyInList) return;

      const matchedStat = findMatchedStat(gNameLower, gEmailLower);
      const hasVoiceSample = Boolean(
        g.embedding ||
          g.storageObjectId ||
          g.storageId ||
          g.audioUrl ||
          g.url ||
          g.downloadUrl ||
          g.linkAudio ||
          g.audioLink ||
          g.fileUrl ||
          g.storageObject?.id ||
          g.storageObject?.url ||
          g.storageObject?.audioUrl
      );
      const voiceMatched = Boolean(matchedStat && matchedStat.segmentCount > 0);
      const similarityStr =
        matchedStat && matchedStat.segmentCount > 0
          ? `${(matchedStat.avgConfidence > 0 ? matchedStat.avgConfidence : 95.0).toFixed(1)}%`
          : hasVoiceSample
          ? tr("Chưa phát biểu trong cuộc họp", "No speech in meeting")
          : tr("Chưa có mẫu giọng nói", "No voice sample");

      list.push({
        id: `guest-${g.id}`,
        name: gName,
        role: tr("Khách mời", "Guest"),
        email: g.email || undefined,
        avatarUrl: undefined,
        voiceMatched,
        hasVoiceSample,
        similarity: similarityStr,
        segmentCount: matchedStat?.segmentCount || 0,
        speakingDuration: matchedStat
          ? formatSeconds(matchedStat.totalDurationSeconds)
          : undefined,
        isFromRoster: true,
        isGuest: true,
        isUnknown: false,
      });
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
        isGuest: false,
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
        isGuest: false,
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
          isGuest: false,
          isUnknown: false,
        },
      ];
    }

    return list;
  }, [participants, meetingGuests, speakerStats, voiceSamples, tr]);

  const filteredUtterances = activeUtterances.filter(
    (u) =>
      u.text.toLowerCase().includes(transcriptSearch.toLowerCase()) ||
      u.speaker.toLowerCase().includes(transcriptSearch.toLowerCase()) ||
      (u.segmentId && u.segmentId.toLowerCase().includes(transcriptSearch.toLowerCase()))
  );

  const handleJumpToLinkedTranscripts = (options: {
    transcriptIds?: string[];
    keyDecisionId?: string;
    actionItemId?: string;
    label: string;
  }) => {
    const idSet = new Set<string>(options.transcriptIds || []);
    activeUtterances.forEach((u) => {
      if (
        (options.keyDecisionId && u.keyDecisionId === options.keyDecisionId) ||
        (options.actionItemId && u.actionItemId === options.actionItemId)
      ) {
        if (u.transcriptId) idSet.add(u.transcriptId);
        idSet.add(u.id);
      }
    });

    const matchedIds = Array.from(idSet);
    if (matchedIds.length === 0) {
      toast.info(
        tr(
          "Mục này chưa có đoạn transcript liên kết.",
          "No linked transcript segments for this item."
        )
      );
      return;
    }

    setHighlightedTranscriptIds(matchedIds);
    setHighlightSourceLabel(options.label);
    setTranscriptSearch("");
    pendingScrollHighlightRef.current = true;
    setActiveTab("audio_transcript");
  };

  React.useEffect(() => {
    if (
      activeTab === "audio_transcript" &&
      pendingScrollHighlightRef.current &&
      highlightedTranscriptIds.length > 0
    ) {
      const firstMatch = filteredUtterances.find(
        (u) =>
          highlightedTranscriptIds.includes(u.id) ||
          (u.transcriptId ? highlightedTranscriptIds.includes(u.transcriptId) : false)
      );
      if (firstMatch) {
        const el = utteranceRefs.current[firstMatch.id];
        if (el) {
          pendingScrollHighlightRef.current = false;
          setTimeout(() => {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
          }, 100);
        }
      }
    }
  }, [activeTab, highlightedTranscriptIds, filteredUtterances]);

  const [selectedPdfMinuteId, setSelectedPdfMinuteId] = useState<string>("");
  const sendPdfEmailMutation = useSendMeetingPdfEmail();
  const downloadPdfMutation = useDownloadMeetingPdf();
  const {
    data: pdfData,
    isLoading: isLoadingPdf,
    isFetching: isFetchingPdf,
    refetch: refetchPdf,
  } = useMeetingPdfUrl(meetingId, {
    enabled: activeTab === "pdf" && Boolean(meetingId),
  });
  const selectedPdfMinute = React.useMemo(() => {
    if (currentMeetingMinutes.length === 0) return null;
    if (selectedPdfMinuteId) {
      const found = currentMeetingMinutes.find(
        (m) => String(m.id) === selectedPdfMinuteId
      );
      if (found) return found;
    }
    return currentMeetingMinutes[0];
  }, [currentMeetingMinutes, selectedPdfMinuteId]);

  const isViewingLatestPdf =
    !selectedPdfMinuteId ||
    !currentMeetingMinutes[0] ||
    String(selectedPdfMinute?.id) === String(currentMeetingMinutes[0]?.id);

  const versionPdfUrl =
    selectedPdfMinute?.pdfUrl ||
    selectedPdfMinute?.url ||
    selectedPdfMinute?.downloadUrl ||
    selectedPdfMinute?.pdfStorage?.url ||
    selectedPdfMinute?.pdfStorage?.downloadUrl ||
    null;

  const rawPreviewPdfUrl = isViewingLatestPdf
    ? resolvePdfUrl(pdfData) || versionPdfUrl
    : versionPdfUrl;
  const previewPdfUrl = rawPreviewPdfUrl
    ? rawPreviewPdfUrl.includes("#")
      ? rawPreviewPdfUrl
      : `${rawPreviewPdfUrl}#view=Fit`
    : null;

  const activePdfVersion =
    selectedPdfMinute?.version ?? (isViewingLatestPdf ? pdfData?.version : undefined);
  const activePdfFilename =
    selectedPdfMinute?.pdfStorage?.originalFileName ||
    (isViewingLatestPdf ? pdfData?.filename : undefined) ||
    tr("Bản PDF từ Storage", "PDF version from Storage");

  const handleDownloadSelectedPdf = () => {
    if (!meetingId) return;
    if (isViewingLatestPdf) {
      downloadPdfMutation.mutate(meetingId);
      return;
    }
    const targetDownloadUrl =
      selectedPdfMinute?.downloadUrl ||
      selectedPdfMinute?.pdfStorage?.downloadUrl ||
      rawPreviewPdfUrl;
    if (!targetDownloadUrl) {
      toast.error(
        tr(
          "Không tìm thấy đường dẫn tải PDF cho phiên bản này.",
          "PDF download URL not found for this version."
        )
      );
      return;
    }
    const link = document.createElement("a");
    link.href = targetDownloadUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.download =
      selectedPdfMinute?.pdfStorage?.originalFileName ||
      `meeting-minutes-v${selectedPdfMinute?.version ?? "old"}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="space-y-6">
      {/* ================= TABS BAR (MATCHING IMAGE 4) ================= */}
      <div
        data-tour-id="step3-tabs-bar"
        className="border-b border-border/80 flex items-center gap-2 overflow-x-auto"
      >
        {(
          [
            { key: "minutes", label: tr("Biên Bản Họp", "Meeting Minutes") },
            { key: "audio_transcript", label: tr("Âm thanh và Nội Dung", "Audio & Transcript") },
            { key: "participants", label: tr("Người Tham Gia", "Participants") },
            { key: "overview", label: tr("Tổng Quan", "Overview") },
            { key: "pdf", label: "PDF" },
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
                      ? isSecretaryLockedByRequest
                        ? tr(
                            "Bạn đã gửi yêu cầu xét duyệt. Quyền chỉnh sửa biên bản và transcript tạm thời bị khóa cho đến khi yêu cầu bị từ chối.",
                            "Review request submitted. Editing minutes and transcript is locked until the request is rejected."
                          )
                        : tr("Bạn đang xem và chỉnh sửa biên bản với vai trò Thư ký cuộc họp.", "You are viewing and editing the minutes as Meeting Secretary.")
                      : isUserManager
                      ? isHostLockedByRequest
                        ? tr(
                            "Đang có yêu cầu xét duyệt biên bản (trạng thái khác từ chối). Quyền chỉnh sửa của Chủ trì tạm thời bị khóa.",
                            "A minutes review request is active (status is not rejected). Host editing is temporarily locked."
                          )
                        : tr("Bản thảo do Thư ký nộp. Quản lý thẩm định, phê duyệt hoặc yêu cầu chỉnh sửa.", "Draft submitted by Secretary. Manager can review, approve, or request revisions.")
                      : tr("Biên bản cuộc họp đang chờ Quản lý thẩm định & phê duyệt.", "Meeting minutes are pending Manager review & approval.")}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {!minutes.isApproved && canEditMinutes && (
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

                  {!minutes.isApproved && canEditMinutes && !isEditingMinutes && (
                    <Button
                      type="button"
                      onClick={handleStartEditAll}
                      disabled={updateMinuteMutation.isPending || isGeneratingMinutes}
                      size="sm"
                      className="h-8.5 px-3.5 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-xs gap-1.5 cursor-pointer shrink-0"
                    >
                      <Pencil className="size-3.5" />
                      <span>{tr("Chỉnh sửa", "Edit")}</span>
                    </Button>
                  )}

                  {!minutes.isApproved && canEditMinutes && isEditingMinutes && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleCancelEditAll}
                        disabled={updateMinuteMutation.isPending}
                        size="sm"
                        className="h-8.5 px-3 text-xs font-semibold rounded-xl gap-1 cursor-pointer shrink-0"
                      >
                        <X className="size-3.5" />
                        <span>{tr("Hủy", "Cancel")}</span>
                      </Button>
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
                    </>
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
                    {currentMeetingMinutes.map((m, idx) => (
                      <option key={m.id} value={String(m.id)}>
                        {m.version !== undefined ? `v${m.version}` : `#${idx + 1}`}
                        {idx === 0 ? ` (${tr("Mới nhất", "Latest")})` : ""} ·{" "}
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
                      {canEditMinutes
                        ? tr(
                            "Quá trình bóc tách nhận diện người nói đã hoàn tất. Bạn có thể nhấn nút bên dưới để AI tự động tổng hợp nội dung, quyết định và phân công nhiệm vụ vào biên bản cuộc họp.",
                            "Speaker diarization is complete. Click the button below to have AI automatically summarize discussions, extract key decisions, and assign action items."
                          )
                        : tr(
                            "Quá trình bóc tách nhận diện người nói đã hoàn tất. Đang chờ Thư ký hoặc Chủ trì tạo biên bản cuộc họp.",
                            "Speaker diarization is complete. Waiting for the Secretary or Host to generate the meeting minutes."
                          )}
                    </p>
                  </div>
                  {canEditMinutes && (
                    <Button
                      type="button"
                      onClick={handleGenerateMinutesInStep3}
                      disabled={isGeneratingMinutes}
                      className="h-11 px-6 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs sm:text-sm shadow-md inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span>{tr("Tạo Biên Bản Cuộc Họp Bằng AI", "Generate Meeting Minutes with AI")}</span>
                    </Button>
                  )}
                </div>
              )
            )}

            {/* 1. Tóm tắt nội dung chính */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono">
                  {tr("1. TÓM TẮT NỘI DUNG CHÍNH", "1. EXECUTIVE SUMMARY")}
                </h4>
              </div>
              {isEditingMinutes && draftMinutes ? (
                <textarea
                  value={draftMinutes.executiveSummary}
                  onChange={(e) =>
                    setDraftMinutes((prev) =>
                      prev ? { ...prev, executiveSummary: e.target.value } : prev
                    )
                  }
                  rows={5}
                  className="w-full bg-background border border-blue-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 rounded-2xl p-4 text-xs sm:text-sm text-foreground leading-relaxed"
                />
              ) : (
                <div className="w-full bg-slate-50 dark:bg-muted/30 border border-border/80 rounded-2xl p-4 text-xs sm:text-sm text-foreground leading-relaxed">
                  {minutes.executiveSummary}
                </div>
              )}
            </div>

            {/* 2. Kết luận cuộc họp (Conclusions) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono">
                  {tr("2. KẾT LUẬN CUỘC HỌP", "2. CONCLUSIONS")}
                </h4>
                {isEditingMinutes && draftMinutes && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraftMinutes((prev) =>
                        prev
                          ? { ...prev, keyDiscussions: [...prev.keyDiscussions, ""] }
                          : prev
                      )
                    }
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="size-3" />
                    <span>{tr("Thêm kết luận", "Add conclusion")}</span>
                  </button>
                )}
              </div>

              <div className="space-y-2 pl-1">
                {isEditingMinutes && draftMinutes ? (
                  draftMinutes.keyDiscussions.map((point, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <span className="size-1.5 rounded-sm bg-blue-600 shrink-0" />
                      <input
                        type="text"
                        value={point}
                        placeholder={tr("Nhập nội dung kết luận...", "Enter conclusion...")}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftMinutes((prev) => {
                            if (!prev) return prev;
                            const next = [...prev.keyDiscussions];
                            next[index] = val;
                            return { ...prev, keyDiscussions: next };
                          });
                        }}
                        className="flex-1 bg-background text-xs px-2.5 py-1.5 rounded-xl border border-border focus:border-blue-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                      />
                      <button
                        type="button"
                        title={tr("Xóa kết luận này", "Delete conclusion")}
                        onClick={() =>
                          setDraftMinutes((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  keyDiscussions: prev.keyDiscussions.filter(
                                    (_, i) => i !== index
                                  ),
                                }
                              : prev
                          )
                        }
                        className="p-1.5 text-muted-foreground hover:text-red-600 rounded-md hover:bg-muted cursor-pointer shrink-0"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))
                ) : (
                  minutes.keyDiscussions.map((point, index) => (
                    <div key={index} className="flex items-start gap-2.5">
                      <span className="size-1.5 rounded-sm bg-blue-600 mt-2 shrink-0" />
                      <p className="text-xs text-foreground leading-relaxed flex-1">
                        {point}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 3. Các quyết định đã thông qua */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono">
                  {tr("3. CÁC QUYẾT ĐỊNH ĐÃ THÔNG QUA", "3. KEY DECISIONS")}
                </h4>
                {isEditingMinutes && draftMinutes && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraftMinutes((prev) =>
                        prev
                          ? { ...prev, keyDecisions: [...prev.keyDecisions, ""] }
                          : prev
                      )
                    }
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="size-3" />
                    <span>{tr("Thêm quyết định", "Add decision")}</span>
                  </button>
                )}
              </div>

              <div className="space-y-2 pl-1">
                {isEditingMinutes && draftMinutes ? (
                  draftMinutes.keyDecisions.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic pl-1">
                      {tr("Chưa có quyết định nào. Bấm '+ Thêm quyết định' để thêm mới.", "No decisions yet. Click '+ Add decision' to add.")}
                    </p>
                  ) : (
                    draftMinutes.keyDecisions.map((decision, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Check className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 stroke-[2.5]" />
                        <input
                          type="text"
                          value={decision}
                          placeholder={tr("Nhập nội dung quyết định...", "Enter decision...")}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraftMinutes((prev) => {
                              if (!prev) return prev;
                              const next = [...prev.keyDecisions];
                              next[index] = val;
                              return { ...prev, keyDecisions: next };
                            });
                          }}
                          className="flex-1 bg-background text-xs px-2.5 py-1.5 rounded-xl border border-border focus:border-emerald-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
                        />
                        <button
                          type="button"
                          title={tr("Xóa quyết định này", "Delete decision")}
                          onClick={() =>
                            setDraftMinutes((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    keyDecisions: prev.keyDecisions.filter(
                                      (_, i) => i !== index
                                    ),
                                  }
                                : prev
                            )
                          }
                          className="p-1.5 text-muted-foreground hover:text-red-600 rounded-md hover:bg-muted cursor-pointer shrink-0"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))
                  )
                ) : minutes.keyDecisions.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic pl-1">
                    {tr("Chưa xác định quyết định chính thức nào trong cuộc họp này.", "No official decisions identified in this meeting yet.")}
                  </p>
                ) : (
                  minutes.keyDecisions.map((decision, index) => {
                    const meta = minutes.keyDecisionMeta?.[index];
                    const linkedCount = meta?.transcriptIds?.length || 0;
                    return (
                      <button
                        key={index}
                        type="button"
                        onClick={() =>
                          handleJumpToLinkedTranscripts({
                            transcriptIds: meta?.transcriptIds,
                            keyDecisionId: meta?.id,
                            label: decision,
                          })
                        }
                        className="w-full text-left flex items-start gap-2 rounded-xl px-2 py-1.5 -mx-2 hover:bg-amber-500/10 transition-colors cursor-pointer group"
                        title={tr(
                          "Nhấn để xem các đoạn transcript liên quan",
                          "Click to jump to related transcript segments"
                        )}
                      >
                        <Check className="size-3.5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0 stroke-[2.5]" />
                        <p className="text-xs text-foreground leading-relaxed flex-1 group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors">
                          {decision}
                        </p>
                        {linkedCount > 0 && (
                          <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                            {linkedCount} transcript
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* 4. Kế hoạch hành động & nhiệm vụ */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono">
                  {tr("4. KẾ HOẠCH HÀNH ĐỘNG & NHIỆM VỤ", "4. ACTION ITEMS")}
                </h4>
                {isEditingMinutes && draftMinutes && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraftMinutes((prev) =>
                        prev
                          ? {
                              ...prev,
                              actionItems: [
                                ...prev.actionItems,
                                {
                                  id: `act-${Date.now()}`,
                                  task: "",
                                  assigneeName:
                                    participants[0]?.name ||
                                    tr("Thành viên cuộc họp", "Meeting Participant"),
                                  dueDate: new Date().toLocaleDateString("vi-VN"),
                                  completed: false,
                                },
                              ],
                            }
                          : prev
                      )
                    }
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
                      {isEditingMinutes && (
                        <th className="py-2.5 px-3 font-semibold w-14 text-right">
                          {tr("XÓA", "DEL")}
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {isEditingMinutes && draftMinutes ? (
                      draftMinutes.actionItems.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="py-8 text-center text-xs text-muted-foreground"
                          >
                            {tr("Chưa có nhiệm vụ hành động nào. Bấm '+ Thêm việc cần làm' để thêm mới.", "No action items yet. Click '+ Add action item' to add.")}
                          </td>
                        </tr>
                      ) : (
                        draftMinutes.actionItems.map((item, idx) => (
                          <tr key={item.id} className="bg-blue-50/20 dark:bg-blue-950/10">
                            <td className="py-2.5 px-3 text-center">
                              <input
                                type="checkbox"
                                checked={item.completed}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setDraftMinutes((prev) => {
                                    if (!prev) return prev;
                                    const next = [...prev.actionItems];
                                    next[idx] = { ...next[idx], completed: checked };
                                    return { ...prev, actionItems: next };
                                  });
                                }}
                                className="size-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="text"
                                value={item.task}
                                placeholder={tr("Nhập tên nhiệm vụ...", "Enter task...")}
                                onChange={(e) => {
                                  const task = e.target.value;
                                  setDraftMinutes((prev) => {
                                    if (!prev) return prev;
                                    const next = [...prev.actionItems];
                                    next[idx] = { ...next[idx], task };
                                    return { ...prev, actionItems: next };
                                  });
                                }}
                                className="w-full text-xs px-2.5 py-1.5 bg-background border border-border focus:border-blue-500 rounded-lg focus:outline-hidden"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              {participants.length > 0 ? (
                                <select
                                  value={item.assigneeName}
                                  onChange={(e) => {
                                    const assigneeName = e.target.value;
                                    setDraftMinutes((prev) => {
                                      if (!prev) return prev;
                                      const next = [...prev.actionItems];
                                      next[idx] = { ...next[idx], assigneeName };
                                      return { ...prev, actionItems: next };
                                    });
                                  }}
                                  className="w-full text-xs px-2 py-1.5 bg-background border border-border focus:border-blue-500 rounded-lg focus:outline-hidden cursor-pointer"
                                >
                                  {!participants.some((p) => p.name === item.assigneeName) &&
                                    item.assigneeName && (
                                      <option value={item.assigneeName}>
                                        {item.assigneeName}
                                      </option>
                                    )}
                                  {participants.map((p) => (
                                    <option key={p.id} value={p.name}>
                                      {p.name} {p.role ? `(${p.role})` : ""}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  type="text"
                                  value={item.assigneeName}
                                  onChange={(e) => {
                                    const assigneeName = e.target.value;
                                    setDraftMinutes((prev) => {
                                      if (!prev) return prev;
                                      const next = [...prev.actionItems];
                                      next[idx] = { ...next[idx], assigneeName };
                                      return { ...prev, actionItems: next };
                                    });
                                  }}
                                  className="w-full text-xs px-2 py-1.5 bg-background border border-border focus:border-blue-500 rounded-lg focus:outline-hidden"
                                />
                              )}
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="date"
                                value={toDateInputValue(item.dueDate)}
                                onChange={(e) => {
                                  const dueDate = formatDateInputToDisplay(e.target.value);
                                  setDraftMinutes((prev) => {
                                    if (!prev) return prev;
                                    const next = [...prev.actionItems];
                                    next[idx] = { ...next[idx], dueDate };
                                    return { ...prev, actionItems: next };
                                  });
                                }}
                                className="w-36 text-xs font-mono px-2 py-1.5 bg-background border border-border focus:border-blue-500 rounded-lg focus:outline-hidden cursor-pointer"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <button
                                type="button"
                                title={tr("Xóa nhiệm vụ này", "Delete task")}
                                onClick={() =>
                                  setDraftMinutes((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          actionItems: prev.actionItems.filter(
                                            (a) => a.id !== item.id
                                          ),
                                        }
                                      : prev
                                  )
                                }
                                className="p-1.5 text-muted-foreground hover:text-red-600 rounded-md hover:bg-muted cursor-pointer"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )
                    ) : minutes.actionItems.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-8 text-center text-xs text-muted-foreground"
                        >
                          {tr("Chưa có nhiệm vụ hành động nào được phân công.", "No action items assigned yet.")}
                        </td>
                      </tr>
                    ) : (
                      minutes.actionItems.map((item) => {
                        const linkedCount = item.transcriptIds?.length || 0;
                        return (
                          <tr
                            key={item.id}
                            onClick={() =>
                              handleJumpToLinkedTranscripts({
                                transcriptIds: item.transcriptIds,
                                actionItemId: item.id,
                                label: item.task,
                              })
                            }
                            title={tr(
                              "Nhấn để xem các đoạn transcript liên quan",
                              "Click to jump to related transcript segments"
                            )}
                            className="hover:bg-amber-500/10 transition-colors cursor-pointer group"
                          >
                            <td className="py-3 px-3 text-center">
                              <input
                                type="checkbox"
                                checked={item.completed}
                                disabled
                                className="size-4 rounded text-blue-600 accent-blue-600 opacity-80"
                              />
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`text-xs text-foreground group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors ${
                                    item.completed
                                      ? "line-through text-muted-foreground"
                                      : ""
                                  }`}
                                >
                                  {item.task}
                                </span>
                                {linkedCount > 0 && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                                    {linkedCount} transcript
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-3 font-medium text-foreground whitespace-nowrap">
                              {item.assigneeName}
                            </td>
                            <td className="py-3 px-3 font-mono text-muted-foreground whitespace-nowrap">
                              {item.dueDate}
                            </td>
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
                <div className="p-4 bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl space-y-2 animate-in fade-in">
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
                </div>
              ) : (
                /* Not Yet Officially Approved State */
                <div className="space-y-3 animate-in fade-in">
                  <div className="p-4 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800 rounded-2xl space-y-2">
                    <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold text-xs">
                      <AlertCircle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <span>{tr("CHƯA ĐƯỢC PHÊ DUYỆT CHÍNH THỨC", "NOT OFFICIALLY APPROVED")}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      {isUserManager
                        ? tr(
                            "Vui lòng rà soát nội dung trước khi bấm phê duyệt để xuất bản tệp PDF và gửi email cho người tham gia.",
                            "Please review the content before approving to publish the PDF and email participants."
                          )
                        : isUserSecretary
                        ? tr(
                            "Thư ký là người trực tiếp biên soạn & hiệu chỉnh biên bản. Sau khi hoàn tất cập nhật các mục, hãy bấm lưu để chuyển Quản lý thẩm định và phê duyệt.",
                            "The Secretary drafts and edits the meeting minutes. After updating the sections, click save so the Manager can review and approve."
                          )
                        : tr(
                            "Biên bản cuộc họp đang trong quá trình hoàn thiện và chờ Quản lý phê duyệt chính thức.",
                            "Meeting minutes are being finalized and awaiting official Manager approval."
                          )}
                    </p>
                  </div>
                </div>
              )}

              {/* Export PDF & Email buttons: only enabled when officially approved */}
              <div className="space-y-2 pt-1">
                <Button
                  type="button"
                  disabled={!minutes.isApproved || isExportingPdf}
                  onClick={handleExportPdf}
                  title={
                    !minutes.isApproved
                      ? tr("Cần phê duyệt chính thức trước khi xuất PDF", "Official approval required before exporting PDF")
                      : undefined
                  }
                  className="w-full h-10 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 text-white font-semibold text-xs rounded-xl shadow-xs gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isExportingPdf ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <FileDown className="size-3.5" />
                  )}
                  <span>
                    {isExportingPdf
                      ? tr("Đang tạo tệp PDF...", "Generating PDF...")
                      : tr("Xuất Tệp PDF Biên Bản", "Export Minutes as PDF")}
                  </span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={
                    !minutes.isApproved ||
                    !meetingId ||
                    sendPdfEmailMutation.isPending ||
                    isEmailBlockedForParticipant
                  }
                  onClick={() => meetingId && sendPdfEmailMutation.mutate(meetingId)}
                  title={
                    !minutes.isApproved
                      ? tr("Cần phê duyệt chính thức trước khi gửi email", "Official approval required before sending email")
                      : isEmailBlockedForParticipant
                      ? tr("Thành viên (Participant) không có quyền gửi email biên bản", "Participants cannot send minutes emails")
                      : undefined
                  }
                  className="w-full h-10 text-xs font-semibold rounded-xl gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {sendPdfEmailMutation.isPending ? (
                    <Loader2 className="size-3.5 animate-spin text-blue-600" />
                  ) : (
                    <Mail className="size-3.5 text-blue-600" />
                  )}
                  <span>
                    {sendPdfEmailMutation.isPending
                      ? tr("Đang gửi Email PDF...", "Sending PDF Email...")
                      : tr("Gửi Email Cho Thành Viên", "Email to Participants")}
                  </span>
                </Button>
              </div>

              {/* Meeting Revisions Card */}
              {meetingId && (
                <div className="pt-2">
                  <MeetingRevisionsCard
                    meetingInformationId={meetingId}
                    meetingTitle={meetingTitle}
                    managers={meetingManagers}
                    canCreate={
                      !minutes.isApproved &&
                      !isReadOnly &&
                      !(isWorkspaceManager && isUserManager) &&
                      (isUserSecretary || isUserManager)
                    }
                    isHost={isUserManager}
                    isWorkspaceManager={isWorkspaceManager}
                    onApproved={async () => {
                      setMinutes((prev) => ({
                        ...prev,
                        isApproved: true,
                        approvedBy: tr("Quản lý", "Manager"),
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

            {highlightedTranscriptIds.length > 0 && (
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-amber-100/80 dark:bg-amber-500/15 border border-amber-400/70 text-xs">
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-amber-900 dark:text-amber-200">
                    {tr("Các đoạn transcript liên quan:", "Related transcript segments:")}{" "}
                  </span>
                  <span className="text-amber-800 dark:text-amber-300 truncate">
                    {highlightSourceLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setHighlightedTranscriptIds([]);
                    setHighlightSourceLabel("");
                  }}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-amber-500/20 hover:bg-amber-500/30 text-amber-900 dark:text-amber-200 transition-colors cursor-pointer"
                >
                  <X className="size-3" />
                  <span>{tr("Bỏ đánh dấu", "Clear")}</span>
                </button>
              </div>
            )}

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
                  const isHighlightedBySource =
                    highlightedTranscriptIds.includes(utt.id) ||
                    (utt.transcriptId ? highlightedTranscriptIds.includes(utt.transcriptId) : false);

                  return (
                    <div
                      key={utt.id}
                      ref={(el) => {
                        utteranceRefs.current[utt.id] = el;
                      }}
                      className={`group p-3.5 rounded-2xl border transition-all space-y-1.5 ${
                        isPlayingThis || isEditingThis
                          ? "bg-blue-50/60 dark:bg-blue-950/40 border-blue-500 shadow-xs ring-1 ring-blue-500/30"
                          : isHighlightedBySource
                          ? "bg-amber-100/90 dark:bg-amber-500/20 border-amber-400 dark:border-amber-400/70 shadow-sm ring-2 ring-amber-400/50"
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
                            <HighlightedUtteranceText text={utt.speaker} keyword={transcriptSearch} />
                          </span>
                          {isHighlightedBySource && (
                            <span className="px-1.5 py-0.5 rounded-md text-[9px] font-semibold bg-amber-400/30 text-amber-900 dark:text-amber-200 border border-amber-500/40 shrink-0">
                              {tr("Liên quan", "Linked")}
                            </span>
                          )}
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
                          {canEditTranscript &&
                            !minutes.isApproved &&
                            !isEditingThis &&
                            (utt.transcriptId || utt.audioSegmentId || utt.segmentId) && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStartEditUtterance(utt);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-muted-foreground hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-500/10 transition-colors cursor-pointer"
                              title={tr("Chỉnh sửa người nói và nội dung lời thoại", "Edit speaker label and utterance text")}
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
                          {(utt.audioSegmentId || utt.segmentId) && (
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-medium text-muted-foreground shrink-0">
                                {tr("Người nói:", "Speaker:")}
                              </span>
                              {!isCustomSpeakerMode ? (
                                <select
                                  value={
                                    speakerOptions.includes(editingUtteranceSpeaker) ||
                                    editingUtteranceSpeaker === utt.speaker
                                      ? editingUtteranceSpeaker
                                      : "__custom__"
                                  }
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    if (val === "__custom__") {
                                      setIsCustomSpeakerMode(true);
                                    } else {
                                      setEditingUtteranceSpeaker(val);
                                    }
                                  }}
                                  className="h-7 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                                >
                                  {!speakerOptions.includes(utt.speaker) && utt.speaker && (
                                    <option value={utt.speaker}>{utt.speaker}</option>
                                  )}
                                  {speakerOptions.map((name) => (
                                    <option key={name} value={name}>
                                      {name}
                                    </option>
                                  ))}
                                  <option value="__custom__">
                                    {tr("+ Nhập tên khác...", "+ Enter custom name...")}
                                  </option>
                                </select>
                              ) : (
                                <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
                                  <input
                                    type="text"
                                    value={editingUtteranceSpeaker}
                                    onChange={(e) => setEditingUtteranceSpeaker(e.target.value)}
                                    placeholder={tr("Nhập tên người nói...", "Enter speaker name...")}
                                    className="h-7 flex-1 rounded-lg border border-blue-400 bg-background px-2.5 text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setIsCustomSpeakerMode(false)}
                                    className="h-7 px-2 text-[11px] text-muted-foreground hover:bg-muted rounded-lg cursor-pointer"
                                  >
                                    {tr("Chọn danh sách", "List")}
                                  </Button>
                                </div>
                              )}
                            </div>
                          )}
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
                                setEditingUtteranceSpeaker("");
                                setIsCustomSpeakerMode(false);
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
                              disabled={
                                updateTranscriptMutation.isPending ||
                                updateAudioSegmentMutation.isPending
                              }
                              onClick={() => {
                                setEditingUtteranceId(null);
                                setEditingUtteranceText("");
                                setEditingUtteranceSpeaker("");
                                setIsCustomSpeakerMode(false);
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
                                updateAudioSegmentMutation.isPending ||
                                (Boolean(utt.transcriptId) && !editingUtteranceText.trim())
                              }
                              onClick={() => handleSaveEditUtterance(utt)}
                              className="h-7 px-3 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-lg gap-1 cursor-pointer"
                            >
                              {updateTranscriptMutation.isPending ||
                              updateAudioSegmentMutation.isPending ? (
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
                            if (canEditTranscript && !minutes.isApproved && utt.transcriptId) {
                              handleStartEditUtterance(utt);
                            }
                          }}
                          className={`text-xs text-muted-foreground leading-relaxed pl-0.5 ${
                            canEditTranscript && !minutes.isApproved && utt.transcriptId
                              ? "cursor-text hover:text-foreground transition-colors"
                              : ""
                          }`}
                          title={
                            canEditTranscript && !minutes.isApproved && utt.transcriptId
                              ? tr("Nhấn vào lời thoại hoặc bấm nút Sửa để chỉnh sửa nội dung", "Click utterance or Edit button to modify text")
                              : undefined
                          }
                        >
                          <HighlightedUtteranceText text={utt.text} keyword={transcriptSearch} />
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
                    <p
                      className="text-[11px] text-muted-foreground truncate"
                      title={card.isGuest ? tr("Khách mời", "Guest") : getMeetingRoleDisplayName(card.role)}
                    >
                      {card.isGuest ? tr("Khách mời", "Guest") : getMeetingRoleDisplayName(card.role)}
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
            {tr("Tổng Quan Cuộc Họp", "Meeting Overview")}
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-muted/10 border border-border/80 space-y-1">
              <span className="text-muted-foreground">{tr("Tên cuộc họp", "Meeting Name")}</span>
              <p className="text-base font-bold text-foreground">
                {meetingDetail?.title || meetingTitle || tr("Chưa cập nhật", "Not updated")}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-muted/10 border border-border/80 space-y-1">
              <span className="text-muted-foreground">{tr("Số người tham gia", "Participants")}</span>
              <p className="text-base font-bold text-foreground">
                {(meetingUsersData?.meetingUsers?.length ?? participants.length) +
                  (meetingGuests || []).filter(
                    (g) => !g.deletedAt && Boolean((g.name || "").trim())
                  ).length}{" "}
                {tr("người", "participant(s)")}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-muted/10 border border-border/80 space-y-1">
              <span className="text-muted-foreground">{tr("Thời lượng cuộc hội thoại", "Conversation Duration")}</span>
              <p className="text-base font-bold text-foreground">
                {durationSeconds > 0
                  ? `${formatSeconds(durationSeconds)} ${tr("phút", "min")}`
                  : tr("Chưa xác định", "Not available")}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-muted/10 border border-border/80 space-y-1.5 text-xs">
            <span className="text-muted-foreground font-medium">
              {tr("Nội dung cuộc họp", "Meeting Content")}
            </span>
            <p className="text-sm text-foreground leading-relaxed whitespace-pre-line">
              {currentMinute?.title ||
                tr(
                  "Tạo biên bản để có đầy đủ thông tin",
                  "Generate meeting minutes for full details"
                )}
            </p>
          </div>
        </div>
      )}

      {/* ================= TAB 5: PDF ================= */}
      {activeTab === "pdf" && (
        <div className="bg-card border border-border/80 rounded-3xl p-4 sm:p-6 shadow-xs space-y-4 animate-in fade-in duration-200 max-w-5xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <FileText className="size-4.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-bold text-foreground truncate">
                    {selectedPdfMinute?.title ||
                      pdfData?.meetingTitle ||
                      tr("Xem trước PDF Biên bản cuộc họp", "Meeting Minutes PDF Preview")}
                  </h4>
                  {activePdfVersion !== undefined && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                      v{activePdfVersion}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {activePdfFilename}
                </p>
              </div>
            </div>

            {meetingId && (
              <div className="flex items-center gap-2 flex-wrap shrink-0">
                {currentMeetingMinutes.length > 0 && (
                  <select
                    value={selectedPdfMinute ? String(selectedPdfMinute.id) : ""}
                    onChange={(e) => setSelectedPdfMinuteId(e.target.value)}
                    aria-label={tr("Chọn phiên bản PDF", "Select PDF version")}
                    className="h-8.5 text-xs font-semibold bg-card border border-border/80 rounded-xl px-2.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer shadow-xs max-w-[220px] truncate"
                  >
                    {currentMeetingMinutes.map((m, idx) => (
                      <option key={m.id} value={String(m.id)}>
                        {m.version !== undefined ? `v${m.version}` : `#${idx + 1}`}
                        {idx === 0 ? ` (${tr("Mới nhất", "Latest")})` : ""}
                        {m.pdfStorage?.originalFileName
                          ? ` - ${m.pdfStorage.originalFileName}`
                          : ""}
                      </option>
                    ))}
                  </select>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isFetchingPdf}
                  onClick={() => refetchPdf()}
                  className="h-8.5 text-xs rounded-xl gap-1.5"
                >
                  <RefreshCw
                    className={`size-3.5 ${isFetchingPdf ? "animate-spin" : ""}`}
                  />
                  <span>{tr("Làm mới", "Refresh")}</span>
                </Button>

                <Button
                  type="button"
                  size="sm"
                  disabled={isViewingLatestPdf && downloadPdfMutation.isPending}
                  onClick={handleDownloadSelectedPdf}
                  className="h-8.5 text-xs rounded-xl gap-1.5"
                >
                  {isViewingLatestPdf && downloadPdfMutation.isPending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Download className="size-3.5" />
                  )}
                  <span>{tr("Tải PDF xuống", "Download PDF")}</span>
                </Button>

                {rawPreviewPdfUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    asChild
                    className="h-8.5 text-xs rounded-xl gap-1.5"
                  >
                    <a
                      href={rawPreviewPdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="size-3.5" />
                      <span>{tr("Mở tab mới", "Open in Tab")}</span>
                    </a>
                  </Button>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-border/80 bg-muted/20 overflow-hidden min-h-[820px] xl:min-h-[1040px] flex items-center justify-center">
            {!meetingId ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                {tr("Không tìm thấy ID cuộc họp.", "Meeting ID not found.")}
              </div>
            ) : isLoadingPdf && !previewPdfUrl ? (
              <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="size-6 animate-spin text-primary" />
                <span>
                  {tr(
                    "Đang tải bản xem trước PDF từ Storage...",
                    "Loading PDF preview from Storage..."
                  )}
                </span>
              </div>
            ) : previewPdfUrl ? (
              <iframe
                src={previewPdfUrl}
                title={pdfData?.filename || "Meeting Minutes PDF"}
                className="w-full h-[85vh] min-h-[820px] xl:min-h-[1040px] border-0"
              />
            ) : (
              <div className="p-8 text-center space-y-2 text-xs text-muted-foreground">
                <FileText className="size-8 mx-auto opacity-40" />
                <p>
                  {tr(
                    "Chưa có bản PDF nào cho cuộc họp này. Hãy thử làm mới hoặc xuất biên bản.",
                    "No PDF available for this meeting yet. Try refreshing or exporting minutes."
                  )}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
