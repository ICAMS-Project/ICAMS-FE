import { Trash2, Check, Calendar, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AppNotification } from "../types";
import {
  getNotificationMeta,
  formatNotificationTime,
} from "../utils/notificationMeta";
import { useTranslation } from "@/shared/i18n";

export interface NotificationItemProps {
  notification: AppNotification;
  onClick?: (notification: AppNotification) => void;
  onMarkAsRead?: (id: string) => void;
  onDelete?: (id: string) => void;
  compact?: boolean;
}

export function NotificationItem({
  notification,
  onClick,
  onMarkAsRead,
  onDelete,
  compact = false,
}: NotificationItemProps) {
  const { tr, isEnglish } = useTranslation();
  const meta = getNotificationMeta(notification.type);
  const Icon = meta.icon;
  const timeLabel = formatNotificationTime(notification.createdAt, isEnglish);
  const meetingTitle = notification.meetingInformation?.title;

  return (
    <div
      onClick={() => onClick?.(notification)}
      className={cn(
        "group relative flex items-start gap-3 transition-colors cursor-pointer text-left",
        compact ? "p-3" : "p-4 rounded-2xl border",
        !notification.isRead
          ? compact
            ? "bg-primary/[0.04] hover:bg-primary/[0.08]"
            : "bg-primary/[0.04] border-primary/20 hover:bg-primary/[0.07]"
          : compact
          ? "bg-card hover:bg-muted/40"
          : "bg-card border-border/80 hover:bg-muted/30"
      )}
    >
      {/* Icon theo loại thông báo */}
      <div
        className={cn(
          "relative shrink-0 flex items-center justify-center rounded-xl border",
          compact ? "size-9" : "size-10",
          meta.bgColorClass,
          meta.borderColorClass
        )}
      >
        <Icon className={cn(compact ? "size-4" : "size-5", meta.iconColorClass)} />
        {!notification.isRead && (
          <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-blue-600 ring-2 ring-background" />
        )}
      </div>

      {/* Nội dung thông báo */}
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <p
            className={cn(
              "text-xs leading-snug",
              !notification.isRead
                ? "font-bold text-foreground"
                : "font-semibold text-foreground/85"
            )}
          >
            {notification.title}
          </p>

          <span className="text-[10px] text-muted-foreground whitespace-nowrap shrink-0 flex items-center gap-1">
            <Clock className="size-2.5" />
            {timeLabel}
          </span>
        </div>

        <p
          className={cn(
            "text-xs text-muted-foreground leading-relaxed",
            compact ? "line-clamp-2" : "line-clamp-3"
          )}
        >
          {notification.message}
        </p>

        {/* Badge loại thông báo & cuộc họp liên kết */}
        <div className="flex items-center flex-wrap gap-1.5 pt-0.5">
          <span
            className={cn(
              "inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold border",
              meta.bgColorClass,
              meta.iconColorClass,
              meta.borderColorClass
            )}
          >
            {tr(meta.label, meta.labelEn || meta.label)}
          </span>

          {meetingTitle && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-muted text-muted-foreground border border-border/70 max-w-[200px] truncate">
              <Calendar className="size-2.5 shrink-0" />
              <span className="truncate">{meetingTitle}</span>
            </span>
          )}
        </div>
      </div>

      {/* Nút thao tác nhanh (Đánh dấu đã đọc / Xóa) */}
      <div className="flex items-center gap-1 shrink-0 self-center opacity-80 group-hover:opacity-100 transition-opacity">
        {!notification.isRead && onMarkAsRead && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onMarkAsRead(notification.id);
            }}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
            title={tr("Đánh dấu đã đọc", "Mark as read")}
          >
            <Check className="size-3.5" />
          </button>
        )}

        {onDelete && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(notification.id);
            }}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
            title={tr("Xóa thông báo", "Delete notification")}
          >
            <Trash2 className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

