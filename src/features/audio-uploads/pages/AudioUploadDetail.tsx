import { useState, useRef } from "react";
import { useParams} from "react-router-dom";
import { 
  Play, 
  Pause,
  Volume2, 
  Search, 
  Edit3, 
  Loader2,
  Plus,
  Trash2,
  Users
} from "lucide-react";

import { useAudioUploadDetail } from "../hooks/useAudioUploads";
import { useAudioSegments, useDispatchQueue, useIdentifyAll } from "@/features/audio-segments/hooks/useAudioSegments";
import { useTranscripts } from "@/features/transcripts/hooks/useTranscripts";
import { useSpeakers } from "@/features/speakers/hooks/useSpeakers";
import { 
  useSpeakersByAudioUploadId, 
  useAssignSpeaker, 
  useRemoveSpeaker 
} from "@/features/audio-upload-speakers/hooks/useAudioUploadSpeakers";

import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { ErrorState } from "@/shared/components/common/ErrorState";
import { ConfirmationModal } from "@/shared/components/common/ConfirmationModal";
import { Button } from "@/shared/components/ui/button";
import { MeetingMinutesTab } from "../components/MeetingMinutesTab";

export default function AudioUploadDetail() {
  const { id } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState<'minutes' | 'audio' | 'participants' | 'overview'>('minutes');
  
  // Main Audio state
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  // Segment Audio state
  const segmentAudioRef = useRef<HTMLAudioElement>(null);
  const [playingSegmentId, setPlayingSegmentId] = useState<number | null>(null);

  // Speaker state
  const [selectedSpeakerId, setSelectedSpeakerId] = useState<string>("");
  const [deleteSpeakerId, setDeleteSpeakerId] = useState<number | null>(null);

  const { data: upload, isLoading: isLoadingUpload, error: errorUpload } = useAudioUploadDetail(id || "");
  const { data: allSegments } = useAudioSegments();
  const { data: allTranscripts } = useTranscripts();
  const { data: assignedSpeakers, isLoading: isLoadingSpeakers } = useSpeakersByAudioUploadId(id || "");
  const { data: allSpeakers } = useSpeakers();

  const assignMutation = useAssignSpeaker();
  const removeMutation = useRemoveSpeaker();
  const dispatchQueueMutation = useDispatchQueue();
  const identifyAllMutation = useIdentifyAll();

  const handleStartTranscription = () => {
    if (!id) return;
    dispatchQueueMutation.mutate(Number(id), {
      onSuccess: () => {
        identifyAllMutation.mutate(id);
      },
    });
  };

  if (isLoadingUpload) {
    return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  }

  if (errorUpload || !upload) {
    return (
      <div className="p-8">
        <ErrorState title="Lỗi tải dữ liệu" description="Không tìm thấy chi tiết cuộc họp." />
      </div>
    );
  }

  const uploadTranscripts = allTranscripts?.filter(t => t.audioUploadId === Number(id)) || [];

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
        // Pause segment audio if it's playing
        if (segmentAudioRef.current) {
          segmentAudioRef.current.pause();
          setPlayingSegmentId(null);
        }
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const playSegment = (transcriptId: number, url: string | undefined) => {
    if (!url || !segmentAudioRef.current) return;
    
    // Pause main audio if playing
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }

    if (playingSegmentId === transcriptId) {
      // Toggle pause if clicking the same segment
      segmentAudioRef.current.pause();
      setPlayingSegmentId(null);
    } else {
      segmentAudioRef.current.src = url;
      segmentAudioRef.current.play();
      setPlayingSegmentId(transcriptId);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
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

  return (
    <div className="flex h-full flex-col relative">
      {/* Top Navigation Tabs */}
      <div className="bg-background border-b border-border px-8">
        <div className="flex gap-8">
          <button
            className={`py-4 font-medium text-sm transition-colors border-b-2 ${
              activeTab === 'minutes' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
            onClick={() => setActiveTab('minutes')}
          >
            Biên Bản Họp
          </button>
          <button
            className={`py-4 font-medium text-sm transition-colors border-b-2 ${
              activeTab === 'audio' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
            onClick={() => setActiveTab('audio')}
          >
            Âm thanh và Nội Dung
          </button>
          <button
            className={`py-4 font-medium text-sm transition-colors border-b-2 ${
              activeTab === 'participants' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
            onClick={() => setActiveTab('participants')}
          >
            Người Tham Gia
          </button>
          <button
            className={`py-4 font-medium text-sm transition-colors border-b-2 ${
              activeTab === 'overview' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
            onClick={() => setActiveTab('overview')}
          >
            Tổng Quan
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-8 max-w-[1200px] mx-auto w-full">
        {upload?.url && (
          <audio 
            ref={audioRef} 
            src={upload.url} 
            onTimeUpdate={handleTimeUpdate}
            onEnded={() => setIsPlaying(false)}
            className="hidden" 
          />
        )}
        
        {/* Hidden segment player */}
        <audio 
          ref={segmentAudioRef}
          onEnded={() => setPlayingSegmentId(null)}
          className="hidden"
        />
        
        {activeTab === 'audio' && (
          <div className="space-y-6">
            
            {/* Audio Player Card */}
            <div className="bg-background rounded-2xl border border-border p-6 shadow-sm">
              <div className="flex items-start justify-between mb-8">
                <div className="flex gap-3">
                  <div className="mt-1 text-primary">
                    <Volume2 className="size-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-foreground">Trình Phát Âm Thanh Cuộc Họp</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      {upload.storageObject?.originalFileName} • {(Number(upload.storageObject?.fileSize || 0) / (1024 * 1024)).toFixed(1)} MB
                    </p>
                  </div>
                </div>
                <div className="bg-green-500/10 text-green-600 dark:text-green-400 px-3 py-1 rounded-full text-xs font-medium border border-green-500/20">
                  {upload.processingStatus === "COMPLETED" ? "Đã phân tích xong" : upload.processingStatus === "PENDING" ? "Đang xử lý" : "Đã tải lên hoàn tất"}
                </div>
              </div>

              {/* Fake Audio Player UI */}
              <div className="space-y-4">
                <div className="relative h-1.5 w-full bg-muted rounded-full overflow-hidden">
                  <div 
                    className="absolute left-0 top-0 h-full bg-primary" 
                    style={{ width: `${upload.durationSeconds ? (currentTime / upload.durationSeconds) * 100 : 0}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-xs font-semibold text-muted-foreground">
                  <span className="text-primary">{formatTime(currentTime)}</span>
                  <span>{formatTime(upload.durationSeconds)}</span>
                </div>
                
                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-4">
                    <button className="text-muted-foreground hover:text-foreground transition-colors">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>
                    </button>
                    <button 
                      onClick={togglePlay}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground size-12 rounded-2xl flex items-center justify-center shadow-md shadow-primary/20 transition-transform active:scale-95"
                    >
                      {isPlaying ? (
                        <Pause className="size-5" fill="currentColor" />
                      ) : (
                        <Play className="size-5 ml-1" fill="currentColor" />
                      )}
                    </button>
                    <div className="flex items-center gap-2">
                      <Volume2 className="size-4 text-muted-foreground" />
                      <div className="w-16 h-1.5 bg-muted rounded-full">
                        <div className="w-2/3 h-full bg-primary rounded-full relative">
                           <div className="absolute right-0 top-1/2 -translate-y-1/2 size-3 bg-primary rounded-full shadow"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 bg-muted/50 p-1 rounded-xl">
                    <button className="px-3 py-1 rounded-lg text-xs font-medium bg-background shadow-sm text-foreground">1x</button>
                    <button className="px-3 py-1 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground">1.25x</button>
                    <button className="px-3 py-1 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground">1.5x</button>
                    <button className="px-3 py-1 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground">2x</button>
                  </div>
                </div>
              </div>
            </div>

            {/* Transcript Actions */}
            <div className="bg-background rounded-2xl border border-border p-3 shadow-sm flex items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Tìm kiếm nội dung hội thoại..."
                  className="h-10 w-full rounded-xl border border-border bg-muted/30 pl-10 pr-4 text-sm outline-none transition-colors focus:border-primary focus:bg-background"
                />
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-muted-foreground">Lọc diễn giả:</span>
                <select className="h-10 rounded-xl border border-border bg-transparent px-3 py-1 text-sm outline-none">
                  <option>Tất cả diễn giả</option>
                </select>
              </div>
            </div>

            {/* Transcript List */}
            <div className="space-y-4">
              {uploadTranscripts.length === 0 ? (
                <div className="bg-background rounded-2xl border border-border p-12 text-center shadow-sm">
                  <p className="text-muted-foreground mb-4">Chưa có văn bản được trích xuất.</p>
                  <Button onClick={handleStartTranscription} disabled={dispatchQueueMutation.isPending || identifyAllMutation.isPending}>
                    {(dispatchQueueMutation.isPending || identifyAllMutation.isPending) && <Loader2 className="size-4 mr-2 animate-spin" />}
                    Bắt đầu chuyển văn bản
                  </Button>
                </div>
              ) : (
                uploadTranscripts.map((transcript) => {
                  const segment = allSegments?.find(s => s.id === transcript.audioSegmentId) || transcript.audioSegment;
                  const segmentUrl = segment?.url || segment?.segmentStorageObject?.url;

                  return (
                    <div key={transcript.id} className="bg-background rounded-2xl border border-border p-5 shadow-sm transition-shadow hover:shadow-md">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                            {transcript.person ? transcript.person.charAt(0).toUpperCase() : "U"}
                          </div>
                          <span className="font-bold text-foreground text-[15px]">{transcript.person || "Unknown"}</span>
                        </div>
                        <div className="flex items-center gap-3 text-muted-foreground">
                          <button 
                            onClick={() => playSegment(transcript.id, segmentUrl)}
                            className="flex items-center gap-1.5 text-xs font-semibold text-primary bg-primary/5 hover:bg-primary/10 px-2.5 py-1 rounded-md transition-colors"
                          >
                            {playingSegmentId === transcript.id ? (
                              <Pause className="size-3" fill="currentColor" />
                            ) : (
                              <Play className="size-3" fill="currentColor" />
                            )}
                            {transcript.audioSegment?.startTime || "0:00"}
                          </button>
                          <button className="hover:text-foreground transition-colors">
                            <Edit3 className="size-4" />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-foreground/90 leading-relaxed pl-11">
                        {transcript.transcriptText}
                      </p>
                    </div>
                  );
                })
              )}
            </div>

          </div>
        )}

        {activeTab === 'participants' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Header */}
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">Người Tham Gia</h2>
              <p className="text-muted-foreground mt-1">
                Gán hoặc xóa người tham gia (diễn giả) khỏi biên bản cuộc họp này.
              </p>
            </div>

            {/* Assign new speaker */}
            <div className="bg-background rounded-2xl border border-border p-6 shadow-sm">
              <h3 className="font-semibold text-foreground mb-4">Thêm người tham gia</h3>
              <div className="flex items-center gap-3">
                <select 
                  className="flex-1 max-w-md h-11 rounded-xl border border-border bg-muted/30 px-4 py-2 text-sm outline-none transition-colors focus:border-primary focus:bg-background"
                  value={selectedSpeakerId}
                  onChange={(e) => setSelectedSpeakerId(e.target.value)}
                >
                  <option value="" disabled>-- Chọn diễn giả để gán --</option>
                  {allSpeakers?.map(speaker => (
                    <option key={speaker.id} value={speaker.id}>
                      {speaker.fullName} ({speaker.email})
                    </option>
                  ))}
                </select>
                <Button 
                  onClick={handleAssignSpeaker}
                  disabled={!selectedSpeakerId || assignMutation.isPending}
                  className="h-11 rounded-xl px-6"
                >
                  {assignMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4 mr-2" />
                  )}
                  Thêm vào cuộc họp
                </Button>
              </div>
            </div>

            {/* List assigned speakers */}
            <div className="bg-background rounded-2xl border border-border overflow-hidden shadow-sm">
              <div className="p-6 border-b border-border bg-muted/10 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-foreground">Danh sách đã gán</h3>
                  <p className="text-sm text-muted-foreground mt-0.5">Hiển thị các diễn giả được cấp quyền trong file này.</p>
                </div>
                <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold">
                  {assignedSpeakers?.length || 0} người
                </div>
              </div>
              
              <div className="p-0">
                {isLoadingSpeakers ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                  </div>
                ) : !assignedSpeakers || assignedSpeakers.length === 0 ? (
                  <div className="text-center py-16 px-4">
                    <div className="size-16 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Users className="size-8 text-muted-foreground/50" />
                    </div>
                    <p className="text-foreground font-medium mb-1">Chưa có người tham gia</p>
                    <p className="text-sm text-muted-foreground max-w-sm mx-auto">Vui lòng chọn diễn giả từ danh sách phía trên để gán vào cuộc họp này.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {assignedSpeakers.map((assoc) => (
                      <div key={assoc.speakerId} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 hover:bg-muted/10 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="size-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg border border-primary/20">
                            {assoc.speaker?.fullName?.charAt(0).toUpperCase() || "U"}
                          </div>
                          <div>
                            <p className="font-bold text-foreground text-base mb-0.5">{assoc.speaker?.fullName || `ID: ${assoc.speakerId}`}</p>
                            <p className="text-sm text-muted-foreground">{assoc.speaker?.email}</p>
                          </div>
                        </div>
                        <Button 
                          variant="outline" 
                          className="text-destructive border-destructive/20 hover:bg-destructive/10 hover:border-destructive/30 shrink-0 h-10 rounded-xl px-5"
                          onClick={() => setDeleteSpeakerId(assoc.speakerId)}
                          disabled={removeMutation.isPending}
                        >
                          <Trash2 className="w-4 h-4 mr-2" /> Xóa quyền
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Minutes Tab Placeholder -> Now actual tab */}
        {activeTab === 'minutes' && (
           <MeetingMinutesTab upload={upload} isCompleted={upload.processingStatus === "COMPLETED" || uploadTranscripts.length > 0} />
        )}

        {/* Other Tabs Placeholder */}
        {activeTab === 'overview' && (
          <div className="bg-background rounded-2xl border border-border p-12 text-center shadow-sm">
            <h3 className="text-lg font-semibold mb-2">Đang phát triển</h3>
            <p className="text-muted-foreground">Tính năng này đang được cập nhật trong phiên bản tiếp theo.</p>
          </div>
        )}
      </div>
      
      <ConfirmationModal
          isOpen={deleteSpeakerId !== null}
          title="Xóa người tham gia"
          description="Bạn có chắc chắn muốn xóa diễn giả này khỏi cuộc họp? Hệ thống sẽ không thể nhận diện giọng nói của diễn giả này cho bản ghi."
          onConfirm={handleConfirmRemoveSpeaker}
          onCancel={() => setDeleteSpeakerId(null)}
          isPending={removeMutation.isPending}
      />
    </div>
  );
}
