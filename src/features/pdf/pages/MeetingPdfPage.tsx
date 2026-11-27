import {
  FileText,
  Download,
  Mail,
  RefreshCw,
  ExternalLink,
  Loader2,
  Filter,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useMeetingInformation } from "@/features/meeting-information/hooks";
import { useTranslation } from "@/shared/i18n";
import { resolvePdfUrl } from "../services";
import {
  useMeetingPdfUrl,
  useDownloadMeetingPdf,
  useSendMeetingPdfEmail,
} from "../hooks";
import { usePdfStore } from "../store";

export default function MeetingPdfPage() {
  const { tr } = useTranslation();
  const selectedMeetingInformationId = usePdfStore((s) => s.selectedMeetingInformationId);
  const setSelectedMeetingInformationId = usePdfStore(
    (s) => s.setSelectedMeetingInformationId
  );

  const { data: meetings = [] } = useMeetingInformation();
  const {
    data: pdfData,
    isLoading,
    isFetching,
    refetch,
  } = useMeetingPdfUrl(selectedMeetingInformationId || undefined, {
    enabled: Boolean(selectedMeetingInformationId),
  });

  const downloadMutation = useDownloadMeetingPdf();
  const sendEmailMutation = useSendMeetingPdfEmail();

  const pdfUrl = resolvePdfUrl(pdfData);

  return (
    <div className="w-full flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-5">
        <div className="flex items-center gap-2.5">
          <div className="size-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <FileText className="size-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              {tr("Quản lý PDF Biên bản cuộc họp", "Meeting Minutes PDF")}
            </h1>
            <p className="text-xs text-muted-foreground">
              {tr(
                "Xem trước, tải xuống tệp PDF biên bản từ Storage và gửi email đính kèm cho thành viên cuộc họp.",
                "Preview, download meeting minutes PDFs from storage, and email them to participants."
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!selectedMeetingInformationId || isFetching}
            onClick={() => refetch()}
            className="h-9 text-xs gap-1.5 rounded-xl"
          >
            <RefreshCw
              className={`size-3.5 ${isFetching ? "animate-spin" : ""}`}
            />
            <span>{tr("Làm mới", "Refresh")}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!selectedMeetingInformationId || downloadMutation.isPending}
            onClick={() =>
              selectedMeetingInformationId &&
              downloadMutation.mutate(selectedMeetingInformationId)
            }
            className="h-9 text-xs gap-1.5 rounded-xl"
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
            size="sm"
            disabled={!selectedMeetingInformationId || sendEmailMutation.isPending}
            onClick={() =>
              selectedMeetingInformationId &&
              sendEmailMutation.mutate(selectedMeetingInformationId)
            }
            className="h-9 text-xs gap-1.5 rounded-xl"
          >
            {sendEmailMutation.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Mail className="size-3.5" />
            )}
            <span>{tr("Gửi Email PDF", "Send PDF Email")}</span>
          </Button>
        </div>
      </div>

      {/* Meeting Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-muted/40 border border-border text-xs">
        <div className="flex items-center gap-2 font-semibold text-foreground">
          <Filter className="size-4 text-muted-foreground" />
          <span>{tr("Chọn cuộc họp:", "Select Meeting:")}</span>
        </div>
        <select
          value={selectedMeetingInformationId}
          onChange={(e) => setSelectedMeetingInformationId(e.target.value)}
          className="h-9 rounded-xl border border-input bg-background px-3 text-xs font-medium outline-none focus:border-primary w-full sm:max-w-sm"
        >
          <option value="">
            {tr("-- Chọn cuộc họp để xem PDF --", "-- Select a meeting --")}
          </option>
          {meetings.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>
      </div>

      {/* PDF Metadata + Inline Preview */}
      {!selectedMeetingInformationId ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center space-y-2 text-xs text-muted-foreground">
          <FileText className="size-8 mx-auto opacity-40" />
          <p className="font-semibold text-foreground text-sm">
            {tr("Chưa chọn cuộc họp", "No Meeting Selected")}
          </p>
          <p>
            {tr(
              "Vui lòng chọn một cuộc họp ở trên để tải link PDF từ Storage và xem trước.",
              "Please select a meeting above to fetch and preview its PDF minutes."
            )}
          </p>
        </div>
      ) : isLoading && !pdfUrl ? (
        <div className="rounded-2xl border border-border bg-card p-12 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-5 animate-spin text-primary" />
          <span>{tr("Đang tải file PDF từ Storage...", "Fetching PDF from Storage...")}</span>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs space-y-0">
          {pdfData && (
            <div className="px-4 py-3 border-b border-border bg-muted/30 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-bold text-foreground">
                  {pdfData.filename || "meeting-minutes.pdf"}
                </span>
                {pdfData.version !== undefined && (
                  <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold text-[11px]">
                    v{pdfData.version}
                  </span>
                )}
                {pdfData.bucketName && (
                  <span className="text-muted-foreground font-mono text-[11px]">
                    {pdfData.bucketName}
                  </span>
                )}
              </div>

              {pdfUrl && (
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary font-semibold hover:underline"
                >
                  <ExternalLink className="size-3.5" />
                  <span>{tr("Mở tab mới", "Open in new tab")}</span>
                </a>
              )}
            </div>
          )}

          {pdfUrl ? (
            <iframe
              src={pdfUrl.includes("#") ? pdfUrl : `${pdfUrl}#view=Fit`}
              title={pdfData?.filename || "Meeting Minutes PDF"}
              className="w-full h-[85vh] min-h-[820px] xl:min-h-[1040px] border-0 bg-muted/10"
            />
          ) : (
            <div className="p-10 text-center text-xs text-muted-foreground">
              {tr(
                "Không tìm thấy URL PDF cho cuộc họp này.",
                "No PDF URL found for this meeting."
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
