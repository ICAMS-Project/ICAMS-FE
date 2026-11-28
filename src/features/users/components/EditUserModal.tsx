import { useEffect, useMemo, useState } from "react";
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
import { Avatar, AvatarFallback } from "@/shared/components/ui/avatar";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Loader2,
  Mail,
  Phone,
  Shield,
  User as UserIcon,
} from "lucide-react";
import { updateUserSchema, type UpdateUserFormData } from "../schema";
import { useUpdateUser } from "../hooks";
import { useRoles } from "@/features/roles/hooks";
import type { EditUserModalProps, User } from "../types";
import { getRoleDisplayName } from "@/shared/utils/role";
import { useTranslation } from "@/shared/i18n";

const resolveUserRoleId = (
  user: User,
  roles: Array<{ id: string | number; name?: string }>
): string => {
  if (typeof user.role === "object" && user.role && "id" in user.role) {
    return String((user.role as { id: string | number }).id);
  }
  const userWithRoleId = user as User & { roleId?: string | number };
  if (userWithRoleId.roleId) {
    return String(userWithRoleId.roleId);
  }
  if (typeof user.role === "string" && user.role.trim()) {
    const normalized = user.role.trim().toLowerCase();
    const matched = roles.find(
      (r) => (r.name || "").trim().toLowerCase() === normalized
    );
    if (matched) return String(matched.id);
  }
  return "";
};

