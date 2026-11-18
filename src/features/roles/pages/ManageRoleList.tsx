import { useState } from "react";
import {
  Search,
  ShieldPlus,
  RefreshCw,
  Edit2,
  Lock,
  Unlock,
  Eye,
  Shield,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  KeyRound,
  UserCheck,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { ErrorState } from "@/shared/components/common/ErrorState";
import { EmptyState } from "@/shared/components/common/EmptyState";
import { toast } from "sonner";
import { useRoles, useToggleRoleStatus } from "../hooks";
import { isSystemAdmin, getRoleDisplayName } from "@/shared/utils/role";
import {
  CreateRoleModal,
  EditRoleModal,
  ToggleRoleStatusModal,
  RoleDetailModal,
  AssignRoleModal,
} from "../components";
import type { Role } from "../types";
import { useTranslation } from "@/shared/i18n";

export default function ManageRoleList() {
  const { tr } = useTranslation();
  const {
    data: rolesData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useRoles();

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [togglingRole, setTogglingRole] = useState<Role | null>(null);
  const [toggleModalOpen, setToggleModalOpen] = useState(false);
  const [detailRole, setDetailRole] = useState<Role | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignRoleId, setAssignRoleId] = useState<string | undefined>(undefined);

  const toggleStatusMutation = useToggleRoleStatus({
    onSuccess: () => {
      setToggleModalOpen(false);
      setTogglingRole(null);
    },
  });

  const roles: Role[] = Array.isArray(rolesData)
    ? rolesData.filter((r): r is Role => Boolean(r && typeof r === "object"))
    : [];

  const filteredRoles = roles.filter((r) => {
    if (!r) return false;
    const name = String(r.name || "").toLowerCase();
    const id = String(r.id || "").toLowerCase();
    const query = searchTerm.trim().toLowerCase();

    const matchSearch = !query || name.includes(query) || id.includes(query);

    const matchStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && r.isActive === "active") ||
      (statusFilter === "INACTIVE" && r.isActive === "inactive");

    return matchSearch && matchStatus;
  });

  // Stats calculation
  const totalRoles = roles.length;
  const activeRoles = roles.filter((r) => r.isActive === "active").length;
  const inactiveRoles = roles.filter((r) => r.isActive === "inactive").length;
  const systemRoles = roles.filter((r) => isSystemAdmin(r?.name)).length;

  const handleCopyId = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    toast.success(tr("Đã sao chép mã vai trò!", "Role ID copied!"));
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleOpenEdit = (role: Role) => {
    setEditingRole(role);
    setEditModalOpen(true);
  };

  const handleOpenToggle = (role: Role) => {
    setTogglingRole(role);
    setToggleModalOpen(true);
  };

  const handleConfirmToggle = () => {
    if (!togglingRole) return;
    toggleStatusMutation.mutate({
      id: togglingRole.id,
      name: togglingRole.name,
      currentStatus: togglingRole.isActive,
    });
  };

  const handleOpenAssign = (roleId?: string) => {
    setAssignRoleId(roleId);
    setAssignModalOpen(true);
  };

  const handleOpenDetail = (role: Role) => {
    setDetailRole(role);
    setDetailModalOpen(true);
  };

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <Shield className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  {tr("Quản lý Vai trò", "Role Management")}
                </h1>
                {!isLoading && (
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary border border-primary/20">
                    {totalRoles} {tr("vai trò", "roles")}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {tr("Quản lý các vai trò phân quyền (Quản trị viên, Khách hàng...) trong toàn hệ thống.", "Manage authorization roles (Admin, Customer...) across the system.")}
              </p>
            </div>
          </div>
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

          <Button
            variant="outline"
            size="sm"
            onClick={() => handleOpenAssign()}
            className="text-xs h-9 shadow-sm gap-1.5 border-primary/20 hover:bg-primary/5 text-foreground"
          >
            <UserCheck className="size-3.5 text-primary" />
            {tr("Gán vai trò cho người dùng", "Assign Role to User")}
          </Button>

          <Button
            size="sm"
            onClick={() => setCreateModalOpen(true)}
            className="text-xs h-9 shadow-sm gap-1.5"
          >
            <ShieldPlus className="size-3.5" />
            {tr("Tạo vai trò mới", "Create New Role")}
          </Button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-medium">{tr("Tổng vai trò", "Total Roles")}</span>
            <Shield className="size-4 text-primary" />
          </div>
          <p className="text-2xl font-bold text-foreground">{totalRoles}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">{tr("Đã định nghĩa", "Defined")}</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-medium">{tr("Đang hoạt động", "Active")}</span>
            <CheckCircle2 className="size-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {activeRoles}
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">{tr("Hiệu lực hệ thống", "System active")}</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-medium">{tr("Đã vô hiệu hóa", "Disabled")}</span>
            <XCircle className="size-4 text-destructive" />
          </div>
          <p className="text-2xl font-bold text-destructive">{inactiveRoles}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">{tr("Tạm ngưng sử dụng", "Suspended")}</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-medium">{tr("Quyền Quản trị", "Admin Roles")}</span>
            <ShieldCheck className="size-4 text-primary" />
          </div>
          <p className="text-2xl font-bold text-primary">{systemRoles}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">{tr("Quản trị viên", "Admin")}</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={tr("Tìm theo tên vai trò, mã ID...", "Search by role name, ID...")}
            className="h-9 w-full rounded-xl border border-input bg-muted/40 pl-9 pr-4 text-xs outline-none focus:border-primary focus:bg-background focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary"
          >
            <option value="ALL">{tr("Tất cả trạng thái", "All Statuses")}</option>
            <option value="ACTIVE">{tr("Đang hoạt động (active)", "Active")}</option>
            <option value="INACTIVE">{tr("Đã vô hiệu hóa (inactive)", "Disabled")}</option>
          </select>

          {(searchTerm || statusFilter !== "ALL") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("ALL");
              }}
              className="text-xs h-9 text-muted-foreground hover:text-foreground"
            >
              {tr("Đặt lại", "Reset")}
            </Button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center shadow-sm">
          <LoadingSpinner />
          <p className="mt-3 text-xs text-muted-foreground">
            {tr("Đang tải danh sách vai trò từ hệ thống...", "Loading roles from system...")}
          </p>
        </div>
      ) : isError ? (
        <ErrorState
          title={tr("Không thể tải danh sách vai trò", "Failed to load roles")}
          message={
            error instanceof Error
              ? error.message
              : tr("Đã có lỗi xảy ra khi kết nối máy chủ. Vui lòng thử lại.", "An error occurred while connecting to the server. Please try again.")
          }
          onRetry={() => refetch()}
        />
      ) : filteredRoles.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card shadow-sm p-8 text-center">
          <EmptyState
            title={tr("Không tìm thấy vai trò", "No roles found")}
            description={
              searchTerm || statusFilter !== "ALL"
                ? tr("Không có vai trò nào khớp với bộ lọc tìm kiếm hiện tại.", "No roles match the current search filters.")
                : tr("Chưa có dữ liệu vai trò trong hệ thống.", "No role data in the system yet.")
            }
          />
          {(searchTerm || statusFilter !== "ALL") && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("ALL");
              }}
              className="mt-4 text-xs rounded-xl"
            >
              {tr("Xóa bộ lọc", "Clear filters")}
            </Button>
          )}
        </div>
      ) : (
        /* Roles Table */
        <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-muted-foreground font-semibold">
                  <th className="p-4">{tr("Vai trò (Role)", "Role")}</th>
                  <th className="p-4">{tr("Mã định danh (ID)", "Role ID")}</th>
                  <th className="p-4">{tr("Phân loại", "Category")}</th>
                  <th className="p-4">{tr("Trạng thái", "Status")}</th>
                  <th className="p-4 text-right">{tr("Thao tác", "Actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredRoles.map((role) => {
                  const isActive = role.isActive === "active";
                  const isSystemAdminRole = isSystemAdmin(role?.name);

                  return (
                    <tr
                      key={role.id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      {/* Tên vai trò */}
                      <td className="p-4">
                        <div
                          onClick={() => handleOpenDetail(role)}
                          className="flex items-center gap-3 cursor-pointer group/item"
                          title={tr("Nhấn để xem chi tiết vai trò", "Click to view role details")}
                        >
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20 transition-transform group-hover/item:scale-105">
                            {isSystemAdminRole ? (
                              <ShieldCheck className="size-4" />
                            ) : (
                              <Shield className="size-4" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5 font-bold text-foreground capitalize group-hover/item:text-primary transition-colors">
                              <span>{getRoleDisplayName(role.name)}</span>
                              {isSystemAdminRole && (
                                <span className="rounded bg-primary/10 px-1.5 py-0.2 text-[9px] font-bold text-primary border border-primary/20">
                                  {tr("Hệ thống", "System")}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                              {isSystemAdminRole
                                ? tr("Quyền quản trị toàn diện", "Full administrative privileges")
                                : tr("Người dùng / Nghiệp vụ", "User / Business role")}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Mã định danh ID */}
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 font-mono text-muted-foreground">
                          <span className="text-[11px] truncate max-w-[200px]" title={role.id}>
                            {role.id}
                          </span>
                          <button
                            onClick={(e) => handleCopyId(e, role.id)}
                            className="p-1 rounded-md hover:bg-muted hover:text-foreground text-muted-foreground/70 transition-colors"
                            title={tr("Sao chép ID", "Copy ID")}
                          >
                            {copiedId === role.id ? (
                              <Check className="size-3 text-emerald-500" />
                            ) : (
                              <Copy className="size-3" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Phân loại */}
                      <td className="p-4">
                        <div className="flex items-center gap-1.5">
                          <KeyRound className="size-3 text-muted-foreground" />
                          <span className="font-medium text-foreground">
                            {getRoleDisplayName(role.name)}
                          </span>
                        </div>
                      </td>

                      {/* Trạng thái */}
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isActive
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                              : "bg-destructive/10 text-destructive border border-destructive/20"
                          }`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${
                              isActive ? "bg-emerald-500 animate-pulse" : "bg-destructive"
                            }`}
                          />
                          {isActive ? tr("Đang hoạt động", "Active") : tr("Đã vô hiệu hóa", "Disabled")}
                        </span>
                      </td>

                      {/* Thao tác */}
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenDetail(role)}
                            className="size-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted"
                            title={tr("Xem chi tiết", "View details")}
                          >
                            <Eye className="size-4" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenAssign(role.id)}
                            className="size-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                            title={tr("Gán vai trò này cho người dùng", "Assign this role to user")}
                          >
                            <UserCheck className="size-4" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEdit(role)}
                            className="size-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted"
                            title={tr("Chỉnh sửa vai trò", "Edit role")}
                          >
                            <Edit2 className="size-4" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenToggle(role)}
                            className={`size-8 p-0 ${
                              isActive
                                ? "text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                : "text-muted-foreground hover:text-emerald-600 hover:bg-emerald-500/10"
                            }`}
                            title={
                              isActive
                                ? tr("Vô hiệu hóa vai trò (Soft delete)", "Disable role")
                                : tr("Kích hoạt lại vai trò", "Reactivate role")
                            }
                          >
                            {isActive ? (
                              <Lock className="size-4" />
                            ) : (
                              <Unlock className="size-4" />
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

      {/* Modals */}
      <CreateRoleModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
      />

      <EditRoleModal
        role={editingRole}
        open={editModalOpen}
        onOpenChange={(open) => {
          setEditModalOpen(open);
          if (!open) setEditingRole(null);
        }}
      />

      <ToggleRoleStatusModal
        role={togglingRole}
        open={toggleModalOpen}
        onOpenChange={(open) => {
          setToggleModalOpen(open);
          if (!open) setTogglingRole(null);
        }}
        onConfirm={handleConfirmToggle}
        isPending={toggleStatusMutation.isPending}
      />

      <RoleDetailModal
        role={detailRole}
        open={detailModalOpen}
        onOpenChange={(open) => {
          setDetailModalOpen(open);
          if (!open) setDetailRole(null);
        }}
        onEdit={(role) => handleOpenEdit(role)}
        onToggleStatus={(role) => handleOpenToggle(role)}
        onAssign={(role) => handleOpenAssign(role.id)}
      />

      <AssignRoleModal
        open={assignModalOpen}
        onOpenChange={(open) => {
          setAssignModalOpen(open);
          if (!open) setAssignRoleId(undefined);
        }}
        defaultRoleId={assignRoleId}
      />
    </div>
  );
}
