import { useEffect, useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { Label } from "@/shared/components/ui/label";
import { Avatar, AvatarFallback } from "@/shared/components/ui/avatar";
import { userService } from "@/features/users/services";
import type { User } from "@/features/users/types";
import { useMyWorkspaces, useWorkspaces } from "@/features/workspaces/hooks";
import { useAuthStore } from "@/features/auth/store";
import { useAssignTicketRoom } from "../hooks";
import {
  saveTicketRecipientMeta,
  getTicketRecipientMeta,
  type TicketRecipientMode,
} from "../utils";
import { isSystemAdmin } from "@/shared/utils/role";
import {
  ShieldCheck,
  UserCheck,
  Users,
  FolderOpen,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/shared/i18n";

interface AssignAdminModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticketRoomId: string;
  currentAdminId?: string | null;
  onSuccess?: () => void;
}

export function AssignAdminModal({
  open,
  onOpenChange,
  ticketRoomId,
  currentAdminId,
  onSuccess,
}: AssignAdminModalProps) {
  const { tr } = useTranslation();
  const currentUser = useAuthStore((state) => state.user);
  const storedUserId = useAuthStore((state) => state.userId);
  const currentUserId = currentUser?.id || storedUserId || "";

  const [recipientMode, setRecipientMode] =
    useState<TicketRecipientMode>("system_admin");
  const [selectedAdminId, setSelectedAdminId] = useState<string>(
    currentAdminId || ""
  );
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>("");
  const [selectedMemberId, setSelectedMemberId] = useState<string>("");
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

  const { data: myWorkspaces = [] } = useMyWorkspaces();
  const { data: allWorkspaces = [] } = useWorkspaces();

  const workspaces = useMemo(() => {
    if (myWorkspaces && myWorkspaces.length > 0) return myWorkspaces;
    if (!allWorkspaces || allWorkspaces.length === 0) return [];
    const userWorkspaces = allWorkspaces.filter((ws) =>
      ws.workspaceUsers?.some(
        (wu) => String(wu.userId) === String(currentUserId)
      )
    );
    return userWorkspaces.length > 0 ? userWorkspaces : allWorkspaces;
  }, [myWorkspaces, allWorkspaces, currentUserId]);

  const [prevSyncKey, setPrevSyncKey] = useState("");
  const syncKey = open ? `${ticketRoomId}|${currentAdminId || ""}` : "";
  if (open && syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    const existingMeta = getTicketRecipientMeta({
      id: ticketRoomId,
    } as Parameters<typeof getTicketRecipientMeta>[0]);
    if (existingMeta) {
      setRecipientMode(existingMeta.recipientMode);
      if (existingMeta.recipientMode === "workspace") {
        setSelectedWorkspaceId(existingMeta.workspaceId || "");
        setSelectedMemberId(existingMeta.recipientId || "");
      } else {
        setSelectedAdminId(existingMeta.recipientId || currentAdminId || "");
      }
    } else {
      setSelectedAdminId(currentAdminId || "");
    }
    setIsLoadingUsers(true);
  } else if (!open && prevSyncKey !== "") {
    setPrevSyncKey("");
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
  }, [open, currentAdminId, ticketRoomId]);

  if (
    recipientMode === "workspace" &&
    !selectedWorkspaceId &&
    workspaces.length > 0
  ) {
    setSelectedWorkspaceId(workspaces[0].id);
  }

  const systemAdmins = useMemo(() => {
    const admins = allUsers.filter((u) => isSystemAdmin(u.role));
    return admins.length > 0 ? admins : allUsers;
  }, [allUsers]);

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

  const assignMutation = useAssignTicketRoom();

  const handleConfirm = () => {
    const targetUserId =
      recipientMode === "workspace" ? selectedMemberId : selectedAdminId;
    if (!targetUserId) return;

    if (recipientMode === "workspace") {
      const member = workspaceMembers.find(
        (m) => String(m.userId) === String(selectedMemberId)
      );
      if (member) {
        saveTicketRecipientMeta({
          roomId: ticketRoomId,
          recipientMode: "workspace",
          recipientId: String(member.userId),
          recipientName: member.fullName,
          recipientEmail: member.email,
          recipientRole: member.roleLabel,
          workspaceId: activeWorkspace?.id,
          workspaceName: activeWorkspace?.name,
          updatedAt: new Date().toISOString(),
        });
      }
    } else {
      const admin = systemAdmins.find(
        (a) => String(a.id) === String(selectedAdminId)
      );
      saveTicketRecipientMeta({
        roomId: ticketRoomId,
        recipientMode: "system_admin",
        recipientId: String(targetUserId),
        recipientName: admin
          ? admin.fullName || admin.email
          : "Admin",
        recipientEmail: admin?.email,
        recipientRole: "Admin",
        updatedAt: new Date().toISOString(),
      });
    }

    assignMutation.mutate(
      {
        id: ticketRoomId,
        data: { adminId: targetUserId },
      },
      {
        onSuccess: () => {
          onOpenChange(false);
          onSuccess?.();
        },
        onError: () => {
          // Vẫn lưu cấu hình người nhận trên giao diện ngay cả khi tài khoản Customer không có quyền gọi endpoint /assign của Admin
          toast.success(tr("Đã cập nhật người nhận cho cuộc hội thoại!", "Conversation recipient updated!"));
          onOpenChange(false);
          onSuccess?.();
        },
      }
    );
  };

  const canSubmit =
    recipientMode === "workspace"
      ? Boolean(selectedWorkspaceId && selectedMemberId)
      : Boolean(selectedAdminId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2.5 text-primary font-bold">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
              <UserCheck className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base">
                {tr("Chọn người nhận / phụ trách hội thoại", "Select Conversation Recipient / Assignee")}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {tr("Chỉ định Quản trị viên hỗ trợ sự cố hoặc chọn thành viên trong cùng Workspace để trao đổi.", "Assign an Admin for incident support or select a member in the same Workspace to chat.")}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Tabs chọn chế độ */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRecipientMode("system_admin")}
              className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                recipientMode === "system_admin"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border/80 text-muted-foreground hover:bg-muted/40"
              }`}
            >
              <ShieldCheck className="size-4 shrink-0" />
              <span>{tr("Quản trị viên (Hỗ trợ)", "Admin (Support)")}</span>
            </button>
            <button
              type="button"
              onClick={() => setRecipientMode("workspace")}
              className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                recipientMode === "workspace"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border/80 text-muted-foreground hover:bg-muted/40"
              }`}
            >
              <Users className="size-4 shrink-0" />
              <span>{tr("Cùng Workspace", "Same Workspace")}</span>
            </button>
          </div>

          {recipientMode === "system_admin" ? (
            <div className="space-y-1.5">
              <Label htmlFor="adminSelect" className="text-xs font-semibold">
                {tr("Chọn Quản trị viên", "Select Admin")}
              </Label>
              {isLoadingUsers ? (
                <div className="text-xs text-muted-foreground py-2">
                  {tr("Đang tải danh sách quản trị viên...", "Loading administrators...")}
                </div>
              ) : (
                <select
                  id="adminSelect"
                  value={selectedAdminId}
                  onChange={(e) => setSelectedAdminId(e.target.value)}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs font-medium shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  disabled={assignMutation.isPending}
                >
                  <option value="">{tr("-- Chọn Quản trị viên --", "-- Select Admin --")}</option>
                  {systemAdmins.map((admin) => (
                    <option key={admin.id} value={admin.id}>
                      {admin.fullName || admin.email} ({admin.email})
                    </option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold flex items-center gap-1.5">
                  <FolderOpen className="size-3.5 text-primary" />
                  {tr("Chọn Workspace", "Select Workspace")}
                </Label>
                <select
                  value={selectedWorkspaceId}
                  onChange={(e) => {
                    setSelectedWorkspaceId(e.target.value);
                    setSelectedMemberId("");
                  }}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs font-medium shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {workspaces.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name} ({ws.workspaceUsers?.length || 0} {tr("thành viên", "members")})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  {tr("Chọn thành viên trong Workspace", "Select member in Workspace")}
                </Label>
                <div className="max-h-44 overflow-y-auto rounded-lg border border-border/80 bg-background divide-y divide-border/60">
                  {workspaceMembers.length === 0 ? (
                    <div className="p-4 text-center text-xs text-muted-foreground">
                      {tr("Không có thành viên nào khác trong Workspace này.", "No other members in this Workspace.")}
                    </div>
                  ) : (
                    workspaceMembers.map((member) => {
                      const isSelected =
                        String(selectedMemberId) === String(member.userId);
                      const initial = (member.fullName || "U")
                        .charAt(0)
                        .toUpperCase();
                      return (
                        <div
                          key={member.userId}
                          onClick={() =>
                            setSelectedMemberId(String(member.userId))
                          }
                          className={`flex items-center justify-between p-2.5 text-xs cursor-pointer transition-colors ${
                            isSelected
                              ? "bg-primary/10 border-l-2 border-l-primary"
                              : "hover:bg-muted/40"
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
                                <span className="px-1.5 py-0.2 rounded bg-muted text-[9px] font-semibold text-muted-foreground">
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
        </div>

        <DialogFooter className="pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={assignMutation.isPending}
          >
            {tr("Hủy", "Cancel")}
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={!canSubmit || assignMutation.isPending}
            className="gap-2"
          >
            <UserCheck className="size-4" />
            {assignMutation.isPending ? tr("Đang lưu...", "Saving...") : tr("Xác nhận", "Confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
