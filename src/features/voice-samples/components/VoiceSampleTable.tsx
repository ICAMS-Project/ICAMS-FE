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
import type { VoiceSample } from "../types";
import { ConfirmationModal } from "@/shared/components/common/ConfirmationModal";
import { useState } from "react";
import { VoiceSampleDetailModal } from "./VoiceSampleDetailModal";

interface VoiceSampleTableProps {
  samples: VoiceSample[];
  onDelete: (id: string | number) => void;
  isDeleting?: boolean;
}

export function VoiceSampleTable({
  samples,
  onDelete,
  isDeleting,
}: VoiceSampleTableProps) {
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
              <TableHead>Diễn giả</TableHead>
              <TableHead>Tên file</TableHead>
              <TableHead>Thời lượng (s)</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Nghe thử</TableHead>
              <TableHead className="text-right">Hành động</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {samples.map((sample) => (
              <TableRow key={sample.id}>
                <TableCell>
                  <button 
                    onClick={() => setDetailId(sample.id)}
                    className="text-left hover:underline text-primary transition-colors outline-none"
                  >
                    <div className="font-medium">{sample.speaker?.fullName}</div>
                    <div className="text-xs text-muted-foreground hover:text-primary">{sample.speaker?.email}</div>
                  </button>
                </TableCell>
                <TableCell className="max-w-[150px] truncate">
                  {sample.storageObject?.originalFileName}
                </TableCell>
                <TableCell>{sample.durationSeconds}</TableCell>
                <TableCell>
                  <Badge 
                    variant={sample.sampleStatus === "COMPLETED" ? "default" : "outline"}
                  >
                    {sample.sampleStatus}
                  </Badge>
                </TableCell>
                <TableCell>
                  <audio controls src={sample.url} className="h-8 max-w-[200px]" />
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive border-destructive/30 hover:bg-destructive/10"
                      onClick={() => setDeleteId(sample.id)}
                      disabled={isDeleting}
                    >
                      <Trash2 className="mr-1 h-3 w-3" />
                      Xóa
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
        title="Xóa mẫu giọng nói"
        description="Bạn có chắc chắn muốn xóa bản ghi này không? Hành động này không thể hoàn tác."
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteId(null)}
        isPending={isDeleting}
      />
      
      <VoiceSampleDetailModal 
        id={detailId}
        onClose={() => setDetailId(null)}
      />
    </>
  );
}
