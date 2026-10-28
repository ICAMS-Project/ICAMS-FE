import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { CalendarPlus, Loader2 } from "lucide-react";
import {
  createMeetingRecordSchema,
  type CreateMeetingRecordFormData,
} from "../schema";
import { useCreateMeetingRecord } from "../hooks";

interface CreateMeetingRecordModalProps {
  workspaceId: string;
  workspaceName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateMeetingRecordModal({
  workspaceId,
  workspaceName,
  open,
  onOpenChange,
}: CreateMeetingRecordModalProps) {
  // Format current datetime for datetime-local input (YYYY-MM-DDTHH:mm)
  const getDefaultDatetime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateMeetingRecordFormData>({
    resolver: zodResolver(createMeetingRecordSchema),
    defaultValues: {
      title: "",
      scheduledStart: getDefaultDatetime(),
      description: "",
      workspaceId: workspaceId || "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: "",
        scheduledStart: getDefaultDatetime(),
        description: "",
        workspaceId: workspaceId || "",
      });
    }
  }, [open, workspaceId, reset]);

  const createMutation = useCreateMeetingRecord({
    onSuccess: () => {
      reset();
      onOpenChange(false);
    },
  });

  const onSubmit = (data: CreateMeetingRecordFormData) => {
    // Convert local datetime to full ISO-8601 string before sending
    const isoDate = new Date(data.scheduledStart).toISOString();
    createMutation.mutate({
      ...data,
      scheduledStart: isoDate,
      workspaceId: workspaceId || data.workspaceId,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
              <CalendarPlus className="size-4" />
            </div>
            Tạo mới Biên bản Cuộc họp
          </DialogTitle>
          <DialogDescription className="text-xs">
            {workspaceName ? (
              <>
                Tạo phiên họp mới trong Không gian làm việc:{" "}
                <span className="font-semibold text-foreground">
                  {workspaceName}
                </span>
              </>
            ) : (
              "Lên lịch và khởi tạo biên bản phiên họp mới trong hệ thống."
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          {/* Workspace ID hidden if provided */}
          <input type="hidden" {...register("workspaceId")} value={workspaceId} />

          {/* Tiêu đề cuộc họp */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Tiêu đề cuộc họp <span className="text-destructive">*</span>
            </label>
            <input
              type="text"
              placeholder="VD: Họp định kỳ tuần 42 - Đánh giá tiến độ..."
              {...register("title")}
              className="h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
            />
            {errors.title && (
              <p className="text-[11px] font-medium text-destructive">
                {errors.title.message}
              </p>
            )}
          </div>

          {/* Thời gian bắt đầu */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Thời gian bắt đầu dự kiến <span className="text-destructive">*</span>
            </label>
            <input
              type="datetime-local"
              {...register("scheduledStart")}
              className="h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
            />
            {errors.scheduledStart && (
              <p className="text-[11px] font-medium text-destructive">
                {errors.scheduledStart.message}
              </p>
            )}
          </div>

          {/* Mô tả cuộc họp */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Mô tả / Nội dung chương trình
            </label>
            <textarea
              rows={3}
              placeholder="Ghi chú tóm tắt nội dung cuộc họp hoặc agenda thảo luận..."
              {...register("description")}
              className="w-full rounded-xl border border-input bg-muted/40 p-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background resize-none"
            />
            {errors.description && (
              <p className="text-[11px] font-medium text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={createMutation.isPending}
              onClick={() => onOpenChange(false)}
              className="h-9 text-xs rounded-xl"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={createMutation.isPending}
              className="h-9 text-xs rounded-xl font-semibold"
            >
              {createMutation.isPending && (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              )}
              Tạo cuộc họp
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
