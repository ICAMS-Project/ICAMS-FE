import { useState } from "react";
import { useTranscripts, useDeleteTranscript } from "../hooks/useTranscripts";
import { TranscriptTable } from "../components/TranscriptTable";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { EmptyState } from "@/shared/components/common/EmptyState";
import { ErrorState } from "@/shared/components/common/ErrorState";
import { TranscriptDetailModal } from "../components/TranscriptDetailModal";

export default function ManageTranscriptList() {
  const [selectedTranscriptId, setSelectedTranscriptId] = useState<string | number | null>(null);
  
  const { data: transcripts, isLoading, error } = useTranscripts();
  const deleteMutation = useDeleteTranscript();

  const handleDelete = (id: string | number) => {
    deleteMutation.mutate(id);
  };

  const sortedTranscripts = transcripts
    ? [...transcripts].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    : [];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Biên dịch bản ghi (Transcripts)</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Quản lý các đoạn văn bản được trích xuất từ các bản ghi âm.
          </p>
        </div>
      </div>

      <div className="bg-background rounded-xl border shadow-xs p-6">
        {isLoading ? (
          <LoadingSpinner className="py-20" size="lg" />
        ) : error ? (
          <ErrorState 
            title="Lỗi tải dữ liệu"
            description="Không thể tải danh sách transcripts. Vui lòng thử lại sau."
          />
        ) : !transcripts || transcripts.length === 0 ? (
          <EmptyState
            title="Chưa có dữ liệu"
            description="Không tìm thấy bản dịch nào trong hệ thống."
          />
        ) : (
          <TranscriptTable 
            transcripts={sortedTranscripts} 
            onDelete={handleDelete}
            isDeleting={deleteMutation.isPending}
            onRowClick={(id) => setSelectedTranscriptId(id)}
          />
        )}
      </div>

      <TranscriptDetailModal 
        id={selectedTranscriptId} 
        onClose={() => setSelectedTranscriptId(null)} 
      />
    </div>
  );
}
