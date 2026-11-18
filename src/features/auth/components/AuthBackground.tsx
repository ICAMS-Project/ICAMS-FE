import {
  FileAudio,
  Mic,
  Video,
  FileSpreadsheet,
  FileText,
  Headphones,
  CheckCircle2,
  Calendar,
  Users,
  Star,
  AudioLines,
  Clock,
  Radio,
  Image as ImageIcon,
  FolderSync,
} from "lucide-react";
import type { ElementType } from "react";
import { useTranslation } from "@/shared/i18n";

interface FallingTag {
  id: number;
  labelVi: string;
  labelEn: string;
  icon: ElementType;
  colorClasses: string;
  left: string;
  duration: string;
  delay: string;
  sway: string;
  startRot: string;
  midRot: string;
  endRot: string;
  scale?: string;
  opacity?: string;
}

const FALLING_TAGS: FallingTag[] = [
  // Cột bên trái (0% - 30%)
  {
    id: 1,
    labelVi: "M4A",
    labelEn: "M4A",
    icon: FileAudio,
    colorClasses:
      "bg-amber-100/85 text-amber-900 border-amber-300/70 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-700/60 shadow-amber-500/5",
    left: "3%",
    duration: "18s",
    delay: "-3s",
    sway: "25px",
    startRot: "-5deg",
    midRot: "4deg",
    endRot: "-2deg",
    scale: "scale-95",
  },
  {
    id: 2,
    labelVi: "Bản ghi giọng nói",
    labelEn: "Voice memo",
    icon: Mic,
    colorClasses:
      "bg-orange-100/85 text-orange-900 border-orange-300/70 dark:bg-orange-950/50 dark:text-orange-200 dark:border-orange-700/60 shadow-orange-500/5",
    left: "8%",
    duration: "22s",
    delay: "-11s",
    sway: "-20px",
    startRot: "4deg",
    midRot: "-3deg",
    endRot: "2deg",
  },
  {
    id: 3,
    labelVi: "WAV 48kHz",
    labelEn: "WAV 48kHz",
    icon: AudioLines,
    colorClasses:
      "bg-cyan-100/85 text-cyan-900 border-cyan-300/70 dark:bg-cyan-950/50 dark:text-cyan-200 dark:border-cyan-700/60 shadow-cyan-500/5",
    left: "14%",
    duration: "16s",
    delay: "-7s",
    sway: "30px",
    startRot: "-3deg",
    midRot: "5deg",
    endRot: "-1deg",
    scale: "scale-90",
  },
  {
    id: 4,
    labelVi: "Biên bản họp",
    labelEn: "Meeting Minutes",
    icon: FileText,
    colorClasses:
      "bg-emerald-100/85 text-emerald-900 border-emerald-300/70 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-700/60 shadow-emerald-500/5",
    left: "19%",
    duration: "24s",
    delay: "-16s",
    sway: "-25px",
    startRot: "5deg",
    midRot: "-4deg",
    endRot: "3deg",
  },
  {
    id: 5,
    labelVi: "MP3 Audio",
    labelEn: "MP3 Audio",
    icon: Headphones,
    colorClasses:
      "bg-rose-100/85 text-rose-900 border-rose-300/70 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-700/60 shadow-rose-500/5",
    left: "25%",
    duration: "19s",
    delay: "-2s",
    sway: "20px",
    startRot: "-4deg",
    midRot: "3deg",
    endRot: "-3deg",
    scale: "scale-95",
  },
  {
    id: 6,
    labelVi: "Tóm tắt AI",
    labelEn: "AI Summary",
    icon: FileText,
    colorClasses:
      "bg-purple-100/85 text-purple-900 border-purple-300/70 dark:bg-purple-950/50 dark:text-purple-200 dark:border-purple-700/60 shadow-purple-500/5",
    left: "29%",
    duration: "21s",
    delay: "-13s",
    sway: "-30px",
    startRot: "3deg",
    midRot: "-5deg",
    endRot: "1deg",
  },

  // Khu vực giữa (33% - 66%): Lướt sau card với hiệu ứng mờ kính
  {
    id: 7,
    labelVi: "Bản ghi Transcript",
    labelEn: "Transcript",
    icon: Calendar,
    colorClasses:
      "bg-sky-100/80 text-sky-900 border-sky-300/70 dark:bg-sky-950/45 dark:text-sky-200 dark:border-sky-700/60 shadow-sky-500/5",
    left: "35%",
    duration: "25s",
    delay: "-8s",
    sway: "25px",
    startRot: "-2deg",
    midRot: "4deg",
    endRot: "-2deg",
    scale: "scale-90",
  },
  {
    id: 8,
    labelVi: "MOV Video",
    labelEn: "MOV Video",
    icon: Video,
    colorClasses:
      "bg-violet-100/80 text-violet-900 border-violet-300/70 dark:bg-violet-950/45 dark:text-violet-200 dark:border-violet-700/60 shadow-violet-500/5",
    left: "42%",
    duration: "17s",
    delay: "-15s",
    sway: "-20px",
    startRot: "4deg",
    midRot: "-3deg",
    endRot: "2deg",
    scale: "scale-95",
  },
  {
    id: 9,
    labelVi: "Hạng mục công việc",
    labelEn: "Action Items",
    icon: CheckCircle2,
    colorClasses:
      "bg-emerald-100/80 text-emerald-900 border-emerald-300/70 dark:bg-emerald-950/45 dark:text-emerald-200 dark:border-emerald-700/60 shadow-emerald-500/5",
    left: "48%",
    duration: "23s",
    delay: "-4s",
    sway: "20px",
    startRot: "-5deg",
    midRot: "3deg",
    endRot: "-1deg",
  },
  {
    id: 10,
    labelVi: "Nhận diện giọng nói",
    labelEn: "Speaker ID",
    icon: Users,
    colorClasses:
      "bg-blue-100/80 text-blue-900 border-blue-300/70 dark:bg-blue-950/45 dark:text-blue-200 dark:border-blue-700/60 shadow-blue-500/5",
    left: "55%",
    duration: "20s",
    delay: "-18s",
    sway: "-25px",
    startRot: "2deg",
    midRot: "-4deg",
    endRot: "3deg",
    scale: "scale-90",
  },
  {
    id: 11,
    labelVi: "Điểm chính",
    labelEn: "Key Points",
    icon: Star,
    colorClasses:
      "bg-amber-100/80 text-amber-900 border-amber-300/70 dark:bg-amber-950/45 dark:text-amber-200 dark:border-amber-700/60 shadow-amber-500/5",
    left: "62%",
    duration: "18s",
    delay: "-9s",
    sway: "20px",
    startRot: "-3deg",
    midRot: "5deg",
    endRot: "-2deg",
  },

  // Cột bên phải (67% - 98%)
  {
    id: 12,
    labelVi: "Transcript.txt",
    labelEn: "Transcript.txt",
    icon: FileText,
    colorClasses:
      "bg-slate-100/85 text-slate-800 border-slate-300/70 dark:bg-slate-900/55 dark:text-slate-200 dark:border-slate-700/60 shadow-slate-500/5",
    left: "69%",
    duration: "21s",
    delay: "-6s",
    sway: "-20px",
    startRot: "3deg",
    midRot: "-3deg",
    endRot: "4deg",
    scale: "scale-95",
  },
  {
    id: 13,
    labelVi: "Ghi chú",
    labelEn: "Notes",
    icon: FileText,
    colorClasses:
      "bg-green-100/85 text-green-900 border-green-300/70 dark:bg-green-950/50 dark:text-green-200 dark:border-green-700/60 shadow-green-500/5",
    left: "75%",
    duration: "16s",
    delay: "-14s",
    sway: "30px",
    startRot: "-4deg",
    midRot: "4deg",
    endRot: "-3deg",
  },
  {
    id: 14,
    labelVi: "Xuất PDF",
    labelEn: "PDF Export",
    icon: FileSpreadsheet,
    colorClasses:
      "bg-teal-100/85 text-teal-900 border-teal-300/70 dark:bg-teal-950/50 dark:text-teal-200 dark:border-teal-700/60 shadow-teal-500/5",
    left: "81%",
    duration: "26s",
    delay: "-10s",
    sway: "-25px",
    startRot: "5deg",
    midRot: "-2deg",
    endRot: "2deg",
    scale: "scale-90",
  },
  {
    id: 15,
    labelVi: "Họp trực tuyến",
    labelEn: "Video meeting",
    icon: Video,
    colorClasses:
      "bg-pink-100/85 text-pink-900 border-pink-300/70 dark:bg-pink-950/50 dark:text-pink-200 dark:border-pink-700/60 shadow-pink-500/5",
    left: "87%",
    duration: "19s",
    delay: "-5s",
    sway: "25px",
    startRot: "-5deg",
    midRot: "3deg",
    endRot: "-2deg",
  },
  {
    id: 16,
    labelVi: "Đồng bộ 45p",
    labelEn: "Sync 45m",
    icon: Clock,
    colorClasses:
      "bg-indigo-100/85 text-indigo-900 border-indigo-300/70 dark:bg-indigo-950/50 dark:text-indigo-200 dark:border-indigo-700/60 shadow-indigo-500/5",
    left: "92%",
    duration: "23s",
    delay: "-17s",
    sway: "-15px",
    startRot: "2deg",
    midRot: "-5deg",
    endRot: "1deg",
    scale: "scale-95",
  },
  {
    id: 17,
    labelVi: "Ảnh chụp màn hình",
    labelEn: "Screenshot",
    icon: ImageIcon,
    colorClasses:
      "bg-yellow-100/85 text-yellow-900 border-yellow-300/70 dark:bg-yellow-950/50 dark:text-yellow-200 dark:border-yellow-700/60 shadow-yellow-500/5",
    left: "96%",
    duration: "15s",
    delay: "-1s",
    sway: "20px",
    startRot: "-3deg",
    midRot: "4deg",
    endRot: "-4deg",
    scale: "scale-90",
  },

  // Thêm lớp tag thứ 2 để luồng rơi phong phú và liên tục hơn
  {
    id: 18,
    labelVi: "Âm thanh trực tiếp",
    labelEn: "Audio Live",
    icon: Radio,
    colorClasses:
      "bg-red-100/80 text-red-900 border-red-300/70 dark:bg-red-950/45 dark:text-red-200 dark:border-red-700/60 shadow-red-500/5",
    left: "6%",
    duration: "27s",
    delay: "-19s",
    sway: "-20px",
    startRot: "3deg",
    midRot: "-2deg",
    endRot: "2deg",
    scale: "scale-90",
  },
  {
    id: 19,
    labelVi: "Đồng bộ đám mây",
    labelEn: "Cloud Sync",
    icon: FolderSync,
    colorClasses:
      "bg-blue-100/80 text-blue-900 border-blue-300/70 dark:bg-blue-950/45 dark:text-blue-200 dark:border-blue-700/60 shadow-blue-500/5",
    left: "17%",
    duration: "20s",
    delay: "-9s",
    sway: "25px",
    startRot: "-4deg",
    midRot: "3deg",
    endRot: "-1deg",
  },
  {
    id: 20,
    labelVi: "Phiên hỏi đáp",
    labelEn: "Q&A Session",
    icon: Users,
    colorClasses:
      "bg-emerald-100/80 text-emerald-900 border-emerald-300/70 dark:bg-emerald-950/45 dark:text-emerald-200 dark:border-emerald-700/60 shadow-emerald-500/5",
    left: "72%",
    duration: "24s",
    delay: "-21s",
    sway: "20px",
    startRot: "4deg",
    midRot: "-4deg",
    endRot: "2deg",
    scale: "scale-95",
  },
  {
    id: 21,
    labelVi: "FLAC Lossless",
    labelEn: "FLAC Lossless",
    icon: AudioLines,
    colorClasses:
      "bg-cyan-100/80 text-cyan-900 border-cyan-300/70 dark:bg-cyan-950/45 dark:text-cyan-200 dark:border-cyan-700/60 shadow-cyan-500/5",
    left: "84%",
    duration: "17s",
    delay: "-12s",
    sway: "-25px",
    startRot: "-2deg",
    midRot: "4deg",
    endRot: "-3deg",
  },
];

