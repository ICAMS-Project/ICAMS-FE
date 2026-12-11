import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/shared/components/ui/avatar";
import {
  CheckCircle2,
  Loader2,
  Search,
  Shield,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useUsers } from "@/features/users/hooks";
import { useWorkspaces } from "@/features/workspaces/hooks";
import {
  buildUserWorkspacesMap,
  MemberWorkspaceBadges,
} from "@/shared/components/WorkspaceMemberBadges";
import { getRoleDisplayName, isManager, isSystemAdmin } from "@/shared/utils/role";
import { useTranslation } from "@/shared/i18n";
import type { WorkspaceUser } from "../types";

export type WorkspaceMemberRole = "member" | "Mana";

export interface SelectedWorkspaceMember {
  userId: string;
  role: WorkspaceMemberRole;
}

interface WorkspaceMemberPickerProps {
  selectedMembers: SelectedWorkspaceMember[];
  onChangeSelectedMembers: (members: SelectedWorkspaceMember[]) => void;
  existingUsers?: WorkspaceUser[];
  workspaceId?: string;
  allowManagerRole?: boolean;
  disabled?: boolean;
  label?: string;
}

export function WorkspaceMemberPicker({
  selectedMembers,
  onChangeSelectedMembers,
  existingUsers = [],
  workspaceId,
  allowManagerRole = true,
  disabled = false,
  label,
}: WorkspaceMemberPickerProps) {
  const { tr } = useTranslation();
  const { data: usersData, isLoading: isLoadingUsers } = useUsers();
  const { data: workspacesData } = useWorkspaces();
  const [searchFilter, setSearchFilter] = useState("");
  const [defaultRole, setDefaultRole] = useState<WorkspaceMemberRole>("member");

  const hasExistingManager = useMemo(
    () => existingUsers.some((u) => isManager(u.workspaceRole)),
    [existingUsers]
  );

  const selectedManagerId = useMemo(
    () => selectedMembers.find((m) => m.role === "Mana")?.userId || null,
    [selectedMembers]
  );

  const hasAnyManager = hasExistingManager || Boolean(selectedManagerId);
  const effectiveDefaultRole: WorkspaceMemberRole =
    allowManagerRole && !hasAnyManager ? defaultRole : "member";

  const userWorkspacesMap = useMemo(
    () => buildUserWorkspacesMap(workspacesData, workspaceId),
    [workspacesData, workspaceId]
  );

  const existingUserIds = useMemo(
    () => new Set(existingUsers.map((u) => String(u.userId))),
    [existingUsers]
  );

  const selectedRoleById = useMemo(() => {
    const map = new Map<string, WorkspaceMemberRole>();
    selectedMembers.forEach((m) => map.set(m.userId, m.role));
    return map;
  }, [selectedMembers]);

  const activeUsers = useMemo(() => {
    if (!Array.isArray(usersData)) return [];
    return usersData.filter(
      (u) => u.isActive === "active" && !isSystemAdmin(u.role)
    );
  }, [usersData]);

  const filteredActiveUsers = useMemo(() => {
    const query = searchFilter.trim().toLowerCase();
    const list = !query
      ? activeUsers
      : activeUsers.filter((u) => {
          const otherWs = userWorkspacesMap.get(String(u.id)) || [];
          return (
            (u.fullName || "").toLowerCase().includes(query) ||
            (u.email || "").toLowerCase().includes(query) ||
            otherWs.some((ws) => ws.toLowerCase().includes(query))
          );
        });

    return [...list].sort((a, b) => {
      const aIn = existingUserIds.has(String(a.id));
      const bIn = existingUserIds.has(String(b.id));
      if (aIn !== bIn) return aIn ? -1 : 1;
      return (a.fullName || a.email || "").localeCompare(
        b.fullName || b.email || "",
        "vi"
      );
    });
  }, [activeUsers, searchFilter, userWorkspacesMap, existingUserIds]);

  const selectableFilteredUsers = useMemo(
    () =>
      filteredActiveUsers.filter((u) => !existingUserIds.has(String(u.id))),
    [filteredActiveUsers, existingUserIds]
  );

  const availableCount = useMemo(
    () => activeUsers.filter((u) => !existingUserIds.has(String(u.id))).length,
    [activeUsers, existingUserIds]
  );

  const selectedUsersMap = useMemo(() => {
    const map = new Map<string, (typeof activeUsers)[number]>();
    activeUsers.forEach((u) => map.set(String(u.id), u));
    return map;
  }, [activeUsers]);

  const toggleUserSelection = (userId: string) => {
    if (disabled || existingUserIds.has(userId)) return;
    if (selectedRoleById.has(userId)) {
      onChangeSelectedMembers(
        selectedMembers.filter((m) => m.userId !== userId)
      );
    } else {
      onChangeSelectedMembers([
        ...selectedMembers,
        { userId, role: effectiveDefaultRole },
      ]);
      if (effectiveDefaultRole === "Mana") {
        setDefaultRole("member");
      }
    }
  };

  const updateMemberRole = (userId: string, role: WorkspaceMemberRole) => {
    if (disabled) return;
    if (role === "Mana") {
      if (!allowManagerRole) {
        toast.error(
          tr(
            "Bạn chỉ có quyền thêm thành viên với vai trò Thành viên.",
            "You can only add users with the Member role."
          )
        );
        return;
      }
      if (hasExistingManager) {
        toast.error(
          tr(
            "Workspace này đã có 1 Quản lý. Mỗi Workspace chỉ được có tối đa 1 Quản lý.",
            "This Workspace already has 1 Manager. Each Workspace can only have 1 Manager."
          )
        );
        return;
      }
      if (selectedManagerId && selectedManagerId !== userId) {
        toast.error(
          tr(
            "Mỗi Workspace chỉ được chọn tối đa 1 Quản lý.",
            "Each Workspace can only have 1 Manager."
          )
        );
        return;
      }
      setDefaultRole("member");
    }
    onChangeSelectedMembers(
      selectedMembers.map((m) => (m.userId === userId ? { ...m, role } : m))
    );
  };

  const handleChangeDefaultRole = (role: WorkspaceMemberRole) => {
    if (role === "Mana" && (!allowManagerRole || hasAnyManager)) return;
    setDefaultRole(role);
  };

  const handleToggleSelectAllFiltered = () => {
    if (disabled || selectableFilteredUsers.length === 0) return;
    const filteredIds = selectableFilteredUsers.map((u) => String(u.id));
    const allSelected = filteredIds.every((id) => selectedRoleById.has(id));
    if (allSelected) {
      const filteredSet = new Set(filteredIds);
      onChangeSelectedMembers(
        selectedMembers.filter((m) => !filteredSet.has(m.userId))
      );
    } else {
      const next = [...selectedMembers];
      let assignedManager = hasAnyManager;
      filteredIds.forEach((id) => {
        if (!selectedRoleById.has(id)) {
          const roleToUse: WorkspaceMemberRole =
            allowManagerRole && !assignedManager && effectiveDefaultRole === "Mana"
              ? "Mana"
              : "member";
          if (roleToUse === "Mana") assignedManager = true;
          next.push({ userId: id, role: roleToUse });
        }
      });
      if (effectiveDefaultRole === "Mana") setDefaultRole("member");
      onChangeSelectedMembers(next);
    }
  };

  const getInitial = (name?: string, email?: string) => {
    if (name && name.trim().length > 0) return name.trim().charAt(0).toUpperCase();
    if (email && email.trim().length > 0) return email.trim().charAt(0).toUpperCase();
    return "U";
  };

  const allFilteredSelected =
    selectableFilteredUsers.length > 0 &&
    selectableFilteredUsers.every((u) => selectedRoleById.has(String(u.id)));

  const managerCount = selectedMembers.filter((m) => m.role === "Mana").length;
  const memberCount = selectedMembers.length - managerCount;

  return (
    <div className="space-y-3">
      {/* Header row */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <label className="text-xs font-semibold text-foreground flex items-center gap-1.5 flex-wrap">
          <Users className="size-3.5 text-primary" />
          <span>{label || tr("Chọn thành viên", "Select Members")}</span>
          {selectedMembers.length > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
              {selectedMembers.length} {tr("đã chọn", "selected")}
              {managerCount > 0 ? ` (${managerCount} ${tr("QL", "Mgr")}, ${memberCount} ${tr("TV", "Mem")})` : ""}
            </span>
          )}
        </label>

        {selectableFilteredUsers.length > 0 && (
          <button
            type="button"
            disabled={disabled}
            onClick={handleToggleSelectAllFiltered}
            className="text-[11px] font-semibold text-primary hover:underline cursor-pointer disabled:opacity-50 shrink-0"
          >
            {allFilteredSelected
              ? tr("Bỏ chọn tất cả", "Deselect all")
              : tr("Chọn tất cả", "Select all")}
          </button>
        )}
      </div>

      {/* Selected user chips with role badge */}
      {selectedMembers.length > 0 && (
        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 rounded-xl bg-primary/5 border border-primary/15">
          {selectedMembers.map((member) => {
            const u = selectedUsersMap.get(member.userId);
            const displayName = u?.fullName || u?.email || member.userId;
            const isMgr = member.role === "Mana";
            return (
              <span
                key={member.userId}
                className="inline-flex items-center gap-1.5 rounded-full bg-background border border-primary/25 pl-1.5 pr-2 py-0.5 text-[11px] font-medium text-foreground shadow-2xs"
              >
                <span className="size-4 rounded-full bg-primary/15 text-primary font-bold text-[9px] flex items-center justify-center">
                  {getInitial(u?.fullName, u?.email)}
                </span>
                <span className="max-w-[120px] truncate">{displayName}</span>
                {allowManagerRole ? (
                  <button
                    type="button"
                    disabled={disabled || (!isMgr && hasAnyManager)}
                    onClick={() =>
                      updateMemberRole(member.userId, isMgr ? "member" : "Mana")
                    }
                    title={
                      !isMgr && hasAnyManager
                        ? tr(
                            "Mỗi Workspace chỉ có tối đa 1 Quản lý",
                            "Each Workspace can only have 1 Manager"
                          )
                        : tr("Bấm để đổi vai trò", "Click to switch role")
                    }
                    className={`rounded-full px-1.5 py-0.2 text-[9px] font-bold transition-colors ${
                      !isMgr && hasAnyManager
                        ? "bg-muted text-muted-foreground/60 border border-border cursor-not-allowed"
                        : isMgr
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 cursor-pointer"
                        : "bg-muted text-muted-foreground border border-border cursor-pointer"
                    }`}
                  >
                    {isMgr ? tr("Quản lý", "Manager") : tr("Thành viên", "Member")}
                  </button>
                ) : (
                  <span className="rounded-full px-1.5 py-0.2 text-[9px] font-bold bg-muted text-muted-foreground border border-border">
                    {tr("Thành viên", "Member")}
                  </span>
                )}
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleUserSelection(member.userId)}
                  className="text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                  aria-label={tr("Bỏ chọn", "Remove")}
                >
                  <X className="size-3" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Search box */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
        <input
          type="text"
          value={searchFilter}
          disabled={disabled}
          onChange={(e) => setSearchFilter(e.target.value)}
          placeholder={tr(
            "Tìm nhanh theo họ tên hoặc email...",
            "Quick search by name or email..."
          )}
          className="h-9 w-full rounded-xl border border-input bg-muted/30 pl-9 pr-8 text-xs outline-none transition-colors focus:border-primary focus:bg-background focus:ring-1 focus:ring-ring"
        />
        {searchFilter && (
          <button
            type="button"
            onClick={() => setSearchFilter("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {/* User list with per-row role toggle when selected */}
      <div className="border border-border/80 rounded-xl overflow-hidden max-h-60 overflow-y-auto divide-y divide-border/50 bg-card">
        {isLoadingUsers ? (
          <div className="flex items-center justify-center p-6 text-xs text-muted-foreground gap-2">
            <Loader2 className="size-4 animate-spin text-primary" />
            <span>
              {tr("Đang tải danh sách người dùng...", "Loading users list...")}
            </span>
          </div>
        ) : filteredActiveUsers.length > 0 ? (
          filteredActiveUsers.map((u) => {
            const uid = String(u.id);
            const isAlreadyIn = existingUserIds.has(uid);
            const selectedRole = selectedRoleById.get(uid);
            const isSelected = Boolean(selectedRole);

            return (
              <div
                key={uid}
                onClick={
                  isAlreadyIn ? undefined : () => toggleUserSelection(uid)
                }
                aria-disabled={isAlreadyIn}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 text-xs transition-colors ${
                  isAlreadyIn
                    ? "bg-muted/30 opacity-60 cursor-not-allowed select-none"
                    : isSelected
                    ? "bg-primary/8 cursor-pointer"
                    : "hover:bg-muted/40 cursor-pointer"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar className="size-8 border border-border/60 shrink-0">
                    <AvatarFallback
                      className={`font-bold text-[11px] ${
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "bg-primary/10 text-primary"
                      }`}
                    >
                      {getInitial(u.fullName, u.email)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="font-semibold text-foreground truncate">
                        {u.fullName || tr("Chưa cập nhật tên", "Unnamed")}
                      </p>
                      <MemberWorkspaceBadges
                        isInWorkspace={isAlreadyIn}
                        otherWorkspaces={
                          isAlreadyIn ? [] : userWorkspacesMap.get(uid) || []
                        }
                        outsideLabel={
                          workspaceId
                            ? tr("Ngoài WS", "Outside WS")
                            : tr("Chưa có WS", "No WS")
                        }
                      />
                      <span className="hidden sm:inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-semibold bg-muted text-muted-foreground border border-border/60 shrink-0">
                        <Shield className="size-2.5" />
                        {getRoleDisplayName(u.role)}
                      </span>
                    </div>
                    {u.email && (
                      <p className="text-[11px] text-muted-foreground font-mono truncate">
                        {u.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-2">
                  {isAlreadyIn ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground px-2 py-0.5 rounded-full bg-muted border border-border/60">
                      <UserCheck className="size-3" />
                      {tr("Đã tham gia", "Joined")}
                    </span>
                  ) : (
                    <>
                      {isSelected && allowManagerRole && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center rounded-lg border border-border/80 bg-background p-0.5 gap-0.5"
                        >
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => updateMemberRole(uid, "member")}
                            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                              selectedRole === "member"
                                ? "bg-primary text-primary-foreground shadow-2xs"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {tr("Thành viên", "Member")}
                          </button>
                          <button
                            type="button"
                            disabled={
                              disabled || (selectedRole !== "Mana" && hasAnyManager)
                            }
                            title={
                              selectedRole !== "Mana" && hasAnyManager
                                ? tr(
                                    "Mỗi Workspace chỉ có tối đa 1 Quản lý",
                                    "Each Workspace can only have 1 Manager"
                                  )
                                : undefined
                            }
                            onClick={() => updateMemberRole(uid, "Mana")}
                            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                              selectedRole !== "Mana" && hasAnyManager
                                ? "text-muted-foreground/45 cursor-not-allowed"
                                : selectedRole === "Mana"
                                ? "bg-amber-500 text-white shadow-2xs cursor-pointer"
                                : "text-muted-foreground hover:text-foreground cursor-pointer"
                            }`}
                          >
                            {tr("Quản lý", "Manager")}
                          </button>
                        </div>
                      )}
                      {isSelected && !allowManagerRole && (
                        <span className="rounded-md px-2 py-0.5 text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20">
                          {tr("Thành viên", "Member")}
                        </span>
                      )}

                      {isSelected ? (
                        <CheckCircle2 className="size-5 text-primary shrink-0" />
                      ) : (
                        <span className="size-5 rounded-full border-2 border-border bg-background hover:border-primary/70 transition-colors block shrink-0" />
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-6 text-center text-xs text-muted-foreground">
            {searchFilter.trim()
              ? tr(
                  "Không tìm thấy người dùng phù hợp.",
                  "No matching users found."
                )
              : tr(
                  "Hiện không có người dùng nào đang hoạt động.",
                  "No active users found."
                )}
          </div>
        )}
      </div>

      {!isLoadingUsers && availableCount === 0 && activeUsers.length > 0 && (
        <p className="text-[11px] text-muted-foreground">
          {tr(
            `Tất cả ${activeUsers.length} người dùng đang hoạt động đều đã có mặt trong Workspace này.`,
            `All ${activeUsers.length} active users are already in this Workspace.`
          )}
        </p>
      )}

      {/* Default role for next selections */}
      {allowManagerRole ? (
        <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
          <div className="space-y-0.5">
            <span className="text-[11px] text-muted-foreground block">
              {tr(
                "Vai trò mặc định cho người chọn tiếp theo:",
                "Default role for next selection:"
              )}
            </span>
            {hasAnyManager && (
              <span className="text-[10px] text-amber-600 dark:text-amber-400 block">
                {tr(
                  "Workspace đã có 1 Quản lý (tối đa 1 Quản lý / Workspace).",
                  "This Workspace already has 1 Manager (max 1 Manager / Workspace)."
                )}
              </span>
            )}
          </div>
          <div className="inline-flex items-center rounded-xl border border-border/80 bg-muted/40 p-0.5 gap-1">
            <button
              type="button"
              disabled={disabled}
              onClick={() => handleChangeDefaultRole("member")}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ${
                effectiveDefaultRole === "member"
                  ? "bg-background text-foreground shadow-2xs border border-border/80"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tr("Thành viên", "Member")}
            </button>
            <button
              type="button"
              disabled={disabled || hasAnyManager}
              title={
                hasAnyManager
                  ? tr(
                      "Mỗi Workspace chỉ có tối đa 1 Quản lý",
                      "Each Workspace can only have 1 Manager"
                    )
                  : undefined
              }
              onClick={() => handleChangeDefaultRole("Mana")}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all ${
                hasAnyManager
                  ? "text-muted-foreground/45 cursor-not-allowed"
                  : effectiveDefaultRole === "Mana"
                  ? "bg-background text-amber-600 dark:text-amber-400 shadow-2xs border border-border/80 cursor-pointer"
                  : "text-muted-foreground hover:text-foreground cursor-pointer"
              }`}
            >
              {tr("Quản lý", "Manager")}
            </button>
          </div>
        </div>
      ) : (
        <p className="text-[11px] text-muted-foreground pt-1">
          {tr(
            "Lưu ý: Quản lý Workspace chỉ có thể thêm người dùng mới với vai trò Thành viên.",
            "Note: Workspace Manager can only add new users with the Member role."
          )}
        </p>
      )}
    </div>
  );
}
