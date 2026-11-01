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
  Trash2,
  Shield,
  User as UserIcon,
  FileSignature,
  type LucideIcon,
} from "lucide-react";
import {
  addMeetingRecordUserSchema,
  type AddMeetingRecordUserFormData,
} from "../schema";
import {
  useAddMeetingRecordUser,
  useRemoveMeetingRecordUser,
  useMeetingRecordUsers,
} from "../hooks";
import { useUsers } from "@/features/users/hooks";
import { useWorkspaceDetail } from "@/features/workspaces/hooks";
import { useTranslation } from "@/shared/i18n";
import type { WorkspaceUser } from "@/features/workspaces/types";
import type { MeetingRecordUser, MeetingRole } from "../types";

interface AddMeetingRecordUserModalProps {
  meetingRecordId: string;
  meetingTitle?: string;
  workspaceId?: string;
  workspaceUsers?: WorkspaceUser[];
  existingUsers?: MeetingRecordUser[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddMeetingRecordUserModal({
  meetingRecordId,
  meetingTitle,
  workspaceId,
  workspaceUsers,
  existingUsers = [],
  open,
  onOpenChange,
}: AddMeetingRecordUserModalProps) {
  const { tr } = useTranslation();
  // Fetch real-time meeting users from GET /meeting-records/{id}/users
  const { data: meetingUsersData, isLoading: isLoadingMeetingUsers } =
    useMeetingRecordUsers(open && meetingRecordId ? meetingRecordId : undefined);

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

  const workspaceUserIds = useMemo(() => {
    return new Set(effectiveWorkspaceUsers.map((u) => u.userId));
  }, [effectiveWorkspaceUsers]);

  const { data: usersData, isLoading: isLoadingUsers } = useUsers();
  const [searchFilter, setSearchFilter] = useState("");
  const [isManualInput, setIsManualInput] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    clearErrors,
    watch,
    formState: { errors },
  } = useForm<AddMeetingRecordUserFormData>({
    resolver: zodResolver(addMeetingRecordUserSchema),
    defaultValues: {
      userId: "",
      meetingRole: "Participant",
    },
  });

  const selectedUserId = watch("userId");
  const selectedRole = watch("meetingRole");

  useEffect(() => {
    if (open) {
      reset({ userId: "", meetingRole: "Participant" });
      setSearchFilter("");
      setIsManualInput(false);
    }
  }, [open, reset]);

  const existingUserIds = useMemo(() => {
    return new Set(currentMeetingUsers.map((u) => u.userId));
  }, [currentMeetingUsers]);

  // Only include users who belong to this workspace
  const availableWorkspaceUsers = useMemo(() => {
    return effectiveWorkspaceUsers
      .map((wu) => {
        const fullUser = usersData?.find((u) => u.id === wu.userId);
        const fullName =
          wu.user?.fullName ||
          fullUser?.fullName ||
          wu.user?.email ||
          fullUser?.email ||
          wu.userId;
        const email = wu.user?.email || fullUser?.email || "";
        const roleLabel =
          wu.workspaceRole === "Mana" || wu.workspaceRole === "admin"
            ? tr("Quản lí (Manager)", "Manager")
            : tr("Thành viên (Member)", "Member");

        return {
          id: wu.userId,
          fullName,
          email,
          workspaceRole: wu.workspaceRole,
          roleLabel,
          isActive: fullUser ? fullUser.isActive === "active" : true,
        };
      })
      .filter((u) => u.isActive);
  }, [effectiveWorkspaceUsers, usersData, tr]);

  const filteredUsers = useMemo(() => {
    if (!searchFilter.trim()) return availableWorkspaceUsers;
    const term = searchFilter.toLowerCase().trim();
    return availableWorkspaceUsers.filter(
      (u) =>
        u.fullName.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        u.id.toLowerCase().includes(term)
    );
  }, [availableWorkspaceUsers, searchFilter]);

  const isLoadingList =
    (isLoadingWorkspace && (!workspaceUsers || workspaceUsers.length === 0)) ||
    isLoadingUsers;

  const addMutation = useAddMeetingRecordUser({
    onSuccess: () => {
      reset({ userId: "", meetingRole: "Participant" });
      setSearchFilter("");
    },
  });

  const removeMutation = useRemoveMeetingRecordUser();

  const onSubmit = (data: AddMeetingRecordUserFormData) => {
    const targetUserId = data.userId.trim();

    // Enforce that only members who belong to this workspace can be added
    if (workspaceUserIds.size > 0 && !workspaceUserIds.has(targetUserId)) {
      setError("userId", {
        type: "manual",
        message: tr(
          "Người dùng này không thuộc Không gian làm việc. Chỉ được thêm thành viên đã có trong Workspace.",
          "This user does not belong to the workspace. Only existing workspace members can be added."
        ),
      });
      return;
    }

    addMutation.mutate({
      meetingRecordId,
      data: {
        userId: targetUserId,
        meetingRole: data.meetingRole as MeetingRole,
      },
    });
  };

  const handleRemoveUser = (userId: string) => {
    removeMutation.mutate({
      meetingRecordId,
      userId,
    });
  };

  const roleDescriptions: Record<string, { label: string; desc: string; icon: LucideIcon }> = {
    Manager: {
      label: tr("Manager (Chủ tọa / Điều phối)", "Manager (Host / Moderator)"),
      desc: tr("Quản trị viên cuộc họp, có quyền phân công và điều hành", "Meeting host with full permission to manage and moderate"),
      icon: Shield,
    },
    Participant: {
      label: tr("Participant (Thành viên tham gia)", "Participant"),
      desc: tr("Người tham gia thảo luận và đóng góp ý kiến trong phiên họp", "Participant who joins discussions and contributes in the meeting"),
      icon: UserIcon,
    },
    Secretary: {
      label: tr("Secretary (Thư ký cuộc họp)", "Secretary"),
      desc: tr("Ghi chép biên bản, quản lý tài liệu và kết luận phiên họp", "Records meeting minutes, manages documents, and drafts conclusions"),
      icon: FileSignature,
    },
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] flex flex-col p-6 overflow-hidden">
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
                "Thêm người dùng vào cuộc họp với vai trò Manager, Participant hoặc Secretary.",
                "Add users to the meeting as Manager, Participant, or Secretary."
              )
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-5 pr-1 py-1">
          {/* Form thêm thành viên */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
                          {r}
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
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-foreground">
                  {tr("Chọn người dùng", "Select User")} <span className="text-destructive">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsManualInput(!isManualInput)}
                  className="text-[11px] text-primary hover:underline font-medium"
                >
                  {isManualInput
                    ? tr("Chọn từ danh sách hệ thống", "Select from system list")
                    : tr("Nhập User ID thủ công", "Enter User ID manually")}
                </button>
              </div>

