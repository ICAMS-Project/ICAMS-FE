import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQueries } from "@tanstack/react-query";
import { jwtDecode } from "jwt-decode";
import {
  Calendar,
  ArrowUpRight,
  Video,
  FolderKanban,
  Lock,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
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
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "active" | "paused">("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);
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

  const filteredMeetings = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return externalMeetings.filter((m) => {
      const isActive = (m.status || "").toLowerCase() === "active";
      if (statusFilter === "active" && !isActive) return false;
      if (statusFilter === "paused" && isActive) return false;
      if (!query) return true;
      return (
        m.title.toLowerCase().includes(query) ||
        (m.workspaceName || "").toLowerCase().includes(query)
      );
    });
  }, [externalMeetings, searchTerm, statusFilter]);

  const totalItems = filteredMeetings.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const hasPrevPage = safeCurrentPage > 1;
  const hasNextPage = safeCurrentPage < totalPages;
  const paginatedMeetings = filteredMeetings.slice(
    (safeCurrentPage - 1) * pageSize,
    safeCurrentPage * pageSize
  );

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

      {/* Search & Status Filter Bar */}
      <div className="rounded-2xl border border-border/80 bg-card p-3.5 shadow-xs flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder={tr(
              "Tìm theo tên cuộc họp hoặc Workspace...",
              "Search by meeting title or workspace..."
            )}
            className="h-9 w-full rounded-xl border border-input bg-muted/40 pl-9 pr-8 text-xs outline-none focus:border-primary focus:bg-background"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setCurrentPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label={tr("Xóa tìm kiếm", "Clear search")}
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between md:justify-end gap-2.5 flex-wrap">
          <div className="inline-flex items-center rounded-xl border border-border/80 bg-muted/40 p-1 gap-1">
            {(
              [
                { value: "ALL", label: tr("Tất cả", "All"), dot: "bg-primary" },
                { value: "active", label: tr("Đang hoạt động", "Active"), dot: "bg-emerald-500" },
                { value: "paused", label: tr("Tạm ngưng", "Paused"), dot: "bg-muted-foreground" },
              ] as const
            ).map((opt) => {
              const active = statusFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(opt.value);
                    setCurrentPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-background text-foreground shadow-xs border border-border/80"
                      : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                  }`}
                >
                  <span className={`size-1.5 rounded-full ${opt.dot}`} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary border border-primary/20">
            {totalItems} {tr("cuộc họp", "meetings")}
          </span>
        </div>
      </div>

      {filteredMeetings.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center shadow-xs space-y-2">
          <p className="text-sm font-medium text-muted-foreground">
            {tr("Không tìm thấy cuộc họp phù hợp với bộ lọc.", "No meetings match your current filter.")}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs"
            onClick={() => {
              setSearchTerm("");
              setStatusFilter("ALL");
              setCurrentPage(1);
            }}
          >
            {tr("Đặt lại bộ lọc", "Reset filters")}
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedMeetings.map((meeting) => {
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

          {/* Pagination */}
          <div className="rounded-2xl border border-border/80 bg-card px-4 py-3 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            <div>
              {tr("Đang hiển thị", "Showing")}{" "}
              <strong className="text-foreground">
                {totalItems > 0 ? (safeCurrentPage - 1) * pageSize + 1 : 0}–
                {Math.min(safeCurrentPage * pageSize, totalItems)}
              </strong>{" "}
              {tr("trên", "of")}{" "}
              <strong className="text-foreground">{totalItems}</strong>{" "}
              {tr("cuộc họp", "meetings")}
            </div>

            <div className="flex items-center gap-3 flex-wrap justify-center">
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-8 rounded-lg"
                  disabled={!hasPrevPage}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  aria-label={tr("Trang trước", "Previous page")}
                >
                  <ChevronLeft className="size-3.5" />
                </Button>

                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(
                    (p) =>
                      totalPages <= 5 ||
                      p === 1 ||
                      p === totalPages ||
                      Math.abs(p - safeCurrentPage) <= 1
                  )
                  .map((p, idx, arr) => {
                    const prev = arr[idx - 1];
                    const showEllipsis = prev !== undefined && p - prev > 1;
                    return (
                      <div key={p} className="flex items-center gap-1.5">
                        {showEllipsis && (
                          <span className="px-1 text-muted-foreground">…</span>
                        )}
                        <Button
                          type="button"
                          variant={p === safeCurrentPage ? "default" : "outline"}
                          size="sm"
                          className="h-8 min-w-8 px-2.5 rounded-lg text-xs font-semibold"
                          onClick={() => setCurrentPage(p)}
                        >
                          {p}
                        </Button>
                      </div>
                    );
                  })}

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-8 rounded-lg"
                  disabled={!hasNextPage}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  aria-label={tr("Trang sau", "Next page")}
                >
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>

              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="h-8 rounded-lg border border-input bg-card px-2.5 text-xs outline-none focus:border-primary"
              >
                <option value={6}>6 / {tr("trang", "page")}</option>
                <option value={9}>9 / {tr("trang", "page")}</option>
                <option value={12}>12 / {tr("trang", "page")}</option>
                <option value={18}>18 / {tr("trang", "page")}</option>
              </select>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
