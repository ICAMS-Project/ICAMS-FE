import { useState } from "react";
import { Trash2, Plus, Info, Users, Loader2, Activity, FileAudio } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { useAudioUploadDetail } from "../hooks/useAudioUploads";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { ConfirmationModal } from "@/shared/components/common/ConfirmationModal";
import { ErrorState } from "@/shared/components/common/ErrorState";

import { useUsers } from "@/features/users/hooks";
import { 
  useSpeakersByAudioUploadId, 
  useAssignSpeaker, 
  useRemoveSpeaker 
} from "@/features/audio-upload-speakers/hooks/useAudioUploadSpeakers";
import { useAudioSegments, useDispatchQueue, useIdentifyAll } from "@/features/audio-segments/hooks/useAudioSegments";
import { useSendSttAll } from "@/features/transcripts/hooks/useTranscripts";
import { useTranslation } from "@/shared/i18n";

interface AudioUploadDetailModalProps {
  id: string | number | null;
  onClose: () => void;
}

export function AudioUploadDetailModal({ id, onClose }: AudioUploadDetailModalProps) {
  const { tr, isEnglish } = useTranslation();
  const [activeTab, setActiveTab] = useState<'info' | 'speakers' | 'segments'>('info');
  const [selectedSpeakerId, setSelectedSpeakerId] = useState<string>("");
  const [deleteSpeakerId, setDeleteSpeakerId] = useState<number | null>(null);
  
  // Track dispatch status so we can enable step 2
  const [isDispatched, setIsDispatched] = useState<boolean>(false);

  const { data: upload, isLoading: isLoadingUpload, error: errorUpload } = useAudioUploadDetail(id || "");
  const { data: assignedSpeakers, isLoading: isLoadingSpeakers } = useSpeakersByAudioUploadId(id || "");
  const { data: users } = useUsers();
  const { data: allSegments } = useAudioSegments();
  const uploadSegments = allSegments?.filter(s => s.audioUploadId === Number(id)) || [];
  
  const assignMutation = useAssignSpeaker();
  const removeMutation = useRemoveSpeaker();
  
  const dispatchQueueMutation = useDispatchQueue();
  const identifyAllMutation = useIdentifyAll();
  const sendSttAllMutation = useSendSttAll();

  // Reset tab on open
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose();
      // small delay to reset tab and state after animation
      setTimeout(() => {
        setActiveTab('info');
        setIsDispatched(false);
      }, 300); 
    }
  };

  const handleAssignSpeaker = () => {
    if (!id || !selectedSpeakerId) return;
    
    // Check if already assigned
    const isAssigned = assignedSpeakers?.some(s => String(s.speakerId) === selectedSpeakerId);
    if (isAssigned) {
      alert("Diễn giả này đã được gán vào bản ghi.");
      return;
    }

    assignMutation.mutate({
      audioUploadId: Number(id),
      speakerId: Number(selectedSpeakerId),
    }, {
      onSuccess: () => {
        setSelectedSpeakerId("");
      }
    });
  };

  const handleConfirmRemoveSpeaker = () => {
    if (!id || !deleteSpeakerId) return;
    removeMutation.mutate(
      {
        audioUploadId: Number(id),
        speakerId: deleteSpeakerId,
      },
      {
        onSettled: () => setDeleteSpeakerId(null),
      }
    );
  };

  const handleDispatchQueue = () => {
    if (!id) return;
    dispatchQueueMutation.mutate(Number(id), {
      onSuccess: () => {
        setIsDispatched(true);
        toast.success("Đã gửi yêu cầu tách đoạn âm thanh thành công!");
      },
      onError: () => {
        toast.error("Có lỗi xảy ra khi gửi yêu cầu tách đoạn âm thanh.");
      }
    });
  };

  const handleIdentifyAll = () => {
    if (!id) return;
    
    const hasSegments = allSegments?.some(s => s.audioUploadId === Number(id));

    if (!isDispatched && !hasSegments) {
      toast.error("Vui lòng thực hiện bước Tách đoạn trước khi Nhận diện.");
      return;
    }

    identifyAllMutation.mutate(Number(id), {
      onSuccess: () => {
        toast.success("Đã gửi yêu cầu nhận diện người nói thành công!");
      },
      onError: () => {
        toast.error("Có lỗi xảy ra khi gửi yêu cầu nhận diện người nói.");
      }
    });
  };

  const handleSendSttAll = () => {
    if (!id) return;
    
    const hasSegments = allSegments?.some(s => s.audioUploadId === Number(id));

    if (!isDispatched && !hasSegments) {
      toast.error("Vui lòng thực hiện bước Tách đoạn trước khi gửi STT.");
      return;
    }

    sendSttAllMutation.mutate(Number(id), {
      onSuccess: () => {
        toast.success("Đã gửi yêu cầu biên dịch (STT) thành công!");
      },
      onError: () => {
        toast.error("Có lỗi xảy ra khi gửi yêu cầu STT.");
      }
    });
  };

  return (
    <>
      <Dialog open={id !== null} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-4xl w-[95vw]">
          <DialogHeader>
            <DialogTitle>{tr("Chi tiết bản ghi cuộc họp", "Meeting Recording Details")}</DialogTitle>
          </DialogHeader>
          
          {isLoadingUpload ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner />
            </div>
          ) : errorUpload ? (
            <ErrorState 
              message={tr("Có lỗi xảy ra khi tải thông tin chi tiết. Vui lòng thử lại sau.", "An error occurred while loading details. Please try again later.")}
            />
          ) : upload ? (
            <div className="py-2 overflow-x-hidden">
              {/* Custom Tabs */}
              <div className="flex flex-wrap items-center gap-2 border-b border-border mb-4">
                <button
                  className={`flex items-center gap-2 px-4 py-2 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === 'info' 
                      ? 'border-primary text-primary' 
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                  onClick={() => setActiveTab('info')}
                >
                  <Info className="w-4 h-4" />
                  {tr("Thông tin chung", "General Info")}
                </button>
                <button
                  className={`flex items-center gap-2 px-4 py-2 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === 'speakers' 
                      ? 'border-primary text-primary' 
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                  onClick={() => setActiveTab('speakers')}
                >
                  <Users className="w-4 h-4" />
                  {tr("Diễn giả", "Speakers")} ({assignedSpeakers?.length || 0})
                </button>
                <button
                  className={`flex items-center gap-2 px-4 py-2 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === 'segments' 
                      ? 'border-primary text-primary' 
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                  onClick={() => setActiveTab('segments')}
                >
                  <FileAudio className="w-4 h-4" />
                  {tr("Kết quả phân tích", "Analysis Results")}
                </button>
              </div>

              {/* Tab 1: Info */}
              {activeTab === 'info' && (
                <div className="space-y-4 text-sm animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className="grid grid-cols-3 gap-2 bg-muted/20 p-4 rounded-xl border border-border">
                    <div className="font-semibold text-muted-foreground">{tr("ID Bản ghi", "Recording ID")}</div>
                    <div className="col-span-2 text-foreground font-medium">{upload.id}</div>

                    <div className="font-semibold text-muted-foreground">{tr("Trạng thái xử lý", "Processing Status")}</div>
                    <div className="col-span-2">
                      <Badge variant={upload.processingStatus === "COMPLETED" ? "default" : "outline"}>
                        {upload.processingStatus}
                      </Badge>
                    </div>

                    <div className="font-semibold text-muted-foreground">{tr("Tên file", "File Name")}</div>
                    <div className="col-span-2 break-words text-foreground font-medium">
                      {upload.storageObject?.originalFileName}
                    </div>

                    <div className="font-semibold text-muted-foreground">{tr("Định dạng", "Format")}</div>
                    <div className="col-span-2">
                      {upload.storageObject?.mimeType || "N/A"}
                    </div>

                    <div className="font-semibold text-muted-foreground">{tr("Dung lượng", "File Size")}</div>
                    <div className="col-span-2">
                      {upload.storageObject?.fileSize ? (Number(upload.storageObject.fileSize) / 1024).toFixed(2) + " KB" : "N/A"}
                    </div>

                    <div className="font-semibold text-muted-foreground">{tr("Thời lượng", "Duration")}</div>
                    <div className="col-span-2">{upload.durationSeconds} {tr("giây", "seconds")}</div>

                    <div className="font-semibold text-muted-foreground">{tr("Ngày tạo", "Created Date")}</div>
                    <div className="col-span-2">
                      {upload.uploadedAt ? new Intl.DateTimeFormat(isEnglish ? 'en-GB' : 'vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      }).format(new Date(upload.uploadedAt)) : "N/A"}
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-border">
                    <p className="font-semibold text-foreground mb-3">{tr("Phát bản ghi", "Play Recording")}</p>
                    {upload.storageObject?.mimeType?.startsWith("video/") ? (
                      <video controls src={upload.url} className="w-full rounded-xl border border-border shadow-sm" />
                    ) : (
                      <audio controls src={upload.url} className="w-full" />
                    )}
                  </div>

                  {/* Activity/Analysis Steps */}
                  <div className="mt-6 pt-4 border-t border-border">
                    <div className="flex items-center gap-2 mb-3">
                      <Activity className="w-4 h-4 text-primary" />
                      <p className="font-semibold text-foreground">{tr("Tiến trình phân tích", "Analysis Steps")}</p>
                    </div>
                    <div
  className="
    grid
    grid-cols-1
    gap-3
    lg:grid-cols-3
  "
>
  <Button
    onClick={handleDispatchQueue}
    disabled={dispatchQueueMutation.isPending}
    className="
      h-auto
      min-h-11
      w-full
      whitespace-normal
      px-4
      py-2.5
      text-center
      leading-5
    "
  >
    {dispatchQueueMutation.isPending && (
      <Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin" />
    )}

    <span>
      {tr("1. Tách đoạn âm thanh", "1. Segment Audio")}
    </span>
  </Button>

  <Button
    onClick={handleIdentifyAll}
    disabled={identifyAllMutation.isPending}
    className="
      h-auto
      min-h-11
      w-full
      whitespace-normal
      px-4
      py-2.5
      text-center
      leading-5
    "
  >
    {identifyAllMutation.isPending && (
      <Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin" />
    )}

    <span>
      {tr("2. Nhận diện người nói", "2. Identify Speakers")}
    </span>
  </Button>

  <Button
    onClick={handleSendSttAll}
    disabled={sendSttAllMutation.isPending}
    className="
      h-auto
      min-h-11
      w-full
      whitespace-normal
      px-4
      py-2.5
      text-center
      leading-5
    "
  >
    {sendSttAllMutation.isPending && (
      <Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin" />
    )}

    <span>
      {tr("3. Chuyển văn bản", "3. Speech-to-Text")}
    </span>
  </Button>
</div>
                  </div>
                </div>
              )}

              {/* Tab 2: Speakers */}
              {activeTab === 'speakers' && (
                <div className="space-y-6 text-sm animate-in fade-in slide-in-from-bottom-2 duration-300">
                  {/* Assign new speaker */}
                  <div className="flex items-center gap-2">
                    <select 
                      className="flex-1 h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      value={selectedSpeakerId}
                      onChange={(e) => setSelectedSpeakerId(e.target.value)}
                    >
                      <option value="" disabled>{tr("-- Chọn người dùng để gán --", "-- Select user to assign --")}</option>
                      {users?.map(user => (
                        <option key={user.id} value={user.id}>
                          {user.fullName} ({user.email})
                        </option>
                      ))}
                    </select>
                    <Button 
                      size="sm" 
                      onClick={handleAssignSpeaker}
                      disabled={!selectedSpeakerId || assignMutation.isPending}
                    >
                      {assignMutation.isPending ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Plus className="w-4 h-4 mr-2" />
                      )}
                      {tr("Thêm", "Add")}
                    </Button>
                  </div>

                  {/* List assigned speakers */}
                  <div>
                    <h4 className="font-semibold text-foreground mb-3">{tr("Danh sách diễn giả đã gán", "Assigned Speakers")}</h4>
                    
                    {isLoadingSpeakers ? (
                      <div className="flex justify-center py-4">
                        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                      </div>
                    ) : !assignedSpeakers || assignedSpeakers.length === 0 ? (
                      <div className="text-center py-8 bg-muted/20 border border-dashed rounded-xl border-border">
                        <p className="text-muted-foreground">{tr("Chưa có diễn giả nào được gán.", "No speakers assigned yet.")}</p>
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                        {assignedSpeakers.map((assoc) => (
                          <div key={assoc.speakerId} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-card border border-border rounded-lg shadow-sm">
                            <div>
                              <p className="font-semibold text-foreground">{assoc.speaker?.fullName || `ID: ${assoc.speakerId}`}</p>
                              <p className="text-xs text-muted-foreground">{assoc.speaker?.email}</p>
                            </div>
                            <Button 
                              variant="outline" 
                              size="sm"
                              className="text-destructive border-destructive/30 hover:bg-destructive/10 shrink-0"
                              onClick={() => setDeleteSpeakerId(assoc.speakerId)}
                              disabled={removeMutation.isPending}
                            >
                              <Trash2 className="w-3 h-3 mr-1" /> {tr("Xóa", "Remove")}
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 3: Segments */}
              {activeTab === 'segments' && (
                <div className="space-y-4 text-sm animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <h4 className="font-semibold text-foreground mb-3">{tr("Các đoạn âm thanh đã tách", "Extracted Audio Segments")}</h4>
                  
                  {uploadSegments.length === 0 ? (
                    <div className="text-center py-8 bg-muted/20 border border-dashed rounded-xl border-border">
                      <p className="text-muted-foreground">{tr("Chưa có dữ liệu phân tích. Hãy thực hiện tách đoạn và nhận diện ở tab Thông tin chung.", "No analysis data yet. Please run segmentation and speaker identification in the General Info tab.")}</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                      {uploadSegments.map((segment) => (
                        <div key={segment.id} className="flex flex-col gap-3 p-4 bg-card border border-border rounded-xl shadow-sm">
                          <div className="flex justify-between items-start gap-4">
                            <div>
                              <p className="font-semibold text-foreground text-base">
                                {tr("Người nói:", "Speaker:")} <span className="text-primary">{segment.person || tr('Chưa nhận diện', 'Unidentified')}</span>
                              </p>
                              <div className="text-xs text-muted-foreground flex gap-4 mt-1">
                                <span>{tr("Thời gian:", "Time:")} {segment.startTime} - {segment.endTime}</span>
                                <span>{tr("Độ tin cậy:", "Confidence:")} {segment.confidenceScore ? Number(segment.confidenceScore).toFixed(2) : 'N/A'}</span>
                              </div>
                            </div>
                            <Badge variant={segment.person ? "default" : "secondary"}>
                              {segment.person ? tr("Đã nhận diện", "Identified") : tr("Chưa nhận diện", "Unidentified")}
                            </Badge>
                          </div>
                          {segment.url || segment.segmentStorageObject?.url ? (
                            <div className="mt-2">
                              <audio controls src={segment.url || segment.segmentStorageObject?.url} className="w-full h-10" />
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground italic mt-2">{tr("Không có file âm thanh", "No audio file")}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              {tr("Không tìm thấy thông tin", "Information not found")}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmationModal
          isOpen={deleteSpeakerId !== null}
          title={tr("Xóa liên kết", "Remove Speaker")}
          description={tr("Bạn có chắc chắn muốn xóa diễn giả này khỏi bản ghi? Hành động này không thể hoàn tác.", "Are you sure you want to remove this speaker from the recording? This action cannot be undone.")}
          onConfirm={handleConfirmRemoveSpeaker}
          onCancel={() => setDeleteSpeakerId(null)}
          isPending={removeMutation.isPending}
      />
    </>
  );
}
