import {
  MessageSquare,
  Headphones,
  Briefcase,
  Calendar,
  UploadCloud,
  Mic,
  FileEdit,
  FileCheck2,
  Bell,
  type LucideIcon,
} from "lucide-react";
import type { AppNotification, NotificationType } from "../types";

export interface NotificationTypeMeta {
  type: NotificationType | string;
  label: string;
  labelEn?: string;
  icon: LucideIcon;
  iconColorClass: string;
  bgColorClass: string;
  borderColorClass: string;
}

const NOTIFICATION_META_MAP: Record<NotificationType, NotificationTypeMeta> = {
  chat_message: {
    type: "chat_message",
    label: "Tin nhắn hỗ trợ",
    labelEn: "Support Message",
    icon: MessageSquare,
    iconColorClass: "text-blue-600 dark:text-blue-400",
    bgColorClass: "bg-blue-500/10",
    borderColorClass: "border-blue-500/20",
  },
  support_ticket: {
    type: "support_ticket",
    label: "Ticket hỗ trợ",
    labelEn: "Support Ticket",
    icon: Headphones,
    iconColorClass: "text-orange-600 dark:text-orange-400",
    bgColorClass: "bg-orange-500/10",
    borderColorClass: "border-orange-500/20",
  },
  workspace_invite: {
    type: "workspace_invite",
    label: "Lời mời Workspace",
    labelEn: "Workspace Invite",
    icon: Briefcase,
    iconColorClass: "text-emerald-600 dark:text-emerald-400",
    bgColorClass: "bg-emerald-500/10",
    borderColorClass: "border-emerald-500/20",
  },
  meeting_invite: {
    type: "meeting_invite",
    label: "Lời mời cuộc họp",
    labelEn: "Meeting Invite",
    icon: Calendar,
    iconColorClass: "text-purple-600 dark:text-purple-400",
    bgColorClass: "bg-purple-500/10",
    borderColorClass: "border-purple-500/20",
  },
  upload_completed: {
    type: "upload_completed",
    label: "Upload âm thanh",
    labelEn: "Audio Upload",
    icon: UploadCloud,
    iconColorClass: "text-cyan-600 dark:text-cyan-400",
    bgColorClass: "bg-cyan-500/10",
    borderColorClass: "border-cyan-500/20",
  },
  analyze_completed: {
    type: "analyze_completed",
    label: "Phân tích giọng nói",
    labelEn: "Voice Analysis",
    icon: Mic,
    iconColorClass: "text-blue-700 dark:text-blue-400",
    bgColorClass: "bg-blue-600/10",
    borderColorClass: "border-blue-600/20",
  },
  summary_completed: {
    type: "summary_completed",
    label: "Tóm tắt AI hoàn tất",
    labelEn: "AI Summary Completed",
    icon: FileCheck2,
    iconColorClass: "text-amber-600 dark:text-amber-400",
    bgColorClass: "bg-amber-500/10",
    borderColorClass: "border-amber-500/20",
  },
  request_revision_created: {
    type: "request_revision_created",
    label: "Yêu cầu chỉnh sửa mới",
    labelEn: "New Revision Request",
    icon: FileEdit,
    iconColorClass: "text-orange-500 dark:text-orange-400",
    bgColorClass: "bg-orange-500/10",
    borderColorClass: "border-orange-500/20",
  },
  request_revision_updated: {
    type: "request_revision_updated",
    label: "Cập nhật chỉnh sửa",
    labelEn: "Revision Updated",
    icon: FileCheck2,
    iconColorClass: "text-teal-600 dark:text-teal-400",
    bgColorClass: "bg-teal-500/10",
    borderColorClass: "border-teal-500/20",
  },
};

export function getNotificationMeta(type?: string): NotificationTypeMeta {
  if (type && type in NOTIFICATION_META_MAP) {
    return NOTIFICATION_META_MAP[type as NotificationType];
  }
  return {
    type: type || "system",
    label: "Thông báo hệ thống",
    labelEn: "System Notification",
    icon: Bell,
    iconColorClass: "text-primary",
    bgColorClass: "bg-primary/10",
    borderColorClass: "border-primary/20",
  };
}

