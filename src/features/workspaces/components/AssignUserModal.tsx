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
import {
  WorkspaceMemberPicker,
  type WorkspaceMemberRole,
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
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] =
    useState<WorkspaceMemberRole>("member");
  const [isBatchSubmitting, setIsBatchSubmitting] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !isBatchSubmitting) {
      setSelectedUserIds([]);
      setSelectedRole("member");
      setBatchProgress(null);
    }
    onOpenChange(nextOpen);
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

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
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
            selectedUserIds={selectedUserIds}
            onChangeSelectedIds={setSelectedUserIds}
            role={selectedRole}
            onChangeRole={setSelectedRole}
            existingUsers={existingUsers}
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
              disabled={isBatchSubmitting || selectedUserIds.length === 0}
              className="shadow-sm"
            >
              {isBatchSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-3.5 animate-spin" />
                  {batchProgress
                    ? `${tr("Đang thêm", "Adding")} (${batchProgress.current}/${batchProgress.total})...`
                    : tr("Đang thêm...", "Adding...")}
                </>
              ) : selectedUserIds.length > 0 ? (
                `${tr("Thêm thành viên", "Add Members")} (${selectedUserIds.length})`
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
