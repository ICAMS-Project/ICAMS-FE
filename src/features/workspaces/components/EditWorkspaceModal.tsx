import { useEffect } from "react";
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
import { Edit3, Loader2 } from "lucide-react";
import { updateWorkspaceSchema, type UpdateWorkspaceFormData } from "../schema";
import { useUpdateWorkspace } from "../hooks";
import type { Workspace } from "../types";
import { useTranslation } from "@/shared/i18n";

interface EditWorkspaceModalProps {
  workspace: Workspace | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditWorkspaceModal({
  workspace,
  open,
  onOpenChange,
}: EditWorkspaceModalProps) {
  const { tr } = useTranslation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateWorkspaceFormData>({
    resolver: zodResolver(updateWorkspaceSchema),
    defaultValues: {
      name: "",
      description: "",
      isActive: "active",
    },
  });

  useEffect(() => {
    if (workspace && open) {
      reset({
        name: workspace.name,
        description: workspace.description || "",
        isActive: (workspace.isActive as "active" | "inactive") || "active",
      });
    }
  }, [workspace, open, reset]);

  const updateMutation = useUpdateWorkspace({
    onSuccess: () => {
      onOpenChange(false);
    },
  });

  const onSubmit = (data: UpdateWorkspaceFormData) => {
    if (!workspace) return;
    updateMutation.mutate({
      id: workspace.id,
      data,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
              <Edit3 className="size-4" />
            </div>
            {tr("Chỉnh sửa Không gian làm việc", "Edit Workspace")}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {tr(
              "Cập nhật tên, mô tả hoặc trạng thái hoạt động của Workspace.",
              "Update the name, description, or active status of the Workspace."
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          {/* Tên Workspace */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {tr("Tên Workspace", "Workspace Name")} <span className="text-destructive">*</span>
            </label>
            <input
              type="text"
              placeholder={tr(
                "VD: Dự án AI Voice, Ban Giám đốc...",
                "E.g. AI Voice Project, Board of Directors..."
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

          {/* Mô tả */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {tr("Mô tả ngắn", "Short Description")}
            </label>
            <textarea
              rows={3}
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

          {/* Trạng thái */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {tr("Trạng thái", "Status")}
            </label>
            <select
              {...register("isActive")}
              className="h-9 w-full rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary"
            >
              <option value="active">{tr("Hoạt động (Active)", "Active")}</option>
              <option value="inactive">{tr("Tạm ngưng (Inactive)", "Paused (Inactive)")}</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={updateMutation.isPending}
            >
              {tr("Hủy", "Cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={updateMutation.isPending}
              className="shadow-sm"
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 size-3.5 animate-spin" />
                  {tr("Đang lưu...", "Saving...")}
                </>
              ) : (
                tr("Lưu thay đổi", "Save Changes")
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
