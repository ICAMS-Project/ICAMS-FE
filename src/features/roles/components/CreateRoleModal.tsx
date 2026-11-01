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
import { ShieldPlus, Loader2, Shield, CheckCircle2, AlertCircle } from "lucide-react";
import { createRoleSchema, type CreateRoleFormData } from "../schema";
import { useCreateRole } from "../hooks";
import type { CreateRoleModalProps } from "../types";
import { useTranslation } from "@/shared/i18n";

export function CreateRoleModal({ open, onOpenChange }: CreateRoleModalProps) {
  const { tr } = useTranslation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateRoleFormData>({
    resolver: zodResolver(createRoleSchema),
    defaultValues: {
      name: "",
      isActive: "active",
    },
  });

  const createMutation = useCreateRole({
    onSuccess: () => {
      reset();
      onOpenChange(false);
    },
  });

  const onSubmit = (data: CreateRoleFormData) => {
    createMutation.mutate({
      name: data.name.trim(),
      isActive: data.isActive,
    });
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen && !createMutation.isPending) {
      reset();
      onOpenChange(false);
    } else {
      onOpenChange(isOpen);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
              <ShieldPlus className="size-4" />
            </div>
            {tr("Tạo vai trò mới", "Create New Role")}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {tr("Thêm vai trò hệ thống mới để phân quyền người dùng trong ứng dụng.", "Add a new system role to manage user permissions in the application.")}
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
              placeholder={tr("VD: manager, supervisor, moderator...", "E.g., manager, supervisor, moderator...")}
              {...register("name")}
              className="h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
            />
            {errors.name && (
              <p className="text-[11px] font-medium text-destructive flex items-center gap-1">
                <AlertCircle className="size-3" />
                {errors.name.message}
              </p>
            )}
            <p className="text-[10px] text-muted-foreground">
              {tr("Tên vai trò nên viết thường, ngắn gọn và phản ánh đúng quyền hạn (ví dụ: customer, manager).", "Role names should be lowercase, concise, and reflect permissions (e.g., customer, manager).")}
            </p>
          </div>

          {/* Trạng thái hoạt động */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-muted-foreground" />
              {tr("Trạng thái ban đầu", "Initial Status")}
            </label>
            <select
              {...register("isActive")}
              className="h-9 w-full rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-ring"
            >
              <option value="active">{tr("Đang hoạt động (active)", "Active")}</option>
              <option value="inactive">{tr("Tạm ngưng / Vô hiệu hóa (inactive)", "Disabled")}</option>
            </select>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleOpenChange(false)}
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
                tr("Tạo vai trò", "Create Role")
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
