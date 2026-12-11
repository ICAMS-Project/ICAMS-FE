import { useEffect, useState } from "react";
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
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  FolderKanban,
  Loader2,
  PauseCircle,
} from "lucide-react";
import { updateWorkspaceSchema, type UpdateWorkspaceFormData } from "../schema";
import { useDeleteWorkspace, useUpdateWorkspace } from "../hooks";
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
  const [pendingSubmitData, setPendingSubmitData] =
    useState<UpdateWorkspaceFormData | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<UpdateWorkspaceFormData>({
    resolver: zodResolver(updateWorkspaceSchema),
    defaultValues: {
      name: "",
      description: "",
      isActive: "active",
    },
  });

  const watchedStatus = watch("isActive");
  const initialStatus =
    (workspace?.isActive as "active" | "inactive") || "active";

  useEffect(() => {
    if (workspace && open) {
      reset({
        name: workspace.name,
        description: workspace.description || "",
        isActive: (workspace.isActive as "active" | "inactive") || "active",
      });
    }
  }, [workspace, open, reset]);

  const updateMutation = useUpdateWorkspace();
  const deleteMutation = useDeleteWorkspace();
  const isSubmitting = updateMutation.isPending || deleteMutation.isPending;

  const submitUpdate = async (data: UpdateWorkspaceFormData) => {
    if (!workspace) return;
    const trimmedName = data.name.trim();
    const trimmedDesc = (data.description || "").trim();
    const infoChanged =
      trimmedName !== (workspace.name || "").trim() ||
      trimmedDesc !== (workspace.description || "").trim();
    const statusChanged = Boolean(data.isActive && data.isActive !== initialStatus);

    try {
      if (infoChanged) {
        await updateMutation.mutateAsync({
          id: workspace.id,
          data: {
            name: trimmedName,
            description: data.description,
          },
        });
      }
      if (statusChanged) {
        await deleteMutation.mutateAsync(workspace.id);
      }
      setPendingSubmitData(null);
      onOpenChange(false);
    } catch {
      // Error toast is handled by mutation hooks
    }
  };

  const onSubmit = (data: UpdateWorkspaceFormData) => {
    if (!workspace) return;
    if (data.isActive && data.isActive !== initialStatus) {
      setPendingSubmitData(data);
      return;
    }
    submitUpdate(data);
  };

  const getStatusLabel = (status?: string) =>
    status === "inactive"
      ? tr("Tạm ngưng (Inactive)", "Paused (Inactive)")
      : tr("Hoạt động (Active)", "Active");

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setPendingSubmitData(null);
          onOpenChange(nextOpen);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-lg">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
                <Edit3 className="size-4" />
              </div>
              <div>
                <div>
                  {tr("Chỉnh sửa Không gian làm việc", "Edit Workspace")}
                </div>
                <DialogDescription className="text-xs font-normal text-muted-foreground mt-0.5">
                  {tr(
                    "Cập nhật tên, mô tả hoặc trạng thái hoạt động của Workspace.",
                    "Update the name, description, or active status of the Workspace."
                  )}
                </DialogDescription>
              </div>
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
            {/* Tên Workspace */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {tr("Tên Workspace", "Workspace Name")}{" "}
                <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <FolderKanban className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder={tr(
                    "VD: Dự án AI Voice, Ban Giám đốc...",
                    "E.g. AI Voice Project, Board of Directors..."
                  )}
                  {...register("name")}
                  className="h-10 w-full rounded-xl border border-input bg-muted/30 pl-9 pr-3 text-xs outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 focus:bg-background"
                />
              </div>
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
                className="w-full rounded-xl border border-input bg-muted/30 p-3 text-xs outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 focus:bg-background resize-none"
              />
              {errors.description && (
                <p className="text-[11px] font-medium text-destructive">
                  {errors.description.message}
                </p>
              )}
            </div>

            {/* Trạng thái (Selectable Cards) */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground">
                {tr("Trạng thái hoạt động", "Workspace Status")}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={updateMutation.isPending}
                  onClick={() =>
                    setValue("isActive", "active", {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                  className={`text-left rounded-xl border p-3 transition-all cursor-pointer ${
                    watchedStatus === "active"
                      ? "border-emerald-500/60 bg-emerald-500/8 ring-1 ring-emerald-500/25"
                      : "border-border bg-card hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                      <span className="size-2 rounded-full bg-emerald-500" />
                      {tr("Hoạt động", "Active")}
                    </span>
                    {watchedStatus === "active" ? (
                      <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <span className="size-4 rounded-full border-2 border-border shrink-0" />
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1 leading-snug">
                    {tr(
                      "Thành viên truy cập & tạo cuộc họp bình thường",
                      "Members can access & create meetings"
                    )}
                  </p>
                </button>

                <button
                  type="button"
                  disabled={updateMutation.isPending}
                  onClick={() =>
                    setValue("isActive", "inactive", {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                  className={`text-left rounded-xl border p-3 transition-all cursor-pointer ${
                    watchedStatus === "inactive"
                      ? "border-amber-500/60 bg-amber-500/8 ring-1 ring-amber-500/25"
                      : "border-border bg-card hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                      <PauseCircle className="size-3.5 text-amber-500" />
                      {tr("Tạm ngưng", "Paused")}
                    </span>
                    {watchedStatus === "inactive" ? (
                      <CheckCircle2 className="size-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    ) : (
                      <span className="size-4 rounded-full border-2 border-border shrink-0" />
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1 leading-snug">
                    {tr(
                      "Tạm khóa các thao tác mới trong Workspace",
                      "Temporarily pause new activity"
                    )}
                  </p>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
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
                disabled={isSubmitting || !isDirty}
                className="shadow-sm"
              >
                {isSubmitting ? (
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

      {/* Popup xác nhận thay đổi trạng thái Workspace */}
      <Dialog
        open={Boolean(pendingSubmitData)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isSubmitting) {
            setPendingSubmitData(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-base">
              <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                <AlertTriangle className="size-4" />
              </div>
              {tr(
                "Xác nhận thay đổi trạng thái",
                "Confirm Status Change"
              )}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground pt-1">
              {tr(
                "Bạn có chắc chắn muốn thay đổi trạng thái hoạt động của Workspace",
                "Are you sure you want to change the status of workspace"
              )}{" "}
              <span className="font-semibold text-foreground">
                {workspace?.name}
              </span>
              ?
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-center gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3 text-xs">
            <span className="rounded-full border border-border bg-background px-3 py-1 font-semibold text-muted-foreground">
              {getStatusLabel(initialStatus)}
            </span>
            <ArrowRight className="size-4 text-muted-foreground shrink-0" />
            <span
              className={`rounded-full border px-3 py-1 font-bold ${
                pendingSubmitData?.isActive === "inactive"
                  ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              {getStatusLabel(pendingSubmitData?.isActive)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              onClick={() => setPendingSubmitData(null)}
            >
              {tr("Quay lại", "Back")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isSubmitting}
              onClick={() => {
                if (pendingSubmitData) submitUpdate(pendingSubmitData);
              }}
              className="shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-3.5 animate-spin" />
                  {tr("Đang cập nhật...", "Updating...")}
                </>
              ) : (
                tr("Xác nhận thay đổi", "Confirm Change")
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
