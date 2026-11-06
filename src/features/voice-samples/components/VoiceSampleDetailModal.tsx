import { X, Play, FileAudio, Clock, Activity, Calendar, Trash2, CheckCircle2 } from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { useVoiceSampleDetail, useDeleteVoiceSample, useSetDefaultVoiceSample } from "../hooks/useVoiceSamples";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { ErrorState } from "@/shared/components/common/ErrorState";
import { ConfirmationModal } from "@/shared/components/common/ConfirmationModal";
import { useState } from "react";
import { useTranslation } from "@/shared/i18n";

interface VoiceSampleDetailModalProps {
  id: string | number | null;
  onClose: () => void;
}

export function VoiceSampleDetailModal({ id, onClose }: VoiceSampleDetailModalProps) {
  const { t, tr, language } = useTranslation();
  const { data: sample, isLoading, error } = useVoiceSampleDetail(id || "");
  const deleteMutation = useDeleteVoiceSample();
  const setDefaultMutation = useSetDefaultVoiceSample();
  const [deleteId, setDeleteId] = useState<string | number | null>(null);

  const handleClose = () => {
    onClose();
  };

  const handleConfirmDelete = () => {
    if (deleteId) {
      deleteMutation.mutate(deleteId, {
        onSuccess: () => {
          setDeleteId(null);
          onClose();
        }
      });
    }
  };

  return (
    <div className="bg-background rounded-xl border border-border shadow-lg w-full lg:w-[400px] shrink-0 h-fit flex flex-col overflow-hidden">
      <div className="p-4 flex justify-end">
        <button 
          onClick={handleClose}
          className="size-8 flex items-center justify-center rounded-full hover:bg-muted/50 text-muted-foreground transition-colors"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="px-6 pb-6 overflow-y-auto">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner />
          </div>
        ) : error ? (
          <ErrorState message={tr("Có lỗi xảy ra khi tải thông tin.", "An error occurred while loading details.")} />
        ) : sample ? (
          <div className="space-y-6">
            {/* Header info */}
            <div className="flex items-center gap-4">
              <div className="size-16 shrink-0 rounded-2xl bg-blue-50 text-blue-600 font-bold text-2xl flex items-center justify-center">
                <FileAudio className="size-8" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold text-foreground leading-tight truncate" title={sample.storageObject?.originalFileName}>
                  {sample.storageObject?.originalFileName || `${tr("Mẫu giọng nói", "Voice Sample")} #${sample.id}`}
                </h3>
                <p className="text-sm text-muted-foreground mb-1.5 truncate">
                  {sample.user?.fullName || sample.speaker?.fullName || tr("Người dùng", "User")}
                </p>
                <Badge className={`shadow-none gap-1 px-2 py-0.5 rounded-md border ${
                  sample.sampleStatus?.toLowerCase() === "completed" 
                    ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100' 
                    : sample.sampleStatus?.toLowerCase() === "deleted"
                      ? 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100'
                      : 'bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-100'
                }`}>
                  <Activity className="size-3" />
                  {sample.sampleStatus?.toLowerCase() === "completed"
                    ? t("common.completed")
                    : sample.sampleStatus?.toLowerCase() === "pending"
                      ? t("common.pending")
                      : sample.sampleStatus?.toLowerCase() === "deleted"
                        ? "Deleted"
                        : sample.sampleStatus}
                </Badge>
              </div>
            </div>

            {/* Info Cards */}
            <div className="space-y-3">
              <div className="border border-border/50 rounded-xl p-4 space-y-4 bg-background">
                <div className="flex items-start gap-3">
                  <div className="size-8 rounded-full bg-muted/50 flex items-center justify-center text-muted-foreground shrink-0"><Clock className="size-4" /></div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-0.5">{t("common.duration")}</div>
                    <div className="text-sm font-semibold">{sample.durationSeconds} {t("voiceProfiles.seconds")}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="size-8 rounded-full bg-muted/50 flex items-center justify-center text-muted-foreground shrink-0"><Calendar className="size-4" /></div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-0.5">{t("common.createdAt")}</div>
                    <div className="text-sm font-semibold">
                      {new Date(sample.createdAt).toLocaleDateString(language === "vi" ? 'vi-VN' : 'en-US', {
                        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
                      })}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="size-8 rounded-full bg-muted/50 flex items-center justify-center text-muted-foreground shrink-0"><FileAudio className="size-4" /></div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-0.5">{t("voiceProfiles.fileSize")}</div>
                    <div className="text-sm font-semibold">
                      {sample.storageObject?.fileSize ? (Number(sample.storageObject.fileSize) / 1024).toFixed(2) + " KB" : "N/A"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border border-border/50 rounded-xl p-4 bg-background">
                <div className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <Play className="size-4 text-primary" />
                  {t("voiceProfiles.listen")}
                </div>
                <audio controls src={sample.url} className="w-full h-10" />
              </div>
            </div>

            {/* Bottom Actions */}
            {sample.sampleStatus?.toLowerCase() !== "deleted" ? (
              <div className="space-y-2.5 pt-4">
                {sample.isDefault ? (
                  <div className="w-full py-2.5 px-3 rounded-xl bg-primary/10 border border-primary/20 text-center text-xs font-bold text-primary flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="size-4" />
                    <span>{tr("Hồ sơ mặc định (Đang sử dụng cho các cuộc họp)", "Default Profile (In use for meetings)")}</span>
                  </div>
                ) : (
                  <Button 
                    className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                    disabled={setDefaultMutation.isPending}
                    onClick={() => setDefaultMutation.mutate(sample.id)}
                  >
                    
                    <span>{tr("Đặt làm hồ sơ mặc định (Sử dụng)", "Set as Default Profile (Use)")}</span>
                  </Button>
                )}

                <Button 
                  variant="outline" 
                  className="w-full h-10 rounded-xl text-red-600 border-red-200 bg-red-50 hover:bg-red-100 hover:text-red-700 cursor-pointer"
                  onClick={() => setDeleteId(sample.id)}
                >
                  <Trash2 className="w-4 h-4 mr-2" /> {t("voiceProfiles.deleteSample")}
                </Button>
              </div>
            ) : (
              <div className="pt-4">
                <div className="w-full py-2.5 px-3 rounded-xl bg-slate-500/10 border border-slate-500/20 text-center text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {tr("Hồ sơ này đã chuyển sang trạng thái Deleted", "This profile has been marked as Deleted")}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center text-muted-foreground py-8">
            {t("common.notFound")}
          </div>
        )}
      </div>

      <ConfirmationModal
          isOpen={deleteId !== null}
          title={t("voiceProfiles.deleteSample")}
          description={t("voiceProfiles.deleteConfirm")}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteId(null)}
          isPending={deleteMutation.isPending}
      />
    </div>
  );
}
