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
import { Edit3, Loader2 } from "lucide-react";
import {
  updateMeetingInformationSchema,
  type UpdateMeetingInformationFormData,
} from "../schema";
import { useUpdateMeetingInformation } from "../hooks";
import { useTranslation } from "@/shared/i18n";
import type { MeetingInformation } from "../types";

interface EditMeetingInformationModalProps {
  meeting: MeetingInformation | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditMeetingInformationModal({
  meeting,
  open,
  onOpenChange,
}: EditMeetingInformationModalProps) {
  const { tr } = useTranslation();
  const formatDatetimeForInput = (isoString?: string) => {
    if (!isoString) return "";
    try {
      const date = new Date(isoString);
      date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
      return date.toISOString().slice(0, 16);
    } catch {
      return "";
    }
  };

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateMeetingInformationFormData>({
    resolver: zodResolver(updateMeetingInformationSchema),
    defaultValues: {
      title: "",
      scheduledStart: "",
      description: "",
      workspaceId: "",
    },
  });

  useEffect(() => {
    if (meeting && open) {
      reset({
        title: meeting.title || "",
        scheduledStart: formatDatetimeForInput(meeting.scheduledStart),
        description: meeting.description || "",
        workspaceId: meeting.workspaceId || "",
      });
    }
  }, [meeting, open, reset]);

  const updateMutation = useUpdateMeetingInformation({
    onSuccess: () => {
      onOpenChange(false);
    },
  });

  const onSubmit = (data: UpdateMeetingInformationFormData) => {
    if (!meeting) return;
    const isoDate = new Date(data.scheduledStart).toISOString();
    updateMutation.mutate({
      id: meeting.id,
      data: {
        title: data.title,
        scheduledStart: isoDate,
        description: data.description,
        workspaceId: meeting.workspaceId,
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
              <Edit3 className="size-4" />
            </div>
            {tr("Chỉnh sửa Cuộc họp", "Edit Meeting")}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {tr("Cập nhật tiêu đề, thời gian bắt đầu hoặc mô tả cho phiên họp.", "Update the title, scheduled start time, or description for the meeting.")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          {/* Tiêu đề cuộc họp */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {tr("Tiêu đề cuộc họp", "Meeting Title")} <span className="text-destructive">*</span>
            </label>
            <input
              type="text"
              placeholder={tr("VD: Họp định kỳ...", "e.g., Weekly Sync...")}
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
              {tr("Thời gian bắt đầu dự kiến", "Scheduled Start Time")} <span className="text-destructive">*</span>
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
              {tr("Mô tả / Nội dung chương trình", "Description / Agenda")}
            </label>
            <textarea
              rows={3}
              placeholder={tr("Ghi chú tóm tắt nội dung cuộc họp...", "Brief summary of meeting content...")}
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
              disabled={updateMutation.isPending}
              onClick={() => onOpenChange(false)}
              className="h-9 text-xs rounded-xl"
            >
              {tr("Hủy", "Cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={updateMutation.isPending}
              className="h-9 text-xs rounded-xl font-semibold"
            >
              {updateMutation.isPending && (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              )}
              {tr("Lưu thay đổi", "Save Changes")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
