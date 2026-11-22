import { CheckCircle2, AudioLines, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/shared/i18n";

export interface GuestMeetingStatusBadgeProps {
  embedding?: string | null;
  audioUrl?: string | null;
  className?: string;
}

export function GuestMeetingStatusBadge({
  embedding,
  audioUrl,
  className,
}: GuestMeetingStatusBadgeProps) {
  const { tr } = useTranslation();
  const hasEmbedding = Boolean(embedding && embedding.trim().length > 2);
  const hasAudio = Boolean(audioUrl && audioUrl.trim().length > 0);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shadow-2xs whitespace-nowrap",
        hasEmbedding
          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
          : hasAudio
          ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
          : "bg-muted text-muted-foreground border-border/70",
        className
      )}
    >
      {hasEmbedding ? (
        <CheckCircle2 className="size-3 shrink-0" />
      ) : hasAudio ? (
        <Volume2 className="size-3 shrink-0" />
      ) : (
        <AudioLines className="size-3 shrink-0 opacity-70" />
      )}
      <span>
        {hasEmbedding
          ? tr("Đã có giọng nói", "Voice Ready")
          : hasAudio
          ? tr("Đã có file giọng nói", "Audio Uploaded")
          : tr("Chưa có giọng nói", "No Voice")}
      </span>
    </span>
  );
}
