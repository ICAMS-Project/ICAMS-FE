import { useState } from "react";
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
import { FolderPlus, Loader2 } from "lucide-react";
import {
  createWorkspaceSchema,
  MAX_WORKSPACE_NAME_LENGTH,
  type WorkspaceFormData,
} from "../schema";
import { workspaceService } from "../services";
import { QUERY_KEYS } from "@/shared/constants";
import { useTranslation } from "@/shared/i18n";
import {
  WorkspaceMemberPicker,
  type SelectedWorkspaceMember,
} from "./WorkspaceMemberPicker";

interface CreateWorkspaceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateWorkspaceModal({
  open,
  onOpenChange,
}: CreateWorkspaceModalProps) {
  const { tr } = useTranslation();
  const queryClient = useQueryClient();
  const [selectedMembers, setSelectedMembers] = useState<
    SelectedWorkspaceMember[]
  >([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<WorkspaceFormData>({
    resolver: zodResolver(createWorkspaceSchema),
    defaultValues: {
      name: "",
      description: "",
      isActive: "active",
    },
  });

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !isSubmitting) {
      reset({ name: "", description: "", isActive: "active" });
      setSelectedMembers([]);
    }
    onOpenChange(nextOpen);
  };

  const onSubmit = async (data: WorkspaceFormData) => {
    if (isSubmitting) return;
    const managerCount = selectedMembers.filter((m) => m.role === "Mana").length;
    if (managerCount > 1) {
      toast.error(
        tr(
          "Mỗi Workspace chỉ được chọn tối đa 1 Quản lý.",
          "Each Workspace can only have 1 Manager."
        )
      );
      return;
    }
    setIsSubmitting(true);
    try {
      const created = await workspaceService.create(data);
      const createdRecord = created as unknown as {
        id?: string;
        data?: { id?: string };
      };
      const newWorkspaceId = createdRecord?.id || createdRecord?.data?.id;

      let assignedCount = 0;
      let failedCount = 0;

      if (newWorkspaceId && selectedMembers.length > 0) {
        for (const member of selectedMembers) {
          try {
            await workspaceService.assignUser(newWorkspaceId, {
              userId: member.userId,
              role: member.role,
            });
            assignedCount += 1;
          } catch {
            failedCount += 1;
          }
        }
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.WORKSPACES }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MY_WORKSPACES }),
        ...(newWorkspaceId
          ? [
              queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.WORKSPACE_DETAIL(newWorkspaceId),
              }),
            ]
          : []),
      ]);

      if (selectedMembers.length > 0 && failedCount > 0) {
        toast.warning(
          tr(
            `Đã tạo Workspace, thêm thành công ${assignedCount}/${selectedMembers.length} thành viên.`,
            `Workspace created; assigned ${assignedCount}/${selectedMembers.length} member(s).`
          )
        );
      } else if (assignedCount > 0) {
        toast.success(
          tr(
            `Đã tạo Workspace và thêm ${assignedCount} thành viên thành công!`,
            `Workspace created with ${assignedCount} member(s)!`
          )
        );
      } else {
        toast.success(
          tr("Tạo không gian làm việc thành công!", "Workspace created successfully!")
        );
      }

      reset();
      setSelectedMembers([]);
      onOpenChange(false);
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ||
        tr("Tạo Workspace thất bại, vui lòng thử lại.", "Failed to create workspace.");
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-4xl max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 text-lg">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <FolderPlus className="size-4" />
            </div>
            <div>
              <div>{tr("Tạo Không gian làm việc mới", "Create New Workspace")}</div>
              <DialogDescription className="text-xs font-normal mt-0.5">
                {tr(
                  "Thiết lập thông tin Workspace và chọn nhanh thành viên tham gia ngay bên dưới.",
                  "Set up workspace details and optionally add initial members below."
                )}
              </DialogDescription>
            </div>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Tên Workspace */}
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {tr("Tên Workspace", "Workspace Name")}{" "}
                <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                maxLength={MAX_WORKSPACE_NAME_LENGTH}
                disabled={isSubmitting}
                placeholder={tr(
                  "VD: DuAnAIVoice, BanGiamDoc...",
                  "E.g. AIVoiceProject, BoardOfDirectors..."
                )}
                {...register("name")}
                className="h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
              />
              {errors.name && (
                <p className="text-[11px] font-medium text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* Trạng thái */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {tr("Trạng thái", "Status")}
              </label>
              <select
                {...register("isActive")}
                disabled={isSubmitting}
                className="h-9 w-full rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary"
              >
                <option value="active">{tr("Hoạt động", "Active")}</option>
                <option value="inactive">{tr("Tạm ngưng", "Paused")}</option>
              </select>
            </div>
          </div>

          {/* Mô tả */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {tr("Mô tả ngắn", "Short Description")}
            </label>
            <textarea
              rows={2}
              disabled={isSubmitting}
              placeholder={tr(
                "Ghi chú mục đích hoặc nội dung của Workspace...",
                "Notes on the purpose or content of the Workspace..."
              )}
              {...register("description")}
              className="w-full rounded-xl border border-input bg-muted/40 p-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background resize-none"
            />
            {errors.description && (
              <p className="text-[11px] font-medium text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Tích hợp chọn thành viên ngay khi tạo Workspace */}
          <div className="rounded-2xl border border-border/70 bg-muted/20 p-3.5">
            <WorkspaceMemberPicker
              selectedMembers={selectedMembers}
              onChangeSelectedMembers={setSelectedMembers}
              disabled={isSubmitting}
              label={tr(
                "Thêm thành viên ngay (tuỳ chọn)",
                "Add initial members (optional)"
              )}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {tr("Hủy", "Cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-3.5 animate-spin" />
                  {tr("Đang tạo...", "Creating...")}
                </>
              ) : selectedMembers.length > 0 ? (
                `${tr("Tạo Workspace & Thêm", "Create & Add")} (${selectedMembers.length})`
              ) : (
                tr("Tạo Workspace", "Create Workspace")
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
