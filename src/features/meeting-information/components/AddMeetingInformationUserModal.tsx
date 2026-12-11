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
  Trash2,
  Shield,
  User as UserIcon,
  FileSignature,
  type LucideIcon,
} from "lucide-react";
import { QUERY_KEYS } from "@/shared/constants";
import {
  addMeetingInformationUserSchema,
  type AddMeetingInformationUserFormData,
} from "../schema";
import {
  useRemoveMeetingInformationUser,
  useMeetingInformationUsers,
} from "../hooks";
import { meetingInformationService } from "../services";
import { useUsers } from "@/features/users/hooks";
import { useWorkspaceDetail, useWorkspaces } from "@/features/workspaces/hooks";
import {
  buildUserWorkspacesMap,
  MemberWorkspaceBadges,
} from "@/shared/components/WorkspaceMemberBadges";
import { useTranslation } from "@/shared/i18n";
import { getMeetingRoleDisplayName, isSystemAdmin } from "@/shared/utils/role";
import type { WorkspaceUser } from "@/features/workspaces/types";
import type { MeetingInformationUser, MeetingRole } from "../types";

interface AddMeetingInformationUserModalProps {
  meetingInformationId: string;
  meetingTitle?: string;
  workspaceId?: string;
  workspaceUsers?: WorkspaceUser[];
  existingUsers?: MeetingInformationUser[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddMeetingInformationUserModal({
  meetingInformationId,
  meetingTitle,
  workspaceId,
  workspaceUsers,
  existingUsers = [],
  open,
  onOpenChange,
}: AddMeetingInformationUserModalProps) {
  const { tr } = useTranslation();
  const queryClient = useQueryClient();
  // Fetch real-time meeting users from GET /meeting-information/{id}/users
  const { data: meetingUsersData, isLoading: isLoadingMeetingUsers } =
    useMeetingInformationUsers(open && meetingInformationId ? meetingInformationId : undefined);

  const currentMeetingUsers = useMemo(() => {
    if (meetingUsersData?.meetingUsers && Array.isArray(meetingUsersData.meetingUsers)) {
      return meetingUsersData.meetingUsers;
    }
    return existingUsers;
  }, [meetingUsersData, existingUsers]);

  // Fallback to fetch workspace details if workspaceUsers is not provided directly
  const effectiveWorkspaceId =
    workspaceId ||
    meetingUsersData?.workspaceId ||
    workspaceUsers?.[0]?.workspaceId ||
    "";
  const { data: fetchedWorkspace, isLoading: isLoadingWorkspace } =
    useWorkspaceDetail(open ? effectiveWorkspaceId : "");

  const effectiveWorkspaceUsers = useMemo(() => {
    if (workspaceUsers && workspaceUsers.length > 0) {
      return workspaceUsers;
    }
    return fetchedWorkspace?.workspaceUsers || [];
  }, [workspaceUsers, fetchedWorkspace]);

  const workspaceMemberById = useMemo(() => {
    const map = new Map<string, WorkspaceUser>();
    effectiveWorkspaceUsers.forEach((wu) => {
      map.set(wu.userId, wu);
    });
    return map;
  }, [effectiveWorkspaceUsers]);

  const { data: usersData, isLoading: isLoadingUsers } = useUsers();
  const { data: workspacesData } = useWorkspaces(undefined, { enabled: open });
  const userWorkspacesMap = useMemo(
    () => buildUserWorkspacesMap(workspacesData, effectiveWorkspaceId),
    [workspacesData, effectiveWorkspaceId]
  );
  const [searchFilter, setSearchFilter] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [isBatchSubmitting, setIsBatchSubmitting] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  const {
    reset,
    setValue,
    clearErrors,
    watch,
    formState: { errors },
  } = useForm<AddMeetingInformationUserFormData>({
    resolver: zodResolver(addMeetingInformationUserSchema),
    defaultValues: {
      userId: "",
      meetingRole: "Participant",
    },
  });

  const selectedRole = watch("meetingRole");

  useEffect(() => {
    if (open) {
      reset({ userId: "", meetingRole: "Participant" });
      setSearchFilter("");
      setSelectedUserIds([]);
      setIsBatchSubmitting(false);
      setBatchProgress(null);
    }
  }, [open, reset]);

  const existingUserIds = useMemo(() => {
    return new Set(currentMeetingUsers.map((u) => u.userId));
  }, [currentMeetingUsers]);

  // Include all active accounts in the system
  const availableUsers = useMemo(() => {
    const userMap = new Map<
      string,
      {
        id: string;
        fullName: string;
        email: string;
        workspaceRole?: string;
        assignedMeetingRole: string | null;
        roleLabel: string;
        isInWorkspace: boolean;
        otherWorkspaces: string[];
      }
    >();

    const buildRoleLabel = (
      assignedMeetingRole: string | null,
      workspaceRole?: string
    ) => {
      if (assignedMeetingRole) return getMeetingRoleDisplayName(assignedMeetingRole);
      if (workspaceRole === "Mana" || workspaceRole === "admin") {
        return tr("Quản lý Workspace", "Workspace Manager");
      }
      if (workspaceRole) return tr("Thành viên WS", "WS Member");
      return tr("Tài khoản hệ thống", "System User");
    };

    (usersData || [])
      .filter(
        (u) =>
          (u.isActive || "").trim().toLowerCase() === "active" &&
          !isSystemAdmin(u.role)
      )
      .forEach((u) => {
        const wsMember = workspaceMemberById.get(u.id);
        const assignedMember = currentMeetingUsers.find((m) => m.userId === u.id);
        const assignedMeetingRole = assignedMember?.meetingRole || null;

        const inWs = Boolean(wsMember);
        userMap.set(u.id, {
          id: u.id,
          fullName: u.fullName || u.email || u.id,
          email: u.email || "",
          workspaceRole: wsMember?.workspaceRole,
          assignedMeetingRole,
          roleLabel: buildRoleLabel(assignedMeetingRole, wsMember?.workspaceRole),
          isInWorkspace: inWs,
          otherWorkspaces: inWs ? [] : userWorkspacesMap.get(String(u.id)) || [],
        });
      });

    // Fallback: include active workspace members if usersData hasn't loaded them
    effectiveWorkspaceUsers.forEach((wu) => {
      if (userMap.has(wu.userId)) return;
      const status = (wu.user?.isActive || "active").trim().toLowerCase();
      if (status !== "active" || isSystemAdmin(wu.user?.role)) return;
      const assignedMember = currentMeetingUsers.find((m) => m.userId === wu.userId);
      const assignedMeetingRole = assignedMember?.meetingRole || null;

      userMap.set(wu.userId, {
        id: wu.userId,
        fullName: wu.user?.fullName || wu.user?.email || wu.userId,
        email: wu.user?.email || "",
        workspaceRole: wu.workspaceRole,
        assignedMeetingRole,
        roleLabel: buildRoleLabel(assignedMeetingRole, wu.workspaceRole),
        isInWorkspace: true,
        otherWorkspaces: [],
      });
    });

    return Array.from(userMap.values()).sort((a, b) => {
      if (a.isInWorkspace !== b.isInWorkspace) return a.isInWorkspace ? -1 : 1;
      return a.fullName.localeCompare(b.fullName, "vi");
    });
  }, [usersData, effectiveWorkspaceUsers, workspaceMemberById, currentMeetingUsers, userWorkspacesMap, tr]);

  const filteredUsers = useMemo(() => {
    if (!searchFilter.trim()) return availableUsers;
    const term = searchFilter.toLowerCase().trim();
    return availableUsers.filter(
      (u) =>
        u.fullName.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        u.id.toLowerCase().includes(term) ||
        u.otherWorkspaces.some((ws) => ws.toLowerCase().includes(term))
    );
  }, [availableUsers, searchFilter]);

  const isLoadingList =
    isLoadingUsers ||
    (isLoadingWorkspace && (!workspaceUsers || workspaceUsers.length === 0));

  const removeMutation = useRemoveMeetingInformationUser();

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

  const selectableFilteredUsers = useMemo(
    () => filteredUsers.filter((u) => !existingUserIds.has(u.id)),
    [filteredUsers, existingUserIds]
  );

  const handleToggleSelectAllFiltered = () => {
    if (isBatchSubmitting || selectableFilteredUsers.length === 0) return;
    clearErrors("userId");
    const filteredIds = selectableFilteredUsers.map((u) => u.id);
    const allFilteredSelected = filteredIds.every((id) =>
      selectedUserIds.includes(id)
    );
    setSelectedUserIds((prev) => {
      const next = allFilteredSelected
        ? prev.filter((id) => !filteredIds.includes(id))
        : Array.from(new Set([...prev, ...filteredIds]));
      setValue("userId", next[0] || "", { shouldValidate: false });
      return next;
    });
  };

  const handleBatchAddUsers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedUserIds.length === 0 || isBatchSubmitting) return;

    setIsBatchSubmitting(true);
    setBatchProgress({ current: 0, total: selectedUserIds.length });

    let successCount = 0;
    let failCount = 0;
    let lastErrorMsg = "";

    for (let i = 0; i < selectedUserIds.length; i++) {
      const targetUserId = selectedUserIds[i].trim();
      setBatchProgress({ current: i + 1, total: selectedUserIds.length });

      if (existingUserIds.has(targetUserId)) {
        try {
          await meetingInformationService.removeUser(meetingInformationId, targetUserId);
        } catch {
          // Ignore if already removed
        }
      }

      try {
        await meetingInformationService.addUser(meetingInformationId, {
          userId: targetUserId,
          meetingRole: selectedRole as MeetingRole,
        });
        successCount += 1;
      } catch (error: unknown) {
        failCount += 1;
        lastErrorMsg =
          (error as { response?: { data?: { message?: string } } })?.response?.data
            ?.message || "";
      }
    }

    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MEETING_INFORMATION_USERS(meetingInformationId),
      }),
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MEETING_INFORMATION_DETAIL(meetingInformationId),
      }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_INFORMATION }),
    ]);

    setIsBatchSubmitting(false);
    setBatchProgress(null);

    if (successCount > 0) {
      toast.success(
        tr(
          `Đã thêm ${successCount} thành viên vào cuộc họp thành công!`,
          `Successfully added ${successCount} participant(s) to the meeting!`
        )
      );
      setSelectedUserIds([]);
      setValue("userId", "");
      setSearchFilter("");
    }

    if (failCount > 0) {
      toast.error(
        lastErrorMsg ||
          tr(
            `Có ${failCount} thành viên thêm thất bại, vui lòng kiểm tra lại.`,
            `Failed to add ${failCount} participant(s).`
          )
      );
    }
  };

  const handleRemoveUser = (userId: string) => {
    removeMutation.mutate({
      meetingInformationId,
      userId,
    });
  };

  const roleDescriptions: Record<string, { label: string; desc: string; icon: LucideIcon }> = {
    Manager: {
      label: tr("Người chủ trì", "Host"),
      desc: tr("Người chủ trì cuộc họp, có quyền phân công và điều hành", "Meeting host with full permission to manage and moderate"),
      icon: Shield,
    },
    Participant: {
      label: tr("Người tham gia", "Participant"),
      desc: tr("Người tham gia thảo luận và đóng góp ý kiến trong phiên họp", "Participant who joins discussions and contributes in the meeting"),
      icon: UserIcon,
    },
    Secretary: {
      label: tr("Thư ký", "Secretary"),
      desc: tr("Ghi chép biên bản, quản lý tài liệu và kết luận phiên họp", "Records meeting minutes, manages documents, and drafts conclusions"),
      icon: FileSignature,
    },
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-4xl max-h-[90vh] flex flex-col p-6 overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
              <UserPlus className="size-4" />
            </div>
            {tr("Thành viên Cuộc họp", "Meeting Participants")}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {meetingTitle ? (
              <>
                {tr("Quản lý và gán người dùng vào phiên họp:", "Manage and assign users to meeting:")}{" "}
                <span className="font-semibold text-foreground">
                  {meetingTitle}
                </span>
              </>
            ) : (
              tr(
                "Thêm người dùng vào cuộc họp với vai trò Người chủ trì, Người tham gia hoặc Thư ký.",
                "Add users to the meeting as Host, Participant, or Secretary."
              )
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-5 pr-1 py-1">
          {/* Form thêm thành viên */}
          <form onSubmit={handleBatchAddUsers} className="space-y-4">
            {/* Chọn vai trò cuộc họp */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {tr("Vai trò trong cuộc họp", "Meeting Role")} <span className="text-destructive">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(["Manager", "Participant", "Secretary"] as const).map((r) => {
                  const info = roleDescriptions[r];
                  const Icon = info.icon;
                  const isSelected = selectedRole === r;

                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setValue("meetingRole", r)}
                      className={`flex flex-col items-start p-2.5 rounded-xl border text-left transition-all ${
                        isSelected
                          ? "border-primary bg-primary/5 ring-1 ring-primary shadow-xs"
                          : "border-border/70 hover:border-border hover:bg-muted/40"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <Icon
                          className={`size-3.5 ${
                            isSelected ? "text-primary" : "text-muted-foreground"
                          }`}
                        />
                        <span
                          className={`text-xs font-bold ${
                            isSelected ? "text-primary" : "text-foreground"
                          }`}
                        >
                          {info.label}
                        </span>
                      </div>
                      <span className="text-[10px] text-muted-foreground mt-1 line-clamp-2">
                        {info.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
              {errors.meetingRole && (
                <p className="text-[11px] font-medium text-destructive">
                  {errors.meetingRole.message}
                </p>
              )}
            </div>

            {/* Chọn người dùng */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-foreground">
                  {tr("Chọn người dùng", "Select User")}{" "}
                  <span className="text-destructive">*</span>
                  {selectedUserIds.length > 0 && (
                    <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                      {selectedUserIds.length} {tr("đã chọn", "selected")}
                    </span>
                  )}
                </label>
                <div className="flex items-center gap-2">
                  {selectableFilteredUsers.length > 0 && (
                    <button
                      type="button"
                      disabled={isBatchSubmitting}
                      onClick={handleToggleSelectAllFiltered}
                      className="text-[11px] font-semibold text-primary hover:underline cursor-pointer disabled:opacity-50"
                    >
                      {selectableFilteredUsers.every((u) =>
                        selectedUserIds.includes(u.id)
                      )
                        ? tr("Bỏ chọn tất cả", "Deselect all")
                        : tr("Chọn tất cả", "Select all")}
                    </button>
                  )}
                  <span className="text-[11px] text-muted-foreground">
                    {availableUsers.length}{" "}
                    {tr("tài khoản đang hoạt động", "active accounts")}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder={tr("Tìm tài khoản theo tên, email hoặc User ID...", "Search accounts by name, email, or User ID...")}
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    className="h-9 w-full rounded-xl border border-input bg-muted/30 pl-8 pr-3 text-xs outline-none transition-colors focus:border-primary focus:bg-background"
                  />
                </div>

                <div className="border border-border/80 rounded-xl overflow-hidden max-h-60 overflow-y-auto divide-y divide-border/60 bg-muted/20">
                  {isLoadingList ? (
                    <div className="p-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                      <Loader2 className="size-3.5 animate-spin" />
                      {tr("Đang tải danh sách tài khoản...", "Loading active accounts...")}
                    </div>
                  ) : filteredUsers.length > 0 ? (
                    filteredUsers.map((user) => {
                      const isAlreadyAssigned = existingUserIds.has(user.id);
                      const isSelected = selectedUserIds.includes(user.id);

                      return (
                        <div
                          key={user.id}
                          onClick={
                            isAlreadyAssigned
                              ? undefined
                              : () => toggleUserSelection(user.id)
                          }
                          aria-disabled={isAlreadyAssigned}
                          className={`flex items-center justify-between p-2.5 text-xs transition-colors ${
                            isAlreadyAssigned
                              ? "bg-muted/30 opacity-65 cursor-not-allowed select-none"
                              : isSelected
                              ? "bg-primary/10 border-l-2 border-primary cursor-pointer"
                              : "hover:bg-muted/50 cursor-pointer"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar className="size-7">
                              <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">
                                {user.fullName?.charAt(0).toUpperCase() || "U"}
                              </AvatarFallback>
                            </Avatar>
                            <div className="truncate">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <p className="font-semibold text-foreground truncate">
                                  {user.fullName || tr("Người dùng", "User")}
                                </p>
                                <MemberWorkspaceBadges
                                  isInWorkspace={user.isInWorkspace}
                                  otherWorkspaces={user.otherWorkspaces}
                                  outsideLabel={tr("Ngoài WS", "Outside WS")}
                                />
                                {user.assignedMeetingRole && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded-full font-medium bg-primary/10 text-primary border border-primary/20 shrink-0">
                                    {user.roleLabel}
                                  </span>
                                )}
                              </div>
                              {user.email && (
                                <p className="text-[10px] text-muted-foreground truncate font-mono">
                                  {user.email}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="shrink-0 ml-2">
                            {isSelected ? (
                              <div className="flex items-center gap-1 text-[11px] font-bold text-primary">
                                <CheckCircle2 className="size-3.5" />
                                {tr("Đã chọn", "Selected")}
                              </div>
                            ) : isAlreadyAssigned ? (
                              <span className="text-[10px] font-semibold text-muted-foreground px-2 py-0.5 rounded-md bg-muted">
                                {tr("Đã tham gia", "Joined")}
                              </span>
                            ) : (
                              <button
                                type="button"
                                aria-label={tr(`Chọn ${user.fullName}`, `Select ${user.fullName}`)}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleUserSelection(user.id);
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
                        ? tr("Không tìm thấy tài khoản phù hợp.", "No matching accounts found.")
                        : tr("Không có tài khoản đang hoạt động nào.", "No active accounts available.")}
                    </div>
                  )}
                </div>

                {errors.userId && (
                  <p className="text-[11px] font-medium text-destructive">
                    {errors.userId.message}
                  </p>
                )}
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  type="submit"
                  size="sm"
                  disabled={isBatchSubmitting || selectedUserIds.length === 0}
                  className="h-8 text-xs rounded-xl font-semibold"
                >
                  {isBatchSubmitting && (
                    <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                  )}
                  {isBatchSubmitting && batchProgress
                    ? tr(
                        `Đang thêm ${batchProgress.current}/${batchProgress.total}...`,
                        `Adding ${batchProgress.current}/${batchProgress.total}...`
                      )
                    : selectedUserIds.length > 1
                    ? tr(
                        `Thêm ${selectedUserIds.length} người vào cuộc họp`,
                        `Add ${selectedUserIds.length} to Meeting`
                      )
                    : selectedUserIds.length === 1 &&
                      existingUserIds.has(selectedUserIds[0])
                    ? tr("Cập nhật vai trò", "Update Role")
                    : tr("Thêm vào cuộc họp", "Add to Meeting")}
                </Button>
              </div>
            </div>
          </form>

          {/* Danh sách thành viên hiện có */}
          {currentMeetingUsers.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-border/60">
              <h4 className="text-xs font-bold text-foreground flex items-center justify-between">
                <span>{tr("Thành viên hiện tại", "Current Participants")} ({currentMeetingUsers.length})</span>
                {isLoadingMeetingUsers && (
                  <span className="text-[10px] font-normal text-muted-foreground flex items-center gap-1">
                    <Loader2 className="size-3 animate-spin" />
                    {tr("Đang đồng bộ...", "Syncing...")}
                  </span>
                )}
              </h4>
              <div className="border border-border/80 rounded-xl divide-y divide-border/60 overflow-hidden bg-card">
                {currentMeetingUsers.map((member) => {
                  const userDetail =
                    availableUsers.find((u) => u.id === member.userId) ||
                    usersData?.find((u) => u.id === member.userId);
                  const displayName =
                    member.user?.fullName ||
                    userDetail?.fullName ||
                    tr("Thành viên", "Member");
                  const displayEmail =
                    member.user?.email || userDetail?.email || "";

                  return (
                    <div
                      key={member.userId}
                      className="flex items-center justify-between p-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar className="size-7">
                          <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">
                            {displayName.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="truncate">
                          <p className="font-semibold text-foreground truncate">
                            {displayName}
                          </p>
                          {displayEmail && (
                            <p className="text-[10px] text-muted-foreground truncate">
                              {displayEmail}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary">
                          {getMeetingRoleDisplayName(member.meetingRole)}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={removeMutation.isPending}
                          onClick={() => handleRemoveUser(member.userId)}
                          className="size-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg"
                          title={tr("Xóa khỏi cuộc họp", "Remove from meeting")}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-3 border-t border-border/60">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-8 text-xs rounded-xl"
          >
            {tr("Đóng", "Close")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
