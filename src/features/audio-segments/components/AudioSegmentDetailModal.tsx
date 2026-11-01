import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Badge } from "@/shared/components/ui/badge";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { ErrorState } from "@/shared/components/common/ErrorState";
import { useAudioSegmentDetail } from "../hooks/useAudioSegments";
import { useTranslation } from "@/shared/i18n";

interface AudioSegmentDetailModalProps {
  id: string | number | null;
  onClose: () => void;
}

export function AudioSegmentDetailModal({ id, onClose }: AudioSegmentDetailModalProps) {
  const { tr, isEnglish } = useTranslation();
  const { data: segment, isLoading, error } = useAudioSegmentDetail(id || "");

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose();
    }
  };

  return (
    <Dialog open={id !== null} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{tr("Chi tiết Phân đoạn âm thanh", "Audio Segment Details")}</DialogTitle>
        </DialogHeader>
        
        {isLoading ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner />
          </div>
        ) : error ? (
          <ErrorState 
            message={tr("Có lỗi xảy ra khi tải thông tin chi tiết. Vui lòng thử lại sau.", "An error occurred while loading details. Please try again later.")}
          />
        ) : segment ? (
          <div className="py-2">
            <div className="space-y-4 text-sm animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="grid grid-cols-3 gap-2 bg-muted/20 p-4 rounded-xl border border-border">
                <div className="font-semibold text-muted-foreground">{tr("ID Segment", "Segment ID")}</div>
                <div className="col-span-2 text-foreground font-medium">{segment.id}</div>

                <div className="font-semibold text-muted-foreground">{tr("ID Bản ghi gốc", "Original Recording ID")}</div>
                <div className="col-span-2 text-foreground font-medium">{segment.audioUploadId}</div>

                <div className="font-semibold text-muted-foreground">{tr("Người nói", "Speaker")}</div>
                <div className="col-span-2">
                  <Badge variant={segment.person ? "default" : "outline"}>
                    {segment.person || tr("Chưa xác định", "Unknown")}
                  </Badge>
                </div>

                <div className="font-semibold text-muted-foreground">{tr("Tên file", "File Name")}</div>
                <div className="col-span-2 break-all text-foreground font-medium">
                  {segment.segmentStorageObject?.originalFileName}
                </div>

                <div className="font-semibold text-muted-foreground">{tr("Khoảng thời gian", "Time Range")}</div>
                <div className="col-span-2">
                  {segment.startTime}s - {segment.endTime}s
                </div>

                <div className="font-semibold text-muted-foreground">{tr("Độ tin cậy", "Confidence")}</div>
                <div className="col-span-2">
                  {Number(segment.confidenceScore) > 0 
                    ? (Number(segment.confidenceScore) * 100).toFixed(1) + "%" 
                    : "-"}
                </div>

                <div className="font-semibold text-muted-foreground">{tr("Ngày phân tích", "Analyzed At")}</div>
                <div className="col-span-2">
                  {segment.createdAt ? new Intl.DateTimeFormat(isEnglish ? 'en-GB' : 'vi-VN', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  }).format(new Date(segment.createdAt)) : "N/A"}
                </div>
              </div>

              {(segment.url || segment.segmentStorageObject?.url) && (
                <div className="mt-4 pt-4 border-t border-border">
                  <p className="font-semibold text-foreground mb-3">{tr("Phát phân đoạn", "Play Segment")}</p>
                  <audio controls src={segment.url || segment.segmentStorageObject?.url} className="w-full" />
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center text-muted-foreground py-8">
            {tr("Không tìm thấy thông tin", "No information found")}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