              {isManualInput ? (
                <div>
                  <input
                    type="text"
                    placeholder={tr("Dán mã UUID của người dùng trong Workspace...", "Paste user UUID in this workspace...")}
                    {...register("userId")}
                    onChange={(e) => {
                      clearErrors("userId");
                      register("userId").onChange(e);
                    }}
                    className="h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
                  />
                  <p className="text-[10px] text-muted-foreground mt-1">
                    {tr(
                      "Lưu ý: Chỉ chấp nhận User ID của thành viên đã thuộc Không gian làm việc này.",
                      "Note: Only User IDs of members already in this workspace are accepted."
                    )}
                  </p>
                  {errors.userId && (
                    <p className="text-[11px] font-medium text-destructive mt-1">
                      {errors.userId.message}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder={tr("Tìm thành viên theo tên, email hoặc User ID...", "Search members by name, email, or User ID...")}
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      className="h-9 w-full rounded-xl border border-input bg-muted/30 pl-8 pr-3 text-xs outline-none transition-colors focus:border-primary focus:bg-background"
                    />
                  </div>

                  <div className="border border-border/80 rounded-xl overflow-hidden max-h-48 overflow-y-auto divide-y divide-border/60 bg-muted/20">
                    {isLoadingList ? (
                      <div className="p-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                        <Loader2 className="size-3.5 animate-spin" />
                        {tr("Đang tải danh sách thành viên Workspace...", "Loading workspace members...")}
                      </div>
                    ) : filteredUsers.length > 0 ? (
                      filteredUsers.map((user) => {
                        const isAlreadyAssigned = existingUserIds.has(user.id);
                        const isSelected = selectedUserId === user.id;

                        return (
                          <div
                            key={user.id}
                            onClick={() => {
                              if (!isAlreadyAssigned) {
                                clearErrors("userId");
                                setValue("userId", user.id, {
                                  shouldValidate: true,
                                });
                              }
                            }}
                            className={`flex items-center justify-between p-2.5 text-xs transition-colors ${
                              isAlreadyAssigned
                                ? "opacity-50 cursor-not-allowed bg-muted/40"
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
                                <div className="flex items-center gap-1.5">
                                  <p className="font-semibold text-foreground truncate">
                                    {user.fullName || tr("Người dùng", "User")}
                                  </p>
                                  <span
                                    className={`text-[9px] px-1.5 py-0.2 rounded font-medium ${
                                      user.workspaceRole === "Mana" ||
                                      user.workspaceRole === "admin"
                                        ? "bg-primary/10 text-primary border border-primary/20"
                                        : "bg-muted text-muted-foreground border border-border/60"
                                    }`}
                                  >
                                    {user.roleLabel}
                                  </span>
                                </div>
                                {user.email && (
                                  <p className="text-[10px] text-muted-foreground truncate font-mono">
                                    {user.email}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="shrink-0 ml-2">
                              {isAlreadyAssigned ? (
                                <span className="text-[10px] font-semibold text-muted-foreground px-2 py-0.5 rounded-md bg-muted">
                                  {tr("Đã tham gia", "Joined")}
                                </span>
                              ) : isSelected ? (
                                <div className="flex items-center gap-1 text-[11px] font-bold text-primary">
                                  <CheckCircle2 className="size-3.5" />
                                  {tr("Đã chọn", "Selected")}
                                </div>
                              ) : (
                                <span className="text-[10px] text-muted-foreground hover:text-foreground">
                                  {tr("Chọn", "Select")}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="p-4 text-center text-xs text-muted-foreground">
                        {searchFilter.trim()
                          ? tr("Không tìm thấy thành viên Workspace phù hợp.", "No matching workspace members found.")
                          : tr("Không gian làm việc này chưa có thành viên nào. Vui lòng thêm thành viên vào Workspace trước.", "This workspace has no members yet. Please add members to the workspace first.")}
                      </div>
                    )}
                  </div>

                  {errors.userId && (
                    <p className="text-[11px] font-medium text-destructive">
                      {errors.userId.message}
                    </p>
                  )}
                </div>
              )}

              <div className="flex justify-end pt-1">
                <Button
                  type="submit"
                  size="sm"
                  disabled={addMutation.isPending || !selectedUserId}
                  className="h-8 text-xs rounded-xl font-semibold"
                >
                  {addMutation.isPending && (
                    <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                  )}
                  {tr("Thêm vào cuộc họp", "Add to Meeting")}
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
                    availableWorkspaceUsers.find((u) => u.id === member.userId) ||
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
                          {member.meetingRole}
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
