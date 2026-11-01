import { useState } from "react";
import {
  Settings,
  Cpu,
  Lock,
  Save,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { toast } from "sonner";
import { useTranslation } from "@/shared/i18n";

export default function AdminSettingsPage() {
  const { tr } = useTranslation();
  const [activeTab, setActiveTab] = useState("general");
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      toast.success(tr("Đã lưu các thiết lập cấu hình hệ thống thành công!", "System configuration settings saved successfully!"));
    }, 600);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {tr("Cấu hình Hệ thống Quản trị", "Admin System Configuration")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {tr(
              "Tùy chỉnh thông số dịch vụ AI Whisper, dung lượng lưu trữ MinIO và chính sách bảo mật.",
              "Customize AI Whisper service parameters, MinIO storage capacity, and security policies."
            )}
          </p>
        </div>

        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="shadow-sm"
        >
          <Save className="mr-2 size-3.5" />
          {isSaving ? tr("Đang lưu...", "Saving...") : tr("Lưu thay đổi", "Save Changes")}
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
          {tr("Tổng quan & Tên hệ thống", "General & System Name")}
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
          {tr("Mô hình STT & Diarization", "STT & Diarization Models")}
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
          {tr("Bảo mật & Phiên làm việc", "Security & Sessions")}
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === "general" && (
        <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-foreground">{tr("Thông tin chung về Nền tảng", "General Platform Information")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-foreground">{tr("Tên hệ thống", "System Name")}</label>
              <input
                type="text"
                defaultValue="ICAMS Meeting Workspace"
                className="mt-1 h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-foreground">{tr("Email hỗ trợ hệ thống", "System Support Email")}</label>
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
          <h2 className="text-sm font-bold text-foreground">{tr("Cấu hình Pipeline Chuyển ngữ & AI", "STT & AI Pipeline Configuration")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-foreground">{tr("Phiên bản Mô hình STT Whisper", "STT Whisper Model Version")}</label>
              <select className="mt-1 h-9 w-full rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary">
                <option value="large-v3">{tr("Whisper Large-v3 (Độ chính xác tối đa - Khuyên dùng)", "Whisper Large-v3 (Maximum Accuracy - Recommended)")}</option>
                <option value="medium">{tr("Whisper Medium (Tốc độ cân bằng)", "Whisper Medium (Balanced Speed)")}</option>
                <option value="small">{tr("Whisper Small (Tối ưu hóa tài nguyên)", "Whisper Small (Resource Optimized)")}</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-foreground">{tr("Ngưỡng tự tin nhận diện Diarization", "Diarization Confidence Threshold")}</label>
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
          <h2 className="text-sm font-bold text-foreground">{tr("Chính sách bảo mật phiên làm việc", "Session Security Policy")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-foreground">{tr("Thời hạn hiệu lực Access Token", "Access Token Expiration")}</label>
              <input
                type="text"
                defaultValue={tr("60 phút", "60 minutes")}
                className="mt-1 h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-foreground">{tr("Số lần thử đăng nhập tối đa trước khi khóa", "Max Login Attempts Before Lockout")}</label>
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
