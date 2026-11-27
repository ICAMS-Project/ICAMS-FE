import { useMemo } from "react";
import {
  Calendar,
  Clock,
  FileAudio,
  FolderKanban,
  ShieldCheck,
  UserCheck,
  Video,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Badge } from "@/shared/components/ui/badge";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import {
  useMeetingInformation,
  useMeetingInformationDetail,
} from "@/features/meeting-information/hooks/useMeetingInformation";
import type { MeetingInformation, MeetingInformationUser } from "@/features/meeting-information/types";
import { useWorkspaces, useWorkspaceDetail } from "@/features/workspaces/hooks";
import { useTranslation } from "@/shared/i18n";
import type { AudioUpload } from "../types";

interface MeetingAudioInfoModalProps {
  upload: AudioUpload | null;
  onClose: () => void;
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

const formatFileSize = (sizeStr?: string | number | null): string => {
  if (!sizeStr) return "N/A";
  const bytes = Number(sizeStr);
  if (Number.isNaN(bytes) || bytes <= 0) return "N/A";
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${(bytes / 1024).toFixed(1)} KB`;
};

const getHostFromMeeting = (
  meeting?: MeetingInformation | null,
  fallbackText = "N/A"
): string => {
  if (!meeting) return fallbackText;
  const members: MeetingInformationUser[] =
    meeting.meetingUsers || meeting.users || [];

  const hostMember = members.find((m) => {
    const role = (m.meetingRole || "").trim().toLowerCase();
    return role === "host" || role === "manager" || role === "chair";
  });

  if (hostMember?.user) {
    return hostMember.user.fullName || hostMember.user.email || fallbackText;
  }
  if (meeting.creator) {
    return meeting.creator.fullName || meeting.creator.email || fallbackText;
  }
  return fallbackText;
};

export function MeetingAudioInfoModal({ upload, onClose }: MeetingAudioInfoModalProps) {
  const { tr, language } = useTranslation();

  const { data: allMeetings = [], isLoading: isLoadingMeetings } = useMeetingInformation();
  const { data: allWorkspaces = [], isLoading: isLoadingWorkspaces } = useWorkspaces();

  // Tìm meeting chứa audio upload này (theo meetingId hoặc danh sách audioUploads của meeting)
  const matchedMeetingFromList = useMemo(() => {
    if (!upload || !Array.isArray(allMeetings)) return undefined;
    if (upload.meetingId) {
      const byId = allMeetings.find((m) => String(m.id) === String(upload.meetingId));
      if (byId) return byId;
    }
    return allMeetings.find((m) =>
      m.audioUploads?.some((au) => String(au.id) === String(upload.id))
    );
  }, [upload, allMeetings]);

  const resolvedMeetingId = upload?.meetingId || matchedMeetingFromList?.id || "";
  const { data: meetingDetail, isLoading: isLoadingMeetingDetail } =
    useMeetingInformationDetail(resolvedMeetingId);

  const meeting = meetingDetail || matchedMeetingFromList;
  const resolvedWorkspaceId =
    meeting?.workspaceId || meeting?.workspace?.id || "";

  const matchedWorkspaceFromList = useMemo(() => {
    if (!resolvedWorkspaceId || !Array.isArray(allWorkspaces)) return undefined;
    return allWorkspaces.find((w) => String(w.id) === String(resolvedWorkspaceId));
  }, [resolvedWorkspaceId, allWorkspaces]);

  const { data: workspaceDetail, isLoading: isLoadingWorkspaceDetail } =
    useWorkspaceDetail(resolvedWorkspaceId);

  const workspace = workspaceDetail || matchedWorkspaceFromList || meeting?.workspace;

  const workspaceManagers = useMemo(() => {
    const members =
      workspaceDetail?.workspaceUsers || matchedWorkspaceFromList?.workspaceUsers || [];
    const managers = members.filter((m) => {
      const role = (
        m.workspaceRole ||
        (m as { role?: string }).role ||
        ""
      )
        .trim()
        .toLowerCase();
      return role === "mana" || role === "manager" || role === "admin";
    });
    if (managers.length === 0) return "";
    return managers
      .map((m) => m.user?.fullName || m.user?.email || "")
      .filter(Boolean)
      .join(", ");
  }, [workspaceDetail, matchedWorkspaceFromList]);

  const createdAt = upload?.uploadedAt || upload?.storageObject?.createdAt;
  const formattedCreatedAt = createdAt
    ? new Date(createdAt).toLocaleString(language === "vi" ? "vi-VN" : "en-US", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : tr("Chưa cập nhật", "Not updated");

  const isLoadingContext =
    isLoadingMeetings ||
    isLoadingWorkspaces ||
    (Boolean(resolvedMeetingId) && isLoadingMeetingDetail) ||
    (Boolean(resolvedWorkspaceId) && isLoadingWorkspaceDetail);

  return (
    <Dialog open={Boolean(upload)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl p-5 gap-3.5 max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-1">
          <DialogTitle className="text-base font-bold">
            {tr("Chi tiết âm thanh cuộc họp", "Meeting Audio Details")}
          </DialogTitle>
        </DialogHeader>

        {upload && (
          <div className="space-y-3.5">
            {/* Header file */}
            <div className="flex items-center gap-3.5 rounded-xl border border-border/60 bg-muted/20 p-3">
              <div className="size-11 shrink-0 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <FileAudio className="size-5.5" />
              </div>
              <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3
                    className="text-sm font-bold text-foreground leading-tight truncate"
                    title={upload.storageObject?.originalFileName}
                  >
                    {upload.storageObject?.originalFileName || `Audio #${upload.id}`}
                  </h3>
                  {upload.storageObject?.mimeType && (
                    <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                      {upload.storageObject.mimeType}
                    </p>
                  )}
                </div>
                <Badge
                  className={`shadow-none gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border w-fit shrink-0 ${getStatusBadgeClass(
                    upload.processingStatus
                  )}`}
                >
                  <span className="size-1.5 rounded-full bg-current" />
                  {getStatusLabel(upload.processingStatus, tr)}
                </Badge>
              </div>
            </div>

            {/* File metadata - 3 compact columns */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="border border-border/60 rounded-xl p-3 bg-muted/20 flex items-center gap-2.5">
                <div className="size-7 rounded-lg bg-background border border-border/60 flex items-center justify-center text-muted-foreground shrink-0">
                  <Calendar className="size-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-muted-foreground">
                    {tr("Ngày tạo", "Created at")}
                  </div>
                  <div className="text-xs font-semibold truncate" title={formattedCreatedAt}>
                    {formattedCreatedAt}
                  </div>
                </div>
              </div>

              <div className="border border-border/60 rounded-xl p-3 bg-muted/20 flex items-center gap-2.5">
                <div className="size-7 rounded-lg bg-background border border-border/60 flex items-center justify-center text-muted-foreground shrink-0">
                  <Clock className="size-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-muted-foreground">
                    {tr("Thời lượng", "Duration")}
                  </div>
                  <div className="text-xs font-semibold">
                    {upload.durationSeconds ? `${upload.durationSeconds}s` : "N/A"}
                  </div>
                </div>
              </div>

              <div className="border border-border/60 rounded-xl p-3 bg-muted/20 flex items-center gap-2.5">
                <div className="size-7 rounded-lg bg-background border border-border/60 flex items-center justify-center text-muted-foreground shrink-0">
                  <FileAudio className="size-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-muted-foreground">
                    {tr("Dung lượng", "File size")}
                  </div>
                  <div className="text-xs font-semibold">
                    {formatFileSize(upload.storageObject?.fileSize)}
                  </div>
                </div>
              </div>
            </div>

            {/* Meeting & Workspace metadata - 2x2 grid */}
            <div className="border border-border/60 rounded-xl p-3.5 bg-muted/20">
              {isLoadingContext && !meeting ? (
                <div className="py-4 flex justify-center">
                  <LoadingSpinner size="sm" />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-start gap-2.5 rounded-lg bg-background/80 border border-border/50 p-2.5">
                    <div className="size-7 rounded-lg bg-muted/60 flex items-center justify-center text-primary shrink-0">
                      <Video className="size-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] text-muted-foreground">
                        {tr("Thông tin cuộc họp", "Meeting Information")}
                      </div>
                      <div className="text-xs font-semibold text-foreground break-words mt-0.5">
                        {meeting?.title || tr("Chưa gắn cuộc họp", "Unassigned meeting")}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-lg bg-background/80 border border-border/50 p-2.5">
                    <div className="size-7 rounded-lg bg-muted/60 flex items-center justify-center text-primary shrink-0">
                      <UserCheck className="size-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] text-muted-foreground">
                        {tr("Người chủ trì", "Meeting Host")}
                      </div>
                      <div className="text-xs font-semibold text-foreground break-words mt-0.5">
                        {getHostFromMeeting(
                          meeting,
                          tr("Chưa có thông tin người chủ trì", "No host assigned")
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-lg bg-background/80 border border-border/50 p-2.5">
                    <div className="size-7 rounded-lg bg-muted/60 flex items-center justify-center text-primary shrink-0">
                      <FolderKanban className="size-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] text-muted-foreground">
                        {tr("Không gian làm việc", "Workspace")}
                      </div>
                      <div className="text-xs font-semibold text-foreground break-words mt-0.5">
                        {workspace?.name || tr("Chưa xác định", "Unknown workspace")}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-lg bg-background/80 border border-border/50 p-2.5">
                    <div className="size-7 rounded-lg bg-muted/60 flex items-center justify-center text-primary shrink-0">
                      <ShieldCheck className="size-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] text-muted-foreground">
                        {tr("Quản lý không gian", "Workspace Manager")}
                      </div>
                      <div className="text-xs font-semibold text-foreground break-words mt-0.5">
                        {workspaceManagers ||
                          tr("Chưa có thông tin quản lý", "No manager assigned")}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
