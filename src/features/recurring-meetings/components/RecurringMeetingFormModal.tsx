import { useMemo, useState } from "react";
import {
  CalendarClock,
  Check,
  Info,
  Loader2,
  Repeat,
  Search,
  UserPlus,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { Avatar, AvatarFallback } from "@/shared/components/ui/avatar";
import { useTranslation } from "@/shared/i18n";
import { useAuthStore } from "@/features/auth/store";
import { isManager, isSystemAdmin } from "@/shared/utils/role";
import { useUsers } from "@/features/users/hooks";
import {
  useMyWorkspaces,
  useWorkspaceDetail,
  useWorkspaces,
} from "@/features/workspaces/hooks";
import {
  buildUserWorkspacesMap,
  MemberWorkspaceBadges,
} from "@/shared/components/WorkspaceMemberBadges";
import type { Workspace } from "@/features/workspaces/types";
import { useCreateRecurringMeeting, useUpdateRecurringMeeting } from "../hooks";
import { recurringMeetingSchema } from "../schema";
import type {
  CreateRecurringMeetingDto,
  RecurringDefaultMember,
  RecurringFrequency,
  RecurringMeeting,
} from "../types";

interface RecurringMeetingFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schedule?: RecurringMeeting | null;
  defaultWorkspaceId?: string;
}

const FREQUENCY_OPTIONS: Array<{
  value: "daily" | "weekly" | "monthly";
  labelVi: string;
  labelEn: string;
}> = [
  { value: "daily", labelVi: "Hàng ngày", labelEn: "Daily" },
  { value: "weekly", labelVi: "Hàng tuần", labelEn: "Weekly" },
  { value: "monthly", labelVi: "Hàng tháng", labelEn: "Monthly" },
];

const WEEKDAY_OPTIONS = [
  { value: 1, labelVi: "T2", labelEn: "Mon" },
  { value: 2, labelVi: "T3", labelEn: "Tue" },
  { value: 3, labelVi: "T4", labelEn: "Wed" },
  { value: 4, labelVi: "T5", labelEn: "Thu" },
  { value: 5, labelVi: "T6", labelEn: "Fri" },
  { value: 6, labelVi: "T7", labelEn: "Sat" },
  { value: 0, labelVi: "CN", labelEn: "Sun" },
];

const MEETING_ROLES = [
  { value: "Participant", labelVi: "Người tham gia", labelEn: "Participant" },
  { value: "Secretary", labelVi: "Thư ký", labelEn: "Secretary" },
  { value: "Manager", labelVi: "Người chủ trì", labelEn: "Host" },
];

const INPUT_CLASS =
  "h-10 w-full rounded-xl border border-input bg-muted/40 px-3.5 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background";

function normalizeMeetingRole(role?: string): "Manager" | "Participant" | "Secretary" {
  const lower = (role || "").trim().toLowerCase();
  if (lower === "manager" || lower === "host") return "Manager";
  if (lower === "secretary") return "Secretary";
  return "Participant";
}

function buildInitialMemberMap(schedule?: RecurringMeeting | null): Record<string, string> {
  const memberMap: Record<string, string> = {};
  for (const m of schedule?.defaultMembers || []) {
    if (m.userId) {
      memberMap[m.userId] = normalizeMeetingRole(m.meetingRole);
    }
  }
  return memberMap;
}

