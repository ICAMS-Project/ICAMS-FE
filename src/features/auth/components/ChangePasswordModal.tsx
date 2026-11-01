import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { KeyRound } from "lucide-react";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { useTranslation } from "@/shared/i18n";

interface ChangePasswordModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ChangePasswordModal({
  open,
  onOpenChange,
}: ChangePasswordModalProps) {
  const { tr } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <KeyRound className="size-4" />
            </div>
            {tr("Đổi mật khẩu tài khoản", "Change Account Password")}
          </DialogTitle>
          <DialogDescription>
            {tr("Nhập mật khẩu hiện tại và tạo mật khẩu mới để bảo vệ tài khoản của bạn.", "Enter your current password and create a new password to protect your account.")}
          </DialogDescription>
        </DialogHeader>

        <div className="py-2">
          <ChangePasswordForm
            isModal
            onSuccess={() => onOpenChange(false)}
            onCancel={() => onOpenChange(false)}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
