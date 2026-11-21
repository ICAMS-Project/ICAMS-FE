import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  FileEdit,
  Mic,
  FolderOpen,
  Video,
  Workflow,
  CheckCircle2,
  FileDown,
  UploadCloud,
  Cpu,
  AudioLines,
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

const GUIDE_STORAGE_PREFIX = "icams_customer_guide_v2_seen_";

type GoalKey = "voice_profile" | "workspace_meeting" | "ai_minutes" | "review_export";

interface CustomerOnboardingGuideProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CustomerOnboardingGuide({
  open,
  onOpenChange,
}: CustomerOnboardingGuideProps) {
  const { tr } = useTranslation();
  const navigate = useNavigate();
  const { access_token, user, userId, role } = useAuthStore();
  const [step, setStep] = useState<number>(1);
  const [selectedGoal, setSelectedGoal] = useState<GoalKey>("voice_profile");
  const totalSteps = 4;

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

  const closeAndMarkSeen = (navigateTo?: string) => {
    try {
      localStorage.setItem(storageKey, "true");
    } catch {
      // ignore storage errors
    }
    setStep(1);
    onOpenChange(false);
    if (navigateTo) {
      navigate(navigateTo);
    }
  };

  const goalsList = useMemo(
    () => [
      {
        key: "voice_profile" as GoalKey,
        title: tr("Nhận diện giọng nói AI", "AI Voice Identification"),
        subtitle: tr(
          "Tạo mẫu giọng cá nhân để AI tự động gắn tên khi họp.",
          "Create your voice profile so AI attributes speakers automatically."
        ),
        icon: Mic,
        iconBg: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
        previewTitle: tr("Hồ sơ giọng nói thông minh", "Smart Voice Profile"),
        previewItems: [
          tr("Ghi âm hoặc tải lên đoạn giọng nói dài 10–60 giây", "Record or upload a clear 10–60s voice sample"),
          tr("Hệ thống tự động kiểm tra độ phân biệt giọng (Cosine Similarity)", "Automatic Cosine Similarity check prevents voice overlap"),
          tr("Đặt làm mẫu mặc định để dùng cho tất cả cuộc họp", "Set as default profile for every meeting you join"),
        ],
      },
      {
        key: "workspace_meeting" as GoalKey,
        title: tr("Quản lý cuộc họp theo nhóm", "Team Workspaces & Meetings"),
        subtitle: tr(
          "Tổ chức cuộc họp trong Workspace hoặc tham gia cuộc họp được mời.",
          "Organize meetings inside Workspaces or join invited meetings."
        ),
        icon: FolderOpen,
        iconBg: "bg-blue-500/12 text-blue-600 dark:text-blue-400",
        previewTitle: tr("Không gian làm việc & Cuộc họp", "Workspaces & Meetings"),
        previewItems: [
          tr("Quản lý phòng ban và danh sách cuộc họp theo từng Workspace", "Organize meetings by department or project Workspace"),
          tr("Mục «Cuộc họp được mời» gom riêng các cuộc họp từ workspace khác", "«Invited Meetings» collects external meeting invites in one place"),
          tr("Phân công rõ vai trò Chủ trì, Thư ký và Người tham gia", "Clear Host, Secretary, and Participant roles per meeting"),
        ],
      },
      {
        key: "ai_minutes" as GoalKey,
        title: tr("Bóc tách & Tạo biên bản AI", "AI Transcript & Minutes"),
        subtitle: tr(
          "Chuyển file ghi âm thành hội thoại có dấu thời gian & biên bản.",
          "Turn meeting audio into timestamped transcripts & structured minutes."
        ),
        icon: AudioLines,
        iconBg: "bg-purple-500/12 text-purple-600 dark:text-purple-400",
        previewTitle: tr("Tự động hóa ghi chép cuộc họp", "Automated Meeting Notes"),
        previewItems: [
          tr("Hỗ trợ tải file ghi âm MP3, WAV, M4A, FLAC, MP4", "Supports MP3, WAV, M4A, FLAC, and MP4 recordings"),
          tr("AI phân tách từng câu nói kèm độ khớp giọng nói (%)", "AI separates speaker turns with confidence scores"),
          tr("Tự động tóm tắt nội dung, quyết định & việc cần làm", "Auto-generates summary, key decisions & action items"),
        ],
      },
      {
        key: "review_export" as GoalKey,
        title: tr("Thẩm định, Sửa đổi & Xuất PDF", "Review, Revisions & PDF"),
        subtitle: tr(
          "Gửi yêu cầu chỉnh sửa, phê duyệt chính thức và gửi email PDF.",
          "Propose edits, officially approve minutes, and email PDFs."
        ),
        icon: FileDown,
        iconBg: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
        previewTitle: tr("Kiểm soát chất lượng biên bản", "Minutes Quality Control"),
        previewItems: [
          tr("Thư ký gửi yêu cầu chỉnh sửa kèm danh sách email nhận PDF", "Secretary sends revision requests with PDF recipient emails"),
          tr("Chủ trì có thể Phê duyệt hoặc Từ chối kèm lý do cụ thể", "Host can Approve or Reject with detailed feedback"),
          tr("Sau khi phê duyệt chính thức sẽ mở khóa xuất PDF & gửi mail", "Official approval unlocks PDF export and email delivery"),
        ],
      },
    ],
    [tr]
  );

  const activeGoalObj = goalsList.find((g) => g.key === selectedGoal) || goalsList[0];

  const starterKits = useMemo(
    () => [
      {
        icon: Mic,
        iconBg: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
        title: tr("Hồ sơ giọng nói", "Voice Profiles"),
        subtitle: tr(
          "Ghi âm 10–60s và đặt làm mẫu mặc định để AI nhận diện giọng của bạn.",
          "Record 10–60s and set as default so AI can identify your voice."
        ),
        route: "/voice-samples",
      },
      {
        icon: FolderOpen,
        iconBg: "bg-blue-500/12 text-blue-600 dark:text-blue-400",
        title: tr("Không gian làm việc", "Workspaces"),
        subtitle: tr(
          "Mở workspace của nhóm để xem, tạo cuộc họp và xử lý biên bản.",
          "Open your team workspaces to view, create meetings, and review minutes."
        ),
        route: "/workspaces",
      },
      {
        icon: Video,
        iconBg: "bg-violet-500/12 text-violet-600 dark:text-violet-400",
        title: tr("Thông tin cuộc họp được mời", "Invited Meeting Information"),
        subtitle: tr(
          "Truy cập nhanh các cuộc họp bạn được thêm trực tiếp từ workspace khác.",
          "Quickly access meetings you were directly invited to from other workspaces."
        ),
        route: "/invited-meetings",
      },
      {
        icon: FileEdit,
        iconBg: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
        title: tr("Yêu cầu sửa đổi", "Revision Requests"),
        subtitle: tr(
          "Theo dõi yêu cầu chỉnh sửa biên bản hoặc phê duyệt nếu bạn là Chủ trì.",
          "Track minutes revision requests or approve them if you are the Host."
        ),
        route: "/revisions",
      },
    ],
    [tr]
  );

  if (!open) return null;

  const progressPct = Math.round((step / totalSteps) * 100);
  const displayName =
    tokenInfo?.fullName || user?.fullName || user?.email || tr("bạn", "there");

  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4 lg:p-8 animate-in fade-in duration-200">
      <div className="w-full h-full sm:h-auto sm:max-h-[90dvh] max-w-6xl bg-card border-0 sm:border border-border sm:rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2">
        {/* ================= LEFT COLUMN: INTERACTIVE STEP CARD ================= */}
        <div className="flex flex-col justify-between p-5 sm:p-8 lg:p-10 overflow-y-auto bg-background">
          {/* Top Nav: Back + Cancel (mobile) */}
          <div className="flex items-center justify-between gap-3 mb-6">
            <div className="min-w-[72px]">
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(1, s - 1))}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>{tr("Quay lại", "Back")}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => closeAndMarkSeen()}
              className="lg:hidden text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {tr("Đóng", "Cancel")}
            </button>
          </div>

          {/* Center Card Container */}
          <div className="w-full max-w-md mx-auto space-y-5 my-auto">
            {/* Step X of 4 + thin progress bar */}
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-foreground whitespace-nowrap">
                {tr(`Bước ${step} / ${totalSteps}`, `Step ${step} of ${totalSteps}`)}
              </span>
              <div className="h-1.5 w-36 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-foreground transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Inner Bordered Card */}
            <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs space-y-5">
              {step === 1 && (
                <>
                  <div className="text-center space-y-1.5">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                      {tr("Chào mừng đến với ICAMS!", "Welcome to ICAMS!")}
                    </h2>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {tr(
                        `Xin chào ${displayName}, chọn một tính năng bên dưới để xem nhanh cách hệ thống hỗ trợ cuộc họp của bạn.`,
                        `Hi ${displayName}, pick any capability below to preview how ICAMS streamlines your meetings.`
                      )}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {goalsList.map((item) => {
                      const Icon = item.icon;
                      const isSelected = selectedGoal === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setSelectedGoal(item.key)}
                          className={cn(
                            "w-full p-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer",
                            isSelected
                              ? "border-foreground/40 bg-muted/40 shadow-sm ring-1 ring-foreground/15"
                              : "border-border/80 bg-background hover:bg-muted/30 hover:border-border"
                          )}
                        >
                          <div
                            className={cn(
                              "size-9 rounded-lg flex items-center justify-center shrink-0",
                              item.iconBg
                            )}
                          >
                            <Icon className="size-4.5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-foreground">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                              {item.subtitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => closeAndMarkSeen()}
                      className="flex-1 h-10 rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      {tr("Bỏ qua", "Skip")}
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setStep(2)}
                      className="flex-1 h-10 rounded-xl text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 cursor-pointer"
                    >
                      {tr("Tiếp tục", "Continue")}
                    </Button>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <div className="text-center space-y-1.5">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                      {tr("Thiết lập Hồ sơ giọng nói", "Set Up Voice Profile")}
                    </h2>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {tr(
                        "AI dùng mẫu giọng của bạn để tự động gắn đúng tên người nói trong bản ghi cuộc họp.",
                        "AI uses your voice sample to automatically attribute speakers in meeting transcripts."
                      )}
                    </p>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    {[
                      tr(
                        "Vào mục «Hồ sơ giọng nói» trên thanh menu bên trái.",
                        "Open «Voice Profiles» from the sidebar menu."
                      ),
                      tr(
                        "Ghi âm trực tiếp hoặc tải lên file âm thanh rõ tiếng (10–60 giây).",
                        "Record live or upload a clear 10–60s voice clip."
                      ),
                      tr(
                        "Đặt làm mẫu mặc định để hệ thống dùng cho mọi cuộc họp.",
                        "Set it as your default profile across all meetings."
                      ),
                    ].map((txt) => (
                      <div
                        key={txt}
                        className="p-3 rounded-xl border border-border/70 bg-muted/20 flex items-start gap-2.5"
                      >
                        <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span className="text-foreground/90 leading-relaxed">{txt}</span>
                      </div>
                    ))}
                  </div>

                  <Button
                    type="button"
                    onClick={() => setStep(3)}
                    className="w-full h-10 rounded-xl text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 cursor-pointer"
                  >
                    {tr("Tiếp theo: Quy trình cuộc họp", "Next: Meeting Workflow")}
                  </Button>
                </>
              )}

              {step === 3 && (
                <>
                  <div className="text-center space-y-1.5">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                      {tr("Quy trình 3 bước cuộc họp", "3-Step Meeting Workflow")}
                    </h2>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {tr(
                        "Mọi cuộc họp trong ICAMS đều đi qua 3 bước rõ ràng từ ghi âm đến biên bản chính thức.",
                        "Every meeting in ICAMS follows 3 structured steps from audio to approved minutes."
                      )}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <div className="p-3 rounded-xl border border-border/80 bg-background flex items-start gap-3">
                      <div className="size-8 rounded-lg bg-blue-500/12 text-blue-600 flex items-center justify-center shrink-0">
                        <UploadCloud className="size-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-foreground">
                          {tr("1. Tải File Ghi Âm", "1. Upload Audio")}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {tr(
                            "Thư ký tải audio lên; hệ thống kiểm tra trùng lặp giọng nói (Cosine Similarity).",
                            "Secretary uploads audio; system checks speaker voice similarity."
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl border border-border/80 bg-background flex items-start gap-3">
                      <div className="size-8 rounded-lg bg-purple-500/12 text-purple-600 flex items-center justify-center shrink-0">
                        <Cpu className="size-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-foreground">
                          {tr("2. Phân Tích AI", "2. AI Analysis")}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {tr(
                            "Bấm «Bắt đầu phân tích AI» để bóc tách hội thoại & định danh người nói.",
                            "Click «Start AI Analysis» to transcribe and attribute speakers."
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl border border-border/80 bg-background flex items-start gap-3">
                      <div className="size-8 rounded-lg bg-emerald-500/12 text-emerald-600 flex items-center justify-center shrink-0">
                        <FileDown className="size-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-foreground">
                          {tr("3. Thẩm Định & Duyệt", "3. Review & Approve")}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {tr(
                            "Gửi yêu cầu sửa đổi, Chủ trì phê duyệt chính thức để xuất PDF & gửi email.",
                            "Send revision requests; Host approves to unlock PDF export & email."
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  <Button
                    type="button"
                    onClick={() => setStep(4)}
                    className="w-full h-10 rounded-xl text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 cursor-pointer"
                  >
                    {tr("Tiếp theo: Bắt đầu ngay", "Next: Starter Actions")}
                  </Button>
                </>
              )}

              {step === 4 && (
                <>
                  <div className="text-center space-y-1.5">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                      {tr("Lối tắt bắt đầu nhanh", "Recommended Starter Kits")}
                    </h2>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {tr(
                        "Chọn một mục bên dưới để mở ngay tính năng bạn muốn trải nghiệm.",
                        "Choose any area below to jump straight in and start working."
                      )}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {starterKits.map((kit) => {
                      const KitIcon = kit.icon;
                      return (
                        <button
                          key={kit.route}
                          type="button"
                          onClick={() => closeAndMarkSeen(kit.route)}
                          className="w-full p-3 rounded-xl border border-border/80 bg-background hover:bg-muted/30 hover:border-foreground/30 hover:shadow-sm transition-all text-left flex items-center gap-3 cursor-pointer"
                        >
                          <div
                            className={cn(
                              "size-9 rounded-lg flex items-center justify-center shrink-0",
                              kit.iconBg
                            )}
                          >
                            <KitIcon className="size-4.5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-foreground">
                              {kit.title}
                            </p>
                            <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                              {kit.subtitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <Button
                    type="button"
                    onClick={() => closeAndMarkSeen()}
                    className="w-full h-10 rounded-xl text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 cursor-pointer"
                  >
                    {tr("Bắt đầu sử dụng", "Get started")}
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="h-4 hidden lg:block" />
        </div>

        {/* ================= RIGHT COLUMN: LIVE VISUAL PREVIEW ================= */}
        <div className="hidden lg:flex flex-col justify-between bg-muted/35 border-l border-border/70 p-10">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => closeAndMarkSeen()}
              className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              {tr("Đóng", "Cancel")}
            </button>
          </div>

          <div className="max-w-md mx-auto w-full space-y-6 my-auto">
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-foreground tracking-tight">
                {step === 1
                  ? activeGoalObj.previewTitle
                  : step === 2
                  ? tr("Nhận diện người nói chính xác", "Accurate Speaker Attribution")
                  : step === 3
                  ? tr("Từ Audio đến Biên bản hoàn chỉnh", "From Audio to Final Minutes")
                  : tr("Sẵn sàng cho cuộc họp tiếp theo", "Ready for Your Next Meeting")}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {step === 1
                  ? activeGoalObj.subtitle
                  : step === 2
                  ? tr(
                      "Hệ thống trích xuất vector giọng nói giúp phân tách rõ từng người phát biểu trong phòng họp.",
                      "Voice embedding vectors help separate every speaker clearly during meetings."
                    )
                  : step === 3
                  ? tr(
                      "Mọi bước đều được kiểm soát chặt chẽ giữa Thư ký và Người chủ trì.",
                      "Every step is cleanly coordinated between Secretary and Meeting Host."
                    )
                  : tr(
                      "Bạn có thể mở lại hướng dẫn này bất kỳ lúc nào qua biểu tượng (?) trên thanh tiêu đề.",
                      "You can reopen this guide anytime using the (?) icon in the top header."
                    )}
              </p>

              {/* Mini indicator pill */}
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-background border border-border/80 shadow-2xs">
                {Array.from({ length: totalSteps }).map((_, idx) => (
                  <span
                    key={idx}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      idx + 1 === step
                        ? "w-4 bg-foreground"
                        : "w-1.5 bg-muted-foreground/30"
                    )}
                  />
                ))}
              </div>
            </div>

            {/* Mock UI Preview Card */}
            <div className="rounded-2xl border border-border/80 bg-background p-6 shadow-lg space-y-4">
              {step === 1 && (
                <>
                  <div className="flex items-center justify-between border-b border-border/60 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={cn(
                          "size-8 rounded-lg flex items-center justify-center",
                          activeGoalObj.iconBg
                        )}
                      >
                        <activeGoalObj.icon className="size-4" />
                      </div>
                      <p className="text-xs font-bold text-foreground">
                        {activeGoalObj.title}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                      ICAMS
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {activeGoalObj.previewItems.map((item) => (
                      <div
                        key={item}
                        className="flex items-start gap-2.5 text-xs text-foreground/90"
                      >
                        <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="size-9 rounded-xl bg-emerald-500/12 text-emerald-600 flex items-center justify-center">
                        <Mic className="size-4.5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-foreground">
                          Voice_Profile_Default.wav
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          15s • {tr("Mặc định", "Default")}
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                      {tr("Sẵn sàng AI", "AI Ready")}
                    </span>
                  </div>
                  <div className="h-10 rounded-xl bg-muted/40 border border-border/60 flex items-center gap-1 px-3">
                    {[30, 55, 80, 45, 70, 90, 50, 65, 40, 75, 85, 50, 60, 35, 70, 55].map(
                      (h, i) => (
                        <div
                          key={i}
                          className="flex-1 rounded-full bg-primary/60"
                          style={{ height: `${h}%` }}
                        />
                      )
                    )}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-emerald-600">
                      <CheckCircle2 className="size-3.5" />
                      {tr("1. Ghi âm", "1. Audio")}
                    </span>
                    <span className="h-px flex-1 mx-2 bg-emerald-300" />
                    <span className="inline-flex items-center gap-1.5 text-emerald-600">
                      <CheckCircle2 className="size-3.5" />
                      {tr("2. AI", "2. AI")}
                    </span>
                    <span className="h-px flex-1 mx-2 bg-emerald-300" />
                    <span className="inline-flex items-center gap-1.5 text-blue-600">
                      <Workflow className="size-3.5" />
                      {tr("3. Duyệt", "3. Approve")}
                    </span>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5 space-y-2">
                    <p className="text-xs font-bold text-foreground">
                      {tr("Biên bản cuộc họp", "Meeting Minutes")}
                    </p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      {tr(
                        "Tóm tắt nội dung, quyết định đã thông qua và danh sách công việc kèm hạn chót.",
                        "Executive summary, key decisions, and action items with deadlines."
                      )}
                    </p>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                    <span className="text-xs font-bold text-foreground">
                      ICAMS Workspace
                    </span>
                    <span className="text-[10px] font-semibold text-primary">
                      {tr("Sẵn sàng", "Ready")}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {starterKits.map((k) => {
                      const KIcon = k.icon;
                      return (
                        <div
                          key={k.route}
                          className="p-2.5 rounded-xl border border-border/70 bg-muted/20 flex items-center gap-2"
                        >
                          <div
                            className={cn(
                              "size-7 rounded-lg flex items-center justify-center shrink-0",
                              k.iconBg
                            )}
                          >
                            <KIcon className="size-3.5" />
                          </div>
                          <span className="text-[11px] font-semibold text-foreground truncate">
                            {k.title}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="h-4" />
        </div>
      </div>
    </div>
  );
}
