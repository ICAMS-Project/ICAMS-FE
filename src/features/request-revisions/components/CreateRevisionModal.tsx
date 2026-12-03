import { useState, useMemo } from "react";
import {
  FileEdit,
  Calendar,
  AlertCircle,
  Loader2,
  Send,
  ShieldCheck,
  Mail,
  Check,
  Plus,
  X,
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
import { useAuthStore } from "@/features/auth/store";
import { useCreateRequestRevision } from "../hooks";
import {
  useMeetingInformation,
  useMeetingInformationUsers,
  useMeetingInformationEmails,
} from "@/features/meeting-information/hooks";
import { useMyMeetingMinutes } from "@/features/meeting-minutes/hooks/useMeetingMinutes";
import { isSecretary, isManager } from "@/shared/utils/role";
import { useTranslation } from "@/shared/i18n";
import type { RequestRevision } from "../types";

export interface CreateRevisionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meetingInformationId?: string;
  meetingTitle?: string;
  defaultManagerId?: string;
  managers?: Array<{ id: string; fullName?: string; email?: string }>;
  defaultSecretaryId?: string;
  secretaries?: Array<{ id: string; fullName?: string; email?: string }>;
  onSuccess?: (created: RequestRevision) => void;
}

export function CreateRevisionModal({
  open,
  onOpenChange,
  meetingInformationId: initialMeetingId,
  meetingTitle: initialMeetingTitle,
  defaultManagerId,
  managers: providedManagers,
  defaultSecretaryId,
  secretaries: providedSecretaries,
  onSuccess,
}: CreateRevisionModalProps) {
  const { tr, isEnglish } = useTranslation();
  const currentUser = useAuthStore((s) => s.user);
  const storedUserId = useAuthStore((s) => s.userId);
  const currentUserId = currentUser?.id || storedUserId;

  const [selectedMeetingId, setSelectedMeetingId] = useState<string>(
    initialMeetingId || ""
  );
  const [selectedManagerId, setSelectedManagerId] = useState<string>(
    defaultManagerId || ""
  );
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [customEmails, setCustomEmails] = useState<string[]>([]);
  const [manualEmailInput, setManualEmailInput] = useState("");
  const [manualEmailError, setManualEmailError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Queries if meeting not pre-selected
  const { data: rawMeetings = [], isLoading: isLoadingMeetings } =
    useMeetingInformation();
  const { data: myMinutes = [] } = useMyMeetingMinutes();

  const approvedMeetingIds = useMemo(() => {
    const set = new Set<string>();
    for (const min of myMinutes) {
      if (String(min.status || "").toLowerCase() === "approved" && min.meetingId) {
        set.add(String(min.meetingId));
      }
    }
    return set;
  }, [myMinutes]);

  const allMeetings = useMemo(
    () =>
      rawMeetings.filter((m) => {
        if (approvedMeetingIds.has(String(m.id))) return false;
        if (String(m.latestMeetingMinute?.status || "").toLowerCase() === "approved") {
          return false;
        }
        if (
          (m.meetingMinutes || []).some(
            (min) => String(min.status || "").toLowerCase() === "approved"
          )
        ) {
          return false;
        }
        return true;
      }),
    [rawMeetings, approvedMeetingIds]
  );

  const activeMeetingId = initialMeetingId || selectedMeetingId;

  // Query members of active meeting to extract managers (Chủ trì / Quản lý)
  const { data: meetingUsersData } = useMeetingInformationUsers(
    activeMeetingId || undefined
  );
  const { data: meetingEmails = [], isLoading: isLoadingEmails } =
    useMeetingInformationEmails(activeMeetingId || undefined);

  const emailNameMap = useMemo(() => {
    const map = new Map<string, string>();
    const members = meetingUsersData?.meetingUsers || [];
    members.forEach((m) => {
      const email = m.user?.email?.trim().toLowerCase();
      const fullName = m.user?.fullName?.trim();
      if (email && fullName) {
        map.set(email, fullName);
      }
    });
    return map;
  }, [meetingUsersData]);

  const availableManagers = useMemo(() => {
    const customList = providedManagers || providedSecretaries;
    if (customList && customList.length > 0) {
      return customList;
    }
    const members = meetingUsersData?.meetingUsers || [];
    // Ưu tiên các thành viên có vai trò Manager / Admin / Host
    const mgrList = members.filter((m) => isManager(m.meetingRole));
    if (mgrList.length > 0) {
      return mgrList.map((s) => ({
        id: String(s.userId || s.user?.id),
        fullName: s.user?.fullName,
        email: s.user?.email,
      }));
    }
    // Fallback: Các thành viên không phải Thư ký (chủ trì cuộc họp)
    const nonSecList = members.filter((m) => !isSecretary(m.meetingRole));
    if (nonSecList.length > 0) {
      return nonSecList.map((m) => ({
        id: String(m.userId || m.user?.id),
        fullName: m.user?.fullName,
        email: m.user?.email,
      }));
    }
    return members.map((m) => ({
      id: String(m.userId || m.user?.id),
      fullName: m.user?.fullName,
      email: m.user?.email,
    }));
  }, [providedManagers, providedSecretaries, meetingUsersData]);

  // Sync state when modal opens or initial props change
  const [prevSyncKey, setPrevSyncKey] = useState("");
  const syncKey = open
    ? `${initialMeetingId || ""}|${defaultManagerId || ""}|${defaultSecretaryId || ""}`
    : "";
  if (open && syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    setSelectedMeetingId(initialMeetingId || "");
    setErrorMsg(null);
    const initialMgr = defaultManagerId || defaultSecretaryId;
    if (initialMgr) {
      setSelectedManagerId(initialMgr);
    } else if (availableManagers.length > 0) {
      setSelectedManagerId(availableManagers[0].id);
    }
  } else if (!open && prevSyncKey !== "") {
    setPrevSyncKey("");
  }

  const allEmails = useMemo(
    () => Array.from(new Set([...meetingEmails, ...customEmails])),
    [meetingEmails, customEmails]
  );

  // Sync selected emails when meetingEmails loads for active meeting
  const [prevEmailSyncKey, setPrevEmailSyncKey] = useState("");
  const emailSyncKey = open && activeMeetingId
    ? `${activeMeetingId}|${meetingEmails.join(",")}`
    : "";
  if (emailSyncKey && emailSyncKey !== prevEmailSyncKey) {
    setPrevEmailSyncKey(emailSyncKey);
    setSelectedEmails(meetingEmails);
    setCustomEmails([]);
    setManualEmailInput("");
    setManualEmailError(null);
  } else if (!open && prevEmailSyncKey !== "") {
    setPrevEmailSyncKey("");
    setCustomEmails([]);
    setManualEmailInput("");
    setManualEmailError(null);
  }

  const toggleEmail = (email: string) => {
    setSelectedEmails((prev) =>
      prev.includes(email) ? prev.filter((e) => e !== email) : [...prev, email]
    );
  };

  const toggleAllEmails = () => {
    if (selectedEmails.length === allEmails.length) {
      setSelectedEmails([]);
    } else {
      setSelectedEmails(allEmails);
    }
  };

  const handleAddManualEmail = () => {
    const trimmed = manualEmailInput.trim();
    if (!trimmed) return;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      setManualEmailError(
        tr("Email không đúng định dạng.", "Invalid email format.")
      );
      return;
    }
    const normalized = trimmed.toLowerCase();
    const existing = allEmails.find(
      (e) => e.trim().toLowerCase() === normalized
    );
    if (existing) {
      if (!selectedEmails.includes(existing)) {
        setSelectedEmails((prev) => [...prev, existing]);
      }
      setManualEmailInput("");
      setManualEmailError(null);
      return;
    }
    setCustomEmails((prev) => [...prev, trimmed]);
    setSelectedEmails((prev) => [...prev, trimmed]);
    setManualEmailInput("");
    setManualEmailError(null);
  };

  const handleRemoveCustomEmail = (email: string) => {
    setCustomEmails((prev) => prev.filter((e) => e !== email));
    setSelectedEmails((prev) => prev.filter((e) => e !== email));
  };

  // Auto-pick first manager if selection is empty and list is available
  if (open && !selectedManagerId && availableManagers.length > 0) {
    setSelectedManagerId(availableManagers[0].id);
  }

  const createMutation = useCreateRequestRevision({
    onSuccess: (created) => {
      onOpenChange(false);
      onSuccess?.(created);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!activeMeetingId) {
      setErrorMsg(tr("Vui lòng chọn cuộc họp cần yêu cầu chỉnh sửa biên bản.", "Please select a meeting to request minutes revision."));
      return;
    }

    // Luồng: Thư ký (Secretary) gửi đến Quản lý (Manager)
    const finalSecretaryId = currentUserId || "";
    if (!finalSecretaryId) {
      setErrorMsg(tr("Không tìm thấy thông tin tài khoản Thư ký gửi yêu cầu.", "Secretary account information not found."));
      return;
    }

    const finalManagerId = selectedManagerId || finalSecretaryId;

    createMutation.mutate({
      meetingInformationId: activeMeetingId,
      secretaryId: String(finalSecretaryId), // Thư ký gửi
      managerId: String(finalManagerId),     // Quản lý nhận
      content: "",
      status: "pending",
      emails: selectedEmails,
    });
  };

  const currentMeetingObj = useMemo(() => {
    if (initialMeetingTitle) return { title: initialMeetingTitle };
    return allMeetings.find((m) => m.id === selectedMeetingId);
  }, [initialMeetingTitle, allMeetings, selectedMeetingId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card border-border shadow-xl">
        <DialogHeader>
          <div className="flex items-center gap-2.5 text-primary">
            <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <FileEdit className="size-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground">
                {tr("Đề xuất chỉnh sửa biên bản", "Propose Minutes Revision")}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {tr(
                  "Thư ký gửi nội dung đề xuất chỉnh sửa biên bản đến Chủ trì để thẩm định và phê duyệt.",
                  "Secretary sends a minutes revision request to the Host for review and approval."
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {errorMsg && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-destructive/10 text-destructive text-xs border border-destructive/20 animate-in fade-in-50">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Meeting Selection or Context Banner */}
          {initialMeetingId ? (
            <div className="p-3 rounded-xl bg-muted/40 border border-border/80 flex items-center gap-2.5 text-xs">
              <Calendar className="size-4 text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                  {tr("Cuộc họp áp dụng", "Target Meeting")}
                </p>
                <p className="font-semibold text-foreground truncate">
                  {currentMeetingObj?.title || initialMeetingId}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Calendar className="size-3.5 text-muted-foreground" />
                <span>{tr("Chọn cuộc họp cần chỉnh sửa *", "Select meeting to revise *")}</span>
              </label>
              <select
                value={selectedMeetingId}
                onChange={(e) => setSelectedMeetingId(e.target.value)}
                disabled={isLoadingMeetings}
                className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">{tr("-- Chọn cuộc họp từ danh sách --", "-- Select meeting from list --")}</option>
                {allMeetings.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} ({new Date(m.scheduledStart).toLocaleDateString(isEnglish ? "en-GB" : "vi-VN")})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Manager (Receiver) Selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-amber-500" />
              <span>{tr("Quản lý / Người duyệt nhận yêu cầu (Manager) *", "Manager / Reviewer *")}</span>
            </label>
            {availableManagers.length > 0 ? (
              <select
                value={selectedManagerId}
                onChange={(e) => setSelectedManagerId(e.target.value)}
                className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {availableManagers.map((mgr) => (
                  <option key={mgr.id} value={mgr.id}>
                    {mgr.fullName || mgr.email || mgr.id}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-[11px] text-muted-foreground italic px-1">
                {tr(
                  "Cuộc họp chưa gán Quản lý riêng, yêu cầu sẽ được chuyển tới người chủ trì cuộc họp.",
                  "No dedicated Manager assigned; the request will be routed to the meeting host."
                )}
              </p>
            )}
          </div>

          {/* Participant Emails Selection (from GET /meeting-information/emails) */}
          {activeMeetingId && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Mail className="size-3.5 text-primary" />
                  <span>
                    {tr("Email nhận biên bản PDF", "Recipient Emails (PDF Minutes)")}
                  </span>
                  {allEmails.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary">
                      {selectedEmails.length}/{allEmails.length}
                    </span>
                  )}
                </label>

                {allEmails.length > 0 && (
                  <button
                    type="button"
                    onClick={toggleAllEmails}
                    className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                  >
                    {selectedEmails.length === allEmails.length
                      ? tr("Bỏ chọn tất cả", "Deselect all")
                      : tr("Chọn tất cả", "Select all")}
                  </button>
                )}
              </div>

              {/* Nhập tay thêm email bên ngoài */}
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <input
                    type="email"
                    value={manualEmailInput}
                    onChange={(e) => {
                      setManualEmailInput(e.target.value);
                      if (manualEmailError) setManualEmailError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddManualEmail();
                      }
                    }}
                    placeholder={tr("Nhập email bên ngoài để thêm...", "Enter external email to add...")}
                    className="flex-1 h-8.5 rounded-xl border border-input bg-background px-3 text-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddManualEmail}
                    className="h-8.5 px-3 text-xs rounded-xl gap-1 shrink-0 cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                    <span>{tr("Thêm", "Add")}</span>
                  </Button>
                </div>
                {manualEmailError && (
                  <p className="text-[11px] text-destructive px-1">{manualEmailError}</p>
                )}
              </div>

              {isLoadingEmails ? (
                <div className="p-3 rounded-xl border border-border/70 bg-muted/20 flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin text-primary" />
                  <span>{tr("Đang tải danh sách email thành viên...", "Loading participant emails...")}</span>
                </div>
              ) : allEmails.length === 0 ? (
                <p className="text-[11px] text-muted-foreground italic px-1">
                  {tr(
                    "Không tìm thấy email thành viên nào trong cuộc họp này.",
                    "No participant emails found for this meeting."
                  )}
                </p>
              ) : (
                <div className="max-h-40 overflow-y-auto rounded-xl border border-border/80 bg-muted/20 divide-y divide-border/50">
                  {allEmails.map((email) => {
                    const isChecked = selectedEmails.includes(email);
                    const memberName = emailNameMap.get(email.trim().toLowerCase());
                    const isCustom = customEmails.includes(email);
                    return (
                      <div
                        key={email}
                        className="w-full px-3 py-2 flex items-center justify-between gap-2.5 hover:bg-muted/40 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => toggleEmail(email)}
                          className="flex-1 flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                        >
                          <span
                            className={`size-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              isChecked
                                ? "bg-primary border-primary text-primary-foreground"
                                : "border-input bg-background"
                            }`}
                          >
                            {isChecked && <Check className="size-3 stroke-[2.5]" />}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-medium text-foreground truncate">
                                {email}
                              </p>
                              {isCustom && (
                                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 shrink-0">
                                  {tr("Ngoài cuộc họp", "External")}
                                </span>
                              )}
                            </div>
                            {memberName && (
                              <p className="text-[10px] text-muted-foreground truncate">
                                {memberName}
                              </p>
                            )}
                          </div>
                        </button>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => handleRemoveCustomEmail(email)}
                            className="size-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0 cursor-pointer"
                            title={tr("Xóa email", "Remove email")}
                          >
                            <X className="size-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 pt-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-9 text-xs"
            >
              {tr("Hủy", "Cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={createMutation.isPending || !activeMeetingId}
              className="h-9 text-xs gap-1.5 font-semibold"
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>{tr("Đang gửi...", "Sending...")}</span>
                </>
              ) : (
                <>
                  <Send className="size-3.5" />
                  <span>{tr("Gửi yêu cầu tới Người chủ trì", "Send Request to Host")}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
