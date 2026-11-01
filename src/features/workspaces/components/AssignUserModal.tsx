import { useState, useMemo, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { Avatar, AvatarFallback } from "@/shared/components/ui/avatar";
import {
  UserPlus,
  Loader2,
  Search,
  CheckCircle2,
  X,
  User as UserIcon,
  Shield,
  Binary,
} from "lucide-react";
import { assignUserSchema, type AssignUserFormData } from "../schema";
import { useAssignUserToWorkspace } from "../hooks";
import { useUsers } from "@/features/users/hooks";
import type { WorkspaceUser } from "../types";
import { getRoleDisplayName } from "@/shared/utils/role";
import { useTranslation } from "@/shared/i18n";

interface AssignUserModalProps {
  workspaceId: string;
  workspaceName?: string;
  existingUsers?: WorkspaceUser[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AssignUserModal({
  workspaceId,
  workspaceName,
  existingUsers = [],
  open,
  onOpenChange,
}: AssignUserModalProps) {
  const { tr } = useTranslation();
  const { data: usersData, isLoading: isLoadingUsers } = useUsers();
  const [searchFilter, setSearchFilter] = useState("");
  const [isManualInput, setIsManualInput] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AssignUserFormData>({
    resolver: zodResolver(assignUserSchema),
    defaultValues: {
      userId: "",
      role: "member",
    },
  });

  const selectedUserId = watch("userId");

  // Reset form and state whenever the modal opens
  useEffect(() => {
    if (open) {
      reset({ userId: "", role: "member" });
      setSearchFilter("");
      setIsManualInput(false);
    }
  }, [open, reset]);

  // Set of user IDs already assigned to this workspace
  const existingUserIds = useMemo(() => {
    return new Set(existingUsers.map((u) => u.userId));
  }, [existingUsers]);

  // Filter users from API whose isActive === "active"
  const activeUsers = useMemo(() => {
    if (!Array.isArray(usersData)) return [];
    return usersData.filter((u) => u.isActive === "active");
  }, [usersData]);

  // Filter active users based on search term
  const filteredActiveUsers = useMemo(() => {
    const query = searchFilter.trim().toLowerCase();
    if (!query) return activeUsers;
    return activeUsers.filter(
      (u) =>
        (u.fullName || "").toLowerCase().includes(query) ||
        (u.email || "").toLowerCase().includes(query) ||
        (u.phoneNumber || u.phone || "").toLowerCase().includes(query)
    );
  }, [activeUsers, searchFilter]);

  // The active user object matching the selected userId
  const selectedUser = useMemo(() => {
    return activeUsers.find((u) => u.id === selectedUserId);
  }, [activeUsers, selectedUserId]);

  const availableCount = useMemo(() => {
    return activeUsers.filter((u) => !existingUserIds.has(u.id)).length;
  }, [activeUsers, existingUserIds]);

  const assignMutation = useAssignUserToWorkspace({
    onSuccess: () => {
      reset();
      onOpenChange(false);
    },
  });

  const onSubmit = (data: AssignUserFormData) => {
    assignMutation.mutate({
      workspaceId,
      data,
    });
  };

  const getInitial = (name?: string, email?: string) => {
    if (name && name.trim().length > 0) return name.trim().charAt(0).toUpperCase();
    if (email && email.trim().length > 0) return email.trim().charAt(0).toUpperCase();
    return "U";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
              <UserPlus className="size-4" />
            </div>
            {tr("Gán người dùng vào Workspace", "Assign User to Workspace")}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {tr(
              "Thêm thành viên đang hoạt động vào không gian làm việc",
              "Add an active member to workspace"
            )}{" "}
            <span className="font-semibold text-foreground">
              {workspaceName || tr("này", "this workspace")}
            </span>
            .
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          {/* User Selection Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <UserIcon className="size-3.5 text-muted-foreground" />
                {isManualInput
                  ? tr("Mã người dùng (User ID UUID)", "User ID (UUID)")
                  : tr("Chọn người dùng đang hoạt động", "Select Active User")}
                <span className="text-destructive">*</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setIsManualInput(!isManualInput);
                  setValue("userId", "", { shouldValidate: true });
                }}
                className="text-[11px] text-primary hover:underline flex items-center gap-1"
              >
                {isManualInput ? (
                  <>
                    <UserIcon className="size-3" />
                    {tr("Chọn từ danh sách", "Select from list")}
                  </>
                ) : (
                  <>
                    <Binary className="size-3" />
                    {tr("Nhập UUID thủ công", "Enter UUID manually")}
                  </>
                )}
              </button>
            </div>

            {isManualInput ? (
              /* Manual Input Fallback */
              <div className="space-y-1">
                <input
                  type="text"
                  placeholder={tr(
                    "Nhập User UUID (VD: b816bfe7-5703-414f-...)",
                    "Enter User UUID (e.g. b816bfe7-5703-414f-...)"
                  )}
                  {...register("userId")}
                  className="h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs font-mono outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
                />
              </div>
            ) : (
              /* API-based User Selection */
              <div className="space-y-2">
                {/* Search Filter Box */}
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    placeholder={tr(
                      "Lọc nhanh theo họ tên, email...",
                      "Quick filter by full name, email..."
                    )}
                    className="h-8 w-full rounded-lg border border-input bg-muted/30 pl-8 pr-7 text-xs outline-none focus:border-primary focus:bg-background"
                  />
                  {searchFilter && (
                    <button
                      type="button"
                      onClick={() => setSearchFilter("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </div>

                {/* Dropdown Select */}
                {isLoadingUsers ? (
                  <div className="flex items-center justify-center p-3 text-xs text-muted-foreground gap-2 border border-dashed rounded-xl bg-muted/20">
                    <Loader2 className="size-3.5 animate-spin text-primary" />
                    <span>
                      {tr("Đang tải danh sách người dùng...", "Loading users list...")}
                    </span>
                  </div>
                ) : (
                  <select
                    value={selectedUserId}
                    onChange={(e) =>
                      setValue("userId", e.target.value, { shouldValidate: true })
                    }
                    className="h-9 w-full rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary transition-colors cursor-pointer"
                  >
                    <option value="">
                      {tr(
                        `-- Chọn người dùng (${filteredActiveUsers.length} người hoạt động) --`,
                        `-- Select user (${filteredActiveUsers.length} active users) --`
                      )}
                    </option>
                    {filteredActiveUsers.map((u) => {
                      const isAlreadyIn = existingUserIds.has(u.id);
                      return (
                        <option
                          key={u.id}
                          value={u.id}
                          disabled={isAlreadyIn}
                        >
                          {u.fullName || tr("Chưa cập nhật tên", "Unnamed")} ({u.email})
                          {isAlreadyIn
                            ? tr(" — [Đã trong Workspace]", " — [Already in Workspace]")
                            : ""}
                        </option>
                      );
                    })}
                  </select>
                )}

                {/* Selected User Preview Card */}
                {selectedUser && (
                  <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 flex items-center justify-between gap-3 animate-in fade-in-50 duration-150">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar className="size-8 border border-primary/20">
                        <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                          {getInitial(selectedUser.fullName, selectedUser.email)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-bold text-foreground truncate">
                            {selectedUser.fullName || tr("Chưa cập nhật tên", "Unnamed")}
                          </p>
                          <span className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.2 text-[9px] font-semibold bg-primary/10 text-primary border border-primary/20">
                            <Shield className="size-2.5" />
                            {getRoleDisplayName(selectedUser.role)}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground font-mono truncate">
                          {selectedUser.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="size-3" />
                        {tr("Đang hoạt động", "Active")}
                      </span>
                    </div>
                  </div>
                )}

                {!isLoadingUsers && activeUsers.length === 0 && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400">
                    {tr(
                      "Hiện không tìm thấy người dùng nào ở trạng thái Hoạt động trong hệ thống.",
                      "No active users found in the system."
                    )}
                  </p>
                )}

                {!isLoadingUsers && availableCount === 0 && activeUsers.length > 0 && (
                  <p className="text-[11px] text-muted-foreground">
                    {tr(
                      `Tất cả ${activeUsers.length} người dùng đang hoạt động đều đã có mặt trong Workspace này.`,
                      `All ${activeUsers.length} active users are already in this Workspace.`
                    )}
                  </p>
                )}
              </div>
            )}

            {errors.userId && (
              <p className="text-[11px] font-medium text-destructive">
                {errors.userId.message}
              </p>
            )}
          </div>

          {/* Role in Workspace */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {tr("Vai trò trong Workspace", "Role in Workspace")}
            </label>
            <select
              {...register("role")}
              className="h-9 w-full rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary cursor-pointer"
            >
              <option value="member">{tr("Thành viên (Member)", "Member")}</option>
              <option value="Mana">{tr("Quản lí (Manager)", "Manager")}</option>
            </select>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={assignMutation.isPending}
            >
              {tr("Hủy", "Cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={assignMutation.isPending || !selectedUserId}
              className="shadow-sm"
            >
              {assignMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 size-3.5 animate-spin" />
                  {tr("Đang gán...", "Assigning...")}
                </>
              ) : (
                tr("Xác nhận gán", "Confirm Assign")
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
