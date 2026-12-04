import { useMemo, useState } from "react";
import {
  Loader2,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/lib/utils";
import type { RagChatSession } from "../types";

interface RagSessionSidebarProps {
  sessions: RagChatSession[];
  isLoading?: boolean;
  activeSessionId: string | null;
  onSelectSession: (sessionId: string) => void;
  onNewChat: () => void;
  onRenameSession: (session: RagChatSession) => void;
  onDeleteSession: (session: RagChatSession) => void;
  className?: string;
}

export function RagSessionSidebar({
  sessions,
  isLoading = false,
  activeSessionId,
  onSelectSession,
  onNewChat,
  onRenameSession,
  onDeleteSession,
  className,
}: RagSessionSidebarProps) {
  const { tr, isEnglish } = useTranslation();
  const [search, setSearch] = useState("");

  const filteredSessions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) => (s.title || "").toLowerCase().includes(q));
  }, [sessions, search]);

  const groupedSessions = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ).getTime();
    const sevenDaysAgo = startOfToday - 6 * 24 * 60 * 60 * 1000;

    const today: RagChatSession[] = [];
    const last7Days: RagChatSession[] = [];
    const older: RagChatSession[] = [];

    filteredSessions.forEach((s) => {
      const ts = new Date(s.updatedAt).getTime();
      if (Number.isNaN(ts) || ts >= startOfToday) {
        today.push(s);
      } else if (ts >= sevenDaysAgo) {
        last7Days.push(s);
      } else {
        older.push(s);
      }
    });

    return [
      { key: "today", label: tr("Hôm nay", "Today"), items: today },
      { key: "week", label: tr("7 ngày qua", "Last 7 days"), items: last7Days },
      { key: "older", label: tr("Trước đó", "Older"), items: older },
    ].filter((g) => g.items.length > 0);
  }, [filteredSessions, tr]);

  const formatSessionTime = (iso: string) => {
    try {
      const date = new Date(iso);
      const now = new Date();
      const isToday =
        date.getDate() === now.getDate() &&
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear();

      if (isToday) {
        return date.toLocaleTimeString(isEnglish ? "en-GB" : "vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        });
      }
      return date.toLocaleDateString(isEnglish ? "en-GB" : "vi-VN", {
        day: "2-digit",
        month: "2-digit",
      });
    } catch {
      return "";
    }
  };

  return (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-border/70 bg-muted/15",
        className
      )}
    >
      {/* Top Action: New Chat + Search */}
      <div className="p-3.5 space-y-2.5 border-b border-border/60 bg-card/40">
        <Button
          type="button"
          onClick={onNewChat}
          className="w-full h-9 rounded-xl text-xs font-semibold justify-center gap-2 bg-gradient-to-r from-primary to-sky-500 text-white shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
        >
          <Plus className="size-4 shrink-0" />
          <span>{tr("Cuộc trò chuyện mới", "New Chat")}</span>
        </Button>

        <div className="relative">
          <Search className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr("Tìm lịch sử trò chuyện...", "Search conversations...")}
            className="h-8 w-full rounded-xl border border-input bg-background/90 pl-8 pr-2.5 text-xs outline-none transition-colors focus:border-primary"
          />
        </div>
      </div>

      {/* Session List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-4">
        {isLoading ? (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            <span>{tr("Đang tải lịch sử...", "Loading history...")}</span>
          </div>
        ) : groupedSessions.length === 0 ? (
          <div className="py-10 px-4 text-center space-y-1.5">
            <MessageSquare className="size-6 mx-auto text-muted-foreground/50" />
            <p className="text-xs font-medium text-muted-foreground">
              {search.trim()
                ? tr("Không tìm thấy phiên chat phù hợp.", "No matching sessions.")
                : tr(
                    "Chưa có cuộc trò chuyện nào.",
                    "No conversations yet."
                  )}
            </p>
            {!search.trim() && (
              <p className="text-[11px] text-muted-foreground/80">
                {tr(
                  "Đặt câu hỏi đầu tiên ở khung bên cạnh nhé!",
                  "Ask your first question on the right!"
                )}
              </p>
            )}
          </div>
        ) : (
          groupedSessions.map((group) => (
            <div key={group.key} className="space-y-1">
              <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map((session) => {
                  const isActive = activeSessionId === session.id;
                  return (
                    <div
                      key={session.id}
                      onClick={() => onSelectSession(session.id)}
                      className={cn(
                        "group relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs transition-all cursor-pointer",
                        isActive
                          ? "bg-primary/10 text-foreground border border-primary/25 shadow-2xs"
                          : "text-foreground/90 hover:bg-muted/70 border border-transparent"
                      )}
                    >
                      {isActive && (
                        <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary" />
                      )}

                      <MessageSquare
                        className={cn(
                          "size-3.5 shrink-0",
                          isActive ? "text-primary" : "text-muted-foreground"
                        )}
                      />

                      <div className="min-w-0 flex-1">
                        <p className="font-medium truncate leading-snug">
                          {session.title || tr("Cuộc trò chuyện mới", "New Chat")}
                        </p>
                        <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-0.5">
                          <span>{formatSessionTime(session.updatedAt)}</span>
                          {typeof session.messageCount === "number" && (
                            <span>
                              • {session.messageCount} {tr("tin", "msgs")}
                            </span>
                          )}
                        </div>
                      </div>

                      <div
                        onClick={(e) => e.stopPropagation()}
                        className={cn(
                          "shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity",
                          isActive && "opacity-100"
                        )}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-6 rounded-md text-muted-foreground hover:text-foreground cursor-pointer"
                              title={tr("Tùy chọn", "Options")}
                            >
                              <MoreHorizontal className="size-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40 text-xs">
                            <DropdownMenuItem
                              onClick={() => onRenameSession(session)}
                              className="cursor-pointer"
                            >
                              <Pencil className="mr-2 size-3.5" />
                              {tr("Đổi tên", "Rename")}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => onDeleteSession(session)}
                              className="cursor-pointer text-destructive focus:text-destructive"
                            >
                              <Trash2 className="mr-2 size-3.5" />
                              {tr("Xóa phiên chat", "Delete")}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
