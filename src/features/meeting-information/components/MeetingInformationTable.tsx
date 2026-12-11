import { useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Calendar,
  Clock,
  Edit3,
  Power,
  UserPlus,
  Loader2,
  ArrowRight,
  Headphones,
  Play,
  MicOff,
  Lock,
  CheckCircle2,
  FileText,
  Trash2,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar";
import type { MeetingInformation, MeetingInformationUser } from "../types";
import type { WorkspaceUser } from "@/features/workspaces/types";
import { useMeetingInformationUsers } from "../hooks";
import { EditMeetingInformationModal } from "./EditMeetingInformationModal";
import { DeleteMeetingInformationModal } from "./DeleteMeetingInformationModal";
import { AddMeetingInformationUserModal } from "./AddMeetingInformationUserModal";
import { QuickAudioPlayerModal } from "./QuickAudioPlayerModal";
import { getMeetingAudioInfo } from "../utils/audio";
import { useTranslation } from "@/shared/i18n";
import { useAuthStore } from "@/features/auth/store";
import { useMyMeetingMinutes } from "@/features/meeting-minutes/hooks/useMeetingMinutes";
import { getMeetingRoleDisplayName, isSecretary } from "@/shared/utils/role";

interface MeetingInformationTableProps {
  meetingInformation: MeetingInformation[];
  workspaceName?: string;
  workspaceUsers?: WorkspaceUser[];
  workspaceId?: string;
  canManageMeetings?: boolean;
  onRefresh?: () => void;
}

const getAvatarBgColor = (name: string) => {
  const colors = [
    "bg-blue-600 text-white",
    "bg-amber-600 text-white",
    "bg-emerald-600 text-white",
    "bg-purple-600 text-white",
    "bg-indigo-600 text-white",
    "bg-rose-600 text-white",
    "bg-cyan-600 text-white",
    "bg-teal-600 text-white",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

function MeetingMembersCell({
  meeting,
  onManageUsers,
}: {
  meeting: MeetingInformation;
  onManageUsers?: () => void;
}) {
  const { data: meetingData, isLoading } = useMeetingInformationUsers(meeting.id);
  const { t } = useTranslation();

  const members: MeetingInformationUser[] =
    meetingData?.meetingUsers ||
    meeting.meetingUsers ||
    meeting.users ||
    [];

  if (isLoading && (!members || members.length === 0)) {
    return (
      <div className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
        <Loader2 className="size-3 animate-spin text-muted-foreground/70" />
        <span className="text-[10px]">{t("meetingTable.loading")}</span>
      </div>
    );
  }

  if (members.length === 0) {
    return (
      <button
        type="button"
        onClick={onManageUsers}
        className="text-[11px] text-muted-foreground hover:text-primary transition-colors cursor-pointer group flex items-center gap-1"
        title={t("meetingTable.assignMembersTitle")}
      >
        <span>{t("meetingTable.noMembers")}</span>
        <UserPlus className="size-3 opacity-0 group-hover:opacity-100 transition-opacity" />
      </button>
    );
  }

  const preview = members.slice(0, 3);
  const remaining = members.length - preview.length;
  const secretary = members.find((m) => m.meetingRole?.toLowerCase() === "secretary");

  return (
    <div
      onClick={onManageUsers}
      className={`${onManageUsers ? "cursor-pointer" : "cursor-default"} group py-1 space-y-1`}
      title={t("meetingTable.membersCountTitle", { count: members.length })}
    >
      <div className="flex items-center -space-x-2.5">
        {preview.map((u, idx) => {
          const userObj = u.user;
          const name =
            userObj?.fullName || userObj?.email || `${t("meetingTable.member")} ${idx + 1}`;
          const rawRole = u.meetingRole || "Participant";
          const role = getMeetingRoleDisplayName(rawRole);
          const isSec = isSecretary(rawRole);
          const uObj = userObj as (typeof userObj & { profilePicture?: string; avatar?: string }) | undefined;
          const avatarUrl = uObj?.profilePicture || uObj?.avatar;

          return (
            <Avatar
              key={u.userId || idx}
              className={`size-8 border-2 border-background ring-1 shadow-xs transition-transform duration-200 group-hover:scale-105 ${
                isSec ? "ring-purple-500/80" : "ring-border/80"
              }`}
              title={`${name} (${role})${isSec ? ` - ${t("meetingTable.uploadPermission")}` : ""}`}
            >
              {avatarUrl && <AvatarImage src={avatarUrl} alt={name} />}
              <AvatarFallback
                className={`text-[10px] font-black ${
                  isSec ? "bg-purple-600 text-white" : getAvatarBgColor(name)
                }`}
              >
                {name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          );
        })}

        {remaining > 0 && (
          <div
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-foreground border-2 border-background ring-1 ring-border/80 shadow-xs transition-transform duration-200 group-hover:scale-105"
            title={t("meetingTable.moreMembers", { count: remaining })}
          >
            +{remaining}
          </div>
        )}
      </div>

      <div className="text-[10px] leading-tight">
        {secretary ? (
          <span
            className="font-semibold text-purple-600 dark:text-purple-400 truncate block max-w-[150px]"
            title={`${t("meetingTable.secretary")}: ${secretary.user?.fullName || secretary.userId}`}
          >
            {t("meetingTable.secretary")}: {secretary.user?.fullName || t("meetingTable.assigned")}
          </span>
        ) : (
          <span className="font-medium text-amber-600 dark:text-amber-400 truncate block">
            {t("meetingTable.noSecretary")}
          </span>
        )}
      </div>
    </div>
  );
}

export function MeetingInformationTable({
  meetingInformation,
  workspaceUsers,
  workspaceId,
  canManageMeetings,
}: MeetingInformationTableProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, tr, isEnglish } = useTranslation();
  const dateLocale = isEnglish ? "en-GB" : "vi-VN";
  const isAdminPath = location.pathname.startsWith("/admin");

  const currentUserId = useAuthStore((s) =>
    String(s.userId || s.user?.id || "").trim()
  );
  const currentUserWsMember = workspaceUsers?.find(
    (u) => String(u.userId) === currentUserId
  );
  const wsRole = (currentUserWsMember?.workspaceRole || "").trim().toLowerCase();
  const isWorkspaceManager =
    canManageMeetings ?? (wsRole === "mana" || wsRole === "manager");

  const { data: myMinutes = [] } = useMyMeetingMinutes();
  const minuteStatusByMeetingId = useMemo(() => {
    const map = new Map<string, string>();
    for (const min of myMinutes) {
      if (!min.meetingId) continue;
      const key = String(min.meetingId);
      const status = String(min.status || "").trim().toLowerCase();
      if (map.get(key) === "approved") continue;
      if (status) {
        map.set(key, status);
      } else if (!map.has(key)) {
        map.set(key, "active");
      }
    }
    return map;
  }, [myMinutes]);

  const [selectedMeetingForEdit, setSelectedMeetingForEdit] =
    useState<MeetingInformation | null>(null);
  const [selectedMeetingForDelete, setSelectedMeetingForDelete] =
    useState<MeetingInformation | null>(null);
  const [selectedMeetingForUsers, setSelectedMeetingForUsers] =
    useState<MeetingInformation | null>(null);
  const [selectedMeetingForAudio, setSelectedMeetingForAudio] =
    useState<MeetingInformation | null>(null);

  return (
    <>
      <div className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 border-b border-border/70 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="py-3.5 px-4 font-semibold">{t("meetingTable.colMeeting")}</th>
                <th className="py-3.5 px-4 font-semibold">{t("meetingTable.colStartTime")}</th>
                <th className="py-3.5 px-4 font-semibold">{t("meetingTable.colStatus")}</th>
                <th className="py-3.5 px-4 font-semibold">{tr("Biên bản", "Minutes")}</th>
                <th className="py-3.5 px-4 font-semibold">{t("meetingTable.colRecording")}</th>
                <th className="py-3.5 px-4 font-semibold">{t("meetingTable.colMembers")}</th>
                <th className="py-3.5 px-4 font-semibold text-right">{t("meetingTable.colActions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {meetingInformation.map((m) => {
                const meetingDate = m.scheduledStart
                  ? new Date(m.scheduledStart).toLocaleDateString(dateLocale, {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })
                  : t("meetingTable.noDate");
                const meetingTime = m.scheduledStart
                  ? new Date(m.scheduledStart).toLocaleTimeString(dateLocale, {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "";

                const isActive = m.status === "active";
                const minuteStatusFromList = minuteStatusByMeetingId.get(String(m.id));
                const latestMinuteStatus = String(m.latestMeetingMinute?.status || "").trim().toLowerCase();
                const hasMinutesInArray = (m.meetingMinutes || []).length > 0;
                const anyApprovedInArray = (m.meetingMinutes || []).some(
                  (min) => String(min.status || "").trim().toLowerCase() === "approved"
                );
                const isMeetingApproved =
                  minuteStatusFromList === "approved" ||
                  latestMinuteStatus === "approved" ||
                  anyApprovedInArray;
                const hasMeetingMinutes =
                  Boolean(minuteStatusFromList) ||
                  Boolean(m.latestMeetingMinute) ||
                  hasMinutesInArray;
                const canOpenMeeting = !isAdminPath && (isActive || isWorkspaceManager);
                const targetWsId = workspaceId || m.workspaceId;
                const detailUrl = targetWsId
                  ? isAdminPath
                    ? `/admin/workspaces/${targetWsId}/meetings/${m.id}`
                    : `/workspaces/${targetWsId}/meetings/${m.id}`
                  : isAdminPath
                  ? `/admin/meetings/${m.id}`
                  : `/meetings/${m.id}`;

                const audioInfo = getMeetingAudioInfo(m);

                return (
                  <tr
                    key={m.id}
                    onClick={canOpenMeeting ? () => navigate(detailUrl) : undefined}
                    title={
                      !canOpenMeeting
                        ? isAdminPath
                          ? tr(
                              "Quản trị viên không có quyền xem chi tiết nội dung cuộc họp",
                              "System Admin cannot view meeting details"
                            )
                          : tr(
                              "Cuộc họp đang tạm ngưng — chỉ Quản lý Workspace mới có thể xem",
                              "Meeting is paused — only Workspace Manager can view"
                            )
                        : undefined
                    }
                    className={
                      canOpenMeeting
                        ? "hover:bg-muted/30 transition-colors group cursor-pointer"
                        : "bg-muted/15 opacity-65 cursor-not-allowed select-none"
                    }
                  >
                    {/* Cuộc họp (Title & Description) */}
                    <td className="py-4 px-4 max-w-xs sm:max-w-md">
                      <div className="flex items-start gap-2.5">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 mt-0.5 border border-blue-200/60 dark:border-blue-900/60 group-hover:scale-105 transition-transform">
                          <Calendar className="size-4" />
                        </div>
                        <div className="min-w-0">
                          <p
                            className={`font-bold text-sm text-foreground truncate flex items-center gap-1.5 ${
                              canOpenMeeting
                                ? "group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                                : ""
                            }`}
                          >
                            <span>{m.title}</span>
                            {canOpenMeeting ? (
                              <ArrowRight className="size-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-blue-600" />
                            ) : (
                              <Lock className="size-3.5 text-muted-foreground shrink-0" />
                            )}
                          </p>
                          <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                            {m.description || t("meetingTable.noDescription")}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Ngày & Giờ diễn ra */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 font-semibold text-foreground">
                        <Clock className="size-3.5 text-muted-foreground" />
                        <span>{meetingDate}</span>
                      </div>
                      {meetingTime && (
                        <span className="text-[10px] text-muted-foreground mt-0.5 block pl-5">
                          {meetingTime}
                        </span>
                      )}
                      {m.createdAt && (
                        <span className="text-[10px] text-muted-foreground/80 mt-0.5 block pl-5">
                          {tr("Tạo:", "Created:")}{" "}
                          {new Date(m.createdAt).toLocaleString(dateLocale, {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      )}
                    </td>

                    {/* Trạng thái (active/inactive) */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          isActive
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <span
                          className={`size-1.5 rounded-full ${
                            isActive ? "bg-emerald-500" : "bg-muted-foreground"
                          }`}
                        />
                        {isActive ? t("meetingTable.active") : t("meetingTable.inactive")}
                      </span>
                    </td>

                    {/* Trạng thái biên bản cuộc họp */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      {isMeetingApproved ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          <CheckCircle2 className="size-3 shrink-0" />
                          <span>{tr("Đã phê duyệt", "Approved")}</span>
                        </span>
                      ) : hasMeetingMinutes ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                          <Clock className="size-3 shrink-0" />
                          <span>{tr("Chờ phê duyệt", "Pending Approval")}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-muted/60 text-muted-foreground border border-border/60">
                          <FileText className="size-3 shrink-0" />
                          <span>{tr("Chưa có biên bản", "No Minutes")}</span>
                        </span>
                      )}
                    </td>

                    {/* Bản ghi âm (Audio recording) */}
                    <td
                      className="py-4 px-4 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {audioInfo.hasAudio ? (
                        <button
                          type="button"
                          disabled={!canOpenMeeting}
                          onClick={() => {
                            if (canOpenMeeting) setSelectedMeetingForAudio(m);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/25 transition-all group/btn cursor-pointer shadow-2xs hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                          title={
                            !canOpenMeeting
                              ? isAdminPath
                                ? tr(
                                    "Quản trị viên không có quyền xem chi tiết nội dung cuộc họp",
                                    "System Admin cannot view meeting details"
                                  )
                                : tr(
                                    "Cuộc họp đang tạm ngưng — chỉ Quản lý Workspace mới có thể xem",
                                    "Meeting is paused — only Workspace Manager can view"
                                  )
                              : t("meetingTable.listenAgainTitle")
                          }
                        >
                          <span className="size-4.5 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 group-hover/btn:scale-110 shadow-xs">
                            <Play className="size-2.5 ml-0.5" />
                          </span>
                          <span>{t("meetingTable.listenAgain")}</span>
                          {audioInfo.durationSeconds > 0 && (
                            <span className="text-[10px] font-mono text-blue-700 dark:text-blue-300 font-semibold opacity-90">
                              • {audioInfo.formattedDuration}
                            </span>
                          )}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground/70 italic">
                          <MicOff className="size-3" />
                          <span>{t("meetingTable.waitingSecretary")}</span>
                        </span>
                      )}
                    </td>

                    {/* Thành viên tham gia */}
                    <td
                      className="py-4 px-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MeetingMembersCell
                        meeting={m}
                        onManageUsers={
                          isWorkspaceManager && !isMeetingApproved
                            ? () => setSelectedMeetingForUsers(m)
                            : undefined
                        }
                      />
                    </td>

                    {/* Thao tác */}
                    <td
                      className="py-4 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        {/* Quick Listen Button if Audio is Available */}
                        {audioInfo.hasAudio && canOpenMeeting && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setSelectedMeetingForAudio(m)}
                            className="size-8 rounded-lg text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                            title={t("meetingTable.listenAgainTitle")}
                          >
                            <Headphones className="size-3.5" />
                          </Button>
                        )}

                        {/* Only Workspace Manager can add members, edit, or pause/delete meetings */}
                        {isWorkspaceManager && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={isMeetingApproved}
                              onClick={() => {
                                if (!isMeetingApproved) setSelectedMeetingForUsers(m);
                              }}
                              className="size-8 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 disabled:opacity-40 disabled:cursor-not-allowed"
                              title={
                                isMeetingApproved
                                  ? tr(
                                      "Biên bản đã được phê duyệt — không thể thêm thành viên",
                                      "Minutes approved — cannot add members"
                                    )
                                  : t("meetingTable.manageMembers")
                              }
                            >
                              <UserPlus className="size-3.5" />
                            </Button>

                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={isMeetingApproved}
                              onClick={() => {
                                if (!isMeetingApproved) setSelectedMeetingForEdit(m);
                              }}
                              className="size-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
                              title={
                                isMeetingApproved
                                  ? tr(
                                      "Biên bản đã được phê duyệt — không thể chỉnh sửa cuộc họp",
                                      "Minutes approved — cannot edit meeting"
                                    )
                                  : t("meetingTable.editMeeting")
                              }
                            >
                              <Edit3 className="size-3.5" />
                            </Button>

                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setSelectedMeetingForDelete(m)}
                              className={`size-8 rounded-lg ${
                                isActive
                                  ? "text-red-500 hover:text-red-600 hover:bg-red-500/15"
                                  : "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/15"
                              }`}
                              title={
                                isActive
                                  ? tr("Xóa cuộc họp", "Delete meeting")
                                  : t("meetingTable.reactivateMeeting")
                              }
                            >
                              {isActive ? (
                                <Trash2 className="size-3.5" />
                              ) : (
                                <Power className="size-3.5" />
                              )}
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <QuickAudioPlayerModal
        meeting={selectedMeetingForAudio}
        open={!!selectedMeetingForAudio}
        onOpenChange={(open) => !open && setSelectedMeetingForAudio(null)}
      />

      <EditMeetingInformationModal
        meeting={selectedMeetingForEdit}
        open={!!selectedMeetingForEdit}
        onOpenChange={(open) => !open && setSelectedMeetingForEdit(null)}
      />

      <DeleteMeetingInformationModal
        meeting={selectedMeetingForDelete}
        open={!!selectedMeetingForDelete}
        onOpenChange={(open) => !open && setSelectedMeetingForDelete(null)}
      />

      <AddMeetingInformationUserModal
        meetingInformationId={selectedMeetingForUsers?.id || ""}
        meetingTitle={selectedMeetingForUsers?.title}
        existingUsers={
          selectedMeetingForUsers?.meetingUsers ||
          selectedMeetingForUsers?.users ||
          []
        }
        workspaceUsers={workspaceUsers}
        workspaceId={selectedMeetingForUsers?.workspaceId || workspaceId}
        open={!!selectedMeetingForUsers}
        onOpenChange={(open) => !open && setSelectedMeetingForUsers(null)}
      />
    </>
  );
}
