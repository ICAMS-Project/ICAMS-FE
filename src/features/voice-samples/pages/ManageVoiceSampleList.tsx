import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useVoiceSamples, useDeleteVoiceSample } from "../hooks/useVoiceSamples";
import { VoiceSampleTable } from "../components/VoiceSampleTable";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { EmptyState } from "@/shared/components/common/EmptyState";
import { ErrorState } from "@/shared/components/common/ErrorState";

export default function ManageVoiceSampleList() {
  const { data: samples, isLoading, error } = useVoiceSamples();
  const deleteMutation = useDeleteVoiceSample();

  const handleDelete = (id: string | number) => {
    deleteMutation.mutate(id);
  };

  const sortedSamples = samples
    ? [...samples].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    : [];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Mẫu giọng nói</h1>
          <p className="text-muted-foreground mt-1">
            Xem, nghe thử và quản lý các file ghi âm mẫu của diễn giả.
          </p>
        </div>
        <Button asChild className="gap-2">
          <Link to="/voice-samples/upload">
            <Plus className="h-4 w-4" />
            Tải lên bản ghi mới
          </Link>
        </Button>
      </div>

      <div className="bg-background rounded-xl border shadow-xs p-6">
        {isLoading ? (
          <LoadingSpinner className="py-20" size="lg" />
        ) : error ? (
          <ErrorState 
            message="Không thể tải danh sách mẫu giọng nói. Vui lòng thử lại sau."
          />
        ) : !samples || samples.length === 0 ? (
          <EmptyState
            title="Chưa có bản ghi nào"
            description="Bạn chưa có bản ghi giọng nói nào trong hệ thống. Hãy tải lên một bản ghi mới."
          />
        ) : (
          <VoiceSampleTable 
            samples={sortedSamples} 
            onDelete={handleDelete}
            isDeleting={deleteMutation.isPending}
          />
        )}
      </div>
    </div>
  );
}
