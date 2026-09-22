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
import type { AudioUpload } from "../types";
import { ConfirmationModal } from "@/shared/components/common/ConfirmationModal";
import { useState } from "react";
import { Link } from "react-router-dom";

interface AudioUploadTableProps {
  uploads: AudioUpload[];
  onDelete: (id: string | number) => void;
  isDeleting?: boolean;
}

export function AudioUploadTable({
  uploads,
  onDelete,
  isDeleting,
}: AudioUploadTableProps) {
  const [deleteId, setDeleteId] = useState<string | number | null>(null);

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
              <TableHead>Tên file</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Dung lượng</TableHead>
              <TableHead>Thời lượng (s)</TableHead>
              <TableHead className="text-right">Hành động</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {uploads.map((upload) => (
              <TableRow key={upload.id}>
                <TableCell>
                  <Link 
                    to={`/audio-uploads/${upload.id}`}
                    className="text-left hover:underline text-primary transition-colors outline-none font-medium max-w-[200px] truncate block"
                  >
                    {upload.storageObject?.originalFileName || "N/A"}
                  </Link>
                  <div className="text-xs text-muted-foreground mt-1">
                    {upload.storageObject?.mimeType}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge 
                    variant={upload.processingStatus === "COMPLETED" ? "default" : "outline"}
                  >
                    {upload.processingStatus}
                  </Badge>
                </TableCell>
                <TableCell>
                  {upload.storageObject?.fileSize ? (Number(upload.storageObject.fileSize) / 1024).toFixed(1) + " KB" : "-"}
                </TableCell>
                <TableCell>{upload.durationSeconds}</TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive border-destructive/30 hover:bg-destructive/10"
                      onClick={() => setDeleteId(upload.id)}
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
        title="Xóa bản ghi cuộc họp"
        description="Bạn có chắc chắn muốn xóa bản ghi này không? Hành động này không thể hoàn tác."
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteId(null)}
        isPending={isDeleting}
      />
    </>
  );
}
