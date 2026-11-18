import { Link } from "react-router-dom";
import { FileAudio, MoreHorizontal } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import type { AudioUpload } from "../types";
import { useTranslation } from "@/shared/i18n";

interface AudioUploadTableProps {
  uploads: AudioUpload[];
  onRowClick?: (upload: AudioUpload) => void;
}

const getStatusBadgeClass = (status?: string): string => {
  const normalized = (status || "").trim().toUpperCase();
  if (normalized === "COMPLETED") {
    return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
  }
  if (normalized === "FAILED") {
    return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20";
  }
  return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
};

const getStatusLabel = (
  status: string | undefined,
  tr: (vi: string, en: string) => string
): string => {
  const normalized = (status || "").trim().toUpperCase();
  if (normalized === "COMPLETED") return tr("Hoàn tất", "Completed");
  if (normalized === "PROCESSING") return tr("Đang xử lý", "Processing");
  if (normalized === "PENDING") return tr("Chờ xử lý", "Pending");
  if (normalized === "FAILED") return tr("Thất bại", "Failed");
  return status || tr("Không xác định", "Unknown");
};

export function AudioUploadTable({
  uploads,
  onRowClick,
}: AudioUploadTableProps) {
  const { tr } = useTranslation();

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40 border-b border-border/60">
            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {tr("Tên tệp", "File Name")}
            </TableHead>
            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {tr("Trạng thái", "Status")}
            </TableHead>
            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {tr("Dung lượng", "File Size")}
            </TableHead>
            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {tr("Thời lượng", "Duration")}
            </TableHead>
            <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {tr("Thao tác", "Actions")}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y divide-border/50">
          {uploads.map((upload) => (
            <TableRow
              key={upload.id}
              className={
                onRowClick
                  ? "cursor-pointer hover:bg-muted/30 transition-colors"
                  : "hover:bg-muted/30 transition-colors"
              }
              onClick={() => onRowClick?.(upload)}
            >
              <TableCell className="py-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                    <FileAudio className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <Link
                      to={`/audio-uploads/${upload.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs font-semibold text-foreground hover:text-primary hover:underline transition-colors max-w-[260px] truncate block"
                    >
                      {upload.storageObject?.originalFileName || "N/A"}
                    </Link>
                    {upload.storageObject?.mimeType && (
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {upload.storageObject.mimeType}
                      </p>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell className="py-3.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                    upload.processingStatus
                  )}`}
                >
                  <span className="size-1.5 rounded-full bg-current" />
                  {getStatusLabel(upload.processingStatus, tr)}
                </span>
              </TableCell>
              <TableCell className="py-3.5 text-xs text-muted-foreground font-mono">
                {upload.storageObject?.fileSize
                  ? `${(Number(upload.storageObject.fileSize) / 1024).toFixed(1)} KB`
                  : "-"}
              </TableCell>
              <TableCell className="py-3.5 text-xs text-muted-foreground font-mono">
                {upload.durationSeconds ? `${upload.durationSeconds}s` : "-"}
              </TableCell>
              <TableCell className="py-3.5">
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 rounded-full border border-border/50 bg-background shadow-xs hover:bg-muted cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRowClick?.(upload);
                    }}
                    title={tr("Xem chi tiết âm thanh cuộc họp", "Meeting audio details")}
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
