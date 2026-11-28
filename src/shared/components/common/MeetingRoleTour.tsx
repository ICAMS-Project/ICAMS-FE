import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useAuthStore } from "@/features/auth/store";
import { useTranslation } from "@/shared/i18n";
import {
  getRoleTourStorageKey,
  hasSeenRoleTour,
  normalizeMeetingRole,
} from "./meetingRoleTourUtils";

export interface RoleTourStep {
  id: string;
  targetId: string;
  requiredStep?: 1 | 2 | 3;
  requiresAiDone?: boolean;
  titleVi: string;
  titleEn: string;
  descVi: string;
  descEn: string;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface MeetingRoleTourProps {
  userMeetingRole?: string | null;
  currentStep: 1 | 2 | 3;
  isAiCompleted?: boolean;
  onGoToStep?: (step: 1 | 2 | 3) => void;
}

export function MeetingRoleTour({
  userMeetingRole,
  currentStep,
  isAiCompleted = false,
}: MeetingRoleTourProps) {
  const { tr } = useTranslation();
  const userId = useAuthStore((s) => s.userId || s.user?.id);
  const normalizedRole = useMemo(
    () => normalizeMeetingRole(userMeetingRole),
    [userMeetingRole]
  );

  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);

  const allRoleSteps = useMemo<RoleTourStep[]>(() => {
    if (normalizedRole === "secretary") {
      return [
        {
          id: "sec-role",
          targetId: "meeting-role-badge",
          titleVi: "Vai trò của bạn: Thư ký (Secretary)",
          titleEn: "Your Role: Meeting Secretary",
          descVi:
            "Chúc mừng! Đây là lần đầu bạn được phân quyền làm Thư ký cuộc họp. Bạn chịu trách nhiệm chuẩn bị thông tin, tải file ghi âm, chạy phân tích AI và tạo biên bản.",
          descEn:
            "Welcome! This is your first time as Meeting Secretary. You can manage meeting info, upload recordings, run AI analysis, and draft minutes.",
        },
        {
          id: "sec-guest",
          targetId: "step1-add-guest-btn",
          requiredStep: 1,
          titleVi: "Thêm khách mời cuộc họp",
          titleEn: "Add External Guests",
          descVi:
            "Nhấn nút «Thêm khách mời» nếu cuộc họp có khách mời ngoài hệ thống cần tham gia hoặc nhận diện giọng nói.",
          descEn:
            "Click «Add Guest» to invite external participants who are not registered in this workspace.",
        },
        {
          id: "sec-info",
          targetId: "step1-meeting-info-fields",
          requiredStep: 1,
          titleVi: "Kiểm tra & điền Thông tin cuộc họp",
          titleEn: "Review & Fill Meeting Information",
          descVi:
            "Điền hoặc kiểm tra lại Tiêu đề cuộc họp, Không gian làm việc, Ngày diễn ra, Giờ bắt đầu và Mô tả mục tiêu bên phải.",
          descEn:
            "Review or fill in Meeting Title, Workspace, Date, Start Time, and Goal Description on the right panel.",
        },
        {
          id: "sec-participants",
          targetId: "step1-participants-panel",
          requiredStep: 1,
          titleVi: "Thành viên tham gia & Phân tích giọng nói",
          titleEn: "Participants & Voice Profile Status",
          descVi:
            "Theo dõi danh sách người tham gia cuộc họp và trạng thái mẫu giọng nói (Voice Profile) để AI tự động nhận diện chính xác từng người phát biểu.",
          descEn:
            "Check meeting participants and their Voice Profile status so AI can accurately attribute speakers.",
        },
        {
          id: "sec-upload",
          targetId: "step1-upload-area",
          requiredStep: 1,
          titleVi: "Chọn & Tải lên file ghi âm (Upload Audio)",
          titleEn: "Select & Upload Audio Recording",
          descVi:
            "Kéo thả hoặc bấm «Duyệt file từ máy tính» để chọn file ghi âm (MP3, WAV, M4A, FLAC, MP4), sau đó nhấn nút «Tải bản ghi» ở bên phải.",
          descEn:
            "Drag & drop or click «Browse from computer» to choose your recording, then click «Upload Recording» on the right.",
        },
        {
          id: "sec-ai-analyze",
          targetId: "step2-start-ai-btn",
          requiredStep: 2,
          titleVi: "Nhấn nút Phân tích AI",
          titleEn: "Click Start AI Analysis",
          descVi:
            "Sau khi tải file ghi âm thành công, nhấn nút «Bắt đầu phân tích AI» để hệ thống tự động tách người nói và bóc tách lời thoại.",
          descEn:
            "Once uploaded, click «Start AI Analysis» to run speaker diarization and speech-to-text.",
        },
        {
          id: "sec-ai-done",
          targetId: "step2-generate-minutes-btn",
          requiredStep: 2,
          requiresAiDone: true,
          titleVi: "Xem Transcript & Tạo Biên bản bằng AI",
          titleEn: "View Transcript & Generate Minutes",
          descVi:
            "Phân tích AI đã hoàn tất! Bấm «Tạo Biên Bản Cuộc Họp Bằng AI» hoặc «Vào Bước 3: Xem & Duyệt» để xem transcript chi tiết và biên bản.",
          descEn:
            "AI analysis is complete! Click «Generate Meeting Minutes with AI» or «Go to Step 3: Review & Approve» to inspect transcripts and minutes.",
        },
        {
          id: "sec-review",
          targetId: "step3-tabs-bar",
          requiredStep: 3,
          titleVi: "Kiểm tra Biên bản & Transcript",
          titleEn: "Review Minutes & Transcripts",
          descVi:
            "Tại Bước 3, bạn có thể xem & chỉnh sửa Biên bản họp, chuyển sang tab «Âm thanh và Nội Dung» để sửa transcript / nhãn người nói và gửi yêu cầu duyệt cho Chủ trì.",
          descEn:
            "In Step 3, review & edit Meeting Minutes, switch to «Audio & Transcript» to refine utterances, and submit revision requests to the Host.",
        },
      ];
    }

    if (normalizedRole === "manager") {
      return [
        {
          id: "mgr-role",
          targetId: "meeting-role-badge",
          titleVi: "Vai trò của bạn: Chủ trì (Host / Manager)",
          titleEn: "Your Role: Meeting Host / Manager",
          descVi:
            "Đây là lần đầu bạn giữ vai trò Chủ trì cuộc họp. Bạn có quyền thẩm định, phê duyệt chính thức hoặc từ chối yêu cầu chỉnh sửa biên bản do Thư ký gửi lên.",
          descEn:
            "This is your first time as Meeting Host. You can review, officially approve, or reject revision requests submitted by the Secretary.",
        },
        {
          id: "mgr-review",
          targetId: "step3-tabs-bar",
          requiredStep: 3,
          titleVi: "Thẩm định Biên bản & Xuất PDF",
          titleEn: "Review Minutes & Export PDF",
          descVi:
            "Kiểm tra nội dung biên bản, đối chiếu transcript và nhấn Phê duyệt khi mọi thông tin đã chính xác.",
          descEn:
            "Review minutes, verify transcripts, and approve when ready to unlock PDF export.",
        },
      ];
    }

    if (normalizedRole === "participant") {
      return [
        {
          id: "part-role",
          targetId: "meeting-role-badge",
          titleVi: "Vai trò của bạn: Thành viên tham gia",
          titleEn: "Your Role: Meeting Participant",
          descVi:
            "Đây là lần đầu bạn tham gia cuộc họp với vai trò Thành viên. Bạn có thể theo dõi thông tin cuộc họp, nghe lại bản ghi âm, xem transcript và đọc biên bản chính thức.",
          descEn:
            "Welcome to your first meeting as a Participant. You can view meeting details, listen to recordings, read transcripts, and view approved minutes.",
        },
      ];
    }

    return [];
  }, [normalizedRole]);

