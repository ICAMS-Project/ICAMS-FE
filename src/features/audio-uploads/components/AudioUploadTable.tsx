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
import { useTranslation } from "@/shared/i18n";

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
  const { tr } = useTranslation();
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
              <TableHead>{tr("Tên file", "File Name")}</TableHead>
              <TableHead>{tr("Trạng thái", "Status")}</TableHead>
              <TableHead>{tr("Dung lượng", "File Size")}</TableHead>
              <TableHead>{tr("Thời lượng (s)", "Duration (s)")}</TableHead>
              <TableHead className="text-right">{tr("Hành động", "Actions")}</TableHead>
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
        title={tr("Xóa bản ghi cuộc họp", "Delete Meeting Recording")}
        description={tr("Bạn có chắc chắn muốn xóa bản ghi này không? Hành động này không thể hoàn tác.", "Are you sure you want to delete this recording? This action cannot be undone.")}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteId(null)}
        isPending={isDeleting}
      />
    </>
  );
}
