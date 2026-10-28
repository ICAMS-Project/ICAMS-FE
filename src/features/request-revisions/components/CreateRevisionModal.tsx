import { useState, useEffect, useMemo } from "react";
import {
  FileEdit,
  Calendar,
  AlertCircle,
  Loader2,
  Send,
  ShieldCheck,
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
import { useMeetingRecords, useMeetingRecordUsers } from "@/features/meeting-records/hooks";
import { isSecretary, isManager } from "@/shared/utils/role";
import type { RequestRevision } from "../types";

export interface CreateRevisionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meetingRecordId?: string;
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
  meetingRecordId: initialMeetingId,
  meetingTitle: initialMeetingTitle,
  defaultManagerId,
  managers: providedManagers,
  defaultSecretaryId,
  secretaries: providedSecretaries,
  onSuccess,
}: CreateRevisionModalProps) {
  const currentUser = useAuthStore((s) => s.user);
  const currentUserId = currentUser?.id || useAuthStore((s) => s.userId);

  const [selectedMeetingId, setSelectedMeetingId] = useState<string>(
    initialMeetingId || ""
  );
  const [selectedManagerId, setSelectedManagerId] = useState<string>(
    defaultManagerId || ""
  );
  const [content, setContent] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Queries if meeting not pre-selected
  const { data: allMeetings = [], isLoading: isLoadingMeetings } =
    useMeetingRecords();

  const activeMeetingId = initialMeetingId || selectedMeetingId;

  // Query members of active meeting to extract managers (Chủ trì / Quản lý)
  const { data: meetingUsersData } = useMeetingRecordUsers(
    activeMeetingId || undefined
  );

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
  useEffect(() => {
    if (open) {
      setSelectedMeetingId(initialMeetingId || "");
      setContent("");
      setErrorMsg(null);
      const initialMgr = defaultManagerId || defaultSecretaryId;
      if (initialMgr) {
        setSelectedManagerId(initialMgr);
      } else if (availableManagers.length > 0) {
        setSelectedManagerId(availableManagers[0].id);
      }
    }
  }, [open, initialMeetingId, defaultManagerId, defaultSecretaryId, availableManagers]);

  // Auto-pick first manager if selection is empty and list is available
  useEffect(() => {
    if (!selectedManagerId && availableManagers.length > 0) {
      setSelectedManagerId(availableManagers[0].id);
    }
  }, [selectedManagerId, availableManagers]);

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
      setErrorMsg("Vui lòng chọn cuộc họp cần yêu cầu chỉnh sửa biên bản.");
      return;
    }

    if (!content.trim()) {
      setErrorMsg("Vui lòng nhập nội dung đề xuất cần chỉnh sửa.");
      return;
    }

    if (content.trim().length < 5) {
      setErrorMsg("Nội dung chỉ dẫn cần có ít nhất 5 ký tự.");
      return;
    }

    // Luồng: Thư ký (Secretary) gửi đến Quản lý (Manager)
    const finalSecretaryId = currentUserId || "";
    if (!finalSecretaryId) {
      setErrorMsg("Không tìm thấy thông tin tài khoản Thư ký gửi yêu cầu.");
      return;
    }

    const finalManagerId = selectedManagerId || finalSecretaryId;

    createMutation.mutate({
      meetingRecordId: activeMeetingId,
      secretaryId: String(finalSecretaryId), // Thư ký gửi
      managerId: String(finalManagerId),     // Quản lý nhận
      content: content.trim(),
      status: "pending",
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
                Đề xuất chỉnh sửa biên bản
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Thư ký gửi nội dung đề xuất chỉnh sửa biên bản đến Quản lý (Manager) để thẩm định và phê duyệt.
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
                  Cuộc họp áp dụng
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
                <span>Chọn cuộc họp cần chỉnh sửa *</span>
              </label>
              <select
                value={selectedMeetingId}
                onChange={(e) => setSelectedMeetingId(e.target.value)}
                disabled={isLoadingMeetings}
                className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">-- Chọn cuộc họp từ danh sách --</option>
                {allMeetings.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} ({new Date(m.scheduledStart).toLocaleDateString("vi-VN")})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Manager (Receiver) Selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-amber-500" />
              <span>Quản lý / Người duyệt nhận yêu cầu (Manager) *</span>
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
                Cuộc họp chưa gán Quản lý riêng, yêu cầu sẽ được chuyển tới người chủ trì cuộc họp.
              </p>
            )}
          </div>

          {/* Revision Content */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>Nội dung yêu cầu chỉnh sửa *</span>
              <span className="text-[11px] text-muted-foreground font-normal">
                {content.length}/3000 ký tự
              </span>
            </label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Ví dụ: Cần cập nhật lại thời gian kết thúc cuộc họp và thêm nội dung phần thảo luận kỹ thuật..."
              className="w-full resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-xs shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring leading-relaxed"
            />
          </div>

          <DialogFooter className="gap-2 pt-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-9 text-xs"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={createMutation.isPending || !content.trim()}
              className="h-9 text-xs gap-1.5 font-semibold"
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Đang gửi...</span>
                </>
              ) : (
                <>
                  <Send className="size-3.5" />
                  <span>Gửi yêu cầu tới Quản lý</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
