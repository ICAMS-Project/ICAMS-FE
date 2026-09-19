import { Link, useLocation } from "react-router-dom";
import {
  CalendarDays,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  User,
  Users,
  Mic,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useAuthStore } from "@/features/auth/store";
import { useLogoutMutation } from "@/features/auth/hooks/useAuthMutation";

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

/* =========================================================
   NAVIGATION
========================================================= */

const navigation = [
  {
    name: "Trang chủ",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    name: "Cuộc họp",
    href: "/meetings",
    icon: CalendarDays,
  },
  {
    name: "Người tham gia",
    href: "/participants",
    icon: Users,
  },
  {
    name: "Biên bản",
    href: "/minutes",
    icon: FileText,
  },
];

const Header = () => {
  const location = useLocation();

  const logoutMutation = useLogoutMutation();

  const token = useAuthStore((state) => state.access_token);
  const role = useAuthStore((state) => state.role);

  const isLoggedIn = !!token && !!role;
  const isAdmin = role === "Admin";

  /* ================= THEME ================= */

  const toggleTheme = () => {
    document.documentElement.classList.toggle("dark");
  };

  /* ================= ACTIVE ROUTE ================= */

  const isActive = (href: string) => {
    if (href === "/") {
      return location.pathname === "/";
    }

    return location.pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-50 w-full">
      {/* =====================================================
          FLOATING HEADER
      ===================================================== */}

      <div className="mx-auto w-full max-w-[1500px] px-4 pt-4 sm:px-6 lg:px-8">
        <div
          className="
            relative
            flex h-16
            items-center
            justify-between
            rounded-full
            border border-border/60
            bg-background/80
            px-3
            shadow-sm
            backdrop-blur-xl
            transition-shadow
            hover:shadow-md
            sm:px-4
          "
        >
          {/* =================================================
              LEFT - NAVIGATION
          ================================================= */}

          <div className="flex shrink-0 items-center">
            {/* Desktop */}

            <nav className="hidden lg:flex">
              <div
                className="
                  flex items-center
                  gap-1
                  rounded-full
                  bg-muted/60
                  p-1
                "
              >
                {navigation.map((item) => {
                  const active = isActive(item.href);

                  return (
                    <Link
                      key={item.href}
                      to={item.href}
                      className={cn(
                        `
                          flex h-9
                          items-center
                          rounded-full
                          px-4
                          text-sm
                          font-medium
                          text-muted-foreground
                          transition-all
                          duration-200

                          hover:bg-background/80
                          hover:text-foreground
                        `,
                        active &&
                          `
                            bg-background
                            text-foreground
                            shadow-sm
                          `,
                      )}
                    >
                      {item.name}
                    </Link>
                  );
                })}
              </div>
            </nav>

            {/* Mobile menu */}

            <div className="lg:hidden">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-9 rounded-full"
                  >
                    <Menu className="size-5" />
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="start"
                  className="w-56 rounded-2xl p-2"
                >
                  {navigation.map((item) => {
                    const Icon = item.icon;

                    return (
                      <DropdownMenuItem
                        key={item.href}
                        asChild
                        className="rounded-xl"
                      >
                        <Link
                          to={item.href}
                          className="flex items-center gap-2"
                        >
                          <Icon className="size-4" />

                          {item.name}
                        </Link>
                      </DropdownMenuItem>
                    );
                  })}

                  {isAdmin && (
                    <>
                      <DropdownMenuSeparator />

                      <DropdownMenuItem
                        asChild
                        className="rounded-xl"
                      >
                        <Link to="/admin">
                          <Settings className="mr-2 size-4" />

                          Quản trị
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* =================================================
              CENTER - ICAMS LOGO
          ================================================= */}

          <div
            className="
              pointer-events-none
              absolute left-1/2
              -translate-x-1/2
            "
          >
            <Link
              to="/"
              className="
                pointer-events-auto
                flex items-center
                gap-2.5
                transition-opacity
                hover:opacity-70
              "
            >
              {/* Logo */}

              <div
                className="
                  flex size-9
                  items-center
                  justify-center
                  rounded-xl
                  bg-foreground
                  text-background
                "
              >
                <Mic className="size-[18px]" />
              </div>

              {/* Brand */}

              <div className="hidden sm:block">
                <p
                  className="
                    text-lg
                    font-bold
                    leading-none
                    tracking-[-0.03em]
                    text-foreground
                  "
                >
                  ICAMS
                </p>

                <p
                  className="
                    mt-1
                    hidden
                    text-[8px]
                    font-medium
                    uppercase
                    tracking-[0.18em]
                    text-muted-foreground
                    xl:block
                  "
                >
                  Meeting Workspace
                </p>
              </div>
            </Link>
          </div>

          {/* =================================================
              RIGHT
          ================================================= */}

          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            {/* Theme */}

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="
                relative
                size-9
                rounded-full
                text-muted-foreground
                hover:bg-muted
                hover:text-foreground
              "
            >
              <Sun
                className="
                  size-4
                  rotate-0
                  scale-100
                  transition-all
                  dark:-rotate-90
                  dark:scale-0
                "
              />

              <Moon
                className="
                  absolute
                  size-4
                  rotate-90
                  scale-0
                  transition-all
                  dark:rotate-0
                  dark:scale-100
                "
              />
            </Button>

            <div className="hidden h-5 w-px bg-border sm:block" />

            {/* =============================================
                NOT LOGGED IN
            ============================================= */}

            {!isLoggedIn ? (
              <div className="flex items-center gap-1">
                <Button
                  asChild
                  variant="ghost"
                  className="
                    hidden
                    h-9
                    rounded-full
                    px-4
                    text-xs
                    font-medium
                    sm:inline-flex
                  "
                >
                  <Link to="/register">
                    Đăng ký
                  </Link>
                </Button>

                <Button
                  asChild
                  className="
                    h-9
                    rounded-full
                    px-5
                    text-xs
                    font-semibold
                  "
                >
                  <Link to="/login">
                    Đăng nhập
                  </Link>
                </Button>
              </div>
            ) : (
              /* =============================================
                  USER
              ============================================= */

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="
                      h-10
                      rounded-full
                      p-1
                      sm:pr-3
                    "
                  >
                    <Avatar className="size-8">
                      <AvatarImage
                        src=""
                        alt="Avatar"
                      />

                      <AvatarFallback
                        className="
                          bg-muted
                          text-foreground
                        "
                      >
                        <User className="size-4" />
                      </AvatarFallback>
                    </Avatar>

                    <span
                      className="
                        hidden
                        max-w-[100px]
                        truncate
                        text-xs
                        font-medium
                        md:block
                      "
                    >
                      Tài khoản
                    </span>
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  sideOffset={10}
                  className="
                    w-60
                    rounded-2xl
                    p-2
                  "
                >
                  {/* USER INFO */}

                  <DropdownMenuLabel className="px-3 py-2">
                    <p className="text-sm font-semibold">
                      Tài khoản
                    </p>

                    <p
                      className="
                        mt-0.5
                        text-xs
                        font-normal
                        text-muted-foreground
                      "
                    >
                      {role}
                    </p>
                  </DropdownMenuLabel>

                  <DropdownMenuSeparator />

                  {/* PROFILE */}

                  <DropdownMenuItem
                    asChild
                    className="rounded-xl"
                  >
                    <Link to="/profile">
                      <User className="mr-2 size-4" />

                      Hồ sơ cá nhân
                    </Link>
                  </DropdownMenuItem>

                  {/* MEETINGS */}

                  <DropdownMenuItem
                    asChild
                    className="rounded-xl"
                  >
                    <Link to="/meetings">
                      <CalendarDays className="mr-2 size-4" />

                      Cuộc họp của tôi
                    </Link>
                  </DropdownMenuItem>

                  {/* VOICE PROFILE */}

                  {!isAdmin && (
                    <DropdownMenuItem
                      asChild
                      className="rounded-xl"
                    >
                      <Link to="/voice-profile">
                        <Mic className="mr-2 size-4" />

                        Hồ sơ giọng nói
                      </Link>
                    </DropdownMenuItem>
                  )}

                  {/* MINUTES */}

                  <DropdownMenuItem
                    asChild
                    className="rounded-xl"
                  >
                    <Link to="/minutes">
                      <FileText className="mr-2 size-4" />

                      Biên bản cuộc họp
                    </Link>
                  </DropdownMenuItem>

                  {/* ADMIN */}

                  {isAdmin && (
                    <DropdownMenuItem
                      asChild
                      className="rounded-xl"
                    >
                      <Link to="/admin">
                        <Settings className="mr-2 size-4" />

                        Quản trị hệ thống
                      </Link>
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuSeparator />

                  {/* LOGOUT */}

                  <DropdownMenuItem
                    disabled={logoutMutation.isPending}
                    onClick={() =>
                      logoutMutation.mutate()
                    }
                    className="
                      rounded-xl
                      text-destructive
                      focus:bg-destructive/10
                      focus:text-destructive
                    "
                  >
                    <LogOut className="mr-2 size-4" />

                    {logoutMutation.isPending
                      ? "Đang đăng xuất..."
                      : "Đăng xuất"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;