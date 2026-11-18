import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  FolderOpen,
  Mic,
  Activity,
  Settings,
  LogOut,
  ShieldCheck,
  Cpu,
  Headphones,
  Inbox,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/features/auth/store";
import { useLogoutMutation, useGetMeQuery } from "@/features/auth/hooks";
import { useRequestRevisions } from "@/features/request-revisions/hooks";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar";
import { useTranslation } from "@/shared/i18n";

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

interface AdminSidebarProps {
  onCloseMobile?: () => void;
}

export function AdminSidebar({ onCloseMobile }: AdminSidebarProps) {
  const { t, tr } = useTranslation();
  const location = useLocation();
  const logoutMutation = useLogoutMutation();
  const { data: meUser } = useGetMeQuery();
  const storeUser = useAuthStore((state) => state.user);
  const currentUser = meUser || storeUser;
  const { data: revisions = [] } = useRequestRevisions();
  const pendingRequestsCount = revisions.filter((r) => {
    const status = (r.status || "").trim().toLowerCase();
    return ![
      "approved",
      "rejected",
      "yes",
      "no",
      "completed",
      "cancelled",
      "canceled",
    ].includes(status);
  }).length;

  const adminNavSections: NavSection[] = [
    {
      title: t("nav.systemAndOperation"),
      items: [
        { name: t("nav.systemOverview"), href: "/admin", icon: LayoutDashboard },
        { name: t("nav.adminTickets"), href: "/admin/tickets", icon: Headphones, badge: t("common.live") },
        {
          name: tr("Yêu cầu xét duyệt", "Requests"),
          href: "/admin/revisions",
          icon: Inbox,
          badge: pendingRequestsCount > 0 ? String(pendingRequestsCount) : undefined,
        },
        { name: t("nav.users"), href: "/admin/users", icon: Users },
        { name: t("nav.roles"), href: "/admin/roles", icon: ShieldCheck },
        { name: t("nav.workspaces"), href: "/admin/workspaces", icon: FolderOpen },
      ],
    },
    {
      title: t("nav.aiAndAudioServices"),
      items: [
        { name: t("voiceProfiles.title"), href: "/admin/voice-models", icon: Mic },
        { name: t("nav.audioPipeline"), href: "/admin/audio-pipeline", icon: Cpu },
      ],
    },
    {
      title: t("nav.securityAndMonitoring"),
      items: [
        { name: t("nav.logs"), href: "/admin/logs", icon: Activity, badge: t("common.live") },
        { name: t("nav.systemSettings"), href: "/admin/settings", icon: Settings },
      ],
    },
  ];

  const isActive = (href: string) => {
    if (href === "/admin") {
      return location.pathname === "/admin";
    }
    return location.pathname.startsWith(href);
  };

  const displayName = currentUser?.fullName || currentUser?.email || t("auth.systemAdmin");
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
    <aside className="flex h-screen w-[280px] flex-col border-r border-border bg-card text-card-foreground px-4 py-5 justify-between select-none">
      <div className="flex flex-col flex-1 overflow-y-auto no-scrollbar">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-2 mb-6">
          <Link
            to="/admin"
            onClick={onCloseMobile}
            className="flex items-center gap-3 group transition-transform hover:scale-[1.01]"
          >
            <div className="relative flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-extrabold shadow-sm">
              <ShieldCheck className="size-5" />
              <span className="absolute -bottom-1 -right-1 size-3 rounded-full bg-emerald-500 border-2 border-card" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-base font-bold tracking-tight text-foreground">ICAMS</h2>
                <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary border border-primary/20">
                  ADMIN
                </span>
              </div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t("nav.adminConsole")}
              </p>
            </div>
          </Link>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 space-y-6 px-1">
          {adminNavSections.map((section) => (
            <div key={section.title} className="space-y-1.5">
              <h3 className="px-2 text-[10px] font-bold tracking-wider text-muted-foreground/80 uppercase">
                {section.title}
              </h3>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const active = isActive(item.href);
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      to={item.href}
                      onClick={onCloseMobile}
                      className={cn(
                        "group flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all duration-200",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={cn(
                            "size-4 shrink-0 transition-transform duration-200 group-hover:scale-110",
                            active
                              ? "text-primary"
                              : "text-muted-foreground group-hover:text-foreground"
                          )}
                        />
                        <span className="truncate">{item.name}</span>
                      </div>

                      {item.badge && (
                        <span
                          className={cn(
                            "shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] font-bold uppercase leading-none",
                            active
                              ? "bg-primary text-primary-foreground"
                              : "bg-primary/10 text-primary border border-primary/20"
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Section: User Card & Logout */}
      <div className="mt-4 pt-4 border-t border-border space-y-3">
        {/* Current Admin User Info */}
        <div className="flex items-center gap-3 px-1.5 py-1">
          <Avatar className="size-9 border-2 border-primary/20">
            <AvatarImage src={currentUser?.profilePicture} alt={displayName} />
            <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-foreground truncate">{displayName}</p>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-primary uppercase tracking-wider">
              {t("auth.systemAdmin")}
            </span>
          </div>
        </div>

        {/* Logout Button */}
        <button
          onClick={() => logoutMutation.mutate()}
          disabled={logoutMutation.isPending}
          className="group flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive transition-all duration-200 hover:bg-destructive/15 active:scale-[0.98]"
        >
          <LogOut className="size-3.5 shrink-0 transition-transform group-hover:-translate-x-0.5" />
          <span>{t("nav.adminLogout")}</span>
        </button>
      </div>
    </aside>
  );
}
