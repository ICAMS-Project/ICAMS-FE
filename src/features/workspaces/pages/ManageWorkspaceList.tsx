import { useState, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FolderPlus,
  Search,
  SlidersHorizontal,
  RefreshCw,
  ArrowUpDown,
  List,
  LayoutGrid,
  Check,
  Folder,
  Users,
  Edit3,
  Power,
  UserPlus,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useWorkspaces, useMyWorkspaces } from "../hooks";
import { WorkspaceCard } from "../components/WorkspaceCard";
import { CreateWorkspaceModal } from "../components/CreateWorkspaceModal";
import { EditWorkspaceModal } from "../components/EditWorkspaceModal";
import { DeleteWorkspaceModal } from "../components/DeleteWorkspaceModal";
import { AssignUserModal } from "../components/AssignUserModal";
import type { Workspace, WorkspacePaginationMeta } from "../types";
import { useTranslation } from "@/shared/i18n";
import { Pagination } from "@/shared/components/common/Pagination";
import type { PaginationMeta } from "@/shared/types";
import { useAuthStore } from "@/features/auth/store";
import { isSystemAdmin, isCustomer, isManager } from "@/shared/utils/role";

export default function ManageWorkspaceList() {
  const location = useLocation();
  const navigate = useNavigate();
  const { tr, isEnglish } = useTranslation();
  const { user, role } = useAuthStore();
  const isAdminPath = location.pathname.startsWith("/admin");
  const isCustomerUser = isCustomer(user?.role || role);
  const hideInactiveForCustomer = !isAdminPath && isCustomerUser;
  const canCreateWorkspace = isAdminPath && isSystemAdmin(user?.role || role);
  const canEditWorkspace =
    isAdminPath && isSystemAdmin(user?.role || role) && !isCustomerUser;
  const basePath = isAdminPath ? "/admin/workspaces" : "/workspaces";

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;

  // Khi ở trang người dùng (/workspaces), gọi API GET /workspaces/my-workspaces để chỉ lấy workspace mà tài khoản này được gán vào
  // Khi ở trang quản trị hệ thống (/admin/workspaces), gọi API GET /workspaces (phân trang 20/page) để lấy danh sách workspace
  const myWorkspacesQuery = useMyWorkspaces(
    { page: currentPage, limit: pageSize },
    { enabled: !isAdminPath }
  );
  const allWorkspacesQuery = useWorkspaces(
    { page: currentPage, limit: pageSize },
    { enabled: isAdminPath }
  );
  const activeQuery = isAdminPath ? allWorkspacesQuery : myWorkspacesQuery;
  const { isLoading, refetch, isFetching } = activeQuery;
  const rawWorkspaces = activeQuery.data;
  const workspaces: Workspace[] = Array.isArray(rawWorkspaces)
    ? rawWorkspaces
    : Array.isArray((rawWorkspaces as unknown as { data?: unknown })?.data)
    ? ((rawWorkspaces as unknown as { data: Workspace[] }).data)
    : [];

  const rawMeta = (rawWorkspaces as { meta?: WorkspacePaginationMeta } | undefined)?.meta;
  const needsFullStatsFetch = Boolean(rawMeta?.total && rawMeta.total > workspaces.length);

  const myStatsQuery = useMyWorkspaces(
    { page: 1, limit: rawMeta?.total || 1000 },
    { enabled: !isAdminPath && needsFullStatsFetch }
  );
  const allStatsQuery = useWorkspaces(undefined, {
    enabled: isAdminPath && needsFullStatsFetch,
  });

  const statsWorkspaces: Workspace[] = useMemo(() => {
    const statsRaw = isAdminPath ? allStatsQuery.data : myStatsQuery.data;
    const statsList = Array.isArray(statsRaw)
      ? statsRaw
      : Array.isArray((statsRaw as unknown as { data?: unknown })?.data)
      ? ((statsRaw as unknown as { data: Workspace[] }).data)
      : [];
    return statsList.length > workspaces.length ? statsList : workspaces;
  }, [isAdminPath, allStatsQuery.data, myStatsQuery.data, workspaces]);

  const activeWorkspacesCount = useMemo(
    () => statsWorkspaces.filter((w) => w.isActive === "active").length,
    [statsWorkspaces]
  );
  const pausedWorkspacesCount = useMemo(
    () => statsWorkspaces.filter((w) => w.isActive !== "active").length,
    [statsWorkspaces]
  );

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<
    "createdAt_desc" | "createdAt_asc" | "name_asc" | "name_desc"
  >("createdAt_desc");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedWorkspaceForEdit, setSelectedWorkspaceForEdit] =
    useState<Workspace | null>(null);
  const [selectedWorkspaceForDelete, setSelectedWorkspaceForDelete] =
    useState<Workspace | null>(null);
  const [selectedWorkspaceForAssign, setSelectedWorkspaceForAssign] =
    useState<Workspace | null>(null);

  const effectiveWorkspaces = hideInactiveForCustomer ? statsWorkspaces : workspaces;
  const totalDisplayCount = hideInactiveForCustomer
    ? statsWorkspaces.length
    : (rawMeta?.total ?? statsWorkspaces.length);

  const filteredWorkspaces = useMemo(() => {
    return effectiveWorkspaces
      .filter((ws) => {
        const matchSearch = ws.name
          .toLowerCase()
          .includes(searchTerm.trim().toLowerCase());
        const matchStatus =
          statusFilter === "ALL" || ws.isActive === statusFilter.toLowerCase();
        return matchSearch && matchStatus;
      })
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;

        if (sortBy === "createdAt_asc") {
          return timeA - timeB;
        }
        if (sortBy === "name_asc") {
          return a.name.localeCompare(b.name, "vi", { sensitivity: "base" });
        }
        if (sortBy === "name_desc") {
          return b.name.localeCompare(a.name, "vi", { sensitivity: "base" });
        }
        // "createdAt_desc": Giảm dần theo thời gian tạo, mới tạo nhất để trên đầu
        if (timeB !== timeA) {
          return timeB - timeA;
        }
        return (b.id || "").localeCompare(a.id || "");
      });
  }, [effectiveWorkspaces, searchTerm, statusFilter, sortBy]);

  const isServerPaginated = hideInactiveForCustomer
    ? false
    : Boolean(rawMeta && workspaces.length <= pageSize);

  const paginationMeta: PaginationMeta = useMemo(() => {
    if (isServerPaginated && rawMeta) {
      const totalItems = rawMeta.total ?? workspaces.length;
      const itemsPerPage = rawMeta.limit ?? pageSize;
      const totalPages =
        rawMeta.totalPages ?? Math.max(1, Math.ceil(totalItems / itemsPerPage));
      const page = rawMeta.page ?? currentPage;
      return {
        totalItems,
        totalPages,
        itemsPerPage,
        currentPage: page,
        hasNextPage: Boolean(rawMeta.hasNextPage ?? page < totalPages),
        hasPreviousPage: Boolean(rawMeta.hasPrevPage ?? page > 1),
      };
    }

    const totalItems = filteredWorkspaces.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    return {
      totalItems,
      totalPages,
      itemsPerPage: pageSize,
      currentPage,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1,
    };
  }, [isServerPaginated, rawMeta, workspaces.length, filteredWorkspaces.length, currentPage, pageSize]);

  const displayedWorkspaces = useMemo(() => {
    if (isServerPaginated) {
      return filteredWorkspaces;
    }
    const startIdx = (currentPage - 1) * pageSize;
    return filteredWorkspaces.slice(startIdx, startIdx + pageSize);
  }, [isServerPaginated, filteredWorkspaces, currentPage, pageSize]);

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isAdminPath
              ? tr("Quản lý Không gian làm việc", "Workspace Management")
              : tr("Không gian làm việc của tôi", "My Workspaces")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isAdminPath
              ? tr(
                  "Xem danh sách toàn bộ Workspace tổ chức, quản lý thành viên và phân quyền phiên họp.",
                  "View all organizational Workspaces, manage members, and configure meeting permissions."
                )
              : tr(
                  "Danh sách các Không gian làm việc tài khoản của bạn được gán vào và tham gia phiên họp.",
                  "Workspaces your account is assigned to for participating in meeting sessions."
                )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="text-xs h-9"
          >
            <RefreshCw className={`mr-2 size-3.5 ${isFetching ? "animate-spin" : ""}`} />
            {tr("Làm mới", "Refresh")}
          </Button>

          {canCreateWorkspace && (
            <Button
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              className="shadow-sm text-xs h-9"
            >
              <FolderPlus className="mr-2 size-3.5" />
              {tr("Tạo Workspace mới", "New Workspace")}
            </Button>
          )}
        </div>
      </div>

      {/* Workspace Quick KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-border/80 bg-card p-3.5 shadow-2xs">
          <span className="text-[11px] font-medium text-muted-foreground">
            {tr("Tổng Workspace", "Total Workspaces")}
          </span>
          <p className="text-xl font-extrabold text-foreground mt-0.5">
            {totalDisplayCount}
          </p>
        </div>
        <div className="rounded-2xl border border-border/80 bg-card p-3.5 shadow-2xs">
          <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            {tr("Đang hoạt động", "Active")}
          </span>
          <p className="text-xl font-extrabold text-foreground mt-0.5">
            {activeWorkspacesCount}
          </p>
        </div>
        <div className="rounded-2xl border border-border/80 bg-card p-3.5 shadow-2xs">
          <span className="text-[11px] font-medium text-muted-foreground">
            {tr("Tạm dừng", "Paused")}
          </span>
          <p className="text-xl font-extrabold text-foreground mt-0.5">
            {pausedWorkspacesCount}
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-border/80 bg-card/90 backdrop-blur-md p-4 shadow-xs flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={tr("Tìm theo tên Workspace...", "Search by Workspace name...")}
            className="h-9 w-full rounded-xl border border-input bg-muted/40 pl-9 pr-4 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ArrowUpDown className="size-3.5" />
            <span>{tr("Sắp xếp:", "Sort by:")}</span>
          </div>
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as "createdAt_desc" | "createdAt_asc" | "name_asc" | "name_desc"
              )
            }
            className="h-9 rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary cursor-pointer"
          >
            <option value="createdAt_desc">{tr("Mới nhất (Giảm dần)", "Newest (Descending)")}</option>
            <option value="createdAt_asc">{tr("Cũ nhất (Tăng dần)", "Oldest (Ascending)")}</option>
            <option value="name_asc">{tr("Tên (A → Z)", "Name (A → Z)")}</option>
            <option value="name_desc">{tr("Tên (Z → A)", "Name (Z → A)")}</option>
          </select>

          <div className="flex items-center gap-1.5 text-xs text-muted-foreground sm:ml-1">
            <SlidersHorizontal className="size-3.5" />
            <span>{tr("Trạng thái:", "Status:")}</span>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary cursor-pointer"
          >
            <option value="ALL">
              {tr("Tất cả", "All")} ({totalDisplayCount})
            </option>
            <option value="ACTIVE">
              {tr("Đang hoạt động", "Active")} ({activeWorkspacesCount})
            </option>
            <option value="INACTIVE">
              {tr("Tạm dừng", "Paused")} ({pausedWorkspacesCount})
            </option>
          </select>

          {/* View Mode Toggle (List / Folder Grid) */}
          <div
            role="group"
            aria-label={tr("Chế độ hiển thị", "View mode")}
            className="inline-flex items-center rounded-full border border-border bg-muted/40 p-0.5 sm:ml-1"
          >
            <button
              type="button"
              onClick={() => setViewMode("list")}
              title={tr("Dạng danh sách", "List view")}
              aria-pressed={viewMode === "list"}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium transition-all cursor-pointer ${
                viewMode === "list"
                  ? "bg-primary/15 text-primary shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {viewMode === "list" && <Check className="size-3.5" />}
              <List className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              title={tr("Dạng thư mục", "Folder view")}
              aria-pressed={viewMode === "grid"}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium transition-all cursor-pointer ${
                viewMode === "grid"
                  ? "bg-primary/15 text-primary shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {viewMode === "grid" && <Check className="size-3.5" />}
              <LayoutGrid className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Workspace Folders Container */}
      {isLoading ? (
        <div className="rounded-2xl border border-border/80 bg-card/80 backdrop-blur-md p-6 shadow-xs min-h-[calc(100vh-370px)]">
          {viewMode === "list" ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-12 w-full rounded-xl bg-muted/50 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8 gap-4 sm:gap-6 justify-items-center">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <div key={n} className="flex flex-col items-center w-32 sm:w-36 animate-pulse space-y-2.5 p-1.5">
                  <div className="size-24 sm:size-28 rounded-2xl bg-muted/50 border border-border/40" />
                  <div className="h-3.5 w-20 rounded bg-muted/70" />
                  <div className="h-2.5 w-14 rounded bg-muted/40" />
                </div>
              ))}
            </div>
          )}
        </div>
      ) : displayedWorkspaces.length > 0 ? (
        <div className="rounded-2xl border border-border/80 bg-card/80 backdrop-blur-md shadow-xs overflow-hidden flex flex-col justify-between min-h-[calc(100vh-370px)]">
          {viewMode === "grid" ? (
            <div className="p-5 sm:p-6 flex-1">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8 gap-4 sm:gap-6 justify-items-center">
                {displayedWorkspaces.map((ws) => (
                  <WorkspaceCard
                    key={ws.id}
                    workspace={ws}
                    basePath={basePath}
                    onAssignUser={(target) => setSelectedWorkspaceForAssign(target)}
                    onEdit={
                      canEditWorkspace
                        ? (target) => setSelectedWorkspaceForEdit(target)
                        : undefined
                    }
                    onToggleStatus={
                      canEditWorkspace
                        ? (target) => setSelectedWorkspaceForDelete(target)
                        : undefined
                    }
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/70 bg-muted/30 text-left text-xs font-semibold text-muted-foreground">
                    <th className="px-5 py-3">{tr("Tên Workspace", "Name")}</th>
                    <th className="px-4 py-3">{tr("Mô tả", "Description")}</th>
                    <th className="px-4 py-3">{tr("Thành viên", "Members")}</th>
                    <th className="px-4 py-3">{tr("Trạng thái", "Status")}</th>
                    <th className="px-4 py-3">{tr("Ngày tạo", "Created At")}</th>
                    {canEditWorkspace && (
                      <th className="px-5 py-3 text-right">{tr("Thao tác", "Actions")}</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {displayedWorkspaces.map((ws) => {
                    const isWsActive = ws.isActive === "active";
                    const memberCount = (ws.workspaceUsers || []).length;
                    const currentUserId = user?.id;
                    const currentUserEmail = user?.email;
                    const isCurrentUserWsManager = (ws.workspaceUsers || []).some((u) => {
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
                    const formattedDate = new Date(ws.createdAt).toLocaleDateString(
                      isEnglish ? "en-GB" : "vi-VN",
                      { day: "2-digit", month: "2-digit", year: "numeric" }
                    );

                    return (
                      <tr
                        key={ws.id}
                        onClick={() => navigate(`${basePath}/${ws.id}`)}
                        className="group hover:bg-muted/40 transition-colors cursor-pointer"
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3 min-w-[180px]">
                            <div
                              className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                                !isWsActive
                                  ? "bg-muted text-muted-foreground"
                                  : isCurrentUserWsManager
                                  ? "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400"
                                  : "bg-primary/10 text-primary"
                              }`}
                            >
                              <Folder className="size-4" />
                            </div>
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-semibold text-foreground group-hover:text-primary transition-colors truncate max-w-[200px]">
                                {ws.name}
                              </span>
                              {isCurrentUserWsManager && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25 px-2 py-0.5 text-[10px] font-semibold shrink-0">
                                  <ShieldCheck className="size-2.5" />
                                  {tr("WS bạn quản lý", "Managed by You")}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground max-w-[260px] truncate">
                          {ws.description || "—"}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">
                          <div className="inline-flex items-center gap-1.5">
                            <Users className="size-3.5" />
                            <span>{memberCount}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              isWsActive
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                                : "bg-muted text-muted-foreground border border-border"
                            }`}
                          >
                            <span
                              className={`size-1.5 rounded-full ${
                                isWsActive ? "bg-emerald-500" : "bg-muted-foreground"
                              }`}
                            />
                            {isWsActive
                              ? tr("Đang hoạt động", "Active")
                              : tr("Tạm dừng", "Paused")}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">
                          {formattedDate}
                        </td>
                        {canEditWorkspace && (
                          <td
                            className="px-5 py-3 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-8 cursor-pointer"
                                title={tr("Thêm thành viên", "Assign user")}
                                onClick={() => setSelectedWorkspaceForAssign(ws)}
                              >
                                <UserPlus className="size-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-8 cursor-pointer"
                                title={tr("Chỉnh sửa", "Edit")}
                                onClick={() => setSelectedWorkspaceForEdit(ws)}
                              >
                                <Edit3 className="size-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-8 cursor-pointer"
                                title={tr("Đổi trạng thái", "Toggle status")}
                                onClick={() => setSelectedWorkspaceForDelete(ws)}
                              >
                                <Power className="size-3.5" />
                              </Button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border/70 bg-muted/20 px-6 py-3.5">
            <div className="text-xs text-muted-foreground">
              {tr("Hiển thị", "Showing")}{" "}
              <strong className="text-foreground">
                {paginationMeta.totalItems === 0
                  ? 0
                  : (paginationMeta.currentPage - 1) * paginationMeta.itemsPerPage + 1}
              </strong>{" "}
              -{" "}
              <strong className="text-foreground">
                {Math.min(
                  paginationMeta.currentPage * paginationMeta.itemsPerPage,
                  paginationMeta.totalItems
                )}
              </strong>{" "}
              {tr("trong tổng số", "of")}{" "}
              <strong className="text-foreground">
                {paginationMeta.totalItems}
              </strong>{" "}
              {tr("Không gian làm việc", "Workspaces")}
            </div>

            <Pagination
              meta={paginationMeta}
              onPageChange={(page) => setCurrentPage(page)}
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-border rounded-3xl bg-muted/10">
          <div className="p-3 rounded-2xl bg-primary/10 text-primary border border-primary/20 mb-3">
            <FolderPlus className="size-8" />
          </div>
          <h3 className="text-sm font-bold text-foreground">
            {searchTerm
              ? tr("Không tìm thấy Không gian làm việc nào", "No Workspaces found")
              : isAdminPath
              ? tr("Chưa có Không gian làm việc nào trong hệ thống", "No Workspaces in the system yet")
              : tr("Bạn chưa được gán vào Không gian làm việc nào", "You have not been assigned to any Workspace yet")}
          </h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm">
            {searchTerm
              ? tr(
                  "Không có Workspace nào khớp với từ khóa tìm kiếm của bạn.",
                  "No Workspace matches your search keyword."
                )
              : isAdminPath
              ? tr(
                  "Hệ thống chưa có Workspace nào. Hãy tạo Workspace đầu tiên ngay bây giờ!",
                  "There are no Workspaces in the system yet. Create your first Workspace now!"
                )
              : tr(
                  "Tài khoản của bạn hiện chưa được gán vào Workspace nào. Vui lòng liên hệ Quản trị viên để được cấp quyền truy cập.",
                  "Your account is not assigned to any Workspace yet. Please contact an Administrator for access."
                )}
          </p>
          {!searchTerm && canCreateWorkspace && (
            <Button
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              className="mt-4 text-xs shadow-sm"
            >
              <FolderPlus className="mr-2 size-3.5" />
              {tr("Tạo Workspace đầu tiên", "Create First Workspace")}
            </Button>
          )}
        </div>
      )}

      {/* Modals */}
      {canCreateWorkspace && (
        <CreateWorkspaceModal
          open={isCreateOpen}
          onOpenChange={setIsCreateOpen}
        />
      )}

      <EditWorkspaceModal
        workspace={selectedWorkspaceForEdit}
        open={!!selectedWorkspaceForEdit}
        onOpenChange={(open) => {
          if (!open) setSelectedWorkspaceForEdit(null);
        }}
      />

      <DeleteWorkspaceModal
        workspace={selectedWorkspaceForDelete}
        open={!!selectedWorkspaceForDelete}
        onOpenChange={(open) => {
          if (!open) setSelectedWorkspaceForDelete(null);
        }}
      />

      {selectedWorkspaceForAssign && (
        <AssignUserModal
          workspaceId={selectedWorkspaceForAssign.id}
          workspaceName={selectedWorkspaceForAssign.name}
          existingUsers={selectedWorkspaceForAssign.workspaceUsers}
          open={!!selectedWorkspaceForAssign}
          onOpenChange={(open) => {
            if (!open) setSelectedWorkspaceForAssign(null);
          }}
        />
      )}
    </div>
  );
}
