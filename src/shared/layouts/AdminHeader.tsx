import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LogOut,
  Settings,
  Sun,
  Moon,
  KeyRound,
  ShieldCheck,
  Menu,
  ChevronRight,
} from "lucide-react";
import { useAuthStore } from "@/features/auth/store";
import { useLogoutMutation, useGetMeQuery } from "@/features/auth/hooks";
import { useSystemHealth } from "@/features/health";
import { ChangePasswordModal } from "@/features/auth/components/ChangePasswordModal";
import { NotificationBellDropdown } from "@/features/notifications";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar";
import { LanguageToggle } from "@/shared/components/common/LanguageToggle";
import { useTranslation } from "@/shared/i18n";

interface AdminHeaderProps {
  onToggleMobileSidebar?: () => void;
}

export function AdminHeader({ onToggleMobileSidebar }: AdminHeaderProps) {
  const { t, tr } = useTranslation();
  const location = useLocation();
  const logoutMutation = useLogoutMutation();
  const { data: meUser } = useGetMeQuery();
  const storeUser = useAuthStore((state) => state.user);
  const currentUser = meUser || storeUser;
  const { dbQuery, rabbitMqQuery, rustFsQuery, aiQuery } = useSystemHealth({
    refetchInterval: 30000,
  });

  const isServiceDown = (q: {
    data?: { alive?: boolean; status?: string };
    isLoading: boolean;
    isError: boolean;
  }) => !q.isLoading && (q.isError || !q.data?.alive || q.data?.status !== "ok");

  const isBackendUnreachable =
    !dbQuery.isLoading &&
    !rabbitMqQuery.isLoading &&
    !rustFsQuery.isLoading &&
    !aiQuery.isLoading &&
    dbQuery.isError &&
    rabbitMqQuery.isError &&
    rustFsQuery.isError &&
    aiQuery.isError;

  const hasAiWorkerIssue =
    !aiQuery.isLoading &&
    (isServiceDown(aiQuery) ||
      (aiQuery.data?.workers ?? []).some(
        (w) => !w.alive || !w.http_alive || w.status !== "online"
      ));

  const hasSystemIssue =
    isBackendUnreachable ||
    isServiceDown(dbQuery) ||
    isServiceDown(rabbitMqQuery) ||
    isServiceDown(rustFsQuery) ||
    hasAiWorkerIssue;

  const isCheckingHealth =
    !hasSystemIssue &&
    (dbQuery.isLoading ||
      rabbitMqQuery.isLoading ||
      rustFsQuery.isLoading ||
      aiQuery.isLoading);

  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      document.documentElement.classList.contains("dark") ||
      (!("theme" in localStorage) &&
        window.matchMedia("(prefers-color-scheme: dark)").matches)
    );
  });
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      localStorage.setItem("theme", next ? "dark" : "light");
      return next;
    });
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === "/admin" || path === "/admin/dashboard") return t("nav.systemOverview");
    if (path.startsWith("/admin/tickets")) return t("nav.adminTickets");
    if (path.startsWith("/admin/revisions")) return tr("Yêu cầu xét duyệt", "Requests");
    if (path.startsWith("/admin/users")) return t("nav.users");
    if (path.startsWith("/admin/roles")) return t("nav.roles");
    if (path.startsWith("/admin/workspaces") || path.startsWith("/admin/meetings")) return t("nav.workspaces");
    if (path.startsWith("/admin/voice-models")) return t("voiceProfiles.title");
    if (path.startsWith("/admin/audio-pipeline")) return t("nav.audioPipeline");
    if (path.startsWith("/admin/logs")) return t("nav.logs");
    if (path.startsWith("/admin/email-logs")) return tr("Nhật ký Email", "Email Logs");
    if (path.startsWith("/admin/settings")) return t("nav.systemSettings");
    if (path.startsWith("/admin/notifications")) return tr("Thông báo", "Notifications");
    return t("nav.adminConsole");
  };

  const displayName = currentUser?.fullName || currentUser?.email || tr("Quản trị viên", "Admin");
  const initials = currentUser?.fullName
    ? currentUser.fullName
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .slice(-2)
        .join("")
        .toUpperCase()
    : "SA";

  return (
    <>
      <header className="sticky top-0 z-30 w-full border-b border-border/80 bg-background/95 backdrop-blur-md">
        <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left: Mobile Toggle & Page Title Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleMobileSidebar}
              className="lg:hidden size-9 shrink-0 rounded-xl text-muted-foreground hover:bg-muted"
            >
              <Menu className="size-5" />
            </Button>

            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary border border-primary/20 hover:bg-primary/15 transition-colors shrink-0"
              >
                <ShieldCheck className="size-3.5" />
                <span>{t("nav.adminConsole")}</span>
              </Link>
              <ChevronRight className="hidden sm:block size-4 text-muted-foreground/50 shrink-0" />
              <h1 className="text-sm sm:text-base font-bold tracking-tight text-foreground truncate">
                {getPageTitle()}
              </h1>
            </div>
          </div>

          {/* Right: Actions & User Menu */}
          <div className="ml-auto flex items-center gap-2 sm:gap-3 shrink-0">
            {/* System Status Pill */}
            <div
              className={`hidden md:inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                isBackendUnreachable || hasSystemIssue
                  ? "border-destructive/30 bg-destructive/10 text-destructive"
                  : isCheckingHealth
                  ? "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  : "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              <span
                className={`size-2 rounded-full animate-pulse ${
                  isBackendUnreachable || hasSystemIssue
                    ? "bg-destructive"
                    : isCheckingHealth
                    ? "bg-amber-500"
                    : "bg-emerald-500"
                }`}
              />
              <span>
                {isBackendUnreachable
                  ? tr("Mất kết nối máy chủ BE", "Backend Unreachable")
                  : hasSystemIssue
                  ? tr("Hệ thống có vấn đề", "System Issues")
                  : isCheckingHealth
                  ? tr("Đang kiểm tra hệ thống...", "Checking system...")
                  : t("common.systemNormal")}
              </span>
            </div>

            <div className="hidden md:block h-5 w-px bg-border/80 mx-0.5" />

            {/* Language Toggle next to Dark/Light mode button */}
            <LanguageToggle />

            {/* Dark / Light Toggle */}
            <div className="flex items-center border border-border/50 rounded-full p-0.5 bg-muted/20">
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="size-8 rounded-full text-muted-foreground hover:bg-background shadow-sm hover:text-foreground transition-all"
                title={isDark ? t("theme.switchToLight") : t("theme.switchToDark")}
              >
                {isDark ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4" />}
              </Button>
            </div>

            {/* Notifications Dropdown */}
            <NotificationBellDropdown />

            <div className="hidden sm:block h-5 w-px bg-border/80 mx-0.5" />

            {/* Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2.5 rounded-full p-1 pl-2.5 hover:bg-muted transition-colors">
                  <div className="hidden md:block text-right">
                    <div className="text-xs font-bold text-foreground leading-none">{displayName}</div>
                    <div className="text-[9px] font-bold text-primary uppercase tracking-wider mt-0.5">
                      {tr("QUẢN TRỊ VIÊN", "ADMIN")}
                    </div>
                  </div>
                  <Avatar className="size-8 ring-2 ring-primary/20">
                    <AvatarImage src={currentUser?.profilePicture} alt={displayName} />
                    <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 mt-1 shadow-xl border-border">
                <DropdownMenuLabel className="font-normal p-3">
                  <div className="flex flex-col space-y-1">
                    <p className="text-xs font-bold leading-none text-foreground">{displayName}</p>
                    <p className="text-[11px] leading-none text-muted-foreground truncate">
                      {currentUser?.email}
                    </p>
                    <div className="pt-1">
                      <span className="inline-flex rounded bg-primary/10 px-1.5 py-0.5 text-[9px] font-extrabold text-primary border border-primary/20 uppercase">
                        {tr("Quản trị viên", "Admin")}
                      </span>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="cursor-pointer text-xs flex items-center">
                    <Settings className="mr-2 size-3.5 text-muted-foreground" />
                    {tr("Hồ sơ cá nhân", "My Profile")}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setIsChangePasswordOpen(true)}
                  className="cursor-pointer text-xs flex items-center"
                >
                  <KeyRound className="mr-2 size-3.5 text-muted-foreground" />
                  {tr("Đổi mật khẩu", "Change Password")}
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/admin/settings" className="cursor-pointer text-xs flex items-center">
                    <ShieldCheck className="mr-2 size-3.5 text-muted-foreground" />
                    {tr("Cấu hình quản trị", "Admin Settings")}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => logoutMutation.mutate()}
                  className="cursor-pointer text-xs text-destructive focus:bg-destructive/10 focus:text-destructive flex items-center"
                >
                  <LogOut className="mr-2 size-3.5" />
                  {tr("Đăng xuất", "Log out")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Change Password Modal */}
      <ChangePasswordModal
        open={isChangePasswordOpen}
        onOpenChange={setIsChangePasswordOpen}
      />
    </>
  );
}
