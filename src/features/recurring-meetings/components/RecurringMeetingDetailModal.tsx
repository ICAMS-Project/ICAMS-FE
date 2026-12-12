import { useMemo } from "react";
import {
  Calendar,
  CalendarClock,
  Clock,
  Edit3,
  Folder,
  Power,
  Repeat,
  Trash2,
  User as UserIcon,
  Users,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import { getMeetingRoleDisplayName } from "@/shared/utils/role";
import { useUsers } from "@/features/users/hooks";
import { useWorkspaceDetail } from "@/features/workspaces/hooks";
import { useRecurringMeetingDetail } from "../hooks";
import type { RecurringMeeting } from "../types";
import { formatRecurringRule } from "./RecurringMeetingTable";

interface RecurringMeetingDetailModalProps {
  schedule: RecurringMeeting | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (schedule: RecurringMeeting) => void;
  onToggleActive: (schedule: RecurringMeeting) => void;
  onDelete: (schedule: RecurringMeeting) => void;
}

export function RecurringMeetingDetailModal({
  schedule,
  open,
  onOpenChange,
  onEdit,
  onToggleActive,
  onDelete,
}: RecurringMeetingDetailModalProps) {
  const { tr, language, isEnglish } = useTranslation();
  const { data: liveDetail, isLoading } = useRecurringMeetingDetail(schedule?.id, {
    enabled: open && Boolean(schedule?.id),
  });

  const detail = liveDetail || schedule;
  const { data: usersData } = useUsers({ page: 1, limit: 1000 });
  const { data: wsDetail } = useWorkspaceDetail(detail?.workspaceId || "");

  const userNameMap = useMemo(() => {
    const map = new Map<string, string>();
    const addEntry = (id?: string, fullName?: string | null, email?: string | null) => {
      if (!id) return;
      const label = (fullName || "").trim() || (email || "").trim();
      if (label && !map.has(String(id))) {
        map.set(String(id), label);
      }
    };

    if (detail?.creator) {
      addEntry(detail.creator.id, detail.creator.fullName, detail.creator.email);
    }
    (wsDetail?.workspaceUsers || []).forEach((wu) => {
      addEntry(wu.userId || wu.user?.id, wu.user?.fullName, wu.user?.email);
    });
    const rawUsers = Array.isArray(usersData)
      ? usersData
      : (usersData as { data?: Array<{ id: string; fullName?: string; email?: string }> } | undefined)?.data || [];
    rawUsers.forEach((u) => addEntry(u.id, u.fullName, u.email));
    return map;
  }, [detail, wsDetail, usersData]);

  if (!detail) return null;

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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 text-lg">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Repeat className="size-4" />
            </div>
            <span className="truncate">{detail.title}</span>
          </DialogTitle>
        </DialogHeader>

        {isLoading && !liveDetail ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            {tr("Đang tải chi tiết lịch họp...", "Loading schedule details...")}
          </div>
        ) : (
          <div className="space-y-4 text-sm">
            {detail.description && (
              <p className="text-xs text-muted-foreground leading-relaxed bg-muted/30 rounded-xl p-3 border border-border/60">
                {detail.description}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-border/70 p-3 space-y-1">
                <div className="text-muted-foreground flex items-center gap-1.5">
                  <Folder className="size-3.5 text-primary" />
                  <span>{tr("Không gian làm việc", "Workspace")}</span>
                </div>
                <div className="font-semibold text-foreground">
                  {detail.workspace?.name || detail.workspaceId}
                </div>
              </div>

              <div className="rounded-xl border border-border/70 p-3 space-y-1">
                <div className="text-muted-foreground flex items-center gap-1.5">
                  <Repeat className="size-3.5 text-primary" />
                  <span>{tr("Chu kỳ lặp", "Recurrence")}</span>
                </div>
                <div className="font-semibold text-foreground">
                  {formatRecurringRule(detail, tr, isEnglish)}
                </div>
              </div>

              <div className="rounded-xl border border-border/70 p-3 space-y-1">
                <div className="text-muted-foreground flex items-center gap-1.5">
                  <Clock className="size-3.5 text-primary" />
                  <span>{tr("Giờ bắt đầu & Thời lượng", "Time & Duration")}</span>
                </div>
                <div className="font-semibold text-foreground">
                  {(detail.startTime || "09:00").slice(0, 5)}
                  {detail.durationMinutes
                    ? ` • ${detail.durationMinutes} ${tr("phút", "minutes")}`
                    : ""}
                </div>
              </div>

              <div className="rounded-xl border border-border/70 p-3 space-y-1">
                <div className="text-muted-foreground flex items-center gap-1.5">
                  <CalendarClock className="size-3.5 text-primary" />
                  <span>{tr("Lần chạy tiếp theo", "Next Run")}</span>
                </div>
                <div className="font-semibold text-foreground">
                  {formatDateTime(detail.nextRunAt)}
                </div>
              </div>

              <div className="rounded-xl border border-border/70 p-3 space-y-1">
                <div className="text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="size-3.5 text-primary" />
                  <span>{tr("Thời gian hiệu lực", "Effective Range")}</span>
                </div>
                <div className="font-semibold text-foreground">
                  {detail.startDate || "—"} → {detail.endDate || tr("Không giới hạn", "No end")}
                </div>
              </div>

              <div className="rounded-xl border border-border/70 p-3 space-y-1">
                <div className="text-muted-foreground flex items-center gap-1.5">
                  <UserIcon className="size-3.5 text-primary" />
                  <span>{tr("Người tạo", "Creator")}</span>
                </div>
                <div className="font-semibold text-foreground">
                  {detail.creator?.fullName || detail.creator?.email || "—"}
                </div>
              </div>
            </div>

            {/* Default Members */}
            <div className="rounded-xl border border-border/70 p-3 space-y-2">
              <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Users className="size-3.5 text-primary" />
                <span>
                  {tr("Thành viên mặc định", "Default Members")} (
                  {(detail.defaultMembers || []).length})
                </span>
              </div>
              {(detail.defaultMembers || []).length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  {tr("Chưa cấu hình thành viên mặc định.", "No default members configured.")}
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {(detail.defaultMembers || []).map((m, idx) => {
                    const mAny = m as {
                      user?: { fullName?: string; email?: string };
                      fullName?: string;
                      email?: string;
                    };
                    const memberName =
                      mAny.user?.fullName ||
                      mAny.fullName ||
                      mAny.user?.email ||
                      mAny.email ||
                      userNameMap.get(String(m.userId)) ||
                      `${m.userId.slice(0, 8)}…`;

                    return (
                      <span
                        key={`${m.userId}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs text-foreground"
                      >
                        <span className="font-medium">{memberName}</span>
                        <span className="text-primary font-semibold">
                          {getMeetingRoleDisplayName(m.meetingRole)}
                        </span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-border/60">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 text-xs rounded-xl gap-1.5 cursor-pointer"
                onClick={() => {
                  onOpenChange(false);
                  onToggleActive(detail);
                }}
              >
                <Power className="size-3.5" />
                {detail.isActive
                  ? tr("Tạm tắt", "Pause")
                  : tr("Kích hoạt", "Activate")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 text-xs rounded-xl gap-1.5 cursor-pointer"
                onClick={() => {
                  onOpenChange(false);
                  onEdit(detail);
                }}
              >
                <Edit3 className="size-3.5" />
                {tr("Chỉnh sửa", "Edit")}
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="h-9 text-xs rounded-xl gap-1.5 cursor-pointer"
                onClick={() => {
                  onOpenChange(false);
                  onDelete(detail);
                }}
              >
                <Trash2 className="size-3.5" />
                {tr("Xóa", "Delete")}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
