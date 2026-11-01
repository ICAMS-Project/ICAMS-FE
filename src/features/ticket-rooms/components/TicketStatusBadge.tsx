import { cn } from "@/lib/utils";
import type { TicketRoomStatus } from "../types";
import { Clock, RefreshCw, CheckCircle2, XCircle } from "lucide-react";
import { useTranslation } from "@/shared/i18n";

interface TicketStatusBadgeProps {
  status: TicketRoomStatus | string;
  className?: string;
  showIcon?: boolean;
}

export function TicketStatusBadge({
  status,
  className,
  showIcon = true,
}: TicketStatusBadgeProps) {
  const { tr } = useTranslation();
  const getStatusConfig = (st: string) => {
    switch (st?.toLowerCase()) {
      case "open":
        return {
          label: tr("Mở mới", "Open"),
          icon: Clock,
          classes:
            "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
        };
      case "in_progress":
        return {
          label: tr("Đang xử lý", "In Progress"),
          icon: RefreshCw,
          classes:
            "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
        };
      case "resolved":
        return {
          label: tr("Đã giải quyết", "Resolved"),
          icon: CheckCircle2,
          classes:
            "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
        };
      case "closed":
        return {
          label: tr("Đã đóng", "Closed"),
          icon: XCircle,
          classes:
            "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20",
        };
      default:
        return {
          label: st || tr("Chưa rõ", "Unknown"),
          icon: Clock,
          classes: "bg-muted text-muted-foreground border-border",
        };
    }
  };

  const config = getStatusConfig(status);
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-colors",
        config.classes,
        className
      )}
    >
      {showIcon && <Icon className="size-3 shrink-0" />}
      <span>{config.label}</span>
    </span>
  );
}
