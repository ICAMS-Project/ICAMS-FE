import { useState } from "react";
import { Loader2, Pencil } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import { updateRagChatSessionSchema } from "../schema";
import { useUpdateRagChatSession } from "../hooks";
import type { RagChatSession } from "../types";

interface RagSessionRenameModalProps {
  session: RagChatSession | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function RagSessionRenameForm({
  session,
  onCancel,
  onSuccess,
}: {
  session: RagChatSession;
  onCancel: () => void;
  onSuccess: () => void;
}) {
  const { tr } = useTranslation();
  const [title, setTitle] = useState(session.title || "");
  const [error, setError] = useState<string | null>(null);

  const updateMutation = useUpdateRagChatSession({
    onSuccess,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = updateRagChatSessionSchema.safeParse({ title });
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message || tr("Tiêu đề không hợp lệ", "Invalid title")
      );
      return;
    }

    setError(null);
    updateMutation.mutate({
      id: session.id,
      data: { title: parsed.data.title },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground">
          {tr("Tiêu đề phiên chat", "Session Title")}{" "}
          <span className="text-destructive">*</span>
        </label>
        <input
          type="text"
          maxLength={255}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError(null);
          }}
          placeholder={tr("Nhập tiêu đề...", "Enter title...")}
          className="h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
          autoFocus
        />
        {error && (
          <p className="text-[11px] font-medium text-destructive">{error}</p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={updateMutation.isPending}
          onClick={onCancel}
          className="h-8 text-xs rounded-xl"
        >
          {tr("Hủy", "Cancel")}
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={updateMutation.isPending}
          className="h-8 text-xs rounded-xl font-semibold"
        >
          {updateMutation.isPending && (
            <Loader2 className="mr-1.5 size-3.5 animate-spin" />
          )}
          {tr("Lưu thay đổi", "Save Changes")}
        </Button>
      </div>
    </form>
  );
}

export function RagSessionRenameModal({
  session,
  open,
  onOpenChange,
}: RagSessionRenameModalProps) {
  const { tr } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
              <Pencil className="size-4" />
            </div>
            {tr("Đổi tên phiên chat", "Rename Chat Session")}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {tr(
              "Nhập tiêu đề mới để dễ dàng nhận diện cuộc trò chuyện này.",
              "Enter a new title to easily identify this conversation."
            )}
          </DialogDescription>
        </DialogHeader>

        {open && session && (
          <RagSessionRenameForm
            key={session.id}
            session={session}
            onCancel={() => onOpenChange(false)}
            onSuccess={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
