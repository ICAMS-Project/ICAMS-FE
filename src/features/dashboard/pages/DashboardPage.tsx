import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  Shield,
  CheckCircle2,
  Calendar,
  Clock,
  FolderKanban,
  Mic,
  Headphones,
  Bell,
  ChevronRight,
  ChevronLeft,
  Edit3,
  RefreshCw,
  Plus,
  Search,
  FileCheck2,
  ArrowUpRight,
  AlertTriangle,
} from "lucide-react";
import { useGetMeQuery } from "@/features/auth/hooks/useAuthQuery";
import { useAuthStore } from "@/features/auth/store";
import { EditProfileModal } from "@/features/auth/components/EditProfileModal";
import { useMyWorkspaces } from "@/features/workspaces/hooks";
import { useVoiceSamples } from "@/features/voice-samples/hooks/useVoiceSamples";
import { isDeletedVoiceSampleStatus } from "@/features/voice-samples/utils/status";
import { useTicketRooms } from "@/features/ticket-rooms/hooks";
import { useNotifications } from "@/features/notifications/hooks";
import { useMeetingInformation } from "@/features/meeting-information/hooks/useMeetingInformation";
import type { MeetingInformation, MeetingInformationUser } from "@/features/meeting-information/types";
import { useMyMeetingMinutes } from "@/features/meeting-minutes/hooks/useMeetingMinutes";
import type { MeetingMinute } from "@/features/meeting-minutes/types";
import { useRequestRevisions } from "@/features/request-revisions";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { useTranslation } from "@/shared/i18n";
import { getRoleDisplayName, isSecretary } from "@/shared/utils/role";
import { hasSeenRoleTour } from "@/shared/components/common/meetingRoleTourUtils";

type MeetingStatusFilter = "all" | "active" | "inactive";

const MEETINGS_PAGE_SIZE = 5;

const isApprovedMinuteStatus = (status?: string): boolean => {
  const normalized = (status || "").trim().toLowerCase();
  return (
    normalized === "approved" ||
    normalized === "completed" ||
    normalized === "published" ||
    normalized === "finalized"
  );
};

const isPendingMinuteStatus = (status?: string): boolean => {
  const normalized = (status || "").trim().toLowerCase();
  if (!normalized) return true;
  if (isApprovedMinuteStatus(normalized)) return false;
  return normalized !== "deleted" && normalized !== "inactive" && normalized !== "rejected";
};

const getMeetingMemberName = (member?: MeetingInformationUser): string => {
  if (!member?.user) return "";
  return member.user.fullName || member.user.email || "";
};

const getMeetingParticipantsSummary = (
  meeting: MeetingInformation,
  tr: (vi: string, en: string) => string
): { host: string; secretary: string } => {
  const members =
    meeting.meetingUsers || meeting.users || [];

  const hostMember = members.find((m) => {
    const role = (m.meetingRole || "").toLowerCase();
    return role === "host" || role === "manager" || role === "chair";
  });

  const secretaryMember = members.find((m) => {
    const role = (m.meetingRole || "").toLowerCase();
    return role === "secretary" || role === "note_taker";
  });

  const hostName =
    getMeetingMemberName(hostMember) ||
    meeting.creator?.fullName ||
    meeting.creator?.email ||
    tr("Chưa gán", "Unassigned");

  const secretaryName =
    getMeetingMemberName(secretaryMember) || tr("Chưa có thư ký", "No secretary");

  return { host: hostName, secretary: secretaryName };
};

const getMeetingLink = (meeting: MeetingInformation): string =>
  meeting.workspaceId
    ? `/workspaces/${meeting.workspaceId}/meetings/${meeting.id}`
    : `/meetings/${meeting.id}`;

const getMinuteMeetingLink = (minute: MeetingMinute): string => {
  const meetingId = minute.meetingId || minute.meeting?.id;
  const workspaceId = minute.meeting?.workspaceId;
  if (workspaceId && meetingId) {
    return `/workspaces/${workspaceId}/meetings/${meetingId}?tab=minutes`;
  }
  if (meetingId) {
    return `/meetings/${meetingId}?tab=minutes`;
  }
  return "/workspaces";
};

