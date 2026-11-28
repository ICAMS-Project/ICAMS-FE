import { isManager, isSecretary } from "@/shared/utils/role";

export type NormalizedMeetingRole = "secretary" | "manager" | "participant";

const ROLE_TOUR_PREFIX = "icams_meeting_role_tour_v1_";

export function normalizeMeetingRole(
  role?: string | null
): NormalizedMeetingRole | null {
  if (!role) return null;
  if (isSecretary(role)) return "secretary";
  if (isManager(role)) return "manager";
  return "participant";
}

export function getRoleTourStorageKey(
  userId: string | number | null | undefined,
  role: NormalizedMeetingRole
): string {
  return `${ROLE_TOUR_PREFIX}${userId || "guest"}_${role}`;
}

export function hasSeenRoleTour(
  userId: string | number | null | undefined,
  role: NormalizedMeetingRole
): boolean {
  try {
    return localStorage.getItem(getRoleTourStorageKey(userId, role)) === "true";
  } catch {
    return false;
  }
}