export const ALL_NOTIFICATION_TYPES: { value: NotificationType; label: string; labelEn: string }[] = [
  { value: "chat_message", label: "Tin nhắn hỗ trợ", labelEn: "Support Message" },
  { value: "support_ticket", label: "Ticket hỗ trợ", labelEn: "Support Ticket" },
  { value: "workspace_invite", label: "Lời mời Workspace", labelEn: "Workspace Invite" },
  { value: "meeting_invite", label: "Lời mời cuộc họp", labelEn: "Meeting Invite" },
  { value: "upload_completed", label: "Upload âm thanh", labelEn: "Audio Upload" },
  { value: "analyze_completed", label: "Phân tích giọng nói", labelEn: "Voice Analysis" },
  { value: "summary_completed", label: "Tóm tắt AI hoàn tất", labelEn: "AI Summary Completed" },
  { value: "request_revision_created", label: "Yêu cầu chỉnh sửa mới", labelEn: "New Revision Request" },
  { value: "request_revision_updated", label: "Cập nhật chỉnh sửa", labelEn: "Revision Updated" },
];

/**
 * Xác định đường dẫn điều hướng (route) khi người dùng click vào thông báo
 * Theo Bảng mục 7 trong FE_NOTIFICATIONS_GUIDE.md và cấu hình router thực tế của dự án
 */
export function resolveNotificationTargetRoute(
  notification: AppNotification,
  isAdmin: boolean = false
): string | null {
  const prefix = isAdmin ? "/admin" : "";
  const meetingId =
    notification.meetingInformation?.id || notification.meetingInformationId || "";

  switch (notification.type) {
    case "chat_message":
      return `${prefix}/tickets`;

    case "support_ticket":
      return isAdmin ? "/admin/tickets" : "/tickets";

    case "workspace_invite":
      return `${prefix}/workspaces`;

    case "meeting_invite":
      if (isAdmin) return "/admin/workspaces";
      return meetingId ? `/meetings/${meetingId}` : "/workspaces";

    case "upload_completed":
      if (isAdmin) return "/admin/workspaces";
      return meetingId ? `/meetings/${meetingId}?tab=audio` : "/workspaces";

    case "analyze_completed":
      if (isAdmin) return "/admin/workspaces";
      return meetingId
        ? `/meetings/${meetingId}?tab=transcripts`
        : "/transcripts";

    case "summary_completed":
      if (isAdmin) return "/admin/workspaces";
      return meetingId ? `/meetings/${meetingId}?tab=minutes` : "/workspaces";

    case "request_revision_created":
    case "request_revision_updated":
      if (isAdmin) return "/admin/revisions";
      return meetingId
        ? `/meetings/${meetingId}?tab=revisions`
        : "/revisions";

    default:
      if (isAdmin) {
        const text = `${notification.title || ""} ${notification.message || ""}`.toLowerCase();
        if (text.includes("phê duyệt") || text.includes("xét duyệt") || text.includes("approval")) {
          return "/admin/revisions";
        }
        return "/admin/workspaces";
      }
      if (meetingId) {
        return `/meetings/${meetingId}`;
      }
      return null;
  }
}

/**
 * Format thời gian tương đối tiếng Việt (vừa xong, X phút trước, X giờ trước...)
 */
export function formatNotificationTime(dateString?: string, isEnglish?: boolean): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;

  const now = Date.now();
  const diffSec = Math.floor((now - date.getTime()) / 1000);

  if (diffSec < 60) return isEnglish ? "Just now" : "Vừa xong";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return isEnglish ? `${diffMin}m ago` : `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return isEnglish ? `${diffHour}h ago` : `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return isEnglish ? `${diffDay}d ago` : `${diffDay} ngày trước`;

  return date.toLocaleString(isEnglish ? "en-GB" : "vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

