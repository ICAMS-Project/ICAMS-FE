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
import { useTranslation } from "@/shared/i18n";
import { Pagination } from "@/shared/components/common/Pagination";
import type { PaginationMeta } from "@/shared/types";

export default function ManageUserList() {
  const { tr } = useTranslation();
  const { data: meUser } = useGetMeQuery();
  const storeUser = useAuthStore((state) => state.user);
  const currentUser = meUser || storeUser;

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;

  const {
    data: usersData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useUsers({ page: currentPage, limit: pageSize });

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

  const rawMeta = usersData?.meta;
  const paginationMeta: PaginationMeta = {
    totalItems: rawMeta?.total ?? users.length,
    totalPages: rawMeta?.totalPages ?? 1,
    itemsPerPage: rawMeta?.limit ?? pageSize,
    currentPage: rawMeta?.page ?? currentPage,
    hasNextPage: Boolean(
      rawMeta?.hasNextPage ??
        (rawMeta?.totalPages ? currentPage < rawMeta.totalPages : false)
    ),
    hasPreviousPage: Boolean(rawMeta?.hasPrevPage ?? currentPage > 1),
  };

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

    const userStatusKey = (u.isActive || "").toLowerCase().trim();
    const matchStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && userStatusKey === "active") ||
      (statusFilter === "INACTIVE" && userStatusKey === "inactive") ||
      (statusFilter === "LOCKED" && (userStatusKey === "ban" || userStatusKey === "locked"));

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
      toast.error(tr("Không thể thay đổi trạng thái của chính tài khoản hiện tại", "Cannot change the status of your own account"));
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

  const getUserStatus = (status?: string) => {
    const s = (status || "").toLowerCase().trim();
    if (s === "active") {
      return {
        key: "active",
        label: tr("Hoạt động", "Active"),
        badgeClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20",
        dotClass: "bg-emerald-500",
        isLocked: false,
      };
    }
    if (s === "inactive") {
      return {
        key: "inactive",
        label: tr("Chưa kích hoạt (Inactive)", "Inactive"),
        badgeClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20",
        dotClass: "bg-amber-500",
        isLocked: false,
      };
    }
    return {
      key: "locked",
      label: tr("Đã khóa", "Locked"),
      badgeClass: "bg-destructive/10 text-destructive border border-destructive/20",
      dotClass: "bg-destructive",
      isLocked: true,
    };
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
              {tr("Quản lý Người dùng", "User Management")}
            </h1>
            {!isLoading && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary border border-primary/20">
                {paginationMeta.totalItems} {tr("tài khoản", "accounts")}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {tr("Quản lý danh sách tài khoản, phân quyền System Admin và giám sát hoạt động.", "Manage user accounts, System Admin permissions, and monitor activity.")}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="text-xs h-9 gap-1.5"
            title={tr("Làm mới danh sách", "Refresh list")}
          >
            <RefreshCw
              className={`size-3.5 ${isFetching ? "animate-spin text-primary" : "text-muted-foreground"}`}
            />
            <span className="hidden sm:inline">{tr("Làm mới", "Refresh")}</span>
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
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder={tr("Tìm theo họ tên, email, số điện thoại...", "Search by name, email, phone...")}
            className="h-9 w-full rounded-xl border border-input bg-muted/40 pl-9 pr-4 text-xs outline-none focus:border-primary focus:bg-background focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <SlidersHorizontal className="size-3.5" />
            <span>{tr("Bộ lọc:", "Filter:")}</span>
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="h-9 rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary"
          >
            <option value="ALL">{tr("Tất cả vai trò", "All Roles")}</option>
            <option value="ADMIN">System Admin</option>
            <option value="USER">{tr("User thường", "Regular User")}</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="h-9 rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary"
          >
            <option value="ALL">{tr("Tất cả trạng thái", "All Statuses")}</option>
            <option value="ACTIVE">{tr("Đang hoạt động", "Active")}</option>
            <option value="INACTIVE">{tr("Chưa kích hoạt (Inactive)", "Inactive")}</option>
            <option value="LOCKED">{tr("Đã khóa", "Locked")}</option>
          </select>

          {(searchTerm || roleFilter !== "ALL" || statusFilter !== "ALL") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchTerm("");
                setRoleFilter("ALL");
                setStatusFilter("ALL");
                setCurrentPage(1);
              }}
              className="text-xs h-9 text-muted-foreground hover:text-foreground"
            >
              {tr("Đặt lại", "Reset")}
            </Button>
          )}
        </div>
      </div>

      {/* Content Area */}
      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center shadow-sm">
          <LoadingSpinner />
          <p className="mt-3 text-xs text-muted-foreground">
            {tr("Đang tải danh sách người dùng từ hệ thống...", "Loading users from system...")}
          </p>
        </div>
      ) : isError ? (
        <ErrorState
          title={tr("Không thể tải danh sách người dùng", "Failed to load users")}
          message={
            error instanceof Error
              ? error.message
              : tr("Đã có lỗi xảy ra khi kết nối máy chủ. Vui lòng thử lại.", "An error occurred while connecting to the server. Please try again.")
          }
          onRetry={() => refetch()}
        />
      ) : filteredUsers.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card shadow-sm p-8 text-center">
          <EmptyState
            title={tr("Không tìm thấy người dùng", "No users found")}
            description={
              searchTerm || roleFilter !== "ALL" || statusFilter !== "ALL"
                ? tr("Không có người dùng nào khớp với bộ lọc tìm kiếm hiện tại.", "No users match the current search filters.")
                : tr("Chưa có dữ liệu người dùng trong hệ thống.", "No user data in the system yet.")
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
              {tr("Xóa bộ lọc", "Clear filters")}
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
                  <th className="p-4">{tr("Người dùng", "User")}</th>
                  <th className="p-4">{tr("Số điện thoại", "Phone")}</th>
                  <th className="p-4">{tr("Vai trò (Role)", "Role")}</th>
                  <th className="p-4">{tr("Trạng thái", "Status")}</th>
                  <th className="p-4">{tr("Ngày tham gia", "Joined Date")}</th>
                  <th className="p-4 text-right">{tr("Thao tác", "Actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map((u) => {
                  const isSelf =
                    u.id === currentUser?.id ||
                    (currentUser?.email && u.email === currentUser.email);
                  const isAdmin = isSystemAdmin(u.role);
                  const roleDisplayName = getRoleDisplayName(u.role);
                  const statusInfo = getUserStatus(u.isActive);
                  const isLocked = statusInfo.isLocked;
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
                          title={tr("Nhấn để xem thông tin và cuộc họp đã tham gia", "Click to view user details and participated meetings")}
                        >
                          <Avatar className="size-8 transition-transform group-hover/user:scale-105 border border-transparent group-hover/user:border-primary/30">
                            <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                              {getInitial(u.fullName, u.email)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="flex items-center gap-1.5 font-bold text-foreground group-hover/user:text-primary transition-colors">
                              <span>{u.fullName || tr("Chưa cập nhật tên", "Unnamed")}</span>
                              {isSelf && (
                                <span className="rounded bg-primary/10 px-1 py-0.2 text-[9px] font-bold text-primary border border-primary/20">
                                  {tr("Bạn", "You")}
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
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold ${statusInfo.badgeClass}`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${statusInfo.dotClass}`}
                          />
                          {statusInfo.label}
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
                            title={tr("Xem chi tiết và cuộc họp đã tham gia", "View details and participated meetings")}
                          >
                            <Eye className="size-3.5 mr-1" />
                            {tr("Xem", "View")}
                          </Button>

                          {/* Sửa thông tin */}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEdit(u)}
                            className="text-xs h-7 px-2 text-muted-foreground hover:text-foreground hover:bg-muted"
                            title={tr("Chỉnh sửa thông tin", "Edit info")}
                          >
                            <Edit2 className="size-3.5 mr-1" />
                            {tr("Sửa", "Edit")}
                          </Button>

                          {/* Khóa / Kích hoạt */}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenLock(u)}
                            disabled={isSelf || toggleStatusMutation.isPending}
                            title={
                              isSelf
                                ? tr("Không thể khóa chính mình", "Cannot lock yourself")
                                : isLocked
                                  ? tr("Kích hoạt tài khoản", "Activate account")
                                  : tr("Khóa tài khoản", "Lock account")
                            }
                            className={`text-xs h-7 px-2 font-medium ${
                              isLocked
                                ? "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                                : "text-destructive hover:bg-destructive/10 hover:text-destructive"
                            } ${isSelf ? "opacity-40 cursor-not-allowed" : ""}`}
                          >
                            {isLocked ? (
                              <>
                                <Unlock className="size-3 mr-1" />
                                {tr("Kích hoạt", "Activate")}
                              </>
                            ) : (
                              <>
                                <Lock className="size-3 mr-1" />
                                {tr("Khóa", "Lock")}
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

          {/* Pagination Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 border-t border-border bg-muted/15">
            <div className="text-xs text-muted-foreground">
              {tr("Hiển thị", "Showing")}{" "}
              <strong className="text-foreground">
                {paginationMeta.totalItems === 0
                  ? 0
                  : (currentPage - 1) * pageSize + 1}
              </strong>{" "}
              -{" "}
              <strong className="text-foreground">
                {Math.min(currentPage * pageSize, paginationMeta.totalItems)}
              </strong>{" "}
              {tr("trong tổng số", "of")}{" "}
              <strong className="text-foreground">
                {paginationMeta.totalItems}
              </strong>{" "}
              {tr("tài khoản", "accounts")}
            </div>

            <Pagination
              meta={paginationMeta}
              onPageChange={(page) => setCurrentPage(page)}
            />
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
