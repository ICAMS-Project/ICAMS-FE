import { useState } from "react";
import { X } from "lucide-react";
import {
  RagSessionDeleteModal,
  RagSessionRenameModal,
  RagSessionSidebar,
  useRagChatSessions,
  type RagChatSession,
} from "@/features/rag-chat-session";
import { RagChatWindow } from "../components";

export function RagChatPage() {
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<RagChatSession | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RagChatSession | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const { data: sessions = [], isLoading: isLoadingSessions } =
    useRagChatSessions();

  const handleNewChat = () => {
    setActiveSessionId(null);
    setMobileSidebarOpen(false);
  };

  const handleSelectSession = (sessionId: string) => {
    setActiveSessionId(sessionId);
    setMobileSidebarOpen(false);
  };

  const handleSessionDeleted = (deletedId: string) => {
    if (activeSessionId === deletedId) {
      setActiveSessionId(null);
    }
  };

  return (
    <div className="relative flex h-[calc(100vh-88px)] min-h-[540px] w-full overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
      {/* Desktop Sidebar */}
      <RagSessionSidebar
        sessions={sessions}
        isLoading={isLoadingSessions}
        activeSessionId={activeSessionId}
        onSelectSession={handleSelectSession}
        onNewChat={handleNewChat}
        onRenameSession={(s) => setRenameTarget(s)}
        onDeleteSession={(s) => setDeleteTarget(s)}
        className="hidden lg:flex w-72 shrink-0"
      />

      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-background shadow-xl">
            <div className="flex items-center justify-end p-2 border-b border-border/60">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
            <RagSessionSidebar
              sessions={sessions}
              isLoading={isLoadingSessions}
              activeSessionId={activeSessionId}
              onSelectSession={handleSelectSession}
              onNewChat={handleNewChat}
              onRenameSession={(s) => setRenameTarget(s)}
              onDeleteSession={(s) => setDeleteTarget(s)}
              className="flex-1 border-r-0"
            />
          </div>
        </div>
      )}

      {/* Main Chat Window */}
      <RagChatWindow
        activeSessionId={activeSessionId}
        onSessionCreatedOrUpdated={(id) => setActiveSessionId(id)}
        onSessionNotFound={() => setActiveSessionId(null)}
        onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
      />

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
    </div>
  );
}
