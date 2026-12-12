import { useState, useMemo } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  Folder,
  UserPlus,
  Users,
  Calendar,
  Edit3,
  Plus,
  Search,
  ShieldAlert,
  Repeat,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { useWorkspaceDetail, useMyWorkspaces } from "../hooks";
import { useAuthStore } from "@/features/auth/store";
import { isSystemAdmin, isCustomer, isManager } from "@/shared/utils/role";
import {
  useWorkspaceMeetingInformation,
  useMyMeetings,
  CreateMeetingInformationModal,
  MeetingInformationTable,
} from "@/features/meeting-information";
import { RecurringMeetingFormModal } from "@/features/recurring-meetings";
import { WorkspaceUserTable } from "../components/WorkspaceUserTable";
import { AssignUserModal } from "../components/AssignUserModal";
import { EditWorkspaceModal } from "../components/EditWorkspaceModal";
import { DeleteWorkspaceModal } from "../components/DeleteWorkspaceModal";
import { useTranslation } from "@/shared/i18n";

export default function WorkspaceDetail() {
  const { id } = useParams<{ id: string }>();
  const { t, tr } = useTranslation();
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith("/admin");
  const backPath = isAdminPath ? "/admin/workspaces" : "/workspaces";

  const { user, role, userId: storeUserId } = useAuthStore();
  const currentUserId = String(user?.id || storeUserId || "").trim();
  const isAdmin = isSystemAdmin(user?.role || role);
  const canEditWorkspace = isAdmin && !isCustomer(user?.role || role);

  const { data: workspace, isLoading, isError } = useWorkspaceDetail(id || "");
  const { data: rawMyWorkspaces, isLoading: isLoadingMyWorkspaces } = useMyWorkspaces();

  const myWorkspaces = useMemo(() => {
    if (Array.isArray(rawMyWorkspaces)) return rawMyWorkspaces;
    const wrapped = rawMyWorkspaces as unknown as { data?: unknown } | undefined;
    return Array.isArray(wrapped?.data) ? (wrapped.data as Array<{ id: string }>) : [];
  }, [rawMyWorkspaces]);

  const isWorkspaceMember = useMemo(() => {
    if (isAdmin) return true;
    if (!id || !currentUserId) return false;

    const inMyWorkspaces = myWorkspaces.some((w) => String(w.id) === String(id));
    if (inMyWorkspaces) return true;

    if (workspace) {
      const wsCreatorId = String(
        (workspace as unknown as { creatorId?: string }).creatorId || ""
      ).trim();
      if (wsCreatorId && wsCreatorId === currentUserId) return true;

      const usersList = workspace.workspaceUsers || [];
      if (usersList.some((u) => String(u.userId) === currentUserId)) return true;
    }

    return false;
  }, [isAdmin, id, currentUserId, myWorkspaces, workspace]);

  // Chỉ Workspace role là Manager mới được tạo mới thông tin cuộc họp
  const canCreateMeeting = useMemo(() => {
    if (!workspace || !currentUserId) return false;
    const wsUsers = workspace.workspaceUsers || [];
    const currentMember = wsUsers.find(
      (u) => String(u.userId || u.user?.id) === currentUserId
    );
    return Boolean(currentMember && isManager(currentMember.workspaceRole));
  }, [workspace, currentUserId]);

  const useMyMeetingsApi = !isAdminPath;
  const adminMeetingsQuery = useWorkspaceMeetingInformation(id, {
    enabled: Boolean(id) && !useMyMeetingsApi && (isAdmin || isWorkspaceMember),
  });
  const myMeetingsQuery = useMyMeetings(
    { workspaceId: id, page: 1, limit: 100 },
    {
      enabled: Boolean(id) && useMyMeetingsApi && (isAdmin || isWorkspaceMember),
    }
  );

  const meetingInformation = useMemo(() => {
    const raw = useMyMeetingsApi
      ? myMeetingsQuery.data
      : adminMeetingsQuery.data;
    const list = Array.isArray(raw)
      ? raw
      : Array.isArray((raw as unknown as { data?: unknown })?.data)
      ? ((raw as unknown as { data: typeof adminMeetingsQuery.data }).data ?? [])
      : [];
    if (useMyMeetingsApi) {
      // Các cuộc họp đã xóa (status: "inactive") không hiển thị ở danh sách cuộc họp của workspace (chuyển vào Thùng rác của WS Manager)
      return list.filter((m) => m.status?.toLowerCase() !== "inactive");
    }
    return list;
  }, [useMyMeetingsApi, myMeetingsQuery.data, adminMeetingsQuery.data]);

  const isLoadingMeetings = useMyMeetingsApi
    ? myMeetingsQuery.isLoading
    : adminMeetingsQuery.isLoading;

  const [activeTab, setActiveTab] = useState<"meetings" | "members">("meetings");
  const [meetingSearch, setMeetingSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isCreateMeetingOpen, setIsCreateMeetingOpen] = useState(false);
  const [isCreateRecurringOpen, setIsCreateRecurringOpen] = useState(false);

  const filteredMeetings = useMemo(() => {
    return meetingInformation
      .filter((meeting) => {
        const matchSearch =
          meeting.title.toLowerCase().includes(meetingSearch.toLowerCase()) ||
          (meeting.description &&
            meeting.description.toLowerCase().includes(meetingSearch.toLowerCase()));
        const matchStatus =
          statusFilter === "ALL" || meeting.status === statusFilter;
        return matchSearch && matchStatus;
      })
      .sort((a, b) => {
        const timeA = new Date(a.createdAt || a.scheduledStart || 0).getTime();
        const timeB = new Date(b.createdAt || b.scheduledStart || 0).getTime();
        return timeB - timeA;
      });
  }, [meetingInformation, meetingSearch, statusFilter]);

  if (isLoading || (!isAdmin && !isWorkspaceMember && isLoadingMyWorkspaces && !isError)) {
    return (
      <div className="flex h-96 w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-xs font-semibold text-muted-foreground">
            {t("workspaceDetail.loading")}
          </p>
        </div>
      </div>
    );
  }

  if (!isAdmin && !isWorkspaceMember) {
    return (
      <div className="p-8 max-w-2xl mx-auto text-center space-y-4">
        <div className="size-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
          <ShieldAlert className="size-6" />
        </div>
        <h2 className="text-base font-bold text-foreground">
          {tr("Không có quyền truy cập Workspace", "Workspace Access Denied")}
        </h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {tr(
            "Bạn không phải là thành viên của Không gian làm việc này hoặc Workspace không tồn tại.",
            "You are not a member of this Workspace or it does not exist."
          )}
        </p>
        <Link to={backPath}>
          <Button variant="outline" size="sm">
            <ArrowLeft className="mr-2 size-3.5" />
            {t("workspaceDetail.backToList")}
          </Button>
        </Link>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="p-8 max-w-4xl mx-auto text-center space-y-4">
        <h2 className="text-base font-bold text-foreground">{t("workspaceDetail.notFoundTitle")}</h2>
        <p className="text-xs text-muted-foreground">
          {t("workspaceDetail.notFoundDesc")}
        </p>
        <Link to={backPath}>
          <Button variant="outline" size="sm">
            <ArrowLeft className="mr-2 size-3.5" />
            {t("workspaceDetail.backToList")}
          </Button>
        </Link>
      </div>
    );
  }

  const users = workspace.workspaceUsers || [];
  const workspaceCode = `WS-${workspace.name.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 7) || "ORG"}`;

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Back Link */}
      <div>
        <Link
          to={backPath}
          className="inline-flex items-center text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="mr-1.5 size-4" />
          {t("workspaceDetail.backToWorkspaces")}
        </Link>
      </div>

      {/* ================= WORKSPACE HEADER (MATCHING IMAGE 2) ================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2">
        <div className="flex items-start gap-3.5">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800/60 mt-0.5">
            <Folder className="size-6" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {workspace.name}
              </h1>
              <span className="text-xs font-mono font-medium text-muted-foreground">
                ({workspaceCode})
              </span>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
              {workspace.description ||
                t("workspaceDetail.defaultDescription")}
            </p>
          </div>
        </div>

        {/* Top-Right Action Buttons */}
        <div className="flex items-center gap-2.5 shrink-0 self-start md:self-center">
          {canEditWorkspace && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditOpen(true)}
              className="text-xs h-9 rounded-xl border-border/80 hover:bg-muted"
            >
              <Edit3 className="mr-1.5 size-3.5" />
              {t("workspaceDetail.editWorkspace")}
            </Button>
          )}

          {canCreateMeeting && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  className="text-xs h-9 rounded-xl shadow-xs bg-primary hover:bg-primary/90 text-primary-foreground font-semibold gap-1.5 cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  <span>{t("workspaceDetail.createMeeting")}</span>
                  <ChevronDown className="size-3.5 opacity-80" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem
                  onClick={() => setIsCreateMeetingOpen(true)}
                  className="gap-2 cursor-pointer text-xs py-2"
                >
                  <Calendar className="size-4 text-primary" />
                  <span>{tr("Tạo cuộc họp bình thường", "Create Normal Meeting")}</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setIsCreateRecurringOpen(true)}
                  className="gap-2 cursor-pointer text-xs py-2"
                >
                  <Repeat className="size-4 text-primary" />
                  <span>{tr("Tạo cuộc họp định kỳ", "Create Recurring Meeting")}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* ================= TABS NAVIGATION (MATCHING IMAGE 2) ================= */}
      <div className="border-b border-border/70 flex items-center gap-8">
        <button
          onClick={() => setActiveTab("meetings")}
          className={`flex items-center gap-2 py-3.5 text-sm font-bold border-b-2 transition-all cursor-pointer outline-none ${
            activeTab === "meetings"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Calendar className="size-4" />
          <span>{t("workspaceDetail.meetingsTab")} ({meetingInformation.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("members")}
          className={`flex items-center gap-2 py-3.5 text-sm font-bold border-b-2 transition-all cursor-pointer outline-none ${
            activeTab === "members"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Users className="size-4" />
          <span>{t("workspaceDetail.membersTab")} ({users.length})</span>
        </button>
      </div>

      {/* ================= TAB 1: DANH SÁCH CUỘC HỌP ================= */}
      {activeTab === "meetings" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Search & Filter Bar */}
          <div className="rounded-2xl border border-border/70 bg-card p-3 shadow-2xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                type="text"
                value={meetingSearch}
                onChange={(e) => setMeetingSearch(e.target.value)}
                placeholder={t("workspaceDetail.searchMeetings")}
                className="h-9 w-full rounded-xl border border-input bg-muted/30 pl-9 pr-4 text-xs outline-none focus:border-primary focus:bg-background transition-colors"
              />
            </div>

            {!useMyMeetingsApi && (
              <div className="flex items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-9 rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary"
                >
                  <option value="ALL">{t("workspaceDetail.allStatuses")} ({meetingInformation.length})</option>
                  <option value="active">
                    {t("workspaceDetail.statusActive")} ({meetingInformation.filter((m) => m.status === "active").length})
                  </option>
                  <option value="inactive">
                    {t("workspaceDetail.statusInactive")} ({meetingInformation.filter((m) => m.status !== "active").length})
                  </option>
                </select>
              </div>
            )}
          </div>

          {/* Meetings Data Table */}
          {isLoadingMeetings ? (
            <div className="flex h-48 w-full items-center justify-center">
              <div className="flex flex-col items-center gap-2">
                <div className="size-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <p className="text-xs text-muted-foreground">{t("workspaceDetail.loadingMeetings")}</p>
              </div>
            </div>
          ) : filteredMeetings.length > 0 ? (
            <MeetingInformationTable
              meetingInformation={filteredMeetings}
              workspaceName={workspace.name}
              workspaceUsers={users}
              workspaceId={workspace.id}
            />
          ) : (
            <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-border rounded-3xl bg-muted/10">
              <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-600 mb-3">
                <Calendar className="size-7" />
              </div>
              <h3 className="text-sm font-bold text-foreground">
                {meetingSearch || statusFilter !== "ALL"
                  ? t("workspaceDetail.noMatchingMeetings")
                  : t("workspaceDetail.noMeetings")}
              </h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                {meetingSearch || statusFilter !== "ALL"
                  ? t("workspaceDetail.noMatchingMeetingsDesc")
                  : t("workspaceDetail.noMeetingsDesc")}
              </p>
              {canCreateMeeting && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="sm"
                      className="mt-4 text-xs h-9 rounded-xl shadow-xs gap-1.5 cursor-pointer"
                    >
                      <Plus className="size-3.5" />
                      <span>{t("workspaceDetail.createFirstMeeting")}</span>
                      <ChevronDown className="size-3.5 opacity-80" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="center" className="w-56">
                    <DropdownMenuItem
                      onClick={() => setIsCreateMeetingOpen(true)}
                      className="gap-2 cursor-pointer text-xs py-2"
                    >
                      <Calendar className="size-4 text-primary" />
                      <span>{tr("Tạo cuộc họp bình thường", "Create Normal Meeting")}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setIsCreateRecurringOpen(true)}
                      className="gap-2 cursor-pointer text-xs py-2"
                    >
                      <Repeat className="size-4 text-primary" />
                      <span>{tr("Tạo cuộc họp định kỳ", "Create Recurring Meeting")}</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 2: THÀNH VIÊN TRỰC THUỘC ================= */}
      {activeTab === "members" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-foreground">
                {t("workspaceDetail.membersTitle")} ({users.length})
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t("workspaceDetail.membersDesc")}
              </p>
            </div>

            <Button
              size="sm"
              onClick={() => setIsAssignOpen(true)}
              className="text-xs h-9 rounded-xl shadow-xs"
            >
              <UserPlus className="mr-1.5 size-3.5" />
              {t("workspaceDetail.addUser")}
            </Button>
          </div>

          <WorkspaceUserTable
            workspaceUsers={users}
            workspaceId={workspace.id}
            isAdminView={isAdminPath}
          />
        </div>
      )}

      {/* Modals */}
      {canCreateMeeting && (
        <>
          <CreateMeetingInformationModal
            workspaceId={workspace.id}
            workspaceName={workspace.name}
            open={isCreateMeetingOpen}
            onOpenChange={setIsCreateMeetingOpen}
          />
          <RecurringMeetingFormModal
            open={isCreateRecurringOpen}
            onOpenChange={setIsCreateRecurringOpen}
            defaultWorkspaceId={workspace.id}
          />
        </>
      )}

      <EditWorkspaceModal
        workspace={workspace}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
      />

      <DeleteWorkspaceModal
        workspace={workspace}
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
      />

      <AssignUserModal
        workspaceId={workspace.id}
        workspaceName={workspace.name}
        existingUsers={workspace.workspaceUsers}
        open={isAssignOpen}
        onOpenChange={setIsAssignOpen}
      />
    </div>
  );
}

