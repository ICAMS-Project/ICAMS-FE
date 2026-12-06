import { useState } from "react";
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
import { UserPlus, Loader2 } from "lucide-react";
import { workspaceService } from "../services";
import type { WorkspaceUser } from "../types";
import { QUERY_KEYS } from "@/shared/constants";
import { useTranslation } from "@/shared/i18n";
import { useAuthStore } from "@/features/auth/store";
import { isManager, isSystemAdmin } from "@/shared/utils/role";
import {
  WorkspaceMemberPicker,
  type SelectedWorkspaceMember,
} from "./WorkspaceMemberPicker";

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
  const user = useAuthStore((s) => s.user);
  const role = useAuthStore((s) => s.role);
  const isAdmin = isSystemAdmin(user?.role || role);
  const [selectedMembers, setSelectedMembers] = useState<
    SelectedWorkspaceMember[]
  >([]);
  const [isBatchSubmitting, setIsBatchSubmitting] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !isBatchSubmitting) {
      setSelectedMembers([]);
      setBatchProgress(null);
    }
    onOpenChange(nextOpen);
  };

  const handleBatchAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedMembers.length === 0 || isBatchSubmitting) return;

    const existingManagerCount = existingUsers.filter((u) =>
      isManager(u.workspaceRole)
    ).length;
    const selectedManagerCount = selectedMembers.filter(
      (m) => m.role === "Mana"
    ).length;

    if (!isAdmin && selectedManagerCount > 0) {
      toast.error(
        tr(
          "Chỉ Admin hệ thống mới có quyền thêm Quản lý Workspace.",
          "Only System Admin can assign Workspace Manager."
        )
      );
      return;
    }

    if (existingManagerCount + selectedManagerCount > 1) {
      toast.error(
        tr(
          "Mỗi Workspace chỉ được có tối đa 1 Quản lý.",
          "Each Workspace can only have 1 Manager."
        )
      );
      return;
    }

    setIsBatchSubmitting(true);
    setBatchProgress({ current: 0, total: selectedMembers.length });

    let successCount = 0;
    let failCount = 0;
    let lastErrorMsg = "";

    for (let i = 0; i < selectedMembers.length; i++) {
      const member = selectedMembers[i];
      setBatchProgress({ current: i + 1, total: selectedMembers.length });
      try {
        await workspaceService.assignUser(workspaceId, {
          userId: member.userId,
          role: member.role,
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
      setSelectedMembers([]);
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

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-4xl max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 text-lg">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <UserPlus className="size-4" />
            </div>
            <div>
              <div>
                {tr("Thêm thành viên vào Workspace", "Add Members to Workspace")}
              </div>
              <DialogDescription className="text-xs font-normal text-muted-foreground mt-0.5">
                {tr("Chọn người dùng đang hoạt động để thêm vào", "Select active users to add to")}{" "}
                <span className="font-semibold text-foreground">
                  {workspaceName || tr("workspace này", "this workspace")}
                </span>
                .
              </DialogDescription>
            </div>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleBatchAssign} className="space-y-4 pt-2">
          <WorkspaceMemberPicker
            selectedMembers={selectedMembers}
            onChangeSelectedMembers={setSelectedMembers}
            existingUsers={existingUsers}
            workspaceId={workspaceId}
            allowManagerRole={isAdmin}
            disabled={isBatchSubmitting}
            label={tr("Chọn người dùng đang hoạt động", "Select Active Users")}
          />

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isBatchSubmitting}
            >
              {tr("Hủy", "Cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isBatchSubmitting || selectedMembers.length === 0}
              className="shadow-sm"
            >
              {isBatchSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-3.5 animate-spin" />
                  {batchProgress
                    ? `${tr("Đang thêm", "Adding")} (${batchProgress.current}/${batchProgress.total})...`
                    : tr("Đang thêm...", "Adding...")}
                </>
              ) : selectedMembers.length > 0 ? (
                `${tr("Thêm thành viên", "Add Members")} (${selectedMembers.length})`
              ) : (
                tr("Thêm thành viên", "Add Members")
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
