import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  Shield,
  CheckCircle2,
  Calendar,
  Clock,
  FolderKanban,
  Mic,
  Headphones,
  Bell,
  ChevronRight,
  Edit3,
  RefreshCw,
  Plus,
} from "lucide-react";
import { useGetMeQuery } from "@/features/auth/hooks/useAuthQuery";
import { useAuthStore } from "@/features/auth/store";
import { EditProfileModal } from "@/features/auth/components/EditProfileModal";
import { useMyWorkspaces } from "@/features/workspaces/hooks";
import { useVoiceSamples } from "@/features/voice-samples/hooks/useVoiceSamples";
import { useTicketRooms } from "@/features/ticket-rooms/hooks";
import { useNotifications } from "@/features/notifications/hooks";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";

export default function DashboardPage() {
  const { tr, isEnglish } = useTranslation();
  const {
    data: meUser,
    isLoading: isLoadingMe,
    refetch: refetchMe,
    isFetching: isFetchingMe,
  } = useGetMeQuery();
  const storeUser = useAuthStore((state) => state.user);
  const currentUser = meUser || storeUser;

  const {
    data: myWorkspaces = [],
    isLoading: isLoadingWorkspaces,
    refetch: refetchWorkspaces,
    isFetching: isFetchingWorkspaces,
  } = useMyWorkspaces();

  const {
    data: allVoiceSamples = [],
    isLoading: isLoadingVoice,
    refetch: refetchVoice,
  } = useVoiceSamples();

  const {
    data: ticketRooms = [],
    isLoading: isLoadingTickets,
    refetch: refetchTickets,
  } = useTicketRooms();

  const {
    notifications,
    unreadCount,
    total: totalNotifications,
    isLoading: isLoadingNotifications,
    refetch: refetchNotifications,
  } = useNotifications({ page: 1, limit: 5 });

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const isRefreshing = isFetchingMe || isFetchingWorkspaces;

  const handleRefreshAll = () => {
    refetchMe();
    refetchWorkspaces();
    refetchVoice();
    refetchTickets();
    refetchNotifications();
  };

  // Lọc hồ sơ giọng nói thực tế của chính tài khoản đang đăng nhập (loại bỏ các mẫu đã xóa)
  const myVoiceSamples = useMemo(() => {
    if (!currentUser || !Array.isArray(allVoiceSamples)) return [];

    const currentUserId = currentUser.id ? String(currentUser.id).trim() : "";
    const currentUserEmail = (currentUser.email || "").trim().toLowerCase();
    const currentUserFullName = (currentUser.fullName || "").trim().toLowerCase();

    return allVoiceSamples
      .filter((s) => s.sampleStatus?.trim().toLowerCase() !== "deleted")
      .filter((s) => {
        const sampleUserId = s.userId ? String(s.userId).trim() : "";
        const sampleObjUserId = s.user?.id ? String(s.user.id).trim() : "";
        const sampleSpeakerId = s.speakerId ? String(s.speakerId).trim() : "";
        const sampleSpeakerObjId = s.speaker?.id ? String(s.speaker.id).trim() : "";

        if (currentUserId) {
          if (
            (sampleUserId && sampleUserId === currentUserId) ||
            (sampleObjUserId && sampleObjUserId === currentUserId) ||
            (sampleSpeakerId && sampleSpeakerId === currentUserId) ||
            (sampleSpeakerObjId && sampleSpeakerObjId === currentUserId)
          ) {
            return true;
          }
        }

        const sampleEmail = (s.user?.email || s.speaker?.email || "").trim().toLowerCase();
        if (currentUserEmail && sampleEmail) {
          return sampleEmail === currentUserEmail;
        }

        if (s.storageObject?.uploadedBy) {
          const uploadedBy = String(s.storageObject.uploadedBy).trim();
          if (
            (currentUserId && uploadedBy === currentUserId) ||
            (currentUserEmail && uploadedBy.toLowerCase() === currentUserEmail)
          ) {
            return true;
          }
        }

        const hasDifferentUserId =
          Boolean(currentUserId) &&
          Boolean(sampleUserId || sampleObjUserId) &&
          sampleUserId !== currentUserId &&
          sampleObjUserId !== currentUserId;

        if (!hasDifferentUserId && currentUserFullName) {
          const sampleName = (s.user?.fullName || s.speaker?.fullName || "").trim().toLowerCase();
          if (sampleName && sampleName === currentUserFullName) {
            return true;
          }
        }

        return false;
      });
  }, [allVoiceSamples, currentUser]);

  const roleName =
    typeof currentUser?.role === "object"
      ? currentUser.role.name
      : currentUser?.role || tr("Thành viên", "Member");

  const initials = currentUser?.fullName
    ? currentUser.fullName
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .slice(-2)
        .join("")
        .toUpperCase()
    : currentUser?.email
      ? currentUser.email.charAt(0).toUpperCase()
      : "U";

  const formatDateTime = (dateString?: string) => {
    if (!dateString) return tr("Chưa cập nhật", "Not updated");
    try {
      return new Date(dateString).toLocaleDateString(isEnglish ? "en-GB" : "vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  const activeWorkspacesCount = myWorkspaces.filter((w) => w.isActive === "active").length;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto animate-in fade-in duration-300">
      {/* ================= HERO WELCOME & ACCOUNT HEADER ================= */}
      <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-r from-card via-card to-primary/5 p-6 sm:p-8 shadow-sm">
        <div className="absolute right-0 top-0 -mr-16 -mt-16 size-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <Avatar className="size-16 sm:size-20 rounded-2xl ring-4 ring-background shadow-md shrink-0">
              <AvatarImage src="" alt={currentUser?.fullName || "Avatar"} />
              <AvatarFallback className="bg-primary/10 text-primary text-xl sm:text-2xl font-bold rounded-2xl">
                {initials}
              </AvatarFallback>
            </Avatar>

            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary border border-primary/20">
                  {tr("Bảng điều khiển cá nhân", "Personal Dashboard")}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <CheckCircle2 className="size-3" />
                  {currentUser?.isActive === "active"
                    ? tr("Đang hoạt động", "Active")
                    : tr("Đã kích hoạt", "Activated")}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground uppercase tracking-wider border border-border">
                  <Shield className="size-3 text-primary" />
                  {roleName}
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground truncate">
                {tr("Xin chào", "Welcome")},{" "}
                {currentUser?.fullName || currentUser?.email || tr("Người dùng", "User")}!
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {currentUser?.email && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="size-3.5 text-primary" />
                    {currentUser.email}
                  </span>
                )}
                {currentUser?.phoneNumber && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="size-3.5 text-primary" />
                    {currentUser.phoneNumber}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefreshAll}
              disabled={isRefreshing}
              className="h-9 text-xs rounded-xl gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              <span>{tr("Làm mới", "Refresh")}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsEditModalOpen(true)}
              className="h-9 text-xs rounded-xl gap-1.5 cursor-pointer"
            >
              <Edit3 className="size-3.5 text-primary" />
              <span>{tr("Cập nhật hồ sơ", "Edit Profile")}</span>
            </Button>

            <Button asChild size="sm" className="h-9 text-xs rounded-xl gap-1.5 shadow-xs">
              <Link to="/workspaces">
                <FolderKanban className="size-3.5" />
                <span>{tr("Vào Workspace", "Go to Workspaces")}</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* ================= REAL ACCOUNT KPI CARDS ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Workspaces */}
        <Link
          to="/workspaces"
          className="group rounded-2xl border border-border/80 bg-card p-5 shadow-2xs hover:border-primary/40 hover:shadow-md transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="size-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <FolderKanban className="size-5" />
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              {activeWorkspacesCount} {tr("hoạt động", "active")}
            </span>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              {tr("Không gian làm việc của tôi", "My Workspaces")}
            </p>
            <p className="text-2xl font-extrabold text-foreground mt-0.5">
              {isLoadingWorkspaces ? "..." : myWorkspaces.length}
            </p>
          </div>
        </Link>

        {/* KPI 2: Voice Profiles */}
        <Link
          to="/voice-samples"
          className="group rounded-2xl border border-border/80 bg-card p-5 shadow-2xs hover:border-primary/40 hover:shadow-md transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="size-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Mic className="size-5" />
            </div>
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                myVoiceSamples.length > 0
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
              }`}
            >
              {myVoiceSamples.length > 0
                ? tr("Đã đăng ký mẫu giọng", "Voice registered")
                : tr("Chưa có mẫu giọng", "No voice sample")}
            </span>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              {tr("Hồ sơ giọng nói cá nhân", "Personal Voice Profiles")}
            </p>
            <p className="text-2xl font-extrabold text-foreground mt-0.5">
              {isLoadingVoice ? "..." : myVoiceSamples.length}
            </p>
          </div>
        </Link>

        {/* KPI 3: Support Tickets */}
        <Link
          to="/tickets"
          className="group rounded-2xl border border-border/80 bg-card p-5 shadow-2xs hover:border-primary/40 hover:shadow-md transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="size-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Headphones className="size-5" />
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">
              {ticketRooms.filter((t) => t.status === "open" || t.status === "in_progress").length}{" "}
              {tr("đang mở", "open")}
            </span>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              {tr("Phòng hỗ trợ (Tickets)", "Support Tickets")}
            </p>
            <p className="text-2xl font-extrabold text-foreground mt-0.5">
              {isLoadingTickets ? "..." : ticketRooms.length}
            </p>
          </div>
        </Link>

        {/* KPI 4: Notifications */}
        <Link
          to="/notifications"
          className="group rounded-2xl border border-border/80 bg-card p-5 shadow-2xs hover:border-primary/40 hover:shadow-md transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Bell className="size-5" />
            </div>
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                unreadCount > 0
                  ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                  : "bg-muted text-muted-foreground border-border"
              }`}
            >
              {unreadCount} {tr("chưa đọc", "unread")}
            </span>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              {tr("Thông báo tài khoản", "Account Notifications")}
            </p>
            <p className="text-2xl font-extrabold text-foreground mt-0.5">
              {isLoadingNotifications ? "..." : totalNotifications}
            </p>
          </div>
        </Link>
      </div>

      {/* ================= MAIN CONTENT: 2 COLUMNS ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (5 Cols): REAL ACCOUNT DETAILS & VOICE PROFILE */}
        <div className="lg:col-span-5 space-y-6">
          {/* Card 1: Logged-in Account Profile Info */}
          <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-border/60 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <User className="size-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-foreground">
                    {tr("Thông tin tài khoản đăng nhập", "Logged-in Account Information")}
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    {tr("Dữ liệu đồng bộ trực tiếp từ tài khoản của bạn", "Synced directly from your account")}
                  </p>
                </div>
              </div>

              <Link
                to="/profile"
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
              >
                {tr("Hồ sơ", "Profile")} <ChevronRight className="size-3.5" />
              </Link>
            </div>

            {isLoadingMe && !currentUser ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                {tr("Đang tải thông tin tài khoản...", "Loading account information...")}
              </div>
            ) : (
              <div className="space-y-3.5 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-border/40">
                  <span className="text-muted-foreground">{tr("Họ và tên", "Full Name")}</span>
                  <span className="font-semibold text-foreground">
                    {currentUser?.fullName || tr("Chưa cập nhật", "Not updated")}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-border/40">
                  <span className="text-muted-foreground">{tr("Email đăng nhập", "Login Email")}</span>
                  <span className="font-semibold text-foreground truncate max-w-[220px]">
                    {currentUser?.email || "-"}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-border/40">
                  <span className="text-muted-foreground">{tr("Số điện thoại", "Phone Number")}</span>
                  <span className="font-semibold text-foreground">
                    {currentUser?.phoneNumber || tr("Chưa cập nhật", "Not updated")}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-border/40">
                  <span className="text-muted-foreground">{tr("Vai trò hệ thống", "System Role")}</span>
                  <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-bold uppercase text-[10px]">
                    {roleName}
                  </span>
                </div>

                <div className="pt-1 space-y-2 text-[11px] text-muted-foreground">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="size-3.5" />
                      {tr("Ngày tạo tài khoản:", "Created at:")}
                    </span>
                    <span className="font-medium text-foreground">
                      {formatDateTime(currentUser?.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="size-3.5" />
                      {tr("Cập nhật gần nhất:", "Last updated:")}
                    </span>
                    <span className="font-medium text-foreground">
                      {formatDateTime(currentUser?.updatedAt)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Card 2: Personal Voice Profile Status */}
          <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <Mic className="size-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-foreground">
                    {tr("Hồ sơ giọng nói của bạn", "Your Voice Profile")}
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    {tr("Dùng để AI nhận diện tên bạn trong cuộc họp", "Used by AI to identify you in meetings")}
                  </p>
                </div>
              </div>

              <Link
                to="/voice-samples"
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
              >
                {tr("Quản lý", "Manage")} <ChevronRight className="size-3.5" />
              </Link>
            </div>

            {isLoadingVoice ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                {tr("Đang kiểm tra hồ sơ giọng nói...", "Checking voice profiles...")}
              </div>
            ) : myVoiceSamples.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-5 text-center space-y-2.5 bg-muted/10">
                <p className="text-xs font-semibold text-foreground">
                  {tr("Tài khoản chưa đăng ký mẫu giọng nói", "No voice sample registered yet")}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {tr(
                    "Hãy tải lên hoặc ghi âm mẫu giọng của bạn để hệ thống tự động nhận diện người nói chính xác.",
                    "Upload or record your voice sample so the system can accurately identify you in meetings."
                  )}
                </p>
                <Button asChild size="sm" className="h-8 text-xs rounded-xl gap-1.5 mt-1">
                  <Link to="/voice-samples/upload">
                    <Plus className="size-3.5" />
                    <span>{tr("Đăng ký giọng nói ngay", "Register Voice Now")}</span>
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {myVoiceSamples.slice(0, 3).map((sample) => (
                  <div
                    key={sample.id}
                    className="p-3 rounded-2xl border border-border/70 bg-muted/20 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">
                        {sample.storageObject?.originalFileName || `Voice Profile #${String(sample.id).slice(0, 8)}`}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {sample.durationSeconds ? `${sample.durationSeconds}s • ` : ""}
                        {formatDateTime(sample.createdAt)}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                      {sample.sampleStatus || tr("Hoàn tất", "Completed")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (7 Cols): ASSIGNED WORKSPACES & RECENT NOTIFICATIONS */}
        <div className="lg:col-span-7 space-y-6">
          {/* Card 3: My Assigned Workspaces */}
          <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <FolderKanban className="size-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-foreground">
                    {tr("Không gian làm việc của tài khoản", "Your Assigned Workspaces")}
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    {tr(
                      "Danh sách các Workspace mà tài khoản của bạn đang tham gia",
                      "Workspaces your account is currently a member of"
                    )}
                  </p>
                </div>
              </div>

              <Link
                to="/workspaces"
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
              >
                {tr("Xem tất cả", "View all")} <ChevronRight className="size-3.5" />
              </Link>
            </div>

            {isLoadingWorkspaces ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                {tr("Đang tải danh sách Workspace...", "Loading Workspaces...")}
              </div>
            ) : myWorkspaces.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-8 text-center space-y-2.5 bg-muted/10">
                <p className="text-xs font-semibold text-foreground">
                  {tr(
                    "Tài khoản của bạn chưa tham gia Không gian làm việc nào",
                    "Your account has not joined any Workspace yet"
                  )}
                </p>
                <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                  {tr(
                    "Bạn có thể tạo mới Không gian làm việc hoặc liên hệ Quản lý để được thêm vào Workspace.",
                    "You can create a new Workspace or ask a Manager to add your account."
                  )}
                </p>
                <Button asChild size="sm" className="h-8 text-xs rounded-xl gap-1.5 mt-1">
                  <Link to="/workspaces">
                    <Plus className="size-3.5" />
                    <span>{tr("Đi tới trang Workspace", "Go to Workspaces")}</span>
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {myWorkspaces.slice(0, 6).map((ws) => {
                  const myMemberRecord = ws.workspaceUsers?.find(
                    (u) =>
                      (currentUser?.id && String(u.userId) === String(currentUser.id)) ||
                      (currentUser?.email &&
                        u.user?.email?.toLowerCase() === currentUser.email.toLowerCase())
                  );
                  const wsRole = myMemberRecord?.workspaceRole || (myMemberRecord as any)?.role;
                  const isManagerInWs =
                    wsRole?.toLowerCase() === "mana" ||
                    wsRole?.toLowerCase() === "manager" ||
                    wsRole?.toLowerCase() === "admin";

                  return (
                    <Link
                      key={ws.id}
                      to={`/workspaces/${ws.id}`}
                      className="group p-4 rounded-2xl border border-border/80 bg-muted/15 hover:bg-muted/40 hover:border-primary/40 transition-all flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">
                            {ws.name}
                          </h3>
                          <span
                            className={`size-2 rounded-full shrink-0 ${
                              ws.isActive === "active" ? "bg-emerald-500" : "bg-muted-foreground"
                            }`}
                          />
                        </div>
                        {ws.description && (
                          <p className="text-[11px] text-muted-foreground line-clamp-1">
                            {ws.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-border/50 text-[10px] text-muted-foreground">
                        <span>
                          {ws.workspaceUsers?.length || 0} {tr("thành viên", "members")}
                        </span>
                        {wsRole ? (
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold ${
                              isManagerInWs
                                ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {isManagerInWs
                              ? tr("Quản lý (Manager)", "Manager")
                              : tr("Thành viên", "Member")}
                          </span>
                        ) : (
                          <span>
                            {ws.createdAt
                              ? new Date(ws.createdAt).toLocaleDateString(
                                  isEnglish ? "en-GB" : "vi-VN"
                                )
                              : ""}
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Card 4: Recent Real Notifications of Account */}
          <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Bell className="size-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-foreground">
                    {tr("Thông báo gần đây của tài khoản", "Recent Account Notifications")}
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    {tr(
                      "Cập nhật mới nhất liên quan đến cuộc họp, biên bản và hỗ trợ của bạn",
                      "Latest updates related to your meetings, minutes, and support"
                    )}
                  </p>
                </div>
              </div>

              <Link
                to="/notifications"
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
              >
                {tr("Xem tất cả", "View all")} <ChevronRight className="size-3.5" />
              </Link>
            </div>

            {isLoadingNotifications ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                {tr("Đang tải thông báo...", "Loading notifications...")}
              </div>
            ) : notifications.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground bg-muted/10">
                {tr(
                  "Hiện tại tài khoản của bạn chưa có thông báo mới nào.",
                  "Your account currently has no notifications."
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {notifications.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-2xl border text-xs flex items-start justify-between gap-3 ${
                      !item.isRead
                        ? "bg-primary/5 border-primary/20"
                        : "bg-muted/15 border-border/70"
                    }`}
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        {!item.isRead && (
                          <span className="size-2 rounded-full bg-primary shrink-0" />
                        )}
                        <p className="font-semibold text-foreground truncate">{item.title}</p>
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-2">
                        {item.message}
                      </p>
                    </div>
                    <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString(
                            isEnglish ? "en-GB" : "vi-VN"
                          )
                        : ""}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <EditProfileModal
        open={isEditModalOpen}
        onOpenChange={setIsEditModalOpen}
        currentUser={currentUser}
      />
    </div>
  );
}

