import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQueries } from "@tanstack/react-query";
import { jwtDecode } from "jwt-decode";
import { Calendar, ArrowUpRight, Video, FolderKanban, Lock } from "lucide-react";
import { useGetMeQuery } from "@/features/auth/hooks/useAuthQuery";
import { useAuthStore } from "@/features/auth/store";
import { useMeetingInformation } from "@/features/meeting-information/hooks";
import { meetingInformationService } from "@/features/meeting-information/services";
import type { MeetingInformation } from "@/features/meeting-information/types";
import { useMyWorkspaces } from "@/features/workspaces/hooks";
import { EmptyState } from "@/shared/components/common/EmptyState";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { QUERY_KEYS } from "@/shared/constants";
import { getMeetingRoleDisplayName } from "@/shared/utils/role";
import { useTranslation } from "@/shared/i18n";

interface UserMeetingRoleItem {
  meetingId: string;
  meetingTitle?: string;
  meetingRole?: string;
}

interface UserWorkspaceRoleItem {
  workspaceId: string;
  workspaceName?: string;
  workspaceRole?: string;
}

interface DecodedAuthClaims {
  sub?: string;
  email?: string;
  meetingRoles?: UserMeetingRoleItem[];
  workspaceRoles?: UserWorkspaceRoleItem[];
}

interface ExternalMeetingItem {
  id: string;
  title: string;
  meetingRole?: string;
  scheduledStart?: string;
  status?: string;
  workspaceName?: string;
}

interface InvitedExternalMeetingsSectionProps {
  myWorkspaceIds?: Set<string>;
  showHeader?: boolean;
  showEmptyState?: boolean;
}

const findUserRoleInMeeting = (
  meeting: MeetingInformation,
  userId?: string,
  userEmail?: string
): string | undefined => {
  const members =
    meeting.meetingUsers || meeting.users || [];
  const matched = members.find(
    (m) =>
      (userId && String(m.userId) === String(userId)) ||
      (userEmail && m.user?.email?.toLowerCase() === userEmail.toLowerCase())
  );
  return matched?.meetingRole;
};

