import { useMemo, useState } from "react";
import {
  Shield,
  MessageSquareWarning,
  DatabaseBackup,
  Settings,
  Save,
  RotateCcw,
  RefreshCw,
  Loader2,
  Search,
  SlidersHorizontal,
  CheckCircle2,
  X,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { useTranslation } from "@/shared/i18n";
import {
  useResetSystemSettings,
  useSystemSettings,
  useUpdateSystemSettings,
} from "../hooks";
import { SystemSettingField } from "../components";
import { BackupsSection } from "@/features/backups";
import { localizeSettingGroupLabel, localizeSettingItem } from "../i18n";
import type { SystemSettingItem, SystemSettingValue } from "../types";

const GROUP_STYLES: Record<
  string,
  {
    icon: typeof Settings;
    iconBox: string;
    accentBadge: string;
  }
> = {
  auth: {
    icon: Shield,
    iconBox: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    accentBadge: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  },
  ticket: {
    icon: MessageSquareWarning,
    iconBox: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    accentBadge: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  },
  backup: {
    icon: DatabaseBackup,
    iconBox: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    accentBadge: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  },
};

export default function SystemSettingsPage() {
  const { tr, isEnglish } = useTranslation();
  const { data, isLoading, isFetching, isError, refetch } = useSystemSettings();
  const updateMutation = useUpdateSystemSettings();
  const resetMutation = useResetSystemSettings();

  const [activeGroup, setActiveGroup] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [onlyCustomized, setOnlyCustomized] = useState<boolean>(false);
  const [draftOverrides, setDraftOverrides] = useState<
    Record<string, SystemSettingValue>
  >({});

  const groups = useMemo(
    () =>
      (data?.groups ?? []).map((grp) => ({
        ...grp,
        label: localizeSettingGroupLabel(grp.group, grp.label, isEnglish),
        settings: grp.settings.map((s) => localizeSettingItem(s, isEnglish)),
      })),
    [data, isEnglish]
  );

  const allSettings = useMemo(
    () => groups.flatMap((g) => g.settings),
    [groups]
  );

  const customizedCount = useMemo(
    () => allSettings.filter((s) => !s.isDefault).length,
    [allSettings]
  );

  const serverValueMap = useMemo(() => {
    const map: Record<string, SystemSettingValue> = {};
    allSettings.forEach((s) => {
      map[s.key] = s.value;
    });
    return map;
  }, [allSettings]);

  const validateSetting = (
    setting: SystemSettingItem,
    val: SystemSettingValue
  ): string | undefined => {
    if (setting.type === "integer") {
      if (val === "" || typeof val !== "number" || !Number.isInteger(val)) {
        return tr(
          "Vui lòng nhập số nguyên hợp lệ.",
          "Please enter a valid integer."
        );
      }
      if (setting.min !== null && val < setting.min) {
        return tr(
          `Giá trị tối thiểu là ${setting.min}.`,
          `Minimum value is ${setting.min}.`
        );
      }
      if (setting.max !== null && val > setting.max) {
        return tr(
          `Giá trị tối đa là ${setting.max}.`,
          `Maximum value is ${setting.max}.`
        );
      }
    }
    if (setting.type === "time") {
      if (typeof val !== "string" || !/^\d{2}:\d{2}$/.test(val)) {
        return tr(
          "Định dạng giờ phải là HH:mm.",
          "Time format must be HH:mm."
        );
      }
    }
    return undefined;
  };

  const dirtyValues = useMemo(() => {
    const changed: Record<string, SystemSettingValue> = {};
    Object.entries(draftOverrides).forEach(([key, val]) => {
      if (val !== serverValueMap[key]) {
        changed[key] = val;
      }
    });
    return changed;
  }, [draftOverrides, serverValueMap]);

  const validationErrors = useMemo(() => {
    const errs: Record<string, string> = {};
    allSettings.forEach((setting) => {
      const val =
        setting.key in draftOverrides
          ? draftOverrides[setting.key]
          : setting.value;
      const err = validateSetting(setting, val);
      if (err) errs[setting.key] = err;
    });
    return errs;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allSettings, draftOverrides]);

  const dirtyCount = Object.keys(dirtyValues).length;
  const hasErrors = Object.keys(validationErrors).length > 0;

  const visibleGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return groups
      .filter((g) => activeGroup === "all" || g.group === activeGroup)
      .map((g) => ({
        ...g,
        settings: g.settings.filter((s) => {
          if (onlyCustomized && s.isDefault) return false;
          if (!q) return true;
          return (
            s.label.toLowerCase().includes(q) ||
            s.description.toLowerCase().includes(q) ||
            s.key.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((g) => g.settings.length > 0);
  }, [groups, activeGroup, searchQuery, onlyCustomized]);

  const handleFieldChange = (key: string, value: SystemSettingValue) => {
    setDraftOverrides((prev) => {
      if (value === serverValueMap[key]) {
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return { ...prev, [key]: value };
    });
  };

  const handleSave = async () => {
    if (dirtyCount === 0 || hasErrors) return;
    await updateMutation.mutateAsync({ values: dirtyValues });
    setDraftOverrides({});
  };

  const handleResetSingle = async (key: string) => {
    await resetMutation.mutateAsync({ keys: [key] });
    setDraftOverrides((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleResetAll = async () => {
    await resetMutation.mutateAsync({});
    setDraftOverrides({});
  };

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6 animate-in fade-in duration-300">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-7 shadow-sm">
        <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary border border-primary/20">
              <SlidersHorizontal className="size-3.5" />
              <span>{tr("Cấu hình Runtime", "Runtime Configuration")}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              {tr("Cấu hình Hệ thống", "System Settings")}
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              {tr(
                "Điều chỉnh chính sách bảo mật đăng nhập, giới hạn chống spam ticket và lịch backup tự động — áp dụng tức thì không cần khởi động lại server.",
                "Configure login security, ticket anti-spam limits, and automated backup schedules — applied immediately without server restart."
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="h-9 text-xs gap-1.5 rounded-xl cursor-pointer"
            >
              <RefreshCw
                className={`size-3.5 ${
                  isFetching ? "animate-spin text-primary" : ""
                }`}
              />
              <span>{tr("Làm mới", "Refresh")}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleResetAll()}
              disabled={resetMutation.isPending || isLoading}
              className="h-9 text-xs gap-1.5 rounded-xl cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              <span>{tr("Mặc định tất cả", "Reset All")}</span>
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={() => void handleSave()}
              disabled={
                dirtyCount === 0 || hasErrors || updateMutation.isPending
              }
              className="h-9 text-xs gap-1.5 rounded-xl shadow-sm cursor-pointer"
            >
              {updateMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              <span>
                {updateMutation.isPending
                  ? tr("Đang lưu...", "Saving...")
                  : dirtyCount > 0
                  ? tr(
                      `Lưu thay đổi (${dirtyCount})`,
                      `Save Changes (${dirtyCount})`
                    )
                  : tr("Lưu thay đổi", "Save Changes")}
              </span>
            </Button>
          </div>
        </div>

        {/* Quick Stats */}
        {!isLoading && !isError && (
          <div className="relative mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-border/70 bg-background/60 px-4 py-3">
              <p className="text-[11px] font-medium text-muted-foreground">
                {tr("Tổng tham số", "Total Settings")}
              </p>
              <p className="text-xl font-bold text-foreground mt-0.5 font-mono">
                {allSettings.length}
              </p>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/60 px-4 py-3">
              <p className="text-[11px] font-medium text-muted-foreground">
                {tr("Nhóm cấu hình", "Groups")}
              </p>
              <p className="text-xl font-bold text-foreground mt-0.5 font-mono">
                {groups.length}
              </p>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/60 px-4 py-3">
              <p className="text-[11px] font-medium text-muted-foreground">
                {tr("Đã tùy chỉnh", "Customized")}
              </p>
              <p className="text-xl font-bold text-primary mt-0.5 font-mono">
                {customizedCount}
              </p>
            </div>
            <div
              className={`rounded-xl border px-4 py-3 transition-colors ${
                dirtyCount > 0
                  ? "border-amber-500/40 bg-amber-500/10"
                  : "border-border/70 bg-background/60"
              }`}
            >
              <p className="text-[11px] font-medium text-muted-foreground">
                {tr("Chờ lưu", "Unsaved Changes")}
              </p>
              <p
                className={`text-xl font-bold mt-0.5 font-mono ${
                  dirtyCount > 0
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {dirtyCount}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Filter & Group Tabs Bar */}
      {groups.length > 0 && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveGroup("all")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeGroup === "all"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-card border border-border/70 text-muted-foreground hover:text-foreground hover:bg-muted/50"
              }`}
            >
              <Settings className="size-3.5" />
              <span>{tr("Tất cả", "All")}</span>
              <span className="opacity-75 font-mono">({allSettings.length})</span>
            </button>

            {groups.map((grp) => {
              const style = GROUP_STYLES[grp.group];
              const Icon = style?.icon || Settings;
              return (
                <button
                  key={grp.group}
                  type="button"
                  onClick={() => setActiveGroup(grp.group)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeGroup === grp.group
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-card border border-border/70 text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  }`}
                >
                  <Icon className="size-3.5" />
                  <span>{grp.label}</span>
                  <span className="opacity-75 font-mono">
                    ({grp.settings.length})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr(
                  "Tìm tên, mô tả hoặc key...",
                  "Search name, description or key..."
                )}
                className="h-9 w-full rounded-xl border border-input bg-card pl-8 pr-8 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-ring"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setOnlyCustomized((prev) => !prev)}
              className={`h-9 px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center transition-all cursor-pointer ${
                onlyCustomized
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-input bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>{tr("Đã tùy chỉnh", "Customized")}</span>
            </button>
          </div>
        </div>
      )}

      {/* Content */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="size-7 animate-spin text-primary" />
          <span>
            {tr("Đang tải cấu hình hệ thống...", "Loading system settings...")}
          </span>
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-8 text-center space-y-3">
          <p className="text-sm font-medium text-destructive">
            {tr(
              "Không thể tải danh sách cấu hình hệ thống.",
              "Unable to load system settings."
            )}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
          >
            {tr("Thử lại", "Retry")}
          </Button>
        </div>
      ) : visibleGroups.length === 0 ? (
        <div className="rounded-2xl border border-border/70 bg-card p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-foreground">
            {tr(
              "Không tìm thấy tham số cấu hình phù hợp",
              "No matching system settings found"
            )}
          </p>
          <p className="text-xs text-muted-foreground">
            {tr(
              "Thử xóa từ khóa tìm kiếm hoặc chuyển bộ lọc.",
              "Try clearing the search query or changing filters."
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {visibleGroups.map((grp) => {
            const style = GROUP_STYLES[grp.group];
            const Icon = style?.icon || Settings;
            const iconBoxClass =
              style?.iconBox ||
              "bg-primary/10 text-primary border-primary/20";
            const badgeClass =
              style?.accentBadge ||
              "bg-primary/10 text-primary border-primary/20";

            return (
              <section
                key={grp.group}
                className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs space-y-5"
              >
                <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`size-10 rounded-xl border flex items-center justify-center ${iconBoxClass}`}
                    >
                      <Icon className="size-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-foreground">
                        {grp.label}
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        {grp.settings.length}{" "}
                        {tr("tham số cấu hình", "configuration settings")}
                      </p>
                    </div>
                  </div>

                  <Badge
                    variant="outline"
                    className={`text-[10px] font-mono uppercase ${badgeClass}`}
                  >
                    {grp.group}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {grp.settings.map((setting) => {
                    const currentValue =
                      setting.key in draftOverrides
                        ? draftOverrides[setting.key]
                        : setting.value;
                    const isDirty = currentValue !== setting.value;
                    return (
                      <SystemSettingField
                        key={setting.key}
                        setting={setting}
                        currentValue={currentValue}
                        isDirty={isDirty}
                        errorMessage={validationErrors[setting.key]}
                        isResetting={resetMutation.isPending}
                        onChange={handleFieldChange}
                        onResetSingle={(key) => void handleResetSingle(key)}
                      />
                    );
                  })}
                </div>
              </section>
            );
          })}

          {(activeGroup === "all" || activeGroup === "backup") && (
            <BackupsSection />
          )}
        </div>
      )}

      {/* Floating Sticky Save Bar */}
      {dirtyCount > 0 && (
        <div className="sticky bottom-4 z-20 mx-auto max-w-3xl rounded-2xl border border-primary/40 bg-card/95 backdrop-blur-md px-5 py-3.5 shadow-lg flex flex-wrap items-center justify-between gap-3 animate-in slide-in-from-bottom-4 duration-200">
          <div className="flex items-center gap-2.5 text-xs">
            <CheckCircle2 className="size-4 text-primary shrink-0" />
            <span className="font-semibold text-foreground">
              {tr(
                `Bạn có ${dirtyCount} cấu hình chưa lưu`,
                `You have ${dirtyCount} unsaved setting(s)`
              )}
            </span>
            {hasErrors && (
              <span className="text-destructive font-medium">
                •{" "}
                {tr(
                  "Vui lòng sửa lỗi giá trị trước khi lưu",
                  "Fix validation errors before saving"
                )}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDraftOverrides({})}
              disabled={updateMutation.isPending}
              className="h-8 text-xs rounded-xl cursor-pointer"
            >
              {tr("Hủy thay đổi", "Discard")}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => void handleSave()}
              disabled={hasErrors || updateMutation.isPending}
              className="h-8 text-xs gap-1.5 rounded-xl shadow-sm cursor-pointer"
            >
              {updateMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              <span>{tr("Lưu ngay", "Save Now")}</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
