import { useState } from "react";
import { Eye, Download, Mail, Loader2 } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import {
  useDownloadMeetingPdf,
  useSendMeetingPdfEmail,
} from "../hooks";
import { PdfPreviewModal } from "./PdfPreviewModal";

export interface PdfActionBarProps {
  meetingInformationId: string;
  disabled?: boolean;
  className?: string;
}

export function PdfActionBar({
  meetingInformationId,
  disabled = false,
  className,
}: PdfActionBarProps) {
  const { tr } = useTranslation();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const downloadMutation = useDownloadMeetingPdf();
  const sendEmailMutation = useSendMeetingPdfEmail();

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => setIsPreviewOpen(true)}
          className="h-9 text-xs rounded-xl gap-1.5"
        >
          <Eye className="size-3.5" />
          <span>{tr("Xem trước PDF", "Preview PDF")}</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || downloadMutation.isPending}
          onClick={() => downloadMutation.mutate(meetingInformationId)}
          className="h-9 text-xs rounded-xl gap-1.5"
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
          disabled={disabled || sendEmailMutation.isPending}
          onClick={() => sendEmailMutation.mutate(meetingInformationId)}
          className="h-9 text-xs rounded-xl gap-1.5"
        >
          {sendEmailMutation.isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Mail className="size-3.5" />
          )}
          <span>{tr("Tạo & Gửi Email PDF", "Send PDF Email")}</span>
        </Button>
      </div>

      <PdfPreviewModal
        open={isPreviewOpen}
        onOpenChange={setIsPreviewOpen}
        meetingInformationId={meetingInformationId}
      />
    </div>
  );
}
