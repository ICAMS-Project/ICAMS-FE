import { useState } from "react";
import { useTranscripts, useDeleteTranscript } from "../hooks/useTranscripts";
import { TranscriptTable } from "../components/TranscriptTable";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { EmptyState } from "@/shared/components/common/EmptyState";
import { ErrorState } from "@/shared/components/common/ErrorState";
import { TranscriptDetailModal } from "../components/TranscriptDetailModal";
import { useTranslation } from "@/shared/i18n";

export default function ManageTranscriptList() {
  const { tr } = useTranslation();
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
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{tr("Biên dịch bản ghi (Transcripts)", "Recording Transcripts")}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {tr("Quản lý các đoạn văn bản được trích xuất từ các bản ghi âm.", "Manage text segments extracted from audio recordings.")}
          </p>
        </div>
      </div>

      <div className="bg-background rounded-xl border shadow-xs p-6">
        {isLoading ? (
          <LoadingSpinner className="py-20" size="lg" />
        ) : error ? (
          <ErrorState 
            title={tr("Lỗi tải dữ liệu", "Data Load Error")}
            description={tr("Không thể tải danh sách transcripts. Vui lòng thử lại sau.", "Unable to load transcripts. Please try again later.")}
          />
        ) : !transcripts || transcripts.length === 0 ? (
          <EmptyState
            title={tr("Chưa có dữ liệu", "No data yet")}
            description={tr("Không tìm thấy bản dịch nào trong hệ thống.", "No transcripts found in the system.")}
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