  // Filter steps relevant to the current workflow step & AI state
  const visibleSteps = useMemo(() => {
    return allRoleSteps.filter((s) => {
      if (s.requiredStep && s.requiredStep !== currentStep) return false;
      if (s.requiresAiDone && !isAiCompleted) return false;
      if (
        s.id === "sec-ai-analyze" &&
        currentStep === 2 &&
        isAiCompleted
      ) {
        return false;
      }
      return true;
    });
  }, [allRoleSteps, currentStep, isAiCompleted]);

  // Auto-open on first time experiencing this meeting role
  useEffect(() => {
    if (!normalizedRole) return;
    if (!hasSeenRoleTour(userId, normalizedRole)) {
      const t = window.setTimeout(() => {
        setActiveIndex(0);
        setIsOpen(true);
      }, 350);
      return () => window.clearTimeout(t);
    }
  }, [normalizedRole, userId]);

  // Reset activeIndex when step changes while tour is open
  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => {
      setActiveIndex(0);
    }, 150);
    return () => window.clearTimeout(t);
  }, [currentStep, isAiCompleted, isOpen]);

  const currentTourStep = visibleSteps[activeIndex] || visibleSteps[0];

  const updateSpotlightRect = useCallback(() => {
    if (!isOpen || !currentTourStep) {
      setRect(null);
      return;
    }
    const el = document.querySelector(
      `[data-tour-id="${currentTourStep.targetId}"]`
    ) as HTMLElement | null;
    if (!el) {
      setRect(null);
      return;
    }
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    const box = el.getBoundingClientRect();
    setRect({
      top: Math.max(8, box.top - 6),
      left: Math.max(8, box.left - 6),
      width: box.width + 12,
      height: box.height + 12,
    });
  }, [isOpen, currentTourStep]);

  useEffect(() => {
    const t1 = window.setTimeout(updateSpotlightRect, 30);
    const t2 = window.setTimeout(updateSpotlightRect, 280);
    window.addEventListener("resize", updateSpotlightRect);
    window.addEventListener("scroll", updateSpotlightRect, true);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener("resize", updateSpotlightRect);
      window.removeEventListener("scroll", updateSpotlightRect, true);
    };
  }, [updateSpotlightRect]);

  const markSeenAndClose = () => {
    if (normalizedRole) {
      try {
        localStorage.setItem(
          getRoleTourStorageKey(userId, normalizedRole),
          "true"
        );
      } catch {
        // ignore storage errors
      }
    }
    setIsOpen(false);
  };

  if (!normalizedRole) return null;

  // Calculate popover position safely inside viewport
  const getPopoverStyle = (): React.CSSProperties => {
    if (!rect || typeof window === "undefined") {
      return {
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
      };
    }
    const popoverWidth = 360;
    const popoverHeight = 230;
    const margin = 14;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let top = rect.top + rect.height + margin;
    if (top + popoverHeight > vh - 16) {
      top = Math.max(16, rect.top - popoverHeight - margin);
    }

    let left = rect.left;
    if (left + popoverWidth > vw - 16) {
      left = Math.max(16, vw - popoverWidth - 16);
    }
    return {
      top: `${top}px`,
      left: `${left}px`,
      width: `${Math.min(popoverWidth, vw - 32)}px`,
    };
  };

  const isLastVisible = activeIndex >= visibleSteps.length - 1;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          setActiveIndex(0);
          setIsOpen(true);
        }}
        className="h-7 px-2.5 text-[11px] font-semibold rounded-xl gap-1 border-primary/30 text-primary hover:bg-primary/10 cursor-pointer"
        title={tr(
          "Xem hướng dẫn theo vai trò cuộc họp",
          "View meeting role guide"
        )}
      >
        <HelpCircle className="size-3.5" />
        <span>{tr("Hướng dẫn vai trò", "Role Guide")}</span>
      </Button>

      {isOpen && currentTourStep && (
        <div className="fixed inset-0 z-[80]">
          {/* Dimmed Backdrop */}
          <div
            className="fixed inset-0 bg-black/55 transition-opacity"
            onClick={markSeenAndClose}
          />

          {/* Spotlight Highlight Box */}
          {rect && (
            <div
              className="fixed z-[81] rounded-2xl border-2 border-primary shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] pointer-events-none transition-all duration-300"
              style={{
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
              }}
            />
          )}

          {/* Floating Tooltip Card */}
          <div
            className="fixed z-[82] rounded-2xl border border-primary/40 bg-card text-card-foreground p-5 shadow-2xl space-y-3.5 animate-in fade-in zoom-in-95 duration-200"
            style={getPopoverStyle()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold text-primary border border-primary/20">
                <Sparkles className="size-3" />
                <span>
                  {tr("Bước", "Step")} {activeIndex + 1}/{visibleSteps.length}
                </span>
              </div>
              <button
                type="button"
                onClick={markSeenAndClose}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                aria-label="Close"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-sm font-bold text-foreground leading-snug">
                {tr(currentTourStep.titleVi, currentTourStep.titleEn)}
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {tr(currentTourStep.descVi, currentTourStep.descEn)}
              </p>
            </div>

            {normalizedRole === "secretary" &&
              currentStep === 1 &&
              isLastVisible && (
                <p className="text-[11px] text-primary bg-primary/10 rounded-xl px-3 py-2 font-medium">
                  {tr(
                    "Mẹo: Sau khi tải file ghi âm và sang Bước 2, hướng dẫn sẽ tự động tiếp tục chỉ dẫn nút Phân tích AI!",
                    "Tip: After uploading audio and moving to Step 2, the guide will continue with AI Analysis!"
                  )}
                </p>
              )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={markSeenAndClose}
                className="text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {tr("Đã hiểu / Bỏ qua", "Skip")}
              </button>

              <div className="flex items-center gap-1.5">
                {activeIndex > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                    className="h-8 px-2.5 text-xs rounded-xl gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="size-3.5" />
                    <span>{tr("Trước", "Back")}</span>
                  </Button>
                )}

                {!isLastVisible ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      setActiveIndex((i) =>
                        Math.min(visibleSteps.length - 1, i + 1)
                      )
                    }
                    className="h-8 px-3 text-xs rounded-xl gap-1 cursor-pointer"
                  >
                    <span>{tr("Tiếp theo", "Next")}</span>
                    <ArrowRight className="size-3.5" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      if (normalizedRole === "secretary" && currentStep < 3) {
                        setIsOpen(false);
                      } else {
                        markSeenAndClose();
                      }
                    }}
                    className="h-8 px-3 text-xs rounded-xl gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="size-3.5" />
                    <span>
                      {normalizedRole === "secretary" && currentStep < 3
                        ? tr("Tiếp tục thao tác", "Got it")
                        : tr("Hoàn tất", "Finish")}
                    </span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
