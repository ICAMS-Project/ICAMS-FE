import { MoreHorizontal, FileAudio, Clock, Activity } from "lucide-react";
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

interface VoiceSampleTableProps {
  samples: VoiceSample[];
  onRowClick?: (id: string | number) => void;
}

export function VoiceSampleTable({
  samples,
  onRowClick,
}: VoiceSampleTableProps) {
  const { t, tr } = useTranslation();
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
                      <div className="font-bold text-sm text-foreground">{displayName}</div>
                      <div className="text-xs text-muted-foreground font-mono">{displayEmail}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="size-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <FileAudio className="size-4" />
                    </div>
                    <div className="max-w-[180px] truncate text-sm font-medium" title={fileName}>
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
                  <Badge 
                    variant="secondary"
                    className={`gap-1.5 font-medium rounded-md px-2.5 py-1 shadow-none border ${
                      sample.sampleStatus?.toLowerCase() === "completed" 
                        ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' 
                        : sample.sampleStatus?.toLowerCase() === "deleted"
                          ? 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                          : 'bg-blue-500/10 text-blue-600 border-blue-500/20'
                    }`}
                  >
                    <Activity className="size-3" />
                    {sample.sampleStatus?.toLowerCase() === "completed"
                      ? t("common.completed")
                      : sample.sampleStatus?.toLowerCase() === "pending"
                        ? t("common.pending")
                        : sample.sampleStatus?.toLowerCase() === "deleted"
                          ? "Deleted"
                          : sample.sampleStatus}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 rounded-full border border-border/50 bg-background shadow-sm hover:bg-muted"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onRowClick) onRowClick(sample.id);
                    }}
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
