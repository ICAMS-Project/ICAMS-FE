import type { Workspace } from "@/features/workspaces/types";

/**
 * Builds a map from userId -> active workspace names (excluding currentWorkspaceId).
 */
export function buildUserWorkspacesMap(
  workspacesData: Workspace[] | unknown,
  currentWorkspaceId?: string
): Map<string, string[]> {
  const map = new Map<string, string[]>();
  const list = Array.isArray(workspacesData) ? (workspacesData as Workspace[]) : [];

  list.forEach((ws) => {
    if ((ws.isActive || "").trim().toLowerCase() === "inactive") return;
    if (currentWorkspaceId && ws.id === currentWorkspaceId) return;
    const wsName = ws.name?.trim();
    if (!wsName) return;

    (ws.workspaceUsers || []).forEach((wu) => {
      const uid = String(wu.userId);
      const existing = map.get(uid) || [];
      if (!existing.includes(wsName)) {
        existing.push(wsName);
        map.set(uid, existing);
      }
    });
  });

  return map;
}

interface MemberWorkspaceBadgesProps {
  isInWorkspace: boolean;
  otherWorkspaces: string[];
  outsideLabel?: string;
}

/**
 * Displays a green `WS` badge for members in the current workspace,
 * amber `WS: <name>` badges for outside members who belong to other workspaces,
 * or a muted `Outside WS` badge if they belong to no active workspace.
 */
export function MemberWorkspaceBadges({
  isInWorkspace,
  otherWorkspaces,
  outsideLabel = "Ngoài WS",
}: MemberWorkspaceBadgesProps) {
  if (isInWorkspace) {
    return (
      <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shrink-0">
        WS
      </span>
    );
  }

  if (otherWorkspaces.length > 0) {
    return (
      <>
        {otherWorkspaces.map((wsName) => (
          <span
            key={wsName}
            title={wsName}
            className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25 shrink-0 max-w-[140px] truncate"
          >
            WS: {wsName}
          </span>
        ))}
      </>
    );
  }

  return (
    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-medium bg-muted text-muted-foreground border border-border shrink-0">
      {outsideLabel}
    </span>
  );
}
