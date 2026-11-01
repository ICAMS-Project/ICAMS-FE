import { useAudioSegments, useDeleteAudioSegment } from "../hooks/useAudioSegments";
import { AudioSegmentTable } from "../components/AudioSegmentTable";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { EmptyState } from "@/shared/components/common/EmptyState";
import { ErrorState } from "@/shared/components/common/ErrorState";
import { useTranslation } from "@/shared/i18n";

export default function ManageAudioSegmentList() {
  const { tr } = useTranslation();
  const { data: segments, isLoading, error } = useAudioSegments();
  const deleteMutation = useDeleteAudioSegment();

  const handleDelete = (id: string | number) => {
    deleteMutation.mutate(id);
  };

  const sortedSegments = segments
    ? [...segments].sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      })
    : [];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{tr("Phân tích bản ghi", "Audio Segment Analysis")}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {tr("Quản lý các phân đoạn âm thanh đã được chia nhỏ và nhận diện người nói.", "Manage segmented audio clips and speaker identification.")}
          </p>
        </div>
      </div>

      <div className="bg-background rounded-xl border shadow-xs p-6">
        {isLoading ? (
          <LoadingSpinner className="py-20" size="lg" />
        ) : error ? (
          <ErrorState 
            message={tr("Không thể tải danh sách phân đoạn. Vui lòng thử lại sau.", "Unable to load audio segments. Please try again later.")}
          />
        ) : !segments || segments.length === 0 ? (
          <EmptyState
            title={tr("Chưa có phân đoạn nào", "No segments yet")}
            description={tr("Hệ thống chưa phân tích được phân đoạn âm thanh nào từ các bản ghi.", "No audio segments have been analyzed from recordings yet.")}
          />
        ) : (
          <AudioSegmentTable 
            segments={sortedSegments} 
            onDelete={handleDelete}
            isDeleting={deleteMutation.isPending}
          />
        )}
      </div>
    </div>
  );
}
