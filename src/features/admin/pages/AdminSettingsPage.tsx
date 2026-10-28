import { useState } from "react";
import {
  Settings,
  Cpu,
  Lock,
  Save,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { toast } from "sonner";

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState("general");
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      toast.success("Đã lưu các thiết lập cấu hình hệ thống thành công!");
    }, 600);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Cấu hình Hệ thống Quản trị
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Tùy chỉnh thông số dịch vụ AI Whisper, dung lượng lưu trữ MinIO và chính sách bảo mật.
          </p>
        </div>

        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="shadow-sm"
        >
          <Save className="mr-2 size-3.5" />
          {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border/80 pb-2">
        <button
          onClick={() => setActiveTab("general")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === "general"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Settings className="size-3.5" />
          Tổng quan & Tên hệ thống
        </button>
        <button
          onClick={() => setActiveTab("ai")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === "ai"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Cpu className="size-3.5" />
          Mô hình STT & Diarization
        </button>
        <button
          onClick={() => setActiveTab("security")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === "security"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Lock className="size-3.5" />
          Bảo mật & Phiên làm việc
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === "general" && (
        <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-foreground">Thông tin chung về Nền tảng</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-foreground">Tên hệ thống</label>
              <input
                type="text"
                defaultValue="ICAMS Meeting Workspace"
                className="mt-1 h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-foreground">Email hỗ trợ hệ thống</label>
              <input
                type="email"
                defaultValue="support@icams.vn"
                className="mt-1 h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === "ai" && (
        <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-foreground">Cấu hình Pipeline Chuyển ngữ & AI</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-foreground">Phiên bản Mô hình STT Whisper</label>
              <select className="mt-1 h-9 w-full rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary">
                <option value="large-v3">Whisper Large-v3 (Độ chính xác tối đa - Khuyên dùng)</option>
                <option value="medium">Whisper Medium (Tốc độ cân bằng)</option>
                <option value="small">Whisper Small (Tối ưu hóa tài nguyên)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-foreground">Ngưỡng tự tin nhận diện Diarization</label>
              <input
                type="number"
                defaultValue={0.85}
                step={0.05}
                min={0.5}
                max={1.0}
                className="mt-1 h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === "security" && (
        <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-foreground">Chính sách bảo mật phiên làm việc</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-foreground">Thời hạn hiệu lực Access Token</label>
              <input
                type="text"
                defaultValue="60 phút"
                className="mt-1 h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-foreground">Số lần thử đăng nhập tối đa trước khi khóa</label>
              <input
                type="number"
                defaultValue={5}
                className="mt-1 h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