export function AuthBackground() {
  const { tr } = useTranslation();

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
      <style>{`
        @keyframes tagFloatFall {
          0% {
            transform: translate3d(0, -80px, 0) rotate(var(--tag-rot-start, -3deg));
            opacity: 0;
          }
          6% {
            opacity: var(--tag-opacity, 0.95);
          }
          50% {
            transform: translate3d(var(--tag-sway, 25px), 52vh, 0) rotate(var(--tag-rot-mid, 4deg));
          }
          94% {
            opacity: var(--tag-opacity, 0.95);
          }
          100% {
            transform: translate3d(0, 112vh, 0) rotate(var(--tag-rot-end, -2deg));
            opacity: 0;
          }
        }

        .animate-falling-tag {
          animation-name: tagFloatFall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
          will-change: transform, opacity;
        }
      `}</style>

      {/* =========================================================
          1. MESH GRADIENT AURA ORBS (như Ảnh 1)
      ========================================================= */}
      {/* Top-Left Vibrant Glow */}
      <div
        className="
          absolute
          -top-24
          -left-24
          size-[500px]
          sm:size-[680px]
          rounded-full
          bg-gradient-to-br
          from-blue-500/25
          via-indigo-500/20
          to-purple-500/10
          dark:from-blue-600/30
          dark:via-indigo-500/25
          dark:to-purple-500/15
          blur-[100px]
          sm:blur-[130px]
        "
      />

      {/* Bottom-Right Cyan/Teal Glow */}
      <div
        className="
          absolute
          -bottom-32
          -right-32
          size-[550px]
          sm:size-[720px]
          rounded-full
          bg-gradient-to-tl
          from-cyan-400/25
          via-sky-500/20
          to-blue-600/10
          dark:from-cyan-500/30
          dark:via-sky-500/20
          dark:to-indigo-600/15
          blur-[100px]
          sm:blur-[140px]
        "
      />

      {/* Center Subtle Primary Ambient Aura */}
      <div
        className="
          absolute
          left-1/2
          top-1/2
          size-[600px]
          -translate-x-1/2
          -translate-y-1/2
          rounded-full
          bg-primary/10
          dark:bg-primary/15
          blur-[140px]
        "
      />

      {/* =========================================================
          2. SUBTLE MATRIX / GRID PATTERN WITH RADIAL VIGNETTE (như Ảnh 1)
      ========================================================= */}
      <div
        className="
          absolute
          inset-0
          bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)]
          bg-[size:32px_32px]
          [mask-image:radial-gradient(ellipse_70%_60%_at_50%_50%,#000_65%,transparent_100%)]
          dark:bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)]
        "
      />

      {/* =========================================================
          3. CONCENTRIC AUDIO & MEETING RADAR RINGS (như Ảnh 1)
      ========================================================= */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-35 dark:opacity-45">
        <div className="size-[880px] rounded-full border border-dashed border-primary/20 dark:border-primary/25 animate-[spin_180s_linear_infinite]" />
      </div>

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-45 dark:opacity-55">
        <div className="size-[640px] rounded-full border border-primary/15 dark:border-primary/20" />
      </div>

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-30 dark:opacity-40">
        <div className="size-[420px] rounded-full border border-dashed border-primary/25 dark:border-primary/30 animate-[spin_120s_linear_infinite_reverse]" />
      </div>

      {/* =========================================================
          4. CONTINUOUS FALLING TAGS STREAM (như Ảnh 2)
      ========================================================= */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {FALLING_TAGS.map((tag) => {
          const Icon = tag.icon;
          return (
            <div
              key={tag.id}
              className={`
                animate-falling-tag
                absolute
                top-0
                inline-flex
                items-center
                gap-1.5
                rounded-full
                border
                px-3
                py-1
                text-xs
                font-medium
                shadow-sm
                backdrop-blur-md
                transition-transform
                ${tag.colorClasses}
                ${tag.scale || "scale-100"}
              `}
              style={
                {
                  left: tag.left,
                  animationDuration: tag.duration,
                  animationDelay: tag.delay,
                  "--tag-sway": tag.sway,
                  "--tag-rot-start": tag.startRot,
                  "--tag-rot-mid": tag.midRot,
                  "--tag-rot-end": tag.endRot,
                  "--tag-opacity": tag.opacity || "0.85",
                } as React.CSSProperties
              }
            >
              <Icon className="size-3.5 shrink-0 opacity-80" />
              <span className="whitespace-nowrap tracking-tight">
                {tr(tag.labelVi, tag.labelEn)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
