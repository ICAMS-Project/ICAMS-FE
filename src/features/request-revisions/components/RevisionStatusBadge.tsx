import {
  Clock,
  RefreshCw,
  CheckCircle2,
  XCircle,
  CheckCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { RequestRevisionStatus } from "../types";

interface RevisionStatusBadgeProps {
  status?: RequestRevisionStatus;
  className?: string;
  showIcon?: boolean;
}

const statusConfig: Record<
  string,
  { label: string; className: string; icon: typeof Clock }
> = {
  pending: {
    label: "Chờ xử lý",
    className:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    icon: Clock,
  },
  in_progress: {
    label: "Đang xử lý",
    className:
      "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    icon: RefreshCw,
  },
  approved: {
    label: "Đã duyệt",
    className:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    icon: CheckCircle2,
  },
  completed: {
    label: "Đã hoàn thành",
    className:
      "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20",
    icon: CheckCheck,
  },
  yes: {
    label: "Hoàn thành",
    className:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Từ chối",
    className:
      "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
    icon: XCircle,
  },
  no: {
    label: "Từ chối",
    className:
      "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
    icon: XCircle,
  },
};

export function RevisionStatusBadge({
  status = "pending",
  className,
  showIcon = true,
}: RevisionStatusBadgeProps) {
  const normStatus = (status || "pending").toLowerCase();
  const config = statusConfig[normStatus] || {
    label: status,
    className: "bg-muted text-muted-foreground border-border",
    icon: Clock,
  };

  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shadow-2xs whitespace-nowrap",
        config.className,
        className
      )}
    >
      {showIcon && (
        <Icon
          className={cn(
            "size-3 shrink-0",
            normStatus === "in_progress" && "animate-spin [animation-duration:3s]"
          )}
        />
      )}
      <span>{config.label}</span>
    </span>
  );
}
