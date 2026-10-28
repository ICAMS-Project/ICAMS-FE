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
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useWorkspaceDetail } from "../hooks";
import {
  useWorkspaceMeetingRecords,
  CreateMeetingRecordModal,
  MeetingRecordTable,
} from "@/features/meeting-records";
import { WorkspaceUserTable } from "../components/WorkspaceUserTable";
import { AssignUserModal } from "../components/AssignUserModal";
import { EditWorkspaceModal } from "../components/EditWorkspaceModal";
import { DeleteWorkspaceModal } from "../components/DeleteWorkspaceModal";

export default function WorkspaceDetail() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith("/admin");
  const backPath = isAdminPath ? "/admin/workspaces" : "/workspaces";

  const { data: workspace, isLoading } = useWorkspaceDetail(id || "");
  const {
    data: meetingRecords = [],
    isLoading: isLoadingMeetings,
  } = useWorkspaceMeetingRecords(id);

  const [activeTab, setActiveTab] = useState<"meetings" | "members">("meetings");
  const [meetingSearch, setMeetingSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isCreateMeetingOpen, setIsCreateMeetingOpen] = useState(false);

  const filteredMeetings = useMemo(() => {
    return meetingRecords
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
  }, [meetingRecords, meetingSearch, statusFilter]);

  if (isLoading) {
    return (
      <div className="flex h-96 w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-xs font-semibold text-muted-foreground">
            Đang tải dữ liệu Workspace...
          </p>
        </div>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="p-8 max-w-4xl mx-auto text-center space-y-4">
        <h2 className="text-base font-bold text-foreground">Không tìm thấy Không gian làm việc</h2>
        <p className="text-xs text-muted-foreground">
          Workspace có thể đã bị xóa hoặc bạn không có quyền truy cập.
        </p>
        <Link to={backPath}>
          <Button variant="outline" size="sm">
            <ArrowLeft className="mr-2 size-3.5" />
            Quay lại danh sách
          </Button>
        </Link>
      </div>
    );
  }

  const users = workspace.workspaceUsers || [];
  const workspaceCode = `WS-${workspace.name.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 7) || "ORG"}`;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Back Link */}
      <div>
        <Link
          to={backPath}
          className="inline-flex items-center text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="mr-1.5 size-4" />
          Quay lại danh sách Workspace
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
                "Nghiên cứu & phát triển tính năng, quản trị lộ trình sản phẩm và các phiên họp tổ chức."}
            </p>
          </div>
        </div>

        {/* Top-Right Action Buttons */}
        <div className="flex items-center gap-2.5 shrink-0 self-start md:self-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditOpen(true)}
            className="text-xs h-9 rounded-xl border-border/80 hover:bg-muted"
          >
            <Edit3 className="mr-1.5 size-3.5" />
            Chỉnh sửa Workspace
          </Button>

          <Button
            size="sm"
            onClick={() => setIsCreateMeetingOpen(true)}
            className="text-xs h-9 rounded-xl shadow-xs bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
          >
            <Plus className="mr-1.5 size-3.5" />
            Tạo Cuộc Họp
          </Button>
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
          <span>Danh Sách Cuộc Họp ({meetingRecords.length})</span>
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
          <span>Thành Viên Trực Thuộc ({users.length})</span>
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
                placeholder="Tìm kiếm cuộc họp trong workspace này..."
                className="h-9 w-full rounded-xl border border-input bg-muted/30 pl-9 pr-4 text-xs outline-none focus:border-primary focus:bg-background transition-colors"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary"
              >
                <option value="ALL">Tất cả trạng thái ({meetingRecords.length})</option>
                <option value="active">
                  Đang hoạt động ({meetingRecords.filter((m) => m.status === "active").length})
                </option>
                <option value="inactive">
                  Tạm ngưng ({meetingRecords.filter((m) => m.status !== "active").length})
                </option>
              </select>
            </div>
          </div>

          {/* Meetings Data Table */}
          {isLoadingMeetings ? (
            <div className="flex h-48 w-full items-center justify-center">
              <div className="flex flex-col items-center gap-2">
                <div className="size-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <p className="text-xs text-muted-foreground">Đang tải danh sách cuộc họp...</p>
              </div>
            </div>
          ) : filteredMeetings.length > 0 ? (
            <MeetingRecordTable
              meetingRecords={filteredMeetings}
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
                  ? "Không tìm thấy cuộc họp phù hợp"
                  : "Chưa có cuộc họp nào"}
              </h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                {meetingSearch || statusFilter !== "ALL"
                  ? "Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái."
                  : "Không gian làm việc này hiện chưa có phiên họp nào được tạo."}
              </p>
              <Button
                size="sm"
                onClick={() => setIsCreateMeetingOpen(true)}
                className="mt-4 text-xs h-9 rounded-xl shadow-xs"
              >
                <Plus className="mr-1.5 size-3.5" />
                Tạo cuộc họp đầu tiên
              </Button>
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
                Danh sách Thành viên Workspace ({users.length})
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Danh sách người dùng đã được gán vào không gian làm việc này.
              </p>
            </div>

            <Button
              size="sm"
              onClick={() => setIsAssignOpen(true)}
              className="text-xs h-9 rounded-xl shadow-xs"
            >
              <UserPlus className="mr-1.5 size-3.5" />
              Thêm người dùng
            </Button>
          </div>

          <WorkspaceUserTable workspaceUsers={users} workspaceId={workspace.id} />
        </div>
      )}

      {/* Modals */}
      <CreateMeetingRecordModal
        workspaceId={workspace.id}
        workspaceName={workspace.name}
        open={isCreateMeetingOpen}
        onOpenChange={setIsCreateMeetingOpen}
      />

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

