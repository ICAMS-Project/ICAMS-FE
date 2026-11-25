import { useState, useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Avatar, AvatarFallback } from "@/shared/components/ui/avatar";
import {
  createTicketRoomSchema,
  type CreateTicketRoomFormData,
} from "../schema";
import { useCreateTicketRoom } from "../hooks";
import { ticketRoomService } from "../services";
import {
  saveTicketRecipientMeta,
  type TicketRecipientMode,
} from "../utils";
import type { TicketRoom } from "../types";
import { useMyWorkspaces, useWorkspaces } from "@/features/workspaces/hooks";
import { userService } from "@/features/users/services";
import type { User } from "@/features/users/types";
import { useAuthStore } from "@/features/auth/store";
import { isSystemAdmin } from "@/shared/utils/role";
import {
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Users,
  FolderOpen,
  Search,
  CheckCircle2,
} from "lucide-react";
import { useTranslation } from "@/shared/i18n";

interface CreateTicketModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (room: TicketRoom) => void;
}

export function CreateTicketModal({
  open,
  onOpenChange,
  onSuccess,
}: CreateTicketModalProps) {
  const { tr } = useTranslation();
  const currentUser = useAuthStore((state) => state.user);
  const storedUserId = useAuthStore((state) => state.userId);
  const currentUserId = currentUser?.id || storedUserId || "";

  const [recipientMode, setRecipientMode] =
    useState<TicketRecipientMode>("system_admin");
  const [selectedAdminId, setSelectedAdminId] = useState<string>("");
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>("");
  const [selectedMemberId, setSelectedMemberId] = useState<string>("");
  const [memberSearch, setMemberSearch] = useState<string>("");
  const [recipientError, setRecipientError] = useState<string | null>(null);

  // Danh sách System Admin và toàn bộ Users
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

  // Danh sách Workspaces của người dùng hiện tại
  const { data: myWorkspaces = [], isLoading: isLoadingMyWs } =
    useMyWorkspaces();
  const { data: allWorkspaces = [], isLoading: isLoadingAllWs } =
    useWorkspaces();

  const workspaces = useMemo(() => {
    if (myWorkspaces && myWorkspaces.length > 0) return myWorkspaces;
    if (!allWorkspaces || allWorkspaces.length === 0) return [];
    // Lọc các workspace mà user hiện tại có mặt (hoặc tất cả nếu là System Admin)
    const userWorkspaces = allWorkspaces.filter((ws) =>
      ws.workspaceUsers?.some(
        (wu) => String(wu.userId) === String(currentUserId)
      )
    );
    return userWorkspaces.length > 0 ? userWorkspaces : allWorkspaces;
  }, [myWorkspaces, allWorkspaces, currentUserId]);

  const [prevOpen, setPrevOpen] = useState(false);
  if (open && !prevOpen) {
    setPrevOpen(true);
    setIsLoadingUsers(true);
  } else if (!open && prevOpen) {
    setPrevOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    let active = true;
    userService
      .getAll()
      .then((users) => {
        if (active) setAllUsers(users || []);
      })
      .catch(() => {
        if (active) setAllUsers([]);
      })
      .finally(() => {
        if (active) setIsLoadingUsers(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  // Mặc định chọn Workspace đầu tiên khi chuyển sang tab Workspace
  if (
    recipientMode === "workspace" &&
    !selectedWorkspaceId &&
    workspaces.length > 0
  ) {
    setSelectedWorkspaceId(workspaces[0].id);
  }

  const systemAdmins = useMemo(() => {
    return allUsers.filter(
      (u) =>
        isSystemAdmin(u.role) &&
        String(u.id) !== String(currentUserId) &&
        u.isActive !== "inactive"
    );
  }, [allUsers, currentUserId]);

  const activeWorkspace = useMemo(() => {
    return workspaces.find((ws) => ws.id === selectedWorkspaceId) || null;
  }, [workspaces, selectedWorkspaceId]);

  const workspaceMembers = useMemo(() => {
    if (!activeWorkspace?.workspaceUsers) return [];
    return activeWorkspace.workspaceUsers
      .filter((wu) => String(wu.userId) !== String(currentUserId))
      .map((wu) => {
        const fullUser = allUsers.find(
          (u) => String(u.id) === String(wu.userId)
        );
        const fullName =
          wu.user?.fullName ||
          fullUser?.fullName ||
          wu.user?.email ||
          fullUser?.email ||
          tr("Thành viên", "Member");
        const email = wu.user?.email || fullUser?.email || "";
        const roleLabel =
          wu.workspaceRole === "Mana" ||
          wu.workspaceRole === "admin" ||
          wu.workspaceRole === "owner"
            ? tr("Quản lý", "Manager")
            : tr("Thành viên", "Member");
        return {
          userId: wu.userId,
          fullName,
          email,
          workspaceRole: wu.workspaceRole,
          roleLabel,
        };
      });
  }, [activeWorkspace, allUsers, currentUserId, tr]);

  const filteredWorkspaceMembers = useMemo(() => {
    if (!memberSearch.trim()) return workspaceMembers;
    const q = memberSearch.trim().toLowerCase();
    return workspaceMembers.filter(
      (m) =>
        m.fullName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.roleLabel.toLowerCase().includes(q)
    );
  }, [workspaceMembers, memberSearch]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateTicketRoomFormData>({
    resolver: zodResolver(createTicketRoomSchema),
    defaultValues: {
      title: "",
      initialMessage: "",
      storageObjectId: "",
    },
  });

  const createMutation = useCreateTicketRoom();

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      reset();
      setRecipientError(null);
    }
    onOpenChange(nextOpen);
  };

  const onSubmit = async (data: CreateTicketRoomFormData) => {
    setRecipientError(null);

    if (recipientMode === "workspace") {
      if (!selectedWorkspaceId) {
        setRecipientError(tr("Vui lòng chọn Không gian làm việc (Workspace)", "Please select a Workspace"));
        return;
      }
      if (!selectedMemberId) {
        setRecipientError(
          tr("Vui lòng chọn một thành viên trong cùng Workspace để nhắn tin", "Please select a workspace member to message")
        );
        return;
      }
    }

    const selectedMember = workspaceMembers.find(
      (m) => String(m.userId) === String(selectedMemberId)
    );
    const selectedAdmin = systemAdmins.find(
      (a) => String(a.id) === String(selectedAdminId)
    );

    createMutation.mutate(
      {
        title: data.title.trim(),
        initialMessage: data.initialMessage.trim(),
        storageObjectId: data.storageObjectId?.trim() || undefined,
      },
      {
        onSuccess: async (room) => {
          const roomWrapper = room as unknown as {
            ticketRoom?: { id?: string; _id?: string };
            room?: { id?: string; _id?: string };
            _id?: string;
          };
          const normalized =
            roomWrapper?.ticketRoom || roomWrapper?.room || room;
          const roomId =
            normalized?.id || (normalized as { _id?: string })?._id;

          if (roomId) {
            if (recipientMode === "workspace" && selectedMember) {
              saveTicketRecipientMeta({
                roomId: String(roomId),
                recipientMode: "workspace",
                recipientId: String(selectedMember.userId),
                recipientName: selectedMember.fullName,
                recipientEmail: selectedMember.email,
                recipientRole: selectedMember.roleLabel,
                workspaceId: activeWorkspace?.id,
                workspaceName: activeWorkspace?.name,
                updatedAt: new Date().toISOString(),
              });
              await ticketRoomService
                .assignAdmin(String(roomId), {
                  adminId: String(selectedMember.userId),
                })
                .catch(() => {});
            } else {
              saveTicketRecipientMeta({
                roomId: String(roomId),
                recipientMode: "system_admin",
                recipientId: selectedAdmin
                  ? String(selectedAdmin.id)
                  : undefined,
                recipientName: selectedAdmin
                  ? selectedAdmin.fullName || selectedAdmin.email
                  : "Admin (Hỗ trợ kỹ thuật)",
                recipientEmail: selectedAdmin?.email,
                recipientRole: "Admin",
                updatedAt: new Date().toISOString(),
              });
              if (selectedAdmin?.id) {
                await ticketRoomService
                  .assignAdmin(String(roomId), {
                    adminId: String(selectedAdmin.id),
                  })
                  .catch(() => {});
              }
            }
          }

          reset();
          setRecipientError(null);
          onOpenChange(false);
          onSuccess?.(normalized as TicketRoom);
        },
      }
    );
  };

  const isLoadingWs = isLoadingMyWs && isLoadingAllWs;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2.5 text-primary font-bold">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
              <MessageSquarePlus className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg">
                {tr("Tạo phòng hỗ trợ & nhắn tin mới", "Create New Support & Chat Room")}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {tr(
                  "Gửi yêu cầu hỗ trợ kỹ thuật tới Quản trị viên khi gặp sự cố hoặc nhắn tin trực tiếp cho thành viên cùng Workspace.",
                  "Send a technical support request to Admin or message a member in your Workspace directly."
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-1">
          {/* 1. Chọn đối tượng nhận tin nhắn */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold">
              {tr("Gửi tin nhắn tới", "Send message to")} <span className="text-destructive">*</span>
            </Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setRecipientMode("system_admin");
                  setRecipientError(null);
                }}
                className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  recipientMode === "system_admin"
                    ? "border-primary bg-primary/5 ring-1 ring-primary shadow-2xs"
                    : "border-border/80 hover:border-border hover:bg-muted/40"
                }`}
              >
                <div
                  className={`flex size-8 shrink-0 items-center justify-center rounded-lg mt-0.5 ${
                    recipientMode === "system_admin"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <ShieldCheck className="size-4" />
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-xs font-bold ${
                      recipientMode === "system_admin"
                        ? "text-primary"
                        : "text-foreground"
                    }`}
                  >
                    {tr("Quản trị viên (Hỗ trợ sự cố)", "Admin (Incident Support)")}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                    {tr("Báo lỗi kỹ thuật, sự cố hệ thống tới Quản trị viên", "Report technical issues or system incidents to Administrator")}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRecipientMode("workspace");
                  setRecipientError(null);
                }}
                className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  recipientMode === "workspace"
                    ? "border-primary bg-primary/5 ring-1 ring-primary shadow-2xs"
                    : "border-border/80 hover:border-border hover:bg-muted/40"
                }`}
              >
                <div
                  className={`flex size-8 shrink-0 items-center justify-center rounded-lg mt-0.5 ${
                    recipientMode === "workspace"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <Users className="size-4" />
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-xs font-bold ${
                      recipientMode === "workspace"
                        ? "text-primary"
                        : "text-foreground"
                    }`}
                  >
                    {tr("Thành viên cùng Workspace", "Workspace Member")}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                    {tr("Nhắn tin trao đổi với người trong cùng Không gian làm việc", "Chat with members in the same Workspace")}
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* 2. Cấu hình người nhận theo chế độ */}
          {recipientMode === "system_admin" ? (
            <div className="space-y-1.5 rounded-xl border border-border/80 bg-muted/20 p-3">
              <Label htmlFor="systemAdminSelect" className="text-xs font-semibold flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-primary" />
                {tr("Chọn Quản trị viên", "Select Admin")}
              </Label>
              <select
                id="systemAdminSelect"
                value={selectedAdminId}
                onChange={(e) => setSelectedAdminId(e.target.value)}
                disabled={createMutation.isPending || isLoadingUsers}
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium shadow-2xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer"
              >
                <option value="">
                  {tr("-- Tất cả Quản trị viên (Tự động tiếp nhận hỗ trợ) --", "-- All Admins (Auto-assign support) --")}
                </option>
                {systemAdmins.map((admin) => (
                  <option key={admin.id} value={admin.id}>
                    {admin.fullName || admin.email} ({admin.email})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-muted-foreground">
                {tr("Yêu cầu hỗ trợ sẽ được gửi trực tiếp tới kênh trực tuyến của Quản trị viên.", "Support requests will be routed directly to the Admin's online channel.")}
              </p>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-border/80 bg-muted/20 p-3">
              {/* Chọn Workspace */}
              <div className="space-y-1.5">
                <Label htmlFor="workspaceSelect" className="text-xs font-semibold flex items-center gap-1.5">
                  <FolderOpen className="size-3.5 text-primary" />
                  {tr("Không gian làm việc (Workspace)", "Workspace")} <span className="text-destructive">*</span>
                </Label>
                {isLoadingWs ? (
                  <div className="text-xs text-muted-foreground py-1.5">
                    {tr("Đang tải danh sách Workspace...", "Loading Workspaces...")}
                  </div>
                ) : workspaces.length === 0 ? (
                  <div className="text-xs text-amber-600 dark:text-amber-400 py-1">
                    {tr("Bạn hiện chưa tham gia Workspace nào.", "You have not joined any Workspace yet.")}
                  </div>
                ) : (
                  <select
                    id="workspaceSelect"
                    value={selectedWorkspaceId}
                    onChange={(e) => {
                      setSelectedWorkspaceId(e.target.value);
                      setSelectedMemberId("");
                      setRecipientError(null);
                    }}
                    disabled={createMutation.isPending}
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium shadow-2xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer"
                  >
                    {workspaces.map((ws) => (
                      <option key={ws.id} value={ws.id}>
                        {ws.name} ({ws.workspaceUsers?.length || 0} {tr("thành viên", "members")})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Chọn thành viên trong Workspace */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold flex items-center justify-between">
                  <span>
                    {tr("Chọn thành viên nhận tin nhắn", "Select recipient member")} <span className="text-destructive">*</span>
                  </span>
                  <span className="text-[11px] font-normal text-muted-foreground">
                    {workspaceMembers.length} {tr("thành viên khả dụng", "available members")}
                  </span>
                </Label>

                {workspaceMembers.length > 3 && (
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
                    <Input
                      placeholder={tr("Tìm thành viên theo tên hoặc email...", "Search member by name or email...")}
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      className="h-8 pl-8 text-xs bg-background"
                    />
                  </div>
                )}

                <div className="max-h-40 overflow-y-auto rounded-lg border border-border/80 bg-background divide-y divide-border/60">
                  {filteredWorkspaceMembers.length === 0 ? (
                    <div className="p-4 text-center text-xs text-muted-foreground">
                      {workspaceMembers.length === 0
                        ? tr("Chưa có thành viên nào khác trong Workspace này.", "No other members in this Workspace.")
                        : tr("Không tìm thấy thành viên phù hợp.", "No matching members found.")}
                    </div>
                  ) : (
                    filteredWorkspaceMembers.map((member) => {
                      const isSelected =
                        String(selectedMemberId) === String(member.userId);
                      const initial = (
                        member.fullName ||
                        member.email ||
                        "U"
                      )
                        .charAt(0)
                        .toUpperCase();
                      return (
                        <div
                          key={member.userId}
                          onClick={() => {
                            setSelectedMemberId(String(member.userId));
                            setRecipientError(null);
                          }}
                          className={`flex items-center justify-between p-2.5 text-xs transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-primary/10 border-l-2 border-l-primary"
                              : "hover:bg-muted/50"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar className="size-7 shrink-0">
                              <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-bold">
                                {initial}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-foreground truncate">
                                  {member.fullName}
                                </span>
                                <span
                                  className={`px-1.5 py-0.2 rounded text-[9px] font-semibold ${
                                    member.workspaceRole === "Mana" ||
                                    member.workspaceRole === "admin"
                                      ? "bg-primary/10 text-primary border border-primary/20"
                                      : "bg-muted text-muted-foreground"
                                  }`}
                                >
                                  {member.roleLabel}
                                </span>
                              </div>
                              <p className="text-[10px] text-muted-foreground font-mono truncate">
                                {member.email}
                              </p>
                            </div>
                          </div>

                          {isSelected && (
                            <CheckCircle2 className="size-4 text-primary shrink-0" />
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {recipientError && (
            <p className="text-xs font-medium text-destructive">
              {recipientError}
            </p>
          )}

          {/* 3. Tiêu đề Ticket / Cuộc trò chuyện */}
          <div className="space-y-1.5">
            <Label htmlFor="title" className="text-xs font-semibold">
              {recipientMode === "system_admin"
                ? tr("Tiêu đề sự cố / vấn đề cần hỗ trợ", "Incident / Support Issue Title")
                : tr("Chủ đề trao đổi", "Conversation Topic")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              placeholder={
                recipientMode === "system_admin"
                  ? tr("Ví dụ: Lỗi không tải được tài liệu biên bản họp", "E.g., Unable to download meeting minutes document")
                  : tr("Ví dụ: Trao đổi về nội dung biên bản cuộc họp tuần này", "E.g., Discussing this week's meeting minutes")
              }
              {...register("title")}
              className="text-sm"
              disabled={createMutation.isPending}
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>

          {/* 4. Nội dung ban đầu */}
          <div className="space-y-1.5">
            <Label htmlFor="initialMessage" className="text-xs font-semibold">
              {tr("Nội dung tin nhắn", "Message Content")} <span className="text-destructive">*</span>
            </Label>
            <textarea
              id="initialMessage"
              rows={3}
              placeholder={
                recipientMode === "system_admin"
                  ? tr("Mô tả cụ thể lỗi gặp phải hoặc yêu cầu hỗ trợ...", "Describe the issue encountered or support request in detail...")
                  : tr("Nhập nội dung tin nhắn gửi tới thành viên trong Workspace...", "Type a message to the Workspace member...")
              }
              {...register("initialMessage")}
              disabled={createMutation.isPending}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            />
            {errors.initialMessage && (
              <p className="text-xs text-destructive">
                {errors.initialMessage.message}
              </p>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleClose(false)}
              disabled={createMutation.isPending}
            >
              {tr("Hủy", "Cancel")}
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="gap-2"
            >
              <Send className="size-4" />
              {createMutation.isPending
                ? tr("Đang gửi...", "Sending...")
                : recipientMode === "system_admin"
                ? tr("Gửi yêu cầu hỗ trợ", "Submit Support Request")
                : tr("Bắt đầu nhắn tin", "Start Chat")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
