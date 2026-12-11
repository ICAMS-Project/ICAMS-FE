import { useEffect, useMemo, useState } from "react";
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
import { CalendarPlus, Clock, Loader2, Lock, Search, UserPlus, Check } from "lucide-react";
import { QUERY_KEYS } from "@/shared/constants";
import {
  createMeetingInformationSchema,
  type CreateMeetingInformationFormData,
} from "../schema";
import { useCreateMeetingInformation } from "../hooks";
import { meetingInformationService } from "../services";
import type { MeetingRole } from "../types";
import { useUsers } from "@/features/users/hooks";
import { useWorkspaceDetail, useWorkspaces } from "@/features/workspaces/hooks";
import {
  buildUserWorkspacesMap,
  MemberWorkspaceBadges,
} from "@/shared/components/WorkspaceMemberBadges";
import { useTranslation } from "@/shared/i18n";
import { isSystemAdmin } from "@/shared/utils/role";

interface CreateMeetingInformationModalProps {
  workspaceId: string;
  workspaceName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateMeetingInformationModal({
  workspaceId,
  workspaceName,
  open,
  onOpenChange,
}: CreateMeetingInformationModalProps) {
  const { t, tr, isEnglish } = useTranslation();
  const queryClient = useQueryClient();
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [memberSearch, setMemberSearch] = useState("");
  const [selectedRolesByUserId, setSelectedRolesByUserId] = useState<
    Record<string, MeetingRole>
  >({});
  const [isAddingMembers, setIsAddingMembers] = useState(false);
  const [memberRoleError, setMemberRoleError] = useState<string | null>(null);

  const { data: usersData, isLoading: isLoadingUsers } = useUsers();
  const { data: workspaceDetail, isLoading: isLoadingWorkspace } =
    useWorkspaceDetail(open && workspaceId ? workspaceId : "");
  const { data: workspacesData } = useWorkspaces(undefined, { enabled: open });

  // Format current datetime for datetime-local input (YYYY-MM-DDTHH:mm)
  const getDefaultDatetime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateMeetingInformationFormData>({
    resolver: zodResolver(createMeetingInformationSchema),
    defaultValues: {
      title: "",
      scheduledStart: getDefaultDatetime(),
      description: "",
      workspaceId: workspaceId || "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: "",
        scheduledStart: getDefaultDatetime(),
        description: "",
        workspaceId: workspaceId || "",
      });
    }
  }, [open, workspaceId, reset]);

  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, [open]);

  const formattedCreatedAt = currentTime.toLocaleString(
    isEnglish ? "en-GB" : "vi-VN",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }
  );

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setMemberSearch("");
      setSelectedRolesByUserId({});
      setIsAddingMembers(false);
    }
    onOpenChange(nextOpen);
  };

  const userWorkspacesMap = useMemo(
    () => buildUserWorkspacesMap(workspacesData, workspaceId),
    [workspacesData, workspaceId]
  );

  const availableMembers = useMemo(() => {
    const wsUsers = workspaceDetail?.workspaceUsers || [];
    const wsUserIds = new Set(wsUsers.map((wu) => String(wu.userId)));
    const map = new Map<
      string,
      {
        id: string;
        fullName: string;
        email: string;
        isInWorkspace: boolean;
        otherWorkspaces: string[];
      }
    >();

    (usersData || [])
      .filter(
        (u) =>
          (u.isActive || "").trim().toLowerCase() === "active" &&
          !isSystemAdmin(u.role)
      )
      .forEach((u) => {
        const inWs = wsUserIds.has(String(u.id));
        map.set(u.id, {
          id: u.id,
          fullName: u.fullName || u.email || u.id,
          email: u.email || "",
          isInWorkspace: inWs,
          otherWorkspaces: inWs ? [] : userWorkspacesMap.get(String(u.id)) || [],
        });
      });

    wsUsers.forEach((wu) => {
      if (map.has(wu.userId)) return;
      const status = (wu.user?.isActive || "active").trim().toLowerCase();
      if (status !== "active" || isSystemAdmin(wu.user?.role)) return;
      map.set(wu.userId, {
        id: wu.userId,
        fullName: wu.user?.fullName || wu.user?.email || wu.userId,
        email: wu.user?.email || "",
        isInWorkspace: true,
        otherWorkspaces: [],
      });
    });

    return Array.from(map.values()).sort((a, b) => {
      if (a.isInWorkspace !== b.isInWorkspace) return a.isInWorkspace ? -1 : 1;
      return a.fullName.localeCompare(b.fullName, "vi");
    });
  }, [usersData, workspaceDetail, userWorkspacesMap]);

  const filteredMembers = useMemo(() => {
    const term = memberSearch.trim().toLowerCase();
    if (!term) return availableMembers;
    return availableMembers.filter(
      (m) =>
        m.fullName.toLowerCase().includes(term) ||
        m.email.toLowerCase().includes(term) ||
        m.otherWorkspaces.some((ws) => ws.toLowerCase().includes(term))
    );
  }, [availableMembers, memberSearch]);

  const selectedEntries = Object.entries(selectedRolesByUserId);
  const hostCount = selectedEntries.filter(
    ([, role]) => String(role).trim().toLowerCase() === "manager"
  ).length;
  const secretaryCount = selectedEntries.filter(
    ([, role]) => String(role).trim().toLowerCase() === "secretary"
  ).length;
  const hasSelectedHost = hostCount === 1;
  const hasSelectedSecretary = secretaryCount === 1;

  const toggleMemberSelection = (userId: string) => {
    setMemberRoleError(null);
    setSelectedRolesByUserId((prev) => {
      if (userId in prev) {
        const next = { ...prev };
        delete next[userId];
        return next;
      }
      return { ...prev, [userId]: "participant" };
    });
  };

  const updateMemberRole = (userId: string, role: MeetingRole) => {
    const normalized = String(role).trim().toLowerCase();
    const currentRole = String(selectedRolesByUserId[userId] || "")
      .trim()
      .toLowerCase();

    if (normalized === "manager" && hostCount >= 1 && currentRole !== "manager") {
      const msg = tr(
        "Mỗi cuộc họp chỉ được chọn tối đa 1 Người chủ trì (Host).",
        "Each meeting can only have 1 Host."
      );
      setMemberRoleError(msg);
      toast.error(msg);
      return;
    }

    if (normalized === "secretary" && secretaryCount >= 1 && currentRole !== "secretary") {
      const msg = tr(
        "Mỗi cuộc họp chỉ được chọn tối đa 1 Thư ký (Secretary).",
        "Each meeting can only have 1 Secretary."
      );
      setMemberRoleError(msg);
      toast.error(msg);
      return;
    }

    setMemberRoleError(null);
    setSelectedRolesByUserId((prev) => ({ ...prev, [userId]: role }));
  };

  const createMutation = useCreateMeetingInformation();

  const isSubmittingAll = createMutation.isPending || isAddingMembers;

  const onSubmit = async (data: CreateMeetingInformationFormData) => {
    if (hostCount > 1 || secretaryCount > 1) {
      const msg =
        hostCount > 1 && secretaryCount > 1
          ? tr(
              "Mỗi cuộc họp chỉ được có tối đa 1 Người chủ trì (Host) và 1 Thư ký (Secretary).",
              "Each meeting can only have 1 Host and 1 Secretary."
            )
          : hostCount > 1
          ? tr(
              "Mỗi cuộc họp chỉ được có tối đa 1 Người chủ trì (Host). Vui lòng điều chỉnh lại.",
              "Each meeting can only have 1 Host. Please adjust the roles."
            )
          : tr(
              "Mỗi cuộc họp chỉ được có tối đa 1 Thư ký (Secretary). Vui lòng điều chỉnh lại.",
              "Each meeting can only have 1 Secretary. Please adjust the roles."
            );
      setMemberRoleError(msg);
      toast.error(msg);
      return;
    }

    if (hostCount !== 1 || secretaryCount !== 1) {
      const msg =
        hostCount === 0 && secretaryCount === 0
          ? tr(
              "Cuộc họp bắt buộc phải có đúng 1 Người chủ trì (Host) và 1 Thư ký (Secretary). Vui lòng thêm thành viên với 2 vai trò này.",
              "A meeting requires 1 Host and 1 Secretary. Please assign members with both roles."
            )
          : hostCount === 0
          ? tr(
              "Cuộc họp đang thiếu Người chủ trì (Host). Vui lòng thêm hoặc chuyển 1 thành viên sang vai trò Người chủ trì.",
              "The meeting is missing a Host. Please assign 1 member as Host."
            )
          : tr(
              "Cuộc họp đang thiếu Thư ký (Secretary). Vui lòng thêm hoặc chuyển 1 thành viên sang vai trò Thư ký.",
              "The meeting is missing a Secretary. Please assign 1 member as Secretary."
            );
      setMemberRoleError(msg);
      toast.error(msg);
      return;
    }

    setMemberRoleError(null);
    const isoDate = new Date(data.scheduledStart).toISOString();
    const targetWorkspaceId = workspaceId || data.workspaceId;

    try {
      const createdMeeting = await createMutation.mutateAsync({
        ...data,
        scheduledStart: isoDate,
        workspaceId: targetWorkspaceId,
      });

      if (selectedEntries.length > 0 && createdMeeting?.id) {
        setIsAddingMembers(true);
        const results = await Promise.allSettled(
          selectedEntries.map(([userId, meetingRole]) =>
            meetingInformationService.addUser(createdMeeting.id, {
              userId,
              meetingRole,
            })
          )
        );
        const failedCount = results.filter((r) => r.status === "rejected").length;
        if (failedCount > 0) {
          toast.warning(
            tr(
              `Đã tạo cuộc họp nhưng có ${failedCount}/${selectedEntries.length} thành viên thêm thất bại.`,
              `Meeting created, but failed to add ${failedCount}/${selectedEntries.length} participant(s).`
            )
          );
        } else {
          toast.success(
            tr(
              `Đã thêm ${selectedEntries.length} thành viên vào cuộc họp!`,
              `Added ${selectedEntries.length} participant(s) to the meeting!`
            )
          );
        }
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.MEETING_INFORMATION_USERS(createdMeeting.id),
        });
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_INFORMATION });
        if (targetWorkspaceId) {
          queryClient.invalidateQueries({
            queryKey: QUERY_KEYS.WORKSPACE_MEETING_INFORMATION(targetWorkspaceId),
          });
        }
      }

      reset();
      setMemberSearch("");
      setSelectedRolesByUserId({});
      onOpenChange(false);
    } catch {
      // Lỗi tạo cuộc họp đã được xử lý toast trong useCreateMeetingInformation
    } finally {
      setIsAddingMembers(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-4xl max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
              <CalendarPlus className="size-4" />
            </div>
            {t("createMeeting.title")}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {workspaceName ? (
              <>
                {t("createMeeting.descWithWorkspace")}{" "}
                <span className="font-semibold text-foreground">
                  {workspaceName}
                </span>
              </>
            ) : (
              t("createMeeting.descDefault")
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          {/* Workspace ID hidden if provided */}
          <input type="hidden" {...register("workspaceId")} value={workspaceId} />

          {/* Tiêu đề cuộc họp */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {t("createMeeting.meetingTitle")} <span className="text-destructive">*</span>
            </label>
            <input
              type="text"
              placeholder={t("createMeeting.meetingTitlePlaceholder")}
              {...register("title")}
              className="h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
            />
            {errors.title && (
              <p className="text-[11px] font-medium text-destructive">
                {errors.title.message}
              </p>
            )}
          </div>

          {/* Thời gian bắt đầu dự kiến (scheduledStart) & Thời gian tạo (createdAt) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <span>
                  {t("createMeeting.startTime")} <span className="text-destructive">*</span>
                </span>
              </label>
              <input
                type="datetime-local"
                {...register("scheduledStart")}
                className="h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
              />
              {errors.scheduledStart && (
                <p className="text-[11px] font-medium text-destructive">
                  {errors.scheduledStart.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between gap-2">
                <span className="flex items-center gap-1">
                  <Clock className="size-3.5 text-muted-foreground" />
                  {tr("Thời gian tạo", "Created At")}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground border border-border/70">
                  <Lock className="size-2.5" />
                  {tr("Thời gian thực", "Live time")}
                </span>
              </label>
              <input
                type="text"
                readOnly
                disabled
                value={formattedCreatedAt}
                title={tr(
                  "Thời gian tạo được lấy tự động theo thời gian thực hiện tại",
                  "Created time is automatically locked to the current real time"
                )}
                className="h-9 w-full rounded-xl border border-input bg-muted/60 px-3 text-xs font-mono text-muted-foreground cursor-not-allowed select-none"
              />
            </div>
          </div>

          {/* Mô tả cuộc họp */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {t("createMeeting.description")}
            </label>
            <textarea
              rows={3}
              placeholder={t("createMeeting.descriptionPlaceholder")}
              {...register("description")}
              className="w-full rounded-xl border border-input bg-muted/40 p-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background resize-none"
            />
            {errors.description && (
              <p className="text-[11px] font-medium text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Thêm thành viên vào cuộc họp (Bắt buộc có Host & Secretary) */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <UserPlus className="size-3.5 text-primary" />
                <span>
                  {tr("Thêm thành viên cuộc họp", "Add Meeting Participants")}{" "}
                  <span className="text-destructive">*</span>
                </span>
              </label>
              <div className="flex items-center gap-1.5">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                    hasSelectedHost
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                      : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25"
                  }`}
                >
                  {hasSelectedHost ? "✓ " : ""}
                  {tr("Chủ trì (Host)", "Host")}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                    hasSelectedSecretary
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                      : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25"
                  }`}
                >
                  {hasSelectedSecretary ? "✓ " : ""}
                  {tr("Thư ký", "Secretary")}
                </span>
                {selectedEntries.length > 0 && (
                  <span className="text-[11px] font-semibold text-primary ml-1">
                    {tr(`Đã chọn ${selectedEntries.length} người`, `${selectedEntries.length} selected`)}
                  </span>
                )}
              </div>
            </div>

            <div className="relative">
              <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder={tr("Tìm thành viên theo tên hoặc email...", "Search members by name or email...")}
                className="h-8 w-full rounded-xl border border-input bg-muted/40 pl-8 pr-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
              />
            </div>

            <div className="max-h-60 overflow-y-auto rounded-xl border border-border/80 bg-muted/20 p-1.5 space-y-1">
              {isLoadingUsers || isLoadingWorkspace ? (
                <div className="py-5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>{tr("Đang tải danh sách thành viên...", "Loading members...")}</span>
                </div>
              ) : filteredMembers.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  {tr("Không tìm thấy thành viên phù hợp", "No matching members found")}
                </p>
              ) : (
                filteredMembers.map((member) => {
                  const selectedRole = selectedRolesByUserId[member.id];
                  const isSelected = Boolean(selectedRole);

                  return (
                    <div
                      key={member.id}
                      onClick={() => toggleMemberSelection(member.id)}
                      className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-primary/10 border border-primary/25"
                          : "hover:bg-muted/60 border border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={`size-4 rounded-full flex items-center justify-center shrink-0 ${
                            isSelected
                              ? "bg-primary text-primary-foreground"
                              : "border border-muted-foreground/40 bg-background"
                          }`}
                        >
                          {isSelected && <Check className="size-2.5 stroke-[3]" />}
                        </div>
                        <Avatar className="size-6 shrink-0">
                          <AvatarFallback className="text-[10px] font-bold bg-primary/10 text-primary">
                            {member.fullName.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="font-semibold text-foreground truncate">
                              {member.fullName}
                            </p>
                            <MemberWorkspaceBadges
                              isInWorkspace={member.isInWorkspace}
                              otherWorkspaces={member.otherWorkspaces}
                              outsideLabel={tr("Ngoài WS", "Outside WS")}
                            />
                          </div>
                          {member.email && (
                            <p className="text-[10px] text-muted-foreground truncate">
                              {member.email}
                            </p>
                          )}
                        </div>
                      </div>

                      {isSelected && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center rounded-lg border border-border/80 bg-background p-0.5 gap-0.5 shrink-0"
                        >
                          <button
                            type="button"
                            onClick={() => updateMemberRole(member.id, "participant")}
                            className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                              String(selectedRole).trim().toLowerCase() === "participant"
                                ? "bg-primary text-primary-foreground shadow-2xs"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {tr("Tham gia", "Participant")}
                          </button>
                          <button
                            type="button"
                            disabled={
                              secretaryCount >= 1 &&
                              String(selectedRole).trim().toLowerCase() !== "secretary"
                            }
                            title={
                              secretaryCount >= 1 &&
                              String(selectedRole).trim().toLowerCase() !== "secretary"
                                ? tr(
                                    "Mỗi cuộc họp chỉ được chọn tối đa 1 Thư ký",
                                    "Each meeting can only have 1 Secretary"
                                  )
                                : undefined
                            }
                            onClick={() => updateMemberRole(member.id, "secretary")}
                            className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-colors ${
                              secretaryCount >= 1 &&
                              String(selectedRole).trim().toLowerCase() !== "secretary"
                                ? "text-muted-foreground/40 cursor-not-allowed"
                                : String(selectedRole).trim().toLowerCase() === "secretary"
                                ? "bg-indigo-600 text-white shadow-2xs cursor-pointer"
                                : "text-muted-foreground hover:text-foreground cursor-pointer"
                            }`}
                          >
                            {tr("Thư ký", "Secretary")}
                          </button>
                          <button
                            type="button"
                            disabled={
                              hostCount >= 1 &&
                              String(selectedRole).trim().toLowerCase() !== "manager"
                            }
                            title={
                              hostCount >= 1 &&
                              String(selectedRole).trim().toLowerCase() !== "manager"
                                ? tr(
                                    "Mỗi cuộc họp chỉ được chọn tối đa 1 Người chủ trì (Host)",
                                    "Each meeting can only have 1 Host"
                                  )
                                : undefined
                            }
                            onClick={() => updateMemberRole(member.id, "manager")}
                            className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-colors ${
                              hostCount >= 1 &&
                              String(selectedRole).trim().toLowerCase() !== "manager"
                                ? "text-muted-foreground/40 cursor-not-allowed"
                                : String(selectedRole).trim().toLowerCase() === "manager"
                                ? "bg-amber-500 text-white shadow-2xs cursor-pointer"
                                : "text-muted-foreground hover:text-foreground cursor-pointer"
                            }`}
                          >
                            {tr("Chủ trì", "Host")}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {memberRoleError && (
              <p className="text-[11px] font-semibold text-red-600 dark:text-red-400 bg-red-50/90 dark:bg-red-950/35 border border-red-300 dark:border-red-800/70 rounded-xl px-3 py-2">
                {memberRoleError}
              </p>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmittingAll}
              onClick={() => handleOpenChange(false)}
              className="h-9 text-xs rounded-xl"
            >
              {t("createMeeting.cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmittingAll}
              className="h-9 text-xs rounded-xl font-semibold"
            >
              {isSubmittingAll && (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              )}
              {t("createMeeting.submit")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
