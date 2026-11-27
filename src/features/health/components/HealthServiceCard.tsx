import type { ReactNode } from "react";
import { CheckCircle2, XCircle, Clock, RefreshCw } from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import type { BaseHealthResponse } from "../types";

export interface HealthServiceCardProps {
  title: string;
  subtitle: string;
  icon: ReactNode;
  data?: BaseHealthResponse;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  onRefresh?: () => void;
  children?: ReactNode;
}

export function HealthServiceCard({
  title,
  subtitle,
  icon,
  data,
  isLoading,
  isFetching,
  isError,
  onRefresh,
  children,
}: HealthServiceCardProps) {
  const { tr } = useTranslation();
  const isHealthy = Boolean(data?.alive && data?.status === "ok" && !isError);

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-foreground truncate">{title}</h3>
            <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isLoading ? (
            <Badge variant="outline" className="text-[11px]">
              {tr("Đang kiểm tra...", "Checking...")}
            </Badge>
          ) : isHealthy ? (
            <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[11px] gap-1">
              <CheckCircle2 className="size-3" />
              {tr("Hoạt động", "Healthy")}
            </Badge>
          ) : (
            <Badge variant="outline" className="text-destructive border-destructive/30 bg-destructive/10 text-[11px] gap-1">
              <XCircle className="size-3" />
              {tr("Mất kết nối", "Unhealthy")}
            </Badge>
          )}

          {onRefresh && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onRefresh}
              disabled={isFetching}
              className="size-8 rounded-lg"
              title={tr("Kiểm tra lại", "Re-check")}
            >
              <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin text-primary" : ""}`} />
            </Button>
          )}
        </div>
      </div>

      {data?.message && !isError && (
        <p className="text-xs text-foreground/90 bg-muted/40 border border-border/60 rounded-xl px-3 py-2">
          {data.message}
        </p>
      )}

      {isError && (
        <p className="text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-xl px-3 py-2">
          {tr("Không thể kết nối tới dịch vụ.", "Unable to connect to service.")}
        </p>
      )}

      {children}

      {data && (
        <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-border/60">
          <span className="inline-flex items-center gap-1 font-mono">
            <Clock className="size-3" />
            {data.latencyMs} ms
          </span>
          <span>
            {tr("Kiểm tra lúc:", "Checked at:")}{" "}
            {new Date(data.checkedAt).toLocaleString()}
          </span>
        </div>
      )}
    </div>
  );
}
