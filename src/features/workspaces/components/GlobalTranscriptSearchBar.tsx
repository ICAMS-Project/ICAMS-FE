import { useState, useRef, type FormEvent, type ChangeEvent } from "react";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { Search, Calendar, ArrowRight, X } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/shared/i18n";
import {
  searchWorkspaceTranscriptsSchema,
  MAX_SEARCH_KEYWORD_LENGTH,
  isValidIsoCalendarDate,
} from "../schema";

interface GlobalTranscriptSearchBarProps {
  className?: string;
}

export function GlobalTranscriptSearchBar({
  className = "",
}: GlobalTranscriptSearchBarProps) {
  const { t, tr } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);
  const startDateRef = useRef<HTMLInputElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);

  const isSearchPage =
    location.pathname.includes("/workspaces/transcripts/search") ||
    location.pathname === "/search" ||
    location.pathname === "/admin/search";

  const [keyword, setKeyword] = useState(() =>
    isSearchPage ? searchParams.get("q") || "" : ""
  );
  const [startDate, setStartDate] = useState(() =>
    isSearchPage ? searchParams.get("startDate") || "" : ""
  );
  const [endDate, setEndDate] = useState(() =>
    isSearchPage ? searchParams.get("endDate") || "" : ""
  );

  // Đồng bộ giá trị trên thanh search header khi URL search params thay đổi ở trang kết quả tìm kiếm
  const urlQ = searchParams.get("q") || "";
  const urlStart = searchParams.get("startDate") || "";
  const urlEnd = searchParams.get("endDate") || "";
  const urlSyncKey = isSearchPage ? `${urlQ}|${urlStart}|${urlEnd}` : "";
  const [prevUrlSyncKey, setPrevUrlSyncKey] = useState(urlSyncKey);
  if (isSearchPage && urlSyncKey !== prevUrlSyncKey) {
    setPrevUrlSyncKey(urlSyncKey);
    setKeyword(urlQ);
    setStartDate(urlStart);
    setEndDate(urlEnd);
  }

  // Kiểm tra nhanh xem người dùng có đang nhập startDate > endDate (ví dụ startDate ngày 12, endDate ngày 11) không
  const isDateOrderInvalid = Boolean(
    startDate &&
      endDate &&
      isValidIsoCalendarDate(startDate) &&
      isValidIsoCalendarDate(endDate) &&
      Date.parse(`${startDate}T00:00:00Z`) > Date.parse(`${endDate}T00:00:00Z`)
  );

  const handleKeywordChange = (e: ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    if (rawValue.length > MAX_SEARCH_KEYWORD_LENGTH) {
      setKeyword(rawValue.slice(0, MAX_SEARCH_KEYWORD_LENGTH));
      toast.warning(
        tr(
          `Từ khóa tìm kiếm không được vượt quá ${MAX_SEARCH_KEYWORD_LENGTH} ký tự.`,
          `Search keyword cannot exceed ${MAX_SEARCH_KEYWORD_LENGTH} characters.`
        ),
        { id: "search-keyword-max-length" }
      );
      return;
    }
    setKeyword(rawValue);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();

    const trimmedKeyword = keyword.trim();
    const trimmedStartDate = startDate.trim();
    const trimmedEndDate = endDate.trim();

    if (!trimmedKeyword) {
      toast.warning(
        tr(
          "Vui lòng nhập từ khóa để tìm kiếm cuộc họp, bản ghi transcript.",
          "Please enter a keyword to search meetings and transcripts."
        )
      );
      inputRef.current?.focus();
      return;
    }

    if (trimmedKeyword.length > MAX_SEARCH_KEYWORD_LENGTH) {
      toast.error(
        tr(
          `Từ khóa tìm kiếm không được vượt quá ${MAX_SEARCH_KEYWORD_LENGTH} ký tự.`,
          `Search keyword cannot exceed ${MAX_SEARCH_KEYWORD_LENGTH} characters.`
        )
      );
      inputRef.current?.focus();
      return;
    }

    if (!trimmedStartDate) {
      toast.warning(
        tr(
          "Vui lòng chọn ngày bắt đầu (Start Date) trước khi tìm kiếm.",
          "Please select a Start Date before searching."
        )
      );
      startDateRef.current?.focus();
      return;
    }

    if (!trimmedEndDate) {
      toast.warning(
        tr(
          "Vui lòng chọn ngày kết thúc (End Date) trước khi tìm kiếm.",
          "Please select an End Date before searching."
        )
      );
      endDateRef.current?.focus();
      return;
    }

    const parsed = searchWorkspaceTranscriptsSchema.safeParse({
      q: trimmedKeyword,
      startDate: trimmedStartDate,
      endDate: trimmedEndDate,
    });

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const field = firstIssue?.path?.[0];

      if (field === "startDate" && isDateOrderInvalid) {
        toast.error(
          tr(
            "Ngày bắt đầu (Start Date) không được lớn hơn ngày kết thúc (End Date).",
            "Start Date cannot be later than End Date."
          )
        );
        startDateRef.current?.focus();
        return;
      }

      if (field === "startDate") {
        toast.error(
          tr(
            "Ngày bắt đầu (Start Date) không hợp lệ.",
            "Invalid Start Date."
          )
        );
        startDateRef.current?.focus();
        return;
      }

      if (field === "endDate") {
        toast.error(
          tr(
            "Ngày kết thúc (End Date) không hợp lệ.",
            "Invalid End Date."
          )
        );
        endDateRef.current?.focus();
        return;
      }

      toast.error(
        tr("Thông tin tìm kiếm không hợp lệ.", "Invalid search parameters.")
      );
      inputRef.current?.focus();
      return;
    }

    const params = new URLSearchParams();
    params.set("q", parsed.data.q);
    params.set("startDate", parsed.data.startDate);
    params.set("endDate", parsed.data.endDate);

    const isAdminPath = location.pathname.startsWith("/admin");
    const targetPath = isAdminPath
      ? "/admin/workspaces/transcripts/search"
      : "/workspaces/transcripts/search";

    navigate(`${targetPath}?${params.toString()}`);
  };

  const handleClear = () => {
    setKeyword("");
    setStartDate("");
    setEndDate("");
    inputRef.current?.focus();
  };

  const hasAnyValue = Boolean(keyword || startDate || endDate);

  return (
    <form
      onSubmit={handleSearchSubmit}
      noValidate
      className={`group flex h-10 w-full items-center rounded-full border ${
        isDateOrderInvalid
          ? "border-destructive/70 focus-within:border-destructive focus-within:ring-destructive/20"
          : "border-border focus-within:border-primary focus-within:ring-primary/15"
      } bg-muted/40 pl-1.5 pr-2 text-sm transition-all focus-within:bg-background focus-within:ring-2 ${className}`}
    >
      {/* Nút kính lúp (Submit) */}
      <button
        type="submit"
        title={tr("Tìm kiếm (Enter)", "Search (Enter)")}
        aria-label={tr("Tìm kiếm", "Search")}
        className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary focus:outline-none"
      >
        <Search className="size-4" />
      </button>

      {/* Ô nhập từ khóa (Keyword) - Giới hạn độ dài theo schema */}
      <input
        ref={inputRef}
        type="text"
        spellCheck={false}
        value={keyword}
        onChange={handleKeywordChange}
        placeholder={t("nav.globalSearchPlaceholder")}
        className="h-full min-w-[140px] flex-1 bg-transparent px-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground outline-none"
      />

      {/* Vách ngăn */}
      <div className="mx-1.5 h-5 w-px shrink-0 bg-border/80 hidden sm:block" />

      {/* Cụm chọn Start Date & End Date (Bắt buộc & kiểm tra schema) */}
      <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
        <Calendar
          className={`size-3.5 shrink-0 ${
            isDateOrderInvalid ? "text-destructive" : "text-primary/80"
          }`}
        />
        <div className="flex items-center gap-1.5">
          <input
            ref={startDateRef}
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            title={tr("Từ ngày (Start date) *", "Start date *")}
            aria-label={tr("Từ ngày", "Start date")}
            className={`h-7 w-[118px] rounded-lg border border-border/60 bg-background/70 dark:bg-muted/60 px-2 text-[11px] font-medium outline-none transition-colors hover:border-primary/50 focus:border-primary cursor-pointer dark:[color-scheme:dark] [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-75 hover:[&::-webkit-calendar-picker-indicator]:opacity-100 ${
              isDateOrderInvalid
                ? "text-destructive font-semibold border-destructive/60"
                : "text-foreground"
            }`}
          />
          <ArrowRight
            className={`size-3 shrink-0 ${
              isDateOrderInvalid
                ? "text-destructive"
                : "text-muted-foreground"
            }`}
          />
          <input
            ref={endDateRef}
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            title={tr("Đến ngày (End date) *", "End date *")}
            aria-label={tr("Đến ngày", "End date")}
            className={`h-7 w-[118px] rounded-lg border border-border/60 bg-background/70 dark:bg-muted/60 px-2 text-[11px] font-medium outline-none transition-colors hover:border-primary/50 focus:border-primary cursor-pointer dark:[color-scheme:dark] [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-75 hover:[&::-webkit-calendar-picker-indicator]:opacity-100 ${
              isDateOrderInvalid
                ? "text-destructive font-semibold border-destructive/60"
                : "text-foreground"
            }`}
          />
        </div>
      </div>

      {/* Nút xóa nhanh (Clear) */}
      {hasAnyValue && (
        <button
          type="button"
          onClick={handleClear}
          title={tr("Xóa bộ lọc tìm kiếm", "Clear search filters")}
          className="ml-1 flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <X className="size-3.5" />
        </button>
      )}
    </form>
  );
}
