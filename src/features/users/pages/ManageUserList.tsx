import { useState } from "react";
import {
  Search,
  ShieldCheck,
  SlidersHorizontal,
  RefreshCw,
  Edit2,
  Lock,
  Unlock,
  Eye,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Avatar, AvatarFallback } from "@/shared/components/ui/avatar";
import { useAuthStore } from "@/features/auth/store";
import { useGetMeQuery } from "@/features/auth/hooks";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { ErrorState } from "@/shared/components/common/ErrorState";
import { EmptyState } from "@/shared/components/common/EmptyState";
import { toast } from "sonner";
import { isSystemAdmin, getRoleDisplayName } from "@/shared/utils/role";
import { useUsers, useToggleUserStatus } from "../hooks";
import { EditUserModal, LockUserModal, UserDetailModal } from "../components";
import type { User } from "../types";

export default function ManageUserList() {
  const { data: meUser } = useGetMeQuery();
  const storeUser = useAuthStore((state) => state.user);
  const currentUser = meUser || storeUser;

  const {
    data: usersData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useUsers();

  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // State for modals
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const [lockingUser, setLockingUser] = useState<User | null>(null);
  const [lockModalOpen, setLockModalOpen] = useState(false);

  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  const toggleStatusMutation = useToggleUserStatus({
    onSuccess: () => {
      setLockModalOpen(false);
      setLockingUser(null);
    },
  });

  const handleOpenDetail = (user: User) => {
    setDetailUser(user);
    setDetailModalOpen(true);
  };

  const users: User[] = Array.isArray(usersData) ? usersData : [];

  const filteredUsers = users.filter((u) => {
    const fullName = (u.fullName || "").toLowerCase();
    const email = (u.email || "").toLowerCase();
    const phone = (u.phoneNumber || u.phone || "").toLowerCase();
    const query = searchTerm.trim().toLowerCase();

    const matchSearch =
      !query ||
      fullName.includes(query) ||
      email.includes(query) ||
      phone.includes(query);

    const isAdmin = isSystemAdmin(u.role);
    const matchRole =
      roleFilter === "ALL" ||
      (roleFilter === "ADMIN" && isAdmin) ||
      (roleFilter === "USER" && !isAdmin);

    const matchStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && u.isActive === "active") ||
      (statusFilter === "INACTIVE" && u.isActive === "inactive");

    return matchSearch && matchRole && matchStatus;
  });

  const handleOpenEdit = (user: User) => {
    setEditingUser(user);
    setEditModalOpen(true);
  };

  const handleOpenLock = (user: User) => {
    const isSelf =
      user.id === currentUser?.id ||
      (currentUser?.email && user.email === currentUser.email);

    if (isSelf) {
      toast.error("Không thể thay đổi trạng thái của chính tài khoản hiện tại");
      return;
    }

    setLockingUser(user);
    setLockModalOpen(true);
  };

  const handleConfirmLock = () => {
    if (!lockingUser) return;
    toggleStatusMutation.mutate({
      id: lockingUser.id,
      fullName: lockingUser.fullName,
      currentStatus: lockingUser.isActive,
    });
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "-";
    try {
      const date = new Date(dateString);
      return isNaN(date.getTime())
        ? dateString
        : date.toISOString().split("T")[0];
    } catch {
      return dateString;
    }
  };

  const getInitial = (name?: string, email?: string) => {
    if (name && name.trim().length > 0) {
      return name.trim().charAt(0).toUpperCase();
    }
    if (email && email.trim().length > 0) {
      return email.trim().charAt(0).toUpperCase();
    }
    return "U";
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Quản lý Người dùng
            </h1>
            {!isLoading && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary border border-primary/20">
                {users.length} tài khoản
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Quản lý danh sách tài khoản, phân quyền System Admin và giám sát hoạt động.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="text-xs h-9 gap-1.5"
            title="Làm mới danh sách"
          >
            <RefreshCw
              className={`size-3.5 ${isFetching ? "animate-spin text-primary" : "text-muted-foreground"}`}
            />
            <span className="hidden sm:inline">Làm mới</span>
          </Button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo họ tên, email, số điện thoại..."
            className="h-9 w-full rounded-xl border border-input bg-muted/40 pl-9 pr-4 text-xs outline-none focus:border-primary focus:bg-background focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <SlidersHorizontal className="size-3.5" />
            <span>Bộ lọc:</span>
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-9 rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary"
          >
            <option value="ALL">Tất cả vai trò</option>
            <option value="ADMIN">System Admin</option>
            <option value="USER">User thường</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="INACTIVE">Đã khóa</option>
          </select>

          {(searchTerm || roleFilter !== "ALL" || statusFilter !== "ALL") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchTerm("");
                setRoleFilter("ALL");
                setStatusFilter("ALL");
              }}
              className="text-xs h-9 text-muted-foreground hover:text-foreground"
            >
              Đặt lại
            </Button>
          )}
        </div>
      </div>

      {/* Content Area */}
      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center shadow-sm">
          <LoadingSpinner />
          <p className="mt-3 text-xs text-muted-foreground">
            Đang tải danh sách người dùng từ hệ thống...
          </p>
        </div>
      ) : isError ? (
        <ErrorState
          title="Không thể tải danh sách người dùng"
          message={
            error instanceof Error
              ? error.message
              : "Đã có lỗi xảy ra khi kết nối máy chủ. Vui lòng thử lại."
          }
          onRetry={() => refetch()}
        />
      ) : filteredUsers.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card shadow-sm p-8 text-center">
          <EmptyState
            title="Không tìm thấy người dùng"
            description={
              searchTerm || roleFilter !== "ALL" || statusFilter !== "ALL"
                ? "Không có người dùng nào khớp với bộ lọc tìm kiếm hiện tại."
                : "Chưa có dữ liệu người dùng trong hệ thống."
            }
          />
          {(searchTerm || roleFilter !== "ALL" || statusFilter !== "ALL") && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchTerm("");
                setRoleFilter("ALL");
                setStatusFilter("ALL");
              }}
              className="mt-4 text-xs rounded-xl"
            >
              Xóa bộ lọc
            </Button>
          )}
        </div>
      ) : (
        /* Users Table */
        <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-muted-foreground font-semibold">
                  <th className="p-4">Người dùng</th>
                  <th className="p-4">Số điện thoại</th>
                  <th className="p-4">Vai trò (Role)</th>
                  <th className="p-4">Trạng thái</th>
                  <th className="p-4">Ngày tham gia</th>
                  <th className="p-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map((u) => {
                  const isSelf =
                    u.id === currentUser?.id ||
                    (currentUser?.email && u.email === currentUser.email);
                  const isAdmin = isSystemAdmin(u.role);
                  const roleDisplayName = getRoleDisplayName(u.role);
                  const isActive = u.isActive === "active";
                  const phoneDisplay = u.phoneNumber || u.phone || "-";

                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      {/* Người dùng */}
                      <td className="p-4">
                        <div
                          onClick={() => handleOpenDetail(u)}
                          className="flex items-center gap-3 cursor-pointer group/user"
                          title="Nhấn để xem thông tin và cuộc họp đã tham gia"
                        >
                          <Avatar className="size-8 transition-transform group-hover/user:scale-105 border border-transparent group-hover/user:border-primary/30">
                            <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                              {getInitial(u.fullName, u.email)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="flex items-center gap-1.5 font-bold text-foreground group-hover/user:text-primary transition-colors">
                              <span>{u.fullName || "Chưa cập nhật tên"}</span>
                              {isSelf && (
                                <span className="rounded bg-primary/10 px-1 py-0.2 text-[9px] font-bold text-primary border border-primary/20">
                                  Bạn
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-muted-foreground font-mono">
                              {u.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Số điện thoại */}
                      <td className="p-4 text-muted-foreground font-mono">
                        {phoneDisplay}
                      </td>

                      {/* Vai trò */}
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            isAdmin
                              ? "bg-primary/10 text-primary border border-primary/20"
                              : "bg-muted text-muted-foreground border border-border"
                          }`}
                        >
                          {isAdmin && <ShieldCheck className="size-3" />}
                          {roleDisplayName}
                        </span>
                      </td>

                      {/* Trạng thái */}
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold ${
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
                      </td>

                      {/* Ngày tham gia */}
                      <td className="p-4 text-muted-foreground font-mono">
                        {formatDate(u.createdAt)}
                      </td>

                      {/* Thao tác */}
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Xem chi tiết & Cuộc họp */}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenDetail(u)}
                            className="text-xs h-7 px-2 text-muted-foreground hover:text-primary hover:bg-primary/10"
                            title="Xem chi tiết và cuộc họp đã tham gia"
                          >
                            <Eye className="size-3.5 mr-1" />
                            Xem
                          </Button>

                          {/* Sửa thông tin */}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEdit(u)}
                            className="text-xs h-7 px-2 text-muted-foreground hover:text-foreground hover:bg-muted"
                            title="Chỉnh sửa thông tin"
                          >
                            <Edit2 className="size-3.5 mr-1" />
                            Sửa
                          </Button>

                          {/* Khóa / Kích hoạt */}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenLock(u)}
                            disabled={isSelf || toggleStatusMutation.isPending}
                            title={
                              isSelf
                                ? "Không thể khóa chính mình"
                                : isActive
                                  ? "Khóa tài khoản"
                                  : "Kích hoạt tài khoản"
                            }
                            className={`text-xs h-7 px-2 font-medium ${
                              isActive
                                ? "text-destructive hover:bg-destructive/10 hover:text-destructive"
                                : "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                            } ${isSelf ? "opacity-40 cursor-not-allowed" : ""}`}
                          >
                            {isActive ? (
                              <>
                                <Lock className="size-3 mr-1" />
                                Khóa
                              </>
                            ) : (
                              <>
                                <Unlock className="size-3 mr-1" />
                                Kích hoạt
                              </>
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* User Detail & Participated Meetings Modal */}
      <UserDetailModal
        user={detailUser}
        open={detailModalOpen}
        onOpenChange={setDetailModalOpen}
        onEdit={(user) => handleOpenEdit(user)}
      />

      {/* Edit User Modal */}
      <EditUserModal
        user={editingUser}
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
      />

      {/* Lock / Unlock User Modal */}
      <LockUserModal
        user={lockingUser}
        open={lockModalOpen}
        onOpenChange={setLockModalOpen}
        onConfirm={handleConfirmLock}
        isPending={toggleStatusMutation.isPending}
      />
    </div>
  );
}
