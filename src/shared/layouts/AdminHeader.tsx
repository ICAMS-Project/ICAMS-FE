import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Search,
  LogOut,
  Settings,
  Sun,
  Moon,
  KeyRound,
  ShieldCheck,
  Menu,
} from "lucide-react";
import { useAuthStore } from "@/features/auth/store";
import { useLogoutMutation, useGetMeQuery } from "@/features/auth/hooks";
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
    if (path === "/admin") return t("nav.systemOverview");
    if (path.startsWith("/admin/users")) return t("nav.users");
    if (path.startsWith("/admin/roles")) return t("nav.roles");
    if (path.startsWith("/admin/workspaces")) return t("nav.workspaces");
    if (path.startsWith("/admin/voice-models")) return t("voiceProfiles.title");
    if (path.startsWith("/admin/audio-pipeline")) return t("nav.audioPipeline");
    if (path.startsWith("/admin/logs")) return t("nav.logs");
    if (path.startsWith("/admin/settings")) return t("nav.systemSettings");
    return t("nav.adminConsole");
  };

  const displayName = currentUser?.fullName || currentUser?.email || "System Admin";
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
        <div className="flex h-16 items-center justify-between px-4 sm:px-6">
          {/* Left: Mobile Toggle & Page Title */}
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleMobileSidebar}
              className="lg:hidden size-9 rounded-xl text-muted-foreground hover:bg-muted"
            >
              <Menu className="size-5" />
            </Button>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-muted-foreground">{t("nav.adminConsole")}</span>
                <span className="text-muted-foreground/40">/</span>
                <h1 className="text-sm sm:text-base font-bold text-foreground">
                  {getPageTitle()}
                </h1>
              </div>
            </div>
          </div>

          {/* Center: Search Bar */}
          <div className="hidden md:flex flex-1 max-w-md mx-6">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                type="text"
                placeholder={tr("Tìm kiếm người dùng, nhật ký, phiên họp...", "Search users, logs, meetings...")}
                className="h-9 w-full rounded-full border border-input bg-muted/40 pl-9 pr-12 text-xs outline-none transition-all focus:border-primary focus:bg-background focus:ring-1 focus:ring-ring"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
                ⌘K
              </span>
            </div>
          </div>

          {/* Right: Actions & User Menu */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* System Status Pill */}
            <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-[11px] font-semibold text-foreground">
              <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{t("common.systemNormal")}</span>
            </div>

            {/* Language Toggle next to Dark/Light mode button */}
            <LanguageToggle />

            {/* Dark / Light Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="size-9 rounded-full text-muted-foreground hover:bg-muted"
              title={isDark ? t("theme.switchToLight") : t("theme.switchToDark")}
            >
              {isDark ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4" />}
            </Button>

            {/* Notifications Dropdown */}
            <NotificationBellDropdown />

            {/* Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-full p-1 pl-2 hover:bg-muted transition-colors">
                  <div className="hidden md:block text-right">
                    <div className="text-xs font-bold text-foreground leading-none">{displayName}</div>
                    <div className="text-[9px] font-bold text-primary uppercase tracking-wider mt-0.5">
                      SYSTEM ADMIN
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
                      <span className="inline-flex rounded bg-primary/10 px-1.5 py-0.5 text-[9px] font-extrabold text-primary border border-primary/20">
                        SYSTEM ADMINISTRATOR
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
