import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { Avatar, AvatarFallback } from "@/shared/components/ui/avatar";
import {
  Folder,
  Calendar,
  ShieldCheck,
  Phone,
  Copy,
  Check,
  ExternalLink,
  Edit2,
  Users,
  Clock,
  Layers,
} from "lucide-react";
import { toast } from "sonner";
import { isSystemAdmin, getRoleDisplayName } from "@/shared/utils/role";
import { useWorkspaces } from "@/features/workspaces/hooks";
import type { UserDetailModalProps } from "../types";
import type { Workspace, WorkspaceUser } from "@/features/workspaces/types";

export function UserDetailModal({
  user,
  open,
  onOpenChange,
  onEdit,
}: UserDetailModalProps) {
  const [copiedId, setCopiedId] = useState(false);
  const { data: workspacesData, isLoading: isLoadingWorkspaces } = useWorkspaces();

  // Find all workspaces that this user has joined
  const participatedWorkspaces = useMemo(() => {
    if (!user || !Array.isArray(workspacesData)) return [];

    const result: Array<{
      workspace: Workspace;
      membership: WorkspaceUser;
    }> = [];

    workspacesData.forEach((ws) => {
      const membership = (ws.workspaceUsers || []).find(
        (wu) => wu.userId === user.id
      );
      if (membership) {
        result.push({ workspace: ws, membership });
      }
    });

    return result.sort((a, b) => {
      const timeA = new Date(a.workspace.createdAt || a.membership.joinedAt || 0).getTime();
      const timeB = new Date(b.workspace.createdAt || b.membership.joinedAt || 0).getTime();
      return timeB - timeA;
    });
  }, [user, workspacesData]);

  if (!user) return null;

  const isAdmin = isSystemAdmin(user.role);
  const roleName = getRoleDisplayName(user.role);
  const isActive = user.isActive === "active";

  const handleCopyId = () => {
    navigator.clipboard.writeText(user.id);
    setCopiedId(true);
    toast.success("Đã sao chép ID người dùng vào clipboard");
    setTimeout(() => setCopiedId(false), 2000);
  };

  const getInitial = (name?: string, email?: string) => {
    if (name && name.trim().length > 0) return name.trim().charAt(0).toUpperCase();
    if (email && email.trim().length > 0) return email.trim().charAt(0).toUpperCase();
    return "U";
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "-";
    try {
      const date = new Date(dateString);
      return isNaN(date.getTime())
        ? dateString
        : date.toLocaleDateString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          });
    } catch {
      return dateString;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-7">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 text-lg font-bold">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
              <Users className="size-4" />
            </div>
            Hồ sơ Người dùng & Lịch sử Cuộc họp
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Xem thông tin tài khoản và danh sách các Không gian làm việc, Cuộc họp mà người dùng này đã tham gia.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 pt-3">
          {/* User Profile Card */}
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <Avatar className="size-12 border-2 border-primary/20">
                  <AvatarFallback className="bg-primary/10 text-primary font-bold text-base">
                    {getInitial(user.fullName, user.email)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-foreground">
                      {user.fullName || "Chưa cập nhật tên"}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isAdmin
                          ? "bg-primary/10 text-primary border border-primary/20"
                          : "bg-muted text-muted-foreground border border-border"
                      }`}
                    >
                      {isAdmin && <ShieldCheck className="size-3" />}
                      {roleName}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                          : "bg-destructive/10 text-destructive border border-destructive/20"
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${
                          isActive ? "bg-emerald-500" : "bg-destructive"
                        }`}
                      />
                      {isActive ? "Hoạt động" : "Đã khóa"}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground font-mono mt-0.5">
                    {user.email}
                  </p>
                </div>
              </div>

              {onEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onOpenChange(false);
                    onEdit(user);
                  }}
                  className="text-xs h-8 self-start sm:self-center"
                >
                  <Edit2 className="size-3 mr-1.5" />
                  Sửa thông tin
                </Button>
              )}
            </div>

            {/* Quick Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-border/60 text-xs">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone className="size-3.5 text-primary shrink-0" />
                <span>
                  SĐT: <strong className="text-foreground font-mono">{user.phoneNumber || user.phone || "-"}</strong>
                </span>
              </div>

              <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="size-3.5 text-primary shrink-0" />
                <span>
                  Gia nhập: <strong className="text-foreground">{formatDate(user.createdAt)}</strong>
                </span>
              </div>

              <div className="flex items-center gap-2 text-muted-foreground">
                <Layers className="size-3.5 text-primary shrink-0" />
                <span>
                  Tham gia: <strong className="text-foreground">{participatedWorkspaces.length} cuộc họp</strong>
                </span>
              </div>
            </div>

            {/* User ID copy row */}
            <div className="flex items-center justify-between rounded-xl bg-muted/40 px-3 py-1.5 text-[11px] font-mono text-muted-foreground">
              <span className="truncate mr-2">ID: {user.id}</span>
              <button
                type="button"
                onClick={handleCopyId}
                className="shrink-0 hover:text-foreground inline-flex items-center gap-1 transition-colors"
                title="Sao chép ID"
              >
                {copiedId ? (
                  <>
                    <Check className="size-3 text-emerald-600" />
                    <span className="text-emerald-600">Đã chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3" />
                    <span>Sao chép</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Participated Workspaces & Meetings Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Không gian làm việc & Cuộc họp đã tham gia
                </h4>
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary border border-primary/20">
                  {participatedWorkspaces.length}
                </span>
              </div>

              <Link
                to="/admin/workspaces"
                onClick={() => onOpenChange(false)}
                className="text-[11px] text-primary hover:underline flex items-center gap-1"
              >
                <span>Xem tất cả không gian</span>
                <ExternalLink className="size-3" />
              </Link>
            </div>

            {isLoadingWorkspaces ? (
              <div className="rounded-2xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
                <div className="size-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <span>Đang tải lịch sử cuộc họp của người dùng...</span>
              </div>
            ) : participatedWorkspaces.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-muted/10 p-8 text-center space-y-2">
                <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Folder className="size-5" />
                </div>
                <p className="text-xs font-bold text-foreground">
                  Chưa tham gia cuộc họp hay không gian làm việc nào
                </p>
                <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                  Người dùng này hiện chưa được gán vào bất kỳ Không gian làm việc hay Cuộc họp nào trong hệ thống.
                </p>
                <div className="pt-2">
                  <Link to="/admin/workspaces" onClick={() => onOpenChange(false)}>
                    <Button size="sm" variant="outline" className="text-xs rounded-xl">
                      Đến trang Quản lý Không gian để gán
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {participatedWorkspaces.map(({ workspace, membership }) => {
                  const wsActive = workspace.isActive === "active";
                  const roleLabel =
                    membership.workspaceRole === "Mana" ||
                    membership.workspaceRole === "admin" ||
                    membership.workspaceRole === "owner"
                      ? "Quản trị viên (Admin)"
                      : "Thành viên (Member)";

                  return (
                    <div
                      key={workspace.id}
                      className="group rounded-2xl border border-border bg-card p-4 hover:border-primary/40 hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                              <Folder className="size-4" />
                            </div>
                            <div>
                              <h5 className="font-bold text-xs text-foreground group-hover:text-primary transition-colors line-clamp-1">
                                {workspace.name}
                              </h5>
                              <span
                                className={`inline-flex items-center gap-1 text-[10px] font-medium ${
                                  wsActive
                                    ? "text-emerald-600 dark:text-emerald-400"
                                    : "text-muted-foreground"
                                }`}
                              >
                                <span
                                  className={`size-1.5 rounded-full ${
                                    wsActive ? "bg-emerald-500" : "bg-muted-foreground"
                                  }`}
                                />
                                {wsActive ? "Đang hoạt động" : "Tạm ngưng"}
                              </span>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded-md px-2 py-0.5 text-[9px] font-bold ${
                              membership.workspaceRole === "Mana" ||
                              membership.workspaceRole === "admin" ||
                              membership.workspaceRole === "owner"
                                ? "bg-primary/10 text-primary border border-primary/20"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {roleLabel}
                          </span>
                        </div>

                        {workspace.description && (
                          <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                            {workspace.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-between text-[10px] text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="size-3 text-muted-foreground/70" />
                          Tham gia: {formatDate(membership.joinedAt)}
                        </span>

                        <Link
                          to={`/admin/workspaces/${workspace.id}`}
                          onClick={() => onOpenChange(false)}
                          className="font-semibold text-primary hover:underline flex items-center gap-0.5"
                        >
                          Chi tiết
                          <ExternalLink className="size-2.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Modal Actions */}
          <div className="flex justify-end pt-2 border-t border-border/50">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs rounded-xl px-5"
            >
              Đóng
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
