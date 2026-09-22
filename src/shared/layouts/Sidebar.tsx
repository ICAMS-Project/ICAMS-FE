import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FolderOpen,
  CalendarDays,
  Users,
  Mic,
  History,
  Settings,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLogoutMutation } from "@/features/auth/hooks/useAuthMutation";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Workspaces", href: "/workspaces", icon: FolderOpen },
  { name: "Meetings", href: "/audio-uploads", icon: CalendarDays },
  { name: "Participants", href: "/speakers", icon: Users },
  { name: "Voice Profiles", href: "/voice-samples", icon: Mic },
  { name: "History", href: "/history", icon: History },
  { name: "Organization / Settings", href: "/admin", icon: Settings },
];

export function Sidebar() {
  const location = useLocation();

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return location.pathname === "/dashboard";
    }
    return location.pathname.startsWith(href);
  };

  const logoutMutation = useLogoutMutation();

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <div className="flex h-screen w-[260px] flex-col border-r border-border bg-background px-4 py-6 justify-between">
      <div>
      <div className="flex items-center gap-3 px-2 mb-8">
        <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold shadow-sm">
          IC
        </div>
        <div>
          <h2 className="text-lg font-bold leading-tight tracking-tight text-foreground">ICAMS</h2>
          <p className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground">
            Meeting Workspace
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1">
        {navigation.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon
                className={cn(
                  "size-5 shrink-0 transition-colors",
                  active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                )}
              />
              {item.name}
            </Link>
              );
            })}
          </nav>
      </div>

      {/* Bottom Section: Logout */}
      <div className="mt-auto pt-4 border-t border-border">
        <button
          onClick={handleLogout}
          disabled={logoutMutation.isPending}
          className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-destructive transition-all duration-200 hover:bg-destructive/10"
        >
          <LogOut className="size-5 shrink-0" />
          Đăng xuất
        </button>
      </div>
    </div>
  );
}
