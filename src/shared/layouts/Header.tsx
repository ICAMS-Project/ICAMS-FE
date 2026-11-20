import { Link } from "react-router-dom";
import {
  HelpCircle,
  User,
  LogOut,
  Settings,
  Mic,
  Sun,
  Moon,
  KeyRound,
  Menu,
  Search,
  X,
} from "lucide-react";
import { useAuthStore } from "@/features/auth/store";
import { useLogoutMutation, useGetMeQuery } from "@/features/auth/hooks";
import { ChangePasswordModal } from "@/features/auth/components/ChangePasswordModal";
import { NotificationBellDropdown } from "@/features/notifications";
import { GlobalTranscriptSearchBar } from "@/features/workspaces/components/GlobalTranscriptSearchBar";
import { useState, useEffect } from "react";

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
import { isSystemAdmin, getRoleDisplayName } from "@/shared/utils/role";

interface HeaderProps {
  onOpenGuide?: () => void;
  onToggleMobileSidebar?: () => void;
}

const Header = ({ onOpenGuide, onToggleMobileSidebar }: HeaderProps) => {
  const { t, tr, isEnglish } = useTranslation();
  const logoutMutation = useLogoutMutation();
  const { data: meUser } = useGetMeQuery();
  const storeUser = useAuthStore((state) => state.user);
  const currentUser = meUser || storeUser;

  const role = useAuthStore((state) => state.role);
  const roleName = getRoleDisplayName(currentUser?.role || role || "customer", isEnglish);

  const isAdmin = isSystemAdmin(currentUser?.role || role);

  const displayName = currentUser?.fullName || currentUser?.email || tr("Người dùng", "User");
  const initials = currentUser?.fullName
    ? currentUser.fullName
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .slice(-2)
        .join("")
        .toUpperCase()
    : currentUser?.email
      ? currentUser.email.charAt(0).toUpperCase()
      : "U";

  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      document.documentElement.classList.contains("dark") ||
      (!("theme" in localStorage) &&
        window.matchMedia("(prefers-color-scheme: dark)").matches)
    );
  });
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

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

  return (
    <header className="sticky top-0 z-40 w-full bg-background/95 backdrop-blur-md border-b border-border/50">
      <div className="flex h-16 items-center justify-between px-3 sm:px-6 lg:px-8 gap-2">
        
        {/* Left: Mobile Menu Toggle & Desktop Search Bar */}
        <div className="flex flex-1 items-center gap-2 sm:gap-4 min-w-0">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onToggleMobileSidebar}
            className="lg:hidden size-9 shrink-0 rounded-xl text-muted-foreground hover:bg-muted cursor-pointer"
            aria-label={tr("Mở menu điều hướng", "Open navigation menu")}
          >
            <Menu className="size-5" />
          </Button>

          <div className="relative w-full max-w-3xl hidden md:block">
            <GlobalTranscriptSearchBar />
          </div>
        </div>

        {/* Right: Actions & Profile */}
        <div className="ml-auto flex items-center gap-1.5 sm:gap-3 shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setIsMobileSearchOpen((prev) => !prev)}
            className="md:hidden size-8.5 rounded-full text-muted-foreground hover:bg-muted cursor-pointer"
            aria-label={tr("Tìm kiếm", "Search")}
          >
            {isMobileSearchOpen ? <X className="size-4.5" /> : <Search className="size-4.5" />}
          </Button>

          {/* Language Toggle next to Dark/Light mode button */}
          <LanguageToggle />

          <div className="flex items-center border border-border/50 rounded-full p-0.5 bg-muted/20">
             <Button 
                variant="ghost" 
                size="icon" 
                onClick={toggleTheme}
                className="size-8 rounded-full text-muted-foreground hover:bg-background shadow-sm hover:text-foreground transition-all"
                title={isDark ? t("theme.switchToLight") : t("theme.switchToDark")}
             >
                {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
             </Button>
          </div>

          <NotificationBellDropdown />

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onOpenGuide}
            title={tr("Hướng dẫn sử dụng", "User Guide")}
            aria-label={tr("Hướng dẫn sử dụng", "User Guide")}
            className="size-9 rounded-full text-muted-foreground hover:bg-muted cursor-pointer"
          >
            <HelpCircle className="size-5" />
          </Button>

          <div className="h-5 w-px bg-border mx-1 hidden sm:block" />

          {/* User Profile */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-10 rounded-full p-1 sm:pr-3 gap-3">
                <div className="hidden text-right md:block">
                  <p className="text-sm font-semibold text-foreground leading-none mb-1 max-w-[150px] truncate">
                    {displayName}
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    {roleName}
                  </p>
                </div>
                <Avatar className="size-8 ring-2 ring-background">
                  <AvatarImage src="" alt={displayName} />
                  <AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs">
                    {initials}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" sideOffset={10} className="w-60 rounded-2xl p-2">
              <DropdownMenuLabel className="px-3 py-2">
                <p className="text-sm font-semibold truncate">{displayName}</p>
                <p className="mt-0.5 text-xs text-muted-foreground truncate">
                  {currentUser?.email || roleName}
                </p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild className="rounded-xl">
                <Link to="/profile"><User className="mr-2 size-4" />{t("auth.profile")}</Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setIsChangePasswordOpen(true)}
                className="rounded-xl cursor-pointer"
              >
                <KeyRound className="mr-2 size-4" />{t("auth.changePassword")}
              </DropdownMenuItem>
              {!isAdmin && (
                <DropdownMenuItem asChild className="rounded-xl">
                  <Link to="/voice-samples"><Mic className="mr-2 size-4" />{t("nav.voiceProfiles")}</Link>
                </DropdownMenuItem>
              )}
              {isAdmin && (
                <DropdownMenuItem asChild className="rounded-xl">
                  <Link to="/admin"><Settings className="mr-2 size-4" />{t("nav.systemOverview")}</Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={logoutMutation.isPending}
                onClick={() => logoutMutation.mutate()}
                className="rounded-xl text-destructive focus:bg-destructive/10 focus:text-destructive"
              >
                <LogOut className="mr-2 size-4" />
                {logoutMutation.isPending ? t("auth.loggingOut") : t("auth.logout")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Change Password Modal */}
          <ChangePasswordModal
            open={isChangePasswordOpen}
            onOpenChange={setIsChangePasswordOpen}
          />
        </div>
      </div>

      {/* Mobile Search Bar */}
      {isMobileSearchOpen && (
        <div className="md:hidden border-t border-border/50 px-3 py-2.5 bg-background">
          <GlobalTranscriptSearchBar />
        </div>
      )}
    </header>
  );
};

export default Header;