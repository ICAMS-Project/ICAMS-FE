import { Clock, Minus, Plus, RotateCcw } from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import type { SystemSettingItem, SystemSettingValue } from "../types";

export interface SystemSettingFieldProps {
  setting: SystemSettingItem;
  currentValue: SystemSettingValue;
  isDirty: boolean;
  errorMessage?: string;
  isResetting: boolean;
  onChange: (key: string, value: SystemSettingValue) => void;
  onResetSingle: (key: string) => void;
}

export function SystemSettingField({
  setting,
  currentValue,
  isDirty,
  errorMessage,
  isResetting,
  onChange,
  onResetSingle,
}: SystemSettingFieldProps) {
  const { tr, isEnglish } = useTranslation();

  const formatDateTime = (iso?: string) => {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleString(isEnglish ? "en-GB" : "vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  const numericValue =
    typeof currentValue === "number" ? currentValue : Number(currentValue);
  const canDecrement =
    setting.type === "integer" &&
    !Number.isNaN(numericValue) &&
    (setting.min === null || numericValue > setting.min);
  const canIncrement =
    setting.type === "integer" &&
    !Number.isNaN(numericValue) &&
    (setting.max === null || numericValue < setting.max);

  const handleStep = (delta: number) => {
    const base = Number.isNaN(numericValue)
      ? Number(setting.defaultValue) || 0
      : numericValue;
    const next = base + delta;
    if (setting.min !== null && next < setting.min) return;
    if (setting.max !== null && next > setting.max) return;
    onChange(setting.key, next);
  };

  return (
    <div
      className={`group relative flex flex-col justify-between rounded-2xl border p-4 sm:p-5 transition-all duration-200 ${
        errorMessage
          ? "border-destructive/60 bg-destructive/5 shadow-xs"
          : isDirty
          ? "border-primary/60 bg-primary/5 shadow-sm ring-1 ring-primary/20"
          : "border-border/70 bg-background/60 hover:border-border hover:bg-muted/20 hover:shadow-xs"
      }`}
    >
      <div className="space-y-3">
        {/* Title & Badges */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor={`setting-${setting.key}`}
                className="text-sm font-bold text-foreground leading-snug"
              >
                {setting.label}
              </label>
              {isDirty ? (
                <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[10px] font-semibold">
                  {tr("Chưa lưu", "Unsaved")}
                </Badge>
              ) : !setting.isDefault ? (
                <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-semibold">
                  {tr("Đã tùy chỉnh", "Customized")}
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="text-[10px] text-muted-foreground border-border/70"
                >
                  {tr("Mặc định", "Default")}
                </Badge>
              )}
            </div>

            <code className="inline-block rounded-md bg-muted/80 px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
              {setting.key}
            </code>
          </div>

          {!setting.isDefault && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={isResetting}
              onClick={() => onResetSingle(setting.key)}
              title={tr("Khôi phục mặc định", "Reset to default")}
              className="size-8 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted shrink-0 cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
            </Button>
          )}
        </div>

        {/* Description */}
        <p className="text-xs text-muted-foreground leading-relaxed">
          {setting.description}
        </p>

        {/* Interactive Control */}
        <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
          {setting.type === "boolean" ? (
            <div className="flex items-center gap-3">
              <button
                id={`setting-${setting.key}`}
                type="button"
                role="switch"
                aria-checked={Boolean(currentValue)}
                onClick={() => onChange(setting.key, !currentValue)}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors ${
                  currentValue
                    ? "bg-emerald-500"
                    : "bg-muted-foreground/30"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-sm transition-transform ${
                    currentValue ? "translate-x-5" : "translate-x-0.5"
                  }`}
                />
              </button>
              <span
                className={`text-xs font-semibold ${
                  currentValue
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-muted-foreground"
                }`}
              >
                {currentValue
                  ? tr("Đang bật", "Enabled")
                  : tr("Đang tắt", "Disabled")}
              </span>
            </div>
          ) : setting.type === "time" ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-input bg-background px-3 h-9 focus-within:border-primary focus-within:ring-1 focus-within:ring-ring">
              <Clock className="size-3.5 text-muted-foreground" />
              <input
                id={`setting-${setting.key}`}
                type="time"
                value={String(currentValue ?? "")}
                onChange={(e) => onChange(setting.key, e.target.value)}
                className="bg-transparent text-xs font-mono font-semibold text-foreground outline-none"
              />
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center rounded-xl border border-input bg-background overflow-hidden focus-within:border-primary focus-within:ring-1 focus-within:ring-ring">
                <button
                  type="button"
                  disabled={!canDecrement}
                  onClick={() => handleStep(-1)}
                  className="h-9 px-2.5 text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                  aria-label="Decrease"
                >
                  <Minus className="size-3.5" />
                </button>
                <input
                  id={`setting-${setting.key}`}
                  type="number"
                  min={setting.min ?? undefined}
                  max={setting.max ?? undefined}
                  step={1}
                  value={
                    currentValue === "" || currentValue === undefined
                      ? ""
                      : Number(currentValue)
                  }
                  onChange={(e) => {
                    const raw = e.target.value;
                    onChange(setting.key, raw === "" ? "" : Number(raw));
                  }}
                  className="h-9 w-20 bg-transparent text-center text-xs font-mono font-bold text-foreground outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  disabled={!canIncrement}
                  onClick={() => handleStep(1)}
                  className="h-9 px-2.5 text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                  aria-label="Increase"
                >
                  <Plus className="size-3.5" />
                </button>
              </div>
              {setting.unit && (
                <span className="rounded-lg bg-muted/60 px-2 py-1 text-[11px] font-medium text-muted-foreground">
                  {setting.unit}
                </span>
              )}
            </div>
          )}

          {setting.type === "integer" &&
            setting.min !== null &&
            setting.max !== null && (
              <span className="text-[11px] font-mono text-muted-foreground">
                {setting.min} – {setting.max}
              </span>
            )}
        </div>

        {errorMessage && (
          <p className="text-xs text-destructive font-medium">{errorMessage}</p>
        )}
      </div>

      {/* Footer metadata */}
      <div className="mt-4 pt-3 border-t border-border/50 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>
          {tr("Mặc định:", "Default:")}{" "}
          <strong className="font-mono text-foreground/80">
            {setting.type === "boolean"
              ? setting.defaultValue
                ? tr("Bật", "On")
                : tr("Tắt", "Off")
              : `${String(setting.defaultValue)}${
                  setting.unit ? ` ${setting.unit}` : ""
                }`}
          </strong>
        </span>

        {setting.updatedBy ? (
          <span className="truncate">
            {tr("Sửa bởi", "By")}{" "}
            <strong className="text-foreground/80">
              {setting.updatedBy.fullName || setting.updatedBy.email}
            </strong>{" "}
            • {formatDateTime(setting.updatedAt)}
          </span>
        ) : (
          <span>{formatDateTime(setting.updatedAt)}</span>
        )}
      </div>
    </div>
  );
}
