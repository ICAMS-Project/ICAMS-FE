import { useState, useMemo } from "react";
import { useParams, useLocation, useSearchParams, Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, ShieldAlert, UserPlus } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { QUERY_KEYS } from "@/shared/constants";
import {
  MeetingWorkflowStepper,
  type WorkflowStep,
} from "../components/workflow/MeetingWorkflowStepper";
import {
  Step1Upload,
  type Step1FormData,
  type ParticipantItem,
} from "../components/workflow/Step1Upload";
import { Step2AiAnalysis } from "../components/workflow/Step2AiAnalysis";
import { Step3ReviewApprove } from "../components/workflow/Step3ReviewApprove";
import { MeetingRoleTour } from "@/shared/components/common/MeetingRoleTour";
import { AddMeetingInformationUserModal } from "../components/AddMeetingInformationUserModal";
import { useMeetingInformationDetail, useMeetingInformationUsers } from "../hooks";
import { useWorkspaceDetail, useMyWorkspaces } from "@/features/workspaces/hooks";
import { audioUploadService } from "@/features/audio-uploads/services";
import { useAudioUploadsByMeeting } from "@/features/audio-uploads/hooks/useAudioUploads";
import { useAudioSegmentsByUpload } from "@/features/audio-segments/hooks/useAudioSegments";
import { useTranscripts } from "@/features/transcripts/hooks/useTranscripts";
import { isDeletedVoiceSampleStatus } from "@/features/voice-samples/utils/status";
import { useAuthStore } from "@/features/auth/store";
import {
  isSecretary,
  isManager,
  isSystemAdmin,
  getMeetingRoleDisplayName,
} from "@/shared/utils/role";
import { getMeetingAudioInfo } from "../utils/audio";
import { useVoiceSamples } from "@/features/voice-samples/hooks/useVoiceSamples";
import {
  useMeetingMinutes,
  useMyMeetingMinutes,
} from "@/features/meeting-minutes/hooks/useMeetingMinutes";
import { useTranslation } from "@/shared/i18n";
import { toast } from "sonner";

const PRIORITY_MAP: Record<string, number> = {
  manager: 1,
  host: 1,
  "người chủ trì": 1,
  secretary: 2,
  "thư ký": 2,
  participant: 3,
  "người tham gia": 3,
};

const getParticipantsList = (
  workspaceData: unknown,
  meetingMembers: { userId: string; meetingRole?: string | null; user?: { fullName?: string; email?: string; profilePicture?: string; avatar?: string } }[],
  isEnglish: boolean
): ParticipantItem[] => {
  const ws = workspaceData as { workspaceUsers?: { userId: string; workspaceRole: string; user?: { fullName?: string; email?: string; profilePicture?: string; avatar?: string } }[] } | undefined;
  const wsUsers = ws?.workspaceUsers || [];

  const meetingMemberMap = new Map<string, (typeof meetingMembers)[0]>();
  meetingMembers.forEach((mu) => {
    meetingMemberMap.set(mu.userId, mu);
  });

  const getRole = (userId: string) => {
    const assigned = meetingMemberMap.get(userId);
    if (assigned?.meetingRole) {
      return getMeetingRoleDisplayName(assigned.meetingRole, isEnglish);
    }
    return getMeetingRoleDisplayName("Participant", isEnglish);
  };

  const wsUserMap = new Map<string, (typeof wsUsers)[0]>();
  wsUsers.forEach((wu) => {
    wsUserMap.set(String(wu.userId), wu);
  });

  let list: ParticipantItem[];

  if (meetingMembers.length > 0) {
    list = meetingMembers.map((mu) => {
      const userObj = mu.user || wsUserMap.get(String(mu.userId))?.user;
      const name =
        userObj?.fullName ||
        userObj?.email ||
        (isEnglish ? "Participant" : "Người tham gia");

      return {
        id: mu.userId,
        name,
        role: getMeetingRoleDisplayName(mu.meetingRole || "Participant", isEnglish),
        email: userObj?.email,
        avatarUrl: userObj?.profilePicture || userObj?.avatar,
      };
    });
  } else {
    list = wsUsers.map((wu) => {
      const userObj = wu.user;
      const name =
        userObj?.fullName ||
        userObj?.email ||
        (isEnglish ? "Participant" : "Người tham gia");
      const roleLabel = getRole(wu.userId);

      return {
        id: wu.userId,
        name,
        role: roleLabel,
        email: userObj?.email,
        avatarUrl: userObj?.profilePicture || userObj?.avatar,
      };
    });
  }

  return [...list].sort((a, b) => {
    const pA = PRIORITY_MAP[a.role.toLowerCase()] || 99;
    const pB = PRIORITY_MAP[b.role.toLowerCase()] || 99;
    return pA - pB;
  });
};

