import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Mic,
  Activity,
  Server,
  Database,
  HardDrive,
  Cpu,
  RefreshCw,
  ShieldCheck,
  CalendarDays,
  ChevronRight,
  FolderKanban,
  Clock,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Avatar, AvatarFallback } from "@/shared/components/ui/avatar";
import { useAuthStore } from "@/features/auth/store";
import { useGetMeQuery } from "@/features/auth/hooks";
import { useTranslation } from "@/shared/i18n";
import { useUsers } from "@/features/users/hooks";
import { useWorkspaces } from "@/features/workspaces/hooks";
import { useMeetingInformation } from "@/features/meeting-information/hooks";
import { useVoiceSamples } from "@/features/voice-samples/hooks/useVoiceSamples";
import { isDeletedVoiceSampleStatus } from "@/features/voice-samples/utils/status";
import { useAudioUploads } from "@/features/audio-uploads/hooks/useAudioUploads";
import { useSystemHealth } from "@/features/health";
import { isSystemAdmin, getRoleDisplayName } from "@/shared/utils/role";

export default function AdminDashboardPage() {
  const { tr, isEnglish } = useTranslation();
  const { data: meUser, refetch: refetchMe } = useGetMeQuery();
  const storeUser = useAuthStore((state) => state.user);
  const currentUser = meUser || storeUser;

  // Real Database Queries
  const {
    data: users = [],
    isLoading: loadingUsers,
    refetch: refetchUsers,
    isFetching: fetchingUsers,
  } = useUsers();

  const {
    data: workspaces = [],
    isLoading: loadingWorkspaces,
    refetch: refetchWorkspaces,
    isFetching: fetchingWorkspaces,
  } = useWorkspaces();

  const {
    data: meetingInformation = [],
    isLoading: loadingMeetings,
    refetch: refetchMeetings,
    isFetching: fetchingMeetings,
  } = useMeetingInformation();

  const {
    data: allVoiceSamples = [],
    isLoading: loadingVoice,
    refetch: refetchVoice,
    isFetching: fetchingVoice,
  } = useVoiceSamples();

  const {
    data: audioUploads = [],
    refetch: refetchAudio,
    isFetching: fetchingAudio,
  } = useAudioUploads();
  const {
    dbQuery,
    rabbitMqQuery,
    rustFsQuery,
    aiQuery,
    isFetching: fetchingHealth,
    refetchAll: refetchHealth,
  } = useSystemHealth();

  const [isManualRefreshing, setIsManualRefreshing] = useState(false);
  const isRefreshing =
    isManualRefreshing ||
    fetchingUsers ||
    fetchingWorkspaces ||
    fetchingMeetings ||
    fetchingVoice ||
    fetchingAudio ||
    fetchingHealth;

  const handleRefresh = async () => {
    setIsManualRefreshing(true);
    try {
      await Promise.allSettled([
        refetchMe(),
        refetchUsers(),
        refetchWorkspaces(),
        refetchMeetings(),
        refetchVoice(),
        refetchAudio(),
        Promise.resolve(refetchHealth()),
      ]);
    } finally {
      setTimeout(() => {
        setIsManualRefreshing(false);
      }, 500);
    }
  };

  // Helper date formatter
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

  // Computed Real Database Metrics
  const activeUsersCount = useMemo(
    () => users.filter((u) => u.isActive === "active").length,
    [users]
  );
  const inactiveUsersCount = useMemo(
    () => users.filter((u) => u.isActive !== "active").length,
    [users]
  );

  const activeWorkspacesCount = useMemo(
    () => workspaces.filter((w) => w.isActive === "active").length,
    [workspaces]
  );

  const activeMeetingsCount = useMemo(
    () => meetingInformation.filter((m) => m.status === "active").length,
    [meetingInformation]
  );

  const validVoiceSamples = useMemo(
    () =>
      allVoiceSamples.filter(
        (s) => !isDeletedVoiceSampleStatus(s.sampleStatus)
      ),
    [allVoiceSamples]
  );

  // Top 5 Recent Users sorted by createdAt desc (NO User ID displayed)
  const recentUsers = useMemo(() => {
    return [...users]
      .sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      )
      .slice(0, 5);
  }, [users]);

  // Top 5 Recent Meetings sorted by scheduledStart / createdAt desc
  const recentMeetings = useMemo(() => {
    return [...meetingInformation]
      .sort(
        (a, b) =>
          new Date(b.createdAt || b.scheduledStart || 0).getTime() -
          new Date(a.createdAt || a.scheduledStart || 0).getTime()
      )
      .slice(0, 5);
  }, [meetingInformation]);

  // 4 KPI Cards calculated entirely from database
  const statCards = [
    {
      title: tr("Tổng người dùng", "Total Users"),
      value: loadingUsers ? "..." : users.length.toLocaleString(),
      badge: `${activeUsersCount} ${tr("hoạt động", "active")}`,
      badgeColor: "text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800",
      description: `${inactiveUsersCount} ${tr("tài khoản tạm ngưng", "inactive accounts")}`,
      icon: Users,
      link: "/admin/users",
    },
    {
      title: tr("Không gian làm việc", "Workspaces"),
      value: loadingWorkspaces ? "..." : workspaces.length.toLocaleString(),
      badge: `${activeWorkspacesCount} ${tr("hoạt động", "active")}`,
      badgeColor: "text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800",
      description: tr("Môi trường phiên họp & cộng tác", "Meeting collaboration spaces"),
      icon: FolderKanban,
      link: "/workspaces",
    },
    {
      title: tr("Cuộc họp trên hệ thống", "System Meetings"),
      value: loadingMeetings ? "..." : meetingInformation.length.toLocaleString(),
      badge: `${activeMeetingsCount} ${tr("hoạt động", "active")}`,
      badgeColor: "text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800",
      description: `${audioUploads.length} ${tr("tệp ghi âm đã tải lên", "audio recordings uploaded")}`,
      icon: CalendarDays,
      link: "/workspaces",
    },
    {
      title: tr("Hồ sơ giọng nói AI", "AI Voice Profiles"),
      value: loadingVoice ? "..." : validVoiceSamples.length.toLocaleString(),
      badge: tr("Sẵn sàng", "Operational"),
      badgeColor: "text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800",
      description: tr("Phục vụ bóc tách người nói (Diarization)", "Ready for Speaker Diarization"),
      icon: Mic,
      link: "/voice-samples",
    },
  ];

  const getHealthState = (q: {
    data?: { alive?: boolean; status?: string };
    isLoading: boolean;
    isError: boolean;
  }): "operational" | "checking" | "down" => {
    if (q.isLoading) return "checking";
    if (!q.isError && q.data?.alive && q.data?.status === "ok") {
      return "operational";
    }
    return "down";
  };

  const workerDisplayNames: Record<string, { label: string; icon: typeof Cpu }> = {
    "wk-payannote": { label: "Pyannote Diarization (wk-payannote)", icon: Mic },
    "wk-speechbrain": { label: "SpeechBrain Voiceprint (wk-speechbrain)", icon: Mic },
    "wk-stt": { label: "STT Whisper Pipeline (wk-stt)", icon: Cpu },
    "wk-llm": { label: "LLM Minutes Engine (wk-llm)", icon: Cpu },
    "wk-tran-embedding": { label: "Transcript Embedding (wk-tran-embedding)", icon: Cpu },
  };

  const aiWorkerServices = (aiQuery.data?.workers || []).map((worker) => {
    const meta = workerDisplayNames[worker.name] || {
      label: worker.name,
      icon: Cpu,
    };
    const isOnline =
      !aiQuery.isError &&
      worker.alive &&
      worker.http_alive &&
      worker.status === "online";
    return {
      name: meta.label,
      healthState: aiQuery.isLoading
        ? ("checking" as const)
        : isOnline
        ? ("operational" as const)
        : ("down" as const),
      detail: `${worker.status} • ${worker.latency_ms}ms • ${worker.memory_mb} MB`,
      icon: meta.icon,
    };
  });

  const isBackendUnreachable =
    !dbQuery.isLoading &&
    !rabbitMqQuery.isLoading &&
    !rustFsQuery.isLoading &&
    !aiQuery.isLoading &&
    dbQuery.isError &&
    rabbitMqQuery.isError &&
    rustFsQuery.isError &&
    aiQuery.isError;

  const isBackendChecking =
    dbQuery.isLoading &&
    rabbitMqQuery.isLoading &&
    rustFsQuery.isLoading &&
    aiQuery.isLoading;

  // System Services Health (PostgreSQL, RabbitMQ, RustFS, AI Workers from live /health/* APIs)
  const systemServices = [
    {
      name: "API Gateway (FastAPI / Core)",
      healthState: isBackendUnreachable
        ? ("down" as const)
        : isBackendChecking
        ? ("checking" as const)
        : ("operational" as const),
      detail: isBackendUnreachable
        ? tr("Không thể kết nối tới server BE", "Unable to connect to BE server")
        : isBackendChecking
        ? tr("Đang kiểm tra kết nối BE...", "Checking BE connection...")
        : tr("Kết nối API đồng bộ trực tiếp", "Live API synchronized"),
      icon: Server,
    },
    {
      name: "PostgreSQL Database",
      healthState: getHealthState(dbQuery),
      detail: undefined as string | undefined,
      icon: Database,
    },
    {
      name: "RabbitMQ Message Broker",
      healthState: getHealthState(rabbitMqQuery),
      detail: undefined as string | undefined,
      icon: Server,
    },
    {
      name: "RustFS S3 Storage",
      healthState: getHealthState(rustFsQuery),
      detail: undefined as string | undefined,
      icon: HardDrive,
    },
    ...(aiWorkerServices.length > 0
      ? aiWorkerServices
      : [
          {
            name: "AI Workers & Gateway",
            healthState: getHealthState(aiQuery),
            detail: aiQuery.isLoading
              ? tr("Đang kiểm tra các AI model...", "Checking AI models...")
              : tr("Không lấy được trạng thái AI workers", "Unable to fetch AI workers"),
            icon: Cpu,
          },
        ]),
  ];

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6 animate-in fade-in duration-300">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8 text-card-foreground shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary border border-primary/20">
              <ShieldCheck className="size-3.5" />
              {tr("Bảng điều khiển Quản trị viên", "Admin Dashboard")}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {tr("Xin chào", "Welcome")}, {currentUser?.fullName || tr("Quản trị viên", "Administrator")}!
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed">
              {tr(
                "Dữ liệu giám sát toàn diện hệ thống ICAMS Meeting được đồng bộ trực tiếp từ cơ sở dữ liệu. Tất cả thông tin người dùng, không gian làm việc và tiến trình AI đều phản ánh theo thời gian thực.",
                "Comprehensive ICAMS Meeting monitoring data synced directly from the live database. All user accounts, workspaces, and AI pipeline metrics reflect real-time states."
              )}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Button
              onClick={handleRefresh}
              variant="outline"
              size="sm"
              disabled={isRefreshing}
              className="text-xs transition-all"
            >
              <RefreshCw className={`mr-2 size-3.5 ${isRefreshing ? "animate-spin text-primary" : ""}`} />
              {tr("Làm mới dữ liệu", "Refresh Data")}
            </Button>
            <Link to="/admin/users">
              <Button size="sm" className="text-xs">
                <Users className="mr-2 size-3.5" />
                {tr("Quản lý Người dùng", "Manage Users")}
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              to={card.link}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm transition-all duration-200 hover:shadow-md hover:border-primary/40 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2.5 rounded-xl bg-primary/10 text-primary group-hover:scale-105 transition-transform">
                    <Icon className="size-5" />
                  </div>
                  <span
                    className={`flex items-center text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${card.badgeColor}`}
                  >
                    {card.badge}
                  </span>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">{card.title}</p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                    {card.value}
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground mt-3 pt-2 border-t border-border/50">
                {card.description}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Services Health Status */}
      <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Activity className="size-5 text-primary" />
            <h2 className="text-base font-bold text-foreground">
              {tr("Giám sát Hạ tầng & Dịch vụ Cơ sở Dữ liệu", "Infrastructure & Database Health")}
            </h2>
          </div>
          <span
            className={`text-xs flex items-center gap-1.5 ${
              isBackendUnreachable
                ? "text-destructive font-semibold"
                : "text-muted-foreground"
            }`}
          >
            <span
              className={`size-2 rounded-full animate-pulse ${
                isBackendUnreachable ? "bg-destructive" : "bg-emerald-500"
              }`}
            />
            {isBackendUnreachable
              ? tr("Mất kết nối máy chủ BE", "Backend disconnected")
              : tr("Đồng bộ trực tiếp", "Live synced")}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {systemServices.map((svc) => {
            const Icon = svc.icon;
            return (
              <div
                key={svc.name}
                className={`flex items-center justify-between p-3.5 rounded-xl border transition-colors ${
                  svc.healthState === "down"
                    ? "border-destructive/40 bg-destructive/5 hover:bg-destructive/10"
                    : "border-border bg-muted/20 hover:bg-muted/40"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-card border border-border shrink-0">
                    <Icon className="size-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">{svc.name}</p>
                    {svc.detail && (
                      <p className="text-[11px] text-muted-foreground truncate">{svc.detail}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 pl-2">
                  <span
                    className={`size-2 rounded-full ${
                      svc.healthState === "operational"
                        ? "bg-emerald-500"
                        : svc.healthState === "checking"
                        ? "bg-amber-500 animate-pulse"
                        : "bg-destructive"
                    }`}
                  />
                  <span
                    className={`text-[11px] font-semibold ${
                      svc.healthState === "operational"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : svc.healthState === "checking"
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-destructive"
                    }`}
                  >
                    {svc.healthState === "operational"
                      ? "Operational"
                      : svc.healthState === "checking"
                      ? tr("Đang kiểm tra...", "Checking...")
                      : tr("Không hoạt động", "Unavailable")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two Column Layout: Recent Users & Recent Meetings from DB */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Users - Clean, NO User ID displayed */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Users className="size-4 text-primary" />
                <h3 className="text-sm font-bold text-foreground">
                  {tr("Người dùng mới tham gia", "Recent Users")}
                </h3>
              </div>
              <Link
                to="/admin/users"
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
              >
                {tr("Xem tất cả", "View all")} ({users.length}) <ChevronRight className="size-3" />
              </Link>
            </div>

            {loadingUsers ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                {tr("Đang tải danh sách người dùng...", "Loading users...")}
              </div>
            ) : recentUsers.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                {tr("Chưa có người dùng nào trong cơ sở dữ liệu.", "No users found in database.")}
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recentUsers.map((user) => {
                  const initials = user.fullName
                    ? user.fullName
                        .trim()
                        .split(/\s+/)
                        .map((w) => w[0])
                        .slice(-2)
                        .join("")
                        .toUpperCase()
                    : user.email?.charAt(0).toUpperCase() || "U";

                  const isAdmin = isSystemAdmin(user.role);

                  return (
                    <div
                      key={user.id}
                      className="py-3 flex items-center justify-between gap-3 hover:bg-muted/30 px-2 rounded-lg transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="size-8">
                          <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-foreground truncate">
                            {user.fullName || user.email}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {user.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isAdmin
                              ? "bg-primary/10 text-primary border border-primary/20"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {getRoleDisplayName(user.role)}
                        </span>
                        <span
                          className={`size-2 rounded-full ${
                            user.isActive === "active"
                              ? "bg-emerald-500"
                              : user.isActive === "inactive"
                              ? "bg-amber-500"
                              : "bg-destructive"
                          }`}
                          title={
                            user.isActive === "active"
                              ? tr("Đang hoạt động", "Active")
                              : user.isActive === "inactive"
                              ? tr("Chưa kích hoạt (Inactive)", "Inactive")
                              : tr("Đã khóa", "Locked")
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-3 mt-3 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground">
            <span>
              {activeUsersCount} / {users.length} {tr("người dùng đang hoạt động", "users active")}
            </span>
            <Link to="/admin/users" className="text-primary hover:underline font-medium">
              {tr("Quản lý người dùng", "Manage user accounts")} →
            </Link>
          </div>
        </div>

        {/* Recent Meetings from DB */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <CalendarDays className="size-4 text-primary" />
                <h3 className="text-sm font-bold text-foreground">
                  {tr("Cuộc họp mới nhất", "Recent Meetings")}
                </h3>
              </div>
              <Link
                to="/workspaces"
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
              >
                {tr("Xem tất cả", "View all")} ({meetingInformation.length}) <ChevronRight className="size-3" />
              </Link>
            </div>

            {loadingMeetings ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                {tr("Đang tải danh sách cuộc họp...", "Loading meetings...")}
              </div>
            ) : recentMeetings.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                {tr("Chưa có cuộc họp nào được tạo trong hệ thống.", "No meetings created yet.")}
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recentMeetings.map((meeting) => {
                  const targetUrl = meeting.workspaceId
                    ? `/workspaces/${meeting.workspaceId}/meetings/${meeting.id}`
                    : `/meetings/${meeting.id}`;

                  return (
                    <Link
                      key={meeting.id}
                      to={targetUrl}
                      className="py-3 flex items-center justify-between gap-3 hover:bg-muted/30 px-2 rounded-lg transition-colors group block"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-foreground truncate group-hover:text-primary transition-colors">
                          {meeting.title || tr("Cuộc họp không tiêu đề", "Untitled Meeting")}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                          <span className="truncate max-w-[140px]">
                            {meeting.workspace?.name || tr("Không gian làm việc", "Workspace")}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1 shrink-0">
                            <Clock className="size-2.5" />
                            {formatDateTime(meeting.scheduledStart || meeting.createdAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            meeting.status === "active"
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {meeting.status === "active"
                            ? tr("Hoạt động", "Active")
                            : tr("Tạm dừng", "Inactive")}
                        </span>
                        <ChevronRight className="size-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-3 mt-3 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground">
            <span>
              {activeMeetingsCount} / {meetingInformation.length} {tr("cuộc họp đang hoạt động", "meetings active")}
            </span>
            <Link to="/workspaces" className="text-primary hover:underline font-medium">
              {tr("Đi tới Không gian làm việc", "Go to workspaces")} →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
