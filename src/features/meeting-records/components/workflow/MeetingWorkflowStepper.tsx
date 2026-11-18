import React from "react";
import { Check } from "lucide-react";
import { useTranslation } from "@/shared/i18n";

export type WorkflowStep = 1 | 2 | 3;

interface MeetingWorkflowStepperProps {
  currentStep: WorkflowStep;
  onStepChange?: (step: WorkflowStep) => void;
  isAudioUploaded?: boolean;
  isAiComplete?: boolean;
  isMinutesComplete?: boolean;
}

export const MeetingWorkflowStepper: React.FC<MeetingWorkflowStepperProps> = ({
  currentStep,
  onStepChange,
  isAudioUploaded = false,
  isAiComplete = false,
  isMinutesComplete = false,
}) => {
  const { tr } = useTranslation();
  const steps = [
    { number: 1 as WorkflowStep, label: tr("Tải File Ghi Âm", "Upload Audio") },
    { number: 2 as WorkflowStep, label: tr("Phân Tích AI", "AI Analysis") },
    { number: 3 as WorkflowStep, label: tr("Thẩm Định & Duyệt", "Review & Approve") },
  ];

  return (
    <div className="w-full bg-white dark:bg-card border border-border/80 rounded-2xl px-6 py-4 shadow-xs">
      <div className="flex items-center justify-between max-w-2xl mx-auto text-xs font-medium">
        {steps.map((step, index) => {
          const isCurrent = currentStep === step.number;
          // Step 1 is ONLY done if an audio file was actually uploaded!
          // Step 2 is ONLY done if AI analysis has completed!
          // Step 3 is ONLY done if minutes, audio, and content are all present!
          const isDone =
            (step.number === 1 && isAudioUploaded) ||
            (step.number === 2 && isAiComplete) ||
            (step.number === 3 && isMinutesComplete);

          return (
            <React.Fragment key={step.number}>
              {/* Step item */}
              <button
                type="button"
                onClick={() => onStepChange?.(step.number)}
                className="flex items-center gap-2.5 transition-opacity hover:opacity-90 focus:outline-hidden cursor-pointer"
              >
                {/* Step Circle */}
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-all ${
                    isDone
                      ? `bg-emerald-600 text-white shadow-2xs ${
                          isCurrent
                            ? "ring-4 ring-emerald-100 dark:ring-emerald-950"
                            : ""
                        }`
                      : isCurrent
                      ? "bg-blue-600 text-white shadow-xs ring-4 ring-blue-100 dark:ring-blue-950"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500"
                  }`}
                >
                  {isDone ? (
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  ) : (
                    step.number
                  )}
                </div>

                {/* Step Label */}
                <span
                  className={`text-xs font-semibold whitespace-nowrap transition-colors ${
                    isCurrent
                      ? isDone
                        ? "text-emerald-700 dark:text-emerald-400 font-bold"
                        : "text-blue-600 dark:text-blue-400 font-bold"
                      : isDone
                      ? "text-foreground font-medium"
                      : "text-muted-foreground"
                  }`}
                >
                  {step.label}
                </span>
              </button>

              {/* Connector line between steps */}
              {index < steps.length - 1 && (
                <div
                  className={`flex-1 max-w-[60px] sm:max-w-[100px] h-[1px] mx-3 transition-colors ${
                    (step.number === 1 && isAudioUploaded) ||
                    (step.number === 2 && isAiComplete)
                      ? "bg-emerald-300 dark:bg-emerald-800/70"
                      : "bg-border"
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
