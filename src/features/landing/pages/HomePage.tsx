import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";

import {
  ArrowRight,
  AudioLines,
  Bot,
  FileAudio,
  FileText,
  Mic2,
  ShieldCheck,
  Upload,
  Users,
} from "lucide-react";

import { Link } from "react-router-dom";
import { useAuthStore } from "@/features/auth/store";
import { useTranslation } from "@/shared/i18n";

export default function HomePage() {
  const { tr } = useTranslation();
  const access_token = useAuthStore((state) => state.access_token);
  const targetRoute = access_token ? "/meetings" : "/login";

  const features = [
    {
      icon: AudioLines,
      title: tr("Chuyển giọng nói thành văn bản", "Speech to Text"),
      description: tr(
        "Chuyển đổi nội dung cuộc họp tiếng Việt thành bản ghi có dấu thời gian.",
        "Convert meeting audio into timestamped transcripts."
      ),
    },
    {
      icon: Users,
      title: tr("Nhận diện người nói", "Speaker Identification"),
      description: tr(
        "Phân đoạn hội thoại và xác định người nói dựa trên hồ sơ giọng nói.",
        "Segment conversations and identify speakers from voice profiles."
      ),
    },
    {
      icon: Bot,
      title: tr("Phân tích cuộc họp bằng AI", "AI Meeting Analysis"),
      description: tr(
        "Phân tích chủ đề, quyết định, công việc cần thực hiện và hạn chót.",
        "Analyze topics, key decisions, action items, and deadlines."
      ),
    },
    {
      icon: FileText,
      title: tr("Biên bản cuộc họp", "Meeting Minutes"),
      description: tr(
        "Tự động tạo bản nháp biên bản cuộc họp có cấu trúc để rà soát và phê duyệt.",
        "Automatically draft structured meeting minutes for review and approval."
      ),
    },
  ];

  const workflow = [
    {
      number: "01",
      icon: Upload,
      title: tr("Tải lên tệp ghi âm", "Upload Audio"),
      description: tr(
        "Thư ký tải tệp ghi âm cuộc họp đã thu trước lên hệ thống.",
        "The Secretary uploads the pre-recorded meeting audio file to the system."
      ),
    },
    {
      number: "02",
      icon: Mic2,
      title: tr("Xử lý AI", "AI Processing"),
      description: tr(
        "AI thực hiện phân tách đoạn nói, nhận diện người nói và chuyển giọng nói thành văn bản.",
        "AI performs diarization, speaker identification, and speech-to-text transcription."
      ),
    },
    {
      number: "03",
      icon: Bot,
      title: tr("Phân tích nội dung", "Content Analysis"),
      description: tr(
        "Hệ thống xác định chủ đề, nội dung chính, quyết định, công việc cần làm và hạn chót.",
        "The system extracts topics, key points, decisions, action items, and deadlines."
      ),
    },
    {
      number: "04",
      icon: FileText,
      title: tr("Tạo biên bản", "Generate Minutes"),
      description: tr(
        "AI tạo bản nháp biên bản để Người chủ trì kiểm tra, chỉnh sửa và phê duyệt.",
        "AI drafts the meeting minutes for the Host to review, edit, and approve."
      ),
    },
  ];

  return (
    <div className="relative min-h-screen w-full bg-background">

      {/* ================= HERO ================= */}
      <main className="w-full flex-1">

        <section
          className="
            relative
            min-h-screen
            flex
            items-center
            overflow-hidden
            border-b
            bg-background
          "
        >
          {/* =====================================
              HERO BACKGROUND
              Grid chạy từ đầu màn hình
          ====================================== */}
          <div className="absolute inset-0 pointer-events-none">

            {/* Glow góc phải */}
            <div
              className="
                absolute
                -right-[100px]
                -top-[150px]
                size-[600px]
                rounded-full
                bg-primary/10
                blur-[120px]
              "
            />

            {/* Glow góc trái dưới */}
            <div
              className="
                absolute
                -bottom-[200px]
                -left-[100px]
                size-[500px]
                rounded-full
                bg-primary/5
                blur-[120px]
              "
            />

            {/* Grid */}
            <div
              className="
                absolute
                inset-0
                opacity-[0.05]
                [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)]
                [background-size:60px_60px]
              "
            />
          </div>

          <div
  className="
    relative
    z-10
    w-full
    px-6
    pt-28
    pb-20
    sm:px-10
    lg:px-16
    lg:pt-32
    lg:pb-28
  "
>
            <div className="grid lg:grid-cols-2 gap-16 lg:gap-20 items-center">
              {/* LEFT */}
<div className="max-w-3xl">
  {/* Main content */}
  <div className="space-y-7">
    <h1
      className="
        text-5xl
        font-black
        leading-[1.22]
        tracking-[-0.03em]

        sm:text-6xl
        sm:leading-[1.2]

        lg:text-7xl

        xl:text-[84px]
        xl:leading-[1.18]
      "
    >
      <span className="block">
        {tr("CUỘC HỌP", "SMARTER")}
      </span>

      <span className="mt-2 block text-primary sm:mt-3">
        {tr("THÔNG MINH HƠN.", "MEETINGS.")}
      </span>
    </h1>

    <p
      className="
        max-w-xl
        text-base
        leading-7
        text-muted-foreground

        sm:text-lg
        sm:leading-8
      "
    >
      {tr(
        "ICAMS chuyển đổi nội dung cuộc họp thành bản ghi có nhận diện người nói, phân tích nội dung và tự động tạo biên bản có cấu trúc.",
        "ICAMS turns meeting audio into speaker-attributed transcripts, analyzes key points, and automatically generates structured meeting minutes."
      )}
    </p>
  </div>

  {/* Actions */}
  <div className="mt-9 flex flex-col gap-4 sm:flex-row">
    <Button
      asChild
      size="lg"
      className="
        h-14
        rounded-xl
        px-8
        font-bold
      "
    >
      <Link to={targetRoute}>
        {tr("Bắt đầu", "Get Started")}
        <ArrowRight className="ml-2 size-4" />
      </Link>
    </Button>
  </div>

  {/* Small stats */}
  <div
    className="
      mt-12
      flex
      flex-wrap
      items-center
      gap-8
    "
  >
    <div>
      <p className="text-2xl font-black">
        AI
      </p>

      <p
        className="
          mt-1
          text-[10px]
          uppercase
          tracking-widest
          text-muted-foreground
        "
      >
        {tr("Hỗ trợ AI", "Powered")}
      </p>
    </div>

    <div className="h-10 w-px bg-border" />

    <div>
      <p className="text-2xl font-black">
        VI
      </p>

      <p
        className="
          mt-1
          text-[10px]
          uppercase
          tracking-widest
          text-muted-foreground
        "
      >
        {tr("Tiếng Việt", "Vietnamese")}
      </p>
    </div>

    <div className="h-10 w-px bg-border" />

    <div>
      <p className="text-2xl font-black">
        PDF
      </p>

      <p
        className="
          mt-1
          text-[10px]
          uppercase
          tracking-widest
          text-muted-foreground
        "
      >
        {tr("Xuất file", "Export")}
      </p>
    </div>
  </div>
</div>

              {/* RIGHT - AI Processing Preview */}
              <div className="relative">
                <div className="absolute -inset-10 bg-primary/10 blur-[80px] rounded-full" />

                <div className="relative border bg-card shadow-2xl rounded-3xl overflow-hidden">
                  {/* Window header */}
                  <div className="h-14 border-b flex items-center justify-between px-5 bg-muted/30">
                    <div className="flex gap-2">
                      <div className="size-2.5 rounded-full bg-muted-foreground/30" />
                      <div className="size-2.5 rounded-full bg-muted-foreground/30" />
                      <div className="size-2.5 rounded-full bg-muted-foreground/30" />
                    </div>

                    <div className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">
                      {tr("Xử lý AI", "AI Processing")}
                    </div>

                    <Badge
                      variant="secondary"
                      className="text-[9px] uppercase"
                    >
                      {tr("Đang xử lý", "Processing")}
                    </Badge>
                  </div>

                  <div className="p-6 sm:p-8 space-y-8">
                    {/* Audio */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center">
                            <FileAudio className="size-5 text-primary" />
                          </div>

                          <div>
                            <p className="text-sm font-bold">
                              Weekly_Meeting.wav
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {tr("32:18 • Tiếng Việt", "32:18 • Vietnamese")}
                            </p>
                          </div>
                        </div>

                        <AudioLines className="size-5 text-primary animate-pulse" />
                      </div>

                      {/* Fake waveform */}
                      <div className="h-20 flex items-center gap-[3px] overflow-hidden">
                        {Array.from({ length: 50 }).map((_, index) => {
                          const heights = [
                            25, 45, 70, 35, 55, 80, 40, 65, 30, 75,
                          ];

                          return (
                            <div
                              key={index}
                              className="flex-1 bg-primary/60 rounded-full"
                              style={{
                                height: `${heights[index % heights.length]}%`,
                              }}
                            />
                          );
                        })}
                      </div>
                    </div>

                    {/* Transcript */}
                    <div className="space-y-5">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                        {tr("Xem trước bản ghi trực tiếp", "Live Transcript Preview")}
                      </p>

                      <TranscriptRow
                        name="Nguyễn Minh Hoàng"
                        time="00:02:14"
                        text="Hôm nay chúng ta sẽ thảo luận về tiến độ của dự án..."
                      />

                      <TranscriptRow
                        name="Minh Tân"
                        time="00:02:27"
                        text="Phần backend hiện tại đã hoàn thành API quản lý cuộc họp..."
                      />

                      <TranscriptRow
                        name="Khánh Ly"
                        time="00:02:41"
                        text="Em sẽ cập nhật phần tài liệu và hoàn thành trước thứ sáu."
                      />
                    </div>

                    {/* AI Result */}
                    <div className="border rounded-2xl p-5 bg-primary/[0.03]">
                      <div className="flex items-center gap-2 mb-4">
                        <p className="text-xs font-black uppercase tracking-wider">
                          {tr("Phân tích AI", "AI Analysis")}
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <AnalysisItem value="3" label={tr("Người nói", "Speakers")} />
                        <AnalysisItem value="4" label={tr("Quyết định", "Decisions")} />
                        <AnalysisItem value="6" label={tr("Việc cần làm", "Actions")} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= FEATURES ================= */}
        <section className="w-full px-6 sm:px-10 lg:px-16 py-24 lg:py-32">
          <div className="mb-14">
            <Badge
              variant="outline"
              className="mb-5 rounded-full uppercase text-[9px] tracking-[0.2em]"
            >
              {tr("Tính năng cốt lõi", "Core Features")}
            </Badge>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.15]">
                {tr("TỪ AUDIO ĐẾN", "FROM AUDIO TO")}
                <br />
                <span className="text-primary">{tr("BIÊN BẢN CUỘC HỌP.", "MEETING MINUTES.")}</span>
              </h2>

              <p className="max-w-md text-muted-foreground">
                {tr(
                  "Một quy trình AI tích hợp giúp giảm công việc ghi chép thủ công và hỗ trợ quản lý nội dung cuộc họp hiệu quả hơn.",
                  "An integrated AI workflow that reduces manual note-taking and helps manage meeting content more effectively."
                )}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 border-t border-l">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="group border-r border-b p-7 lg:p-8 min-h-[280px] flex flex-col justify-between hover:bg-muted/40 transition-colors"
                >
                  <div className="size-12 border rounded-xl flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <Icon className="size-5" />
                  </div>

                  <div>
                    <h3 className="font-black text-lg uppercase mb-3">
                      {feature.title}
                    </h3>

                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ================= WORKFLOW ================= */}
        <section className="bg-foreground text-background">
          <div className="w-full px-6 sm:px-10 lg:px-16 py-24 lg:py-32">
            <div className="grid lg:grid-cols-[0.8fr_1.2fr] gap-16">
              <div className="space-y-6">
                <Badge
                  variant="outline"
                  className="border-background/20 text-background rounded-full"
                >
                  {tr("Quy trình hoạt động", "Workflow")}
                </Badge>

                <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.15]">
                  {tr("ICAMS HOẠT ĐỘNG", "HOW ICAMS")}
                  <br />
                  <span className="opacity-40">{tr("NHƯ THẾ NÀO.", "WORKS.")}</span>
                </h2>

                <p className="text-background/60 max-w-md leading-relaxed">
                  {tr(
                    "Tải lên một tệp ghi âm và để hệ thống AI xử lý phần còn lại. Người chủ trì vẫn là người kiểm tra và phê duyệt biên bản cuối cùng.",
                    "Upload an audio recording and let the AI handle the rest. The Meeting Host reviews and approves the final minutes."
                  )}
                </p>
              </div>

              <div className="space-y-0">
                {workflow.map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.number}
                      className="group grid grid-cols-[50px_1fr_auto] sm:grid-cols-[70px_1fr_auto] gap-5 items-center border-t border-background/15 py-7 last:border-b"
                    >
                      <span className="text-sm font-black opacity-30">
                        {item.number}
                      </span>

                      <div>
                        <h3 className="text-lg sm:text-xl font-black uppercase mb-2">
                          {item.title}
                        </h3>

                        <p className="text-sm text-background/50 max-w-xl">
                          {item.description}
                        </p>
                      </div>

                      <div className="size-11 border border-background/20 rounded-full flex items-center justify-center group-hover:bg-background group-hover:text-foreground transition-colors">
                        <Icon className="size-4" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ================= SECURITY ================= */}
        <section className="w-full px-6 sm:px-10 lg:px-16 py-24">
          <div className="border rounded-3xl p-8 sm:p-12 lg:p-16 bg-muted/20">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <div className="size-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
                  <ShieldCheck className="size-7 text-primary" />
                </div>

                <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-5 leading-[1.2]">
                  {tr("DỮ LIỆU CUỘC HỌP", "MEETING DATA")}
                  <br />
                  {tr("ĐƯỢC KIỂM SOÁT.", "UNDER CONTROL.")}
                </h2>

                <p className="text-muted-foreground max-w-xl leading-relaxed">
                  {tr(
                    "ICAMS sử dụng xác thực, phân quyền theo vai trò và kiểm soát truy cập đối với tệp ghi âm, bản ghi hội thoại, mẫu giọng nói và biên bản cuộc họp.",
                    "ICAMS enforces authentication, role-based permissions, and access control for audio files, transcripts, voice profiles, and meeting minutes."
                  )}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <SecurityItem title="JWT" subtitle={tr("Xác thực", "Authentication")} />
                <SecurityItem title="RBAC" subtitle={tr("Phân quyền", "Authorization")} />
                <SecurityItem title={tr("Nhật ký", "Logs")} subtitle={tr("Theo dõi truy cập", "Audit Trail")} />
                <SecurityItem title={tr("Bảo mật", "Secure")} subtitle={tr("Dữ liệu giọng nói", "Voice Data")} />
              </div>
            </div>
          </div>
        </section>

        {/* ================= CTA ================= */}
