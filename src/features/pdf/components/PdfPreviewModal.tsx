import {
  FileText,
  Download,
  ExternalLink,
  Mail,
  Loader2,
  RefreshCw,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import { resolvePdfUrl } from "../services";
import {
  useMeetingPdfUrl,
  useSendMeetingPdfEmail,
  useDownloadMeetingPdf,
} from "../hooks";
import type { MeetingMinutesPdfResponse } from "../types";

export interface PdfPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meetingInformationId?: string;
  initialPdf?: MeetingMinutesPdfResponse | null;
}

const formatBytes = (bytes?: number) => {
  if (!bytes || bytes <= 0) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export function PdfPreviewModal({
  open,
  onOpenChange,
  meetingInformationId,
  initialPdf = null,
}: PdfPreviewModalProps) {
  const { tr } = useTranslation();
  const {
    data: fetchedPdf,
    isLoading,
    refetch,
    isFetching,
  } = useMeetingPdfUrl(meetingInformationId, {
    enabled: open && Boolean(meetingInformationId),
  });

  const downloadMutation = useDownloadMeetingPdf();
  const sendEmailMutation = useSendMeetingPdfEmail();

  const pdfData = fetchedPdf || initialPdf;
  const pdfUrl = resolvePdfUrl(pdfData);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col bg-card border-border shadow-xl">
        <DialogHeader>
          <div className="flex items-start justify-between gap-4 pr-6">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <FileText className="size-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base font-bold text-foreground truncate">
                  {pdfData?.meetingTitle ||
                    tr("Xem trước biên bản PDF", "Meeting Minutes PDF Preview")}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground truncate">
                  {pdfData?.filename || "meeting-minutes.pdf"}
                  {pdfData?.version ? ` • v${pdfData.version}` : ""}
                  {pdfData?.fileSize ? ` • ${formatBytes(pdfData.fileSize)}` : ""}
                </DialogDescription>
              </div>
            </div>

            {meetingInformationId && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isFetching}
                className="h-8 text-xs rounded-xl gap-1.5 shrink-0"
              >
                <RefreshCw
                  className={`size-3.5 ${isFetching ? "animate-spin" : ""}`}
                />
                <span>{tr("Làm mới", "Refresh")}</span>
              </Button>
            )}
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-[420px] rounded-xl border border-border bg-muted/20 overflow-hidden flex items-center justify-center">
          {isLoading && !pdfUrl ? (
            <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-6 animate-spin text-primary" />
              <span>{tr("Đang tải tài liệu PDF...", "Loading PDF document...")}</span>
            </div>
          ) : pdfUrl ? (
            <iframe
              src={pdfUrl}
              title={pdfData?.filename || "Meeting Minutes PDF"}
              className="w-full h-[520px] border-0"
            />
          ) : (
            <div className="text-center p-6 space-y-2 text-xs text-muted-foreground">
              <FileText className="size-8 mx-auto opacity-40" />
              <p>
                {tr(
                  "Chưa có link PDF khả dụng cho cuộc họp này.",
                  "No PDF URL available for this meeting yet."
                )}
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="flex flex-wrap items-center justify-between sm:justify-between gap-2 pt-2">
          <div className="flex items-center gap-2 flex-wrap">
            {meetingInformationId && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={downloadMutation.isPending}
                  onClick={() => downloadMutation.mutate(meetingInformationId)}
                  className="h-8.5 text-xs rounded-xl gap-1.5"
                >
                  {downloadMutation.isPending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Download className="size-3.5" />
                  )}
                  <span>{tr("Tải PDF", "Download PDF")}</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={sendEmailMutation.isPending}
                  onClick={() => sendEmailMutation.mutate(meetingInformationId)}
                  className="h-8.5 text-xs rounded-xl gap-1.5"
                >
                  {sendEmailMutation.isPending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Mail className="size-3.5 text-primary" />
                  )}
                  <span>{tr("Gửi Email thành viên", "Send Email")}</span>
                </Button>
              </>
            )}

            {pdfUrl && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                asChild
                className="h-8.5 text-xs rounded-xl gap-1.5"
              >
                <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="size-3.5" />
                  <span>{tr("Mở tab mới", "Open in Tab")}</span>
                </a>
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
