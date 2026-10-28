import { AlertTriangle } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/shared/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/shared/i18n";

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "destructive";
  onConfirm: () => void;
  onCancel: () => void;
  isPending?: boolean;
}

export function ConfirmationModal({
  isOpen,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant = "default",
  onConfirm,
  onCancel,
  isPending,
}: ConfirmationModalProps) {
  const { t } = useTranslation();
  const displayConfirmLabel = confirmLabel || t("common.confirm");
  const displayCancelLabel = cancelLabel || t("common.cancel");
  const handleOpenChange = (open: boolean) => {
    if (!open && !isPending) {
      onCancel();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md sm:rounded-3xl p-6 pt-8 text-center animate-in zoom-in-95 duration-200">
        <div className={cn(
          "mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full",
          variant === "destructive" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"
        )}>
          <AlertTriangle className="h-7 w-7" />
        </div>

        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight text-center">{title}</DialogTitle>
          <DialogDescription className="mt-2 text-sm text-muted-foreground text-center">
            {description}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mt-8 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button
            variant="outline"
            className="rounded-full px-6 sm:order-1"
            onClick={onCancel}
            disabled={isPending}
          >
            {displayCancelLabel}
          </Button>
          <Button
            variant={variant === "destructive" ? "destructive" : "default"}
            className="rounded-full px-8 shadow-sm sm:order-2"
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? t("common.processing") : displayConfirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
