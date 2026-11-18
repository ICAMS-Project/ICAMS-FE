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
import { FolderPlus, Loader2 } from "lucide-react";
import {
  createWorkspaceSchema,
  MAX_WORKSPACE_NAME_LENGTH,
  type WorkspaceFormData,
} from "../schema";
import { useCreateWorkspace } from "../hooks";
import { useTranslation } from "@/shared/i18n";

interface CreateWorkspaceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateWorkspaceModal({
  open,
  onOpenChange,
}: CreateWorkspaceModalProps) {
  const { tr } = useTranslation();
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

  const createMutation = useCreateWorkspace({
    onSuccess: () => {
      reset();
      onOpenChange(false);
    },
  });

  const onSubmit = (data: WorkspaceFormData) => {
    createMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
              <FolderPlus className="size-4" />
            </div>
            {tr("Tạo Không gian làm việc mới", "Create New Workspace")}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {tr(
              "Tạo không gian làm việc (Workspace) để quản lý thành viên và các phiên họp.",
              "Create a workspace to manage members and meeting sessions."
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
              maxLength={MAX_WORKSPACE_NAME_LENGTH}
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
              {tr("Trạng thái ban đầu", "Initial Status")}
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
              disabled={createMutation.isPending}
            >
              {tr("Hủy", "Cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={createMutation.isPending}
              className="shadow-sm"
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 size-3.5 animate-spin" />
                  {tr("Đang tạo...", "Creating...")}
                </>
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
