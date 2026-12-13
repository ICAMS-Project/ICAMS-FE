import { useState, useMemo } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  Search,
  Calendar,
  Clock,
  Folder,
  FileAudio,
  ArrowUpRight,
  RefreshCw,
  SlidersHorizontal,
  Layers,
  ListFilter,
  User,
  MessageSquareQuote,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import { useAuthStore } from "@/features/auth/store";
import { isSystemAdmin } from "@/shared/utils/role";
import { useSearchWorkspaceTranscripts, useMyWorkspaces } from "../hooks";
import { useMeetingInformation } from "@/features/meeting-information";
import {
  searchWorkspaceTranscriptsSchema,
  MAX_SEARCH_KEYWORD_LENGTH,
  isValidIsoCalendarDate,
} from "../schema";
import type { WorkspaceTranscriptSearchItem } from "../types";

function formatAudioTimestamp(seconds?: number): string {
  if (typeof seconds !== "number" || Number.isNaN(seconds) || seconds < 0) {
    return "00:00";
  }
  const totalSec = Math.floor(seconds);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatDateTime(isoString?: string, locale = "vi-VN"): string {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInitials(name?: string): string {
  if (!name || !name.trim()) return "U";
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(-2)
    .join("")
    .toUpperCase();
}

function HighlightedTranscript({
  text,
  keyword,
}: {
  text: string;
  keyword: string;
}) {
  const cleanQuery = keyword.trim();
  if (!cleanQuery || !text) {
    return <>{text}</>;
  }

  const escaped = cleanQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "gi");
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === cleanQuery.toLowerCase() ? (
          <mark
            key={index}
            className="rounded-md bg-amber-300/45 dark:bg-amber-400/25 px-1.5 py-0.5 font-semibold text-foreground ring-1 ring-amber-400/50"
          >
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </>
  );
}

export default function TranscriptSearchPage() {
  const { tr, language } = useTranslation();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isAdminPath = location.pathname.startsWith("/admin");
  const basePath = isAdminPath ? "/admin/workspaces" : "/workspaces";
  const searchReturnUrl = `${location.pathname}${location.search}`;

  const { user, role, userId: storeUserId } = useAuthStore();
  const currentUserId = String(user?.id || storeUserId || "").trim();
  const isAdmin = isSystemAdmin(user?.role || role);

  const { data: rawMyWorkspaces } = useMyWorkspaces();
  const { data: allMeetings = [] } = useMeetingInformation();

  const accessibleWorkspaceIds = useMemo(() => {
    const set = new Set<string>();
    const list = Array.isArray(rawMyWorkspaces)
      ? rawMyWorkspaces
      : Array.isArray((rawMyWorkspaces as unknown as { data?: unknown })?.data)
      ? ((rawMyWorkspaces as unknown as { data: Array<{ id: string }> }).data)
      : [];
    list.forEach((w) => {
      if (w?.id) set.add(String(w.id));
    });
    return set;
  }, [rawMyWorkspaces]);

  const accessibleMeetingIds = useMemo(() => {
    const set = new Set<string>();
    if (!currentUserId) return set;
    allMeetings.forEach((m) => {
      if (m.workspaceId && accessibleWorkspaceIds.has(String(m.workspaceId))) {
        set.add(String(m.id));
        return;
      }
      if (String(m.creatorId || "") === currentUserId) {
        set.add(String(m.id));
        return;
      }
      const members =
        m.meetingUsers || m.users || [];
      if (members.some((u) => String(u.userId) === currentUserId)) {
        set.add(String(m.id));
      }
    });
    return set;
  }, [allMeetings, accessibleWorkspaceIds, currentUserId]);

  // Query parameters từ URL (được điều khiển bởi thanh tìm kiếm trên Header)
  const queryKeyword = (searchParams.get("q") || "").trim();
  const queryStartDate = (searchParams.get("startDate") || "").trim();
  const queryEndDate = (searchParams.get("endDate") || "").trim();
  const queryDate = (searchParams.get("date") || "").trim();

  const hasAnySearchParams = Boolean(
    queryKeyword || queryStartDate || queryEndDate
  );

  const schemaValidation = useMemo(
    () =>
      searchWorkspaceTranscriptsSchema.safeParse({
        q: queryKeyword,
        startDate: queryStartDate,
        endDate: queryEndDate,
        date: queryDate || undefined,
      }),
    [queryKeyword, queryStartDate, queryEndDate, queryDate]
  );

  const hasValidSearchParams = schemaValidation.success;

  const schemaErrorMessage = useMemo(() => {
    if (schemaValidation.success || !hasAnySearchParams) return null;
    if (!queryKeyword) {
      return tr(
        "Vui lòng nhập từ khóa tìm kiếm.",
        "Please enter a search keyword."
      );
    }
    if (queryKeyword.length > MAX_SEARCH_KEYWORD_LENGTH) {
      return tr(
        `Từ khóa tìm kiếm quá dài (tối đa ${MAX_SEARCH_KEYWORD_LENGTH} ký tự).`,
        `Search keyword is too long (maximum ${MAX_SEARCH_KEYWORD_LENGTH} characters).`
      );
    }
    if (!queryStartDate) {
      return tr(
        "Vui lòng chọn ngày bắt đầu (Start Date).",
        "Please select a Start Date."
      );
    }
    if (!isValidIsoCalendarDate(queryStartDate)) {
      return tr(
        "Ngày bắt đầu (Start Date) không đúng định dạng hoặc không hợp lệ.",
        "Start Date is invalid."
      );
    }
    if (!queryEndDate) {
      return tr(
        "Vui lòng chọn ngày kết thúc (End Date).",
        "Please select an End Date."
      );
    }
    if (!isValidIsoCalendarDate(queryEndDate)) {
      return tr(
        "Ngày kết thúc (End Date) không đúng định dạng hoặc không hợp lệ.",
        "End Date is invalid."
      );
    }
    if (
      Date.parse(`${queryStartDate}T00:00:00Z`) >
      Date.parse(`${queryEndDate}T00:00:00Z`)
    ) {
      return tr(
        "Ngày bắt đầu (Start Date) không được lớn hơn ngày kết thúc (End Date).",
        "Start Date cannot be later than End Date."
      );
    }
    return tr(
      "Vui lòng nhập đầy đủ và hợp lệ Từ khóa, Start Date và End Date.",
      "Please provide a valid Keyword, Start Date, and End Date."
    );
  }, [
    schemaValidation,
    hasAnySearchParams,
    queryKeyword,
    queryStartDate,
    queryEndDate,
    tr,
  ]);

  // Bộ lọc phụ trên tập kết quả trả về
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>("ALL");
  const [selectedMeetingId, setSelectedMeetingId] = useState<string>("ALL");
  const [selectedSpeaker, setSelectedSpeaker] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"newest" | "time_asc">("newest");
  const [groupByMeeting, setGroupByMeeting] = useState<boolean>(false);

  const filterResetKey = `${queryKeyword}|${queryStartDate}|${queryEndDate}`;
  const [prevFilterResetKey, setPrevFilterResetKey] = useState(filterResetKey);
  if (filterResetKey !== prevFilterResetKey) {
    setPrevFilterResetKey(filterResetKey);
    setSelectedWorkspaceId("ALL");
    setSelectedMeetingId("ALL");
    setSelectedSpeaker("ALL");
  }

  const {
    data: rawResults = [],
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useSearchWorkspaceTranscripts(
    {
      q: queryKeyword,
      startDate: queryStartDate || undefined,
      endDate: queryEndDate || undefined,
      date: queryDate || undefined,
    },
    {
      enabled: hasValidSearchParams,
    }
  );

  const results: WorkspaceTranscriptSearchItem[] = useMemo(() => {
    const list = Array.isArray(rawResults) ? rawResults : [];
    if (isAdmin && isAdminPath) return list;
    if (isAdmin) return list;
    return list.filter((item) => {
      const wsId = String(item.workspaceId || item["workspaces-id"] || "");
      const mId = String(item.meetingInformationId || item["meeting-information-id"] || "");
      return (
        (wsId && accessibleWorkspaceIds.has(wsId)) ||
        (mId && accessibleMeetingIds.has(mId))
      );
    });
  }, [rawResults, isAdmin, isAdminPath, accessibleWorkspaceIds, accessibleMeetingIds]);

  // Danh sách Workspace, Meeting, Speaker duy nhất để lọc nhanh
  const workspaceOptions = useMemo(() => {
    const map = new Map<string, string>();
    results.forEach((item) => {
      const wsId = item.workspaceId || item["workspaces-id"];
      const wsName = item.workspaceName || item["workspaces-name"];
      if (wsId && wsName) map.set(wsId, wsName);
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [results]);

  const meetingOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string; workspaceId: string }>();
    results.forEach((item) => {
      const mId = item.meetingInformationId || item["meeting-information-id"];
      const mName = item.meetingInformationName || item["meeting-information-name"];
      const wsId = item.workspaceId || item["workspaces-id"];
      if (
        mId &&
        mName &&
        (selectedWorkspaceId === "ALL" || wsId === selectedWorkspaceId)
      ) {
        map.set(mId, { id: mId, name: mName, workspaceId: wsId });
      }
    });
    return Array.from(map.values());
  }, [results, selectedWorkspaceId]);

  const speakerOptions = useMemo(() => {
    const set = new Set<string>();
    results.forEach((item) => {
      if (item.person && item.person.trim()) {
        set.add(item.person.trim());
      }
    });
    return Array.from(set);
  }, [results]);

  // Áp dụng bộ lọc & sắp xếp trên kết quả
  const filteredResults = useMemo(() => {
    return results
      .filter((item) => {
        const wsId = item.workspaceId || item["workspaces-id"];
        const mId = item.meetingInformationId || item["meeting-information-id"];
        const matchWs =
          selectedWorkspaceId === "ALL" || wsId === selectedWorkspaceId;
        const matchMeeting =
          selectedMeetingId === "ALL" || mId === selectedMeetingId;
        const matchSpeaker =
          selectedSpeaker === "ALL" || item.person === selectedSpeaker;
        return matchWs && matchMeeting && matchSpeaker;
      })
      .sort((a, b) => {
        if (sortBy === "time_asc") {
          return (a.startTime || 0) - (b.startTime || 0);
        }
        return (
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
        );
      });
  }, [
    results,
    selectedWorkspaceId,
    selectedMeetingId,
    selectedSpeaker,
    sortBy,
  ]);

  // Nhóm theo cuộc họp khi bật chế độ Group by Meeting
  const groupedByMeetingList = useMemo(() => {
    const groups = new Map<
      string,
      {
        meetingId: string;
        meetingName: string;
        workspaceId: string;
        workspaceName: string;
        items: WorkspaceTranscriptSearchItem[];
      }
    >();

    filteredResults.forEach((item) => {
      const mId = item.meetingInformationId || item["meeting-information-id"] || "unknown";
      const mName =
        item.meetingInformationName ||
        item["meeting-information-name"] ||
        tr("Cuộc họp không tên", "Untitled Meeting");
      const wsId = item.workspaceId || item["workspaces-id"] || "";
      const wsName =
        item.workspaceName ||
        item["workspaces-name"] ||
        tr("Không gian làm việc", "Workspace");

      if (!groups.has(mId)) {
        groups.set(mId, {
          meetingId: mId,
          meetingName: mName,
          workspaceId: wsId,
          workspaceName: wsName,
          items: [],
        });
      }
      groups.get(mId)!.items.push(item);
    });

    return Array.from(groups.values());
  }, [filteredResults, tr]);

  // Thống kê tổng quan
  const stats = useMemo(() => {
    const totalMatches = results.length;
    const uniqueMeetings = new Set(
      results.map((r) => r.meetingInformationId || r["meeting-information-id"]).filter(Boolean)
    ).size;
    const uniqueWorkspaces = new Set(
      results.map((r) => r.workspaceId || r["workspaces-id"]).filter(Boolean)
    ).size;

    return {
      totalMatches,
      uniqueMeetings,
      uniqueWorkspaces,
    };
  }, [results]);

  const renderResultCard = (item: WorkspaceTranscriptSearchItem) => {
    const wsId = item.workspaceId || item["workspaces-id"];
    const wsName =
      item.workspaceName ||
      item["workspaces-name"] ||
      tr("Không gian làm việc", "Workspace");
    const meetingId = item.meetingInformationId || item["meeting-information-id"];
    const meetingName =
      item.meetingInformationName ||
      item["meeting-information-name"] ||
      tr("Cuộc họp", "Meeting");
    const duration = Math.max(0, (item.endTime || 0) - (item.startTime || 0));
    const transcriptTargetQuery = item.id
      ? `&transcriptId=${encodeURIComponent(item.id)}`
      : "";
    const meetingLink =
      wsId && meetingId
        ? `${basePath}/${wsId}/meetings/${meetingId}?tab=transcripts${transcriptTargetQuery}`
        : meetingId
        ? `/meetings/${meetingId}?tab=transcripts${transcriptTargetQuery}`
        : basePath;

    return (
      <div
        key={item.id}
        className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card/90 backdrop-blur-sm p-5 shadow-xs transition-all duration-200 hover:border-primary/40 hover:shadow-md"
      >
        {/* Top Row: Workspace & Meeting Breadcrumb + Created Time & Relevance */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-border/50">
          <div className="flex flex-wrap items-center gap-2">
            {wsId ? (
              <Link
                to={`${basePath}/${wsId}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/15 transition-colors"
              >
                <Folder className="size-3.5" />
                <span>{wsName}</span>
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                <Folder className="size-3.5" />
                <span>{wsName}</span>
              </span>
            )}

            <span className="text-muted-foreground/40 text-xs font-bold">/</span>

            <Link
              to={meetingLink}
              state={{ fromSearch: searchReturnUrl }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-muted/70 px-2.5 py-1 text-xs font-bold text-foreground hover:bg-primary/10 hover:text-primary transition-colors"
            >
              <FileAudio className="size-3.5 text-primary" />
              <span>{meetingName}</span>
            </Link>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Calendar className="size-3" />
              {formatDateTime(
                item.createdAt,
                language === "vi" ? "vi-VN" : "en-US"
              )}
            </span>
          </div>
        </div>

        {/* Center: Transcript Snippet with Keyword Highlight */}
        <div className="my-4 rounded-xl border-l-4 border-primary bg-muted/35 px-4 py-3.5">
          <div className="flex items-start gap-3">
            <MessageSquareQuote className="mt-0.5 size-4 shrink-0 text-primary/70" />
            <p className="text-sm sm:text-[15px] leading-relaxed font-medium text-foreground">
              “
              <HighlightedTranscript
                text={item.transcriptText}
                keyword={queryKeyword}
              />
              ”
            </p>
          </div>
        </div>

        {/* Bottom Row: Speaker, Timestamp & Open Meeting CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Speaker Chip */}
            <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-background px-2.5 py-1 shadow-2xs">
              <div className="flex size-5 items-center justify-center rounded-full bg-primary/15 text-[10px] font-bold text-primary">
                {getInitials(item.person)}
              </div>
              <span className="text-xs font-semibold text-foreground">
                {item.person || tr("Người nói chưa xác định", "Unknown Speaker")}
              </span>
            </div>

            {/* Audio Timestamp Pill */}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/50 px-2.5 py-1 text-[11px] font-mono font-semibold text-foreground">
              <Clock className="size-3 text-primary" />
              {formatAudioTimestamp(item.startTime)} –{" "}
              {formatAudioTimestamp(item.endTime)}
              <span className="text-muted-foreground font-sans font-normal">
                ({duration.toFixed(1)}s)
              </span>
            </span>
          </div>

          <Link to={meetingLink} state={{ fromSearch: searchReturnUrl }} className="shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto rounded-xl text-xs font-semibold h-8 border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground transition-all"
            >
              {tr("Mở cuộc họp & Transcript", "Open Meeting & Transcript")}
              <ArrowUpRight className="ml-1.5 size-3.5" />
            </Button>
          </Link>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
      {/* ================= PAGE HEADER (UNIFIED, NO DUPLICATE SEARCH BAR) ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 mt-0.5">
            <Search className="size-6" />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                {tr(
                  "Kết quả Tìm kiếm Cuộc họp & Transcript",
                  "Meeting & Transcript Search Results"
                )}
              </h1>
            </div>

            {hasValidSearchParams ? (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-muted-foreground">
                  {tr("Từ khóa:", "Keyword:")}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 font-semibold text-primary border border-primary/20">
                  “{queryKeyword}”
                </span>
                <span className="text-muted-foreground ml-1">
                  {tr("Khoảng thời gian:", "Date range:")}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 font-medium text-foreground border border-border/60">
                  <Calendar className="size-3 text-primary" />
                  {queryStartDate} → {queryEndDate}
                </span>
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-muted-foreground">
                {tr(
                  "Sử dụng thanh tìm kiếm phía trên để nhập từ khóa, ngày bắt đầu (Start Date) và ngày kết thúc (End Date).",
                  "Use the top search bar to enter a keyword, Start Date, and End Date."
                )}
              </p>
            )}
          </div>
        </div>

        {hasValidSearchParams && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="rounded-xl text-xs h-9 self-start sm:self-center"
          >
            <RefreshCw
              className={`mr-2 size-3.5 ${isFetching ? "animate-spin" : ""}`}
            />
            {tr("Làm mới kết quả", "Refresh Results")}
          </Button>
        )}
      </div>

      {/* ================= KPI SUMMARY CARDS ================= */}
      {hasValidSearchParams && !isLoading && results.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-border/70 bg-card/85 backdrop-blur-sm p-4 flex items-center gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <MessageSquareQuote className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {tr("Đoạn Transcript khớp", "Matched Snippets")}
              </p>
              <p className="text-xl font-bold text-foreground">
                {stats.totalMatches}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-border/70 bg-card/85 backdrop-blur-sm p-4 flex items-center gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <FileAudio className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {tr("Cuộc họp tìm thấy", "Matched Meetings")}
              </p>
              <p className="text-xl font-bold text-foreground">
                {stats.uniqueMeetings}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-border/70 bg-card/85 backdrop-blur-sm p-4 flex items-center gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
              <Folder className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {tr("Không gian làm việc", "Workspaces")}
              </p>
              <p className="text-xl font-bold text-foreground">
                {stats.uniqueWorkspaces}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-border/70 bg-card/85 backdrop-blur-sm p-4 flex items-center gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <User className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {tr("Người phát biểu", "Speakers Identified")}
              </p>
              <p className="text-xl font-bold text-foreground">
                {speakerOptions.length}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ================= SECONDARY FILTER & SORT BAR ================= */}
      {hasValidSearchParams && !isLoading && results.length > 0 && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/85 backdrop-blur-sm p-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground px-2">
              <ListFilter className="size-3.5 text-primary" />
              {tr("Lọc nhanh:", "Quick filters:")}
            </div>

            {/* Workspace Filter */}
            <select
              value={selectedWorkspaceId}
              onChange={(e) => {
                setSelectedWorkspaceId(e.target.value);
                setSelectedMeetingId("ALL");
              }}
              className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground outline-none focus:border-primary"
            >
              <option value="ALL">
                {tr("Tất cả Workspace", "All Workspaces")} ({workspaceOptions.length})
              </option>
              {workspaceOptions.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </select>

            {/* Meeting Filter */}
            <select
              value={selectedMeetingId}
              onChange={(e) => setSelectedMeetingId(e.target.value)}
              className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground outline-none focus:border-primary"
            >
              <option value="ALL">
                {tr("Tất cả cuộc họp", "All Meetings")} ({meetingOptions.length})
              </option>
              {meetingOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            {/* Speaker Filter */}
            <select
              value={selectedSpeaker}
              onChange={(e) => setSelectedSpeaker(e.target.value)}
              className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground outline-none focus:border-primary"
            >
              <option value="ALL">
                {tr("Tất cả người nói", "All Speakers")} ({speakerOptions.length})
              </option>
              {speakerOptions.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Sort By */}
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="size-3.5 text-muted-foreground" />
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "newest" | "time_asc")
                }
                className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground outline-none focus:border-primary"
              >
                <option value="newest">
                  {tr("Sắp xếp: Mới nhất", "Sort: Newest")}
                </option>
                <option value="time_asc">
                  {tr("Sắp xếp: Thời điểm phát biểu", "Sort: Audio Timestamp")}
                </option>
              </select>
            </div>

            {/* Group by Meeting Toggle */}
            <Button
              type="button"
              variant={groupByMeeting ? "default" : "outline"}
              size="sm"
              onClick={() => setGroupByMeeting((prev) => !prev)}
              className="h-9 rounded-xl text-xs font-semibold"
            >
              <Layers className="mr-1.5 size-3.5" />
              {tr("Nhóm theo cuộc họp", "Group by Meeting")}
            </Button>
          </div>
        </div>
      )}

      {/* ================= MAIN CONTENT STATES ================= */}
      {!hasValidSearchParams ? (
        <div
          className={`rounded-3xl border border-dashed ${
            schemaErrorMessage
              ? "border-destructive/40 bg-destructive/5"
              : "border-border bg-card/60"
          } p-12 text-center space-y-3`}
        >
          <div
            className={`mx-auto flex size-14 items-center justify-center rounded-2xl ${
              schemaErrorMessage
                ? "bg-destructive/10 text-destructive"
                : "bg-primary/10 text-primary"
            }`}
          >
            <Search className="size-7" />
          </div>
          <h3 className="text-base font-bold text-foreground">
            {schemaErrorMessage ||
              tr(
                "Vui lòng nhập đầy đủ Từ khóa, Start Date và End Date",
                "Please enter Keyword, Start Date, and End Date"
              )}
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
            {tr(
              `Nhập từ khóa (tối đa ${MAX_SEARCH_KEYWORD_LENGTH} ký tự) cùng khoảng ngày hợp lệ (Start Date ≤ End Date) trên thanh tìm kiếm phía trên, sau đó nhấn Enter hoặc biểu tượng kính lúp.`,
              `Enter a keyword (up to ${MAX_SEARCH_KEYWORD_LENGTH} characters) and a valid date range (Start Date ≤ End Date) in the top search bar, then press Enter or click the magnifying glass icon.`
            )}
          </p>
        </div>
      ) : isLoading ? (
        <div className="flex h-72 w-full items-center justify-center rounded-3xl border border-border/60 bg-card/60">
          <div className="flex flex-col items-center gap-3">
            <div className="size-9 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
              {tr(
                "Đang tìm kiếm trong các cuộc họp và bản ghi transcript...",
                "Searching across meetings and transcripts..."
              )}
            </p>
          </div>
        </div>
      ) : isError ? (
        <div className="rounded-3xl border border-destructive/30 bg-destructive/5 p-10 text-center space-y-3">
          <h3 className="text-base font-bold text-destructive">
            {tr(
              "Không thể tải kết quả tìm kiếm",
              "Failed to load search results"
            )}
          </h3>
          <p className="text-xs text-muted-foreground">
            {tr(
              "Đã xảy ra sự cố khi kết nối tới máy chủ tìm kiếm. Vui lòng thử lại.",
              "An error occurred while fetching transcript search results. Please try again."
            )}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="mr-2 size-3.5" />
            {tr("Thử lại", "Try Again")}
          </Button>
        </div>
      ) : filteredResults.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card/60 p-12 text-center space-y-3">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <Search className="size-7" />
          </div>
          <h3 className="text-base font-bold text-foreground">
            {tr(
              "Không tìm thấy kết quả phù hợp",
              "No matching transcripts found"
            )}
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
            {tr(
              `Không có trích đoạn transcript nào khớp với từ khóa "${queryKeyword}" từ ngày ${queryStartDate} đến ${queryEndDate}.`,
              `No transcript snippets matched "${queryKeyword}" between ${queryStartDate} and ${queryEndDate}.`
            )}
          </p>
        </div>
      ) : groupByMeeting ? (
        /* Chế độ Nhóm theo từng cuộc họp */
        <div className="space-y-6">
          {groupedByMeetingList.map((group) => {
            const groupTranscriptIds = group.items
              .map((i) => i.id)
              .filter(Boolean)
              .map((id) => encodeURIComponent(id))
              .join(",");
            const transcriptTargetQuery = groupTranscriptIds
              ? `&transcriptId=${groupTranscriptIds}`
              : "";
            const groupMeetingLink =
              group.workspaceId && group.meetingId
                ? `${basePath}/${group.workspaceId}/meetings/${group.meetingId}?tab=transcripts${transcriptTargetQuery}`
                : `${basePath}`;

            return (
              <div
                key={group.meetingId}
                className="rounded-3xl border border-border/80 bg-card/70 backdrop-blur-sm p-5 sm:p-6 space-y-4 shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/60">
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <FileAudio className="size-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          to={groupMeetingLink}
                          state={{ fromSearch: searchReturnUrl }}
                          className="text-base font-bold text-foreground hover:text-primary transition-colors"
                        >
                          {group.meetingName}
                        </Link>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                          <Folder className="size-3" />
                          {group.workspaceName}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {group.items.length}{" "}
                        {tr(
                          "đoạn phát biểu khớp trong cuộc họp này",
                          "matching utterances in this meeting"
                        )}
                      </p>
                    </div>
                  </div>

                  <Link to={groupMeetingLink} state={{ fromSearch: searchReturnUrl }}>
                    <Button size="sm" className="rounded-xl text-xs h-9">
                      {tr("Đi tới cuộc họp", "Go to Meeting")}
                      <ArrowUpRight className="ml-1.5 size-3.5" />
                    </Button>
                  </Link>
                </div>

                <div className="space-y-3">
                  {group.items.map((item) => renderResultCard(item))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Chế độ Danh sách thẻ tiêu chuẩn */
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <p className="text-xs font-semibold text-muted-foreground">
              {tr("Hiển thị", "Showing")}{" "}
              <span className="text-foreground font-bold">
                {filteredResults.length}
              </span>{" "}
              / {results.length}{" "}
              {tr("kết quả khớp từ khóa", "matching transcript snippets")}
            </p>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <User className="size-3.5 text-primary" />
              <span>
                {speakerOptions.length}{" "}
                {tr("người phát biểu", "speakers identified")}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {filteredResults.map((item) => renderResultCard(item))}
          </div>
        </div>
      )}
    </div>
  );
}
