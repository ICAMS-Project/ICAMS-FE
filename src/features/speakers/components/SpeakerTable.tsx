import { Link } from "react-router-dom";
import { Pencil, Trash2 } from "lucide-react";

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
import type { Speaker } from "../types";
import { ConfirmationModal } from "@/shared/components/common/ConfirmationModal";
import { useState } from "react";

interface SpeakerTableProps {
  speakers: Speaker[];
  onDelete: (id: string | number) => void;
  isDeleting?: boolean;
  onRowClick?: (id: string | number) => void;
}

export function SpeakerTable({
  speakers,
  onDelete,
  isDeleting,
  onRowClick,
}: SpeakerTableProps) {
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
              <TableHead>Họ và tên</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Loại diễn giả</TableHead>
              <TableHead>Ngày tạo</TableHead>
              <TableHead className="text-right">Hành động</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {speakers.map((speaker) => (
              <TableRow 
                key={speaker.id}
                className={onRowClick ? "cursor-pointer hover:bg-muted/50" : ""}
                onClick={() => onRowClick && onRowClick(speaker.id)}
              >
                <TableCell className="font-medium">
                  {speaker.fullName}
                </TableCell>
                <TableCell>{speaker.email}</TableCell>
                <TableCell>
                  <Badge variant="outline">{speaker.speakerType}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {new Date(speaker.createdAt).toLocaleDateString("vi-VN")}
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/speakers/${speaker.id}/edit`}>
                        <Pencil className="mr-1 h-3 w-3" />
                        Sửa
                      </Link>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive border-destructive/30 hover:bg-destructive/10"
                      onClick={() => setDeleteId(speaker.id)}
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
        title="Xóa diễn giả"
        description="Bạn có chắc chắn muốn xóa diễn giả này không? Hành động này không thể hoàn tác."
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteId(null)}
        isPending={isDeleting}
      />
    </>
  );
}
