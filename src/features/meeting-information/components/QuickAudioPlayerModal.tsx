import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Calendar,
  ArrowRight,
  Headphones,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import type { MeetingInformation } from "../types";
import { getMeetingAudioInfo } from "../utils/audio";
import { MeetingAudioPlayer } from "./MeetingAudioPlayer";

interface QuickAudioPlayerModalProps {
  meeting: MeetingInformation | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const QuickAudioPlayerModal: React.FC<QuickAudioPlayerModalProps> = ({
  meeting,
  open,
  onOpenChange,
}) => {
  const { tr, isEnglish } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith("/admin");

  if (!meeting) return null;

  const audioInfo = getMeetingAudioInfo(meeting);

  const meetingDate = meeting.scheduledStart
    ? new Date(meeting.scheduledStart).toLocaleDateString(isEnglish ? "en-GB" : "vi-VN", {
        weekday: "long",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : tr("Chưa đặt lịch", "Unscheduled");

  const meetingTime = meeting.scheduledStart
    ? new Date(meeting.scheduledStart).toLocaleTimeString(isEnglish ? "en-GB" : "vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const detailUrl = meeting.workspaceId
    ? isAdminPath
      ? `/admin/workspaces/${meeting.workspaceId}/meetings/${meeting.id}`
      : `/workspaces/${meeting.workspaceId}/meetings/${meeting.id}`
    : isAdminPath
    ? `/admin/meetings/${meeting.id}`
    : `/meetings/${meeting.id}`;

  const handleGoToDetail = () => {
    onOpenChange(false);
    navigate(detailUrl);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-3xl max-h-[90vh] overflow-y-auto overflow-x-hidden rounded-3xl p-6 sm:p-7">
        <DialogHeader className="space-y-2 pb-3 border-b border-border/70">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              <Headphones className="size-3.5" />
              <span>{tr("Nghe Bản Ghi Âm Cuộc Họp", "Listen to Meeting Recording")}</span>
            </span>
          </div>

          <DialogTitle className="text-xl sm:text-2xl font-bold tracking-tight text-foreground break-words pt-0.5">
            {meeting.title}
          </DialogTitle>

          <DialogDescription className="text-xs text-muted-foreground flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground bg-muted/50 px-2.5 py-1 rounded-lg border border-border/60">
              <Calendar className="size-3.5 text-primary" />
              <span>{meetingDate}</span>
              {meetingTime && <span className="text-muted-foreground">({meetingTime})</span>}
            </span>
            {meeting.workspace?.name && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted/40 border border-border/60 text-foreground/90 font-medium">
                {tr("Không gian:", "Workspace:")} <strong>{meeting.workspace.name}</strong>
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Audio Player Card */}
          {audioInfo.hasAudio && audioInfo.audioUrl ? (
            <MeetingAudioPlayer
              src={audioInfo.audioUrl}
              title={audioInfo.fileName}
              fileSize={audioInfo.fileSize}
              duration={audioInfo.durationSeconds}
              uploadedBy={audioInfo.uploadedBy}
              uploadedAt={audioInfo.uploadedAt}
              variant="card"
              autoPlay={false}
            />
          ) : (
            <div className="p-8 text-center rounded-2xl bg-muted/20 border border-dashed border-border text-muted-foreground">
              <p className="text-xs">{tr("Cuộc họp này chưa có file ghi âm âm thanh nào được tải lên.", "No audio recording has been uploaded for this meeting yet.")}</p>
            </div>
          )}

          {/* Meeting description snippet if present */}
          {meeting.description && (
            <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/70 text-xs space-y-1">
              <span className="font-bold text-foreground">{tr("Nội dung cuộc họp:", "Meeting Description:")}</span>
              <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
                {meeting.description}
              </p>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-border/70">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-9 px-4 text-xs rounded-xl cursor-pointer"
          >
            {tr("Đóng", "Close")}
          </Button>

          {!isAdminPath && (
            <Button
              type="button"
              onClick={handleGoToDetail}
              className="h-9 px-4 text-xs font-bold rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 text-white gap-1.5 shadow-sm cursor-pointer"
            >
              <span>{tr("Vào xem chi tiết & AI", "View Details & AI")}</span>
              <ArrowRight className="size-3.5" />
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
