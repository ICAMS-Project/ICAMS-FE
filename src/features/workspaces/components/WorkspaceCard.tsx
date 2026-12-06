import  { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Workspace } from "../types";
import {
  Folder,
  FolderOpen,
  Users,
  ChevronRight,
  UserPlus,
  Clock,
  MoreVertical,
  Edit3,
  Power,
  ShieldCheck,
  Calendar,
  FileText,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Avatar, AvatarFallback } from "@/shared/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import {
  HoverCard,
  HoverCardTrigger,
  HoverCardContent,
} from "@/shared/components/ui/hover-card";
import { useTranslation } from "@/shared/i18n";
import { useAuthStore } from "@/features/auth/store";
import { isManager } from "@/shared/utils/role";

interface WorkspaceCardProps {
  workspace: Workspace;
  onAssignUser?: (workspace: Workspace) => void;
  onEdit?: (workspace: Workspace) => void;
  onToggleStatus?: (workspace: Workspace) => void;
  basePath?: string;
}

export function WorkspaceCard({
  workspace,
  onAssignUser,
  onEdit,
  onToggleStatus,
  basePath = "/workspaces",
}: WorkspaceCardProps) {
  const navigate = useNavigate();
  const { tr, isEnglish } = useTranslation();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const currentUserId = useAuthStore((s) => s.userId || s.user?.id);
  const currentUserEmail = useAuthStore((s) => s.user?.email);

  const users = workspace.workspaceUsers || [];
  const isCurrentUserWsManager = users.some((u) => {
    const matchesId =
      currentUserId &&
      (String(u.userId) === String(currentUserId) ||
        (u.user?.id && String(u.user.id) === String(currentUserId)));
    const matchesEmail =
      currentUserEmail &&
      u.user?.email &&
      u.user.email.trim().toLowerCase() === currentUserEmail.trim().toLowerCase();
    return Boolean((matchesId || matchesEmail) && isManager(u.workspaceRole));
  });
  const previewUsers = users.slice(0, 5);
  const remainingCount = users.length - previewUsers.length;
  const isCurrentlyActive = workspace.isActive === "active";

  const adminCount = users.filter(
    (u) =>
      u.workspaceRole === "Mana" ||
      u.workspaceRole === "admin" ||
      u.workspaceRole === "owner"
  ).length;
  const memberCount = users.filter((u) => u.workspaceRole === "member").length;

  const handleCardClick = () => {
    navigate(`${basePath}/${workspace.id}`);
  };

  const formattedDate = new Date(workspace.createdAt).toLocaleDateString(
    isEnglish ? "en-GB" : "vi-VN",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }
  );

  return (
    <HoverCard openDelay={120} closeDelay={180}>
      <HoverCardTrigger asChild>
        <div
          role="button"
          tabIndex={0}
          aria-label={tr(`Thư mục ${workspace.name}`, `Folder ${workspace.name}`)}
          onClick={handleCardClick}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleCardClick();
            }
          }}
          className="group relative flex flex-col items-center cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 p-1.5 rounded-2xl transition-transform duration-300 w-32 sm:w-36"
        >
          {/* ================= PURE FOLDER ICON (NO OUTER BOX) ================= */}
          <div className="relative flex items-center justify-center p-2 transition-transform duration-300 ease-out group-hover:-translate-y-2 group-hover:scale-105 active:scale-95">
            {/* Dropdown Menu (Top-Right, revealed on hover) */}
            {(onEdit || onToggleStatus || onAssignUser) && (
              <div
                className="absolute top-0 right-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => e.stopPropagation()}
              >
                <DropdownMenu
                  open={isDropdownOpen}
                  onOpenChange={setIsDropdownOpen}
                >
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      title={tr("Tùy chọn thư mục", "Folder options")}
                      className="size-7 rounded-full bg-card/90 hover:bg-card text-muted-foreground hover:text-foreground shadow-2xs border border-border/60"
                    >
                      <MoreVertical className="size-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-48 text-xs z-50 shadow-xl rounded-xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {onEdit && (
                      <DropdownMenuItem
                        onClick={() => {
                          setIsDropdownOpen(false);
                          onEdit(workspace);
                        }}
                        className="cursor-pointer"
                      >
                        <Edit3 className="mr-2 size-3.5" />
                        {tr("Chỉnh sửa thông tin", "Edit Information")}
                      </DropdownMenuItem>
                    )}
                    {onAssignUser && (
                      <DropdownMenuItem
                        onClick={() => {
                          setIsDropdownOpen(false);
                          onAssignUser(workspace);
                        }}
                        className="cursor-pointer"
                      >
                        <UserPlus className="mr-2 size-3.5" />
                        {tr("Gán thành viên", "Assign Member")}
                      </DropdownMenuItem>
                    )}
                    {onToggleStatus && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => {
                            setIsDropdownOpen(false);
                            onToggleStatus(workspace);
                          }}
                          className={`cursor-pointer ${
                            isCurrentlyActive
                              ? "text-destructive focus:text-destructive"
                              : "text-emerald-600 focus:text-emerald-600"
                          }`}
                        >
                          <Power className="mr-2 size-3.5" />
                          {isCurrentlyActive
                            ? tr("Tạm ngưng (Soft delete)", "Pause (Soft delete)")
                            : tr("Kích hoạt lại", "Reactivate")}
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}

            {/* Folder Icon - Dynamic State on Hover (Closed -> Open) */}
            <div className="relative flex items-center justify-center">
              {/* Default Closed Folder Icon */}
              <Folder
                className={`size-24 sm:size-28 block group-hover:hidden stroke-[1.5] transition-all duration-300 drop-shadow-xs ${
                  !isCurrentlyActive
                    ? "text-muted-foreground fill-muted/30"
                    : isCurrentUserWsManager
                    ? "text-indigo-500 dark:text-indigo-400 fill-indigo-500/12 dark:fill-indigo-400/18"
                    : "text-blue-500 dark:text-blue-400 fill-blue-500/10 dark:fill-blue-400/15"
                }`}
              />
              {/* Hover Open Folder Icon */}
              <FolderOpen
                className={`size-24 sm:size-28 hidden group-hover:block stroke-[1.5] drop-shadow-md animate-in fade-in zoom-in-90 duration-200 ${
                  !isCurrentlyActive
                    ? "text-muted-foreground fill-muted/30"
                    : isCurrentUserWsManager
                    ? "text-indigo-500 dark:text-indigo-400 fill-indigo-500/18 dark:fill-indigo-400/25"
                    : "text-blue-500 dark:text-blue-400 fill-blue-500/15 dark:fill-blue-400/20"
                }`}
              />
            </div>

            {/* Member count mini badge at bottom right of folder icon */}
            {users.length > 0 && (
              <div
                className="absolute -bottom-1 -right-1 z-10 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-card/95 border border-border/80 text-[10px] font-bold text-foreground shadow-2xs"
                title={tr(`${users.length} thành viên`, `${users.length} members`)}
              >
                <Users
                  className={`size-2.5 ${
                    isCurrentUserWsManager
                      ? "text-indigo-500 dark:text-indigo-400"
                      : "text-blue-500"
                  }`}
                />
                <span>{users.length}</span>
              </div>
            )}
          </div>

          {/* ================= FOLDER LABEL (BELOW THE FOLDER ICON) ================= */}
          <div className="mt-1.5 flex flex-col items-center max-w-[130px] sm:max-w-[145px] w-full text-center">
            <h3
              className="font-bold text-xs sm:text-sm text-foreground truncate w-full group-hover:text-primary transition-colors tracking-tight"
              title={workspace.name}
            >
              {workspace.name}
            </h3>
            <span className="text-[11px] text-muted-foreground truncate w-full mt-0.5 font-medium">
              {formattedDate}
            </span>
            {isCurrentUserWsManager && (
              <span
                className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25 px-2.5 py-0.5 text-[10px] font-semibold"
                title={tr("Bạn là Quản lý Workspace này", "You are WS Manager")}
              >
                <ShieldCheck className="size-3" />
                {tr("WS bạn quản lý", "Managed by You")}
              </span>
            )}
          </div>
        </div>
      </HoverCardTrigger>

      {/* ================= HOVER CARD: PRELIMINARY MEETING INFORMATION ================= */}
      <HoverCardContent
        side="top"
        align="center"
        sideOffset={12}
        className="w-80 sm:w-88 rounded-2xl border border-blue-200/80 dark:border-blue-800/80 bg-card/95 p-4 shadow-2xl backdrop-blur-md text-foreground"
      >
        {/* Header: Folder Icon, Name & Status */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-border/60">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              <FolderOpen className="size-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h4 className="font-extrabold text-sm text-foreground truncate">
                  {workspace.name}
                </h4>
                {isCurrentUserWsManager && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25 px-2 py-0.5 text-[9px] font-semibold shrink-0">
                    <ShieldCheck className="size-2.5" />
                    {tr("WS bạn quản lý", "Managed by You")}
                  </span>
                )}
              </div>
              <span className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                <Calendar className="size-3" />
                {tr("Khởi tạo:", "Created:")} {formattedDate}
              </span>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold border shrink-0 ${
              isCurrentlyActive
                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400"
                : "bg-muted text-muted-foreground border-border"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                isCurrentlyActive ? "bg-emerald-500 animate-pulse" : "bg-muted-foreground"
              }`}
            />
            {isCurrentlyActive ? tr("Hoạt động", "Active") : tr("Tạm dừng", "Paused")}
          </span>
        </div>

        {/* Meeting Information Section */}
        <div className="py-3 space-y-2.5">
          <div>
            <span className="text-[10px] font-semibold tracking-wider uppercase text-muted-foreground flex items-center gap-1">
              <FileText className="size-3 text-primary" />
              {tr("Thông tin cuộc họp & Không gian", "Workspace & Meeting Info")}
            </span>
            <p className="text-xs text-foreground/80 mt-1 line-clamp-3 leading-relaxed bg-muted/30 rounded-xl p-2 border border-border/50">
              {workspace.description ||
                tr(
                  "Thư mục lưu trữ các phiên họp, tài liệu và biên bản cuộc họp của tổ chức.",
                  "Folder storing meeting sessions, documents, and meeting minutes of the organization."
                )}
            </p>
          </div>

          {/* Quick Stats: Roles & Members */}
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="flex items-center gap-2 rounded-xl bg-background/80 px-2.5 py-1.5 border border-border/60">
              <ShieldCheck className="size-3.5 text-primary shrink-0" />
              <div>
                <span className="text-[10px] text-muted-foreground block">
                  {tr("Quản lí", "Managers")}
                </span>
                <strong className="text-foreground">
                  {adminCount} {tr("người", "users")}
                </strong>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-background/80 px-2.5 py-1.5 border border-border/60">
              <Users className="size-3.5 text-blue-500 shrink-0" />
              <div>
                <span className="text-[10px] text-muted-foreground block">
                  {tr("Thành viên", "Members")}
                </span>
                <strong className="text-foreground">
                  {memberCount} {tr("người", "users")}
                </strong>
              </div>
            </div>
          </div>

          {/* Participants preview */}
          {users.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-medium text-muted-foreground">
                {tr("Người tham dự", "Participants")} ({users.length}):
              </span>
              <div className="flex items-center gap-1.5 overflow-hidden">
                <div className="flex -space-x-2">
                  {previewUsers.map((u) => {
                    const name = u.user?.fullName || u.user?.email || "U";
                    const initial = name.charAt(0).toUpperCase();
                    return (
                      <Avatar
                        key={u.userId}
                        title={`${name} (${u.workspaceRole})`}
                        className="size-6 border-2 border-background ring-1 ring-border"
                      >
                        <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-bold">
                          {initial}
                        </AvatarFallback>
                      </Avatar>
                    );
                  })}
                  {remainingCount > 0 && (
                    <div className="flex size-6 items-center justify-center rounded-full bg-muted text-[9px] font-bold text-muted-foreground border-2 border-background">
                      +{remainingCount}
                    </div>
                  )}
                </div>
                <span className="text-[11px] text-muted-foreground truncate ml-1">
                  {previewUsers.map((u) => u.user?.fullName || u.user?.email).join(", ")}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer Call to action: Click to enter */}
        <div className="pt-2.5 border-t border-border/60 flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground flex items-center gap-1 font-mono">
            <Clock className="size-2.5" />
            ID: {workspace.id.slice(0, 8)}...
          </span>
          <span className="text-xs font-semibold text-primary flex items-center gap-0.5 hover:underline">
            {tr("Nhấn để xem chi tiết", "Click to view details")}
            <ChevronRight className="size-3.5" />
          </span>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}


