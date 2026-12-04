import { IcamsLogo } from "@/shared/components/IcamsLogo";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FolderOpen,
  Mic,
  History,
  Settings,
  LogOut,
  Headphones,
  FileEdit,
  Video,
  Trash2,
  Repeat,
  Bot,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLogoutMutation } from "@/features/auth/hooks/useAuthMutation";
import { useGetMeQuery } from "@/features/auth/hooks";
import { useAuthStore } from "@/features/auth/store";
import { isCustomer } from "@/shared/utils/role";
import { useTranslation } from "@/shared/i18n";

interface SidebarProps {
  onCloseMobile?: () => void;
}

export function Sidebar({ onCloseMobile }: SidebarProps = {}) {
  const { t, tr } = useTranslation();
  const location = useLocation();
  const { data: meUser } = useGetMeQuery();
  const storeUser = useAuthStore((state) => state.user);
  const storeRole = useAuthStore((state) => state.role);
  const currentUser = meUser || storeUser;
  const userRole = currentUser?.role || storeRole;
  const isCustomerUser = isCustomer(userRole);

  const navigation = [
    { name: t("nav.dashboard"), href: "/dashboard", icon: LayoutDashboard },
    { name: t("nav.workspaces"), href: "/workspaces", icon: FolderOpen },
    { name: tr("Thông tin cuộc họp được mời", "Invited Meeting Information"), href: "/invited-meetings", icon: Video },
    { name: tr("Lịch họp định kỳ", "Recurring Meetings"), href: "/recurring-meetings", icon: Repeat },
    { name: tr("Trợ lý AI Cuộc họp", "AI Meeting Assistant"), href: "/rag-chat", icon: Bot },
    { name: t("nav.revisions"), href: "/revisions", icon: FileEdit },
    { name: t("nav.voiceProfiles"), href: "/voice-samples", icon: Mic },
    ...(!isCustomerUser ? [{ name: t("nav.history"), href: "/history", icon: History }] : []),
    { name: t("nav.tickets"), href: "/tickets", icon: Headphones },
    { name: t("nav.settings"), href: "/profile", icon: Settings },
    { name: tr("Thùng rác", "Trash"), href: "/voice-samples/trash", icon: Trash2 },
  ];

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return location.pathname === "/dashboard";
    }
    if (href === "/voice-samples") {
      return (
        location.pathname === "/voice-samples" ||
        location.pathname.startsWith("/voice-samples/upload")
      );
    }
    if (href === "/voice-samples/trash") {
      return (
        location.pathname.startsWith("/voice-samples/trash") ||
        location.pathname.startsWith("/meeting-information/trash")
      );
    }
    return location.pathname.startsWith(href);
  };

  const logoutMutation = useLogoutMutation();

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <div className="flex h-full w-[260px] flex-col border-r border-border bg-background px-4 py-6 justify-between overflow-y-auto">
      <div>
      <div className="flex items-center gap-3 px-2 mb-8">
        <IcamsLogo className="size-9 shrink-0" />
        <div>
          <h2 className="text-lg font-bold leading-tight tracking-tight text-foreground">ICAMS</h2>
          <p className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground">
            {t("nav.meetingWorkspace")}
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
              data-tour-id={item.href}
              onClick={onCloseMobile}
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
              <span className="flex-1 truncate">{item.name}</span>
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
          {logoutMutation.isPending ? t("auth.loggingOut") : t("auth.logout")}
        </button>
      </div>
    </div>
  );
}
