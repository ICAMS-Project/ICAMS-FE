import {
  Clock,
  RefreshCw,
  CheckCircle2,
  XCircle,
  CheckCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/shared/i18n";
import type { RequestRevisionStatus } from "../types";

interface RevisionStatusBadgeProps {
  status?: RequestRevisionStatus;
  className?: string;
  showIcon?: boolean;
}

const statusConfig: Record<
  string,
  { labelVi: string; labelEn: string; className: string; icon: typeof Clock }
> = {
  pending: {
    labelVi: "Chờ xử lý",
    labelEn: "Pending",
    className:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    icon: Clock,
  },
  in_progress: {
    labelVi: "Đang xử lý",
    labelEn: "In Progress",
    className:
      "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    icon: RefreshCw,
  },
  ok: {
    labelVi: "Host đã duyệt",
    labelEn: "Host Approved",
    className:
      "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
    icon: CheckCircle2,
  },
  waitting: {
    labelVi: "Đang chờ Manager duyệt",
    labelEn: "Waiting for Manager",
    className:
      "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    icon: Clock,
  },
  approved: {
    labelVi: "Hoàn thành",
    labelEn: "Completed",
    className:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    icon: CheckCircle2,
  },
  completed: {
    labelVi: "Hoàn thành",
    labelEn: "Completed",
    className:
      "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20",
    icon: CheckCheck,
  },
  yes: {
    labelVi: "Hoàn thành",
    labelEn: "Completed",
    className:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    icon: CheckCircle2,
  },
  rejected: {
    labelVi: "Từ chối",
    labelEn: "Rejected",
    className:
      "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
    icon: XCircle,
  },
  no: {
    labelVi: "Từ chối",
    labelEn: "Rejected",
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
  const { tr } = useTranslation();
  const normStatus = (status || "pending").toLowerCase();
  const resolvedKey =
    normStatus === "approved" || normStatus === "yes" || normStatus === "completed"
      ? normStatus
      : normStatus === "no" || normStatus === "rejected"
      ? normStatus
      : normStatus === "waitting" || normStatus === "waiting"
      ? "waitting"
      : normStatus === "ok"
      ? "ok"
      : "pending";
  const config = statusConfig[resolvedKey];
  const label = tr(config.labelVi, config.labelEn);
  const badgeClass = config.className;
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shadow-2xs whitespace-nowrap",
        badgeClass,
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
      <span>{label}</span>
    </span>
  );
}
