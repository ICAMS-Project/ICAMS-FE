import { Trash2 } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import type { AudioSegment } from "../types";
import { ConfirmationModal } from "@/shared/components/common/ConfirmationModal";
import { useState } from "react";
import {AudioSegmentDetailModal} from "./AudioSegmentDetailModal";
import { useTranslation } from "@/shared/i18n";

interface AudioSegmentTableProps {
  segments: AudioSegment[];
  onDelete: (id: string | number) => void;
  isDeleting?: boolean;
}

export function AudioSegmentTable({
  segments,
  onDelete,
  isDeleting,
}: AudioSegmentTableProps) {
  const { tr } = useTranslation();
  const [deleteId, setDeleteId] = useState<string | number | null>(null);
  const [detailId, setDetailId] = useState<string | number | null>(null);

  const handleDeleteConfirm = () => {
    if (deleteId) {
      onDelete(deleteId);
      setDeleteId(null);
    }
  };

  return (
    <>
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{tr("Tên file (Gốc)", "File Name (Original)")}</TableHead>
              <TableHead>{tr("Người nói", "Speaker")}</TableHead>
              <TableHead>{tr("Độ tin cậy", "Confidence")}</TableHead>
              <TableHead>{tr("Bắt đầu (s)", "Start (s)")}</TableHead>
              <TableHead>{tr("Kết thúc (s)", "End (s)")}</TableHead>
              <TableHead className="text-right">{tr("Hành động", "Actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {segments.map((segment) => (
              <TableRow key={segment.id}>
                <TableCell>
                  <button 
                    onClick={() => setDetailId(segment.id)}
                    className="text-left hover:underline text-primary transition-colors outline-none font-medium max-w-[200px] truncate block"
                  >
                    {segment.segmentStorageObject?.originalFileName || "N/A"}
                  </button>
                  <div className="text-xs text-muted-foreground mt-1">
                    {tr("Bản ghi ID", "Recording ID")}: {segment.audioUploadId}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={segment.person ? "default" : "outline"}>
                    {segment.person || tr("Chưa xác định", "Unknown")}
                  </Badge>
                </TableCell>
                <TableCell>
                  {Number(segment.confidenceScore) > 0 
                    ? (Number(segment.confidenceScore) * 100).toFixed(1) + "%" 
                    : "-"}
                </TableCell>
                <TableCell>{segment.startTime}</TableCell>
                <TableCell>{segment.endTime}</TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive border-destructive/30 hover:bg-destructive/10"
                      onClick={() => setDeleteId(segment.id)}
                      disabled={isDeleting}
                    >
                      <Trash2 className="mr-1 h-3 w-3" />
                      {tr("Xóa", "Delete")}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ConfirmationModal
        isOpen={deleteId !== null}
        title={tr("Xóa Audio Segment", "Delete Audio Segment")}
        description={tr("Bạn có chắc chắn muốn xóa phân đoạn này không? Hành động này không thể hoàn tác.", "Are you sure you want to delete this audio segment? This action cannot be undone.")}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteId(null)}
        isPending={isDeleting}
      />
      
      <AudioSegmentDetailModal 
        id={detailId}
        onClose={() => setDetailId(null)}
      />
    </>
  );
}
