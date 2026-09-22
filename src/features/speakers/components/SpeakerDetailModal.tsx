import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Pencil, X } from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { ErrorState } from "@/shared/components/common/ErrorState";
import { ConfirmationModal } from "@/shared/components/common/ConfirmationModal";
import { useSpeakerDetail } from "../hooks/useSpeakers";
import { useAudioUploadsBySpeakerId, useRemoveSpeaker } from "@/features/audio-upload-speakers/hooks/useAudioUploadSpeakers";

interface SpeakerDetailModalProps {
  id: string | number | null;
  onClose: () => void;
}

export function SpeakerDetailModal({ id, onClose }: SpeakerDetailModalProps) {
  const { data: speaker, isLoading: isLoadingSpeaker, error: errorSpeaker } = useSpeakerDetail(id || "");
  const { data: audioUploads } = useAudioUploadsBySpeakerId(id || "");
  const removeMutation = useRemoveSpeaker();
  const [deleteUploadId, setDeleteUploadId] = useState<number | null>(null);

  const handleClose = () => {
    onClose();
  };

  const handleConfirmRemove = () => {
    if (!id || !deleteUploadId) return;
    removeMutation.mutate(
      {
        audioUploadId: deleteUploadId,
        speakerId: Number(id),
      },
      {
        onSettled: () => setDeleteUploadId(null),
      }
    );
  };

  return (
    <>
      <div className="bg-background rounded-2xl border border-border shadow-sm w-full lg:w-[380px] shrink-0 h-fit flex flex-col">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <h2 className="font-bold text-lg text-foreground">Chi tiết diễn giả</h2>
          <button 
            onClick={handleClose}
            className="size-8 flex items-center justify-center rounded-full hover:bg-muted/50 text-muted-foreground transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto">
          {isLoadingSpeaker ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner />
            </div>
          ) : errorSpeaker ? (
            <ErrorState message="Có lỗi xảy ra khi tải thông tin diễn giả." />
          ) : speaker ? (
            <div className="space-y-6">
              <div className="flex flex-col items-center text-center">
                <div className="size-24 rounded-full bg-primary/10 text-primary font-bold text-3xl flex items-center justify-center border-2 border-background shadow-sm mb-4 relative">
                  {speaker.fullName?.charAt(0).toUpperCase()}
                  <span className="absolute bottom-1 right-1 size-4 bg-green-500 border-2 border-background rounded-full"></span>
                </div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-xl font-bold text-foreground">{speaker.fullName}</h3>
                  <Badge className="bg-primary/10 text-primary hover:bg-primary/20 border-0">{speaker.speakerType || 'Guest'}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{speaker.email}</p>
              </div>

              {/* Thông tin chi tiết */}
              <div className="space-y-4 py-6 border-y border-border">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground flex items-center gap-2">Ngày tạo</span>
                  <span className="font-semibold text-foreground">
                    {new Date(speaker.createdAt).toLocaleDateString('vi-VN', {
                      day: '2-digit', month: '2-digit', year: 'numeric'
                    })}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground flex items-center gap-2">Số cuộc họp tham gia</span>
                  <span className="font-semibold text-foreground">{audioUploads?.length || 0}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground flex items-center gap-2">Trạng thái</span>
                  <Badge variant="outline" className="text-green-600 dark:text-green-400 bg-green-500/10 border-green-500/20">Đang hoạt động</Badge>
                </div>
              </div>

              {/* Hành động */}
              <div className="flex flex-col gap-3">
                <Button variant="outline" className="w-full justify-center h-11 text-primary border-primary/30 hover:bg-primary/5 hover:text-primary">
                  <Pencil className="w-4 h-4 mr-2" /> Sửa thông tin
                </Button>
                <Button variant="outline" className="w-full justify-center h-11 text-destructive border-destructive/30 hover:bg-destructive/5 hover:text-destructive bg-destructive/5">
                  <Trash2 className="w-4 h-4 mr-2" /> Xóa diễn giả
                </Button>
              </div>


            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              Không tìm thấy thông tin
            </div>
          )}
        </div>
      </div>

    <ConfirmationModal
        isOpen={deleteUploadId !== null}
        title="Xóa liên kết"
        description="Bạn có chắc chắn muốn xóa bản ghi này khỏi danh sách của diễn giả? Hành động này không thể hoàn tác."
        onConfirm={handleConfirmRemove}
        onCancel={() => setDeleteUploadId(null)}
        isPending={removeMutation.isPending}
    />
  </>
  );
}