<section className="w-full px-6 sm:px-10 lg:px-16 pb-10">
  <div
    className="
      relative
      overflow-hidden
      rounded-3xl
      bg-primary
      px-8
      py-16
      text-primary-foreground

      sm:px-14
      sm:py-20

      lg:px-20
      lg:py-24
    "
  >
    {/* Background decoration */}
    <div
      className="
        pointer-events-none
        absolute
        -right-[100px]
        -top-[100px]
        size-[350px]
        rounded-full
        border
        border-primary-foreground/10
      "
    />

    <div
      className="
        pointer-events-none
        absolute
        -right-[30px]
        -top-[30px]
        size-[220px]
        rounded-full
        border
        border-primary-foreground/10
      "
    />

    {/* Content */}
    <div
      className="
        relative
        z-10
        flex
        flex-col
        gap-10

        lg:flex-row
        lg:items-center
        lg:justify-between
        lg:gap-16
      "
    >
      {/* Title */}
      <h2
        className="
          max-w-3xl
          text-4xl
          font-black
          tracking-[-0.04em]
          leading-[1.15]

          sm:text-5xl
          sm:leading-[1.12]

          lg:text-6xl
          lg:leading-[1.1]
        "
      >
        <span className="block">
          {tr("SẴN SÀNG CHO", "READY FOR YOUR")}
        </span>

        <span className="mt-3 block">
          {tr("CUỘC HỌP TIẾP THEO?", "NEXT MEETING?")}
        </span>
      </h2>

      {/* CTA Button */}
      <Button
        asChild
        size="lg"
        variant="secondary"
        className="
          h-16
          shrink-0
          rounded-xl
          px-10
          font-black
          uppercase
          tracking-wider

          transition-all
          duration-300

          hover:-translate-y-1
          hover:shadow-xl
        "
      >
        <Link to={targetRoute}>
          {tr("Bắt đầu ngay", "Get Started Now")}

          <ArrowRight
            className="
              ml-3
              size-4
              transition-transform
              duration-300

              group-hover:translate-x-1
            "
          />
        </Link>
      </Button>
    </div>
  </div>
</section>
      </main>
    </div>
  );
}

/* ================= COMPONENTS ================= */

function TranscriptRow({
  name,
  time,
  text,
}: {
  name: string;
  time: string;
  text: string;
}) {
  return (
    <div className="flex gap-4">
      <div className="size-9 shrink-0 rounded-full bg-muted flex items-center justify-center text-[10px] font-black">
        {name.charAt(0)}
      </div>

      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold">{name}</span>
          <span className="text-[9px] text-muted-foreground">{time}</span>
        </div>

        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          {text}
        </p>
      </div>
    </div>
  );
}

function AnalysisItem({
  value,
  label,
}: {
  value: string;
  label: string;
}) {
  return (
    <div className="border rounded-xl p-3 text-center bg-background">
      <p className="text-xl font-black">{value}</p>
      <p className="text-[8px] text-muted-foreground uppercase tracking-wider">
        {label}
      </p>
    </div>
  );
}

function SecurityItem({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="border bg-background rounded-2xl p-5">
      <p className="text-lg font-black">{title}</p>
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1">
        {subtitle}
      </p>
    </div>
  );
}