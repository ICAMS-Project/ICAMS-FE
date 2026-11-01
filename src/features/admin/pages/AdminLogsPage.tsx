import { useState } from "react";
import {
  Search,
  Download,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { toast } from "sonner";
import { useTranslation } from "@/shared/i18n";

export default function AdminLogsPage() {
  const { tr } = useTranslation();
  const [levelFilter, setLevelFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const logs = [
    {
      id: "LOG-1092",
      level: "INFO",
      service: "AUTH_GATEWAY",
      timestamp: "2026-10-14 19:35:12",
      ip: "127.0.0.1",
      message: tr(
        "Người dùng gamemustut2014@gmail.com xác thực thành công qua JWT Bearer",
        "User gamemustut2014@gmail.com authenticated successfully via JWT Bearer"
      ),
    },
    {
      id: "LOG-1091",
      level: "SUCCESS",
      service: "STT_WHISPER",
      timestamp: "2026-10-14 19:30:45",
      ip: "10.0.2.14",
      message: tr(
        "Hoàn tất nhận diện giọng nói cho bản ghi audio-seg-741. Độ trễ 1.42s",
        "Completed speech recognition for audio-seg-741. Latency 1.42s"
      ),
    },
    {
      id: "LOG-1090",
      level: "WARN",
      service: "MINIO_STORAGE",
      timestamp: "2026-10-14 19:15:20",
      ip: "10.0.4.5",
      message: tr(
        "Tốc độ I/O đĩa đạt 82% ngưỡng thông thường khi tải lên tệp 180MB",
        "Disk I/O rate reached 82% of normal threshold while uploading 180MB file"
      ),
    },
    {
      id: "LOG-1089",
      level: "INFO",
      service: "SPEAKER_DIARIZATION",
      timestamp: "2026-10-14 19:02:11",
      ip: "10.0.3.11",
      message: tr(
        "Phân cụm 3 profile giọng nói trùng khớp với hồ sơ diễn giả",
        "Clustered 3 voice profiles matching speaker profiles"
      ),
    },
    {
      id: "LOG-1088",
      level: "ERROR",
      service: "EMAIL_SERVICE",
      timestamp: "2026-10-14 18:45:00",
      ip: "10.0.1.2",
      message: tr(
        "Lỗi kết nối tạm thời tới máy chủ SMTP khi gửi OTP (Đã thử lại thành công)",
        "Temporary connection error to SMTP server when sending OTP (Retried successfully)"
      ),
    },
    {
      id: "LOG-1087",
      level: "INFO",
      service: "DB_POSTGRES",
      timestamp: "2026-10-14 18:30:19",
      ip: "10.0.5.1",
      message: tr(
        "Tối ưu hóa bảng transcripts hoàn tất trong 142ms",
        "Optimized transcripts table in 142ms"
      ),
    },
  ];

  const filteredLogs = logs.filter((log) => {
    const matchLevel = levelFilter === "ALL" || log.level === levelFilter;
    const matchSearch =
      log.message.toLowerCase().includes(search.toLowerCase()) ||
      log.service.toLowerCase().includes(search.toLowerCase()) ||
      log.id.toLowerCase().includes(search.toLowerCase());
    return matchLevel && matchSearch;
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {tr("Nhật ký & Giám sát Hệ thống", "System Logs & Monitoring")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {tr(
              "Theo dõi thời gian thực các sự kiện bảo mật, giao tác API và xử lý mô hình AI.",
              "Real-time monitoring of security events, API transactions, and AI model processing."
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => toast.success(tr("Đang xuất tệp nhật ký CSV...", "Exporting CSV log file..."))}
          >
            <Download className="mr-2 size-3.5" />
            {tr("Xuất Logs (.csv)", "Export Logs (.csv)")}
          </Button>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr("Tìm kiếm theo mã log, nội dung hoặc dịch vụ...", "Search by log ID, message, or service...")}
            className="h-9 w-full rounded-xl border border-input bg-muted/40 pl-9 pr-4 text-xs outline-none focus:border-primary focus:bg-background focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex items-center gap-2">
          {["ALL", "INFO", "SUCCESS", "WARN", "ERROR"].map((lvl) => (
            <button
              key={lvl}
              onClick={() => setLevelFilter(lvl)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                levelFilter === lvl
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {lvl === "ALL" ? tr("Tất cả", "All") : lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Logs Table */}
      <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-mono">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-muted-foreground font-sans font-semibold">
                <th className="p-3.5">{tr("Mã Log", "Log ID")}</th>
                <th className="p-3.5">{tr("Mức độ", "Level")}</th>
                <th className="p-3.5">{tr("Dịch vụ", "Service")}</th>
                <th className="p-3.5">{tr("Thời gian", "Timestamp")}</th>
                <th className="p-3.5">{tr("Nội dung chi tiết", "Message")}</th>
                <th className="p-3.5">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                  <td className="p-3.5 font-bold text-foreground">{log.id}</td>
                  <td className="p-3.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-extrabold ${
                        log.level === "ERROR"
                          ? "bg-destructive/10 text-destructive border border-destructive/20"
                          : log.level === "WARN"
                          ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                          : log.level === "SUCCESS"
                          ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                          : "bg-primary/10 text-primary border border-primary/20"
                      }`}
                    >
                      {log.level}
                    </span>
                  </td>
                  <td className="p-3.5 text-muted-foreground font-sans font-medium">
                    {log.service}
                  </td>
                  <td className="p-3.5 text-muted-foreground text-[11px]">{log.timestamp}</td>
                  <td className="p-3.5 text-foreground font-sans text-xs">{log.message}</td>
                  <td className="p-3.5 text-muted-foreground text-[11px]">{log.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
