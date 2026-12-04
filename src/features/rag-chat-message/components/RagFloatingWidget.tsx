import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Bot,
  History,
  Maximize2,
  MessageSquarePlus,
  X,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import {
  RagSessionDeleteModal,
  RagSessionRenameModal,
  RagSessionSidebar,
  useRagChatSessions,
  type RagChatSession,
} from "@/features/rag-chat-session";
import { RagChatWindow } from "./RagChatWindow";

export function RagFloatingWidget() {
  const { tr } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<RagChatSession | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RagChatSession | null>(null);

  const isOnFullRagPage =
    location.pathname === "/rag-chat" || location.pathname === "/admin/rag-chat";

  const { data: sessions = [], isLoading: isLoadingSessions } =
    useRagChatSessions({ enabled: isOpen && !isOnFullRagPage });

  if (isOnFullRagPage) {
    return null;
  }

  const fullPagePath = location.pathname.startsWith("/admin")
    ? "/admin/rag-chat"
    : "/rag-chat";

  const handleNewChat = () => {
    setActiveSessionId(null);
    setShowHistory(false);
  };

  const handleSelectSession = (sessionId: string) => {
    setActiveSessionId(sessionId);
    setShowHistory(false);
  };

  const handleSessionDeleted = (deletedId: string) => {
    if (activeSessionId === deletedId) {
      setActiveSessionId(null);
    }
  };

  return (
    <>
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={tr("Mở Trợ lý AI Cuộc họp", "Open AI Meeting Assistant")}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-primary via-sky-500 to-cyan-500 px-4 py-3 text-xs font-semibold text-white shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/35 hover:scale-105 active:scale-95 transition-all cursor-pointer ring-4 ring-primary/15"
        >
          <span className="relative flex items-center justify-center">
            <Bot className="size-4.5" />
            <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-emerald-300 animate-pulse" />
          </span>
          <span>{tr("Trợ lý AI", "AI Assistant")}</span>
        </button>
      )}

      {/* Floating Chat Panel */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 z-50 flex h-[660px] max-h-[86vh] w-[94vw] sm:w-[480px] md:w-[560px] flex-col overflow-hidden rounded-3xl border border-border/80 bg-card shadow-2xl ring-1 ring-black/5 dark:ring-white/10 animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Widget Top Control Bar */}
          <div className="flex items-center justify-between gap-2 border-b border-border/70 bg-muted/35 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant={showHistory ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setShowHistory((prev) => !prev)}
                className="h-7 px-2.5 text-[11px] gap-1.5 rounded-xl cursor-pointer"
                title={tr("Lịch sử phiên chat", "Chat history")}
              >
                <History className="size-3.5" />
                <span>{tr("Lịch sử", "History")}</span>
                {sessions.length > 0 && (
                  <span className="rounded-full bg-primary/15 px-1.5 py-0.2 text-[10px] font-bold text-primary">
                    {sessions.length}
                  </span>
                )}
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleNewChat}
                className="h-7 px-2.5 text-[11px] gap-1 rounded-xl cursor-pointer"
                title={tr("Cuộc trò chuyện mới", "New chat")}
              >
                <MessageSquarePlus className="size-3.5" />
                <span className="hidden sm:inline">{tr("Mới", "New")}</span>
              </Button>
            </div>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  setIsOpen(false);
                  navigate(fullPagePath);
                }}
                className="size-7 rounded-xl text-muted-foreground hover:text-foreground cursor-pointer"
                title={tr("Mở toàn màn hình", "Open full page")}
              >
                <Maximize2 className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className="size-7 rounded-xl text-muted-foreground hover:text-foreground cursor-pointer"
                title={tr("Đóng", "Close")}
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>

          {/* Body: either Session History Drawer or Chat Window */}
          <div className="relative flex-1 min-h-0 flex overflow-hidden">
            {showHistory && (
              <div className="absolute inset-0 z-20 bg-background">
                <RagSessionSidebar
                  sessions={sessions}
                  isLoading={isLoadingSessions}
                  activeSessionId={activeSessionId}
                  onSelectSession={handleSelectSession}
                  onNewChat={handleNewChat}
                  onRenameSession={(s) => setRenameTarget(s)}
                  onDeleteSession={(s) => setDeleteTarget(s)}
                  className="w-full border-r-0"
                />
              </div>
            )}

            <RagChatWindow
              compact
              activeSessionId={activeSessionId}
              onSessionCreatedOrUpdated={(id) => setActiveSessionId(id)}
              onSessionNotFound={() => setActiveSessionId(null)}
            />
          </div>
        </div>
      )}

      {/* Rename & Delete Modals */}
      <RagSessionRenameModal
        session={renameTarget}
        open={Boolean(renameTarget)}
        onOpenChange={(open) => {
          if (!open) setRenameTarget(null);
        }}
      />

      <RagSessionDeleteModal
        session={deleteTarget}
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onDeleted={handleSessionDeleted}
      />
    </>
  );
}
