import { useState } from "react";
import { Play, FileAudio, Clock, Calendar, Trash2, CheckCircle2, RotateCcw, Loader2, AlertTriangle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  useVoiceSampleDetail,
  useDeleteVoiceSample,
  useSetDefaultVoiceSample,
  useUpdateVoiceSample,
} from "../hooks/useVoiceSamples";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { ErrorState } from "@/shared/components/common/ErrorState";
import { ConfirmationModal } from "@/shared/components/common/ConfirmationModal";
import { useTranslation } from "@/shared/i18n";
import { useAuthStore } from "@/features/auth/store";
import { useGetMeQuery } from "@/features/auth/hooks";
import { hasAdminAccess } from "@/shared/utils/role";
import { isDeletedVoiceSampleStatus } from "../utils/status";

interface VoiceSampleDetailModalProps {
  id: string | number | null;
  onClose: () => void;
  isAdminView?: boolean;
  activeSampleCount?: number;
}

export function VoiceSampleDetailModal({
  id,
  onClose,
  isAdminView = false,
  activeSampleCount,
}: VoiceSampleDetailModalProps) {
  const { t, tr, language } = useTranslation();
  const { data: sample, isLoading, error } = useVoiceSampleDetail(id || "");
  const deleteMutation = useDeleteVoiceSample();
  const setDefaultMutation = useSetDefaultVoiceSample();
  const updateSampleMutation = useUpdateVoiceSample();
  const [deleteId, setDeleteId] = useState<string | number | null>(null);
  const [showFileNameConfirm, setShowFileNameConfirm] = useState(false);
  const [confirmFileNameInput, setConfirmFileNameInput] = useState("");

  const { data: meUser } = useGetMeQuery();
  const storeUser = useAuthStore((state) => state.user);
  const storeRole = useAuthStore((state) => state.role);
  const currentUser = meUser || storeUser;
  const userRole = currentUser?.role || storeRole;
  const isAdminRestricted =
    isAdminView || hasAdminAccess(userRole, currentUser?.roles);
  const isLastVoiceSample =
    !isAdminRestricted &&
    activeSampleCount !== undefined &&
    activeSampleCount <= 1;

  const targetFileName = (
    sample?.storageObject?.originalFileName ||
    `${tr("Mẫu giọng", "Voice Sample")} #${sample?.id ?? ""}`
  ).trim();
  const isFileNameMatched =
    targetFileName.length > 0 && confirmFileNameInput.trim() === targetFileName;

  const resetDeleteFlow = () => {
    setDeleteId(null);
    setShowFileNameConfirm(false);
    setConfirmFileNameInput("");
  };

  const handleConfirmDelete = () => {
    if (deleteId) {
      deleteMutation.mutate(deleteId, {
        onSuccess: () => {
          resetDeleteFlow();
          onClose();
        },
      });
    }
  };

  return (
    <>
      <Dialog open={Boolean(id)} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {tr("Chi tiết hồ sơ giọng nói", "Voice Profile Details")}
            </DialogTitle>
          </DialogHeader>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner />
            </div>
          ) : error ? (
            <ErrorState
              message={tr(
                "Có lỗi xảy ra khi tải thông tin.",
                "An error occurred while loading details."
              )}
            />
          ) : sample ? (
            <div className="space-y-5 pt-1">
              {/* Header info */}
              <div className="flex items-center gap-4">
                <div className="size-14 shrink-0 rounded-2xl bg-primary/10 text-primary font-bold flex items-center justify-center">
                  <FileAudio className="size-7" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3
                    className="text-base font-bold text-foreground leading-tight truncate"
                    title={sample.storageObject?.originalFileName}
                  >
                    {sample.storageObject?.originalFileName ||
                      `${tr("Mẫu giọng nói", "Voice Sample")} #${sample.id}`}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5 mb-1.5 truncate">
                    {sample.user?.fullName ||
                      sample.speaker?.fullName ||
                      tr("Người dùng", "User")}
                  </p>
                  <Badge
                    className={`shadow-none gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                      sample.sampleStatus?.toLowerCase() === "completed"
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                        : isDeletedVoiceSampleStatus(sample.sampleStatus)
                          ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                          : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                    }`}
                  >
                    <span className="size-1.5 rounded-full bg-current" />
                    {sample.sampleStatus?.toLowerCase() === "completed"
                      ? t("common.completed")
                      : sample.sampleStatus?.toLowerCase() === "pending"
                        ? t("common.pending")
                        : isDeletedVoiceSampleStatus(sample.sampleStatus)
                          ? "Deleted"
                          : sample.sampleStatus}
                  </Badge>
                </div>
              </div>

              {/* Info Cards */}
              <div className="space-y-3">
                <div className="border border-border/60 rounded-xl p-4 space-y-3.5 bg-muted/20">
                  <div className="flex items-start gap-3">
                    <div className="size-8 rounded-full bg-background border border-border/60 flex items-center justify-center text-muted-foreground shrink-0">
                      <Clock className="size-4" />
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-0.5">
                        {t("common.duration")}
                      </div>
                      <div className="text-sm font-semibold">
                        {sample.durationSeconds} {t("voiceProfiles.seconds")}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="size-8 rounded-full bg-background border border-border/60 flex items-center justify-center text-muted-foreground shrink-0">
                      <Calendar className="size-4" />
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-0.5">
                        {t("common.createdAt")}
                      </div>
                      <div className="text-sm font-semibold">
                        {new Date(sample.createdAt).toLocaleDateString(
                          language === "vi" ? "vi-VN" : "en-US",
                          {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="size-8 rounded-full bg-background border border-border/60 flex items-center justify-center text-muted-foreground shrink-0">
                      <FileAudio className="size-4" />
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-0.5">
                        {t("voiceProfiles.fileSize")}
                      </div>
                      <div className="text-sm font-semibold">
                        {sample.storageObject?.fileSize
                          ? `${(Number(sample.storageObject.fileSize) / 1024).toFixed(2)} KB`
                          : "N/A"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Audio playback: hidden for Admin */}
                {!isAdminRestricted && (
                  <div className="border border-border/60 rounded-xl p-4 bg-muted/20">
                    <div className="text-sm font-semibold mb-3 flex items-center gap-2">
                      <Play className="size-4 text-primary" />
                      {t("voiceProfiles.listen")}
                    </div>
                    <audio controls src={sample.url} className="w-full h-10" />
                  </div>
                )}
              </div>

              {/* Bottom Actions */}
              {!isDeletedVoiceSampleStatus(sample.sampleStatus) ? (
                <div className="space-y-2.5 pt-2">
                  {sample.isDefault ? (
                    <div className="w-full py-2.5 px-3 rounded-full bg-primary/10 border border-primary/20 text-center text-xs font-bold text-primary flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="size-4" />
                      <span>
                        {tr(
                          "Hồ sơ mặc định (Đang sử dụng cho các cuộc họp)",
                          "Default Profile (In use for meetings)"
                        )}
                      </span>
                    </div>
                  ) : isAdminRestricted ? (
                    <div className="w-full py-2.5 px-3 rounded-full bg-muted/60 border border-border text-center text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1.5">
                      <span>
                        {tr(
                          "Không sử dụng (Chưa được đặt làm hồ sơ mặc định)",
                          "Not in use (Not set as default profile)"
                        )}
                      </span>
                    </div>
                  ) : (
                    <Button
                      className="w-full h-10 rounded-full bg-primary hover:bg-primary/90 text-white font-bold text-xs shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                      disabled={setDefaultMutation.isPending}
                      onClick={() => setDefaultMutation.mutate(sample.id)}
                    >
                      <span>
                        {tr(
                          "Đặt làm hồ sơ mặc định (Sử dụng)",
                          "Set as Default Profile (Use)"
                        )}
                      </span>
                    </Button>
                  )}

                  {/* Delete sample: hidden for Admin */}
                  {!isAdminRestricted && (
                    <Button
                      variant="outline"
                      className="w-full h-10 rounded-full text-red-600 border-red-200 bg-red-50 hover:bg-red-100 hover:text-red-700 cursor-pointer"
                      onClick={() => setDeleteId(sample.id)}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      {t("voiceProfiles.deleteSample")}
                    </Button>
                  )}
                </div>
              ) : (
                <div className="pt-2 space-y-2.5">
                  <div className="w-full py-2.5 px-3 rounded-full bg-slate-500/10 border border-slate-500/20 text-center text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {tr(
                      "Hồ sơ này đã xóa",
                      "This profile has been deleted"
                    )}
                  </div>
                  {isAdminRestricted && (
                    <Button
                      type="button"
                      disabled={updateSampleMutation.isPending}
                      onClick={() =>
                        updateSampleMutation.mutate({
                          id: sample.id,
                          data: { sampleStatus: "Completed" },
                        })
                      }
                      className="w-full h-10 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {updateSampleMutation.isPending ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <RotateCcw className="size-4" />
                      )}
                      <span>
                        {tr(
                          "Khôi phục mẫu giọng",
                          "Restore voice sample"
                        )}
                      </span>
                    </Button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              {t("common.notFound")}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {!isAdminRestricted && isLastVoiceSample ? (
        <>
          <Dialog
            open={deleteId !== null && !showFileNameConfirm}
            onOpenChange={(nextOpen) => {
              if (!nextOpen && !deleteMutation.isPending) resetDeleteFlow();
            }}
          >
            <DialogContent className="sm:max-w-md border-destructive/40">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2.5 text-base text-destructive">
                  <div className="flex size-9 items-center justify-center rounded-xl bg-destructive/15 text-destructive border border-destructive/30 shrink-0">
                    <AlertTriangle className="size-5" />
                  </div>
                  <span>
                    {tr(
                      "Cảnh báo: Mẫu giọng nói duy nhất!",
                      "Warning: Your Only Voice Sample!"
                    )}
                  </span>
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground pt-1">
                  {tr(
                    "Bạn chỉ còn duy nhất 1 hồ sơ giọng nói đang hoạt động trong hệ thống.",
                    "You currently have only 1 active voice profile left in the system."
                  )}
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-xs text-destructive space-y-1.5 leading-relaxed">
                <p className="font-bold">
                  {tr(
                    "Nếu xóa mẫu giọng này, bạn sẽ không còn mẫu giọng nào trong hệ thống!",
                    "Deleting this sample will leave you with NO voice profiles in the system!"
                  )}
                </p>
                <p className="text-foreground/90">
                  {tr(
                    "Điều này có thể gây cản trở nghiêm trọng cho quá trình AI nhận diện người nói và phân tích các cuộc họp của bạn.",
                    "This may severely hinder AI speaker identification and meeting analysis for your meetings."
                  )}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={deleteMutation.isPending}
                  onClick={resetDeleteFlow}
                >
                  {tr("Giữ lại mẫu giọng", "Keep Voice Sample")}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={deleteMutation.isPending}
                  onClick={() => {
                    setConfirmFileNameInput("");
                    setShowFileNameConfirm(true);
                  }}
                >
                  {tr("Tôi hiểu, vẫn xóa", "I Understand, Delete")}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Bước 2: Nhập chính xác tên file mẫu giọng để xác nhận xóa */}
          <Dialog
            open={deleteId !== null && showFileNameConfirm}
            onOpenChange={(nextOpen) => {
              if (!nextOpen && !deleteMutation.isPending) resetDeleteFlow();
            }}
          >
            <DialogContent className="sm:max-w-md border-destructive/40">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2.5 text-base text-destructive">
                  <div className="flex size-9 items-center justify-center rounded-xl bg-destructive/15 text-destructive border border-destructive/30 shrink-0">
                    <Trash2 className="size-4" />
                  </div>
                  <span>
                    {tr(
                      "Xác nhận lần cuối: Nhập tên tệp",
                      "Final Confirmation: Enter File Name"
                    )}
                  </span>
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground pt-1 leading-relaxed">
                  {tr(
                    "Để xác nhận xóa mẫu giọng nói duy nhất này, vui lòng nhập chính xác tên tệp bên dưới:",
                    "To confirm deleting your only voice sample, please type the exact file name below:"
                  )}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-2.5">
                <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs font-mono font-semibold text-foreground select-all">
                  {targetFileName}
                </div>
                <input
                  type="text"
                  value={confirmFileNameInput}
                  disabled={deleteMutation.isPending}
                  onChange={(e) => setConfirmFileNameInput(e.target.value)}
                  placeholder={targetFileName}
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs font-mono outline-none focus:border-destructive focus:ring-2 focus:ring-destructive/15"
                />
                {confirmFileNameInput.trim().length > 0 && !isFileNameMatched && (
                  <p className="text-[11px] font-medium text-destructive">
                    {tr(
                      "Tên tệp chưa khớp chính xác.",
                      "File name does not match."
                    )}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={deleteMutation.isPending}
                  onClick={resetDeleteFlow}
                >
                  {tr("Hủy", "Cancel")}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={deleteMutation.isPending || !isFileNameMatched}
                  onClick={handleConfirmDelete}
                >
                  {deleteMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 size-3.5 animate-spin" />
                      {tr("Đang xóa...", "Deleting...")}
                    </>
                  ) : (
                    tr("Xác nhận xóa", "Confirm Delete")
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </>
      ) : !isAdminRestricted ? (
        <ConfirmationModal
          isOpen={deleteId !== null}
          title={t("voiceProfiles.deleteSample")}
          description={t("voiceProfiles.deleteConfirm")}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteId(null)}
          isPending={deleteMutation.isPending}
        />
      ) : null}
    </>
  );
}
