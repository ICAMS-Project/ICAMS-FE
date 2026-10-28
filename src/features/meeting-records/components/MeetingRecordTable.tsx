import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Calendar,
  Clock,
  Edit3,
  Power,
  UserPlus,
  Sparkles,
  Loader2,
  ArrowRight,
  Headphones,
  Play,
  MicOff,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar";
import type { MeetingRecord, MeetingRecordUser } from "../types";
import type { WorkspaceUser } from "@/features/workspaces/types";
import { useMeetingRecordUsers } from "../hooks";
import { EditMeetingRecordModal } from "./EditMeetingRecordModal";
import { DeleteMeetingRecordModal } from "./DeleteMeetingRecordModal";
import { AddMeetingRecordUserModal } from "./AddMeetingRecordUserModal";
import { QuickAudioPlayerModal } from "./QuickAudioPlayerModal";
import { getMeetingAudioInfo } from "../utils/audio";

interface MeetingRecordTableProps {
  meetingRecords: MeetingRecord[];
  workspaceName?: string;
  workspaceUsers?: WorkspaceUser[];
  workspaceId?: string;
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
  meeting: MeetingRecord;
  onManageUsers: () => void;
}) {
  const { data: meetingData, isLoading } = useMeetingRecordUsers(meeting.id);

  const members: MeetingRecordUser[] =
    meetingData?.meetingUsers ||
    meeting.meetingUsers ||
    meeting.meetingRecordUsers ||
    meeting.users ||
    [];

  if (isLoading && (!members || members.length === 0)) {
    return (
      <div className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
        <Loader2 className="size-3 animate-spin text-muted-foreground/70" />
        <span className="text-[10px]">Đang tải...</span>
      </div>
    );
  }

  if (members.length === 0) {
    return (
      <button
        type="button"
        onClick={onManageUsers}
        className="text-[11px] text-muted-foreground hover:text-primary transition-colors cursor-pointer group flex items-center gap-1"
        title="Nhấn để gán thành viên vào cuộc họp"
      >
        <span>Chưa có</span>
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
      className="cursor-pointer group py-1 space-y-1"
      title={`${members.length} thành viên tham gia - Nhấn để quản lý`}
    >
      <div className="flex items-center -space-x-2.5">
        {preview.map((u, idx) => {
          const userObj = u.user;
          const name =
            userObj?.fullName || userObj?.email || `Thành viên ${idx + 1}`;
          const role = u.meetingRole || "Participant";
          const isSec = role.toLowerCase() === "secretary";
          const uObj = userObj as (typeof userObj & { profilePicture?: string; avatar?: string }) | undefined;
          const avatarUrl = uObj?.profilePicture || uObj?.avatar;

          return (
            <Avatar
              key={u.userId || idx}
              className={`size-8 border-2 border-background ring-1 shadow-xs transition-transform duration-200 group-hover:scale-105 ${
                isSec ? "ring-purple-500/80" : "ring-border/80"
              }`}
              title={`${name} (${role})${isSec ? " - Quyền upload" : ""}`}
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
            title={`+${remaining} thành viên khác`}
          >
            +{remaining}
          </div>
        )}
      </div>

      <div className="text-[10px] leading-tight">
        {secretary ? (
          <span
            className="font-semibold text-purple-600 dark:text-purple-400 truncate block max-w-[150px]"
            title={`Thư ký: ${secretary.user?.fullName || secretary.userId}`}
          >
            Thư ký: {secretary.user?.fullName || "Đã phân công"}
          </span>
        ) : (
          <span className="font-medium text-amber-600 dark:text-amber-400 truncate block">
            Chưa có Thư ký
          </span>
        )}
      </div>
    </div>
  );
}

export function MeetingRecordTable({
  meetingRecords,
  workspaceUsers,
  workspaceId,
}: MeetingRecordTableProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith("/admin");

  const [selectedMeetingForEdit, setSelectedMeetingForEdit] =
    useState<MeetingRecord | null>(null);
  const [selectedMeetingForDelete, setSelectedMeetingForDelete] =
    useState<MeetingRecord | null>(null);
  const [selectedMeetingForUsers, setSelectedMeetingForUsers] =
    useState<MeetingRecord | null>(null);
  const [selectedMeetingForAudio, setSelectedMeetingForAudio] =
    useState<MeetingRecord | null>(null);

  return (
    <>
      <div className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 border-b border-border/70 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="py-3.5 px-4 font-semibold">CUỘC HỌP</th>
                <th className="py-3.5 px-4 font-semibold">THỜI GIAN BẮT ĐẦU</th>
                <th className="py-3.5 px-4 font-semibold">TRẠNG THÁI</th>
                <th className="py-3.5 px-4 font-semibold">BẢN GHI ÂM</th>
                <th className="py-3.5 px-4 font-semibold">THÀNH VIÊN</th>
                <th className="py-3.5 px-4 font-semibold text-right">THAO TÁC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {meetingRecords.map((m) => {
                const meetingDate = m.scheduledStart
                  ? new Date(m.scheduledStart).toLocaleDateString("vi-VN", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })
                  : "Chưa đặt ngày";
                const meetingTime = m.scheduledStart
                  ? new Date(m.scheduledStart).toLocaleTimeString("vi-VN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "";

                const isActive = m.status === "active";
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
                    onClick={() => navigate(detailUrl)}
                    className="hover:bg-muted/30 transition-colors group cursor-pointer"
                  >
                    {/* Cuộc họp (Title & Description) */}
                    <td className="py-4 px-4 max-w-xs sm:max-w-md">
                      <div className="flex items-start gap-2.5">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 mt-0.5 border border-blue-200/60 dark:border-blue-900/60 group-hover:scale-105 transition-transform">
                          <Calendar className="size-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-foreground truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors flex items-center gap-1.5">
                            <span>{m.title}</span>
                            <ArrowRight className="size-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-blue-600" />
                          </p>
                          <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                            {m.description || "Chưa có mô tả chi tiết."}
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
                        {isActive ? "Đang hoạt động" : "Tạm ngưng"}
                      </span>
                    </td>

                    {/* Bản ghi âm (Audio recording) */}
                    <td
                      className="py-4 px-4 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {audioInfo.hasAudio ? (
                        <button
                          type="button"
                          onClick={() => setSelectedMeetingForAudio(m)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/25 transition-all group/btn cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                          title="Bấm để mở trình phát nghe lại bản ghi âm cuộc họp"
                        >
                          <span className="size-4.5 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 group-hover/btn:scale-110 shadow-xs">
                            <Play className="size-2.5 ml-0.5" />
                          </span>
                          <span>Nghe lại</span>
                          {audioInfo.durationSeconds > 0 && (
                            <span className="text-[10px] font-mono text-blue-700 dark:text-blue-300 font-semibold opacity-90">
                              • {audioInfo.formattedDuration}
                            </span>
                          )}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground/70 italic">
                          <MicOff className="size-3" />
                          <span>Chờ Thư ký up</span>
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
                        onManageUsers={() => setSelectedMeetingForUsers(m)}
                      />
                    </td>

                    {/* Thao tác */}
                    <td
                      className="py-4 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        {/* Quick Listen Button if Audio is Available */}
                        {audioInfo.hasAudio && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setSelectedMeetingForAudio(m)}
                            className="size-8 rounded-lg text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                            title="Nghe lại bản ghi âm cuộc họp"
                          >
                            <Headphones className="size-3.5" />
                          </Button>
                        )}

                        {/* Process AI / Detail Workflow Button */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(detailUrl)}
                          className="h-8 px-2.5 rounded-lg text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-xs font-semibold gap-1.5"
                          title="Xử lý ghi âm & Thẩm định AI (3 bước)"
                        >
                          <Sparkles className="size-3.5" />
                          <span className="hidden xl:inline">Quy trình AI</span>
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedMeetingForUsers(m)}
                          className="size-8 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10"
                          title="Quản lý thành viên cuộc họp"
                        >
                          <UserPlus className="size-3.5" />
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedMeetingForEdit(m)}
                          className="size-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                          title="Chỉnh sửa thông tin cuộc họp"
                        >
                          <Edit3 className="size-3.5" />
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedMeetingForDelete(m)}
                          className={`size-8 rounded-lg ${
                            isActive
                              ? "text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10"
                              : "text-muted-foreground hover:text-emerald-600 hover:bg-emerald-500/10"
                          }`}
                          title={
                            isActive
                              ? "Tạm ngưng cuộc họp"
                              : "Kích hoạt lại cuộc họp"
                          }
                        >
                          <Power className="size-3.5" />
                        </Button>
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

      <EditMeetingRecordModal
        meeting={selectedMeetingForEdit}
        open={!!selectedMeetingForEdit}
        onOpenChange={(open) => !open && setSelectedMeetingForEdit(null)}
      />

      <DeleteMeetingRecordModal
        meeting={selectedMeetingForDelete}
        open={!!selectedMeetingForDelete}
        onOpenChange={(open) => !open && setSelectedMeetingForDelete(null)}
      />

      <AddMeetingRecordUserModal
        meetingRecordId={selectedMeetingForUsers?.id || ""}
        meetingTitle={selectedMeetingForUsers?.title}
        existingUsers={
          selectedMeetingForUsers?.meetingUsers ||
          selectedMeetingForUsers?.meetingRecordUsers ||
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
