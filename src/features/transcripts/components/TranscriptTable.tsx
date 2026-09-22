import { useState } from "react";
import { Eye, Trash2 } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { ConfirmationModal } from "@/shared/components/common/ConfirmationModal";
import type { Transcript } from "../types";

interface TranscriptTableProps {
  transcripts: Transcript[];
  onDelete: (id: string | number) => void;
  isDeleting: boolean;
  onRowClick: (id: string | number) => void;
}

export function TranscriptTable({
  transcripts,
  onDelete,
  isDeleting,
  onRowClick,
}: TranscriptTableProps) {
  const [deleteId, setDeleteId] = useState<string | number | null>(null);

  const handleConfirmDelete = () => {
    if (deleteId) {
      onDelete(deleteId);
      setDeleteId(null);
    }
  };

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-muted-foreground">
          <thead className="bg-muted/50 text-xs uppercase text-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">ID</th>
              <th className="px-4 py-3 font-medium">ID Bản ghi gốc</th>
              <th className="px-4 py-3 font-medium">Người nói</th>
              <th className="px-4 py-3 font-medium">Nội dung</th>
              <th className="px-4 py-3 font-medium">Ngày tạo</th>
              <th className="px-4 py-3 text-right font-medium">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {transcripts.map((transcript) => (
              <tr 
                key={transcript.id} 
                className="group transition-colors hover:bg-muted/50 cursor-pointer"
                onClick={() => onRowClick(transcript.id)}
              >
                <td className="px-4 py-3 font-medium text-foreground">{transcript.id}</td>
                <td className="px-4 py-3">{transcript.audioUploadId}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                    {transcript.person || "Không rõ"}
                  </span>
                </td>
                <td className="px-4 py-3 max-w-xs truncate">{transcript.transcriptText}</td>
                <td className="px-4 py-3">
                  {new Intl.DateTimeFormat('vi-VN', {
                    day: '2-digit', month: '2-digit', year: 'numeric'
                  }).format(new Date(transcript.createdAt))}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
                      onClick={() => onRowClick(transcript.id)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setDeleteId(transcript.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmationModal
        isOpen={deleteId !== null}
        title="Xóa Transcript"
        description="Bạn có chắc chắn muốn xóa bản ghi lời thoại này? Hành động này không thể hoàn tác."
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteId(null)}
        isPending={isDeleting}
      />
    </>
  );
}
