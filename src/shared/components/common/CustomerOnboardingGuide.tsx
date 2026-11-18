import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FolderOpen,
  Video,
  FileEdit,
  Mic,
  History,
  Headphones,
  Settings,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  X,
  ArrowUpRight,
  Lightbulb,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useAuthStore } from "@/features/auth/store";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/lib/utils";

interface DecodedTokenPayload {
  sub?: string;
  email?: string;
  fullName?: string;
  role?: string;
  systemRole?: string;
  roles?: string[];
}

function decodeJwtPayload(token: string | null): DecodedTokenPayload | null {
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const json = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(json) as DecodedTokenPayload;
  } catch {
    return null;
  }
}

const GUIDE_STORAGE_PREFIX = "icams_customer_guide_seen_";

interface CustomerOnboardingGuideProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function CustomerOnboardingGuide({
  open,
  onOpenChange,
}: CustomerOnboardingGuideProps) {
  const { tr } = useTranslation();
  const navigate = useNavigate();
  const { access_token, user, userId, role } = useAuthStore();
  const [activeStep, setActiveStep] = useState(0);
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);

  const tokenInfo = useMemo(() => decodeJwtPayload(access_token), [access_token]);

  const storageKey = useMemo(() => {
    const accountId =
      tokenInfo?.sub ||
      userId ||
      user?.id ||
      tokenInfo?.email ||
      user?.email ||
      "guest";
    return `${GUIDE_STORAGE_PREFIX}${accountId}`;
  }, [tokenInfo, userId, user]);

  const isCustomerAccount = useMemo(() => {
    if (!access_token) return false;
    const rawRole = (
      tokenInfo?.systemRole ||
      tokenInfo?.role ||
      (typeof role === "string" ? role : "")
    )
      .trim()
      .toLowerCase();
    const tokenRoles = Array.isArray(tokenInfo?.roles)
      ? tokenInfo.roles.map((r) => String(r).toLowerCase())
      : [];
    return (
      rawRole === "customer" ||
      (tokenRoles.includes("customer") &&
        rawRole !== "admin" &&
        rawRole !== "system_admin")
    );
  }, [access_token, tokenInfo, role]);

  // Tự động mở hướng dẫn ở lần đăng nhập đầu tiên của tài khoản customer
  useEffect(() => {
    if (!access_token || !isCustomerAccount) return;
    try {
      const seen = localStorage.getItem(storageKey);
      if (!seen) {
        onOpenChange(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [access_token, isCustomerAccount, storageKey, onOpenChange]);

  const steps = useMemo(
    () => [
      {
        target: "/dashboard",
        icon: LayoutDashboard,
        accent: "from-blue-500/20 to-indigo-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25",
        title: tr("Tổng quan", "Dashboard"),
        description: tr(
          "Bấm vào «Tổng quan» để xem nhanh thống kê cuộc họp, biên bản chờ duyệt và các hoạt động gần đây của bạn.",
          "Click «Dashboard» to view quick meeting stats, pending minutes, and your recent activity."
        ),
        tip: tr(
          "Đây là màn hình chính giúp bạn nắm bắt tiến độ họp mỗi ngày.",
          "Use this home view to keep track of daily meeting progress."
        ),
      },
      {
        target: "/workspaces",
        icon: FolderOpen,
        accent: "from-sky-500/20 to-blue-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25",
        title: tr("Không gian làm việc", "Workspaces"),
        description: tr(
          "Bấm vào «Không gian làm việc» để truy cập các nhóm/phòng ban bạn tham gia, tạo cuộc họp mới hoặc mở chi tiết cuộc họp.",
          "Click «Workspaces» to open your team workspaces, create meetings, or view meeting details."
        ),
        tip: tr(
          "Mỗi cuộc họp gồm 3 bước: Tải ghi âm → Phân tích AI → Thẩm định & Duyệt.",
          "Each meeting follows 3 steps: Upload Audio → AI Analysis → Review & Approve."
        ),
      },
      {
        target: "/invited-meetings",
        icon: Video,
        accent: "from-violet-500/20 to-purple-500/10 text-violet-600 dark:text-violet-400 border-violet-500/25",
        title: tr("Cuộc họp được mời", "Invited Meetings"),
        description: tr(
          "Bấm vào «Cuộc họp được mời» để xem các cuộc họp bạn được thêm trực tiếp từ workspace khác.",
          "Click «Invited Meetings» to access meetings you were directly invited to from outside workspaces."
        ),
        tip: tr(
          "Bạn vẫn có thể xem biên bản, nghe lại audio và tham gia trao đổi như bình thường.",
          "You can still view minutes, listen to audio, and collaborate as usual."
        ),
      },
      {
        target: "/revisions",
        icon: FileEdit,
        accent: "from-amber-500/20 to-orange-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
        title: tr("Yêu cầu sửa đổi", "Revision Requests"),
        description: tr(
          "Bấm vào «Yêu cầu sửa đổi» để theo dõi các đề xuất chỉnh sửa biên bản hoặc lời mời tham gia mà bạn gửi hoặc xử lý.",
          "Click «Revision Requests» to track minutes edit requests or invitations you send or review."
        ),
        tip: tr(
          "Thư ký gửi yêu cầu chỉnh sửa tới Người chủ trì để phê duyệt nhanh chóng.",
          "Secretaries can send edit requests directly to the Host for approval."
        ),
      },
      {
        target: "/voice-samples",
        icon: Mic,
        accent: "from-emerald-500/20 to-teal-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
        title: tr("Hồ sơ giọng nói", "Voice Profiles"),
        description: tr(
          "Bấm vào «Hồ sơ giọng nói» để ghi âm hoặc tải lên mẫu giọng 10–15 giây, giúp AI nhận diện đúng giọng nói của bạn trong cuộc họp.",
          "Click «Voice Profiles» to record or upload a 10–15s sample so AI can accurately identify your voice."
        ),
        tip: tr(
          "Quan trọng: Hãy đặt 1 mẫu giọng làm mặc định trước khi tham gia cuộc họp.",
          "Important: Set a default voice profile before joining meetings."
        ),
      },
      {
        target: "/history",
        icon: History,
        accent: "from-cyan-500/20 to-blue-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/25",
        title: tr("Lịch sử", "History"),
        description: tr(
          "Bấm vào «Lịch sử» để tra cứu lại toàn bộ các cuộc họp đã diễn ra và biên bản đã hoàn tất.",
          "Click «History» to browse all past meetings and finalized minutes."
        ),
        tip: tr(
          "Bạn có thể lọc nhanh theo ngày hoặc từ khóa ở thanh tìm kiếm phía trên.",
          "Filter quickly by date or keyword from the top search bar."
        ),
      },
      {
        target: "/tickets",
        icon: Headphones,
        accent: "from-rose-500/20 to-pink-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25",
        title: tr("Hỗ trợ & Nhắn tin", "Support & Chat"),
        description: tr(
          "Bấm vào «Hỗ trợ & Nhắn tin» để tạo yêu cầu hỗ trợ hoặc nhắn tin trực tiếp khi gặp vấn đề kỹ thuật.",
          "Click «Support & Chat» to open a support ticket or chat directly with support."
        ),
        tip: tr(
          "Đính kèm tên cuộc họp hoặc ảnh chụp màn hình để được xử lý nhanh hơn.",
          "Include the meeting name or a screenshot for faster assistance."
        ),
      },
      {
        target: "/profile",
        icon: Settings,
        accent: "from-slate-500/20 to-zinc-500/10 text-slate-600 dark:text-slate-300 border-slate-500/25",
        title: tr("Cài đặt & Hồ sơ", "Settings & Profile"),
        description: tr(
          "Bấm vào «Cài đặt & Hồ sơ» để cập nhật thông tin cá nhân, đổi mật khẩu và quản lý tài khoản của bạn.",
          "Click «Settings & Profile» to update your profile, change password, and manage account settings."
        ),
        tip: tr(
          "Bạn có thể bấm biểu tượng dấu hỏi (?) trên thanh tiêu đề để mở lại hướng dẫn này bất kỳ lúc nào.",
          "Click the (?) icon in the top bar anytime to reopen this tour."
        ),
      },
    ],
    [tr]
  );

  const current = steps[activeStep];
  const isLastStep = activeStep === steps.length - 1;

  const updateTargetRect = useCallback(() => {
    if (!open || !current) return;
    const el = document.querySelector(`[data-tour-id="${current.target}"]`);
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setTargetRect({
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        });
        return;
      }
    }
    setTargetRect(null);
  }, [open, current]);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(updateTargetRect);
    window.addEventListener("resize", updateTargetRect);
    window.addEventListener("scroll", updateTargetRect, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", updateTargetRect);
      window.removeEventListener("scroll", updateTargetRect, true);
    };
  }, [open, activeStep, updateTargetRect]);

  const markAsSeenAndClose = () => {
    try {
      localStorage.setItem(storageKey, "true");
    } catch {
      // ignore storage errors
    }
    setActiveStep(0);
    onOpenChange(false);
  };

  // Cho phép người dùng bấm trực tiếp vào item đang được highlight trên sidebar
  useEffect(() => {
    if (!open || !current) return;
    const el = document.querySelector(`[data-tour-id="${current.target}"]`);
    if (!el) return;

    const handleDirectClick = () => {
      if (isLastStep) {
        markAsSeenAndClose();
      } else {
        setActiveStep((prev) => Math.min(steps.length - 1, prev + 1));
      }
    };

    el.addEventListener("click", handleDirectClick);
    return () => {
      el.removeEventListener("click", handleDirectClick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, current, isLastStep, steps.length]);

  if (!open || !current) return null;

  const StepIcon = current.icon;
  const displayName =
    tokenInfo?.fullName || user?.fullName || user?.email || tr("bạn", "there");

  const cardWidth = 390;
  const cardHeightEstimate = 320;
  const viewportHeight = typeof window !== "undefined" ? window.innerHeight : 800;
  const viewportWidth = typeof window !== "undefined" ? window.innerWidth : 1280;

  const popoverStyle = targetRect
    ? {
        top: Math.max(
          16,
          Math.min(targetRect.top - 16, viewportHeight - cardHeightEstimate - 16)
        ),
        left: Math.min(targetRect.left + targetRect.width + 20, viewportWidth - cardWidth - 16),
      }
    : undefined;

  const arrowOffsetTop = targetRect && popoverStyle
    ? Math.max(24, Math.min(targetRect.top + targetRect.height / 2 - popoverStyle.top - 8, 220))
    : 28;

  return (
    <div className="fixed inset-0 z-50 pointer-events-none">
      {/* Backdrop + Spotlight Cutout */}
      {targetRect ? (
        <>
          <div
            className="fixed rounded-xl ring-2 ring-primary ring-offset-2 ring-offset-background transition-all duration-300 pointer-events-none"
            style={{
              top: targetRect.top - 2,
              left: targetRect.left - 2,
              width: targetRect.width + 4,
              height: targetRect.height + 4,
              boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.62)",
            }}
          />
          <div
            className="fixed inset-0 pointer-events-auto"
            style={{
              clipPath: `polygon(
                0% 0%, 0% 100%,
                ${targetRect.left - 4}px 100%,
                ${targetRect.left - 4}px ${targetRect.top - 4}px,
                ${targetRect.left + targetRect.width + 4}px ${targetRect.top - 4}px,
                ${targetRect.left + targetRect.width + 4}px ${targetRect.top + targetRect.height + 4}px,
                ${targetRect.left - 4}px ${targetRect.top + targetRect.height + 4}px,
                ${targetRect.left - 4}px 100%,
                100% 100%, 100% 0%
              )`,
            }}
            onClick={markAsSeenAndClose}
          />
        </>
      ) : (
        <div
          className="fixed inset-0 bg-slate-950/65 backdrop-blur-[1px] pointer-events-auto"
          onClick={markAsSeenAndClose}
        />
      )}

      {/* Floating Guide Card */}
      <div
        className={cn(
          "fixed z-10 w-[calc(100vw-32px)] sm:w-[390px] rounded-2xl border border-border/90 bg-card/95 backdrop-blur-md text-card-foreground shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)] pointer-events-auto transition-all duration-300",
          !targetRect && "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        )}
        style={popoverStyle}
      >
        {/* Left pointer arrow */}
        {targetRect && (
          <div
            className="hidden sm:block absolute -left-2 size-3.5 rotate-45 border-l border-b border-border/90 bg-card z-10"
            style={{ top: arrowOffsetTop }}
          />
        )}

        <div className="rounded-2xl overflow-hidden">
          {/* Top gradient bar */}
          <div className="h-1 w-full bg-gradient-to-r from-primary via-blue-500 to-cyan-400" />

        {/* Header */}
        <div className="px-5 pt-4 pb-3.5 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={cn(
                "size-11 rounded-2xl border bg-gradient-to-br flex items-center justify-center shrink-0 shadow-2xs",
                current.accent
              )}
            >
              <StepIcon className="size-5" />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold tracking-wide">
                  {tr("Bước", "Step")} {activeStep + 1}/{steps.length}
                </span>
                <span className="text-[11px] font-medium text-muted-foreground truncate max-w-[170px]">
                  {tr("Xin chào", "Hi")}, {displayName}
                </span>
              </div>
              <h3 className="text-base font-bold text-foreground tracking-tight leading-snug">
                {current.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={markAsSeenAndClose}
            className="size-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors cursor-pointer shrink-0"
            aria-label={tr("Đóng hướng dẫn", "Close guide")}
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Segmented Progress Bar */}
        <div className="px-5 pb-3 flex items-center gap-1.5">
          {steps.map((s, idx) => (
            <button
              key={s.target}
              type="button"
              onClick={() => setActiveStep(idx)}
              title={s.title}
              aria-label={s.title}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-all duration-200 cursor-pointer",
                idx === activeStep
                  ? "bg-primary shadow-2xs"
                  : idx < activeStep
                  ? "bg-primary/45 hover:bg-primary/65"
                  : "bg-muted-foreground/20 hover:bg-muted-foreground/35"
              )}
            />
          ))}
        </div>

        {/* Body */}
        <div className="px-5 pb-4 space-y-3">
          <p className="text-xs text-foreground/90 leading-relaxed">
            {current.description}
          </p>

          <div className="rounded-xl border border-primary/20 bg-primary/[0.04] px-3.5 py-2.5 flex items-start gap-2.5">
            <Lightbulb className="size-4 text-primary shrink-0 mt-0.5" />
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              {current.tip}
            </p>
          </div>

          <div>
            <button
              type="button"
              onClick={() => {
                navigate(current.target);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-primary/10 text-[11px] font-semibold text-foreground hover:text-primary border border-border/60 hover:border-primary/30 transition-all cursor-pointer"
            >
              <span>{tr(`Đi tới «${current.title}»`, `Go to «${current.title}»`)}</span>
              <ArrowUpRight className="size-3.5" />
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-muted/30 border-t border-border/60 flex items-center justify-between gap-2 rounded-b-2xl">
          <button
            type="button"
            onClick={markAsSeenAndClose}
            className="text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            {tr("Bỏ qua hướng dẫn", "Skip tour")}
          </button>

          <div className="flex items-center gap-2">
            {activeStep > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setActiveStep((prev) => Math.max(0, prev - 1))}
                className="h-8 px-3 text-xs rounded-xl gap-1 cursor-pointer"
              >
                <ChevronLeft className="size-3.5" />
                <span>{tr("Trước", "Back")}</span>
              </Button>
            )}

            {isLastStep ? (
              <Button
                type="button"
                size="sm"
                onClick={markAsSeenAndClose}
                className="h-8 px-4 text-xs font-semibold rounded-xl gap-1.5 shadow-xs cursor-pointer"
              >
                <CheckCircle2 className="size-3.5" />
                <span>{tr("Hoàn tất", "Done")}</span>
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  setActiveStep((prev) => Math.min(steps.length - 1, prev + 1))
                }
                className="h-8 px-4 text-xs font-semibold rounded-xl gap-1 shadow-xs cursor-pointer"
              >
                <span>{tr("Tiếp theo", "Next")}</span>
                <ChevronRight className="size-3.5" />
              </Button>
            )}
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
