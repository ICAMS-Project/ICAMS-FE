import { useState } from "react";
import type { WorkspaceUser } from "../types";
import { Avatar, AvatarFallback } from "@/shared/components/ui/avatar";
import { Button } from "@/shared/components/ui/button";
import { ShieldCheck, UserCheck, Clock, UserMinus } from "lucide-react";
import { RemoveUserWorkspaceModal } from "./RemoveUserWorkspaceModal";
import { useTranslation } from "@/shared/i18n";
import { isSystemAdmin, getRoleDisplayName } from "@/shared/utils/role";

interface WorkspaceUserTableProps {
  workspaceUsers?: WorkspaceUser[];
  workspaceId?: string;
  isAdminView?: boolean;
}

export function WorkspaceUserTable({
  workspaceUsers = [],
  workspaceId,
  isAdminView = false,
}: WorkspaceUserTableProps) {
  const { tr, isEnglish } = useTranslation();
  const [selectedUserForRemove, setSelectedUserForRemove] = useState<{
    userId: string;
    displayName: string;
    email?: string;
  } | null>(null);
  if (!workspaceUsers || workspaceUsers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center text-muted-foreground border border-dashed border-border rounded-2xl bg-muted/10">
        <UserCheck className="size-8 text-muted-foreground/60 mb-2" />
        <p className="text-xs font-semibold">
          {tr("Chưa có người dùng nào trong Không gian này", "No users in this Workspace yet")}
        </p>
        <p className="text-[11px] text-muted-foreground mt-0.5">
          {tr(
            'Nhấn "Thêm người dùng" ở góc trên để thêm thành viên mới.',
            'Click "Add user" at the top right to add a new member.'
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-border/70 bg-card shadow-sm">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-border/70 bg-muted/30 text-muted-foreground font-semibold">
            <th className="p-3.5">{tr("Người dùng", "User")}</th>
            {!isAdminView && (
              <th className="p-3.5">{tr("Vai trò Workspace", "Workspace Role")}</th>
            )}
            <th className="p-3.5">
              {isAdminView
                ? tr("Vai trò hệ thống", "System Role")
                : tr("Quyền hệ thống", "System Role")}
            </th>
            <th className="p-3.5">{tr("Ngày tham gia", "Joined Date")}</th>
            {workspaceId && <th className="p-3.5 text-right">{tr("Thao tác", "Actions")}</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {workspaceUsers.map((item) => {
            const user = item.user;
            const displayName = user?.fullName || user?.email || tr("Thành viên", "Member");
            const initial = displayName.charAt(0).toUpperCase();
            const isSysAdmin = isSystemAdmin(user?.role);
            const sysRoleDisplay = getRoleDisplayName(user?.role || "customer", isEnglish);

            return (
              <tr key={item.userId + item.joinedAt} className="hover:bg-muted/30 transition-colors">
                <td className="p-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar className="size-8">
                      <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                        {initial}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-bold text-foreground">{displayName}</p>
                      {user?.email && (
                        <p className="text-[11px] text-muted-foreground font-mono">
                          {user.email}
                        </p>
                      )}
                    </div>
                  </div>
                </td>
                {!isAdminView && (
                  <td className="p-3.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        item.workspaceRole === "Mana" ||
                        item.workspaceRole === "admin" ||
                        item.workspaceRole === "owner"
                          ? "bg-primary/10 text-primary border border-primary/20"
                          : "bg-muted text-muted-foreground border border-border"
                      }`}
                    >
                      {item.workspaceRole === "Mana" || item.workspaceRole === "admin" || item.workspaceRole === "owner"
                        ? tr("Quản lý", "Manager")
                        : item.workspaceRole === "member"
                        ? tr("Thành viên", "Member")
                        : item.workspaceRole}
                    </span>
                  </td>
                )}
                <td className="p-3.5">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                      isSysAdmin
                        ? "bg-primary/10 text-primary border border-primary/20"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {isSysAdmin && (
                      <ShieldCheck className="size-3" />
                    )}
                    {sysRoleDisplay}
                  </span>
                </td>
                <td className="p-3.5 text-muted-foreground text-[11px]">
                  <span className="flex items-center gap-1">
                    <Clock className="size-3 text-muted-foreground/70" />
                    {new Date(item.joinedAt).toLocaleDateString(
                      isEnglish ? "en-GB" : "vi-VN",
                      {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      }
                    )}
                  </span>
                </td>
                {workspaceId && (
                  <td className="p-3.5 text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      title={tr("Xóa người dùng khỏi Workspace", "Remove user from Workspace")}
                      onClick={() =>
                        setSelectedUserForRemove({
                          userId: item.userId,
                          displayName,
                          email: user?.email,
                        })
                      }
                      className="size-7 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                    >
                      <UserMinus className="size-3.5" />
                    </Button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

      {workspaceId && (
        <RemoveUserWorkspaceModal
          workspaceId={workspaceId}
          user={selectedUserForRemove}
          open={!!selectedUserForRemove}
          onOpenChange={(open) => {
            if (!open) setSelectedUserForRemove(null);
          }}
        />
      )}
    </div>
  );
}
