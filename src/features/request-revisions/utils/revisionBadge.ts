import type { RequestRevision } from "../types";
import type { Workspace } from "@/features/workspaces/types";
import type { MeetingRecord } from "@/features/meeting-records/types";
import { isSystemAdmin } from "@/shared/utils/role";

interface UserLike {
  id?: string | number;
  email?: string;
  workspaceRoles?: Array<{ workspaceId?: string; workspaceRole?: string }>;
  meetingRoles?: Array<{ meetingId?: string; meetingRole?: string }>;
}

const PENDING_STATUSES = new Set(["pending", "new", "in_progress"]);

const isWsManagerRole = (role?: string | null) => {
  const r = (role || "").trim().toLowerCase();
  return r === "mana" || r === "manager" || r === "admin" || r === "owner";
};

const matchesUser = (
  userId: unknown,
  userEmail: unknown,
  myId: string,
  myEmail: string
) => {
  const uid = userId ? String(userId).trim() : "";
  const email = typeof userEmail === "string" ? userEmail.trim().toLowerCase() : "";
  return Boolean((myId && uid === myId) || (myEmail && email === myEmail));
};

/**
 * Đếm số yêu cầu đang chờ Admin xử lý (được gửi trực tiếp tới Admin / System Admin).
 */
export function getAdminPendingRevisionCount(
  revisions: RequestRevision[],
  currentUser?: UserLike | null
): number {
  if (!Array.isArray(revisions)) return 0;
  const myId = currentUser?.id ? String(currentUser.id).trim() : "";
  const myEmail = (currentUser?.email || "").trim().toLowerCase();

  return revisions.filter((rev) => {
    const status = (rev.status || "").trim().toLowerCase();
    if (!PENDING_STATUSES.has(status)) return false;

    const isDirectToMe =
      matchesUser(rev.managerId || rev.manager?.id, rev.manager?.email, myId, myEmail) ||
      matchesUser(rev.reviewerId || rev.reviewer?.id, rev.reviewer?.email, myId, myEmail);

    const managerRoleRaw = rev.manager?.role;
    const managerRole =
      typeof managerRoleRaw === "string"
        ? managerRoleRaw
        : (managerRoleRaw as { name?: string } | undefined)?.name;
    const isTargetAdminRole = isSystemAdmin(managerRole);
    const mentionsSystemAdmin = (rev.content || "")
      .toLowerCase()
      .includes("system admin");

    return isDirectToMe || isTargetAdminRole || mentionsSystemAdmin;
  }).length;
}

/**
 * Đếm số yêu cầu đang chờ người dùng hiện tại xử lý:
 * - Host / người được chỉ định duyệt: status = pending / new / in_progress
 * - Quản lý Workspace: status = ok (sau khi Host đã Chấp nhận)
 */
export function getUserPendingRevisionCount(
  revisions: RequestRevision[],
  currentUser?: UserLike | null,
  myWorkspaces: Workspace[] = [],
  allMeetings: MeetingRecord[] = []
): number {
  if (!Array.isArray(revisions) || !currentUser) return 0;
  const myId = currentUser.id ? String(currentUser.id).trim() : "";
  const myEmail = (currentUser.email || "").trim().toLowerCase();
  if (!myId && !myEmail) return 0;

  const managedWorkspaceIds = new Set<string>();
  myWorkspaces.forEach((ws) => {
    const wsMembers = (
      ws as {
        workspaceUsers?: Array<{
          userId?: string;
          workspaceRole?: string;
          user?: { email?: string };
        }>;
      }
    )?.workspaceUsers;
    if (!Array.isArray(wsMembers)) return;
    const isMgr = wsMembers.some(
      (u) =>
        matchesUser(u.userId, u.user?.email, myId, myEmail) &&
        isWsManagerRole(u.workspaceRole)
    );
    if (isMgr && ws.id) managedWorkspaceIds.add(String(ws.id).trim());
  });

  if (Array.isArray(currentUser.workspaceRoles)) {
    currentUser.workspaceRoles.forEach((item) => {
      if (item?.workspaceId && isWsManagerRole(item.workspaceRole)) {
        managedWorkspaceIds.add(String(item.workspaceId).trim());
      }
    });
  }

  const meetingWorkspaceMap = new Map<string, string>();
  const hostMeetingIds = new Set<string>();
  if (Array.isArray(currentUser.meetingRoles)) {
    currentUser.meetingRoles.forEach((mr) => {
      const mRole = (mr?.meetingRole || "").trim().toLowerCase();
      if (
        mr?.meetingId &&
        (mRole === "host" || mRole === "manager" || mRole === "chair")
      ) {
        hostMeetingIds.add(String(mr.meetingId).trim());
      }
    });
  }
  allMeetings.forEach((m) => {
    if (m.id && m.workspaceId) {
      meetingWorkspaceMap.set(String(m.id).trim(), String(m.workspaceId).trim());
    }
    const members = m.meetingUsers || m.meetingRecordUsers || m.users || [];
    const isHost = members.some((member) => {
      if (!matchesUser(member.userId, member.user?.email, myId, myEmail)) {
        return false;
      }
      const mRole = (member.meetingRole || "").trim().toLowerCase();
      return mRole === "host" || mRole === "manager" || mRole === "chair";
    });
    if (isHost && m.id) {
      hostMeetingIds.add(String(m.id).trim());
    }
  });

  return revisions.filter((rev) => {
    const status = (rev.status || "").trim().toLowerCase();

    if (PENDING_STATUSES.has(status)) {
      const isTarget =
        matchesUser(rev.managerId || rev.manager?.id, rev.manager?.email, myId, myEmail) ||
        matchesUser(rev.reviewerId || rev.reviewer?.id, rev.reviewer?.email, myId, myEmail) ||
        hostMeetingIds.has(String(rev.meetingInformationId || "").trim());
      const isSenderOnly =
        matchesUser(rev.secretaryId || rev.secretary?.id, rev.secretary?.email, myId, myEmail) ||
        matchesUser(rev.senderId || rev.sender?.id, rev.sender?.email, myId, myEmail);
      return isTarget && !isSenderOnly;
    }

    if (
      (status === "waitting" || status === "waiting") &&
      managedWorkspaceIds.size > 0
    ) {
      const wsId =
        (rev.meetingRecord as { workspaceId?: string } | undefined)?.workspaceId ||
        meetingWorkspaceMap.get(String(rev.meetingInformationId || "").trim());
      return Boolean(wsId && managedWorkspaceIds.has(String(wsId).trim()));
    }

    return false;
  }).length;
}
