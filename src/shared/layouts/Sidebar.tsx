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
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLogoutMutation } from "@/features/auth/hooks/useAuthMutation";
import { useGetMeQuery } from "@/features/auth/hooks";
import { useAuthStore } from "@/features/auth/store";
import { useRequestRevisions } from "@/features/request-revisions/hooks";
import { getUserPendingRevisionCount } from "@/features/request-revisions/utils/revisionBadge";
import { useMyWorkspaces } from "@/features/workspaces/hooks";
import { useMeetingInformation } from "@/features/meeting-information/hooks";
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
  const { data: revisions = [] } = useRequestRevisions();
  const { data: myWorkspaces = [] } = useMyWorkspaces();
  const { data: allMeetings = [] } = useMeetingInformation();
  const pendingRevisionsCount = getUserPendingRevisionCount(
    revisions,
    currentUser,
    Array.isArray(myWorkspaces) ? myWorkspaces : [],
    Array.isArray(allMeetings) ? allMeetings : []
  );

  const navigation = [
    { name: t("nav.dashboard"), href: "/dashboard", icon: LayoutDashboard },
    { name: t("nav.workspaces"), href: "/workspaces", icon: FolderOpen },
    { name: tr("Thông tin cuộc họp được mời", "Invited Meeting Information"), href: "/invited-meetings", icon: Video },
    {
      name: t("nav.revisions"),
      href: "/revisions",
      icon: FileEdit,
      badge: pendingRevisionsCount > 0 ? String(pendingRevisionsCount) : undefined,
    },
    { name: t("nav.voiceProfiles"), href: "/voice-samples", icon: Mic },
    ...(!isCustomerUser ? [{ name: t("nav.history"), href: "/history", icon: History }] : []),
    { name: t("nav.tickets"), href: "/tickets", icon: Headphones },
    { name: t("nav.settings"), href: "/profile", icon: Settings },
  ];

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
    <div className="flex h-full w-[260px] flex-col border-r border-border bg-background px-4 py-6 justify-between overflow-y-auto">
      <div>
      <div className="flex items-center gap-3 px-2 mb-8">
        <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold shadow-sm">
          IC
        </div>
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
              {"badge" in item && item.badge && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-bold bg-primary text-primary-foreground">
                  {item.badge}
                </span>
              )}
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
