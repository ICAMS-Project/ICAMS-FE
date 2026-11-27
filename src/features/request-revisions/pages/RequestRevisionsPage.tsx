import { useState, useMemo } from "react";
import { jwtDecode } from "jwt-decode";
import {
  FileEdit,
  Plus,
  Clock,
  RefreshCw,
  CheckCircle2,
  Layers,
  Filter,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  RevisionListTable,
  CreateRevisionModal,
} from "../components";
import { useRequestRevisions } from "../hooks";
import { useMeetingRecords } from "@/features/meeting-records/hooks";
import { useMyWorkspaces } from "@/features/workspaces/hooks";
import { useGetMeQuery } from "@/features/auth/hooks/useAuthQuery";
import { useAuthStore } from "@/features/auth/store";
import { hasAdminAccess } from "@/shared/utils/role";
import { useTranslation } from "@/shared/i18n";

export default function RequestRevisionsPage() {
  const { tr } = useTranslation();
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [meetingFilter, setMeetingFilter] = useState<string | undefined>(undefined);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const { data: meUser } = useGetMeQuery();
  const storeUser = useAuthStore((s) => s.user);
  const storeRole = useAuthStore((s) => s.role);
  const accessToken = useAuthStore((s) => s.access_token);
  const currentUser = meUser || storeUser;
  const userRole = currentUser?.role || storeRole;
  const isAdmin = hasAdminAccess(userRole, currentUser?.roles);

  const myMeetingRoleByMeetingId = useMemo(() => {
    const map = new Map<string, string>();
    const addRoles = (list?: Array<{ meetingId?: string; meetingRole?: string }>) => {
      if (!Array.isArray(list)) return;
      list.forEach((mr) => {
        if (mr?.meetingId && mr?.meetingRole) {
          map.set(String(mr.meetingId).trim(), String(mr.meetingRole).trim().toLowerCase());
        }
      });
    };
    if (accessToken) {
      try {
        const decoded = jwtDecode<{
          meetingRoles?: Array<{ meetingId?: string; meetingRole?: string }>;
        }>(accessToken);
        addRoles(decoded?.meetingRoles);
      } catch {
        // ignore invalid token
      }
    }
    addRoles((storeUser as { meetingRoles?: Array<{ meetingId?: string; meetingRole?: string }> } | null)?.meetingRoles);
    addRoles((currentUser as { meetingRoles?: Array<{ meetingId?: string; meetingRole?: string }> } | null)?.meetingRoles);
    return map;
  }, [accessToken, storeUser, currentUser]);

  const { data: revisions = [], isLoading, refetch } = useRequestRevisions({
    status: statusFilter,
    meetingInformationId: meetingFilter,
  });

  const { data: allMeetings = [] } = useMeetingRecords();
  const { data: myWorkspaces = [] } = useMyWorkspaces();

  const managedWorkspaceIds = useMemo(() => {
    const ids = new Set<string>();
    const myId = currentUser?.id ? String(currentUser.id).trim().toLowerCase() : "";
    const myEmail = (currentUser?.email || "").trim().toLowerCase();

    const isWsManagerRole = (role?: string | null) => {
      const r = (role || "").trim().toLowerCase();
      return r === "mana" || r === "manager" || r === "admin" || r === "owner";
    };

    if (Array.isArray(myWorkspaces)) {
      myWorkspaces.forEach((ws) => {
        const wsMembers = (ws as { workspaceUsers?: Array<{ userId?: string; workspaceRole?: string; user?: { email?: string } }> })?.workspaceUsers;
        if (!Array.isArray(wsMembers)) return;
        const matched = wsMembers.some((u) => {
          const uid = String(u.userId || "").trim().toLowerCase();
          const uemail = (u.user?.email || "").trim().toLowerCase();
          const isMe = (myId && uid === myId) || (myEmail && uemail === myEmail);
          return isMe && isWsManagerRole(u.workspaceRole);
        });
        if (matched && ws.id) ids.add(String(ws.id).trim());
      });
    }

    const userWsRoles = (currentUser as { workspaceRoles?: Array<{ workspaceId?: string; workspaceRole?: string }> } | undefined)?.workspaceRoles;
    if (Array.isArray(userWsRoles)) {
      userWsRoles.forEach((item) => {
        if (item?.workspaceId && isWsManagerRole(item.workspaceRole)) {
          ids.add(String(item.workspaceId).trim());
        }
      });
    }

    return ids;
  }, [myWorkspaces, currentUser]);

  const meetingWorkspaceMap = useMemo(() => {
    const map = new Map<string, string>();
    allMeetings.forEach((m) => {
      if (m.id && m.workspaceId) {
        map.set(String(m.id).trim(), String(m.workspaceId).trim());
      }
    });
    return map;
  }, [allMeetings]);

  // Customer chỉ thấy những yêu cầu mà bản thân là người liên quan (sender, reviewer hoặc Workspace Manager của cuộc họp khi Host đã Accept)
  const visibleRevisions = useMemo(() => {
    if (isAdmin) return revisions;
    const myId = currentUser?.id ? String(currentUser.id).trim() : "";
    const myEmail = (currentUser?.email || "").trim().toLowerCase();
    if (!myId && !myEmail) return [];

    return revisions.filter((rev) => {
      const relatedIds = [
        rev.senderId,
        rev.reviewerId,
        rev.secretaryId,
        rev.managerId,
        rev.sender?.id,
        rev.reviewer?.id,
        rev.secretary?.id,
        rev.manager?.id,
      ]
        .filter(Boolean)
        .map((id) => String(id).trim());

      if (myId && relatedIds.includes(myId)) return true;

      const relatedEmails = [
        rev.sender?.email,
        rev.reviewer?.email,
        rev.secretary?.email,
        rev.manager?.email,
      ]
        .filter(Boolean)
        .map((email) => String(email).trim().toLowerCase());

      if (myEmail && relatedEmails.includes(myEmail)) return true;

      const normStatus = (rev.status || "").trim().toLowerCase();
      const meetingIdStr = String(rev.meetingInformationId || "").trim();
      const myRoleFromClaims = myMeetingRoleByMeetingId.get(meetingIdStr) || "";

      // Nếu request đang ở bước Host (new / pending / in_progress), Host của cuộc họp cũng được xem dù chưa gán managerId/reviewerId
      if (
        normStatus === "new" ||
        normStatus === "pending" ||
        normStatus === "in_progress"
      ) {
        if (
          myRoleFromClaims === "host" ||
          myRoleFromClaims === "manager" ||
          myRoleFromClaims === "chair"
        ) {
          return true;
        }
        const targetMeeting = allMeetings.find(
          (m) => String(m.id).trim() === meetingIdStr
        );
        const meetingMembers =
          targetMeeting?.meetingUsers ||
          targetMeeting?.meetingRecordUsers ||
          targetMeeting?.users ||
          [];
        const isHostInMeeting = meetingMembers.some((member) => {
          const uid = String(member.userId || "").trim();
          const uemail = (member.user?.email || "").trim().toLowerCase();
          const isMe = (myId && uid === myId) || (myEmail && uemail === myEmail);
          if (!isMe) return false;
          const mRole = (member.meetingRole || "").trim().toLowerCase();
          return mRole === "host" || mRole === "manager" || mRole === "chair";
        });
        if (isHostInMeeting) return true;
      }

      // Workspace Manager, Host và Secretary của cuộc họp có thể xem request waitting (và sau đó)
      const isHostAcceptedOrLater =
        normStatus === "ok" ||
        normStatus === "waitting" ||
        normStatus === "waiting" ||
        normStatus === "yes" ||
        normStatus === "completed" ||
        normStatus === "approved" ||
        normStatus === "no" ||
        normStatus === "rejected";
      if (isHostAcceptedOrLater) {
        const wsId =
          rev.meetingRecord?.workspaceId ||
          meetingWorkspaceMap.get(meetingIdStr) ||
          "";
        if (wsId && managedWorkspaceIds.has(String(wsId).trim())) {
          return true;
        }
        if (normStatus === "waitting" || normStatus === "waiting") {
          if (
            myRoleFromClaims === "host" ||
            myRoleFromClaims === "manager" ||
            myRoleFromClaims === "chair" ||
            myRoleFromClaims === "secretary" ||
            myRoleFromClaims === "note_taker"
          ) {
            return true;
          }
          const targetMeeting = allMeetings.find(
            (m) => String(m.id).trim() === meetingIdStr
          );
          const meetingMembers =
            targetMeeting?.meetingUsers ||
            targetMeeting?.meetingRecordUsers ||
            targetMeeting?.users ||
            [];
          const isHostOrSecretaryInMeeting = meetingMembers.some((member) => {
            const uid = String(member.userId || "").trim();
            const uemail = (member.user?.email || "").trim().toLowerCase();
            const isMe = (myId && uid === myId) || (myEmail && uemail === myEmail);
            if (!isMe) return false;
            const mRole = (member.meetingRole || "").trim().toLowerCase();
            return (
              mRole === "host" ||
              mRole === "manager" ||
              mRole === "chair" ||
              mRole === "secretary" ||
              mRole === "note_taker"
            );
          });
          if (isHostOrSecretaryInMeeting) return true;
        }
      }

      return false;
    });
  }, [
    revisions,
    isAdmin,
    currentUser,
    managedWorkspaceIds,
    meetingWorkspaceMap,
    allMeetings,
    myMeetingRoleByMeetingId,
  ]);

  // Statistics
  const stats = useMemo(() => {
    const total = visibleRevisions.length;
    const pending = visibleRevisions.filter(
      (r) => r.status === "pending" || r.status === "new"
    ).length;
    const inProgress = visibleRevisions.filter(
      (r) =>
        r.status === "ok" ||
        r.status === "waitting" ||
        r.status === "waiting" ||
        r.status === "in_progress" ||
        r.status === "no" ||
        r.status === "rejected"
    ).length;
    const completed = visibleRevisions.filter(
      (r) =>
        r.status === "completed" ||
        r.status === "approved" ||
        r.status === "yes"
    ).length;
    return { total, pending, inProgress, completed };
  }, [visibleRevisions]);

  return (
    <div className="w-full flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="size-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600">
              <FileEdit className="size-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                {tr("Yêu cầu chỉnh sửa biên bản", "Minutes Revision Requests")}
              </h1>
              <p className="text-xs text-muted-foreground">
                {tr(
                  "Theo dõi, điều phối và xử lý các yêu cầu sửa đổi nội dung biên bản cuộc họp do Thư ký gửi đến Quản lý xét duyệt.",
                  "Track, coordinate, and process meeting minutes revision requests submitted by Secretaries to Managers."
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="h-9 text-xs gap-1.5 rounded-xl"
            title={tr("Làm mới dữ liệu", "Refresh data")}
          >
            <RefreshCw className="size-3.5" />
            <span>{tr("Làm mới", "Refresh")}</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => setIsCreateOpen(true)}
            className="h-9 px-4 text-xs font-semibold gap-1.5 rounded-xl shadow-xs"
          >
            <Plus className="size-4" />
            <span>{tr("Tạo đề xuất mới", "New Request")}</span>
          </Button>
        </div>
      </div>

      {/* KPI / Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>{tr("Tổng yêu cầu", "Total Requests")}</span>
            <Layers className="size-4" />
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.total}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {tr("Tất cả phản hồi biên bản", "All minutes revision requests")}
          </p>
        </div>

        {/* Pending */}
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-amber-600 text-xs font-semibold">
            <span>{tr("Chờ Quản lý duyệt", "Pending Manager Review")}</span>
            <Clock className="size-4" />
          </div>
          <div className="text-2xl font-bold text-amber-600">
            {stats.pending}
          </div>
          <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80">
            {tr("Đang chờ Quản lý phản hồi", "Waiting for Manager response")}
          </p>
        </div>

        {/* In Progress */}
        <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-blue-600 text-xs font-semibold">
            <span>{tr("Quản lý đang xem xét", "Under Review / Rejected")}</span>
            <RefreshCw className="size-4" />
          </div>
          <div className="text-2xl font-bold text-blue-600">
            {stats.inProgress}
          </div>
          <p className="text-[11px] text-blue-700/80 dark:text-blue-400/80">
            {tr("Đang trong quá trình rà soát", "Currently under review")}
          </p>
        </div>

        {/* Completed */}
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-emerald-600 text-xs font-semibold">
            <span>{tr("Quản lý đã duyệt", "Manager Approved")}</span>
            <CheckCircle2 className="size-4" />
          </div>
          <div className="text-2xl font-bold text-emerald-600">
            {stats.completed}
          </div>
          <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
            {tr("Đã đồng ý & hoàn tất biên bản", "Approved & completed minutes")}
          </p>
        </div>
      </div>

      {/* Meeting Filter Select */}
      <div className="flex items-center justify-between gap-4 p-3 rounded-2xl bg-muted/40 border border-border text-xs">
        <div className="flex items-center gap-2">
          <Filter className="size-4 text-muted-foreground" />
          <span className="font-semibold text-foreground">
            {tr("Lọc theo cuộc họp cụ thể:", "Filter by meeting:")}
          </span>
        </div>
        <select
          value={meetingFilter || ""}
          onChange={(e) => setMeetingFilter(e.target.value || undefined)}
          className="h-8 rounded-xl border border-input bg-background px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring max-w-xs"
        >
          <option value="">{tr("-- Tất cả cuộc họp --", "-- All meetings --")}</option>
          {allMeetings.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>
      </div>

      {/* Main Table */}
      <RevisionListTable
        revisions={visibleRevisions}
        isLoading={isLoading}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onCreateClick={() => setIsCreateOpen(true)}
        isWorkspaceManagerForRevision={(rev) => {
          if (isAdmin) return true;
          const wsId =
            rev.meetingRecord?.workspaceId ||
            meetingWorkspaceMap.get(String(rev.meetingInformationId || "").trim()) ||
            "";
          return Boolean(wsId && managedWorkspaceIds.has(String(wsId).trim()));
        }}
      />

      {/* Create Modal */}
      <CreateRevisionModal
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
      />
    </div>
  );
}
