import { Loader2, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import { useDeleteRagChatSession } from "../hooks";
import type { RagChatSession } from "../types";

interface RagSessionDeleteModalProps {
  session: RagChatSession | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: (deletedId: string) => void;
}

export function RagSessionDeleteModal({
  session,
  open,
  onOpenChange,
  onDeleted,
}: RagSessionDeleteModalProps) {
  const { tr } = useTranslation();

  const deleteMutation = useDeleteRagChatSession({
    onSuccess: (deletedId) => {
      onOpenChange(false);
      onDeleted?.(deletedId);
    },
  });

  const handleConfirm = () => {
    if (!session) return;
    deleteMutation.mutate(session.id);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base text-destructive">
            <div className="flex size-8 items-center justify-center rounded-lg bg-destructive/10 text-destructive border border-destructive/20">
              <Trash2 className="size-4" />
            </div>
            {tr("Xóa phiên chat?", "Delete Chat Session?")}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed pt-1">
            {tr(
              "Toàn bộ lịch sử hỏi đáp trong phiên chat này sẽ bị xóa vĩnh viễn và không thể khôi phục.",
              "All conversation history inside this chat session will be permanently deleted and cannot be undone."
            )}
          </DialogDescription>
        </DialogHeader>

        {session && (
          <div className="rounded-xl border border-border/80 bg-muted/30 px-3 py-2.5 text-xs">
            <p className="font-semibold text-foreground truncate">{session.title}</p>
            {typeof session.messageCount === "number" && (
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {session.messageCount} {tr("tin nhắn", "messages")}
              </p>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={deleteMutation.isPending}
            onClick={() => onOpenChange(false)}
            className="h-8 text-xs rounded-xl"
          >
            {tr("Hủy", "Cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={deleteMutation.isPending}
            onClick={handleConfirm}
            className="h-8 text-xs rounded-xl font-semibold"
          >
            {deleteMutation.isPending && (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            )}
            {tr("Xác nhận xóa", "Delete")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
