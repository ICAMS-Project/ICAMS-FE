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
import { Edit3, Loader2, Shield, CheckCircle2, AlertCircle } from "lucide-react";
import { updateRoleSchema, type UpdateRoleFormData } from "../schema";
import { useUpdateRole } from "../hooks";
import type { EditRoleModalProps } from "../types";
import { useTranslation } from "@/shared/i18n";

export function EditRoleModal({
  role,
  open,
  onOpenChange,
}: EditRoleModalProps) {
  const { tr } = useTranslation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateRoleFormData>({
    resolver: zodResolver(updateRoleSchema),
    defaultValues: {
      name: "",
      isActive: "active",
    },
  });

  useEffect(() => {
    if (role && open) {
      reset({
        name: role.name || "",
        isActive: (role.isActive as "active" | "inactive") || "active",
      });
    }
  }, [role, open, reset]);

  const updateMutation = useUpdateRole({
    onSuccess: () => {
      onOpenChange(false);
    },
  });

  const onSubmit = (data: UpdateRoleFormData) => {
    if (!role) return;
    updateMutation.mutate({
      id: role.id,
      data: {
        name: data.name.trim(),
        isActive: data.isActive,
      },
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
            {tr("Cập nhật vai trò", "Update Role")}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {tr("Chỉnh sửa tên vai trò hoặc trạng thái hiệu lực trong hệ thống.", "Edit role name or active status in the system.")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          {/* Tên vai trò */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Shield className="size-3.5 text-muted-foreground" />
              {tr("Tên vai trò", "Role Name")} <span className="text-destructive">*</span>
            </label>
            <input
              type="text"
              placeholder={tr("VD: manager, supervisor...", "E.g., manager, supervisor...")}
              {...register("name")}
              className="h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
            />
            {errors.name && (
              <p className="text-[11px] font-medium text-destructive flex items-center gap-1">
                <AlertCircle className="size-3" />
                {errors.name.message}
              </p>
            )}
          </div>

          {/* Trạng thái hoạt động */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-muted-foreground" />
              {tr("Trạng thái", "Status")}
            </label>
            <select
              {...register("isActive")}
              className="h-9 w-full rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-ring"
            >
              <option value="active">{tr("Đang hoạt động (active)", "Active")}</option>
              <option value="inactive">{tr("Tạm ngưng / Vô hiệu hóa (inactive)", "Disabled")}</option>
            </select>
          </div>

          {/* Role ID Metadata info */}
          {role && (
            <div className="rounded-xl border border-border bg-muted/30 p-3 space-y-1">
              <p className="text-[10px] text-muted-foreground">
                {tr("Mã định danh vai trò:", "Role ID:")}{" "}
                <span className="font-mono text-foreground font-semibold">
                  {role.id}
                </span>
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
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
