import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  Check,
  ClipboardList,
  Copy,
  Filter,
  Loader2,
  Menu,
  MessageSquareQuote,
  Search,
  Send,
  User as UserIcon,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import { useAuthStore } from "@/features/auth/store";
import { isSystemAdmin } from "@/shared/utils/role";
import { useMyWorkspaces, useWorkspaces } from "@/features/workspaces/hooks";
import { useWorkspaceMeetingInformation } from "@/features/meeting-information/hooks";
import { cn } from "@/lib/utils";
import {
  useAskRagChat,
  useRagChatSessionMessages,
  useSearchRagChat,
} from "../hooks";
import { RagMarkdownContent } from "./RagMarkdownContent";
import { RagSourcesAccordion } from "./RagSourcesAccordion";
import type {
  AskRagChatResponse,
  RagChatMessage,
  RagSearchMode,
  SearchRagResponse,
} from "../types";

type ChatMode = "ask" | "search";

interface RagChatWindowProps {
  activeSessionId: string | null;
  onSessionCreatedOrUpdated: (sessionId: string) => void;
  onSessionNotFound: () => void;
  onOpenMobileSidebar?: () => void;
  compact?: boolean;
}

export function RagChatWindow({
  activeSessionId,
  onSessionCreatedOrUpdated,
  onSessionNotFound,
  onOpenMobileSidebar,
  compact = false,
}: RagChatWindowProps) {
  const { tr, isEnglish } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const role = useAuthStore((s) => s.role);
  const isAdmin = isSystemAdmin(user?.role || role);

  const [mode, setMode] = useState<ChatMode>("ask");
  const [question, setQuestion] = useState("");
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>("");
  const [selectedMeetingId, setSelectedMeetingId] = useState<string>("");
  const [showFilters, setShowFilters] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [optimisticQuestion, setOptimisticQuestion] = useState<string | null>(
    null
  );
  const [latestAskResponse, setLatestAskResponse] =
    useState<AskRagChatResponse | null>(null);
  const [searchResult, setSearchResult] = useState<SearchRagResponse | null>(
    null
  );

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const myWorkspacesQuery = useMyWorkspaces(undefined, { enabled: !isAdmin });
  const adminWorkspacesQuery = useWorkspaces(undefined, { enabled: isAdmin });
  const workspaces = useMemo(() => {
    const raw = isAdmin ? adminWorkspacesQuery.data : myWorkspacesQuery.data;
    const list = Array.isArray(raw) ? raw : [];
    return list.filter((w) => (w.isActive || "").toLowerCase() !== "inactive");
  }, [isAdmin, adminWorkspacesQuery.data, myWorkspacesQuery.data]);

  const { data: workspaceMeetingsData } = useWorkspaceMeetingInformation(
    selectedWorkspaceId || ""
  );
  const workspaceMeetings = useMemo(() => {
    const list = Array.isArray(workspaceMeetingsData) ? workspaceMeetingsData : [];
    return list.filter((m) => (m.status || "").toLowerCase() !== "inactive");
  }, [workspaceMeetingsData]);

  const {
    data: sessionData,
    isLoading: isLoadingMessages,
    error: sessionError,
  } = useRagChatSessionMessages(activeSessionId);

  useEffect(() => {
    const status = (sessionError as { response?: { status?: number } } | null)
      ?.response?.status;
    if (status === 404 && activeSessionId) {
      onSessionNotFound();
    }
  }, [sessionError, activeSessionId, onSessionNotFound]);

  const askMutation = useAskRagChat({
    onSuccess: (res) => {
      setOptimisticQuestion(null);
      setLatestAskResponse(res);
      if (res?.sessionId) {
        onSessionCreatedOrUpdated(res.sessionId);
      }
    },
    onNotFound: () => {
      setOptimisticQuestion(null);
      onSessionNotFound();
    },
  });

  const searchMutation = useSearchRagChat({
    onSuccess: (res) => {
      setSearchResult(res);
    },
  });

  const messages: RagChatMessage[] = useMemo(() => {
    return sessionData?.messages || [];
  }, [sessionData]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, optimisticQuestion, askMutation.isPending]);

  const isBusy = askMutation.isPending || searchMutation.isPending;

  const submitQuestion = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isBusy) return;

    const commonPayload = {
      question: trimmed,
      ...(selectedWorkspaceId ? { workspaceId: selectedWorkspaceId } : {}),
      ...(selectedMeetingId ? { meetingInformationId: selectedMeetingId } : {}),
    };

    if (mode === "search") {
      searchMutation.mutate(commonPayload);
      return;
    }

    setOptimisticQuestion(trimmed);
    setQuestion("");
    askMutation.mutate({
      ...commonPayload,
      ...(activeSessionId ? { sessionId: activeSessionId } : {}),
    });
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    submitQuestion(question);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const formatMsgTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString(isEnglish ? "en-GB" : "vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  };

  const renderSearchModeBadge = (searchMode: RagSearchMode | null | undefined) => {
    if (!searchMode) return null;
    const isVector = searchMode === "vector_bge_m3";
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border",
          isVector
            ? "bg-primary/10 text-primary border-primary/20"
            : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25"
        )}
      >
        {isVector
          ? tr("Ngữ nghĩa AI", "AI Semantic")
          : tr("Từ khóa", "Keyword")}
      </span>
    );
  };

  const hasActiveFilter = Boolean(selectedWorkspaceId || selectedMeetingId);

  const suggestedPrompts = [
    {
      icon: ClipboardList,
      title: tr("Tổng hợp đầu việc", "Action Items"),
      text: tr(
        "Cuộc họp gần nhất đã chốt những công việc gì?",
        "What action items were decided in the latest meeting?"
      ),
    },
    {
      icon: MessageSquareQuote,
      title: tr("Tìm vấn đề / sự cố", "Issues Raised"),
      text: tr(
        "Hôm trước có vấn đề nào về tiến độ hoặc giao hàng không?",
        "Were there any issues raised about progress or delivery?"
      ),
    },
    {
      icon: Users,
      title: tr("Người phụ trách", "Ownership"),
      text: tr(
        "Ai là người chịu trách nhiệm phần cấu hình hệ thống?",
        "Who is responsible for the system configuration?"
      ),
    },
  ];

  return (
    <div className="flex flex-1 flex-col h-full min-w-0 bg-background">
      {/* Header Bar */}
      <div className="border-b border-border/70 bg-gradient-to-r from-primary/5 via-background to-cyan-500/5 px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {onOpenMobileSidebar && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onOpenMobileSidebar}
                className="lg:hidden size-8 rounded-xl shrink-0"
              >
                <Menu className="size-4" />
              </Button>
            )}
            <div className="relative flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-sky-500 text-white shadow-sm shrink-0">
              <Bot className="size-4.5" />
              <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-400 ring-2 ring-background" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-bold text-foreground truncate">
                {sessionData?.session?.title ||
                  tr("Trợ lý AI Cuộc họp", "ICAMS AI Assistant")}
              </h2>
              <p className="text-[11px] text-muted-foreground truncate">
                {mode === "ask"
                  ? tr(
                      "Hỏi đáp thông minh & trích dẫn mốc thời gian",
                      "Smart Q&A with transcript citations"
                    )
                  : tr(
                      "Tìm nhanh đoạn hội thoại (không lưu lịch sử)",
                      "Fast semantic search (no history)"
                    )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Mode Segmented Toggle */}
            <div className="inline-flex rounded-xl border border-border/80 bg-muted/50 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setMode("ask")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition-all cursor-pointer",
                  mode === "ask"
                    ? "bg-background text-primary shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Bot className="size-3" />
                <span>{tr("Hỏi AI", "Ask AI")}</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("search")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition-all cursor-pointer",
                  mode === "search"
                    ? "bg-background text-primary shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Search className="size-3" />
                <span>{tr("Tìm nhanh", "Search")}</span>
              </button>
            </div>

            {/* Filter Toggle Button */}
            <Button
              type="button"
              variant={showFilters || hasActiveFilter ? "secondary" : "ghost"}
              size="icon"
              onClick={() => setShowFilters((prev) => !prev)}
              className={cn(
                "size-8 rounded-xl relative cursor-pointer",
                hasActiveFilter && "text-primary border border-primary/30 bg-primary/10"
              )}
              title={tr("Lọc theo Workspace / Cuộc họp", "Filter by Workspace / Meeting")}
            >
              <Filter className="size-3.5" />
              {hasActiveFilter && (
                <span className="absolute top-1 right-1 size-1.5 rounded-full bg-primary" />
              )}
            </Button>
          </div>
        </div>

        {/* Collapsible Context Filter Row */}
        {(showFilters || hasActiveFilter) && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-muted/30 px-2.5 py-2 text-[11px]">
            <span className="font-semibold text-muted-foreground shrink-0">
              {tr("Phạm vi:", "Scope:")}
            </span>
            <select
              value={selectedWorkspaceId}
              onChange={(e) => {
                setSelectedWorkspaceId(e.target.value);
                setSelectedMeetingId("");
              }}
              className="h-7 max-w-[180px] rounded-lg border border-input bg-background px-2 text-[11px] font-medium text-foreground outline-none focus:border-primary"
            >
              <option value="">{tr("Tất cả Workspace", "All Workspaces")}</option>
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </select>

            {selectedWorkspaceId && workspaceMeetings.length > 0 && (
              <select
                value={selectedMeetingId}
                onChange={(e) => setSelectedMeetingId(e.target.value)}
                className="h-7 max-w-[200px] rounded-lg border border-input bg-background px-2 text-[11px] font-medium text-foreground outline-none focus:border-primary"
              >
                <option value="">{tr("Tất cả cuộc họp", "All Meetings")}</option>
                {workspaceMeetings.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            )}

            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  setSelectedWorkspaceId("");
                  setSelectedMeetingId("");
                }}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground hover:text-destructive ml-auto cursor-pointer"
              >
                <X className="size-3" />
                {tr("Xóa lọc", "Clear")}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className={cn("flex-1 overflow-y-auto space-y-4", compact ? "p-3.5" : "p-4 sm:p-6")}>
        {mode === "search" ? (
          searchMutation.isPending ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-xs text-muted-foreground">
              <Loader2 className="size-6 animate-spin text-primary" />
              <span>{tr("Đang tìm kiếm ngữ nghĩa trong transcript...", "Searching transcripts...")}</span>
            </div>
          ) : searchResult ? (
            <div className="max-w-4xl mx-auto space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-foreground">
                  {tr(
                    `Tìm thấy ${searchResult.totalSources} đoạn hội thoại phù hợp`,
                    `Found ${searchResult.totalSources} matching transcript segments`
                  )}
                </p>
                {renderSearchModeBadge(searchResult.searchMode)}
              </div>
              {searchResult.sources.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                  {tr(
                    "Không tìm thấy đoạn transcript nào khớp với nội dung tìm kiếm.",
                    "No matching transcript segments found."
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-2xs">
                  <RagSourcesAccordion
                    sources={searchResult.sources}
                    matchedMeetings={searchResult.matchedMeetings}
                    defaultExpanded
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3 py-10">
              <div className="size-12 rounded-2xl bg-gradient-to-br from-primary/15 to-cyan-500/15 text-primary border border-primary/20 flex items-center justify-center">
                <Search className="size-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-foreground">
                  {tr("Tìm kiếm ngữ nghĩa nhanh", "Fast Semantic Search")}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {tr(
                    "Nhập câu nói hoặc ý chính bạn nhớ mang máng để tìm ngay cuộc họp và mốc thời gian mà không cần chờ AI tổng hợp.",
                    "Enter a phrase or idea you remember to locate the exact meeting and timestamp instantly."
                  )}
                </p>
              </div>
            </div>
          )
        ) : isLoadingMessages && activeSessionId ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="size-5 animate-spin text-primary" />
            <span>{tr("Đang tải lịch sử hội thoại...", "Loading conversation...")}</span>
          </div>
        ) : messages.length === 0 && !optimisticQuestion ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto space-y-5 py-6">
            <div className="space-y-2.5">
              <div className="size-14 mx-auto rounded-2xl bg-gradient-to-br from-primary to-sky-500 text-white shadow-lg shadow-primary/20 flex items-center justify-center">
                <Bot className="size-7" />
              </div>
              <h3 className="text-base sm:text-lg font-bold text-foreground">
                {tr(
                  "Xin chào! Tôi có thể giúp gì cho bạn?",
                  "Hi! How can I help with your meetings?"
                )}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-md mx-auto">
                {tr(
                  "Hãy hỏi tự nhiên về nội dung các cuộc họp. Tôi sẽ tìm transcript liên quan, tóm tắt câu trả lời và đính kèm mốc thời gian để bạn nghe lại ngay.",
                  "Ask naturally about any meeting. I'll find relevant transcripts, summarize the answer, and attach timestamps so you can jump right in."
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 w-full">
              {suggestedPrompts.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => submitQuestion(item.text)}
                    className="group flex items-start gap-3 text-left rounded-2xl border border-border/80 bg-card/80 hover:border-primary/45 hover:bg-primary/5 hover:shadow-xs px-3.5 py-2.5 transition-all cursor-pointer"
                  >
                    <div className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white transition-colors shrink-0 mt-0.5">
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-primary">
                        {item.title}
                      </p>
                      <p className="text-xs text-foreground/90 mt-0.5 leading-snug">
                        “{item.text}”
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-4">
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              const isLastAssistant =
                !isUser &&
                idx === messages.length - 1 &&
                latestAskResponse &&
                latestAskResponse.sessionId === msg.sessionId;
              const isCopied = copiedId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex gap-2.5",
                    isUser ? "justify-end" : "justify-start"
                  )}
                >
                  {!isUser && (
                    <div className="size-8 rounded-xl bg-gradient-to-br from-primary to-sky-500 text-white shadow-2xs flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="size-4" />
                    </div>
                  )}

                  <div
                    className={cn(
                      "rounded-2xl px-4 py-3 text-xs sm:text-[13px]",
                      isUser
                        ? "max-w-[82%] bg-gradient-to-br from-primary to-sky-600 text-white rounded-tr-sm shadow-sm"
                        : "w-full max-w-[90%] bg-card border border-border/80 text-foreground rounded-tl-sm shadow-2xs"
                    )}
                  >
                    {isUser ? (
                      <>
                        <p className="whitespace-pre-wrap leading-relaxed">
                          {msg.content}
                        </p>
                        <p className="text-[10px] text-white/75 text-right mt-1">
                          {formatMsgTime(msg.createdAt)}
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-primary">
                              ICAMS AI
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              {formatMsgTime(msg.createdAt)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {renderSearchModeBadge(msg.searchMode)}
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.id, msg.content)}
                              className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[10px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                              title={tr("Sao chép câu trả lời", "Copy answer")}
                            >
                              {isCopied ? (
                                <Check className="size-3 text-emerald-500" />
                              ) : (
                                <Copy className="size-3" />
                              )}
                            </button>
                          </div>
                        </div>

                        <RagMarkdownContent content={msg.content} />

                        <RagSourcesAccordion
                          sources={msg.sources || []}
                          matchedMeetings={
                            isLastAssistant
                              ? latestAskResponse.matchedMeetings
                              : undefined
                          }
                        />
                      </>
                    )}
                  </div>

                  {isUser && (
                    <div className="size-8 rounded-xl bg-muted text-muted-foreground border border-border flex items-center justify-center shrink-0 mt-0.5">
                      <UserIcon className="size-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {optimisticQuestion && (
              <div className="flex gap-2.5 justify-end">
                <div className="max-w-[82%] rounded-2xl rounded-tr-sm bg-gradient-to-br from-primary to-sky-600 text-white px-4 py-3 text-xs sm:text-[13px] shadow-sm">
                  <p className="whitespace-pre-wrap leading-relaxed">
                    {optimisticQuestion}
                  </p>
                </div>
                <div className="size-8 rounded-xl bg-muted text-muted-foreground border border-border flex items-center justify-center shrink-0 mt-0.5">
                  <UserIcon className="size-4" />
                </div>
              </div>
            )}

            {askMutation.isPending && (
              <div className="flex gap-2.5 justify-start">
                <div className="size-8 rounded-xl bg-gradient-to-br from-primary to-sky-500 text-white shadow-2xs flex items-center justify-center shrink-0">
                  <Bot className="size-4" />
                </div>
                <div className="rounded-2xl rounded-tl-sm border border-border/80 bg-card px-4 py-3 text-xs text-muted-foreground flex items-center gap-2.5 shadow-2xs">
                  <div className="flex items-center gap-1">
                    <span className="size-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
                    <span className="size-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
                    <span className="size-1.5 rounded-full bg-primary animate-bounce" />
                  </div>
                  <span>
                    {tr(
                      "AI đang đọc transcript và tổng hợp câu trả lời...",
                      "AI is reading transcripts and preparing your answer..."
                    )}
                  </span>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Composer Input */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-border/70 bg-card/60 px-3.5 py-3"
      >
        <div className="max-w-4xl mx-auto space-y-1.5">
          <div className="flex items-end gap-2 rounded-2xl border border-border/90 bg-background p-2 shadow-xs transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
            <textarea
              rows={compact ? 1 : 2}
              value={question}
              disabled={isBusy}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder={
                mode === "ask"
                  ? tr(
                      "Hỏi về nội dung cuộc họp, người phụ trách, quyết định...",
                      "Ask about meeting content, owners, decisions..."
                    )
                  : tr(
                      "Nhập từ khóa hoặc câu nói muốn tìm nhanh...",
                      "Enter keywords or phrases to quick-search..."
                    )
              }
              className="flex-1 resize-none bg-transparent px-2 py-1.5 text-xs sm:text-[13px] outline-none disabled:opacity-60 max-h-28"
            />
            <Button
              type="submit"
              disabled={isBusy || !question.trim()}
              size="sm"
              className="h-9 px-3.5 rounded-xl text-xs font-semibold gap-1.5 shrink-0 bg-gradient-to-r from-primary to-sky-500 text-white shadow-2xs hover:opacity-95 cursor-pointer"
            >
              {isBusy ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : mode === "ask" ? (
                <Send className="size-3.5" />
              ) : (
                <Search className="size-3.5" />
              )}
              <span className="hidden sm:inline">
                {mode === "ask" ? tr("Gửi", "Send") : tr("Tìm", "Search")}
              </span>
            </Button>
          </div>
          {!compact && (
            <p className="text-[10px] text-muted-foreground text-center">
              {tr(
                "Nhấn Enter để gửi • Shift + Enter để xuống dòng",
                "Press Enter to send • Shift + Enter for new line"
              )}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
