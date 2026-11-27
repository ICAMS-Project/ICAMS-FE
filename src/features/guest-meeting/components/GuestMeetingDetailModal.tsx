import {
  User,
  Mail,
  Calendar,
  FileText,
  Clock,
  AudioLines,
  Edit,
  Trash2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { GuestMeetingStatusBadge } from "./GuestMeetingStatusBadge";
import { useGuestMeetingDetail } from "../hooks";
import { getGuestAudioUrl } from "../services";
import { useTranslation } from "@/shared/i18n";
import type { GuestMeeting } from "../types";

export interface GuestMeetingDetailModalProps {
  guest: GuestMeeting | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEditClick?: (guest: GuestMeeting) => void;
  onDeleteClick?: (guest: GuestMeeting) => void;
}

const getEmbeddingDimension = (embedding?: string | null): number => {
  if (!embedding) return 0;
  try {
    const parsed = JSON.parse(embedding);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
};

export function GuestMeetingDetailModal({
  guest,
  open,
  onOpenChange,
  onEditClick,
  onDeleteClick,
}: GuestMeetingDetailModalProps) {
  const { tr, isEnglish } = useTranslation();
  const { data: detailGuest } = useGuestMeetingDetail(
    open && guest?.id ? guest.id : undefined
  );

  const activeGuest = detailGuest || guest;
  if (!activeGuest) return null;

  const resolvedAudioUrl = getGuestAudioUrl(activeGuest);

  const dimensionCount = getEmbeddingDimension(activeGuest.embedding);
  const createdAtStr = activeGuest.createdAt
    ? new Date(activeGuest.createdAt).toLocaleString(
        isEnglish ? "en-GB" : "vi-VN"
      )
    : "-";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card border-border shadow-xl">
        <DialogHeader>
          <div className="flex items-start justify-between gap-4 pr-8">
            <div className="flex items-center gap-2.5">
              <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                <User className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-foreground">
                  {activeGuest.name}
                </DialogTitle>
              </div>
            </div>
            <GuestMeetingStatusBadge
              embedding={activeGuest.embedding}
              audioUrl={resolvedAudioUrl}
            />
          </div>
        </DialogHeader>

        <div className="space-y-3.5 py-2 text-xs">
          {/* Linked Meeting */}
          <div className="p-3 rounded-xl bg-muted/40 border border-border/70 space-y-1">
            <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="size-3 text-primary" />
              <span>{tr("Thông tin cuộc họp", "Meeting Information")}</span>
            </div>
            <p className="font-semibold text-foreground text-sm">
              {activeGuest.meetingInformation?.title ||
                `${tr("Cuộc họp ID:", "Meeting ID:")} ${activeGuest.meetingInformationId}`}
            </p>
            {activeGuest.meetingInformation?.scheduledStart && (
              <p className="text-[11px] text-muted-foreground">
                {tr("Thời gian:", "Scheduled:")}{" "}
                {new Date(activeGuest.meetingInformation.scheduledStart).toLocaleString(
                  isEnglish ? "en-GB" : "vi-VN"
                )}
              </p>
            )}
          </div>

          {/* Email & Embedding Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-background border border-border space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1">
                <Mail className="size-3 text-primary" />
                <span>Email</span>
              </span>
              <p className="font-medium text-foreground truncate">
                {activeGuest.email || tr("Chưa cập nhật", "Not provided")}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-background border border-border space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1">
                <AudioLines className="size-3 text-emerald-500" />
                <span>{tr("Vector giọng nói", "Voice Vector")}</span>
              </span>
              <p className="font-medium text-foreground">
                {dimensionCount > 0
                  ? `${dimensionCount} ${tr("chiều (Embedding)", "dimensions")}`
                  : tr("Chưa trích xuất", "Not extracted")}
              </p>
            </div>
          </div>

          {/* Audio Voice Sample Player */}
          {resolvedAudioUrl && (
            <div className="p-3 rounded-xl bg-muted/30 border border-border space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <AudioLines className="size-3.5 text-primary" />
                  <span>{tr("Giọng nói", "Voice")}</span>
                </span>
                {activeGuest.storageObject?.originalFileName && (
                  <span className="text-muted-foreground truncate max-w-[200px] font-mono">
                    {activeGuest.storageObject.originalFileName}
                  </span>
                )}
              </div>
              <audio controls src={resolvedAudioUrl} className="w-full h-9" />
            </div>
          )}

          {/* Note */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="size-3.5 text-primary" />
              <span>{tr("Ghi chú khách mời", "Guest Note")}</span>
            </span>
            <div className="p-3 rounded-xl bg-muted/30 border border-border text-foreground leading-relaxed whitespace-pre-wrap">
              {activeGuest.note || (
                <span className="italic text-muted-foreground">
                  {tr("(Không có ghi chú)", "(No note)")}
                </span>
              )}
            </div>
          </div>

          {/* Created Timestamp */}
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground px-1">
            <Clock className="size-3" />
            <span>
              {tr("Ngày tạo:", "Created:")} {createdAtStr}
            </span>
          </div>
        </div>

        <DialogFooter className="flex items-center justify-between sm:justify-between gap-2 pt-2">
          <div className="flex items-center gap-2">
            {onEditClick && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onEditClick(activeGuest);
                }}
                className="h-8.5 text-xs gap-1.5 rounded-xl"
              >
                <Edit className="size-3.5" />
                <span>{tr("Chỉnh sửa", "Edit")}</span>
              </Button>
            )}
            {onDeleteClick && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onDeleteClick(activeGuest);
                }}
                className="h-8.5 text-xs gap-1.5 rounded-xl text-destructive border-destructive/30 hover:bg-destructive/10"
              >
                <Trash2 className="size-3.5" />
                <span>{tr("Xóa", "Delete")}</span>
              </Button>
            )}
          </div>

          <Button
            type="button"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-8.5 text-xs rounded-xl"
          >
            {tr("Đóng", "Close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
