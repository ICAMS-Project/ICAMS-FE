import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Badge } from "@/shared/components/ui/badge";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { ErrorState } from "@/shared/components/common/ErrorState";
import { useTranscriptDetail } from "../hooks/useTranscripts";

interface TranscriptDetailModalProps {
  id: string | number | null;
  onClose: () => void;
}

export function TranscriptDetailModal({ id, onClose }: TranscriptDetailModalProps) {
  const { data: transcript, isLoading, error } = useTranscriptDetail(id || "");

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose();
    }
  };

  return (
    <Dialog open={id !== null} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Chi tiết bản ghi lời thoại</DialogTitle>
        </DialogHeader>
        
        {isLoading ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner />
          </div>
        ) : error ? (
          <ErrorState 
            message="Có lỗi xảy ra khi tải thông tin chi tiết. Vui lòng thử lại sau."
          />
        ) : transcript ? (
          <div className="py-2">
            <div className="space-y-6 text-sm animate-in fade-in slide-in-from-bottom-2 duration-300">
              
              <div className="grid grid-cols-3 gap-3 bg-muted/20 p-5 rounded-xl border border-border">
                <div className="font-semibold text-muted-foreground">ID Bản dịch</div>
                <div className="col-span-2 text-foreground font-medium">{transcript.id}</div>

                <div className="font-semibold text-muted-foreground">ID Bản ghi gốc</div>
                <div className="col-span-2 text-foreground font-medium">{transcript.audioUploadId}</div>

                <div className="font-semibold text-muted-foreground">ID Đoạn âm thanh</div>
                <div className="col-span-2 text-foreground font-medium">{transcript.audioSegmentId}</div>

                <div className="font-semibold text-muted-foreground">Người nói</div>
                <div className="col-span-2">
                  <Badge variant={transcript.person ? "default" : "outline"}>
                    {transcript.person || "Chưa xác định"}
                  </Badge>
                </div>

                <div className="font-semibold text-muted-foreground">Ngày dịch</div>
                <div className="col-span-2">
                  {transcript.createdAt ? new Intl.DateTimeFormat('vi-VN', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  }).format(new Date(transcript.createdAt)) : "N/A"}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-semibold text-base text-foreground">Nội dung văn bản (STT)</h4>
                <div className="p-4 bg-background rounded-xl border border-border min-h-[100px] leading-relaxed whitespace-pre-wrap">
                  {transcript.transcriptText || <span className="text-muted-foreground italic">Không có nội dung.</span>}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center text-muted-foreground py-8">
            Không tìm thấy thông tin
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
