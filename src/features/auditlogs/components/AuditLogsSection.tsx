import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Info,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  ShieldAlert,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { useTranslation } from "@/shared/i18n";
import { useAuditLogs } from "../hooks";
import type { AuditLogItem } from "../types";

const LEVEL_STYLES: Record<
  string,
  {
    badge: string;
    border: string;
    icon: typeof Info;
  }
> = {
  INFO: {
    badge: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    border: "border-l-blue-500/70",
    icon: Info,
  },
  WARN: {
    badge:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
    border: "border-l-amber-500/80",
    icon: AlertTriangle,
  },
  ERROR: {
    badge: "bg-destructive/10 text-destructive border-destructive/25",
    border: "border-l-destructive",
    icon: ShieldAlert,
  },
};

const METHOD_BADGE_CLASSES: Record<string, string> = {
  GET: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
  POST: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  PATCH:
    "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  PUT: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
  DELETE: "bg-destructive/10 text-destructive border-destructive/20",
};

export function AuditLogsSection() {
  const { tr } = useTranslation();

  const [isLive, setIsLive] = useState(true);
  const [actionFilter, setActionFilter] = useState("");
  const [methodFilter, setMethodFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState("ALL");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const {
    logs,
    hasMore,
    isLoading,
    isFetchingMore,
    isPolling,
    error,
    refetch,
    loadMore,
  } = useAuditLogs({
    limit: 50,
    action: actionFilter || undefined,
    method: methodFilter || undefined,
    isLive,
  });

  const stats = useMemo(() => {
    let info = 0;
    let warn = 0;
    let err = 0;
    logs.forEach((l) => {
      const upper = l.level.toUpperCase();
      if (upper === "WARN") warn += 1;
      else if (upper === "ERROR") err += 1;
      else info += 1;
    });
    return { total: logs.length, info, warn, error: err };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    if (levelFilter === "ALL") return logs;
    return logs.filter((log) => log.level.toUpperCase() === levelFilter);
  }, [logs, levelFilter]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyJson = (obj: unknown) => {
    void navigator.clipboard.writeText(JSON.stringify(obj ?? null, null, 2));
    toast.success(tr("Đã sao chép JSON!", "Copied JSON!"));
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(filteredLogs, null, 2)], {
      type: "application/json",
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `audit-logs-${new Date().toISOString().slice(0, 19)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const getInitials = (name?: string | null) => {
    if (!name) return "?";
    return name
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .slice(-2)
      .join("")
      .toUpperCase();
  };

  const getStatusBadge = (statusCode: number) => {
    const cls =
      statusCode >= 500
        ? "bg-destructive/10 text-destructive border-destructive/25"
        : statusCode >= 400
        ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
        : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
    return (
      <Badge variant="outline" className={`font-mono text-[10px] ${cls}`}>
        {statusCode}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner + KPI Stats */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-7 shadow-sm">
        <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary border border-primary/20">
              <Activity className="size-3.5" />
              <span>{tr("Giám sát Audit Logs", "Audit Log Stream")}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              {tr("Nhật ký Hệ thống & Audit Logs", "System & Audit Logs")}
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              {tr(
                "Theo dõi hoạt động API, thao tác dữ liệu theo thời gian thực và kiểm tra chi tiết request / response.",
                "Monitor real-time API activity, data mutations, and inspect request / response payloads."
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant={isLive ? "default" : "outline"}
              size="sm"
              onClick={() => setIsLive((prev) => !prev)}
              className="h-9 text-xs gap-2 rounded-xl cursor-pointer shadow-xs"
            >
              {isLive ? (
                <>
                  <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                  <Pause className="size-3.5" />
                  <span>Live</span>
                </>
              ) : (
                <>
                  <Play className="size-3.5" />
                  <span>{tr("Bật Live", "Resume Live")}</span>
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              disabled={isLoading}
              className="h-9 text-xs gap-1.5 rounded-xl cursor-pointer"
            >
              <RefreshCw
                className={`size-3.5 ${
                  isLoading || isPolling ? "animate-spin text-primary" : ""
                }`}
              />
              <span>{tr("Làm mới", "Refresh")}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportJson}
              disabled={filteredLogs.length === 0}
              className="h-9 text-xs gap-1.5 rounded-xl cursor-pointer"
            >
              <Download className="size-3.5" />
              <span>{tr("Xuất JSON", "Export JSON")}</span>
            </Button>
          </div>
        </div>

        {/* 4 Interactive Level KPI Cards */}
        <div className="relative mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => setLevelFilter("ALL")}
            className={`text-left rounded-xl border px-4 py-3 transition-all cursor-pointer ${
              levelFilter === "ALL"
                ? "border-primary/60 bg-primary/5 ring-1 ring-primary/20"
                : "border-border/70 bg-background/60 hover:bg-muted/30"
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span>{tr("Tổng log đang hiển thị", "Loaded Logs")}</span>
              <CheckCircle2 className="size-3.5 text-primary" />
            </div>
            <p className="text-xl font-bold font-mono text-foreground mt-0.5">
              {stats.total}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setLevelFilter("INFO")}
            className={`text-left rounded-xl border px-4 py-3 transition-all cursor-pointer ${
              levelFilter === "INFO"
                ? "border-blue-500/60 bg-blue-500/10 ring-1 ring-blue-500/25"
                : "border-border/70 bg-background/60 hover:bg-muted/30"
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span>INFO</span>
              <Info className="size-3.5 text-blue-500" />
            </div>
            <p className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400 mt-0.5">
              {stats.info}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setLevelFilter("WARN")}
            className={`text-left rounded-xl border px-4 py-3 transition-all cursor-pointer ${
              levelFilter === "WARN"
                ? "border-amber-500/60 bg-amber-500/10 ring-1 ring-amber-500/25"
                : "border-border/70 bg-background/60 hover:bg-muted/30"
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span>WARN</span>
              <AlertTriangle className="size-3.5 text-amber-500" />
            </div>
            <p className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400 mt-0.5">
              {stats.warn}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setLevelFilter("ERROR")}
            className={`text-left rounded-xl border px-4 py-3 transition-all cursor-pointer ${
              levelFilter === "ERROR"
                ? "border-destructive/60 bg-destructive/10 ring-1 ring-destructive/25"
                : "border-border/70 bg-background/60 hover:bg-muted/30"
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span>ERROR</span>
              <ShieldAlert className="size-3.5 text-destructive" />
            </div>
            <p className="text-xl font-bold font-mono text-destructive mt-0.5">
              {stats.error}
            </p>
          </button>
        </div>
      </div>

      {/* Clean Filter Bar (Level pills + Action + Method only) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-border/80 bg-card p-1 text-xs shadow-2xs">
          {["ALL", "INFO", "WARN", "ERROR"].map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`px-3.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                levelFilter === lvl
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="h-9 rounded-xl border border-input bg-card px-3.5 text-xs font-semibold text-foreground outline-none focus:border-primary cursor-pointer"
          >
            <option value="">{tr("Tất cả Action", "All Actions")}</option>
            <option value="CREATE">CREATE</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
          </select>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="h-9 rounded-xl border border-input bg-card px-3.5 text-xs font-semibold text-foreground outline-none focus:border-primary cursor-pointer"
          >
            <option value="">{tr("Tất cả Method", "All Methods")}</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="PATCH">PATCH</option>
            <option value="DELETE">DELETE</option>
          </select>
        </div>
      </div>

      {/* Friendly Log Cards */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="rounded-2xl border border-border/80 bg-card py-20 flex flex-col items-center justify-center gap-3 text-xs text-muted-foreground">
            <Loader2 className="size-6 animate-spin text-primary" />
            <span>{tr("Đang tải audit logs...", "Loading audit logs...")}</span>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-8 text-center space-y-3">
            <p className="text-sm font-medium text-destructive">{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
            >
              {tr("Thử lại", "Retry")}
            </Button>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="rounded-2xl border border-border/80 bg-card py-16 text-center text-xs text-muted-foreground">
            {tr("Không có log nào phù hợp.", "No matching audit logs found.")}
          </div>
        ) : (
          filteredLogs.map((log: AuditLogItem) => {
            const rowKey = log.id || log.seq;
            const isExpanded = Boolean(expandedIds[rowKey]);
            const levelStyle =
              LEVEL_STYLES[log.level.toUpperCase()] || LEVEL_STYLES.INFO;
            const LevelIcon = levelStyle.icon;
            const methodCls =
              METHOD_BADGE_CLASSES[log.method.toUpperCase()] ||
              METHOD_BADGE_CLASSES.GET;

            return (
              <div
                key={rowKey}
                className={`rounded-2xl border border-border/80 border-l-4 ${levelStyle.border} bg-card shadow-2xs transition-all hover:shadow-xs overflow-hidden`}
              >
                <button
                  type="button"
                  onClick={() => toggleExpand(rowKey)}
                  className="w-full text-left p-4 sm:px-5 flex flex-col gap-2.5 cursor-pointer hover:bg-muted/15 transition-colors"
                >
                  {/* Top Row: User + Method/Path + Time/Seq */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[11px] font-bold shrink-0">
                        {log.user ? (
                          getInitials(log.user.name)
                        ) : (
                          <UserIcon className="size-3.5 text-muted-foreground" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-foreground truncate">
                            {log.user?.name || tr("Ẩn danh / Hệ thống", "Anonymous")}
                          </span>
                          {log.user?.email && (
                            <span className="text-[11px] text-muted-foreground truncate hidden sm:inline">
                              {log.user.email}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-mono ${methodCls}`}
                          >
                            {log.method}
                          </Badge>
                          <code className="text-[11px] font-mono text-foreground/85 truncate max-w-md">
                            {log.path}
                          </code>
                          {getStatusBadge(log.statusCode)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <Badge
                        variant="outline"
                        className={`text-[10px] gap-1 ${levelStyle.badge}`}
                      >
                        <LevelIcon className="size-3" />
                        <span>{log.level}</span>
                      </Badge>

                      {log.action && (
                        <Badge
                          variant="secondary"
                          className="text-[10px] font-mono"
                        >
                          {log.action}
                        </Badge>
                      )}

                      {log.tableName && (
                        <code className="hidden md:inline-block rounded-md bg-muted px-2 py-0.5 text-[10px] font-mono text-muted-foreground">
                          {log.tableName}
                        </code>
                      )}

                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground">
                        <Clock className="size-3" />
                        {log.time}
                      </span>

                      <span className="text-muted-foreground">
                        {isExpanded ? (
                          <ChevronDown className="size-4" />
                        ) : (
                          <ChevronRight className="size-4" />
                        )}
                      </span>
                    </div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-border/60 bg-muted/15 p-4 sm:px-5 space-y-3">
                    <div className="rounded-xl border border-border/60 bg-background/70 px-3 py-2 text-[11px] font-mono text-muted-foreground break-all">
                      {log.message}
                    </div>

                    {log.detail && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                        <div className="rounded-xl border border-border/70 bg-background/80 p-3">
                          <div className="flex items-center justify-between mb-1.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                              Request
                            </p>
                            <button
                              type="button"
                              onClick={() => handleCopyJson(log.detail?.request)}
                              className="inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                              <Copy className="size-3" />
                              <span>Copy</span>
                            </button>
                          </div>
                          <pre className="text-[11px] font-mono text-foreground overflow-x-auto max-h-56">
                            {JSON.stringify(
                              log.detail.request ?? null,
                              null,
                              2
                            )}
                          </pre>
                        </div>

                        <div className="rounded-xl border border-border/70 bg-background/80 p-3">
                          <div className="flex items-center justify-between mb-1.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                              Response
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyJson(log.detail?.response)
                              }
                              className="inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                              <Copy className="size-3" />
                              <span>Copy</span>
                            </button>
                          </div>
                          <pre className="text-[11px] font-mono text-foreground overflow-x-auto max-h-56">
                            {JSON.stringify(
                              log.detail.response ?? null,
                              null,
                              2
                            )}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* Load Older Footer */}
        {hasMore && !isLoading && (
          <div className="pt-2 text-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isFetchingMore}
              onClick={() => void loadMore()}
              className="h-9 px-5 text-xs gap-1.5 rounded-xl cursor-pointer"
            >
              {isFetchingMore && <Loader2 className="size-3.5 animate-spin" />}
              <span>
                {isFetchingMore
                  ? tr("Đang tải thêm...", "Loading older logs...")
                  : tr("Tải thêm log cũ hơn", "Load older logs")}
              </span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