export default function MeetingDetailPage() {
  const { meetingId, id } = useParams<{
    meetingId?: string;
    id?: string;
  }>();
  const currentMeetingId = meetingId || id || "";

  return <MeetingDetailContent key={currentMeetingId} />;
}

function MeetingDetailContent() {
  const { tr, isEnglish } = useTranslation();
  const { meetingId, id, workspaceId } = useParams<{
    meetingId?: string;
    id?: string;
    workspaceId?: string;
  }>();
  const currentMeetingId = meetingId || id || "";

  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const isAdminPath = location.pathname.startsWith("/admin");

  const [currentStep, setCurrentStep] = useState<WorkflowStep>(() => {
    const tab = searchParams.get("tab");
    if (tab === "minutes" || tab === "revisions" || tab === "transcripts") {
      return 3;
    }
    return 1;
  });

  const tabParam = searchParams.get("tab");
  const [prevTabParam, setPrevTabParam] = useState(tabParam);
  const [prevLocationKey, setPrevLocationKey] = useState(location.key);
  if (tabParam !== prevTabParam || location.key !== prevLocationKey) {
    if (tabParam !== prevTabParam) setPrevTabParam(tabParam);
    if (location.key !== prevLocationKey) setPrevLocationKey(location.key);
    if (tabParam === "minutes" || tabParam === "revisions" || tabParam === "transcripts") {
      setCurrentStep(3);
    } else if (tabParam === "audio") {
      setCurrentStep(1);
    }
  }
  const [isAiComplete, setIsAiComplete] = useState(false);
  const [isManageUsersOpen, setIsManageUsersOpen] = useState(false);

  // User Auth & Meeting Role Verification
  const currentUserId = useAuthStore((s) => s.userId || s.user?.id);
  const currentUserSystemRole = useAuthStore((s) => s.role);

  // Queries
  const { data: meetingDetail, isLoading: isLoadingMeeting } =
    useMeetingInformationDetail(currentMeetingId);
  const { data: meetingUsersData, isLoading: isLoadingMeetingUsers } =
    useMeetingInformationUsers(currentMeetingId);
  const { data: rawMyWorkspaces, isLoading: isLoadingMyWorkspaces } =
    useMyWorkspaces();
  const { data: voiceSamples } = useVoiceSamples();
  const { data: allMeetingMinutes, isLoading: isLoadingAllMinutes } = useMeetingMinutes();
  const { data: myMeetingMinutes, isLoading: isLoadingMyMinutes } = useMyMeetingMinutes();
  const { data: meetingUploads } = useAudioUploadsByMeeting(currentMeetingId);

  // Extract structured audio info from meetingDetail (presigned audioUrl, storage, etc.)
  const rawAudioInfo = useMemo(() => getMeetingAudioInfo(meetingDetail), [meetingDetail]);

  const latestMeetingUpload = useMemo(() => {
    if (meetingUploads && Array.isArray(meetingUploads) && meetingUploads.length > 0) {
      return meetingUploads[0];
    }
    return null;
  }, [meetingUploads]);

  const audioInfo = useMemo(() => {
    if (rawAudioInfo.hasAudio && rawAudioInfo.latestUploadId) {
      return rawAudioInfo;
    }
    if (latestMeetingUpload) {
      const storage = latestMeetingUpload.storageObject || null;
      const durationSec = latestMeetingUpload.durationSeconds || rawAudioInfo.durationSeconds || 0;
      const mins = Math.floor(durationSec / 60);
      const secs = Math.floor(durationSec % 60);
      const formattedDur =
        durationSec > 0
          ? `${mins}:${String(secs).padStart(2, "0")}`
          : rawAudioInfo.formattedDuration;
      return {
        ...rawAudioInfo,
        hasAudio: true,
        audioUrl: rawAudioInfo.audioUrl || latestMeetingUpload.url || null,
        latestUploadId:
          rawAudioInfo.latestUploadId ||
          (latestMeetingUpload.id ? String(latestMeetingUpload.id) : ""),
        fileName:
          rawAudioInfo.fileName !== "Bản ghi âm cuộc họp"
            ? rawAudioInfo.fileName
            : storage?.originalFileName || storage?.objectKey || rawAudioInfo.fileName,
        durationSeconds: durationSec,
        formattedDuration: formattedDur,
      };
    }
    return rawAudioInfo;
  }, [rawAudioInfo, latestMeetingUpload]);

  const meetingMembers = useMemo(() => {
    return (
      meetingUsersData?.meetingUsers ||
      meetingDetail?.meetingUsers ||
      []
    );
  }, [meetingUsersData, meetingDetail]);

  // Determine current user's role in this meeting
  const currentUserMeetingMember = useMemo(() => {
    if (!currentUserId || meetingMembers.length === 0) return null;
    return meetingMembers.find(
      (m) => String(m.userId) === String(currentUserId)
    );
  }, [currentUserId, meetingMembers]);

  const isAdminViewOnly = isSystemAdmin(currentUserSystemRole);
  const currentUserMeetingRole = currentUserMeetingMember?.meetingRole || null;
  const isUserSecretary = !isAdminViewOnly && isSecretary(currentUserMeetingRole);
  const isUserManager =
    !isAdminViewOnly && !isUserSecretary && isManager(currentUserMeetingRole);
  const canUpload = !isAdminViewOnly && isUserSecretary;

  // Find assigned secretary name if present
  const secretaryMember = useMemo(() => {
    return meetingMembers.find((m) => isSecretary(m.meetingRole));
  }, [meetingMembers]);

  const secretaryName = useMemo(() => {
    if (!secretaryMember) return null;
    return (
      secretaryMember.user?.fullName ||
      secretaryMember.user?.email ||
      "Thư ký đã phân công"
    );
  }, [secretaryMember]);

  const targetWorkspaceId =
    workspaceId || meetingDetail?.workspaceId || meetingDetail?.workspace?.id || "";

  const { data: workspaceData, isLoading: isLoadingWorkspace } =
    useWorkspaceDetail(targetWorkspaceId);

  const myWorkspacesList = useMemo(() => {
    if (Array.isArray(rawMyWorkspaces)) return rawMyWorkspaces;
    const wrapped = rawMyWorkspaces as unknown as { data?: unknown } | undefined;
    return Array.isArray(wrapped?.data) ? (wrapped.data as Array<{ id: string }>) : [];
  }, [rawMyWorkspaces]);

  const canAccessMeeting = useMemo(() => {
    if (isSystemAdmin(currentUserSystemRole)) return true;
    const uid = String(currentUserId || "").trim();
    if (!uid || !meetingDetail) return false;

    if (String(meetingDetail.creatorId || "").trim() === uid) return true;
    if (meetingMembers.some((m) => String(m.userId) === uid)) return true;

    const wsUsers =
      (workspaceData as { workspaceUsers?: { userId: string }[] } | undefined)
        ?.workspaceUsers || [];
    if (wsUsers.some((u) => String(u.userId) === uid)) return true;

    if (
      targetWorkspaceId &&
      myWorkspacesList.some((w) => String(w.id) === String(targetWorkspaceId))
    ) {
      return true;
    }

    return false;
  }, [
    currentUserSystemRole,
    currentUserId,
    meetingDetail,
    meetingMembers,
    workspaceData,
    targetWorkspaceId,
    myWorkspacesList,
  ]);

  const isUserWorkspaceManager = useMemo(() => {
    if (isSystemAdmin(currentUserSystemRole)) return true;
    if (!currentUserId) return false;
    const ws = workspaceData as
      | { workspaceUsers?: { userId: string; workspaceRole: string }[] }
      | undefined;
    const wsMember = ws?.workspaceUsers?.find(
      (u) => String(u.userId) === String(currentUserId)
    );
    const wsRole = (wsMember?.workspaceRole || "").trim().toLowerCase();
    return (
      wsRole === "mana" ||
      wsRole === "manager" ||
      wsRole === "admin" ||
      wsRole === "owner"
    );
  }, [workspaceData, currentUserId, currentUserSystemRole]);

  // Extract participants: STRICTLY from current workspace, with meeting role if assigned!
  const participants: ParticipantItem[] = useMemo(() => {
    return getParticipantsList(workspaceData, meetingMembers, isEnglish);
  }, [workspaceData, meetingMembers, isEnglish]);

  // Audio Upload & AI Analysis State
  const [isAudioUploaded, setIsAudioUploaded] = useState(false);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadStage, setUploadStage] = useState("");
  const [audioUploadId, setAudioUploadId] = useState<string>("");

  const activeAudioUploadId = useMemo(() => {
    if (audioUploadId) return String(audioUploadId);
    if (latestMeetingUpload?.id) return String(latestMeetingUpload.id);
    if (audioInfo.latestUploadId) return String(audioInfo.latestUploadId);
    const detail = meetingDetail as Record<string, unknown> | undefined;
    if (detail?.audioUploadId) return String(detail.audioUploadId);
    if (detail?.audioUpload && typeof detail.audioUpload === "object" && "id" in detail.audioUpload) {
      return String((detail.audioUpload as { id: unknown }).id);
    }
    if (detail?.audio_upload_id) return String(detail.audio_upload_id);
    const uploads = Array.isArray(detail?.audioUploads) ? detail.audioUploads : [];
    if (uploads.length > 0 && uploads[0] && typeof uploads[0] === "object" && "id" in uploads[0]) {
      return String((uploads[0] as { id: unknown }).id);
    }
    return "";
  }, [audioUploadId, latestMeetingUpload, audioInfo.latestUploadId, meetingDetail]);

  const { data: audioSegmentsData, isLoading: isLoadingSegments } =
    useAudioSegmentsByUpload(activeAudioUploadId);
  const { data: apiTranscripts, isLoading: isLoadingTranscripts } = useTranscripts();

  const combinedMeetingMinutes = useMemo(() => {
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

  const validMeetingUploadIds = useMemo(() => {
    const set = new Set<string>();
    if (activeAudioUploadId) set.add(String(activeAudioUploadId).trim().toLowerCase());
    if (Array.isArray(meetingUploads)) {
      meetingUploads.forEach((u) => {
        if (u?.id) set.add(String(u.id).trim().toLowerCase());
      });
    }
    if (Array.isArray(audioInfo.allUploads)) {
      audioInfo.allUploads.forEach((u) => {
        if (u?.id) set.add(String(u.id).trim().toLowerCase());
      });
    }
    return set;
  }, [activeAudioUploadId, meetingUploads, audioInfo.allUploads]);

  const segmentIdSet = useMemo(() => {
    const set = new Set<string>();
    if (Array.isArray(audioSegmentsData)) {
      audioSegmentsData.forEach((s) => {
        if (s?.id) set.add(String(s.id).trim().toLowerCase());
      });
    }
    return set;
  }, [audioSegmentsData]);

  const hasTranscriptContent = useMemo(() => {
    if (!Array.isArray(apiTranscripts) || apiTranscripts.length === 0) {
      return false;
    }
    const targetUploadId = String(activeAudioUploadId || "").trim().toLowerCase();
    if (!targetUploadId && validMeetingUploadIds.size === 0 && segmentIdSet.size === 0) {
      return false;
    }

    return apiTranscripts.some((t) => {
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

      if (targetUploadId) {
        if (tUploadId) return tUploadId === targetUploadId;
        if (segId && segmentIdSet.has(segId)) return true;
        return false;
      }

      if (tUploadId && validMeetingUploadIds.has(tUploadId)) return true;
      if (segId && segmentIdSet.has(segId)) return true;
      return false;
    });
  }, [apiTranscripts, activeAudioUploadId, validMeetingUploadIds, segmentIdSet]);

  const hasMeetingMinutesForThisMeeting = useMemo(() => {
    if (combinedMeetingMinutes.length === 0) return false;
    const targetMeetingId = String(currentMeetingId || "").trim().toLowerCase();
    const justUploadedId = String(audioUploadId || "").trim().toLowerCase();

    return combinedMeetingMinutes.some((m) => {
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

      // Nếu người dùng vừa tải file ghi âm mới trong phiên này, chỉ coi là đã có biên bản nếu biên bản thuộc đúng audioUploadId mới đó
      if (justUploadedId) {
        return Boolean(mAudioUploadId && mAudioUploadId === justUploadedId);
      }

      if (targetMeetingId && mMeetingId && mMeetingId === targetMeetingId) return true;
      if (mAudioUploadId && validMeetingUploadIds.has(mAudioUploadId)) return true;
      return false;
    });
  }, [combinedMeetingMinutes, currentMeetingId, audioUploadId, validMeetingUploadIds]);

  const isStep1Done = Boolean(isAudioUploaded || audioInfo.hasAudio);
  const isStep2Done = Boolean(
    isAiComplete ||
    hasTranscriptContent ||
    hasMeetingMinutesForThisMeeting
  );
  const isStep3Done = Boolean(
    isStep1Done && hasTranscriptContent && hasMeetingMinutesForThisMeeting
  );

  const isMeetingApproved = useMemo(() => {
    if (
      String(meetingDetail?.latestMeetingMinute?.status || "").toLowerCase() ===
      "approved"
    ) {
      return true;
    }
    const targetMeetingId = String(currentMeetingId || "").trim().toLowerCase();
    return combinedMeetingMinutes.some((m) => {
      const mRec = m as unknown as Record<string, unknown>;
      const mMeetingId = String(
        m.meetingId || mRec.meeting_id || mRec.meetingInformationId || ""
      )
        .trim()
        .toLowerCase();
      const mAudioUploadId = String(
        m.audioUploadId || m.audioUpload?.id || mRec.audio_upload_id || ""
      )
        .trim()
        .toLowerCase();
      const belongsToMeeting =
        (targetMeetingId && mMeetingId === targetMeetingId) ||
        (mAudioUploadId && validMeetingUploadIds.has(mAudioUploadId));
      return (
        belongsToMeeting &&
        String(m.status || "").toLowerCase() === "approved"
      );
    });
  }, [
    meetingDetail,
    combinedMeetingMinutes,
    currentMeetingId,
    validMeetingUploadIds,
  ]);

  const effectiveCanUpload = canUpload && !isMeetingApproved;
  const isParticipantReadOnly = Boolean(
    currentUserMeetingRole && !isUserSecretary && !isUserManager
  );

  // Tự động xác định bước hiện tại khi vào cuộc họp (nếu không có ?tab= chỉ định)
  const [resolvedStepMeetingId, setResolvedStepMeetingId] = useState<string | null>(null);
  const isInitialStepDataReady =
    !isLoadingMeeting &&
    !isLoadingAllMinutes &&
    !isLoadingMyMinutes &&
    !isLoadingTranscripts &&
    (!activeAudioUploadId || !isLoadingSegments);

  if (
    currentMeetingId &&
    !tabParam &&
    resolvedStepMeetingId !== currentMeetingId &&
    isInitialStepDataReady
  ) {
    setResolvedStepMeetingId(currentMeetingId);
    if (hasMeetingMinutesForThisMeeting && isStep1Done) {
      setCurrentStep(3);
    } else if (hasTranscriptContent) {
      setCurrentStep(2);
    } else {
      setCurrentStep(1);
    }
  }

  const startAnalysis = () => {
    if (!canUpload) {
      toast.error(
        "Quyền truy cập bị từ chối: Chỉ Thư ký cuộc họp (Secretary) mới có quyền tải lên bản ghi âm và bắt đầu xử lý AI!"
      );
      return;
    }

    const rawFile = formData.audioFile?.file;
    if (!rawFile) {
      toast.warning("Vui lòng chọn file ghi âm cuộc họp trước khi bấm Tải bản ghi!");
      return;
    }

    if (!currentMeetingId) {
      toast.error("Không tìm thấy thông tin cuộc họp để liên kết file!");
      return;
    }

    if (formData.selectedParticipantIds.length === 0) {
      toast.warning(
        "Vui lòng chọn ít nhất một người tham gia cuộc họp để AI phân tích giọng nói!"
      );
      return;
    }

    // Kiểm tra xem tất cả người được chọn đã có voice profile chưa
    if (voiceSamples && Array.isArray(voiceSamples)) {
      const selectedParts = participants.filter((p) =>
        formData.selectedParticipantIds.includes(p.id)
      );

      const missing = selectedParts.filter((p) => {
        const pId = String(p.id).trim();
        const pEmail = (p.email || "").trim().toLowerCase();

        return !voiceSamples.some((s) => {
          if (isDeletedVoiceSampleStatus(s.sampleStatus)) return false;
          const sUserId = s.userId ? String(s.userId).trim() : "";
          const sObjUserId = s.user?.id ? String(s.user.id).trim() : "";
          const sSpeakerId = s.speakerId ? String(s.speakerId).trim() : "";
          const sSpeakerObjId = s.speaker?.id ? String(s.speaker.id).trim() : "";

          if (
            (sUserId && sUserId === pId) ||
            (sObjUserId && sObjUserId === pId) ||
            (sSpeakerId && sSpeakerId === pId) ||
            (sSpeakerObjId && sSpeakerObjId === pId)
          ) {
            return true;
          }

          if (pEmail) {
            const sEmail = (s.user?.email || s.speaker?.email || "").trim().toLowerCase();
            if (sEmail && sEmail === pEmail) {
              return true;
            }
          }

          return false;
        });
      });

      if (missing.length > 0) {
        const missingNames = missing.map((m) => m.name).join(", ");
        toast.error(
          `Không thể tải lên: Có ${missing.length} người tham gia chưa có mẫu giọng nói (Voice Profile): ${missingNames}. Vui lòng tạo mẫu giọng cho họ hoặc bỏ chọn trước khi tiếp tục!`
        );
        return;
      }
    }

    // Keep user on Step 1 while uploading and processing with real SSE!
    setIsUploadingAudio(true);
    setUploadProgress(0);
    setUploadMessage("Bắt đầu xử lý file ghi âm...");
    setUploadStage("start");

    audioUploadService
      .uploadWithSSE({
        file: rawFile,
        meetingId: currentMeetingId,
        onProgress: (p, msg, stage) => {
          setUploadProgress(p);
          if (msg) setUploadMessage(msg);
          if (stage) setUploadStage(stage);
        },
        onMessage: (data) => {
          console.log("Audio Upload SSE data:", data);
        },
        onComplete: (completedData: unknown) => {
          const comp = completedData as Record<string, unknown> | undefined;
          const compData = comp?.data as Record<string, unknown> | undefined;
          const compAudio = (compData?.audioUpload || comp?.audioUpload) as Record<string, unknown> | undefined;
          const id =
            compAudio?.id ||
            compData?.audioUploadId ||
            comp?.audioUploadId ||
            compData?.id ||
            comp?.id ||
            "";
          if (id) {
            setAudioUploadId(String(id));
          }
          setIsUploadingAudio(false);
          setIsAudioUploaded(true);
          setIsAiComplete(false);
          setUploadProgress(100);
          const successMsg =
            String(compData?.message || comp?.message || "Đã upload audio và gửi task lên RabbitMQ. AI đang xử lý ngầm và sẵn sàng để phân tích.");
          setUploadMessage(successMsg);
          toast.success(
            "Tải lên biên bản thành công, xin hãy chờ một lúc để hệ thống nhận diện và phân tách file âm thanh.",
            { id: `audio-upload-complete-${currentMeetingId}` }
          );

          // Invalidate cache to refetch updated meeting detail with presigned audioUrl
          queryClient.invalidateQueries({
            queryKey: QUERY_KEYS.AUDIO_UPLOADS,
          });
          queryClient.invalidateQueries({
            queryKey: QUERY_KEYS.MEETING_INFORMATION_DETAIL(currentMeetingId),
          });
          queryClient.invalidateQueries({
            queryKey: QUERY_KEYS.MEETING_INFORMATION,
          });
          if (targetWorkspaceId) {
            queryClient.invalidateQueries({
              queryKey: QUERY_KEYS.WORKSPACE_MEETING_INFORMATION(targetWorkspaceId),
            });
          }
        },
        onError: (err: unknown) => {
          console.error("Audio upload error:", err);
          setIsUploadingAudio(false);
          const msg = (err instanceof Error ? err.message : (err as { message?: string })?.message) || "Tải lên bản ghi thất bại. Vui lòng thử lại!";
          toast.error(msg);
        },
      })
      .catch((err) => {
        console.error("Upload stream failure:", err);
        setIsUploadingAudio(false);
      });
  };

  const handleStepChange = (targetStep: WorkflowStep) => {
    if (targetStep > 1 && !isAudioUploaded && !audioInfo.hasAudio) {
      toast.warning(
        "Vui lòng tải lên file ghi âm cuộc họp trước khi chuyển sang bước tiếp theo!"
      );
      return;
    }
    setCurrentStep(targetStep);
  };

  // Step 1 Form Data
  const [formData, setFormData] = useState<Step1FormData>({
    title: "",
    date: "",
    workspaceName: "",
    startTime: "10:00",
    description: "",
    audioFile: null,
    selectedParticipantIds: [],
  });

  // Sync original meeting information details & audio into form during render
  const [prevMeetingDetail, setPrevMeetingDetail] = useState(meetingDetail);
  if (meetingDetail && meetingDetail !== prevMeetingDetail) {
    setPrevMeetingDetail(meetingDetail);
    const scheduled = meetingDetail.scheduledStart
      ? new Date(meetingDetail.scheduledStart)
      : null;

    // Reliable local YYYY-MM-DD format
    const dateStr = scheduled ? scheduled.toLocaleDateString("en-CA") : "";
    const startHours = scheduled ? String(scheduled.getHours()).padStart(2, "0") : "10";
    const startMinutes = scheduled ? String(scheduled.getMinutes()).padStart(2, "0") : "00";
    const startTimeStr = `${startHours}:${startMinutes}`;

    const wsName = workspaceData?.name || meetingDetail.workspace?.name || "";

    setFormData((prev) => ({
      ...prev,
      title: meetingDetail.title || prev.title,
      date: dateStr || prev.date,
      startTime: startTimeStr,
      description: meetingDetail.description ?? prev.description,
      workspaceName: wsName || prev.workspaceName,
      audioFile: prev.audioFile?.file
        ? prev.audioFile
        : audioInfo.hasAudio
        ? {
            name: audioInfo.fileName || "Bản ghi âm cuộc họp",
            size: audioInfo.fileSize,
            duration: audioInfo.formattedDuration,
          }
        : prev.audioFile,
    }));
  }

  // Sync workspace name when workspace loads
  const [prevWorkspaceName, setPrevWorkspaceName] = useState(workspaceData?.name);
  if (workspaceData?.name && workspaceData.name !== prevWorkspaceName) {
    setPrevWorkspaceName(workspaceData.name);
    setFormData((prev) => ({
      ...prev,
      workspaceName: workspaceData.name,
    }));
  }

  // Sync selected participant IDs from meeting users
  const [prevMembersLen, setPrevMembersLen] = useState(0);
  if (meetingMembers.length > 0 && meetingMembers.length !== prevMembersLen) {
    setPrevMembersLen(meetingMembers.length);
    setFormData((prev) => ({
      ...prev,
      selectedParticipantIds: meetingMembers.map((m) => m.userId),
    }));
  }

  // Sync audio uploaded status
  const [prevHasAudio, setPrevHasAudio] = useState(audioInfo.hasAudio);
  if (audioInfo.hasAudio && !prevHasAudio) {
    setPrevHasAudio(true);
    setIsAudioUploaded(true);
    if (audioInfo.latestUploadId) {
      setAudioUploadId(audioInfo.latestUploadId);
    }
  }


  const backUrl = targetWorkspaceId
    ? isAdminPath
      ? `/admin/workspaces/${targetWorkspaceId}`
      : `/workspaces/${targetWorkspaceId}`
    : isAdminPath
    ? "/admin/workspaces"
    : "/workspaces";

  const isLoading = isLoadingMeeting && !meetingDetail;
  const isCheckingAccess =
    isLoadingMeeting ||
    (!isSystemAdmin(currentUserSystemRole) &&
      !canAccessMeeting &&
      (isLoadingMeetingUsers ||
        (Boolean(targetWorkspaceId) &&
          (isLoadingWorkspace || isLoadingMyWorkspaces))));

  if (isCheckingAccess) {
    return (
      <div className="flex h-96 w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="size-8 animate-spin text-primary" />
          <p className="text-xs font-semibold text-muted-foreground">
            {tr("Đang kiểm tra quyền truy cập cuộc họp...", "Verifying meeting access...")}
          </p>
        </div>
      </div>
    );
  }

  const isMeetingPaused = Boolean(
    meetingDetail && (meetingDetail.status || "").toLowerCase() !== "active"
  );
  const isBlockedByPausedStatus = isMeetingPaused && !isUserWorkspaceManager;

  if (!meetingDetail || !canAccessMeeting || isBlockedByPausedStatus) {
    return (
      <div className="p-8 max-w-2xl mx-auto text-center space-y-4">
        <div className="size-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
          <ShieldAlert className="size-6" />
        </div>
        <h2 className="text-base font-bold text-foreground">
          {isBlockedByPausedStatus
            ? tr("Cuộc họp đang tạm ngưng", "Meeting is Paused")
            : tr("Không có quyền truy cập cuộc họp", "Meeting Access Denied")}
        </h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {isBlockedByPausedStatus
            ? tr(
                "Chỉ Quản lý Workspace mới có quyền truy cập cuộc họp đang ở trạng thái tạm ngưng.",
                "Only Workspace Managers can view a meeting that is currently paused."
              )
            : tr(
                "Bạn không được mời tham gia cuộc họp này hoặc cuộc họp không tồn tại.",
                "You were not invited to this meeting or it does not exist."
              )}
        </p>
        <Link to={isAdminPath ? "/admin/workspaces" : "/workspaces"}>
          <Button variant="outline" size="sm">
            <ArrowLeft className="mr-2 size-3.5" />
            {tr("Quay lại Không gian làm việc", "Back to Workspaces")}
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6 animate-in fade-in duration-200">
      {/* Top Header & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/70">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5 mb-0.5">
            {((location.state as { fromSearch?: string } | null)?.fromSearch ||
              searchParams.get("transcriptId")) && (
              <Link
                to={
                  (location.state as { fromSearch?: string } | null)
                    ?.fromSearch ||
                  `${isAdminPath ? "/admin/workspaces" : "/workspaces"}/transcripts/search`
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors group"
              >
                <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
                <span>
                  {tr("Quay lại trang tìm kiếm", "Back to Search Results")}
                </span>
              </Link>
            )}
            <Link
              to={backUrl}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors group"
            >
              <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
              <span>
                {tr("Quay lại Không gian làm việc", "Back to Workspace")}
                {formData.workspaceName ? ` (${formData.workspaceName})` : ""}
              </span>
            </Link>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {formData.title || tr("Chi Tiết Cuộc Họp", "Meeting Details")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {tr(
              "Quy trình 3 bước xử lý: Tải file ghi âm • Phân tích AI sinh trắc học • Thẩm định và duyệt biên bản.",
              "3-step workflow: Upload audio recording • Biometric AI analysis • Review & approve minutes."
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {currentUserMeetingRole ? (
            <>
              <span
                data-tour-id="meeting-role-badge"
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border ${
                  isUserSecretary
                    ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20"
                    : isManager(currentUserMeetingRole)
                    ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                    : "bg-muted text-muted-foreground border-border"
                }`}
              >
                <span>
                  {tr("Vai trò:", "Role:")}{" "}
                  {getMeetingRoleDisplayName(currentUserMeetingRole, isEnglish)}
                </span>
                {isUserSecretary && <span>{tr("(Được quyền Up)", "(Can Upload)")}</span>}
              </span>
              <MeetingRoleTour
                userMeetingRole={currentUserMeetingRole}
                currentStep={currentStep}
                isAiCompleted={meetingUploads?.some((u) => u.processingStatus === "completed") ?? false}
              />
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-amber-500/10 text-amber-600 border border-amber-500/20">
              {tr("Chưa tham gia cuộc họp", "Not in meeting")}
            </span>
          )}

          {isMeetingApproved ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
              {tr("Đã phê duyệt • Chỉ xem", "Approved • View Only")}
            </span>
          ) : isAdminViewOnly ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20">
              {tr("Quản trị viên • Chỉ xem", "Admin • View Only")}
            </span>
          ) : null}

          {!isMeetingApproved &&
            !isParticipantReadOnly &&
            !isAdminViewOnly &&
            !isUserSecretary &&
            !isUserManager && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsManageUsersOpen(true)}
              className="text-xs font-semibold rounded-xl gap-1.5"
              title={tr("Quản lý thành viên & phân công Thư ký", "Manage participants & assign Secretary")}
            >
              <UserPlus className="size-3.5" />
              <span>{tr("Thành viên", "Participants")}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Stepper (3 Steps matching Screenshots) */}
      <MeetingWorkflowStepper
        currentStep={currentStep}
        onStepChange={handleStepChange}
        isAudioUploaded={isStep1Done}
        isAiComplete={isStep2Done}
        isMinutesComplete={isStep3Done}
      />

      {/* Loading state for initial meeting information fetch */}
      {isLoading && (
        <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span>{tr("Đang tải thông tin cuộc họp...", "Loading meeting details...")}</span>
        </div>
      )}

      {/* ================= STEP 1: TẢI FILE GHI ÂM (IMAGE 1) ================= */}
      {currentStep === 1 && !isLoading && (
        <Step1Upload
          meetingId={currentMeetingId}
          formData={formData}
          setFormData={setFormData}
          availableParticipants={participants}
          onStartAnalysis={startAnalysis}
          canUpload={effectiveCanUpload}
          isReadOnly={isMeetingApproved || isAdminViewOnly}
          userMeetingRole={currentUserMeetingRole}
          secretaryName={secretaryName}
          onOpenManageUsers={
            !isMeetingApproved &&
            !isAdminViewOnly &&
            !isParticipantReadOnly &&
            !isUserSecretary &&
            !isUserManager
              ? () => setIsManageUsersOpen(true)
              : undefined
          }
          isUploading={isUploadingAudio}
          uploadProgress={uploadProgress}
          uploadMessage={uploadMessage}
          uploadStage={uploadStage}
          isAudioUploaded={isStep1Done}
          onGoToStep2={() => setCurrentStep(2)}
          audioInfo={audioInfo}
          audioUrl={audioInfo.audioUrl}
        />
      )}

      {/* ================= STEP 2: PHÂN TÍCH AI (IMAGE 2 & IMAGE 3) ================= */}
      {currentStep === 2 && (
        <Step2AiAnalysis
          meetingId={currentMeetingId}
          meetingTitle={formData.title}
          audioFileName={formData.audioFile?.name || audioInfo.fileName || "Bản ghi âm cuộc họp"}
          audioUploadId={activeAudioUploadId}
          onBackToStep1={() => setCurrentStep(1)}
          isInitialComplete={isStep2Done}
          isReadOnly={isMeetingApproved || isParticipantReadOnly || isAdminViewOnly}
          autoStart={false}
          onAnalysisComplete={() => {
            setIsAiComplete(true);
          }}
          onGoToReview={(mode?: string) => {
            setIsAiComplete(true);
            if (mode === "generating") {
              setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                next.set("tab", "minutes");
                next.set("generating", "true");
                return next;
              });
            }
            setCurrentStep(3);
          }}
        />
      )}

      {/* ================= STEP 3: THẨM ĐỊNH & DUYỆT (IMAGE 4) ================= */}
      {currentStep === 3 && (
        <Step3ReviewApprove
          meetingId={currentMeetingId}
          meetingTitle={formData.title}
          audioFileName={formData.audioFile?.name || audioInfo.fileName || "reviewNhomLan1.wav"}
          workspaceName={formData.workspaceName}
          audioUrl={audioInfo.audioUrl}
          durationSeconds={audioInfo.durationSeconds}
          audioUploadId={activeAudioUploadId}
          participants={participants}
          userMeetingRole={currentUserMeetingRole}
          isSecretary={isUserSecretary}
          isManager={isUserManager}
          isWorkspaceManager={!isAdminViewOnly && isUserWorkspaceManager}
          isReadOnly={isMeetingApproved || isParticipantReadOnly || isAdminViewOnly}
        />
      )}

      {/* Manage Members Modal */}
      <AddMeetingInformationUserModal
        meetingInformationId={currentMeetingId}
        meetingTitle={formData.title}
        workspaceId={targetWorkspaceId}
        open={isManageUsersOpen}
        onOpenChange={setIsManageUsersOpen}
      />
    </div>
  );
}
