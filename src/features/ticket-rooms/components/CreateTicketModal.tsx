import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import {
  createTicketRoomSchema,
  type CreateTicketRoomFormData,
} from "../schema";
import { useCreateTicketRoom } from "../hooks";
import type { TicketRoom } from "../types";
import { MessageSquarePlus, Paperclip, Send } from "lucide-react";

interface CreateTicketModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (room: TicketRoom) => void;
}

export function CreateTicketModal({
  open,
  onOpenChange,
  onSuccess,
}: CreateTicketModalProps) {
  const [showAttachInput, setShowAttachInput] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateTicketRoomFormData>({
    resolver: zodResolver(createTicketRoomSchema),
    defaultValues: {
      title: "",
      initialMessage: "",
      storageObjectId: "",
    },
  });

  const createMutation = useCreateTicketRoom({
    onSuccess: (room) => {
      reset();
      setShowAttachInput(false);
      onOpenChange(false);
      const normalized = (room as any)?.ticketRoom || (room as any)?.room || room;
      onSuccess?.(normalized);
    },
  });

  const onSubmit = (data: CreateTicketRoomFormData) => {
    createMutation.mutate({
      title: data.title.trim(),
      initialMessage: data.initialMessage.trim(),
      storageObjectId: data.storageObjectId?.trim() || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2 text-primary font-bold">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <MessageSquarePlus className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg">Tạo phòng yêu cầu hỗ trợ mới</DialogTitle>
              <DialogDescription className="text-xs">
                Mở một ticket room hỗ trợ kỹ thuật trực tiếp với Quản trị viên hệ thống.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          {/* Tiêu đề Ticket */}
          <div className="space-y-1.5">
            <Label htmlFor="title" className="text-xs font-semibold">
              Tiêu đề vấn đề <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              placeholder="Ví dụ: Lỗi không tải được tài liệu biên bản họp"
              {...register("title")}
              className="text-sm"
              disabled={createMutation.isPending}
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>

          {/* Nội dung ban đầu */}
          <div className="space-y-1.5">
            <Label htmlFor="initialMessage" className="text-xs font-semibold">
              Nội dung chi tiết <span className="text-destructive">*</span>
            </Label>
            <textarea
              id="initialMessage"
              rows={4}
              placeholder="Mô tả cụ thể lỗi gặp phải hoặc yêu cầu hỗ trợ..."
              {...register("initialMessage")}
              disabled={createMutation.isPending}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            />
            {errors.initialMessage && (
              <p className="text-xs text-destructive">
                {errors.initialMessage.message}
              </p>
            )}
          </div>

          {/* storageObjectId đính kèm */}
          {showAttachInput ? (
            <div className="space-y-1.5">
              <Label htmlFor="storageObjectId" className="text-xs font-semibold">
                ID đối tượng lưu trữ / File đính kèm (Storage Object ID)
              </Label>
              <Input
                id="storageObjectId"
                placeholder="Ví dụ: a4dfd1c3-294b-449e-b7d1-ea0d0d828bf7"
                {...register("storageObjectId")}
                className="text-xs font-mono"
                disabled={createMutation.isPending}
              />
              {errors.storageObjectId && (
                <p className="text-xs text-destructive">
                  {errors.storageObjectId.message}
                </p>
              )}
            </div>
          ) : (
            <div>
              <button
                type="button"
                onClick={() => setShowAttachInput(true)}
                className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-medium"
              >
                <Paperclip className="size-3.5" />
                Đính kèm Storage Object ID (Tùy chọn)
              </button>
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={createMutation.isPending}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="gap-2"
            >
              <Send className="size-4" />
              {createMutation.isPending ? "Đang gửi yêu cầu..." : "Gửi yêu cầu hỗ trợ"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
