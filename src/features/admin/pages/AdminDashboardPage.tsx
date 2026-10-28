import { useState } from "react";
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
  Clock,
  CalendarDays,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Avatar, AvatarFallback } from "@/shared/components/ui/avatar";
import { useAuthStore } from "@/features/auth/store";
import { useGetMeQuery } from "@/features/auth/hooks";

export default function AdminDashboardPage() {
  const { data: meUser } = useGetMeQuery();
  const storeUser = useAuthStore((state) => state.user);
  const currentUser = meUser || storeUser;
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 800);
  };

  const statCards = [
    {
      title: "Tổng người dùng",
      value: "1,248",
      change: "+14.2%",
      description: "So với tháng trước",
      icon: Users,
    },
    {
      title: "Cuộc họp đã xử lý",
      value: "3,892",
      change: "+28.6%",
      description: "1,420 giờ phiên âm",
      icon: CalendarDays,
    },
    {
      title: "Hồ sơ giọng nói",
      value: "426",
      change: "+9.1%",
      description: "Độ chính xác diarization 98.4%",
      icon: Mic,
    },
    {
      title: "Tải tài nguyên AI",
      value: "28.4%",
      change: "Bình thường",
      description: "GPU Whisper & Diarization",
      icon: Cpu,
    },
  ];

  const systemServices = [
    {
      name: "API Gateway (FastAPI / Core)",
      status: "Operational",
      uptime: "99.98%",
      latency: "18ms",
      icon: Server,
    },
    {
      name: "STT Whisper Worker Cluster",
      status: "Operational",
      uptime: "99.94%",
      latency: "3 tasks in queue",
      icon: Cpu,
    },
    {
      name: "Speaker Diarization Engine",
      status: "Operational",
      uptime: "99.99%",
      latency: "GPU 32% load",
      icon: Mic,
    },
    {
      name: "PostgreSQL Database",
      status: "Operational",
      uptime: "100.0%",
      latency: "14/50 active pools",
      icon: Database,
    },
    {
      name: "MinIO Audio Storage",
      status: "Operational",
      uptime: "99.99%",
      latency: "412 GB / 2 TB used",
      icon: HardDrive,
    },
  ];

  const recentUsers = [
    {
      id: "1",
      name: currentUser?.fullName || "Tan Huynh",
      email: currentUser?.email || "gamemustut2014@gmail.com",
      role: "System Admin",
      status: "Active",
      registeredAt: "Vừa xong",
    },
    {
      id: "2",
      name: "Nguyen Van An",
      email: "an.nguyen@example.com",
      role: "User",
      status: "Active",
      registeredAt: "2 giờ trước",
    },
    {
      id: "3",
      name: "Tran Thi Bich",
      email: "bich.tran@company.vn",
      role: "User",
      status: "Active",
      registeredAt: "5 giờ trước",
    },
    {
      id: "4",
      name: "Le Hoang Minh",
      email: "minh.le@techcorp.com",
      role: "User",
      status: "Inactive",
      registeredAt: "1 ngày trước",
    },
  ];

  const recentLogs = [
    {
      id: "log-1",
      level: "INFO",
      service: "AUTH",
      message: `Quản trị viên ${currentUser?.fullName || "Admin"} đăng nhập thành công`,
      time: "1 phút trước",
    },
    {
      id: "log-2",
      level: "SUCCESS",
      service: "STT_WORKER",
      message: "Hoàn tất xử lý audio segment #8492 (thời lượng 45m20s)",
      time: "8 phút trước",
    },
    {
      id: "log-3",
      level: "INFO",
      service: "SPEAKER_DIARIZATION",
      message: "Nhận diện thành công 4 người nói trong cuộc họp #M-1029",
      time: "24 phút trước",
    },
    {
      id: "log-4",
      level: "WARN",
      service: "RATE_LIMITER",
      message: "Phát hiện tần suất upload cao từ IP 118.69.182.42 (Đã chuẩn hóa)",
      time: "1 giờ trước",
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8 text-card-foreground shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary border border-primary/20">
              <ShieldCheck className="size-3.5" />
              Bảng điều khiển Quản trị viên
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Xin chào, {currentUser?.fullName || "Quản trị viên"}!
            </h1>
            <p className="text-sm text-muted-foreground max-w-xl">
              Hệ thống ICAMS Meeting Workspace đang hoạt động ổn định. Tất cả các dịch vụ xử lý âm thanh AI, nhận diện người nói và API Gateway đều sẵn sàng.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Button
              onClick={handleRefresh}
              variant="outline"
              size="sm"
              className="text-xs"
            >
              <RefreshCw className={`mr-2 size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              Làm mới dữ liệu
            </Button>
            <Link to="/admin/users">
              <Button size="sm" className="text-xs">
                <Users className="mr-2 size-3.5" />
                Quản lý Người dùng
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
            <div
              key={card.title}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm transition-all duration-300 hover:shadow-md hover:border-primary/40"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-5" />
                </div>
                <span className="flex items-center text-xs font-bold text-foreground bg-muted px-2 py-0.5 rounded-full">
                  {card.change}
                </span>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">{card.title}</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                  {card.value}
                </p>
                <p className="text-[11px] text-muted-foreground">{card.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Services Health Status */}
      <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Activity className="size-5 text-primary" />
            <h2 className="text-base font-bold text-foreground">Giám sát Hạ tầng & Dịch vụ</h2>
          </div>
          <span className="text-xs text-muted-foreground">Cập nhật theo thời gian thực</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {systemServices.map((svc) => {
            const Icon = svc.icon;
            return (
              <div
                key={svc.name}
                className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-muted/20 hover:bg-muted/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-card border border-border shrink-0">
                    <Icon className="size-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">{svc.name}</p>
                    <p className="text-[11px] text-muted-foreground">{svc.latency}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 pl-2">
                  <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {svc.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two Column Layout: Recent Users & Recent System Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Users */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Users className="size-4 text-primary" />
                <h3 className="text-sm font-bold text-foreground">Người dùng gần đây</h3>
              </div>
              <Link
                to="/admin/users"
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
              >
                Xem tất cả <ChevronRight className="size-3" />
              </Link>
            </div>

            <div className="divide-y divide-border">
              {recentUsers.map((user) => (
                <div key={user.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar className="size-8">
                      <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                        {user.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-foreground truncate">{user.name}</p>
                      <p className="text-[11px] text-muted-foreground truncate">{user.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        user.role === "System Admin"
                          ? "bg-primary/10 text-primary border border-primary/20"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {user.role}
                    </span>
                    <span
                      className={`size-2 rounded-full ${
                        user.status === "Active" ? "bg-emerald-500" : "bg-muted-foreground"
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent System Logs */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Activity className="size-4 text-primary" />
                <h3 className="text-sm font-bold text-foreground">Nhật ký hệ thống gần đây</h3>
              </div>
              <Link
                to="/admin/logs"
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
              >
                Xem log chi tiết <ChevronRight className="size-3" />
              </Link>
            </div>

            <div className="space-y-2.5">
              {recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl border border-border/50 bg-muted/20 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono font-bold px-1.5 py-0.2 rounded text-[10px] ${
                          log.level === "WARN"
                            ? "bg-amber-500/10 text-amber-600"
                            : log.level === "SUCCESS"
                            ? "bg-emerald-500/10 text-emerald-600"
                            : "bg-blue-500/10 text-blue-600"
                        }`}
                      >
                        {log.level}
                      </span>
                      <span className="font-mono text-muted-foreground text-[10px]">
                        [{log.service}]
                      </span>
                    </div>
                    <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                      <Clock className="size-2.5" />
                      {log.time}
                    </span>
                  </div>
                  <p className="text-foreground text-xs">{log.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
