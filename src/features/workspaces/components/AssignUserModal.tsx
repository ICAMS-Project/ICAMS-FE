import { useState, useMemo, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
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
import { workspaceService } from "../services";
import { useUsers } from "@/features/users/hooks";
import type { WorkspaceUser } from "../types";
import { getRoleDisplayName } from "@/shared/utils/role";
import { QUERY_KEYS } from "@/shared/constants";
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
  const queryClient = useQueryClient();
  const { data: usersData, isLoading: isLoadingUsers } = useUsers();
  const [searchFilter, setSearchFilter] = useState("");
  const [isManualInput, setIsManualInput] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [isBatchSubmitting, setIsBatchSubmitting] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    clearErrors,
    formState: { errors },
  } = useForm<AssignUserFormData>({
    resolver: zodResolver(assignUserSchema),
    defaultValues: {
      userId: "",
      role: "member",
    },
  });

  const selectedRole = watch("role");
  const manualUserId = watch("userId");

  // Reset form and state whenever the modal opens
  useEffect(() => {
    if (open) {
      reset({ userId: "", role: "member" });
      setSearchFilter("");
      setIsManualInput(false);
      setSelectedUserIds([]);
      setBatchProgress(null);
    }
  }, [open, reset]);

  // Set of user IDs already assigned to this workspace
  const existingUserIds = useMemo(() => {
    return new Set(existingUsers.map((u) => String(u.userId)));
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

  const selectableFilteredUsers = useMemo(
    () =>
      filteredActiveUsers.filter((u) => !existingUserIds.has(String(u.id))),
    [filteredActiveUsers, existingUserIds]
  );

  const availableCount = useMemo(() => {
    return activeUsers.filter((u) => !existingUserIds.has(String(u.id))).length;
  }, [activeUsers, existingUserIds]);

  const assignMutation = useAssignUserToWorkspace({
    onSuccess: () => {
      reset();
      setSelectedUserIds([]);
      onOpenChange(false);
    },
  });

  const toggleUserSelection = (userId: string) => {
    if (isBatchSubmitting || existingUserIds.has(userId)) return;
    clearErrors("userId");
    setSelectedUserIds((prev) => {
      const next = prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId];
      setValue("userId", next[0] || "", { shouldValidate: false });
      return next;
    });
  };

  const handleToggleSelectAllFiltered = () => {
    if (isBatchSubmitting || selectableFilteredUsers.length === 0) return;
    clearErrors("userId");
    const filteredIds = selectableFilteredUsers.map((u) => String(u.id));
    const allSelected = filteredIds.every((id) => selectedUserIds.includes(id));
    setSelectedUserIds((prev) => {
      const next = allSelected
        ? prev.filter((id) => !filteredIds.includes(id))
        : Array.from(new Set([...prev, ...filteredIds]));
      setValue("userId", next[0] || "", { shouldValidate: false });
      return next;
    });
  };

  const onSubmitManual = (data: AssignUserFormData) => {
    assignMutation.mutate({
      workspaceId,
      data,
    });
  };

  const handleBatchAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedUserIds.length === 0 || isBatchSubmitting) return;

    setIsBatchSubmitting(true);
    setBatchProgress({ current: 0, total: selectedUserIds.length });

    let successCount = 0;
    let failCount = 0;
    let lastErrorMsg = "";

    for (let i = 0; i < selectedUserIds.length; i++) {
      const targetUserId = selectedUserIds[i];
      setBatchProgress({ current: i + 1, total: selectedUserIds.length });
      try {
        await workspaceService.assignUser(workspaceId, {
          userId: targetUserId,
          role: selectedRole,
        });
        successCount += 1;
      } catch (error: unknown) {
        failCount += 1;
        lastErrorMsg =
          (error as { response?: { data?: { message?: string } } })?.response
            ?.data?.message || "";
      }
    }

    await Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.WORKSPACES }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MY_WORKSPACES }),
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.WORKSPACE_DETAIL(workspaceId),
      }),
    ]);

    setIsBatchSubmitting(false);
    setBatchProgress(null);

    if (successCount > 0) {
      toast.success(
        tr(
          `Đã thêm ${successCount} người dùng vào Workspace thành công!`,
          `Successfully assigned ${successCount} user(s) to the Workspace!`
        )
      );
      reset();
      setSelectedUserIds([]);
      onOpenChange(false);
    }

    if (failCount > 0) {
      toast.error(
        lastErrorMsg ||
          tr(
            `Có ${failCount} người dùng gán thất bại, vui lòng kiểm tra lại.`,
            `Failed to assign ${failCount} user(s).`
          )
      );
    }
  };

  const getInitial = (name?: string, email?: string) => {
    if (name && name.trim().length > 0) return name.trim().charAt(0).toUpperCase();
    if (email && email.trim().length > 0) return email.trim().charAt(0).toUpperCase();
    return "U";
  };

  const isPending = assignMutation.isPending || isBatchSubmitting;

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
              "Chọn một hoặc nhiều thành viên đang hoạt động để thêm vào",
              "Select one or more active members to add to"
            )}{" "}
            <span className="font-semibold text-foreground">
              {workspaceName || tr("workspace này", "this workspace")}
            </span>
            .
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={isManualInput ? handleSubmit(onSubmitManual) : handleBatchAssign}
          className="space-y-4 pt-2"
        >
          {/* User Selection Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <UserIcon className="size-3.5 text-muted-foreground" />
                {isManualInput
                  ? tr("Mã người dùng (User ID UUID)", "User ID (UUID)")
                  : tr("Chọn người dùng đang hoạt động", "Select Active User")}
                <span className="text-destructive">*</span>
                {!isManualInput && selectedUserIds.length > 0 && (
                  <span className="ml-1 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                    {selectedUserIds.length} {tr("đã chọn", "selected")}
                  </span>
                )}
              </label>

              <div className="flex items-center gap-2.5">
                {!isManualInput && selectableFilteredUsers.length > 0 && (
                  <button
                    type="button"
                    disabled={isBatchSubmitting}
                    onClick={handleToggleSelectAllFiltered}
                    className="text-[11px] font-semibold text-primary hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {selectableFilteredUsers.every((u) =>
                      selectedUserIds.includes(String(u.id))
                    )
                      ? tr("Bỏ chọn tất cả", "Deselect all")
                      : tr("Chọn tất cả", "Select all")}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsManualInput(!isManualInput);
                    setSelectedUserIds([]);
                    setValue("userId", "", { shouldValidate: false });
                  }}
                  className="text-[11px] text-primary hover:underline flex items-center gap-1 cursor-pointer"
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
            </div>

            {isManualInput ? (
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

                {/* Multi-select User List with Circular Check Buttons */}
                <div className="border border-border/80 rounded-xl overflow-hidden max-h-56 overflow-y-auto divide-y divide-border/60 bg-muted/20">
                  {isLoadingUsers ? (
                    <div className="flex items-center justify-center p-4 text-xs text-muted-foreground gap-2">
                      <Loader2 className="size-3.5 animate-spin text-primary" />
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
                            isAlreadyIn
                              ? undefined
                              : () => toggleUserSelection(uid)
                          }
                          aria-disabled={isAlreadyIn}
                          className={`flex items-center justify-between p-2.5 text-xs transition-colors ${
                            isAlreadyIn
                              ? "bg-muted/30 opacity-65 cursor-not-allowed select-none"
                              : isSelected
                              ? "bg-primary/10 border-l-2 border-primary cursor-pointer"
                              : "hover:bg-muted/50 cursor-pointer"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar className="size-7 border border-border/60">
                              <AvatarFallback className="bg-primary/10 text-primary font-bold text-[10px]">
                                {getInitial(u.fullName, u.email)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="font-semibold text-foreground truncate">
                                  {u.fullName || tr("Chưa cập nhật tên", "Unnamed")}
                                </p>
                                <span className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.2 text-[9px] font-semibold bg-primary/10 text-primary border border-primary/20 shrink-0">
                                  <Shield className="size-2.5" />
                                  {getRoleDisplayName(u.role)}
                                </span>
                              </div>
                              {u.email && (
                                <p className="text-[10px] text-muted-foreground font-mono truncate">
                                  {u.email}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="shrink-0 ml-2">
                            {isAlreadyIn ? (
                              <span className="text-[10px] font-semibold text-muted-foreground px-2 py-0.5 rounded-md bg-muted">
                                {tr("Đã tham gia", "Joined")}
                              </span>
                            ) : isSelected ? (
                              <div className="flex items-center gap-1 text-[11px] font-bold text-primary">
                                <CheckCircle2 className="size-4" />
                                {tr("Đã chọn", "Selected")}
                              </div>
                            ) : (
                              <button
                                type="button"
                                aria-label={tr(
                                  `Chọn ${u.fullName || u.email}`,
                                  `Select ${u.fullName || u.email}`
                                )}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleUserSelection(uid);
                                }}
                                className="size-4.5 rounded-full border-2 border-border bg-background hover:border-primary/70 transition-colors cursor-pointer block"
                              />
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-4 text-center text-xs text-muted-foreground">
                      {searchFilter.trim()
                        ? tr(
                            "Không tìm thấy người dùng phù hợp.",
                            "No matching users found."
                          )
                        : tr(
                            "Hiện không tìm thấy người dùng nào đang hoạt động.",
                            "No active users found in the system."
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
              disabled={isPending}
              className="h-9 w-full rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary cursor-pointer"
            >
              <option value="member">{tr("Thành viên", "Member")}</option>
              <option value="Mana">{tr("Quản lý", "Manager")}</option>
            </select>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              {tr("Hủy", "Cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={
                isPending ||
                (isManualInput ? !manualUserId : selectedUserIds.length === 0)
              }
              className="shadow-sm"
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 size-3.5 animate-spin" />
                  {batchProgress
                    ? `${tr("Đang gán", "Assigning")} (${batchProgress.current}/${batchProgress.total})...`
                    : tr("Đang gán...", "Assigning...")}
                </>
              ) : !isManualInput && selectedUserIds.length > 0 ? (
                `${tr("Xác nhận gán", "Confirm Assign")} (${selectedUserIds.length})`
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
