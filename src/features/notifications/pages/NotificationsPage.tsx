import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  RefreshCw,
  Search,
  Filter,
  BellOff,
  ChevronLeft,
  ChevronRight,
  Layers,
  MailOpen,
  MailWarning,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useAuthStore } from "@/features/auth/store";
import { isSystemAdmin } from "@/shared/utils/role";
import { cn } from "@/lib/utils";
import { useNotifications } from "../hooks";
import { NotificationItem } from "../components/NotificationItem";
import {
  ALL_NOTIFICATION_TYPES,
  resolveNotificationTargetRoute,
} from "../utils/notificationMeta";
import type { AppNotification } from "../types";
import { useTranslation } from "@/shared/i18n";

export default function NotificationsPage() {
  const { tr } = useTranslation();
  const navigate = useNavigate();
  const { role, user } = useAuthStore();
  const isAdmin = isSystemAdmin(user?.role || role);

  const [readFilter, setReadFilter] = useState<"all" | "unread" | "read">("all");
  const [typeFilter, setTypeFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const isReadParam =
    readFilter === "unread" ? false : readFilter === "read" ? true : undefined;

  const {
    notifications,
    unreadCount,
    total,
    page,
    totalPages,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refetch,
  } = useNotifications({
    page: 1,
    limit: 20,
    isRead: isReadParam,
  });

  const handleTabChange = (tab: "all" | "unread" | "read") => {
    setReadFilter(tab);
    const nextIsRead =
      tab === "unread" ? false : tab === "read" ? true : undefined;
    fetchNotifications(1, nextIsRead, 20);
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalPages) return;
    fetchNotifications(nextPage, isReadParam, 20);
  };

  const handleClickItem = async (notif: AppNotification) => {
    if (!notif.isRead) {
      try {
        await markAsRead(notif.id);
      } catch {
        // continue
      }
    }
    const targetRoute = resolveNotificationTargetRoute(notif, isAdmin);
    if (targetRoute) {
      navigate(targetRoute);
    }
  };

  const filteredList = useMemo(() => {
    return notifications.filter((n) => {
      if (typeFilter && n.type !== typeFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        (n.title || "").toLowerCase().includes(q) ||
        (n.message || "").toLowerCase().includes(q) ||
        (n.meetingInformation?.title || "").toLowerCase().includes(q)
      );
    });
  }, [notifications, typeFilter, searchQuery]);

  const readCount = Math.max(0, total - unreadCount);

  return (
    <div className="w-full flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-5">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
            <Bell className="size-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              {tr("Trung tâm Thông báo", "Notification Center")}
            </h1>
            <p className="text-xs text-muted-foreground">
              {tr("Theo dõi toàn bộ thông báo thời gian thực về cuộc họp, phân tích AI, biên bản và hỗ trợ.", "Track all real-time notifications on meetings, AI analysis, minutes, and support.")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="h-9 text-xs gap-1.5 rounded-xl cursor-pointer"
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
            <span>{tr("Làm mới", "Refresh")}</span>
          </Button>

          {unreadCount > 0 && (
            <Button
              type="button"
              size="sm"
              onClick={() => markAllAsRead()}
              className="h-9 px-3.5 text-xs font-semibold gap-1.5 rounded-xl cursor-pointer"
            >
              <CheckCheck className="size-4" />
              <span>{tr("Đánh dấu tất cả đã đọc", "Mark all as read")}</span>
            </Button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>{tr("Tổng thông báo", "Total Notifications")}</span>
            <Layers className="size-4" />
          </div>
          <div className="text-2xl font-bold text-foreground">{total}</div>
        </div>

        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-600">
            <span>{tr("Chưa đọc", "Unread")}</span>
            <MailWarning className="size-4" />
          </div>
          <div className="text-2xl font-bold text-amber-600">{unreadCount}</div>
        </div>

        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-600">
            <span>{tr("Đã đọc", "Read")}</span>
            <MailOpen className="size-4" />
          </div>
          <div className="text-2xl font-bold text-emerald-600">{readCount}</div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Status Tabs */}
        <div className="flex items-center gap-1.5">
          {(
            [
              { key: "all", label: tr("Tất cả", "All") },
              { key: "unread", label: `${tr("Chưa đọc", "Unread")} (${unreadCount})` },
              { key: "read", label: tr("Đã đọc", "Read") },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => handleTabChange(t.key)}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer",
                readFilter === t.key
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Type Filter & Search */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="flex items-center gap-1.5">
            <Filter className="size-3.5 text-muted-foreground shrink-0" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">{tr("-- Tất cả phân loại (9 loại) --", "-- All categories (9 types) --")}</option>
              {ALL_NOTIFICATION_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {tr(item.label, item.labelEn)}
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex-1 sm:w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr("Tìm tiêu đề, nội dung...", "Search title, content...")}
              className="pl-8.5 h-9 text-xs rounded-xl bg-background"
            />
          </div>
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-2.5">
        {loading && filteredList.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card py-14 text-center text-xs text-muted-foreground">
            <RefreshCw className="size-5 animate-spin text-primary mx-auto mb-2" />
            <span>{tr("Đang tải danh sách thông báo...", "Loading notifications...")}</span>
          </div>
        ) : filteredList.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card py-14 px-4 text-center space-y-2">
            <div className="size-12 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto text-muted-foreground">
              <BellOff className="size-6" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              {tr("Không có thông báo nào", "No notifications")}
            </p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              {searchQuery || typeFilter
                ? tr("Không tìm thấy thông báo phù hợp với bộ lọc hiện tại.", "No notifications match your current filters.")
                : tr("Bạn đã xem hết tất cả các thông báo mới nhất.", "You have caught up on all recent notifications.")}
            </p>
          </div>
        ) : (
          filteredList.map((notif) => (
            <NotificationItem
              key={notif.id}
              notification={notif}
              onClick={handleClickItem}
              onMarkAsRead={(id) => markAsRead(id)}
              onDelete={(id) => deleteNotification(id)}
            />
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
          <span>
            {tr("Trang", "Page")} <strong className="text-foreground">{page}</strong> /{" "}
            <strong className="text-foreground">{totalPages}</strong> ({tr("Tổng", "Total")}{" "}
            {total} {tr("thông báo", "notifications")})
          </span>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => handlePageChange(page - 1)}
              className="h-8 px-2.5 text-xs rounded-xl gap-1"
            >
              <ChevronLeft className="size-3.5" />
              <span>{tr("Trước", "Prev")}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages || loading}
              onClick={() => handlePageChange(page + 1)}
              className="h-8 px-2.5 text-xs rounded-xl gap-1"
            >
              <span>{tr("Sau", "Next")}</span>
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

