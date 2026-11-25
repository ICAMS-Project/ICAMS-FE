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
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { LifeBuoy, Loader2, Send, Clock } from "lucide-react";
import { useTranslation } from "@/shared/i18n";
import {
  createPublicTicketRoomSchema,
  type CreatePublicTicketRoomFormData,
} from "../schema";
import { useCreatePublicTicketRoom } from "../hooks";
import type { CreatePublicTicketRoomResponse } from "../types";

interface PublicSupportTicketModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (result: CreatePublicTicketRoomResponse) => void;
}

/**
 * Modal gửi yêu cầu hỗ trợ công khai (POST /ticket-rooms/public)
 * Tích hợp Honeypot chống bot và bộ đếm ngược Cooldown 429.
 */
export function PublicSupportTicketModal({
  open,
  onOpenChange,
  onSuccess,
}: PublicSupportTicketModalProps) {
  const { tr } = useTranslation();
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreatePublicTicketRoomFormData>({
    resolver: zodResolver(createPublicTicketRoomSchema),
    defaultValues: {
      title: "",
      initialMessage: "",
      fullName: "",
      email: "",
      phoneNumber: "",
      website: "",
    },
  });

  const createPublicMutation = useCreatePublicTicketRoom({
    onSuccess: (result) => {
      reset();
      onOpenChange(false);
      onSuccess?.(result);
    },
    onRateLimited: (retryAfter) => {
      setCooldownSeconds(retryAfter);
    },
  });

  const onSubmit = (data: CreatePublicTicketRoomFormData) => {
    if (cooldownSeconds > 0 || createPublicMutation.isPending) return;
    createPublicMutation.mutate({
      title: data.title,
      initialMessage: data.initialMessage,
      fullName: data.fullName || undefined,
      email: data.email || undefined,
      phoneNumber: data.phoneNumber || undefined,
      website: "",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <LifeBuoy className="size-4" />
            </div>
            <span>
              {tr("Gửi yêu cầu hỗ trợ công khai", "Public Support Request")}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            {tr(
              "Gửi câu hỏi hoặc sự cố trực tiếp tới đội ngũ System Admin ngay cả khi chưa đăng nhập.",
              "Submit a support request directly to System Admins, even without signing in."
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-1">
          {/* Honeypot chống bot: ẩn hoàn toàn khỏi người dùng */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            style={{ display: "none" }}
            {...register("website")}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">{tr("Họ và tên", "Full Name")}</Label>
              <Input
                {...register("fullName")}
                placeholder={tr("Nguyễn Văn A", "John Doe")}
                className="h-9 text-xs rounded-xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{tr("Email liên hệ", "Email")}</Label>
              <Input
                type="email"
                {...register("email")}
                placeholder="email@example.com"
                className="h-9 text-xs rounded-xl"
              />
              {errors.email && (
                <p className="text-[11px] text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">
              {tr("Số điện thoại", "Phone Number")}
            </Label>
            <Input
              {...register("phoneNumber")}
              placeholder="0901234567"
              className="h-9 text-xs rounded-xl"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">
              {tr("Tiêu đề yêu cầu", "Subject")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              {...register("title")}
              placeholder={tr(
                "Tóm tắt ngắn gọn vấn đề (5–200 ký tự)...",
                "Brief summary (5–200 chars)..."
              )}
              className="h-9 text-xs rounded-xl"
            />
            {errors.title && (
              <p className="text-[11px] text-destructive">
                {errors.title.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">
              {tr("Nội dung chi tiết", "Message")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <textarea
              {...register("initialMessage")}
              rows={4}
              placeholder={tr(
                "Mô tả chi tiết vấn đề cần hỗ trợ (tối đa 3000 ký tự, tối đa 3 URL)...",
                "Describe your issue in detail (max 3000 chars, max 3 URLs)..."
              )}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-ring"
            />
            {errors.initialMessage && (
              <p className="text-[11px] text-destructive">
                {errors.initialMessage.message}
              </p>
            )}
          </div>

          {cooldownSeconds > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-600 dark:text-amber-400">
              <Clock className="size-3.5 shrink-0" />
              <span>
                {tr(
                  `Vui lòng chờ ${cooldownSeconds}s trước khi gửi yêu cầu tiếp theo.`,
                  `Please wait ${cooldownSeconds}s before submitting another request.`
                )}
              </span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-9 rounded-xl text-xs"
            >
              {tr("Đóng", "Close")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={createPublicMutation.isPending || cooldownSeconds > 0}
              className="h-9 rounded-xl text-xs gap-1.5"
            >
              {createPublicMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Send className="size-3.5" />
              )}
              <span>
                {cooldownSeconds > 0
                  ? `${tr("Chờ", "Wait")} ${cooldownSeconds}s`
                  : tr("Gửi yêu cầu", "Submit")}
              </span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
