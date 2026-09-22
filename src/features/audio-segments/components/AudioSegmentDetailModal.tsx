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

interface AudioSegmentDetailModalProps {
  id: string | number | null;
  onClose: () => void;
}

export function AudioSegmentDetailModal({ id, onClose }: AudioSegmentDetailModalProps) {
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
          <DialogTitle>Chi tiết Phân đoạn âm thanh</DialogTitle>
        </DialogHeader>
        
        {isLoading ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner />
          </div>
        ) : error ? (
          <ErrorState 
            message="Có lỗi xảy ra khi tải thông tin chi tiết. Vui lòng thử lại sau."
          />
        ) : segment ? (
          <div className="py-2">
            <div className="space-y-4 text-sm animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="grid grid-cols-3 gap-2 bg-muted/20 p-4 rounded-xl border border-border">
                <div className="font-semibold text-muted-foreground">ID Segment</div>
                <div className="col-span-2 text-foreground font-medium">{segment.id}</div>

                <div className="font-semibold text-muted-foreground">ID Bản ghi gốc</div>
                <div className="col-span-2 text-foreground font-medium">{segment.audioUploadId}</div>

                <div className="font-semibold text-muted-foreground">Người nói</div>
                <div className="col-span-2">
                  <Badge variant={segment.person ? "default" : "outline"}>
                    {segment.person || "Chưa xác định"}
                  </Badge>
                </div>

                <div className="font-semibold text-muted-foreground">Tên file</div>
                <div className="col-span-2 break-all text-foreground font-medium">
                  {segment.segmentStorageObject?.originalFileName}
                </div>

                <div className="font-semibold text-muted-foreground">Khoảng thời gian</div>
                <div className="col-span-2">
                  {segment.startTime}s - {segment.endTime}s
                </div>

                <div className="font-semibold text-muted-foreground">Độ tin cậy</div>
                <div className="col-span-2">
                  {Number(segment.confidenceScore) > 0 
                    ? (Number(segment.confidenceScore) * 100).toFixed(1) + "%" 
                    : "-"}
                </div>

                <div className="font-semibold text-muted-foreground">Ngày phân tích</div>
                <div className="col-span-2">
                  {segment.createdAt ? new Intl.DateTimeFormat('vi-VN', {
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
                  <p className="font-semibold text-foreground mb-3">Phát phân đoạn</p>
                  <audio controls src={segment.url || segment.segmentStorageObject?.url} className="w-full" />
                </div>
              )}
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
