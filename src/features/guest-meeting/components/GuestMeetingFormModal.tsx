import { useMemo, useState } from "react";
import {
  UserPlus,
  Edit,
  Upload,
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
  AudioLines,
} from "lucide-react";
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
import {
  useMeetingInformation,
  useMeetingInformationUsers,
} from "@/features/meeting-information/hooks";
import { useTranslation } from "@/shared/i18n";
import {
  createGuestMeetingSchema,
  updateGuestMeetingSchema,
} from "../schema";
import {
  useCreateGuestMeeting,
  useMeetingGuests,
  useUpdateGuestMeeting,
} from "../hooks";
import { getGuestAudioUrl } from "../services";
import { useGuestMeetingStore } from "../store";
import type { GuestMeeting } from "../types";

export interface GuestMeetingFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  guest?: GuestMeeting | null;
  defaultMeetingInformationId?: string;
  onSuccess?: (guest: GuestMeeting) => void;
}

export function GuestMeetingFormModal({
  open,
  onOpenChange,
  guest = null,
  defaultMeetingInformationId = "",
  onSuccess,
}: GuestMeetingFormModalProps) {
  const { tr } = useTranslation();
  const isEditMode = Boolean(guest?.id);
  const { data: meetings = [] } = useMeetingInformation();
  const uploadState = useGuestMeetingStore((s) => s.uploadState);
  const resetProcessing = useGuestMeetingStore((s) => s.resetProcessing);

  const [meetingInformationId, setMeetingInformationId] = useState(
    defaultMeetingInformationId
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [useSse, setUseSse] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: meetingUsersData } = useMeetingInformationUsers(
    open ? meetingInformationId : ""
  );
  const { data: existingGuests = [] } = useMeetingGuests(
    open ? meetingInformationId : ""
  );

  const existingMeetingEmails = useMemo(() => {
    const set = new Set<string>();
    (meetingUsersData?.meetingUsers || []).forEach((m) => {
      const em = (m.user?.email || "").trim().toLowerCase();
      if (em) set.add(em);
    });
    (existingGuests || []).forEach((g) => {
      if (isEditMode && guest && String(g.id) === String(guest.id)) return;
      const em = (g.email || "").trim().toLowerCase();
      if (em) set.add(em);
    });
    return set;
  }, [meetingUsersData, existingGuests, isEditMode, guest]);

  const normalizedEmail = email.trim().toLowerCase();
  const isDuplicateEmail = Boolean(
    normalizedEmail && existingMeetingEmails.has(normalizedEmail)
  );

  const [prevSyncKey, setPrevSyncKey] = useState("");
  const syncKey = open
    ? `${guest?.id || "new"}|${defaultMeetingInformationId}`
    : "";

  if (open && syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    resetProcessing();
    setErrorMsg(null);
    if (guest) {
      setMeetingInformationId(guest.meetingInformationId || defaultMeetingInformationId);
      setName(guest.name || "");
      setEmail(guest.email || "");
      setNote(guest.note || "");
      setFile(null);
    } else {
      setMeetingInformationId(defaultMeetingInformationId || "");
      setName("");
      setEmail("");
      setNote("");
      setFile(null);
    }
  } else if (!open && prevSyncKey !== "") {
    setPrevSyncKey("");
  }

  const createMutation = useCreateGuestMeeting({
    onSuccess: (created) => {
      onOpenChange(false);
      onSuccess?.(created);
    },
  });

  const updateMutation = useUpdateGuestMeeting({
    onSuccess: (updated) => {
      onOpenChange(false);
      onSuccess?.(updated);
    },
  });

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const existingAudioUrl = isEditMode ? getGuestAudioUrl(guest) : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (isDuplicateEmail) {
      setErrorMsg(
        tr(
          "Email này đã được thêm vào cuộc họp, không thể thêm lại.",
          "This email has already been added to the meeting and cannot be added again."
        )
      );
      return;
    }

    if (isEditMode && guest) {
      const parsed = updateGuestMeetingSchema.safeParse({
        meetingInformationId: meetingInformationId || undefined,
        name,
        email,
        note,
        file,
        sse: useSse,
      });

      if (!parsed.success) {
        setErrorMsg(parsed.error.issues[0]?.message || tr("Dữ liệu không hợp lệ", "Invalid input"));
        return;
      }

      updateMutation.mutate({
        id: guest.id,
        data: {
          meetingInformationId: parsed.data.meetingInformationId,
          name: parsed.data.name,
          email: parsed.data.email,
          note: parsed.data.note,
          file: parsed.data.file,
          sse: Boolean(parsed.data.file) && useSse,
        },
      });
      return;
    }

    const parsed = createGuestMeetingSchema.safeParse({
      meetingInformationId,
      name,
      email,
      note,
      file,
      sse: useSse,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || tr("Dữ liệu không hợp lệ", "Invalid input"));
      return;
    }

    createMutation.mutate({
      meetingInformationId: parsed.data.meetingInformationId,
      name: parsed.data.name,
      email: parsed.data.email,
      note: parsed.data.note,
      file: parsed.data.file,
      sse: Boolean(parsed.data.file) && useSse,
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isSubmitting) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-lg bg-card border-border shadow-xl">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              {isEditMode ? (
                <Edit className="size-4.5" />
              ) : (
                <UserPlus className="size-4.5" />
              )}
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground">
                {isEditMode
                  ? tr("Cập nhật thông tin khách mời", "Update Guest Information")
                  : tr("Thêm khách mời cuộc họp", "Add Meeting Guest")}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {tr(
                  "Nhập thông tin khách mời và tùy chọn tải lên mẫu giọng nói để AI nhận diện.",
                  "Enter guest details and optionally upload a voice sample for AI speaker embedding."
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2 text-xs">
          {(errorMsg || uploadState.error) && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-destructive/10 text-destructive border border-destructive/20">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMsg || uploadState.error}</span>
            </div>
          )}

          {/* Meeting Information Select */}
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground block">
              {tr("Cuộc họp áp dụng", "Meeting Information")}{" "}
              <span className="text-destructive">*</span>
            </label>
            <select
              value={meetingInformationId}
              onChange={(e) => setMeetingInformationId(e.target.value)}
              disabled={isSubmitting || Boolean(defaultMeetingInformationId && !isEditMode)}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-primary disabled:opacity-60"
            >
              <option value="">
                {tr("-- Chọn cuộc họp --", "-- Select meeting --")}
              </option>
              {meetings.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>

          {/* Guest Name & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-semibold text-foreground block">
                {tr("Họ và tên khách mời", "Guest Name")}{" "}
                <span className="text-destructive">*</span>
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={tr("VD: Nguyễn Văn Khách", "E.g. John Doe")}
                disabled={isSubmitting}
                className="h-9 text-xs rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-foreground block">
                {tr("Email khách mời", "Guest Email")}
              </label>
              <Input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="guest@example.com"
                disabled={isSubmitting}
                className={`h-9 text-xs rounded-xl ${
                  isDuplicateEmail
                    ? "border-destructive focus-visible:ring-destructive/30"
                    : ""
                }`}
              />
              {isDuplicateEmail && (
                <p className="text-[11px] font-medium text-destructive">
                  {tr(
                    "Email này đã có trong cuộc họp, không thể thêm lại.",
                    "This email is already in the meeting."
                  )}
                </p>
              )}
            </div>
          </div>

          {/* Note */}
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground block">
              {tr("Ghi chú", "Note")}
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              disabled={isSubmitting}
              placeholder={tr(
                "VD: Khách mời đại diện đối tác công nghệ...",
                "E.g. External partner representative..."
              )}
              className="w-full rounded-xl border border-input bg-background p-2.5 text-xs outline-none focus:border-primary resize-none"
            />
          </div>

          {/* Voice Sample File */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-foreground flex items-center gap-1.5">
                <AudioLines className="size-3.5 text-primary" />
                <span>
                  {tr(
                    "Giọng nói (.wav, .mp3, .m4a, .mp4, .webm)",
                    "Voice (.wav, .mp3, .m4a, .mp4, .webm)"
                  )}
                </span>
              </label>
              {file && (
                <label className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useSse}
                    onChange={(e) => setUseSse(e.target.checked)}
                    disabled={isSubmitting}
                    className="rounded border-input"
                  />
                  <span>{tr("Theo dõi SSE", "Stream SSE")}</span>
                </label>
              )}
            </div>

            {existingAudioUrl && !file && (
              <div className="p-2.5 rounded-xl bg-muted/30 border border-border/80 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span className="font-medium">
                    {tr("Giọng nói hiện tại", "Current Voice")}
                  </span>
                  {guest?.storageObject?.originalFileName && (
                    <span className="font-mono truncate max-w-[200px]">
                      {guest.storageObject.originalFileName}
                    </span>
                  )}
                </div>
                <audio controls src={existingAudioUrl} className="w-full h-9" />
              </div>
            )}

            {file ? (
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-primary/30 bg-primary/5">
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">
                    {file.name}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
                {!isSubmitting && (
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-border hover:border-primary/50 hover:bg-muted/30 transition-colors cursor-pointer text-muted-foreground">
                <Upload className="size-4 text-primary" />
                <span>
                  {tr(
                    "Chọn tệp âm thanh hoặc video mẫu giọng nói (tùy chọn)",
                    "Choose audio/video voice sample file (optional)"
                  )}
                </span>
                <input
                  type="file"
                  accept=".wav,.mp3,.m4a,.webm,.mp4,.ogg,audio/*,video/mp4,video/webm"
                  disabled={isSubmitting}
                  onChange={(e) => {
                    const picked = e.target.files?.[0] || null;
                    setFile(picked);
                  }}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* SSE Progress Bar */}
          {(uploadState.isProcessing || uploadState.stage === "completed") && (
            <div className="p-3 rounded-xl bg-muted/40 border border-border space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  {uploadState.stage === "completed" ? (
                    <CheckCircle2 className="size-3.5 text-emerald-500" />
                  ) : (
                    <Loader2 className="size-3.5 animate-spin text-primary" />
                  )}
                  <span>{uploadState.message || tr("Đang xử lý...", "Processing...")}</span>
                </span>
                <span className="font-mono font-bold text-primary">
                  {uploadState.progress}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${uploadState.progress}%` }}
                />
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
              className="h-9 text-xs rounded-xl"
            >
              {tr("Hủy", "Cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting || isDuplicateEmail}
              className="h-9 text-xs rounded-xl gap-1.5"
            >
              {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
              <span>
                {isEditMode
                  ? tr("Lưu thay đổi", "Save Changes")
                  : tr("Thêm khách mời", "Add Guest")}
              </span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
