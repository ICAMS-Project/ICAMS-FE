import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useAudioUploads, useDeleteAudioUpload } from "../hooks/useAudioUploads";
import { AudioUploadTable } from "../components/AudioUploadTable";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { EmptyState } from "@/shared/components/common/EmptyState";
import { ErrorState } from "@/shared/components/common/ErrorState";

export default function ManageAudioUploadList() {
  const { data: uploads, isLoading, error } = useAudioUploads();
  const deleteMutation = useDeleteAudioUpload();

  const handleDelete = (id: string | number) => {
    deleteMutation.mutate(id);
  };

  const sortedUploads = uploads
    ? [...uploads].sort((a, b) => new Date(b.uploadedAt || 0).getTime() - new Date(a.uploadedAt || 0).getTime())
    : [];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Bản ghi cuộc họp</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Quản lý các file âm thanh và video ghi lại từ cuộc họp.
          </p>
        </div>
        <Button asChild className="gap-2">
          <Link to="/audio-uploads/upload">
            <Plus className="h-4 w-4" />
            Tải lên bản ghi
          </Link>
        </Button>
      </div>

      <div className="bg-background rounded-xl border shadow-xs p-6">
        {isLoading ? (
          <LoadingSpinner className="py-20" size="lg" />
        ) : error ? (
          <ErrorState 
            message="Không thể tải danh sách bản ghi. Vui lòng thử lại sau."
          />
        ) : !uploads || uploads.length === 0 ? (
          <EmptyState
            title="Chưa có bản ghi nào"
            description="Chưa có file ghi âm hay video cuộc họp nào. Hãy tải lên một bản ghi mới."
          />
        ) : (
          <AudioUploadTable 
            uploads={sortedUploads} 
            onDelete={handleDelete}
            isDeleting={deleteMutation.isPending}
          />
        )}
      </div>
    </div>
  );
}
