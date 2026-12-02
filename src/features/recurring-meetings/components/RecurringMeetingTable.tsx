import {
  CalendarClock,
  Clock,
  Edit3,
  Eye,
  Folder,
  Power,
  Repeat,
  Trash2,
  Users,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import type { RecurringMeeting } from "../types";

interface RecurringMeetingTableProps {
  schedules: RecurringMeeting[];
  togglingId?: string | null;
  onView: (schedule: RecurringMeeting) => void;
  onEdit: (schedule: RecurringMeeting) => void;
  onToggleActive: (schedule: RecurringMeeting) => void;
  onDelete: (schedule: RecurringMeeting) => void;
}

const WEEKDAY_LABELS_VI: Record<number, string> = {
  0: "CN",
  1: "T2",
  2: "T3",
  3: "T4",
  4: "T5",
  5: "T6",
  6: "T7",
};

const WEEKDAY_LABELS_EN: Record<number, string> = {
  0: "Sun",
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
};

export function formatRecurringRule(
  schedule: RecurringMeeting,
  tr: (vi: string, en: string) => string,
  isEnglish: boolean
): string {
  const freq = (schedule.frequency || "monthly").toLowerCase();
  const interval = schedule.interval || 1;

  if (freq === "daily") {
    return interval === 1
      ? tr("Hàng ngày", "Daily")
      : tr(`Mỗi ${interval} ngày`, `Every ${interval} days`);
  }

  if (freq === "weekly") {
    const labels = isEnglish ? WEEKDAY_LABELS_EN : WEEKDAY_LABELS_VI;
    const days = (schedule.daysOfWeek || [])
      .map((d) => labels[d] ?? String(d))
      .join(", ");
    const base =
      interval === 1
        ? tr("Hàng tuần", "Weekly")
        : tr(`Mỗi ${interval} tuần`, `Every ${interval} weeks`);
    return days ? `${base} (${days})` : base;
  }

  const base =
    interval === 1
      ? tr("Hàng tháng", "Monthly")
      : tr(`Mỗi ${interval} tháng`, `Every ${interval} months`);
  return schedule.dayOfMonth
    ? `${base} (${tr(`Ngày ${schedule.dayOfMonth}`, `Day ${schedule.dayOfMonth}`)})`
    : base;
}

export function RecurringMeetingTable({
  schedules,
  togglingId,
  onView,
  onEdit,
  onToggleActive,
  onDelete,
}: RecurringMeetingTableProps) {
  const { tr, language, isEnglish } = useTranslation();

  const formatDateTime = (dateStr?: string | null) => {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleString(language === "vi" ? "vi-VN" : "en-US", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatTime = (timeStr?: string | null) => {
    if (!timeStr) return "09:00";
    return timeStr.slice(0, 5);
  };

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-3.5">{tr("Lịch họp định kỳ", "Schedule")}</th>
              <th className="px-4 py-3.5">{tr("Không gian làm việc", "Workspace")}</th>
              <th className="px-4 py-3.5">{tr("Chu kỳ & Giờ", "Recurrence")}</th>
              <th className="px-4 py-3.5">{tr("Lần chạy tiếp theo", "Next Run")}</th>
              <th className="px-4 py-3.5">{tr("Thành viên", "Members")}</th>
              <th className="px-4 py-3.5">{tr("Trạng thái", "Status")}</th>
              <th className="px-4 py-3.5 text-right">{tr("Thao tác", "Actions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {schedules.map((schedule) => {
              const isToggling = togglingId === schedule.id;
              const memberCount = (schedule.defaultMembers || []).length;

              return (
                <tr
                  key={schedule.id}
                  onClick={() => onView(schedule)}
                  className="hover:bg-muted/25 transition-colors cursor-pointer"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3 min-w-[200px]">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Repeat className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div
                          className="font-semibold text-foreground truncate max-w-[240px]"
                          title={schedule.title}
                        >
                          {schedule.title}
                        </div>
                        {schedule.description && (
                          <div className="text-xs text-muted-foreground truncate max-w-[240px]">
                            {schedule.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap text-muted-foreground">
                    <div className="inline-flex items-center gap-1.5">
                      <Folder className="size-3.5 text-primary" />
                      <span className="truncate max-w-[160px]">
                        {schedule.workspace?.name || "—"}
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="text-xs font-medium text-foreground">
                      {formatRecurringRule(schedule, tr, isEnglish)}
                    </div>
                    <div className="text-[11px] text-muted-foreground inline-flex items-center gap-1.5 mt-0.5">
                      <Clock className="size-3" />
                      <span>
                        {formatTime(schedule.startTime)}
                        {schedule.durationMinutes
                          ? ` • ${schedule.durationMinutes} ${tr("phút", "min")}`
                          : ""}
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground">
                    <div className="inline-flex items-center gap-1.5">
                      <CalendarClock className="size-3.5" />
                      <span>{formatDateTime(schedule.nextRunAt)}</span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground">
                    <div className="inline-flex items-center gap-1.5">
                      <Users className="size-3.5" />
                      <span>{memberCount}</span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium border ${
                        schedule.isActive
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                          : "bg-muted text-muted-foreground border-border"
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${
                          schedule.isActive ? "bg-emerald-500" : "bg-muted-foreground"
                        }`}
                      />
                      {schedule.isActive
                        ? tr("Đang bật", "Active")
                        : tr("Tạm tắt", "Paused")}
                    </span>
                  </td>

                  <td
                    className="px-4 py-3.5 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 cursor-pointer"
                        title={tr("Xem chi tiết", "View details")}
                        onClick={() => onView(schedule)}
                      >
                        <Eye className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 cursor-pointer"
                        title={tr("Chỉnh sửa", "Edit")}
                        onClick={() => onEdit(schedule)}
                      >
                        <Edit3 className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={isToggling}
                        className={`size-8 cursor-pointer ${
                          schedule.isActive
                            ? "text-amber-600 hover:text-amber-700"
                            : "text-emerald-600 hover:text-emerald-700"
                        }`}
                        title={
                          schedule.isActive
                            ? tr("Tạm tắt lịch", "Pause schedule")
                            : tr("Bật lại lịch", "Activate schedule")
                        }
                        onClick={() => onToggleActive(schedule)}
                      >
                        <Power className={`size-3.5 ${isToggling ? "animate-spin" : ""}`} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 text-destructive hover:text-destructive cursor-pointer"
                        title={tr("Xóa lịch", "Delete schedule")}
                        onClick={() => onDelete(schedule)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
