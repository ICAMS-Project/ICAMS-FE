import { Link } from "react-router-dom";
import {
  Bell,
  HelpCircle,
  Search,
  User,
  LogOut,
  Settings,
  CalendarDays,
  Mic,
  FileText,
  Sun,
  Moon
} from "lucide-react";
import { useAuthStore } from "@/features/auth/store";
import { useLogoutMutation } from "@/features/auth/hooks/useAuthMutation";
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
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/shared/components/ui/avatar";

const Header = () => {
  const logoutMutation = useLogoutMutation();
  const role = useAuthStore((state) => state.role);
  const isAdmin = role === "Admin";

  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    // Check initial theme from localStorage or system preference
    const isDarkMode = document.documentElement.classList.contains("dark") || 
      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
    
    setIsDark(isDarkMode);
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    }
  }, []);

  const toggleTheme = () => {
    setIsDark(!isDark);
    if (isDark) {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    } else {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-background border-b border-border/50">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Left: Search Bar */}
        <div className="flex flex-1 items-center gap-4">
          <div className="relative w-full max-w-2xl hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Tìm kiếm cuộc họp, trích đoạn transcript hoặc hồ sơ..."
              className="h-10 w-full rounded-full border border-border bg-muted/40 pl-10 pr-4 text-sm outline-none transition-colors focus:border-primary focus:bg-background"
            />
          </div>
        </div>

        {/* Right: Actions & Profile */}
        <div className="ml-auto flex items-center gap-4">
          <div className="flex items-center border border-border/50 rounded-full p-0.5 bg-muted/20">
             <Button 
                variant="ghost" 
                size="icon" 
                onClick={toggleTheme}
                className="size-8 rounded-full text-muted-foreground hover:bg-background shadow-sm hover:text-foreground transition-all"
             >
                {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
             </Button>
          </div>

          <Button variant="ghost" size="icon" className="relative size-9 rounded-full text-muted-foreground hover:bg-muted">
            <Bell className="size-5" />
            <span className="absolute right-2 top-2 size-1.5 rounded-full bg-red-500 ring-2 ring-background"></span>
          </Button>

          <Button variant="ghost" size="icon" className="size-9 rounded-full text-muted-foreground hover:bg-muted">
            <HelpCircle className="size-5" />
          </Button>

          <div className="h-5 w-px bg-border mx-1 hidden sm:block" />

          {/* User Profile */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-10 rounded-full p-1 sm:pr-3 gap-3">
                <div className="hidden text-right md:block">
                  <p className="text-sm font-semibold text-foreground leading-none mb-1">
                    Alex Nguyễn
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    MEETING MANAGER
                  </p>
                </div>
                <Avatar className="size-8 ring-2 ring-background">
                  <AvatarImage src="" alt="Avatar" />
                  <AvatarFallback className="bg-primary/10 text-primary">
                    <User className="size-4" />
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" sideOffset={10} className="w-60 rounded-2xl p-2">
              <DropdownMenuLabel className="px-3 py-2">
                <p className="text-sm font-semibold">Tài khoản</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{role}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild className="rounded-xl">
                <Link to="/profile"><User className="mr-2 size-4" />Hồ sơ cá nhân</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="rounded-xl">
                <Link to="/meetings"><CalendarDays className="mr-2 size-4" />Cuộc họp của tôi</Link>
              </DropdownMenuItem>
              {!isAdmin && (
                <DropdownMenuItem asChild className="rounded-xl">
                  <Link to="/voice-profile"><Mic className="mr-2 size-4" />Hồ sơ giọng nói</Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem asChild className="rounded-xl">
                <Link to="/minutes"><FileText className="mr-2 size-4" />Biên bản cuộc họp</Link>
              </DropdownMenuItem>
              {isAdmin && (
                <DropdownMenuItem asChild className="rounded-xl">
                  <Link to="/admin"><Settings className="mr-2 size-4" />Quản trị hệ thống</Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={logoutMutation.isPending}
                onClick={() => logoutMutation.mutate()}
                className="rounded-xl text-destructive focus:bg-destructive/10 focus:text-destructive"
              >
                <LogOut className="mr-2 size-4" />
                {logoutMutation.isPending ? "Đang đăng xuất..." : "Đăng xuất"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
};

export default Header;