import { useMemo, useState } from "react";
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
import { getRoleDisplayName } from "@/shared/utils/role";
import { useTranslation } from "@/shared/i18n";
import type { WorkspaceUser } from "../types";

export type WorkspaceMemberRole = "member" | "Mana";

interface WorkspaceMemberPickerProps {
  selectedUserIds: string[];
  onChangeSelectedIds: (ids: string[]) => void;
  role: WorkspaceMemberRole;
  onChangeRole: (role: WorkspaceMemberRole) => void;
  existingUsers?: WorkspaceUser[];
  disabled?: boolean;
  label?: string;
}

export function WorkspaceMemberPicker({
  selectedUserIds,
  onChangeSelectedIds,
  role,
  onChangeRole,
  existingUsers = [],
  disabled = false,
  label,
}: WorkspaceMemberPickerProps) {
  const { tr } = useTranslation();
  const { data: usersData, isLoading: isLoadingUsers } = useUsers();
  const [searchFilter, setSearchFilter] = useState("");

  const existingUserIds = useMemo(
    () => new Set(existingUsers.map((u) => String(u.userId))),
    [existingUsers]
  );

  const activeUsers = useMemo(() => {
    if (!Array.isArray(usersData)) return [];
    return usersData.filter((u) => u.isActive === "active");
  }, [usersData]);

  const filteredActiveUsers = useMemo(() => {
    const query = searchFilter.trim().toLowerCase();
    if (!query) return activeUsers;
    return activeUsers.filter(
      (u) =>
        (u.fullName || "").toLowerCase().includes(query) ||
        (u.email || "").toLowerCase().includes(query)
    );
  }, [activeUsers, searchFilter]);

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
    if (selectedUserIds.includes(userId)) {
      onChangeSelectedIds(selectedUserIds.filter((id) => id !== userId));
    } else {
      onChangeSelectedIds([...selectedUserIds, userId]);
    }
  };

  const handleToggleSelectAllFiltered = () => {
    if (disabled || selectableFilteredUsers.length === 0) return;
    const filteredIds = selectableFilteredUsers.map((u) => String(u.id));
    const allSelected = filteredIds.every((id) => selectedUserIds.includes(id));
    if (allSelected) {
      onChangeSelectedIds(
        selectedUserIds.filter((id) => !filteredIds.includes(id))
      );
    } else {
      onChangeSelectedIds(
        Array.from(new Set([...selectedUserIds, ...filteredIds]))
      );
    }
  };

  const getInitial = (name?: string, email?: string) => {
    if (name && name.trim().length > 0) return name.trim().charAt(0).toUpperCase();
    if (email && email.trim().length > 0) return email.trim().charAt(0).toUpperCase();
    return "U";
  };

  const allFilteredSelected =
    selectableFilteredUsers.length > 0 &&
    selectableFilteredUsers.every((u) => selectedUserIds.includes(String(u.id)));

  return (
    <div className="space-y-3">
      {/* Header row */}
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <Users className="size-3.5 text-primary" />
          <span>{label || tr("Chọn thành viên", "Select Members")}</span>
          {selectedUserIds.length > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
              {selectedUserIds.length} {tr("đã chọn", "selected")}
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

      {/* Selected user chips */}
      {selectedUserIds.length > 0 && (
        <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto p-2 rounded-xl bg-primary/5 border border-primary/15">
          {selectedUserIds.map((uid) => {
            const u = selectedUsersMap.get(uid);
            const displayName = u?.fullName || u?.email || uid;
            return (
              <span
                key={uid}
                className="inline-flex items-center gap-1.5 rounded-full bg-background border border-primary/25 pl-1.5 pr-2 py-0.5 text-[11px] font-medium text-foreground shadow-2xs"
              >
                <span className="size-4 rounded-full bg-primary/15 text-primary font-bold text-[9px] flex items-center justify-center">
                  {getInitial(u?.fullName, u?.email)}
                </span>
                <span className="max-w-[140px] truncate">{displayName}</span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleUserSelection(uid)}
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

      {/* User list */}
      <div className="border border-border/80 rounded-xl overflow-hidden max-h-56 overflow-y-auto divide-y divide-border/50 bg-card">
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
            const isSelected = selectedUserIds.includes(uid);

            return (
              <div
                key={uid}
                onClick={
                  isAlreadyIn ? undefined : () => toggleUserSelection(uid)
                }
                aria-disabled={isAlreadyIn}
                className={`flex items-center justify-between px-3 py-2.5 text-xs transition-colors ${
                  isAlreadyIn
                    ? "bg-muted/30 opacity-60 cursor-not-allowed select-none"
                    : isSelected
                    ? "bg-primary/8 cursor-pointer"
                    : "hover:bg-muted/40 cursor-pointer"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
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
                    <div className="flex items-center gap-1.5">
                      <p className="font-semibold text-foreground truncate">
                        {u.fullName || tr("Chưa cập nhật tên", "Unnamed")}
                      </p>
                      <span className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-semibold bg-muted text-muted-foreground border border-border/60 shrink-0">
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

                <div className="shrink-0 ml-3">
                  {isAlreadyIn ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground px-2 py-0.5 rounded-full bg-muted border border-border/60">
                      <UserCheck className="size-3" />
                      {tr("Đã tham gia", "Joined")}
                    </span>
                  ) : isSelected ? (
                    <CheckCircle2 className="size-5 text-primary" />
                  ) : (
                    <span className="size-5 rounded-full border-2 border-border bg-background hover:border-primary/70 transition-colors block" />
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

      {/* Workspace Role Selector */}
      <div className="space-y-1.5 pt-1">
        <label className="text-xs font-semibold text-foreground">
          {tr("Vai trò trong Workspace", "Role in Workspace")}
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChangeRole("member")}
            className={`text-left rounded-xl border p-2.5 transition-all cursor-pointer ${
              role === "member"
                ? "border-primary bg-primary/8 ring-1 ring-primary/25"
                : "border-border bg-card hover:bg-muted/40"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground">
                {tr("Thành viên", "Member")}
              </span>
              {role === "member" && (
                <CheckCircle2 className="size-3.5 text-primary" />
              )}
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
              {tr("Tham gia & xem cuộc họp", "Join & view meetings")}
            </p>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onChangeRole("Mana")}
            className={`text-left rounded-xl border p-2.5 transition-all cursor-pointer ${
              role === "Mana"
                ? "border-primary bg-primary/8 ring-1 ring-primary/25"
                : "border-border bg-card hover:bg-muted/40"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground">
                {tr("Quản lý", "Manager")}
              </span>
              {role === "Mana" && (
                <CheckCircle2 className="size-3.5 text-primary" />
              )}
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
              {tr("Quản lý cuộc họp & phê duyệt", "Manage meetings & approve")}
            </p>
          </button>
        </div>
      </div>
    </div>
  );
}
