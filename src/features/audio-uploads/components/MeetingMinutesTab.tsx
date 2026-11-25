import { useMeetingMinutes, useGenerateMeetingMinute } from "@/features/meeting-minutes/hooks/useMeetingMinutes";
import { Button } from "@/shared/components/ui/button";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { ErrorState } from "@/shared/components/common/ErrorState";
import { 
  FileText, Loader2, Check, Info, Shield, Plus, X, 
  PenLine, CheckSquare, Square
} from "lucide-react";
import type { AudioUpload } from "@/features/audio-uploads/types";

interface MeetingMinutesTabProps {
  upload: AudioUpload;
  isCompleted: boolean;
}

export function MeetingMinutesTab({ upload, isCompleted }: MeetingMinutesTabProps) {
  const { data: minutes, isLoading, error } = useMeetingMinutes();
  const generateMutation = useGenerateMeetingMinute();

  if (isLoading) {
    return <div className="py-20 flex justify-center"><LoadingSpinner size="lg" /></div>;
  }

  if (error) {
    return (
      <div className="py-12">
         <ErrorState title="Lỗi tải dữ liệu" description="Không thể tải biên bản cuộc họp." />
      </div>
    );
  }

  const relatedMinutes =
    minutes?.filter(
      (m) => String(m.audioUploadId || "").trim() === String(upload.id || "").trim()
    ) || [];
  const latestMinute = relatedMinutes.length > 0 ? relatedMinutes[relatedMinutes.length - 1] : null;

  if (!latestMinute) {
    return (
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-background border border-border p-6 rounded-2xl shadow-sm">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <FileText className="size-6 text-primary" />
              Biên Bản Cuộc Họp
            </h2>
            <p className="text-muted-foreground mt-1">
              Tự động tổng hợp nội dung, quyết định và kết luận từ cuộc họp nhờ AI.
            </p>
          </div>
          <Button 
            onClick={() => generateMutation.mutate(upload.id)} 
            disabled={!isCompleted || generateMutation.isPending}
            className="gap-2 shrink-0 rounded-xl px-6 h-11"
          >
            {generateMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <FileText className="size-4" />
            )}
            Tạo Biên Bản Mới
          </Button>
        </div>

        {!isCompleted && (
          <div className="bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 p-4 rounded-xl text-sm flex items-center gap-2">
              Bạn chỉ có thể tạo biên bản họp sau khi âm thanh đã được phân tích và nhận diện người nói hoàn tất (Trạng thái: Hoàn thành).
          </div>
        )}

        <div className="bg-background rounded-2xl border border-border p-12 text-center shadow-sm">
          <div className="size-16 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="size-8 text-muted-foreground/50" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Chưa có biên bản họp</h3>
          <p className="text-muted-foreground max-w-md mx-auto mb-6">
            Bấm vào "Tạo Biên Bản Mới" để hệ thống phân tích và tổng hợp nội dung cuộc họp cho bạn.
          </p>
        </div>
      </div>
    );
  }

  // Parse sections by lines or array items if they exist
  const decisionsList: string[] = Array.isArray(latestMinute.keyDecisions)
    ? latestMinute.keyDecisions
        .map((d) => (typeof d === "string" ? d : d?.content || "").trim())
        .filter((l) => l !== "")
    : latestMinute.keyDecisions
    ? latestMinute.keyDecisions.split("\n").filter((l) => l.trim() !== "")
    : [];
  const conclusionsList = latestMinute.conclusions ? latestMinute.conclusions.split('\n').filter(l => l.trim() !== '') : [];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Left Column (Main Content) */}
      <div className="xl:col-span-2 space-y-6">
        <div className="bg-background rounded-2xl border border-border shadow-sm p-6 md:p-8">
          
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Nội Dung Biên Bản Cuộc Họp</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Trích xuất tự động bởi ICAMS AI Core và có thể chỉnh sửa trực tiếp.
              </p>
            </div>
            <Button className="bg-foreground text-background hover:bg-foreground/90 shrink-0 gap-2 h-10 rounded-xl px-5">
              <Check className="size-4" />
              Lưu Biên Bản
            </Button>
          </div>

          <div className="space-y-10">
            {/* Summary */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[13px] font-bold text-foreground tracking-wider uppercase">
                  1. TÓM TẮT NỘI DUNG CHÍNH (EXECUTIVE SUMMARY)
                </h3>
              </div>
              <div className="relative bg-muted/10 border border-border rounded-xl p-5 text-sm text-foreground/90 leading-relaxed shadow-sm min-h-[120px]">
                {latestMinute.summary}
                <div className="absolute bottom-3 right-3 text-muted-foreground hover:text-foreground cursor-pointer">
                  <PenLine className="size-4" />
                </div>
              </div>
            </section>

            {/* Key Decisions */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[13px] font-bold text-foreground tracking-wider uppercase">
                  2. CÁC QUYẾT ĐỊNH ĐÃ THÔNG QUA (KEY DECISIONS)
                </h3>
                <button className="text-primary hover:text-primary/80 text-sm font-semibold flex items-center gap-1">
                  <Plus className="size-4" /> Thêm quyết định
                </button>
              </div>
              <div className="space-y-3">
                {decisionsList.length > 0 ? decisionsList.map((decision, idx) => (
                  <div key={idx} className="flex items-center gap-3 bg-muted/10 border border-border rounded-xl px-4 py-3 text-sm text-foreground group shadow-sm transition-colors hover:bg-muted/30">
                    <Check className="size-4 text-green-600 shrink-0" />
                    <span className="flex-1">{decision.replace(/^[-*]\s*/, '')}</span>
                    <button className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity">
                      <X className="size-4" />
                    </button>
                  </div>
                )) : (
                  <div className="text-sm text-muted-foreground italic">Không có quyết định nào được ghi nhận.</div>
                )}
              </div>
            </section>

            {/* Conclusions */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[13px] font-bold text-foreground tracking-wider uppercase">
                  3. KẾT LUẬN CHUNG (CONCLUSIONS)
                </h3>
                <button className="text-primary hover:text-primary/80 text-sm font-semibold flex items-center gap-1">
                  <Plus className="size-4" /> Thêm kết luận
                </button>
              </div>
              <div className="space-y-3">
                {conclusionsList.length > 0 ? conclusionsList.map((conclusion, idx) => (
                  <div key={idx} className="flex items-center gap-3 bg-muted/10 border border-border rounded-xl px-4 py-3 text-sm text-foreground group shadow-sm transition-colors hover:bg-muted/30">
                    <div className="size-1.5 rounded-full bg-primary shrink-0" />
                    <span className="flex-1">{conclusion.replace(/^[-*]\s*/, '')}</span>
                    <button className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity">
                      <X className="size-4" />
                    </button>
                  </div>
                )) : (
                  <div className="text-sm text-muted-foreground italic">Không có kết luận nào được ghi nhận.</div>
                )}
              </div>
            </section>

            {/* Action Items */}
            {latestMinute.actionItems && latestMinute.actionItems.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[13px] font-bold text-foreground tracking-wider uppercase">
                    4. KẾ HOẠCH HÀNH ĐỘNG & NHIỆM VỤ (ACTION ITEMS)
                  </h3>
                  <button className="text-primary hover:text-primary/80 text-sm font-semibold flex items-center gap-1">
                    <Plus className="size-4" /> Thêm việc cần làm
                  </button>
                </div>
                
                <div className="border border-border rounded-xl overflow-hidden shadow-sm">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-muted/30 text-muted-foreground text-xs font-semibold uppercase tracking-wider border-b border-border">
                      <tr>
                        <th className="px-4 py-4 w-16 text-center">Xong</th>
                        <th className="px-4 py-4">Nhiệm vụ</th>
                        <th className="px-4 py-4 w-48">Người chịu trách nhiệm</th>
                        <th className="px-4 py-4 w-32">Hạn chót</th>
                        <th className="px-4 py-4 w-12"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {latestMinute.actionItems.map(item => (
                        <tr key={item.id} className="bg-background hover:bg-muted/10 transition-colors group">
                          <td className="px-4 py-3.5 text-center">
                            {item.status === 'completed' ? (
                              <CheckSquare className="size-5 text-primary inline-block cursor-pointer" />
                            ) : (
                              <Square className="size-5 text-muted-foreground inline-block cursor-pointer" />
                            )}
                          </td>
                          <td className="px-4 py-3.5 font-medium text-foreground">
                            {item.description}
                          </td>
                          <td className="px-4 py-3.5 font-medium text-foreground">
                            {item.personResponsible}
                            <span className="ml-1 text-[10px] text-muted-foreground">▼</span>
                          </td>
                          <td className="px-4 py-3.5 text-muted-foreground">
                            {item.deadline}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <button className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity">
                              <X className="size-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

          </div>
        </div>
      </div>

      {/* Right Column (Sidebar) */}
      <div className="xl:col-span-1">
        <div className="bg-background rounded-2xl border border-border p-6 shadow-sm sticky top-8">
          <div className="flex items-center gap-2 text-muted-foreground text-xs font-bold uppercase tracking-wider mb-5">
            <Shield className="size-4" />
            Trạng thái thẩm định biên bản
          </div>

          <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 rounded-xl p-5 mb-5">
            <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 font-bold mb-2 text-sm">
              <Info className="size-4" />
              CHỜ QUẢN TRỊ VIÊN DUYỆT
            </div>
            <p className="text-xs text-blue-900/70 dark:text-blue-300/70 leading-relaxed">
              Vui lòng rà soát nội dung trước khi bấm phê duyệt để xuất bản tệp PDF và gửi email cho người tham gia.
            </p>
            <Button className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm">
              Phê duyệt biên bản
            </Button>
          </div>
        </div>
      </div>

    </div>
  );
}
