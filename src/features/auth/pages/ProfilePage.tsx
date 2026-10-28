import { useState } from "react";
import {
  User,
  Mail,
  Calendar,
  Shield,
  KeyRound,
  CheckCircle2,
  Copy,
  Check,
  Clock,
  Loader2,
  Edit3,
} from "lucide-react";
import { useGetMeQuery } from "../hooks/useAuthQuery";
import { useAuthStore } from "../store";
import { ChangePasswordForm } from "../components/ChangePasswordForm";
import { EditProfileModal } from "../components/EditProfileModal";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar";
import { Button } from "@/shared/components/ui/button";
import { toast } from "sonner";

export default function ProfilePage() {
  const { data: user, isLoading } = useGetMeQuery();
  const storeUser = useAuthStore((state) => state.user);
  const currentUser = user || storeUser;
  const [copied, setCopied] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  if (isLoading && !currentUser) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  const copyId = () => {
    if (!currentUser?.id) return;
    navigator.clipboard.writeText(currentUser.id);
    setCopied(true);
    toast.success("Đã sao chép User ID vào clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const roleName =
    typeof currentUser?.role === "object"
      ? currentUser.role.name
      : (currentUser?.role || "Thành viên");

  const initials = currentUser?.fullName
    ? currentUser.fullName
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .slice(-2)
        .join("")
        .toUpperCase()
    : currentUser?.email
      ? currentUser.email.charAt(0).toUpperCase()
      : "U";

  const formatDate = (dateString?: string) => {
    if (!dateString) return "Chưa cập nhật";
    try {
      return new Date(dateString).toLocaleDateString("vi-VN", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  return (
    <div className="container max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8 animate-in fade-in-50 duration-300">
      {/* HEADER BANNER */}
      <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-r from-card/80 via-card to-card/60 p-6 sm:p-8 shadow-sm backdrop-blur-sm">
        <div className="absolute right-0 top-0 -mr-16 -mt-16 size-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <Avatar className="size-20 sm:size-24 rounded-2xl ring-4 ring-background shadow-md">
            <AvatarImage src="" alt={currentUser?.fullName || "Avatar"} />
            <AvatarFallback className="bg-primary/10 text-primary text-2xl font-bold rounded-2xl">
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-foreground truncate">
                {currentUser?.fullName || currentUser?.email || "Người dùng"}
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <CheckCircle2 className="size-3.5" />
                {currentUser?.isActive === "active" ? "Đang hoạt động" : "Đã kích hoạt"}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary uppercase tracking-wider border border-primary/20">
                <Shield className="size-3" />
                {roleName}
              </span>
            </div>

            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Mail className="size-3.5" />
              {currentUser?.email}
            </p>

            {currentUser?.id && (
              <div className="pt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-mono bg-muted/50 px-2 py-0.5 rounded border border-border/50">
                  ID: {currentUser.id}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-6 text-muted-foreground hover:text-foreground"
                  onClick={copyId}
                  title="Sao chép ID"
                >
                  {copied ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditModalOpen(true)}
                  className="h-6 gap-1 px-2 text-[11px] rounded-lg ml-auto sm:ml-0"
                >
                  <Edit3 className="size-3 text-primary" />
                  Sửa hồ sơ
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CONTENT GRID: 2 COLUMNS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* COLUMN 1: THÔNG TIN TÀI KHOẢN (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-3xl border border-border/60 bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-2 border-b border-border/40">
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <User className="size-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">Thông tin cá nhân</h2>
                  <p className="text-xs text-muted-foreground">Chi tiết hồ sơ tài khoản</p>
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditModalOpen(true)}
                className="h-8 gap-1.5 rounded-xl text-xs hover:border-primary/50 hover:bg-primary/5 transition-all shadow-sm"
              >
                <Edit3 className="size-3.5 text-primary" />
                Chỉnh sửa
              </Button>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex flex-col space-y-1">
                <span className="text-xs font-medium text-muted-foreground">Họ và tên</span>
                <span className="font-medium text-foreground">
                  {currentUser?.fullName || "Chưa cập nhật"}
                </span>
              </div>

              <div className="flex flex-col space-y-1">
                <span className="text-xs font-medium text-muted-foreground">Email đăng nhập</span>
                <span className="font-medium text-foreground">{currentUser?.email}</span>
              </div>

              <div className="flex flex-col space-y-1">
                <span className="text-xs font-medium text-muted-foreground">Số điện thoại</span>
                <span className="font-medium text-foreground">
                  {currentUser?.phoneNumber || "Chưa cập nhật"}
                </span>
              </div>

              <div className="flex flex-col space-y-1">
                <span className="text-xs font-medium text-muted-foreground">Vai trò trong hệ thống</span>
                <span className="font-medium text-foreground capitalize">{roleName}</span>
              </div>

              <div className="pt-2 border-t border-border/40 space-y-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Calendar className="size-3.5" />
                  <span>Ngày tạo:</span>
                  <span className="font-medium text-foreground">
                    {formatDate(currentUser?.createdAt)}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="size-3.5" />
                  <span>Cập nhật lần cuối:</span>
                  <span className="font-medium text-foreground">
                    {formatDate(currentUser?.updatedAt)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* COLUMN 2: ĐỔI MẬT KHẨU (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl border border-border/60 bg-card p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5 pb-2 border-b border-border/40">
              <div className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <KeyRound className="size-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">Đổi mật khẩu tài khoản</h2>
                <p className="text-xs text-muted-foreground">
                  Cập nhật mật khẩu định kỳ để nâng cao tính an toàn cho tài khoản
                </p>
              </div>
            </div>

            <div className="pt-1">
              <ChangePasswordForm />
            </div>
          </div>
        </div>
      </div>

      {/* MODAL CẬP NHẬT THÔNG TIN CÁ NHÂN */}
      <EditProfileModal
        open={isEditModalOpen}
        onOpenChange={setIsEditModalOpen}
        currentUser={currentUser}
      />
    </div>
  );
}
