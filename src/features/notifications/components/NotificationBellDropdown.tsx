import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  Loader2,
  BellOff,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { useAuthStore } from "@/features/auth/store";
import { isSystemAdmin } from "@/shared/utils/role";
import { cn } from "@/lib/utils";
import { useNotifications, useNotificationSocket } from "../hooks";
import type { AppNotification } from "../types";
import { resolveNotificationTargetRoute } from "../utils/notificationMeta";
import { NotificationItem } from "./NotificationItem";
import { useTranslation } from "@/shared/i18n";

export function NotificationBellDropdown() {
  const { tr } = useTranslation();
  const [open, setOpen] = useState(false);
  const [filterUnread, setFilterUnread] = useState(false);
  const navigate = useNavigate();

  const { role, user } = useAuthStore();
  const isAdmin = isSystemAdmin(user?.role || role);

  // Kích hoạt kết nối WebSocket lắng nghe sự kiện `new_notification`
  useNotificationSocket();

  const {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications({ page: 1, limit: 15 });

  const handleNotificationClick = async (notif: AppNotification) => {
    if (!notif.isRead) {
      try {
        await markAsRead(notif.id);
      } catch {
        // Ignore error and continue navigation
      }
    }

    const targetRoute = resolveNotificationTargetRoute(notif, isAdmin);
    setOpen(false);
    if (targetRoute) {
      navigate(targetRoute);
    }
  };

  const displayedList = filterUnread
    ? notifications.filter((n) => !n.isRead)
    : notifications;

  const allNotificationsPath = isAdmin
    ? "/admin/notifications"
    : "/notifications";

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative size-9 rounded-full text-muted-foreground hover:bg-muted cursor-pointer"
          aria-label={tr("Thông báo", "Notifications")}
        >
          <Bell className="size-4 sm:size-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-red-500 rounded-full ring-2 ring-background animate-in zoom-in-50">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-[360px] sm:w-[400px] p-0 rounded-2xl shadow-xl border-border overflow-hidden"
      >
        {/* Header của Popup */}
        <div className="flex items-center justify-between px-4 py-3 bg-muted/30 border-b border-border">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-foreground text-xs sm:text-sm">
              {tr("Thông báo", "Notifications")}
            </h3>
            {unreadCount > 0 && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary border border-primary/20">
                {unreadCount} {tr("mới", "new")}
              </span>
            )}
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllAsRead()}
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCheck className="size-3.5" />
              <span>{tr("Đọc tất cả", "Mark all read")}</span>
            </button>
          )}
        </div>

        {/* Bộ lọc Tất cả / Chưa đọc */}
        <div className="flex border-b border-border/70 text-xs font-semibold bg-background">
          <button
            type="button"
            onClick={() => {
              setFilterUnread(false);
              fetchNotifications(1, undefined);
            }}
            className={cn(
              "flex-1 py-2 text-center border-b-2 transition-colors cursor-pointer",
              !filterUnread
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tr("Tất cả", "All")}
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterUnread(true);
              fetchNotifications(1, false);
            }}
            className={cn(
              "flex-1 py-2 text-center border-b-2 transition-colors cursor-pointer",
              filterUnread
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tr("Chưa đọc", "Unread")} ({unreadCount})
          </button>
        </div>

        {/* Danh sách thông báo */}
        <div className="max-h-[380px] overflow-y-auto divide-y divide-border/60">
          {loading && displayedList.length === 0 ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-5 animate-spin text-primary" />
              <span>{tr("Đang tải thông báo...", "Loading notifications...")}</span>
            </div>
          ) : displayedList.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-2">
              <div className="size-10 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto text-muted-foreground">
                <BellOff className="size-5" />
              </div>
              <p className="text-xs font-semibold text-foreground">
                {filterUnread
                  ? tr("Không có thông báo chưa đọc", "No unread notifications")
                  : tr("Chưa có thông báo nào", "No notifications yet")}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {tr("Mọi cập nhật về cuộc họp, AI tóm tắt và biên bản sẽ hiển thị tại đây.", "All updates on meetings, AI summaries, and minutes will appear here.")}
              </p>
            </div>
          ) : (
            displayedList.map((item) => (
              <NotificationItem
                key={item.id}
                notification={item}
                compact
                onClick={handleNotificationClick}
                onMarkAsRead={(id) => markAsRead(id)}
                onDelete={(id) => deleteNotification(id)}
              />
            ))
          )}
        </div>

        {/* Footer xem tất cả */}
        <div className="p-2.5 border-t border-border text-center bg-muted/20">
          <Link
            to={allNotificationsPath}
            onClick={() => setOpen(false)}
            className="text-xs font-semibold text-primary hover:underline inline-flex items-center justify-center gap-1.5 w-full py-0.5"
          >
            <span>{tr("Xem tất cả thông báo", "View all notifications")}</span>
            <ExternalLink className="size-3" />
          </Link>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const NotificationDropdown = NotificationBellDropdown;

