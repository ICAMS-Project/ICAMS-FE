import { MoreHorizontal, FileAudio, Clock, Check } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import type { VoiceSample } from "../types";
import { useTranslation } from "@/shared/i18n";
import { useSetDefaultVoiceSample } from "../hooks/useVoiceSamples";
import { isDeletedVoiceSampleStatus } from "../utils/status";

interface VoiceSampleTableProps {
  samples: VoiceSample[];
  onRowClick?: (id: string | number) => void;
  isAdminView?: boolean;
}

export function VoiceSampleTable({
  samples,
  onRowClick,
  isAdminView = false,
}: VoiceSampleTableProps) {
  const { t, tr } = useTranslation();
  const setDefaultMutation = useSetDefaultVoiceSample();

  const getInitial = (name?: string, email?: string) => {
    if (name && name.trim().length > 0) return name.trim().charAt(0).toUpperCase();
    if (email && email.trim().length > 0) return email.trim().charAt(0).toUpperCase();
    return "U";
  };

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="border-b-0 hover:bg-transparent">
            <TableHead className="text-xs font-bold text-muted-foreground">{t("voiceProfiles.userProfile")}</TableHead>
            <TableHead className="text-xs font-bold text-muted-foreground">{t("common.fileName")}</TableHead>
            <TableHead className="text-xs font-bold text-muted-foreground">{t("common.duration")}</TableHead>
            <TableHead className="text-xs font-bold text-muted-foreground">{t("common.status")}</TableHead>
            {isAdminView && (
              <TableHead className="text-xs font-bold text-muted-foreground">
                {tr("Trạng thái sử dụng", "Usage")}
              </TableHead>
            )}
            <TableHead className="text-right text-xs font-bold text-muted-foreground">{t("common.actions")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {samples.map((sample) => {
            const displayName =
              sample.user?.fullName || sample.speaker?.fullName || tr("Người dùng", "User");
            const displayEmail =
              sample.user?.email || sample.speaker?.email || tr("Chưa có email", "No email");
            const initial = getInitial(displayName, displayEmail);
            const fileName =
              sample.storageObject?.originalFileName || `${tr("Mẫu giọng", "Voice Sample")} #${sample.id}`;

            const isDeleted = isDeletedVoiceSampleStatus(sample.sampleStatus);
            const isCompleted = sample.sampleStatus?.toLowerCase() === "completed";
            const isDefault = Boolean(sample.isDefault);

            return (
              <TableRow 
                key={sample.id}
                className={onRowClick ? "cursor-pointer hover:bg-muted/50 border-b-0 border-t border-border/50" : "border-b-0 border-t border-border/50"}
                onClick={() => onRowClick && onRowClick(sample.id)}
              >
                <TableCell>
                  <div className="flex items-center gap-3 py-2">
                    <div className="size-10 rounded-full font-bold flex items-center justify-center shrink-0 bg-primary/10 text-primary">
                      {initial}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-foreground flex items-center gap-2">
                        <span>{displayName}</span>
                        {isDefault && !isDeleted && (
                          <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-bold py-0 px-2 rounded-full shadow-none">
                            ★ {tr("Mặc định", "Default")}
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono">{displayEmail}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className={`size-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isDeleted ? 'bg-muted text-muted-foreground' : 'bg-blue-50 text-blue-600 dark:bg-blue-950/60'
                    }`}>
                      <FileAudio className="size-4" />
                    </div>
                    <div className={`max-w-[180px] truncate text-sm font-medium ${isDeleted ? 'text-muted-foreground line-through' : ''}`} title={fileName}>
                      {fileName}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground font-mono">
                    <Clock className="size-3.5" />
                    {sample.durationSeconds ? `${sample.durationSeconds}s` : "-"}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-1.5">
                    <Badge 
                      variant="secondary"
                      className={`gap-1.5 font-semibold rounded-full px-2.5 py-0.5 text-[11px] shadow-none border ${
                        isCompleted 
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' 
                          : isDeleted
                            ? 'bg-slate-500/10 text-slate-500 dark:text-slate-400 border-slate-500/20'
                            : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
                      }`}
                    >
                      <span className="size-1.5 rounded-full bg-current" />
                      {isCompleted
                        ? t("common.completed")
                        : sample.sampleStatus?.toLowerCase() === "pending"
                          ? t("common.pending")
                          : isDeleted
                            ? tr("Đã xóa (Deleted)", "Deleted")
                            : sample.sampleStatus}
                    </Badge>
                  </div>
                </TableCell>
                {isAdminView && (
                  <TableCell>
                    {isDefault && !isDeleted ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/25">
                        <Check className="size-3.5" />
                        {tr("Đang sử dụng", "In use")}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground bg-muted/60 px-2.5 py-1 rounded-full border border-border/60">
                        <span className="size-1.5 rounded-full bg-muted-foreground/60" />
                        {tr("Không sử dụng", "Not in use")}
                      </span>
                    )}
                  </TableCell>
                )}
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    {/* Customer: cho phép chọn 1 profile mặc định để sử dụng (isDefault: true); Admin: chỉ xem trạng thái */}
                    {!isAdminView && (
                      <>
                        {isDefault && !isDeleted ? (
                          <span className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
                            <Check className="size-3.5 text-primary" />
                            {tr("Đang sử dụng", "In use")}
                          </span>
                        ) : !isDeleted ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={setDefaultMutation.isPending}
                            className="h-8 px-3.5 text-xs font-semibold rounded-full border-border/80 hover:bg-primary hover:text-white transition-all cursor-pointer shadow-2xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDefaultMutation.mutate(sample.id);
                            }}
                            title={tr("Đặt profile này làm mẫu mặc định để AI nhận dạng giọng nói", "Set this profile as default for AI speaker identification")}
                          >
                            {tr("Sử dụng", "Use")}
                          </Button>
                        ) : null}
                      </>
                    )}

                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 rounded-full border border-border/50 bg-background shadow-xs hover:bg-muted cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onRowClick) onRowClick(sample.id);
                      }}
                      title={tr("Chi tiết mẫu giọng nói", "Voice sample details")}
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