export function InvitedExternalMeetingsSection({
  myWorkspaceIds,
  showHeader = true,
  showEmptyState = false,
}: InvitedExternalMeetingsSectionProps) {
  const { tr, isEnglish } = useTranslation();
  const { data: meUser } = useGetMeQuery();
  const storeUser = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.access_token);
  const currentUser = meUser || storeUser;

  const decodedClaims = useMemo<DecodedAuthClaims | null>(() => {
    if (!accessToken) return null;
    try {
      return jwtDecode<DecodedAuthClaims>(accessToken);
    } catch {
      return null;
    }
  }, [accessToken]);

  const { data: myWorkspaces = [], isLoading: isLoadingWorkspaces } = useMyWorkspaces();
  const resolvedWorkspaceIds = useMemo(() => {
    const ids = new Set<string>();
    if (myWorkspaceIds) {
      myWorkspaceIds.forEach((id) => ids.add(String(id)));
    } else {
      myWorkspaces.forEach((w) => ids.add(String(w.id)));
    }
    const userWsRoles = (
      currentUser as { workspaceRoles?: UserWorkspaceRoleItem[] } | null | undefined
    )?.workspaceRoles;
    const storeWsRoles = (
      storeUser as { workspaceRoles?: UserWorkspaceRoleItem[] } | null | undefined
    )?.workspaceRoles;
    [userWsRoles, storeWsRoles, decodedClaims?.workspaceRoles].forEach((list) => {
      if (Array.isArray(list)) {
        list.forEach((item) => {
          if (item?.workspaceId) ids.add(String(item.workspaceId));
        });
      }
    });
    return ids;
  }, [myWorkspaceIds, myWorkspaces, currentUser, storeUser, decodedClaims]);

  const { data: allMeetings = [], isLoading: isLoadingMeetings } = useMeetingInformation();

  // Merge meetingRoles from getMe, login store user, and decoded JWT access_token
  const roleByMeetingId = useMemo(() => {
    const map = new Map<string, UserMeetingRoleItem>();
    const sources = [
      decodedClaims?.meetingRoles,
      (storeUser as { meetingRoles?: UserMeetingRoleItem[] } | null | undefined)?.meetingRoles,
      (currentUser as { meetingRoles?: UserMeetingRoleItem[] } | null | undefined)?.meetingRoles,
    ];
    sources.forEach((list) => {
      if (!Array.isArray(list)) return;
      list.forEach((mr) => {
        if (!mr?.meetingId) return;
        const id = String(mr.meetingId);
        const existing = map.get(id);
        map.set(id, {
          meetingId: id,
          meetingTitle: mr.meetingTitle || existing?.meetingTitle,
          meetingRole: mr.meetingRole || existing?.meetingRole,
        });
      });
    });
    return map;
  }, [decodedClaims, storeUser, currentUser]);

  const allMeetingsById = useMemo(() => {
    const map = new Map<string, MeetingInformation>();
    if (Array.isArray(allMeetings)) {
      allMeetings.forEach((m) => {
        if (m?.id) map.set(String(m.id), m);
      });
    }
    return map;
  }, [allMeetings]);

  // Fetch details for any meetingId in meetingRoles not present in allMeetings
  const missingMeetingIds = useMemo(() => {
    return Array.from(roleByMeetingId.keys()).filter((id) => !allMeetingsById.has(id));
  }, [roleByMeetingId, allMeetingsById]);

  const missingMeetingQueries = useQueries({
    queries: missingMeetingIds.map((id) => ({
      queryKey: QUERY_KEYS.MEETING_INFORMATION_DETAIL(id),
      queryFn: () => meetingInformationService.getById(id),
      enabled: Boolean(id),
      retry: false,
    })),
  });

  // For external meetings returned by GET /meeting-information without meetingUsers/role claim,
  // fetch /meeting-information/{id}/users to resolve the user's exact meetingRole.
  const externalIdsNeedingRole = useMemo(() => {
    const userId =
      (currentUser?.id ? String(currentUser.id) : undefined) || decodedClaims?.sub;
    const userEmail = currentUser?.email?.trim().toLowerCase() || decodedClaims?.email?.toLowerCase();
    const ids: string[] = [];
    allMeetingsById.forEach((meeting, id) => {
      const wsId = meeting.workspaceId ? String(meeting.workspaceId) : "";
      if (wsId && resolvedWorkspaceIds.has(wsId)) return;
      const roleFromMembers = findUserRoleInMeeting(meeting, userId, userEmail);
      const roleFromClaim = roleByMeetingId.get(id)?.meetingRole;
      if (!roleFromMembers && !roleFromClaim) {
        ids.push(id);
      }
    });
    return ids;
  }, [allMeetingsById, resolvedWorkspaceIds, roleByMeetingId, currentUser, decodedClaims]);

  const externalRoleQueries = useQueries({
    queries: externalIdsNeedingRole.map((id) => ({
      queryKey: QUERY_KEYS.MEETING_INFORMATION_USERS(id),
      queryFn: () => meetingInformationService.getMeetingUsers(id),
      enabled: Boolean(id),
      retry: false,
    })),
  });

  const externalMeetings = useMemo<ExternalMeetingItem[]>(() => {
    const userId =
      (currentUser?.id ? String(currentUser.id) : undefined) || decodedClaims?.sub;
    const userEmail = currentUser?.email?.trim().toLowerCase() || decodedClaims?.email?.toLowerCase();

    const detailById = new Map<string, MeetingInformation>(allMeetingsById);
    missingMeetingQueries.forEach((q) => {
      if (q.data?.id) {
        detailById.set(String(q.data.id), q.data);
      }
    });

    const roleFromUsersQueryById = new Map<string, string>();
    externalRoleQueries.forEach((q, idx) => {
      const mId = externalIdsNeedingRole[idx];
      const members = q.data?.meetingUsers || [];
      const matched = members.find(
        (m) =>
          (userId && String(m.userId) === String(userId)) ||
          (userEmail && m.user?.email?.toLowerCase() === userEmail)
      );
      if (mId && matched?.meetingRole) {
        roleFromUsersQueryById.set(mId, matched.meetingRole);
      }
    });

    const resultMap = new Map<string, ExternalMeetingItem>();

    // 1. Check meetings from allMeetings / fetched details
    detailById.forEach((meeting, id) => {
      const wsId = meeting.workspaceId ? String(meeting.workspaceId) : "";
      if (wsId && resolvedWorkspaceIds.has(wsId)) return;

      const roleFromMembers = findUserRoleInMeeting(meeting, userId, userEmail);
      const roleFromClaim = roleByMeetingId.get(id)?.meetingRole;
      const resolvedRole =
        roleFromMembers || roleFromClaim || roleFromUsersQueryById.get(id);
      if (!resolvedRole) return;

      resultMap.set(id, {
        id,
        title: meeting.title || roleByMeetingId.get(id)?.meetingTitle || tr("Cuộc họp được mời", "Invited Meeting"),
        meetingRole: resolvedRole,
        scheduledStart: meeting.scheduledStart || meeting.createdAt,
        status: meeting.status,
        workspaceName: meeting.workspace?.name,
      });
    });

    // 2. Fallback for any meetingRoles still loading or not returned by detail endpoint
    roleByMeetingId.forEach((mr, meetingId) => {
      if (resultMap.has(meetingId)) return;
      const matched = detailById.get(meetingId);
      if (matched?.workspaceId && resolvedWorkspaceIds.has(String(matched.workspaceId))) {
        return;
      }

      resultMap.set(meetingId, {
        id: meetingId,
        title: mr.meetingTitle || tr("Cuộc họp được mời", "Invited Meeting"),
        meetingRole: mr.meetingRole,
        scheduledStart: matched?.scheduledStart || matched?.createdAt,
        status: matched?.status,
        workspaceName: matched?.workspace?.name,
      });
    });

    return Array.from(resultMap.values()).sort((a, b) => {
      const tA = a.scheduledStart ? new Date(a.scheduledStart).getTime() : 0;
      const tB = b.scheduledStart ? new Date(b.scheduledStart).getTime() : 0;
      return tB - tA;
    });
  }, [
    allMeetingsById,
    missingMeetingQueries,
    externalRoleQueries,
    externalIdsNeedingRole,
    currentUser,
    decodedClaims,
    resolvedWorkspaceIds,
    roleByMeetingId,
    tr,
  ]);

  const isLoading =
    (isLoadingMeetings || isLoadingWorkspaces) && externalMeetings.length === 0;

  if (isLoading && showEmptyState) {
    return (
      <div className="rounded-2xl border border-border bg-card p-12 text-center shadow-sm">
        <LoadingSpinner />
      </div>
    );
  }

  if (externalMeetings.length === 0) {
    if (!showEmptyState) return null;
    return (
      <div className="rounded-2xl border border-border bg-card p-8 shadow-sm">
        <EmptyState
          title={tr("Chưa có thông tin cuộc họp được mời nào", "No invited meeting information yet")}
          description={tr(
            "Hiện tại tài khoản của bạn chưa được thêm vào cuộc họp nào ngoài các Không gian làm việc đang tham gia.",
            "Your account has not been added to any meetings outside your workspaces yet."
          )}
        />
      </div>
    );
  }

  return (
    <section className={showHeader ? "space-y-4 pt-4 border-t border-border/70" : "space-y-4"}>
      {showHeader && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold tracking-tight text-foreground">
                {tr(
                  "Cuộc họp được mời tham gia (Ngoài Workspace)",
                  "Invited Meetings (External Workspaces)"
                )}
              </h2>
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary border border-primary/20">
                {externalMeetings.length}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {tr(
                "Các cuộc họp bạn được thêm trực tiếp dù tài khoản không thuộc Không gian làm việc chứa cuộc họp đó.",
                "Meetings you were directly added to without being a member of their host workspace."
              )}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {externalMeetings.map((meeting) => {
          const isActive = (meeting.status || "").toLowerCase() === "active";
          const cardContent = (
            <>
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Video className="size-4" />
                    </div>
                    <h3 className={`text-sm font-bold text-foreground truncate ${isActive ? "group-hover:text-primary transition-colors" : ""}`}>
                      {meeting.title}
                    </h3>
                  </div>
                  {isActive ? (
                    <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-primary shrink-0 transition-colors" />
                  ) : (
                    <Lock className="size-4 text-muted-foreground shrink-0" />
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {meeting.meetingRole && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20">
                      {getMeetingRoleDisplayName(meeting.meetingRole)}
                    </span>
                  )}
                  {meeting.status && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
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
                        : tr("Tạm ngưng", "Paused")}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-border/50 text-[11px] text-muted-foreground gap-2">
                <span className="inline-flex items-center gap-1 truncate">
                  <FolderKanban className="size-3.5 shrink-0" />
                  <span className="truncate">
                    {meeting.workspaceName || tr("Workspace bên ngoài", "External workspace")}
                  </span>
                </span>
                {meeting.scheduledStart && (
                  <span className="inline-flex items-center gap-1 shrink-0 font-mono">
                    <Calendar className="size-3" />
                    {new Date(meeting.scheduledStart).toLocaleDateString(
                      isEnglish ? "en-GB" : "vi-VN"
                    )}
                  </span>
                )}
              </div>
            </>
          );

          return isActive ? (
            <Link
              key={meeting.id}
              to={`/meetings/${meeting.id}`}
              className="group rounded-2xl border border-border/80 bg-card p-4 shadow-xs hover:border-primary/40 hover:shadow-md transition-all flex flex-col justify-between gap-3"
            >
              {cardContent}
            </Link>
          ) : (
            <div
              key={meeting.id}
              title={tr(
                "Cuộc họp đang tạm ngưng — chỉ Quản lý Workspace mới có thể xem",
                "Meeting is paused — only Workspace Manager can view"
              )}
              className="rounded-2xl border border-border/80 bg-card/60 p-4 opacity-65 cursor-not-allowed select-none flex flex-col justify-between gap-3"
            >
              {cardContent}
            </div>
          );
        })}
      </div>
    </section>
  );
}
