import { useMemo, useState } from "react";
import { Check, Loader2, Repeat, Search, UserPlus } from "lucide-react";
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
import { useMyWorkspaces, useWorkspaceDetail } from "@/features/workspaces/hooks";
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
  "h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background";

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

  const filteredWorkspaceUsers = useMemo(() => {
    const users = workspaceDetail?.workspaceUsers || [];
    const q = memberSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter((wu) => {
      const name = (wu.user?.fullName || "").toLowerCase();
      const email = (wu.user?.email || "").toLowerCase();
      return name.includes(q) || email.includes(q);
    });
  }, [workspaceDetail?.workspaceUsers, memberSearch]);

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

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
      {formError && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {formError}
        </div>
      )}

      {/* Title & Workspace */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

      {/* Frequency, Interval, Day of month */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">
            {tr("Tần suất lặp", "Frequency")}
          </label>
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
            className={`${INPUT_CLASS} cursor-pointer`}
          >
            <option value="daily">{tr("Hàng ngày (Daily)", "Daily")}</option>
            <option value="weekly">{tr("Hàng tuần (Weekly)", "Weekly")}</option>
            <option value="monthly">{tr("Hàng tháng (Monthly)", "Monthly")}</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">
            {tr("Khoảng cách lặp", "Interval")}
          </label>
          <input
            type="number"
            min={1}
            value={interval}
            onChange={(e) => setInterval(Math.max(1, Number(e.target.value) || 1))}
            className={INPUT_CLASS}
          />
        </div>

        {frequency === "monthly" && (
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {tr("Ngày trong tháng (1–31)", "Day of Month (1–31)")}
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
      </div>

      {/* Days of week for weekly */}
      {frequency === "weekly" && (
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">
            {tr("Các thứ trong tuần", "Days of Week")}
          </label>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAY_OPTIONS.map((opt) => {
              const active = daysOfWeek.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleWeekday(opt.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted/40 text-muted-foreground border-input hover:text-foreground"
                  }`}
                >
                  {isEnglish ? opt.labelEn : opt.labelVi}
                </button>
              );
            })}
          </div>
        </div>
      )}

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

      {/* Default Members Picker (Matching CreateMeetingInformationModal) */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
            <UserPlus className="size-3.5 text-primary" />
            <span>{tr("Thêm thành viên cuộc họp (Tùy chọn)", "Add Meeting Participants (Optional)")}</span>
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
            className="h-8 w-full rounded-xl border border-input bg-muted/40 pl-8 pr-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
          />
        </div>

        <div className="max-h-44 overflow-y-auto rounded-xl border border-border/80 bg-muted/20 p-1.5 space-y-1">
          {!effectiveWorkspaceId ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              {tr("Chọn Workspace để xem danh sách thành viên.", "Select a Workspace to view members.")}
            </p>
          ) : isLoadingWorkspace ? (
            <div className="py-5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              <span>{tr("Đang tải danh sách thành viên...", "Loading members...")}</span>
            </div>
          ) : filteredWorkspaceUsers.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              {tr("Không tìm thấy thành viên phù hợp", "No matching members found")}
            </p>
          ) : (
            filteredWorkspaceUsers.map((wu) => {
              const uid = String(wu.userId || wu.user?.id || "");
              if (!uid) return null;
              const selectedRole = selectedMembers[uid];
              const isSelected = Boolean(selectedRole);
              const displayName = wu.user?.fullName || wu.user?.email || uid;
              const email = wu.user?.email || "";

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
                      <div className="flex items-center gap-1.5">
                        <p className="font-semibold text-foreground truncate">{displayName}</p>
                        <span className="px-1.5 py-0.2 rounded-full text-[9px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 shrink-0">
                          WS
                        </span>
                      </div>
                      {email && (
                        <p className="text-[10px] text-muted-foreground truncate">{email}</p>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <select
                      value={selectedRole}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setMemberRole(uid, e.target.value)}
                      className="h-7 rounded-lg border border-input bg-background px-2 text-[11px] font-medium text-foreground outline-none focus:border-primary shrink-0 cursor-pointer"
                    >
                      {MEETING_ROLES.map((r) => (
                        <option key={r.value} value={r.value}>
                          {isEnglish ? r.labelEn : r.labelVi}
                        </option>
                      ))}
                    </select>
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
          <label className="inline-flex items-center gap-2 cursor-pointer text-muted-foreground hover:text-foreground">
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
          <label className="inline-flex items-center gap-2 cursor-pointer text-muted-foreground hover:text-foreground">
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

      {/* Footer Buttons */}
      <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isSubmitting}
          onClick={() => onOpenChange(false)}
          className="h-9 text-xs rounded-xl cursor-pointer"
        >
          {tr("Hủy", "Cancel")}
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={isSubmitting}
          className="h-9 text-xs rounded-xl font-semibold cursor-pointer"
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
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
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