function RecurringMeetingFormContent({
  onOpenChange,
  schedule,
  defaultWorkspaceId,
  workspaces,
}: Omit<RecurringMeetingFormModalProps, "open"> & { workspaces: Workspace[] }) {
  const { tr, isEnglish } = useTranslation();
  const isEditing = Boolean(schedule);
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [title, setTitle] = useState(schedule?.title || "");
  const [description, setDescription] = useState(schedule?.description || "");
  const [workspaceId, setWorkspaceId] = useState(
    schedule?.workspaceId || defaultWorkspaceId || workspaces[0]?.id || ""
  );
  const [frequency, setFrequency] = useState<RecurringFrequency>(
    (schedule?.frequency as RecurringFrequency) || "monthly"
  );
  const [interval, setInterval] = useState(schedule?.interval || 1);
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
    Array.isArray(schedule?.daysOfWeek) && schedule.daysOfWeek.length > 0
      ? schedule.daysOfWeek
      : [1, 3, 5]
  );
  const [dayOfMonth, setDayOfMonth] = useState(
    schedule?.dayOfMonth || new Date().getDate()
  );
  const [startTime, setStartTime] = useState(
    (schedule?.startTime || "09:00").slice(0, 5)
  );
  const [durationMinutes, setDurationMinutes] = useState(
    schedule?.durationMinutes || 60
  );
  const [startDate, setStartDate] = useState(
    schedule ? (schedule.startDate ? schedule.startDate.slice(0, 10) : "") : todayStr
  );
  const [endDate, setEndDate] = useState(
    schedule?.endDate ? schedule.endDate.slice(0, 10) : ""
  );
  const [createImmediately, setCreateImmediately] = useState(false);
  const [isActive, setIsActive] = useState(schedule?.isActive ?? true);
  const [selectedMembers, setSelectedMembers] = useState<Record<string, string>>(() =>
    buildInitialMemberMap(schedule)
  );
  const [memberSearch, setMemberSearch] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const effectiveWorkspaceId = workspaceId || defaultWorkspaceId || workspaces[0]?.id || "";
  const { data: workspaceDetail, isLoading: isLoadingWorkspace } =
    useWorkspaceDetail(effectiveWorkspaceId);
  const { data: usersData, isLoading: isLoadingUsers } = useUsers();
  const { data: allWorkspacesData } = useWorkspaces();

  const userWorkspacesMap = useMemo(
    () => buildUserWorkspacesMap(allWorkspacesData, effectiveWorkspaceId),
    [allWorkspacesData, effectiveWorkspaceId]
  );

  const availableMembers = useMemo(() => {
    const wsUsers = workspaceDetail?.workspaceUsers || [];
    const wsUserIds = new Set(wsUsers.map((wu) => String(wu.userId || wu.user?.id)));
    const map = new Map<
      string,
      {
        id: string;
        fullName: string;
        email: string;
        isInWorkspace: boolean;
        otherWorkspaces: string[];
      }
    >();

    (usersData || [])
      .filter(
        (u) =>
          (u.isActive || "").trim().toLowerCase() === "active" &&
          !isSystemAdmin(u.role)
      )
      .forEach((u) => {
        const inWs = wsUserIds.has(String(u.id));
        map.set(u.id, {
          id: u.id,
          fullName: u.fullName || u.email || u.id,
          email: u.email || "",
          isInWorkspace: inWs,
          otherWorkspaces: inWs ? [] : userWorkspacesMap.get(String(u.id)) || [],
        });
      });

    wsUsers.forEach((wu) => {
      const uid = String(wu.userId || wu.user?.id || "");
      if (!uid || map.has(uid)) return;
      const status = (wu.user?.isActive || "active").trim().toLowerCase();
      if (status !== "active" || isSystemAdmin(wu.user?.role)) return;
      map.set(uid, {
        id: uid,
        fullName: wu.user?.fullName || wu.user?.email || uid,
        email: wu.user?.email || "",
        isInWorkspace: true,
        otherWorkspaces: [],
      });
    });

    return Array.from(map.values()).sort((a, b) => {
      if (a.isInWorkspace !== b.isInWorkspace) return a.isInWorkspace ? -1 : 1;
      return a.fullName.localeCompare(b.fullName, "vi");
    });
  }, [usersData, workspaceDetail?.workspaceUsers, userWorkspacesMap]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return availableMembers;
    return availableMembers.filter(
      (m) =>
        m.fullName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.otherWorkspaces.some((ws) => ws.toLowerCase().includes(q))
    );
  }, [availableMembers, memberSearch]);

  const createMutation = useCreateRecurringMeeting({
    onSuccess: () => onOpenChange(false),
  });
  const updateMutation = useUpdateRecurringMeeting({
    onSuccess: () => onOpenChange(false),
  });

  const toggleWeekday = (day: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  };

  const toggleMember = (userId: string) => {
    setSelectedMembers((prev) => {
      if (prev[userId]) {
        const copy = { ...prev };
        delete copy[userId];
        return copy;
      }
      return { ...prev, [userId]: "Participant" };
    });
  };

  const setMemberRole = (userId: string, meetingRole: string) => {
    setSelectedMembers((prev) => ({
      ...prev,
      [userId]: meetingRole,
    }));
  };

  const scheduleSummaryText = useMemo(() => {
    const timeLabel = startTime || "09:00";
    if (frequency === "daily") {
      return interval === 1
        ? tr(
            `Tự động tạo cuộc họp mỗi ngày lúc ${timeLabel} (${durationMinutes} phút).`,
            `Automatically creates a meeting every day at ${timeLabel} (${durationMinutes} min).`
          )
        : tr(
            `Tự động tạo cuộc họp mỗi ${interval} ngày lúc ${timeLabel} (${durationMinutes} phút).`,
            `Automatically creates a meeting every ${interval} days at ${timeLabel} (${durationMinutes} min).`
          );
    }
    if (frequency === "weekly") {
      const labels = daysOfWeek
        .map((d) => {
          const found = WEEKDAY_OPTIONS.find((w) => w.value === d);
          return found ? (isEnglish ? found.labelEn : found.labelVi) : String(d);
        })
        .join(", ");
      return tr(
        `Tự động tạo mỗi ${interval} tuần vào [${labels || "—"}] lúc ${timeLabel} (${durationMinutes} phút).`,
        `Automatically creates every ${interval} week(s) on [${labels || "—"}] at ${timeLabel} (${durationMinutes} min).`
      );
    }
    return tr(
      `Tự động tạo vào ngày ${dayOfMonth} mỗi ${interval} tháng lúc ${timeLabel} (${durationMinutes} phút).`,
      `Automatically creates on day ${dayOfMonth} every ${interval} month(s) at ${timeLabel} (${durationMinutes} min).`
    );
  }, [frequency, interval, dayOfMonth, daysOfWeek, startTime, durationMinutes, tr, isEnglish]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const defaultMembers: RecurringDefaultMember[] = Object.entries(selectedMembers).map(
      ([userId, meetingRole]) => ({
        userId,
        meetingRole: normalizeMeetingRole(meetingRole),
      })
    );

    const parsed = recurringMeetingSchema.safeParse({
      title,
      description: description.trim() || undefined,
      workspaceId: effectiveWorkspaceId,
      frequency,
      interval,
      daysOfWeek: frequency === "weekly" ? daysOfWeek : undefined,
      dayOfMonth: frequency === "monthly" ? dayOfMonth : undefined,
      startTime,
      durationMinutes,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      createImmediately,
      defaultMembers,
      isActive,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || tr("Dữ liệu không hợp lệ", "Invalid data"));
      return;
    }

    const basePayload: CreateRecurringMeetingDto = {
      title: parsed.data.title,
      ...(parsed.data.description ? { description: parsed.data.description } : {}),
      workspaceId: parsed.data.workspaceId,
      frequency: parsed.data.frequency,
      interval: parsed.data.interval,
      ...(parsed.data.frequency === "weekly" && parsed.data.daysOfWeek?.length
        ? { daysOfWeek: parsed.data.daysOfWeek }
        : {}),
      ...(parsed.data.frequency === "monthly" && parsed.data.dayOfMonth
        ? { dayOfMonth: parsed.data.dayOfMonth }
        : {}),
      ...(parsed.data.startTime
        ? { startTime: parsed.data.startTime, timeOfDay: parsed.data.startTime }
        : {}),
      ...(parsed.data.durationMinutes ? { durationMinutes: parsed.data.durationMinutes } : {}),
      ...(parsed.data.startDate ? { startDate: parsed.data.startDate } : {}),
      ...(parsed.data.endDate ? { endDate: parsed.data.endDate } : {}),
      ...(defaultMembers.length > 0
        ? {
            defaultMembers,
            memberIds: defaultMembers.map((m) => m.userId),
          }
        : {}),
    };

    if (isEditing && schedule) {
      updateMutation.mutate({
        id: schedule.id,
        data: {
          ...basePayload,
          isActive,
        },
      });
    } else {
      createMutation.mutate({
        ...basePayload,
        createImmediately,
      });
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const selectedCount = Object.keys(selectedMembers).length;
  const intervalUnitLabel =
    frequency === "daily"
      ? tr("ngày", "day(s)")
      : frequency === "weekly"
      ? tr("tuần", "week(s)")
      : tr("tháng", "month(s)");

  return (
    <form onSubmit={handleSubmit} className="space-y-5 pt-2">
      {formError && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive">
          {formError}
        </div>
      )}

      {/* Section 1: Basic Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">
            {tr("Tiêu đề lịch họp", "Schedule Title")} <span className="text-destructive">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={tr("VD: Họp giao ban đầu tháng...", "e.g., Monthly Sync...")}
            className={INPUT_CLASS}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">
            {tr("Không gian làm việc", "Workspace")} <span className="text-destructive">*</span>
          </label>
          <select
            value={effectiveWorkspaceId}
            onChange={(e) => {
              setWorkspaceId(e.target.value);
              setSelectedMembers({});
            }}
            className={`${INPUT_CLASS} cursor-pointer`}
          >
            <option value="">{tr("-- Chọn Workspace --", "-- Select Workspace --")}</option>
            {workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Section 2: Recurrence & Schedule Card */}
      <div className="rounded-2xl border border-border/80 bg-muted/20 p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs font-bold text-foreground inline-flex items-center gap-1.5">
            <CalendarClock className="size-4 text-primary" />
            {tr("Thiết lập chu kỳ & thời gian", "Recurrence & Timing")}
          </span>

          {/* Segmented Frequency Selector */}
          <div className="inline-flex items-center rounded-xl border border-border bg-background p-1 gap-1 self-start sm:self-auto">
            {FREQUENCY_OPTIONS.map((opt) => {
              const active = frequency === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFrequency(opt.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isEnglish ? opt.labelEn : opt.labelVi}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interval & Day selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {tr("Lặp lại mỗi", "Repeat every")}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                value={interval}
                onChange={(e) => setInterval(Math.max(1, Number(e.target.value) || 1))}
                className={INPUT_CLASS}
              />
              <span className="text-xs font-medium text-muted-foreground shrink-0 min-w-[54px]">
                {intervalUnitLabel}
              </span>
            </div>
          </div>

          {frequency === "monthly" && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {tr("Vào ngày trong tháng (1–31)", "On day of month (1–31)")}
              </label>
              <input
                type="number"
                min={1}
                max={31}
                value={dayOfMonth}
                onChange={(e) =>
                  setDayOfMonth(Math.min(31, Math.max(1, Number(e.target.value) || 1)))
                }
                className={INPUT_CLASS}
              />
            </div>
          )}

          {frequency === "weekly" && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {tr("Các thứ trong tuần", "Days of Week")}
              </label>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {WEEKDAY_OPTIONS.map((opt) => {
                  const active = daysOfWeek.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleWeekday(opt.value)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-input hover:text-foreground"
                      }`}
                    >
                      {isEnglish ? opt.labelEn : opt.labelVi}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Time, Duration, Start/End Date */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {tr("Giờ bắt đầu", "Start Time")}
            </label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {tr("Thời lượng (phút)", "Duration (min)")}
            </label>
            <input
              type="number"
              min={5}
              max={1440}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Math.max(5, Number(e.target.value) || 60))}
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {tr("Ngày bắt đầu", "Start Date")}
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {tr("Ngày kết thúc", "End Date")}
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {/* Live Schedule Summary */}
        <div className="rounded-xl bg-background/90 border border-primary/20 px-3.5 py-2 text-xs text-foreground flex items-center gap-2">
          <Repeat className="size-3.5 text-primary shrink-0" />
          <span>{scheduleSummaryText}</span>
        </div>
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground">
          {tr("Mô tả / Nội dung chương trình", "Description / Agenda")}
        </label>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={tr(
            "Ghi chú tóm tắt nội dung cuộc họp hoặc agenda thảo luận...",
            "Brief meeting notes or discussion agenda..."
          )}
          className="w-full rounded-xl border border-input bg-muted/40 p-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background resize-none"
        />
      </div>

      {/* Default Members Picker */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
            <UserPlus className="size-3.5 text-primary" />
            <span>{tr("Thêm thành viên mặc định (Tùy chọn)", "Add Default Members (Optional)")}</span>
          </label>
          {selectedCount > 0 && (
            <span className="text-[11px] font-semibold text-primary">
              {tr(`Đã chọn ${selectedCount} người`, `${selectedCount} selected`)}
            </span>
          )}
        </div>

        <div className="relative">
          <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={memberSearch}
            onChange={(e) => setMemberSearch(e.target.value)}
            placeholder={tr("Tìm thành viên theo tên hoặc email...", "Search members by name or email...")}
            className="h-9 w-full rounded-xl border border-input bg-muted/40 pl-9 pr-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
          />
        </div>

        <div className="max-h-60 overflow-y-auto rounded-xl border border-border/80 bg-muted/20 p-1.5 space-y-1">
          {!effectiveWorkspaceId ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              {tr("Chọn Workspace để xem danh sách thành viên.", "Select a Workspace to view members.")}
            </p>
          ) : isLoadingWorkspace || isLoadingUsers ? (
            <div className="py-5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              <span>{tr("Đang tải danh sách thành viên...", "Loading members...")}</span>
            </div>
          ) : filteredMembers.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              {tr("Không tìm thấy thành viên phù hợp", "No matching members found")}
            </p>
          ) : (
            filteredMembers.map((member) => {
              const uid = member.id;
              const selectedRole = selectedMembers[uid];
              const isSelected = Boolean(selectedRole);
              const displayName = member.fullName;
              const email = member.email;

              return (
                <div
                  key={uid}
                  onClick={() => toggleMember(uid)}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-primary/10 border border-primary/25"
                      : "hover:bg-muted/60 border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`size-4 rounded-full flex items-center justify-center shrink-0 ${
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "border border-muted-foreground/40 bg-background"
                      }`}
                    >
                      {isSelected && <Check className="size-2.5 stroke-[3]" />}
                    </div>
                    <Avatar className="size-6 shrink-0">
                      <AvatarFallback className="text-[10px] font-bold bg-primary/10 text-primary">
                        {displayName.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="font-semibold text-foreground truncate">{displayName}</p>
                        <MemberWorkspaceBadges
                          isInWorkspace={member.isInWorkspace}
                          otherWorkspaces={member.otherWorkspaces}
                          outsideLabel={tr("Ngoài WS", "Outside WS")}
                        />
                      </div>
                      {email && (
                        <p className="text-[10px] text-muted-foreground truncate">{email}</p>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center rounded-lg border border-border/80 bg-background p-0.5 gap-0.5 shrink-0"
                    >
                      {MEETING_ROLES.map((r) => {
                        const isActive =
                          String(selectedRole).toLowerCase() === r.value.toLowerCase();
                        const activeCls =
                          r.value === "Manager"
                            ? "bg-amber-500 text-white shadow-2xs"
                            : r.value === "Secretary"
                            ? "bg-indigo-600 text-white shadow-2xs"
                            : "bg-primary text-primary-foreground shadow-2xs";
                        return (
                          <button
                            key={r.value}
                            type="button"
                            onClick={() => setMemberRole(uid, r.value)}
                            className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                              isActive
                                ? activeCls
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {isEnglish ? r.labelEn : r.labelVi}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Extra flags */}
      <div className="flex flex-wrap items-center gap-4 text-xs">
        {!isEditing ? (
          <label className="inline-flex items-center gap-2 cursor-pointer text-foreground font-medium">
            <input
              type="checkbox"
              checked={createImmediately}
              onChange={(e) => setCreateImmediately(e.target.checked)}
              className="rounded border-border"
            />
            <span>
              {tr(
                "Tạo ngay 1 cuộc họp đầu tiên sau khi lưu",
                "Create the first meeting immediately"
              )}
            </span>
          </label>
        ) : (
          <label className="inline-flex items-center gap-2 cursor-pointer text-foreground font-medium">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded border-border"
            />
            <span>{tr("Đang kích hoạt lịch tự động", "Schedule Active")}</span>
          </label>
        )}
      </div>

      {/* Helpful Usage Notes */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 text-[11.5px] text-muted-foreground space-y-1.5">
        <div className="flex items-center gap-1.5 font-semibold text-foreground">
          <Info className="size-3.5 text-primary shrink-0" />
          <span>{tr("Lưu ý khi thiết lập lịch họp định kỳ:", "Quick Tips for Recurring Schedules:")}</span>
        </div>
        <ul className="list-disc pl-5 space-y-1 leading-relaxed">
          <li>
            <strong>{tr("Lặp lại mỗi:", "Repeat every:")}</strong>{" "}
            {tr(
              "Chọn 1 để lặp liên tiếp (mỗi ngày / tuần / tháng), hoặc nhập 2, 3... để giãn chu kỳ.",
              "Set 1 for every period (daily / weekly / monthly), or 2, 3... to skip intervals."
            )}
          </li>
          <li>
            <strong>{tr("Ngày kết thúc:", "End date:")}</strong>{" "}
            {tr(
              "Có thể để trống nếu muốn lịch tự động duy trì; hệ thống sẽ tự tạo cuộc họp mới theo giờ đã đặt.",
              "Leave blank to keep the schedule running without a fixed end date."
            )}
          </li>
          <li>
            <strong>{tr("Thành viên mặc định:", "Default members:")}</strong>{" "}
            {tr(
              "Các thành viên đã chọn sẽ tự động được gán đúng vai trò (Người chủ trì, Thư ký, Người tham gia) vào mỗi cuộc họp được tạo.",
              "Selected members will be automatically added with their assigned roles to every generated meeting."
            )}
          </li>
        </ul>
      </div>

      {/* Footer Buttons */}
      <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isSubmitting}
          onClick={() => onOpenChange(false)}
          className="h-9 text-xs rounded-xl cursor-pointer px-4"
        >
          {tr("Hủy", "Cancel")}
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={isSubmitting}
          className="h-9 text-xs rounded-xl font-semibold cursor-pointer px-4"
        >
          {isSubmitting && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
          {isEditing
            ? tr("Lưu thay đổi", "Save Changes")
            : tr("Tạo lịch định kỳ", "Create Schedule")}
        </Button>
      </div>
    </form>
  );
}

export function RecurringMeetingFormModal({
  open,
  onOpenChange,
  schedule,
  defaultWorkspaceId,
}: RecurringMeetingFormModalProps) {
  const { tr } = useTranslation();
  const isEditing = Boolean(schedule);
  const { user, role, userId: storeUserId } = useAuthStore();
  const currentUserId = String(user?.id || storeUserId || "").trim();
  const isAdminUser = isSystemAdmin(user?.role || role);

  const { data: rawMyWorkspaces } = useMyWorkspaces({ page: 1, limit: 1000 });
  const workspaces = useMemo<Workspace[]>(() => {
    const list: Workspace[] = Array.isArray(rawMyWorkspaces)
      ? rawMyWorkspaces
      : Array.isArray((rawMyWorkspaces as unknown as { data?: unknown })?.data)
      ? ((rawMyWorkspaces as unknown as { data: Workspace[] }).data ?? [])
      : [];
    if (isAdminUser) return list;
    return list.filter((ws) =>
      (ws.workspaceUsers || []).some(
        (u) =>
          String(u.userId || u.user?.id || "") === currentUserId &&
          isManager(u.workspaceRole)
      )
    );
  }, [rawMyWorkspaces, isAdminUser, currentUserId]);

  const activeWorkspaceName = useMemo(() => {
    const targetId = schedule?.workspaceId || defaultWorkspaceId;
    if (!targetId) return "";
    return workspaces.find((w) => w.id === targetId)?.name || "";
  }, [schedule?.workspaceId, defaultWorkspaceId, workspaces]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-4xl max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 text-lg">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
              <Repeat className="size-4" />
            </div>
            {isEditing
              ? tr("Chỉnh sửa lịch họp định kỳ", "Edit Recurring Schedule")
              : tr("Tạo mới Lịch họp định kỳ", "Create Recurring Schedule")}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {activeWorkspaceName ? (
              <>
                {tr(
                  "Tạo lịch họp định kỳ mới trong Không gian làm việc:",
                  "Create a new recurring schedule in Workspace:"
                )}{" "}
                <span className="font-semibold text-foreground">{activeWorkspaceName}</span>
              </>
            ) : (
              tr(
                "Hệ thống sẽ tự động tạo cuộc họp mới theo chu kỳ và thêm sẵn các thành viên đã chọn.",
                "Automatically creates meetings on schedule and assigns selected default members."
              )
            )}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <RecurringMeetingFormContent
            key={schedule?.id || `new-${defaultWorkspaceId || "default"}`}
            onOpenChange={onOpenChange}
            schedule={schedule}
            defaultWorkspaceId={defaultWorkspaceId}
            workspaces={workspaces}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
