import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Badge } from "@/shared/components/ui/badge";
import { useVoiceSampleDetail } from "../hooks/useVoiceSamples";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { ErrorState } from "@/shared/components/common/ErrorState";

interface VoiceSampleDetailModalProps {
  id: string | number | null;
  onClose: () => void;
}

export function VoiceSampleDetailModal({ id, onClose }: VoiceSampleDetailModalProps) {
  const { data: sample, isLoading, error } = useVoiceSampleDetail(id || "");

  return (
    <Dialog open={id !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Chi tiết mẫu giọng nói</DialogTitle>
        </DialogHeader>
        
        <div className="py-4">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner />
            </div>
          ) : error ? (
            <ErrorState 
              message="Có lỗi xảy ra khi tải thông tin chi tiết. Vui lòng thử lại sau."
            />
          ) : sample ? (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-3 gap-2">
                <div className="font-semibold text-muted-foreground">ID Bản ghi</div>
                <div className="col-span-2">{sample.id}</div>
                
                <div className="font-semibold text-muted-foreground">Diễn giả</div>
                <div className="col-span-2 font-medium">
                  {sample.speaker?.fullName} 
                  <span className="text-xs text-muted-foreground block">{sample.speaker?.email}</span>
                </div>

                <div className="font-semibold text-muted-foreground">Trạng thái</div>
                <div className="col-span-2">
                  <Badge variant={sample.sampleStatus === "COMPLETED" ? "default" : "outline"}>
                    {sample.sampleStatus}
                  </Badge>
                </div>

                <div className="font-semibold text-muted-foreground">Tên file</div>
                <div className="col-span-2 break-all">
                  {sample.storageObject?.originalFileName}
                </div>

                <div className="font-semibold text-muted-foreground">Dung lượng</div>
                <div className="col-span-2">
                  {sample.storageObject?.fileSize ? (Number(sample.storageObject.fileSize) / 1024).toFixed(2) + " KB" : "N/A"}
                </div>

                <div className="font-semibold text-muted-foreground">Thời lượng</div>
                <div className="col-span-2">{sample.durationSeconds} giây</div>

                <div className="font-semibold text-muted-foreground">Ngày tạo</div>
                <div className="col-span-2">
                  {sample.createdAt ? new Intl.DateTimeFormat('vi-VN', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  }).format(new Date(sample.createdAt)) : "N/A"}
                </div>
              </div>

              <div className="mt-4 pt-4 border-t">
                <p className="font-semibold text-muted-foreground mb-2">Nghe thử</p>
                <audio controls src={sample.url} className="w-full" />
              </div>
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              Không tìm thấy thông tin
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
