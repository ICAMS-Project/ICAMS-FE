import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";

import {
  ArrowRight,
  AudioLines,
  Bot,
  CheckCircle2,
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
import { ParticleBackground } from "../components/ParticleBackground";
import { TiltCard } from "../components/TiltCard";

const WAVEFORM_BAR_HEIGHTS = [
  28, 48, 76, 38, 62, 88, 44, 70, 34, 82, 52, 66, 92, 40, 58, 74, 32, 68, 84,
  46, 60, 78, 36, 64, 86, 42, 72, 30, 56, 80, 48, 68, 90, 38, 62, 74, 34, 54,
  76, 42,
];

export default function HomePage() {
  const { tr } = useTranslation();
  const access_token = useAuthStore((state) => state.access_token);
  const targetRoute = access_token ? "/meetings" : "/login";

  const [activeStickyIdx, setActiveStickyIdx] = useState(0);

  const stickyFeatures = [
    {
      badge: tr("01 • Nhận diện giọng nói", "01 • Diarization"),
      title: tr(
        "Bản ghi gắn tên người nói",
        "Speaker-Attributed Transcripts"
      ),
      description: tr(
        "AI phân tách từng lượt phát biểu chính xác theo dấu thời gian và hồ sơ giọng nói đã đăng ký của từng thành viên.",
        "AI segments every turn with exact timestamps and matches speakers against registered voice profiles."
      ),
    },
    {
      badge: tr("02 • Trích xuất thông minh", "02 • Intelligence"),
      title: tr(
        "Tự động trích xuất Action Items",
        "AI Action Item Extraction"
      ),
      description: tr(
        "Nhận diện tự động các quyết định quan trọng, đầu việc cần làm, người chịu trách nhiệm và thời hạn hoàn thành.",
        "Automatically detects key decisions, follow-up tasks, assignees, and deadlines directly from conversation."
      ),
    },
    {
      badge: tr("03 • Lưu trữ & Chia sẻ", "03 • Delivery"),
      title: tr(
        "Xuất PDF & Biên bản tức thì",
        "Instant PDF & Minutes Export"
      ),
      description: tr(
        "Quản lý phiên bản biên bản, xem trước tài liệu A4 ngay trên trình duyệt và gửi PDF tới toàn bộ thành viên tham gia.",
        "Track minute versions, preview A4 documents in-browser, and dispatch PDFs to all attendees instantly."
      ),
    },
  ];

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
    <div className="relative min-h-screen w-full bg-background dark:bg-[#070B14] text-foreground transition-colors duration-300">
      <main className="w-full flex-1">
        {/* ================= 1. HERO SECTION (FULL SCREEN) ================= */}
        <section className="relative min-h-screen w-full flex items-center overflow-hidden border-b border-border dark:border-white/10 bg-background dark:bg-[#070B14]">
          {/* Ambient glows */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute -right-[120px] -top-[160px] size-[620px] rounded-full bg-primary/10 dark:bg-sky-500/15 blur-[130px]" />
            <div className="absolute -bottom-[220px] -left-[120px] size-[560px] rounded-full bg-primary/5 dark:bg-indigo-500/15 blur-[130px]" />
            <div className="absolute left-1/3 top-1/3 size-[420px] rounded-full bg-purple-500/5 dark:bg-purple-500/10 blur-[140px]" />
          </div>

          {/* High-density interactive 3D/2.5D flow-field particle system */}
          <ParticleBackground />

          <div className="relative z-10 w-full px-6 pt-28 pb-20 sm:px-10 lg:px-16 lg:pt-32 lg:pb-24">
            <div className="grid lg:grid-cols-2 gap-14 lg:gap-20 items-center">
              {/* LEFT - Typography & CTA */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="max-w-3xl"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 dark:border-sky-400/25 bg-primary/10 dark:bg-sky-400/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary dark:text-sky-300 mb-6 backdrop-blur-sm">
                  <span className="size-1.5 rounded-full bg-primary dark:bg-sky-400 animate-pulse" />
                  <span>{tr("Trợ lý cuộc họp AI 3D", "ICAMS Spatial AI")}</span>
                </div>

                <div className="space-y-7">
                  <h1 className="text-5xl font-black leading-[1.18] tracking-[-0.03em] text-foreground dark:text-white sm:text-6xl sm:leading-[1.16] lg:text-7xl xl:text-[84px] xl:leading-[1.12]">
                    <span className="block">{tr("CUỘC HỌP", "SMARTER")}</span>
                    <span className="mt-2 block bg-gradient-to-r from-primary via-indigo-500 to-purple-500 dark:from-sky-400 dark:via-indigo-400 dark:to-purple-400 bg-clip-text text-transparent sm:mt-3">
                      {tr("THÔNG MINH HƠN.", "MEETINGS.")}
                    </span>
                  </h1>

                  <p className="max-w-xl text-base leading-7 text-muted-foreground dark:text-slate-300/85 sm:text-lg sm:leading-8">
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
                    className="h-14 rounded-xl bg-primary hover:bg-primary/90 dark:bg-sky-500 dark:hover:bg-sky-400 text-primary-foreground dark:text-slate-950 px-8 font-bold shadow-lg dark:shadow-[0_0_30px_rgba(56,189,248,0.35)] transition-all"
                  >
                    <Link to={targetRoute}>
                      {tr("Bắt đầu", "Get Started")}
                      <ArrowRight className="ml-2 size-4" />
                    </Link>
                  </Button>
                </div>

                {/* Small stats */}
                <div className="mt-12 flex flex-wrap items-center gap-8">
                  <div>
                    <p className="text-2xl font-black text-foreground dark:text-white">
                      AI
                    </p>
                    <p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                      {tr("Hỗ trợ AI", "Powered")}
                    </p>
                  </div>

                  <div className="h-10 w-px bg-border dark:bg-white/15" />

                  <div>
                    <p className="text-2xl font-black text-foreground dark:text-white">
                      VI
                    </p>
                    <p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                      {tr("Tiếng Việt", "Vietnamese")}
                    </p>
                  </div>

                  <div className="h-10 w-px bg-border dark:bg-white/15" />

                  <div>
                    <p className="text-2xl font-black text-foreground dark:text-white">
                      PDF
                    </p>
                    <p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                      {tr("Xuất file", "Export")}
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* RIGHT - 3D Tilt AI Processing Preview Card */}
              <motion.div
                initial={{ opacity: 0, y: 28, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  duration: 0.8,
                  delay: 0.15,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="relative"
              >
                <div className="absolute -inset-10 bg-primary/10 dark:bg-gradient-to-tr dark:from-sky-500/20 dark:via-indigo-500/15 dark:to-purple-500/20 blur-[90px] rounded-full pointer-events-none" />

                <TiltCard
                  maxTiltDeg={4}
                  spotlightColor="rgba(56, 189, 248, 0.14)"
                  className="border border-border dark:border-white/15 bg-card/95 dark:bg-[#0B1221]/90 backdrop-blur-xl shadow-2xl dark:shadow-[0_24px_80px_rgba(0,0,0,0.65)] rounded-3xl overflow-hidden"
                >
                  {/* Window header */}
                  <div className="h-14 border-b border-border dark:border-white/10 flex items-center justify-between px-5 bg-muted/40 dark:bg-white/[0.03]">
                    <div className="flex gap-2">
                      <div className="size-2.5 rounded-full bg-rose-400/70" />
                      <div className="size-2.5 rounded-full bg-amber-400/70" />
                      <div className="size-2.5 rounded-full bg-emerald-400/70" />
                    </div>

                    <div className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">
                      {tr("Xử lý AI", "AI Processing")}
                    </div>

                    <Badge
                      variant="secondary"
                      className="text-[9px] uppercase bg-primary/10 text-primary dark:bg-sky-500/15 dark:text-sky-300 border border-primary/20 dark:border-sky-400/30"
                    >
                      {tr("Đang xử lý", "Processing")}
                    </Badge>
                  </div>

                  <div className="p-6 sm:p-8 space-y-7">
                    {/* Audio & Live Equalizer */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="size-10 rounded-xl bg-primary/10 dark:bg-sky-500/15 border border-primary/20 dark:border-sky-400/25 flex items-center justify-center">
                            <FileAudio className="size-5 text-primary dark:text-sky-400" />
                          </div>

                          <div>
                            <p className="text-sm font-bold text-foreground dark:text-white">
                              Weekly_Meeting.wav
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {tr("32:18 • Tiếng Việt", "32:18 • Vietnamese")}
                            </p>
                          </div>
                        </div>

                        <AudioLines className="size-5 text-primary dark:text-sky-400 animate-pulse" />
                      </div>

                      {/* Animated real-time equalizer bars */}
                      <div className="h-20 flex items-center gap-[3px] overflow-hidden px-1">
                        {WAVEFORM_BAR_HEIGHTS.map((baseHeight, index) => (
                          <motion.div
                            key={index}
                            className="flex-1 rounded-full bg-gradient-to-t from-primary/60 via-primary to-sky-400 dark:from-indigo-500 dark:via-sky-400 dark:to-cyan-300"
                            animate={{
                              height: [
                                `${Math.max(18, baseHeight * 0.55)}%`,
                                `${Math.min(96, baseHeight)}%`,
                                `${Math.max(20, baseHeight * 0.65)}%`,
                              ],
                            }}
                            transition={{
                              duration: 1.4 + (index % 5) * 0.25,
                              repeat: Infinity,
                              repeatType: "reverse",
                              ease: "easeInOut",
                              delay: (index % 7) * 0.08,
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Staggered Transcript Preview */}
                    <div className="space-y-4">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                        {tr(
                          "Xem trước bản ghi trực tiếp",
                          "Live Transcript Preview"
                        )}
                      </p>

                      <TranscriptRow
                        index={0}
                        name="Nguyễn Minh Hoàng"
                        time="00:02:14"
                        text="Hôm nay chúng ta sẽ thảo luận về tiến độ của dự án..."
                      />
                      <TranscriptRow
                        index={1}
                        name="Minh Tân"
                        time="00:02:27"
                        text="Phần backend hiện tại đã hoàn thành API quản lý cuộc họp..."
                      />
                      <TranscriptRow
                        index={2}
                        name="Khánh Ly"
                        time="00:02:41"
                        text="Em sẽ cập nhật phần tài liệu và hoàn thành trước thứ sáu."
                      />
                    </div>

                    {/* AI Result */}
                    <div className="border border-border dark:border-white/10 rounded-2xl p-5 bg-muted/30 dark:bg-white/[0.03]">
                      <div className="flex items-center gap-2 mb-4">
                        <p className="text-xs font-black uppercase tracking-wider text-primary dark:text-sky-300">
                          {tr("Phân tích AI", "AI Analysis")}
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <AnalysisItem
                          value="3"
                          label={tr("Người nói", "Speakers")}
                        />
                        <AnalysisItem
                          value="4"
                          label={tr("Quyết định", "Decisions")}
                        />
                        <AnalysisItem
                          value="6"
                          label={tr("Việc cần làm", "Actions")}
                        />
                      </div>
                    </div>
                  </div>
                </TiltCard>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ================= 2. STICKY SPLIT-SCREEN FEATURE SECTION (FULL SCREEN) ================= */}
        <section className="relative w-full min-h-screen flex items-center px-6 sm:px-10 lg:px-16 py-24 lg:py-32 border-b border-border dark:border-white/10 bg-background dark:bg-[#070B14] overflow-hidden">
          {/* Subtle architectural grid & ambient glow matching Hero */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute -left-[120px] top-1/4 size-[460px] rounded-full bg-primary/5 dark:bg-sky-500/10 blur-[130px]" />
            <div className="absolute -right-[100px] bottom-1/4 size-[420px] rounded-full bg-indigo-500/5 dark:bg-purple-500/10 blur-[130px]" />
            <div className="absolute inset-0 opacity-[0.035] dark:opacity-[0.045] [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:64px_64px]" />
          </div>

          <div className="relative z-10 w-full grid lg:grid-cols-[0.85fr_1.15fr] gap-12 lg:gap-20 items-start">
            {/* Left Sticky Column */}
            <div className="lg:sticky lg:top-28 space-y-6">
              <Badge
                variant="outline"
                className="rounded-full bg-primary/10 dark:bg-sky-500/15 text-primary dark:text-sky-300 border-primary/25 dark:border-sky-400/30 uppercase text-[10px] tracking-[0.2em]"
              >
                {tr("Trải nghiệm liền mạch", "Scroll Choreography")}
              </Badge>
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-foreground dark:text-white leading-[1.12]">
                {tr("MỌI CHI TIẾT", "EVERY DETAIL")}
                <span className="block bg-gradient-to-r from-primary via-indigo-500 to-purple-500 dark:from-sky-400 dark:via-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
                  {tr("RÕ RÀNG TỨC THÌ.", "INSTANTLY CLEAR.")}
                </span>
              </h2>

              <div className="space-y-4 pt-4">
                {stickyFeatures.map((feat, idx) => {
                  const isActive = activeStickyIdx === idx;
                  return (
                    <button
                      key={feat.title}
                      type="button"
                      onClick={() => setActiveStickyIdx(idx)}
                      className={`w-full text-left rounded-2xl border p-5 transition-all duration-300 cursor-pointer backdrop-blur-sm ${
                        isActive
                          ? "border-primary/45 dark:border-sky-400/45 bg-primary/5 dark:bg-sky-500/10 shadow-md dark:shadow-[0_0_30px_rgba(56,189,248,0.12)]"
                          : "border-border dark:border-white/10 bg-card/60 dark:bg-white/[0.02] hover:bg-muted/50 dark:hover:bg-white/[0.04]"
                      }`}
                    >
                      <span className="text-[10px] font-bold uppercase tracking-widest text-primary dark:text-sky-400">
                        {feat.badge}
                      </span>
                      <h3 className="mt-1 text-lg font-bold text-foreground dark:text-white">
                        {feat.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
                        {feat.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Scrolling Glowing 3D Tilt Preview Cards */}
            <div className="space-y-10">
              {/* Card 1: Speaker-Attributed Transcripts */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                onViewportEnter={() => setActiveStickyIdx(0)}
                viewport={{ amount: 0.55 }}
                transition={{ duration: 0.5 }}
              >
                <TiltCard
                  maxTiltDeg={3}
                  spotlightColor="rgba(56, 189, 248, 0.14)"
                  className={`rounded-3xl border p-6 sm:p-8 bg-card/95 dark:bg-[#0B1221]/90 backdrop-blur-xl transition-all duration-300 ${
                    activeStickyIdx === 0
                      ? "border-primary/40 dark:border-sky-400/40 shadow-xl dark:shadow-[0_0_50px_rgba(56,189,248,0.15)]"
                      : "border-border dark:border-white/10 opacity-85"
                  }`}
                >
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-xs font-bold uppercase tracking-widest text-primary dark:text-sky-400">
                      {tr("Bản ghi theo người nói", "Speaker Diarization")}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-mono">
                      99.2% Match
                    </span>
                  </div>
                  <div className="space-y-4">
                    <TranscriptRow
                      index={0}
                      name="Tân Huỳnh (Host)"
                      time="00:01:08"
                      text="Chúng ta thống nhất chốt API v2 trước ngày 15 để team FE tích hợp."
                    />
                    <TranscriptRow
                      index={1}
                      name="Khang Lanh (Secretary)"
                      time="00:01:24"
                      text="Em đã ghi nhận vào biên bản và phân công kiểm thử tự động."
                    />
                  </div>
                </TiltCard>
              </motion.div>

              {/* Card 2: AI Action Item Extraction */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                onViewportEnter={() => setActiveStickyIdx(1)}
                viewport={{ amount: 0.55 }}
                transition={{ duration: 0.5 }}
              >
                <TiltCard
                  maxTiltDeg={3}
                  spotlightColor="rgba(99, 102, 241, 0.15)"
                  className={`rounded-3xl border p-6 sm:p-8 bg-card/95 dark:bg-[#0B1221]/90 backdrop-blur-xl transition-all duration-300 ${
                    activeStickyIdx === 1
                      ? "border-indigo-500/40 dark:border-indigo-400/40 shadow-xl dark:shadow-[0_0_50px_rgba(99,102,241,0.18)]"
                      : "border-border dark:border-white/10 opacity-85"
                  }`}
                >
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                      {tr("Trích xuất công việc", "Action Items")}
                    </span>
                    <Badge className="bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-400/30 text-[10px]">
                      {tr("3 Việc mới", "3 Extracted")}
                    </Badge>
                  </div>
                  <div className="space-y-3">
                    {[
                      {
                        task: tr(
                          "Hoàn thiện tài liệu nghiệm thu",
                          "Finalize acceptance criteria doc"
                        ),
                        owner: "Khánh Nguyễn",
                        due: "18:00 • 10/11",
                      },
                      {
                        task: tr(
                          "Tối ưu prompt nhận diện người nói",
                          "Optimize speaker diarization prompt"
                        ),
                        owner: "Tân Huỳnh",
                        due: "18:00 • 12/11",
                      },
                    ].map((row) => (
                      <div
                        key={row.task}
                        className="flex items-center justify-between gap-4 rounded-2xl border border-border dark:border-white/10 bg-muted/40 dark:bg-white/[0.03] px-4 py-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <CheckCircle2 className="size-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                          <div className="truncate">
                            <p className="text-sm font-semibold text-foreground dark:text-white truncate">
                              {row.task}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {row.owner}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-300 shrink-0">
                          {row.due}
                        </span>
                      </div>
                    ))}
                  </div>
                </TiltCard>
              </motion.div>

              {/* Card 3: Instant PDF & Minutes Export */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                onViewportEnter={() => setActiveStickyIdx(2)}
                viewport={{ amount: 0.55 }}
                transition={{ duration: 0.5 }}
              >
                <TiltCard
                  maxTiltDeg={3}
                  spotlightColor="rgba(168, 85, 247, 0.15)"
                  className={`rounded-3xl border p-6 sm:p-8 bg-card/95 dark:bg-[#0B1221]/90 backdrop-blur-xl transition-all duration-300 ${
                    activeStickyIdx === 2
                      ? "border-purple-500/40 dark:border-purple-400/40 shadow-xl dark:shadow-[0_0_50px_rgba(168,85,247,0.18)]"
                      : "border-border dark:border-white/10 opacity-85"
                  }`}
                >
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-xs font-bold uppercase tracking-widest text-purple-600 dark:text-purple-400">
                      {tr("Biên bản & Xuất PDF", "Minutes & PDF")}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-600 dark:text-purple-300 border border-purple-400/30">
                      v5 (Latest)
                    </span>
                  </div>
                  <div className="rounded-2xl border border-border dark:border-white/10 bg-muted/40 dark:bg-white/[0.03] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <FileText className="size-5 text-purple-600 dark:text-purple-400" />
                        <div>
                          <p className="text-sm font-bold text-foreground dark:text-white">
                            Bien_ban_cuoc_hop_v5.pdf
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {tr(
                              "Chuẩn khổ A4 • Sẵn sàng gửi email",
                              "A4 Ready • Email Dispatched"
                            )}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        {tr("Đã duyệt", "Approved")}
                      </span>
                    </div>
                  </div>
                </TiltCard>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ================= 3. CORE FEATURES GRID (3D TILT CARDS) ================= */}
        <section className="relative w-full px-6 sm:px-10 lg:px-16 py-24 lg:py-32 bg-background dark:bg-[#070B14] overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute right-0 top-1/3 size-[420px] rounded-full bg-primary/5 dark:bg-sky-500/10 blur-[130px]" />
          </div>

          <div className="relative z-10 mb-14">
            <Badge
              variant="outline"
              className="mb-5 rounded-full border-primary/25 dark:border-sky-400/30 bg-primary/5 dark:bg-sky-500/10 text-primary dark:text-sky-300 uppercase text-[9px] tracking-[0.2em]"
            >
              {tr("Tính năng cốt lõi", "Core Features")}
            </Badge>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.15] text-foreground dark:text-white">
                {tr("TỪ AUDIO ĐẾN", "FROM AUDIO TO")}
                <br />
                <span className="bg-gradient-to-r from-primary via-indigo-500 to-purple-500 dark:from-sky-400 dark:via-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
                  {tr("BIÊN BẢN CUỘC HỌP.", "MEETING MINUTES.")}
                </span>
              </h2>

              <p className="max-w-md text-muted-foreground">
                {tr(
                  "Một quy trình AI tích hợp giúp giảm công việc ghi chép thủ công và hỗ trợ quản lý nội dung cuộc họp hiệu quả hơn.",
                  "An integrated AI workflow that reduces manual note-taking and helps manage meeting content more effectively."
                )}
              </p>
            </div>
          </div>

          <div className="relative z-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((feature, idx) => {
              const Icon = feature.icon;

              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.45, delay: idx * 0.08 }}
                >
                  <TiltCard
                    maxTiltDeg={4}
                    spotlightColor="rgba(56, 189, 248, 0.14)"
                    className="group h-full border border-border dark:border-white/10 rounded-3xl p-7 lg:p-8 min-h-[280px] flex flex-col justify-between bg-card/90 dark:bg-[#0B1221]/85 backdrop-blur-xl shadow-sm hover:shadow-xl dark:hover:shadow-[0_16px_48px_rgba(56,189,248,0.12)] hover:border-primary/40 dark:hover:border-sky-400/40 transition-all duration-300"
                  >
                    <div className="size-12 border border-border dark:border-white/15 bg-primary/5 dark:bg-sky-500/10 rounded-2xl flex items-center justify-center text-primary dark:text-sky-400 group-hover:bg-primary group-hover:text-primary-foreground dark:group-hover:bg-sky-500 dark:group-hover:text-slate-950 transition-colors">
                      <Icon className="size-5" />
                    </div>

                    <div className="pt-8">
                      <h3 className="font-black text-lg uppercase mb-3 text-foreground dark:text-white">
                        {feature.title}
                      </h3>

                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  </TiltCard>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* ================= 4. WORKFLOW ================= */}
        <section className="relative bg-slate-950 text-slate-100 dark:bg-[#0B1221] border-y border-border dark:border-white/10 overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute -left-[100px] bottom-0 size-[420px] rounded-full bg-sky-500/10 blur-[120px]" />
            <div className="absolute inset-0 opacity-[0.04] [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:64px_64px]" />
          </div>

          <div className="relative z-10 w-full px-6 sm:px-10 lg:px-16 py-24 lg:py-32">
            <div className="grid lg:grid-cols-[0.8fr_1.2fr] gap-16">
              <div className="space-y-6">
                <Badge
                  variant="outline"
                  className="border-sky-400/30 bg-sky-500/10 text-sky-300 rounded-full"
                >
                  {tr("Quy trình hoạt động", "Workflow")}
                </Badge>

                <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.15] text-white">
                  {tr("ICAMS HOẠT ĐỘNG", "HOW ICAMS")}
                  <br />
                  <span className="bg-gradient-to-r from-sky-400 to-indigo-400 bg-clip-text text-transparent">
                    {tr("NHƯ THẾ NÀO.", "WORKS.")}
                  </span>
                </h2>

                <p className="text-slate-400 max-w-md leading-relaxed">
                  {tr(
                    "Tải lên một tệp ghi âm và để hệ thống AI xử lý phần còn lại. Người chủ trì vẫn là người kiểm tra và phê duyệt biên bản cuối cùng.",
                    "Upload an audio recording and let the AI handle the rest. The Meeting Host reviews and approves the final minutes."
                  )}
                </p>
              </div>

              <div className="space-y-4">
                {workflow.map((item, idx) => {
                  const Icon = item.icon;

                  return (
                    <motion.div
                      key={item.number}
                      initial={{ opacity: 0, x: 20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{ duration: 0.45, delay: idx * 0.08 }}
                      className="group grid grid-cols-[50px_1fr_auto] sm:grid-cols-[70px_1fr_auto] gap-5 items-center rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-sky-400/35 px-6 py-6 transition-all duration-300"
                    >
                      <span className="text-sm font-black text-sky-400/70 font-mono">
                        {item.number}
                      </span>

                      <div>
                        <h3 className="text-lg sm:text-xl font-black uppercase mb-1.5 text-white">
                          {item.title}
                        </h3>

                        <p className="text-sm text-slate-400 max-w-xl">
                          {item.description}
                        </p>
                      </div>

                      <div className="size-11 border border-white/15 rounded-full flex items-center justify-center text-sky-300 group-hover:bg-sky-500 group-hover:text-slate-950 group-hover:border-sky-400 group-hover:scale-110 transition-all duration-300">
                        <Icon className="size-4" />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ================= 5. SECURITY (3D TILT CARDS) ================= */}
        <section className="w-full px-6 sm:px-10 lg:px-16 py-24 bg-background dark:bg-[#070B14]">
          <TiltCard
            maxTiltDeg={2}
            spotlightColor="rgba(56, 189, 248, 0.12)"
            className="border border-border dark:border-white/10 rounded-3xl p-8 sm:p-12 lg:p-16 bg-card/85 dark:bg-[#0B1221]/85 backdrop-blur-xl shadow-lg dark:shadow-[0_20px_70px_rgba(0,0,0,0.45)]"
          >
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <div className="size-14 rounded-2xl bg-primary/10 dark:bg-sky-500/15 border border-primary/20 dark:border-sky-400/25 flex items-center justify-center mb-6">
                  <ShieldCheck className="size-7 text-primary dark:text-sky-400" />
                </div>

                <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-5 leading-[1.2] text-foreground dark:text-white">
                  {tr("DỮ LIỆU CUỘC HỌP", "MEETING DATA")}
                  <br />
                  <span className="bg-gradient-to-r from-primary to-indigo-500 dark:from-sky-400 dark:to-indigo-400 bg-clip-text text-transparent">
                    {tr("ĐƯỢC KIỂM SOÁT.", "UNDER CONTROL.")}
                  </span>
                </h2>

                <p className="text-muted-foreground max-w-xl leading-relaxed">
                  {tr(
                    "ICAMS sử dụng xác thực, phân quyền theo vai trò và kiểm soát truy cập đối với tệp ghi âm, bản ghi hội thoại, mẫu giọng nói và biên bản cuộc họp.",
                    "ICAMS enforces authentication, role-based permissions, and access control for audio files, transcripts, voice profiles, and meeting minutes."
                  )}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <SecurityItem
                  title="JWT"
                  subtitle={tr("Xác thực", "Authentication")}
                />
                <SecurityItem
                  title="RBAC"
                  subtitle={tr("Phân quyền", "Authorization")}
                />
                <SecurityItem
                  title={tr("Nhật ký", "Logs")}
                  subtitle={tr("Theo dõi truy cập", "Audit Trail")}
                />
                <SecurityItem
                  title={tr("Bảo mật", "Secure")}
                  subtitle={tr("Dữ liệu giọng nói", "Voice Data")}
                />
              </div>
            </div>
          </TiltCard>
        </section>

        {/* ================= 6. CTA (3D TILT GRADIENT BANNER) ================= */}
        <section className="w-full px-6 sm:px-10 lg:px-16 pb-14 bg-background dark:bg-[#070B14]">
          <TiltCard
            maxTiltDeg={2}
            spotlightColor="rgba(255, 255, 255, 0.18)"
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-indigo-600 to-purple-600 dark:from-sky-500 dark:via-indigo-600 dark:to-purple-600 px-8 py-16 text-white sm:px-14 sm:py-20 lg:px-20 lg:py-24 shadow-xl dark:shadow-[0_24px_80px_rgba(56,189,248,0.25)]"
          >
            <div className="pointer-events-none absolute -right-[100px] -top-[100px] size-[350px] rounded-full border border-white/15" />
            <div className="pointer-events-none absolute -right-[30px] -top-[30px] size-[220px] rounded-full border border-white/15" />

            <div className="relative z-10 flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between lg:gap-16">
              <h2 className="max-w-3xl text-4xl font-black tracking-[-0.04em] leading-[1.15] sm:text-5xl sm:leading-[1.12] lg:text-6xl lg:leading-[1.1]">
                <span className="block">
                  {tr("SẴN SÀNG CHO", "READY FOR YOUR")}
                </span>
                <span className="mt-3 block">
                  {tr("CUỘC HỌP TIẾP THEO?", "NEXT MEETING?")}
                </span>
              </h2>

              <Button
                asChild
                size="lg"
                variant="secondary"
                className="h-16 shrink-0 rounded-xl bg-white text-slate-950 hover:bg-slate-100 px-10 font-black uppercase tracking-wider transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <Link to={targetRoute}>
                  {tr("Bắt đầu ngay", "Get Started Now")}
                  <ArrowRight className="ml-3 size-4" />
                </Link>
              </Button>
            </div>
          </TiltCard>
        </section>
      </main>
    </div>
  );
}

/* ================= SUB-COMPONENTS ================= */

function TranscriptRow({
  index,
  name,
  time,
  text,
}: {
  index: number;
  name: string;
  time: string;
  text: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.45, delay: 0.25 + index * 0.14 }}
      className="flex gap-4"
    >
      <div className="size-9 shrink-0 rounded-full bg-primary/10 dark:bg-sky-500/15 border border-primary/20 dark:border-sky-400/25 text-primary dark:text-sky-300 flex items-center justify-center text-[10px] font-black">
        {name.charAt(0)}
      </div>

      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-foreground dark:text-white">
            {name}
          </span>
          <span className="text-[9px] text-muted-foreground font-mono">
            {time}
          </span>
        </div>

        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          {text}
        </p>
      </div>
    </motion.div>
  );
}

function AnalysisItem({ value, label }: { value: string; label: string }) {
  return (
    <div className="border border-border dark:border-white/10 rounded-xl p-3 text-center bg-background dark:bg-white/[0.03]">
      <p className="text-xl font-black text-foreground dark:text-white">
        {value}
      </p>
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
    <div className="border border-border dark:border-white/10 bg-background dark:bg-white/[0.03] rounded-2xl p-5">
      <p className="text-lg font-black text-foreground dark:text-white">
        {title}
      </p>
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1">
        {subtitle}
      </p>
    </div>
  );
}
