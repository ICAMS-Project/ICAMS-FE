import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FolderOpen,
  Quote,
} from "lucide-react";
import { useTranslation } from "@/shared/i18n";
import { formatTimestamp, groupSourcesToMatchedMeetings } from "../utils";
import type { RagMatchedMeeting, RagSourceItem } from "../types";

interface RagSourcesAccordionProps {
  sources: RagSourceItem[];
  matchedMeetings?: RagMatchedMeeting[];
  defaultExpanded?: boolean;
}

export function RagSourcesAccordion({
  sources,
  matchedMeetings,
  defaultExpanded = false,
}: RagSourcesAccordionProps) {
  const { tr, isEnglish } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(defaultExpanded);

  if (!sources || sources.length === 0) return null;

  const meetings =
    matchedMeetings && matchedMeetings.length > 0
      ? matchedMeetings
      : groupSourcesToMatchedMeetings(sources);

  const routePrefix = location.pathname.startsWith("/admin") ? "/admin" : "";

  const openMeetingAt = (meetingId: string | null, startTime: number | null) => {
    if (!meetingId) return;
    const sec = startTime !== null ? Math.max(0, Math.floor(startTime)) : 0;
    navigate(`${routePrefix}/meetings/${meetingId}?tab=minutes&t=${sec}`);
  };

  const formatMeetingDate = (iso: string | null) => {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleDateString(isEnglish ? "en-GB" : "vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return "";
    }
  };

  return (
    <div className="mt-3.5 space-y-3 border-t border-border/60 pt-3">
      {/* Thẻ Cuộc họp liên quan */}
      {meetings.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
            <span>{tr("Cuộc họp liên quan", "Related Meetings")}</span>
            <span className="rounded-full bg-muted px-1.5 py-0.2 text-[10px] font-bold text-foreground">
              {meetings.length}
            </span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {meetings.map((m) => {
              const scorePct = Math.round((m.bestScore || 0) * 100);
              const dateLabel = formatMeetingDate(m.meetingDate);
              return (
                <button
                  key={m.meetingInformationId}
                  type="button"
                  onClick={() => openMeetingAt(m.meetingInformationId, m.topStartTime)}
                  className="group text-left rounded-xl border border-border/80 bg-background/90 hover:border-primary/45 hover:bg-primary/5 hover:-translate-y-0.5 hover:shadow-sm p-3 transition-all cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-foreground group-hover:text-primary line-clamp-1">
                      {m.meetingTitle || tr("Cuộc họp", "Meeting")}
                    </p>
                    <span className="shrink-0 inline-flex items-center rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-bold">
                      {scorePct}%
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1.5 text-[10px] text-muted-foreground">
                    {m.workspaceName && (
                      <span className="inline-flex items-center gap-1">
                        <FolderOpen className="size-3" />
                        {m.workspaceName}
                      </span>
                    )}
                    {dateLabel && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="size-3" />
                        {dateLabel}
                      </span>
                    )}
                    {m.topStartTime !== null && (
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-primary bg-primary/10 px-1.5 py-0.2 rounded">
                        <Clock className="size-2.5" />
                        {formatTimestamp(m.topStartTime)}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
                    <span className="truncate">
                      {m.matchedSegmentsCount}{" "}
                      {tr("đoạn hội thoại khớp", "matched segments")}
                    </span>
                    <span className="inline-flex items-center gap-1 text-primary font-semibold shrink-0 opacity-85 group-hover:opacity-100">
                      {tr("Nghe lại", "Jump to")}
                      <ExternalLink className="size-2.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Accordion trích dẫn chi tiết */}
      <div>
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/8 hover:bg-primary/15 px-3 py-1 text-[11px] font-semibold text-primary transition-colors cursor-pointer"
        >
          <Quote className="size-3" />
          <span>
            {tr(
              `Xem các đoạn trích dẫn (${sources.length})`,
              `View cited excerpts (${sources.length})`
            )}
          </span>
          {isOpen ? (
            <ChevronUp className="size-3.5" />
          ) : (
            <ChevronDown className="size-3.5" />
          )}
        </button>

        {isOpen && (
          <div className="mt-2.5 space-y-2.5">
            {sources.map((src, idx) => {
              const scorePct = Math.round((src.score || 0) * 100);
              const speakerInitial = (src.speaker || "U").trim().charAt(0).toUpperCase();
              return (
                <div
                  key={`${src.transcriptId}-${idx}`}
                  className="rounded-xl border border-border/80 bg-muted/20 p-3 text-xs space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary/15 text-[10px] font-bold text-primary shrink-0">
                        {speakerInitial}
                      </span>
                      <span className="font-semibold text-foreground">
                        {src.speaker || tr("Người nói", "Speaker")}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          openMeetingAt(src.meetingInformationId, src.startTime)
                        }
                        className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer"
                        title={tr("Nhảy tới mốc thời gian này", "Jump to timestamp")}
                      >
                        {formatTimestamp(src.startTime)}
                      </button>
                      {src.meetingTitle && (
                        <button
                          type="button"
                          onClick={() =>
                            openMeetingAt(src.meetingInformationId, src.startTime)
                          }
                          className="text-[11px] text-muted-foreground hover:text-primary hover:underline truncate max-w-[240px] cursor-pointer"
                        >
                          {src.meetingTitle}
                        </button>
                      )}
                    </div>

                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                      {scorePct}% {tr("khớp", "match")}
                    </span>
                  </div>

                  {/* Context before + matched transcript + context after */}
                  <div className="space-y-1.5 text-[11.5px] leading-relaxed pl-2 border-l-2 border-border">
                    {(src.contextBefore || []).map((c, cIdx) => (
                      <p key={`b-${cIdx}`} className="text-muted-foreground/90">
                        <span className="font-medium">{c.speaker}:</span>{" "}
                        {c.text}{" "}
                        <span className="font-mono text-[10px] opacity-70">
                          ({formatTimestamp(c.startTime)})
                        </span>
                      </p>
                    ))}

                    <p className="rounded-lg bg-primary/10 border border-primary/25 px-3 py-2 text-foreground font-medium shadow-2xs">
                      <span className="font-bold text-primary">
                        {src.speaker}:
                      </span>{" "}
                      {src.transcriptText}
                    </p>

                    {(src.contextAfter || []).map((c, cIdx) => (
                      <p key={`a-${cIdx}`} className="text-muted-foreground/90">
                        <span className="font-medium">{c.speaker}:</span>{" "}
                        {c.text}{" "}
                        <span className="font-mono text-[10px] opacity-70">
                          ({formatTimestamp(c.startTime)})
                        </span>
                      </p>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