export default function DashboardPage() {
  const { tr, isEnglish } = useTranslation();
  const navigate = useNavigate();
  const {
    data: meUser,
    isLoading: isLoadingMe,
    refetch: refetchMe,
    isFetching: isFetchingMe,
  } = useGetMeQuery();
  const storeUser = useAuthStore((state) => state.user);
  const currentUser = meUser || storeUser;

  const {
    data: myWorkspaces = [],
    isLoading: isLoadingWorkspaces,
    refetch: refetchWorkspaces,
    isFetching: isFetchingWorkspaces,
  } = useMyWorkspaces();

  const {
    data: allMeetings = [],
    isLoading: isLoadingMeetings,
    refetch: refetchMeetings,
    isFetching: isFetchingMeetings,
  } = useMeetingInformation();

  // Nếu lần đầu user được phân quyền làm Secretary -> tự động chuyển vào cuộc họp trong workspace đó để bắt đầu hướng dẫn
  useEffect(() => {
    const uid = currentUser?.id;
    if (!uid || isLoadingMeetings || !Array.isArray(allMeetings) || allMeetings.length === 0) {
      return;
    }
    if (hasSeenRoleTour(uid, "secretary")) return;
    const sessionKey = `icams_sec_redirect_${uid}`;
    try {
      if (sessionStorage.getItem(sessionKey)) return;
    } catch {
      return;
    }

    const secretaryMeeting = allMeetings.find((m) => {
      const members =
        (m as MeetingInformation & { users?: MeetingInformationUser[] }).meetingUsers ||
        (m as MeetingInformation & { users?: MeetingInformationUser[] }).users ||
        [];
      return members.some(
        (member) =>
          String(member.userId || member.user?.id) === String(uid) &&
          isSecretary(member.meetingRole)
      );
    });

    if (secretaryMeeting?.id && secretaryMeeting?.workspaceId) {
      try {
        sessionStorage.setItem(sessionKey, "1");
      } catch {
        // ignore
      }
      navigate(
        `/workspaces/${secretaryMeeting.workspaceId}/meetings/${secretaryMeeting.id}`,
        { replace: true }
      );
    }
  }, [currentUser?.id, isLoadingMeetings, allMeetings, navigate]);

  const {
    data: myMinutes = [],
    isLoading: isLoadingMinutes,
    refetch: refetchMinutes,
    isFetching: isFetchingMinutes,
  } = useMyMeetingMinutes();

  const {
    data: allVoiceSamples = [],
    isLoading: isLoadingVoice,
    refetch: refetchVoice,
  } = useVoiceSamples();

  const {
    data: ticketRooms = [],
    isLoading: isLoadingTickets,
    refetch: refetchTickets,
  } = useTicketRooms();

  const {
    notifications,
    unreadCount,
    isLoading: isLoadingNotifications,
    refetch: refetchNotifications,
  } = useNotifications({ page: 1, limit: 6 });

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [meetingSearch, setMeetingSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<MeetingStatusFilter>("all");
  const [currentPage, setCurrentPage] = useState(1);

  const isRefreshing =
    isFetchingMe || isFetchingWorkspaces || isFetchingMeetings || isFetchingMinutes;

  const handleRefreshAll = () => {
    refetchMe();
    refetchWorkspaces();
    refetchMeetings();
    refetchMinutes();
    refetchVoice();
    refetchTickets();
    refetchNotifications();
  };

  // Lọc hồ sơ giọng nói thực tế của chính tài khoản đang đăng nhập (loại bỏ các mẫu đã xóa)
  const myVoiceSamples = useMemo(() => {
    if (!currentUser || !Array.isArray(allVoiceSamples)) return [];

    const currentUserId = currentUser.id ? String(currentUser.id).trim() : "";
    const currentUserEmail = (currentUser.email || "").trim().toLowerCase();
    const currentUserFullName = (currentUser.fullName || "").trim().toLowerCase();

    return allVoiceSamples
      .filter((s) => !isDeletedVoiceSampleStatus(s.sampleStatus))
      .filter((s) => {
        const sampleUserId = s.userId ? String(s.userId).trim() : "";
        const sampleObjUserId = s.user?.id ? String(s.user.id).trim() : "";
        const sampleSpeakerId = s.speakerId ? String(s.speakerId).trim() : "";
        const sampleSpeakerObjId = s.speaker?.id ? String(s.speaker.id).trim() : "";

        if (currentUserId) {
          if (
            (sampleUserId && sampleUserId === currentUserId) ||
            (sampleObjUserId && sampleObjUserId === currentUserId) ||
            (sampleSpeakerId && sampleSpeakerId === currentUserId) ||
            (sampleSpeakerObjId && sampleSpeakerObjId === currentUserId)
          ) {
            return true;
          }
        }

        const sampleEmail = (s.user?.email || s.speaker?.email || "").trim().toLowerCase();
        if (currentUserEmail && sampleEmail) {
          return sampleEmail === currentUserEmail;
        }

        if (s.storageObject?.uploadedBy) {
          const uploadedBy = String(s.storageObject.uploadedBy).trim();
          if (
            (currentUserId && uploadedBy === currentUserId) ||
            (currentUserEmail && uploadedBy.toLowerCase() === currentUserEmail)
          ) {
            return true;
          }
        }

        const hasDifferentUserId =
          Boolean(currentUserId) &&
          Boolean(sampleUserId || sampleObjUserId) &&
          sampleUserId !== currentUserId &&
          sampleObjUserId !== currentUserId;

        if (!hasDifferentUserId && currentUserFullName) {
          const sampleName = (s.user?.fullName || s.speaker?.fullName || "").trim().toLowerCase();
          if (sampleName && sampleName === currentUserFullName) {
            return true;
          }
        }

        return false;
      });
  }, [allVoiceSamples, currentUser]);

  // Chỉ lọc các cuộc họp thuộc workspace của user hoặc user được thêm vào/tạo ra
  const userMeetings = useMemo(() => {
    if (!Array.isArray(allMeetings) || !currentUser) return [];

    const currentUserId = currentUser.id ? String(currentUser.id).trim() : "";
    const currentUserEmail = (currentUser.email || "").trim().toLowerCase();
    const myWorkspaceIds = new Set(myWorkspaces.map((w) => String(w.id)));

    const myMeetingRoleIds = new Set<string>();
    const rawMeetingRoles = (
      currentUser as { meetingRoles?: Array<{ meetingId?: string }> } | undefined
    )?.meetingRoles;
    if (Array.isArray(rawMeetingRoles)) {
      rawMeetingRoles.forEach((mr) => {
        if (mr?.meetingId) myMeetingRoleIds.add(String(mr.meetingId));
      });
    }

    const filtered = allMeetings.filter((m) => {
      if (m.workspaceId && myWorkspaceIds.has(String(m.workspaceId))) {
        return true;
      }
      if (currentUserId && m.creatorId && String(m.creatorId).trim() === currentUserId) {
        return true;
      }
      if (m.id && myMeetingRoleIds.has(String(m.id))) {
        return true;
      }
      const members =
        m.meetingUsers || m.users || [];
      return members.some(
        (member) =>
          (currentUserId && String(member.userId) === currentUserId) ||
          (currentUserEmail &&
            member.user?.email?.trim().toLowerCase() === currentUserEmail)
      );
    });

    return [...filtered].sort((a, b) => {
      const timeA = new Date(a.scheduledStart || a.createdAt || 0).getTime();
      const timeB = new Date(b.scheduledStart || b.createdAt || 0).getTime();
      return timeB - timeA;
    });
  }, [allMeetings, myWorkspaces, currentUser]);

  const activeMeetingsCount = useMemo(
    () => userMeetings.filter((m) => (m.status || "").toLowerCase() === "active").length,
    [userMeetings]
  );

  const inactiveMeetingsCount = useMemo(
    () => userMeetings.filter((m) => (m.status || "").toLowerCase() !== "active").length,
    [userMeetings]
  );

  const filteredMeetings = useMemo(() => {
    const query = meetingSearch.trim().toLowerCase();
    return userMeetings.filter((meeting) => {
      const isActive = (meeting.status || "").toLowerCase() === "active";
      if (statusFilter === "active" && !isActive) return false;
      if (statusFilter === "inactive" && isActive) return false;

      if (!query) return true;
      const titleMatch = (meeting.title || "").toLowerCase().includes(query);
      const workspaceMatch = (meeting.workspace?.name || "").toLowerCase().includes(query);
      const descMatch = (meeting.description || "").toLowerCase().includes(query);
      return titleMatch || workspaceMatch || descMatch;
    });
  }, [userMeetings, meetingSearch, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredMeetings.length / MEETINGS_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedMeetings = useMemo(() => {
    const start = (safePage - 1) * MEETINGS_PAGE_SIZE;
    return filteredMeetings.slice(start, start + MEETINGS_PAGE_SIZE);
  }, [filteredMeetings, safePage]);

  // Gom biên bản theo từng cuộc họp đang hoạt động (đồng bộ với trạng thái ở bảng Workspace)
  const latestMinutesByMeeting = useMemo(() => {
    const activeMeetings = userMeetings.filter(
      (mt) => (mt.status || "").toLowerCase() === "active"
    );
    const activeMeetingIds = new Set(activeMeetings.map((mt) => String(mt.id)));
    const hasMeetingsLoaded = userMeetings.length > 0;

    const grouped = new Map<string, typeof myMinutes[number]>();
    const upsertMinute = (min: typeof myMinutes[number], fallbackMeetingId?: string) => {
      const mId = String(min.meetingId || min.meeting?.id || fallbackMeetingId || "");
      if (hasMeetingsLoaded && mId && !activeMeetingIds.has(mId)) {
        return;
      }
      const key = mId || `single-${min.id}`;
      const existing = grouped.get(key);
      if (!existing) {
        grouped.set(key, min);
        return;
      }

      const existingApproved = isApprovedMinuteStatus(existing.status);
      const currentApproved = isApprovedMinuteStatus(min.status);

      if (currentApproved && !existingApproved) {
        grouped.set(key, min);
      } else if (currentApproved === existingApproved) {
        const verA = Number(existing.version || 0);
        const verB = Number(min.version || 0);
        const timeA = new Date(existing.generatedAt || 0).getTime();
        const timeB = new Date(min.generatedAt || 0).getTime();
        if (verB > verA || (verB === verA && timeB > timeA)) {
          grouped.set(key, min);
        }
      }
    };

    if (Array.isArray(myMinutes)) {
      for (const min of myMinutes) {
        upsertMinute(min);
      }
    }

    // Bổ sung biên bản gắn trực tiếp trên từng cuộc họp trong userMeetings (nếu chưa có trong myMinutes)
    for (const mt of activeMeetings) {
      if (mt.latestMeetingMinute) {
        upsertMinute(
          {
            ...mt.latestMeetingMinute,
            meetingId: mt.latestMeetingMinute.meetingId || mt.id,
            meeting: mt.latestMeetingMinute.meeting || { id: mt.id, title: mt.title },
          } as typeof myMinutes[number],
          mt.id
        );
      }
      for (const min of mt.meetingMinutes || []) {
        upsertMinute(
          {
            ...min,
            meetingId: min.meetingId || mt.id,
            meeting: min.meeting || { id: mt.id, title: mt.title },
          } as typeof myMinutes[number],
          mt.id
        );
      }
    }

    return Array.from(grouped.values());
  }, [myMinutes, userMeetings]);

  const pendingMinutes = useMemo(
    () => latestMinutesByMeeting.filter((m) => isPendingMinuteStatus(m.status)),
    [latestMinutesByMeeting]
  );

  const approvedMinutes = useMemo(
    () => latestMinutesByMeeting.filter((m) => isApprovedMinuteStatus(m.status)),
    [latestMinutesByMeeting]
  );

  const [approvalBlockedReason, setApprovalBlockedReason] = useState<
    "no_request" | "host_pending" | null
  >(null);

  const topPendingMinute = pendingMinutes[0];
  const topPendingMeetingId = topPendingMinute
    ? String(topPendingMinute.meetingId || topPendingMinute.meeting?.id || "").trim()
    : "";

  const { data: topPendingRevisions = [] } = useRequestRevisions(
    topPendingMeetingId ? { meetingInformationId: topPendingMeetingId } : undefined
  );

  const handleReviewPendingClick = () => {
    if (!topPendingMinute) return;
    if (!topPendingMeetingId) {
      setApprovalBlockedReason("no_request");
      return;
    }

    const meetingRevs = topPendingRevisions
      .filter((r) => String(r.meetingInformationId || "") === topPendingMeetingId)
      .sort((a, b) => {
        const tA = new Date(a.createdAt || 0).getTime();
        const tB = new Date(b.createdAt || 0).getTime();
        return tB - tA;
      });

    const latestRev = meetingRevs[0];
    const latestStatus = String(latestRev?.status || "").trim().toLowerCase();

    if (!latestRev || latestStatus === "no" || latestStatus === "rejected") {
      setApprovalBlockedReason("no_request");
      return;
    }

    if (latestStatus === "new" || latestStatus === "pending") {
      setApprovalBlockedReason("host_pending");
      return;
    }

    navigate(getMinuteMeetingLink(topPendingMinute));
  };

  const roleName = getRoleDisplayName(currentUser?.role || "customer", isEnglish);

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

  const formatDateTime = (dateString?: string) => {
    if (!dateString) return tr("Chưa cập nhật", "Not updated");
    try {
      return new Date(dateString).toLocaleDateString(isEnglish ? "en-GB" : "vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  const formatShortTime = (dateString?: string) => {
    if (!dateString) return "--:--";
    try {
      return new Date(dateString).toLocaleTimeString(isEnglish ? "en-GB" : "vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "--:--";
    }
  };

  const formatShortDate = (dateString?: string) => {
    if (!dateString) return tr("Chưa rõ", "Unknown");
    try {
      return new Date(dateString).toLocaleDateString(isEnglish ? "en-GB" : "vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  const activeWorkspacesCount = myWorkspaces.filter((w) => w.isActive === "active").length;
  const primaryWorkspace = myWorkspaces[0];

  const handleFilterChange = (nextFilter: MeetingStatusFilter) => {
    setStatusFilter(nextFilter);
    setCurrentPage(1);
  };

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6 animate-in fade-in duration-300">
      {/* ================= HERO WELCOME BANNER ================= */}
      <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-r from-card via-card to-primary/5 p-6 sm:p-7 shadow-sm">
        <div className="absolute right-0 top-0 -mr-16 -mt-16 size-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <Avatar className="size-16 rounded-2xl ring-4 ring-background shadow-md shrink-0">
              <AvatarImage src="" alt={currentUser?.fullName || "Avatar"} />
              <AvatarFallback className="bg-primary/10 text-primary text-xl font-bold rounded-2xl">
                {initials}
              </AvatarFallback>
            </Avatar>

            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary border border-primary/20">
                  <span className="size-1.5 rounded-full bg-primary" />
                  {primaryWorkspace
                    ? `${tr("Không gian làm việc", "Workspace")}: ${primaryWorkspace.name}`
                    : tr("Bảng điều khiển cá nhân", "Personal Dashboard")}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <CheckCircle2 className="size-3" />
                  {currentUser?.isActive === "active"
                    ? tr("Đang hoạt động", "Active")
                    : tr("Đã kích hoạt", "Activated")}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground uppercase tracking-wider border border-border">
                  <Shield className="size-3 text-primary" />
                  {roleName}
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground truncate">
                {tr("Xin chào", "Welcome")},{" "}
                {currentUser?.fullName || currentUser?.email || tr("Người dùng", "User")}
              </h1>

              <p className="text-xs sm:text-sm text-muted-foreground">
                {tr("Hệ thống đang theo dõi", "Tracking")}{" "}
                <span className="font-semibold text-primary">
                  {userMeetings.length} {tr("thông tin cuộc họp", "meeting information")}
                </span>{" "}
                {tr("và có", "with")}{" "}
                <span className="font-semibold text-rose-600 dark:text-rose-400">
                  {pendingMinutes.length} {tr("biên bản", "minutes")}
                </span>{" "}
                {tr("đang chờ xem xét phê duyệt.", "pending review & approval.")}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground pt-0.5">
                {currentUser?.email && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="size-3.5 text-primary" />
                    {currentUser.email}
                  </span>
                )}
                {currentUser?.phoneNumber && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="size-3.5 text-primary" />
                    {currentUser.phoneNumber}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefreshAll}
              disabled={isRefreshing}
              className="h-9 text-xs rounded-xl gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              <span>{tr("Làm mới", "Refresh")}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsEditModalOpen(true)}
              className="h-9 text-xs rounded-xl gap-1.5 cursor-pointer"
            >
              <Edit3 className="size-3.5 text-primary" />
              <span>{tr("Cập nhật hồ sơ", "Edit Profile")}</span>
            </Button>

            <Button asChild size="sm" className="h-9 text-xs rounded-xl gap-1.5 shadow-xs">
              <Link to="/workspaces">
                <FolderKanban className="size-3.5" />
                <span>{tr("Vào Workspace", "Go to Workspaces")}</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* ================= 2 KPI SUMMARY CARDS ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* KPI 1: Tổng số cuộc họp */}
        <Link
          to="/workspaces"
          className="group rounded-2xl border border-border/80 bg-card p-5 shadow-2xs hover:border-primary/40 hover:shadow-md transition-all flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Calendar className="size-5" />
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
              {activeWorkspacesCount} {tr("không gian hoạt động", "active workspaces")}
            </span>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {tr("TỔNG SỐ THÔNG TIN CUỘC HỌP", "TOTAL MEETING INFORMATION")}
            </p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-3xl font-extrabold text-foreground">
                {isLoadingMeetings ? "..." : userMeetings.length}
              </span>
              <span className="text-xs text-muted-foreground font-medium">
                {tr("phiên họp", "sessions")}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {activeMeetingsCount} {tr("đang hoạt động", "active")} • {myWorkspaces.length}{" "}
              {tr("không gian làm việc", "workspaces")}
            </p>
          </div>
        </Link>

        {/* KPI 3: Hoàn tất & Lưu trữ (đã bỏ phần độ chính xác) */}
        <Link
          to="/workspaces"
          className="group rounded-2xl border border-border/80 bg-card p-5 shadow-2xs hover:border-emerald-500/40 hover:shadow-md transition-all flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <FileCheck2 className="size-5" />
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              {tr("Đã lưu trữ", "Archived")}
            </span>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {tr("HOÀN TẤT & LƯU TRỮ", "COMPLETED & ARCHIVED")}
            </p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-3xl font-extrabold text-foreground">
                {isLoadingMinutes ? "..." : approvedMinutes.length}
              </span>
              <span className="text-xs text-muted-foreground font-medium">
                {tr("biên bản đã duyệt", "approved minutes")}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {tr("Đã lưu trữ & sẵn sàng tra cứu", "Archived & ready for lookup")}
            </p>
          </div>
        </Link>
      </div>

      {/* ================= MAIN CONTENT: 12-COLUMN GRID ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (8 Cols): MEETINGS TABLE + WORKSPACES & VOICE PROFILES */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card: Danh sách cuộc họp gần đây (không có nút tải xuống cạnh thanh tìm kiếm, cột Trạng thái) */}
          <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-foreground">
                  {tr("Thông tin cuộc họp gần đây", "Recent Meeting Information")}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {tr(
                    "Theo dõi lịch họp, thành phần tham gia và trạng thái phiên họp",
                    "Track schedules, hosts, secretaries, and meeting status"
                  )}
                </p>
              </div>

              {/* Thanh tìm kiếm (đã bỏ nút tải xuống bên cạnh) */}
              <div className="relative w-full sm:w-64">
                <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={meetingSearch}
                  onChange={(e) => {
                    setMeetingSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder={tr("Lọc thông tin cuộc họp...", "Filter meeting information...")}
                  className="w-full h-9 pl-8 pr-3 rounded-xl border border-border bg-muted/30 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-3">
              <button
                type="button"
                onClick={() => handleFilterChange("all")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === "all"
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                }`}
              >
                {tr("Tất cả", "All")} ({userMeetings.length})
              </button>
              <button
                type="button"
                onClick={() => handleFilterChange("active")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === "active"
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                }`}
              >
                {tr("Đang hoạt động", "Active")} ({activeMeetingsCount})
              </button>
              <button
                type="button"
                onClick={() => handleFilterChange("inactive")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === "inactive"
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                }`}
              >
                {tr("Đã kết thúc", "Ended")} ({inactiveMeetingsCount})
              </button>
            </div>

            {/* Meetings Table */}
            {isLoadingMeetings ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                {tr("Đang tải thông tin cuộc họp...", "Loading meeting information...")}
              </div>
            ) : paginatedMeetings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-8 text-center space-y-2 bg-muted/10">
                <p className="text-xs font-semibold text-foreground">
                  {tr("Không tìm thấy thông tin cuộc họp phù hợp", "No matching meeting information found")}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {tr(
                    "Thử thay đổi bộ lọc hoặc truy cập Không gian làm việc để tạo cuộc họp mới.",
                    "Try changing your filter or go to a Workspace to create a new meeting."
                  )}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border/60 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      <th className="py-2.5 pr-3">{tr("THÔNG TIN CUỘC HỌP", "MEETING INFORMATION")}</th>
                      <th className="py-2.5 px-3">{tr("THỜI GIAN", "TIME")}</th>
                      <th className="py-2.5 px-3">{tr("CHỦ TRÌ & THƯ KÝ", "HOST & SECRETARY")}</th>
                      <th className="py-2.5 pl-3 text-right">{tr("TRẠNG THÁI", "STATUS")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50 text-xs">
                    {paginatedMeetings.map((meeting) => {
                      const isActive = (meeting.status || "").toLowerCase() === "active";
                      const { host, secretary } = getMeetingParticipantsSummary(meeting, tr);
                      const targetTime = meeting.scheduledStart || meeting.createdAt;

                      return (
                        <tr
                          key={meeting.id}
                          className="group hover:bg-muted/30 transition-colors"
                        >
                          <td className="py-3.5 pr-3 max-w-[260px]">
                            <Link
                              to={getMeetingLink(meeting)}
                              className="font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-1"
                            >
                              {meeting.title}
                            </Link>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              {meeting.workspace?.name && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-semibold">
                                  {meeting.workspace.name}
                                </span>
                              )}
                              {meeting.description && (
                                <span className="text-[11px] text-muted-foreground line-clamp-1">
                                  {meeting.description}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <p className="font-semibold text-foreground">
                              {formatShortTime(targetTime)}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {formatShortDate(targetTime)}
                            </p>
                          </td>

                          <td className="py-3.5 px-3 max-w-[180px]">
                            <p className="font-medium text-foreground truncate">{host}</p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {tr("Thư ký", "Secretary")}: {secretary}
                            </p>
                          </td>

                          <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                                isActive
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                  : "bg-muted text-muted-foreground border-border"
                              }`}
                            >
                              <span
                                className={`size-1.5 rounded-full ${
                                  isActive ? "bg-emerald-500" : "bg-muted-foreground"
                                }`}
                              />
                              {isActive
                                ? tr("Đang hoạt động", "Active")
                                : tr("Đã kết thúc", "Ended")}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Footer */}
            {filteredMeetings.length > 0 && (
              <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs text-muted-foreground">
                <span>
                  {tr("Hiển thị", "Showing")}{" "}
                  <strong className="text-foreground">
                    {(safePage - 1) * MEETINGS_PAGE_SIZE + 1}-
                    {Math.min(safePage * MEETINGS_PAGE_SIZE, filteredMeetings.length)}
                  </strong>{" "}
                  {tr("trong số", "of")}{" "}
                  <strong className="text-foreground">{filteredMeetings.length}</strong>{" "}
                  {tr("thông tin cuộc họp", "meeting information")}
                </span>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-7 rounded-lg"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="size-3.5" />
                  </Button>
                  <span className="px-2 text-xs font-semibold text-foreground">
                    {safePage} / {totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-7 rounded-lg"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  >
                    <ChevronRight className="size-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Sub-grid: Workspaces & Personal Voice Samples */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Workspaces Card */}
            <div className="rounded-3xl border border-border/80 bg-card p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <FolderKanban className="size-4" />
                  </div>
                  <h3 className="text-sm font-bold text-foreground">
                    {tr("Không gian làm việc", "Your Workspaces")}
                  </h3>
                </div>
                <Link
                  to="/workspaces"
                  className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
                >
                  {tr("Xem tất cả", "View all")} <ChevronRight className="size-3.5" />
                </Link>
              </div>

              {isLoadingWorkspaces ? (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  {tr("Đang tải...", "Loading...")}
                </div>
              ) : myWorkspaces.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-5 text-center space-y-2 bg-muted/10">
                  <p className="text-xs font-semibold text-foreground">
                    {tr("Chưa tham gia Workspace nào", "No Workspace joined yet")}
                  </p>
                  <Button asChild size="sm" className="h-8 text-xs rounded-xl gap-1.5">
                    <Link to="/workspaces">
                      <Plus className="size-3.5" />
                      <span>{tr("Đi tới Workspace", "Go to Workspaces")}</span>
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {myWorkspaces.slice(0, 4).map((ws) => {
                    const myMemberRecord = ws.workspaceUsers?.find(
                      (u) =>
                        (currentUser?.id && String(u.userId) === String(currentUser.id)) ||
                        (currentUser?.email &&
                          u.user?.email?.toLowerCase() === currentUser.email.toLowerCase())
                    );
                    const wsRole =
                      myMemberRecord?.workspaceRole ||
                      (myMemberRecord as { role?: string } | undefined)?.role;
                    const isManagerInWs =
                      wsRole?.toLowerCase() === "mana" ||
                      wsRole?.toLowerCase() === "manager" ||
                      wsRole?.toLowerCase() === "admin";

                    return (
                      <Link
                        key={ws.id}
                        to={`/workspaces/${ws.id}`}
                        className="group p-3 rounded-2xl border border-border/70 bg-muted/15 hover:bg-muted/40 hover:border-primary/40 transition-all flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`size-2 rounded-full shrink-0 ${
                                ws.isActive === "active"
                                  ? "bg-emerald-500"
                                  : "bg-muted-foreground"
                              }`}
                            />
                            <p className="text-xs font-bold text-foreground group-hover:text-primary truncate">
                              {ws.name}
                            </p>
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 pl-4">
                            {ws.workspaceUsers?.length || 0} {tr("thành viên", "members")}
                          </p>
                        </div>

                        {wsRole && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                              isManagerInWs
                                ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {isManagerInWs ? tr("Quản lý", "Manager") : tr("Thành viên", "Member")}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Personal Voice Profile Card */}
            <div className="rounded-3xl border border-border/80 bg-card p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                    <Mic className="size-4" />
                  </div>
                  <h3 className="text-sm font-bold text-foreground">
                    {tr("Hồ sơ giọng nói của bạn", "Your Voice Profile")}
                  </h3>
                </div>
                <Link
                  to="/voice-samples"
                  className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
                >
                  {tr("Quản lý", "Manage")} <ChevronRight className="size-3.5" />
                </Link>
              </div>

              {isLoadingVoice ? (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  {tr("Đang kiểm tra hồ sơ giọng nói...", "Checking voice profiles...")}
                </div>
              ) : myVoiceSamples.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-5 text-center space-y-2 bg-muted/10">
                  <p className="text-xs font-semibold text-foreground">
                    {tr("Chưa đăng ký mẫu giọng nói", "No voice sample registered")}
                  </p>
                  <Button asChild size="sm" className="h-8 text-xs rounded-xl gap-1.5">
                    <Link to="/voice-samples/upload">
                      <Plus className="size-3.5" />
                      <span>{tr("Đăng ký giọng nói", "Register Voice")}</span>
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {myVoiceSamples.slice(0, 3).map((sample) => (
                    <div
                      key={sample.id}
                      className="p-3 rounded-2xl border border-border/70 bg-muted/15 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate">
                          {sample.storageObject?.originalFileName ||
                            `Voice Profile #${String(sample.id).slice(0, 8)}`}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {sample.durationSeconds ? `${sample.durationSeconds}s • ` : ""}
                          {formatShortDate(sample.createdAt)}
                        </p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                        {sample.sampleStatus || tr("Hoàn tất", "Completed")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (4 Cols): CẦN BẠN PHÊ DUYỆT GẤP + HOẠT ĐỘNG GẦN ĐÂY + TÀI KHOẢN */}
        <div className="lg:col-span-4 space-y-6">
          {/* Card: Cần bạn phê duyệt gấp (đã bỏ phần hạn) */}
          <div className="rounded-3xl border border-border/80 bg-card p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-rose-500" />
                <h2 className="text-sm font-bold text-foreground">
                  {tr("Cần bạn phê duyệt gấp", "Needs Your Approval")}
                </h2>
              </div>
              {pendingMinutes.length > 0 && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400">
                  {pendingMinutes.length} {tr("chờ duyệt", "pending")}
                </span>
              )}
            </div>

            {isLoadingMinutes ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                {tr("Đang tải biên bản...", "Loading minutes...")}
              </div>
            ) : !topPendingMinute ? (
              <div className="rounded-2xl border border-dashed border-border p-6 text-center space-y-2 bg-muted/10">
                <CheckCircle2 className="size-7 text-emerald-500 mx-auto" />
                <p className="text-xs font-semibold text-foreground">
                  {tr("Không có biên bản nào cần duyệt", "No pending minutes")}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {tr(
                    "Tất cả biên bản cuộc họp của bạn đã được xử lý.",
                    "All of your meeting minutes have been processed."
                  )}
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-border/80 bg-muted/15 p-4 space-y-3.5">
                <div className="text-center border-b border-border/60 pb-3 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    {tr("BIÊN BẢN CUỘC HỌP", "MEETING MINUTES")}
                  </p>
                  <h3 className="text-sm font-bold text-foreground line-clamp-2">
                    {topPendingMinute.title ||
                      topPendingMinute.meeting?.title ||
                      tr("Biên bản cuộc họp", "Meeting Minutes")}
                  </h3>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">{tr("Phiên bản:", "Version:")}</span>
                    <span className="font-semibold text-foreground">
                      v{topPendingMinute.version || 1}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">{tr("Ngày tạo:", "Generated:")}</span>
                    <span className="font-semibold text-foreground">
                      {formatShortDate(topPendingMinute.generatedAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      {tr("Đầu việc ghi nhận:", "Action items:")}
                    </span>
                    <span className="font-semibold text-foreground">
                      {topPendingMinute.actionItems?.length || 0} {tr("mục", "items")}
                    </span>
                  </div>
                </div>

                {topPendingMinute.summary && (
                  <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-1">
                    <p className="inline-flex items-center gap-1 text-[11px] font-bold text-primary">
                      {tr("Tóm tắt nội dung:", "Summary:")}
                    </p>
                    <p className="text-xs text-foreground/90 italic line-clamp-4 leading-relaxed">
                      {topPendingMinute.summary}
                    </p>
                  </div>
                )}

                <div className="pt-1">
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleReviewPendingClick}
                    className="w-full h-9 text-xs rounded-xl gap-1.5 cursor-pointer"
                  >
                    <FileCheck2 className="size-3.5" />
                    <span>{tr("Xem & Phê duyệt", "Review & Approve")}</span>
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Card: Hoạt động gần đây (từ thông báo thực tế) */}
          <div className="rounded-3xl border border-border/80 bg-card p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Clock className="size-4 text-muted-foreground" />
                <h2 className="text-sm font-bold text-foreground">
                  {tr("Hoạt động gần đây", "Recent Activity")}
                </h2>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[10px] font-bold">
                    {unreadCount}
                  </span>
                )}
              </div>

              <Link
                to="/notifications"
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
              >
                {tr("Xem tất cả", "View all")} <ArrowUpRight className="size-3.5" />
              </Link>
            </div>

            {isLoadingNotifications ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                {tr("Đang tải hoạt động...", "Loading activity...")}
              </div>
            ) : notifications.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground bg-muted/10">
                {tr("Chưa có hoạt động gần đây nào.", "No recent activity yet.")}
              </div>
            ) : (
              <div className="space-y-3">
                {notifications.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-2.5 text-xs pb-3 border-b border-border/40 last:border-b-0 last:pb-0"
                  >
                    <span
                      className={`mt-1.5 size-2 rounded-full shrink-0 ${
                        !item.isRead ? "bg-primary" : "bg-muted-foreground/40"
                      }`}
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="font-semibold text-foreground line-clamp-1">{item.title}</p>
                      <p className="text-[11px] text-muted-foreground line-clamp-2">
                        {item.message}
                      </p>
                      <p className="text-[10px] text-muted-foreground/80 pt-0.5">
                        {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card: Thông tin tài khoản & Hỗ trợ nhanh */}
          <div className="rounded-3xl border border-border/80 bg-card p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <User className="size-4 text-primary" />
                <h2 className="text-sm font-bold text-foreground">
                  {tr("Tài khoản & Hỗ trợ", "Account & Support")}
                </h2>
              </div>
              <Link
                to="/tickets"
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
              >
                {tr("Chi tiết", "Details")} <ChevronRight className="size-3.5" />
              </Link>
            </div>

            {isLoadingMe && !currentUser ? (
              <div className="py-4 text-center text-xs text-muted-foreground">
                {tr("Đang tải...", "Loading...")}
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{tr("Tạo tài khoản:", "Created:")}</span>
                  <span className="font-medium text-foreground">
                    {formatShortDate(currentUser?.createdAt)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{tr("Phòng hỗ trợ:", "Tickets:")}</span>
                  <Link
                    to="/tickets"
                    className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                  >
                    <Headphones className="size-3.5" />
                    {isLoadingTickets ? "..." : ticketRooms.length} {tr("phòng", "rooms")}
                  </Link>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{tr("Thông báo:", "Notifications:")}</span>
                  <Link
                    to="/notifications"
                    className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-primary"
                  >
                    <Bell className="size-3.5 text-primary" />
                    {unreadCount} {tr("chưa đọc", "unread")}
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <EditProfileModal
        open={isEditModalOpen}
        onOpenChange={setIsEditModalOpen}
        currentUser={currentUser}
      />

      {/* Popup thông báo chưa thể phê duyệt biên bản */}
      <Dialog
        open={Boolean(approvalBlockedReason)}
        onOpenChange={(open) => {
          if (!open) setApprovalBlockedReason(null);
        }}
      >
        <DialogContent className="sm:max-w-md border-amber-500/40">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-base font-bold text-amber-600 dark:text-amber-400">
              <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 shrink-0">
                <AlertTriangle className="size-5" />
              </div>
              <span>
                {tr("Chưa thể phê duyệt biên bản", "Cannot Approve Minutes Yet")}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground pt-1 leading-relaxed">
              {approvalBlockedReason === "no_request"
                ? tr(
                    "Thư ký của cuộc họp chưa gửi yêu cầu xét duyệt biên bản. Vui lòng chờ Thư ký hoàn tất và gửi yêu cầu trước khi phê duyệt.",
                    "The meeting's Secretary has not sent an approval request yet. Please wait for the Secretary to submit a request before approving."
                  )
                : tr(
                    "Chủ trì (Host) chưa xử lý yêu cầu xét duyệt biên bản từ Thư ký. Vui lòng chờ Chủ trì xác nhận trước khi phê duyệt.",
                    "The meeting Host has not processed the Secretary's approval request yet. Please wait for the Host to review it before approving."
                  )}
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
            <Button
              type="button"
              size="sm"
              onClick={() => setApprovalBlockedReason(null)}
              className="h-9 text-xs rounded-xl font-semibold cursor-pointer"
            >
              {tr("Đã hiểu", "Got it")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