export function EditUserModal({
  user,
  open,
  onOpenChange,
}: EditUserModalProps) {
  const { tr, isEnglish } = useTranslation();
  const [pendingSubmitData, setPendingSubmitData] =
    useState<UpdateUserFormData | null>(null);
  const { data: rolesData, isLoading: isLoadingRoles } = useRoles();
  const roles = useMemo(
    () => (Array.isArray(rolesData) ? rolesData.filter(Boolean) : []),
    [rolesData]
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<UpdateUserFormData>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phoneNumber: "",
      roleId: "",
    },
  });

  const selectedRoleId = watch("roleId");
  const watchedName = watch("fullName");
  const watchedEmail = watch("email");

  useEffect(() => {
    if (user && open) {
      reset({
        fullName: user.fullName || "",
        email: user.email || "",
        phoneNumber: user.phoneNumber || user.phone || "",
        roleId: resolveUserRoleId(user, roles),
      });
    }
  }, [user, open, roles, reset]);

  const updateMutation = useUpdateUser({
    onSuccess: () => {
      setPendingSubmitData(null);
      onOpenChange(false);
    },
  });

  const initialRoleId = useMemo(
    () => (user ? resolveUserRoleId(user, roles) : ""),
    [user, roles]
  );

  const submitUpdate = (data: UpdateUserFormData) => {
    if (!user) return;
    updateMutation.mutate({
      id: user.id,
      data: {
        fullName: data.fullName,
        email: data.email,
        phoneNumber: data.phoneNumber?.trim() || undefined,
        ...(data.roleId ? { roleId: data.roleId } : {}),
      },
    });
  };

  const onSubmit = (data: UpdateUserFormData) => {
    if (!user) return;
    if (data.roleId && data.roleId !== initialRoleId) {
      setPendingSubmitData(data);
      return;
    }
    submitUpdate(data);
  };

  const oldRoleName = useMemo(() => {
    const found = roles.find((r) => String(r.id) === initialRoleId);
    if (found?.name) return getRoleDisplayName(found.name, isEnglish);
    if (typeof user?.role === "string" && user.role) {
      return getRoleDisplayName(user.role, isEnglish);
    }
    if (typeof user?.role === "object" && user.role?.name) {
      return getRoleDisplayName(user.role.name, isEnglish);
    }
    return tr("Chưa có", "None");
  }, [roles, initialRoleId, user, isEnglish, tr]);

  const newRoleName = useMemo(() => {
    if (!pendingSubmitData?.roleId) return "";
    const found = roles.find((r) => String(r.id) === pendingSubmitData.roleId);
    return found?.name ? getRoleDisplayName(found.name, isEnglish) : "";
  }, [roles, pendingSubmitData, isEnglish]);

  const getInitial = (name?: string, email?: string) => {
    if (name && name.trim().length > 0) return name.trim().charAt(0).toUpperCase();
    if (email && email.trim().length > 0) return email.trim().charAt(0).toUpperCase();
    return "U";
  };

  const statusNormalized = (user?.isActive || "").toLowerCase();
  const statusBadge =
    statusNormalized === "active"
      ? {
          label: tr("Hoạt động", "Active"),
          cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
        }
      : statusNormalized === "locked"
      ? {
          label: tr("Đã khóa", "Locked"),
          cls: "bg-destructive/10 text-destructive border-destructive/25",
        }
      : {
          label: tr("Chưa kích hoạt", "Inactive"),
          cls: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
        };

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
                {tr("Cập nhật thông tin người dùng", "Update User Information")}
              </div>
              <DialogDescription className="text-xs font-normal text-muted-foreground mt-0.5">
                {tr(
                  "Chỉnh sửa thông tin tài khoản và phân quyền truy cập.",
                  "Edit account details and access role."
                )}
              </DialogDescription>
            </div>
          </DialogTitle>
        </DialogHeader>

        {/* User Preview Card */}
        {user && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-muted/25 px-3.5 py-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar className="size-10 border border-primary/20 shrink-0">
                <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm">
                  {getInitial(watchedName || user.fullName, watchedEmail || user.email)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground truncate">
                  {watchedName || user.fullName || tr("Chưa cập nhật tên", "Unnamed")}
                </p>
                <p className="text-[11px] text-muted-foreground font-mono truncate">
                  {watchedEmail || user.email}
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusBadge.cls}`}
            >
              {statusBadge.label}
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Họ và tên */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {tr("Họ và tên", "Full Name")}{" "}
              <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                type="text"
                placeholder={tr("VD: Nguyễn Văn A", "E.g., John Doe")}
                {...register("fullName")}
                className="h-10 w-full rounded-xl border border-input bg-muted/30 pl-9 pr-3 text-xs outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 focus:bg-background"
              />
            </div>
            {errors.fullName && (
              <p className="text-[11px] font-medium text-destructive">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Email <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  type="email"
                  placeholder="name@example.com"
                  {...register("email")}
                  className="h-10 w-full rounded-xl border border-input bg-muted/30 pl-9 pr-3 text-xs outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 focus:bg-background"
                />
              </div>
              {errors.email && (
                <p className="text-[11px] font-medium text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Số điện thoại */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {tr("Số điện thoại", "Phone Number")}
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  type="tel"
                  placeholder={tr("VD: 0987654321", "E.g., 0987654321")}
                  {...register("phoneNumber")}
                  className="h-10 w-full rounded-xl border border-input bg-muted/30 pl-9 pr-3 text-xs font-mono outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 focus:bg-background"
                />
              </div>
              {errors.phoneNumber && (
                <p className="text-[11px] font-medium text-destructive">
                  {errors.phoneNumber.message}
                </p>
              )}
            </div>
          </div>

          {/* Vai trò tài khoản */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Shield className="size-3.5 text-primary" />
              {tr("Vai trò tài khoản", "Account Role")}
            </label>

            {isLoadingRoles ? (
              <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/20 p-3 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin text-primary" />
                <span>{tr("Đang tải danh sách vai trò...", "Loading roles...")}</span>
              </div>
            ) : roles.length > 0 && roles.length <= 4 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {roles.map((role) => {
                  const rid = String(role.id);
                  const isSelected = selectedRoleId === rid;
                  return (
                    <button
                      key={rid}
                      type="button"
                      disabled={updateMutation.isPending}
                      onClick={() =>
                        setValue("roleId", rid, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      className={`text-left rounded-xl border p-3 transition-all cursor-pointer ${
                        isSelected
                          ? "border-primary bg-primary/8 ring-1 ring-primary/25"
                          : "border-border bg-card hover:bg-muted/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-foreground">
                          {getRoleDisplayName(role.name, isEnglish)}
                        </span>
                        {isSelected ? (
                          <CheckCircle2 className="size-4 text-primary shrink-0" />
                        ) : (
                          <span className="size-4 rounded-full border-2 border-border shrink-0" />
                        )}
                      </div>
                      <p className="text-[10px] font-mono text-muted-foreground mt-0.5">
                        {role.name}
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <select
                {...register("roleId")}
                disabled={isLoadingRoles || updateMutation.isPending}
                className="h-10 w-full rounded-xl border border-input bg-card px-3 text-xs outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60"
              >
                <option value="">
                  {tr("-- Chọn vai trò --", "-- Select role --")}
                </option>
                {roles.map((role) => (
                  <option key={role.id} value={String(role.id)}>
                    {getRoleDisplayName(role.name, isEnglish)} ({role.name})
                  </option>
                ))}
              </select>
            )}

            {errors.roleId && (
              <p className="text-[11px] font-medium text-destructive">
                {errors.roleId.message}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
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
              disabled={updateMutation.isPending || !isDirty}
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

      {/* Popup xác nhận đổi quyền tài khoản */}
      <Dialog
        open={Boolean(pendingSubmitData)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !updateMutation.isPending) {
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
              {tr("Xác nhận đổi quyền tài khoản", "Confirm Role Change")}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground pt-1">
              {tr(
                "Bạn có chắc chắn muốn thay đổi vai trò hệ thống của tài khoản",
                "Are you sure you want to change the system role for"
              )}{" "}
              <span className="font-semibold text-foreground">
                {user?.fullName || user?.email}
              </span>
              ?
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-center gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3 text-xs">
            <span className="rounded-full border border-border bg-background px-3 py-1 font-semibold text-muted-foreground">
              {oldRoleName}
            </span>
            <ArrowRight className="size-4 text-muted-foreground shrink-0" />
            <span className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-bold text-primary">
              {newRoleName}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={updateMutation.isPending}
              onClick={() => setPendingSubmitData(null)}
            >
              {tr("Quay lại", "Back")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={updateMutation.isPending}
              onClick={() => {
                if (pendingSubmitData) submitUpdate(pendingSubmitData);
              }}
              className="shadow-sm"
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 size-3.5 animate-spin" />
                  {tr("Đang cập nhật...", "Updating...")}
                </>
              ) : (
                tr("Xác nhận đổi quyền", "Confirm Role Change")
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
