export function WorkspaceBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-0 min-h-full w-full overflow-hidden select-none"
    >
      {/* ================= 1. BASE AMBIENT MESH GRADIENTS (LIGHT & DARK) ================= */}
      {/* Light Mode: Gentle luminous mesh with soft, clean tint */}
      <div className="absolute inset-0 bg-linear-to-b from-blue-50/40 via-transparent to-slate-50/25 dark:from-transparent dark:to-transparent" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(59,130,246,0.06),transparent_70%)] dark:bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(59,130,246,0.05),transparent_70%)]" />

      {/* ================= 2. REFINED AMBIENT GLOWS (CLEANER BLUR & SOFT INTENSITY) ================= */}
      {/* Top Left: Azure / Blue Soft Glow */}
      <div className="absolute -top-28 -left-24 h-[460px] w-[460px] rounded-full bg-linear-to-br from-blue-500/18 via-indigo-500/10 to-transparent blur-2xl dark:from-blue-600/14 dark:via-indigo-600/8" />

      {/* Top Right: Sky / Cyan Soft Glow */}
      <div className="absolute -top-20 right-10 h-[420px] w-[420px] rounded-full bg-linear-to-bl from-cyan-400/15 via-sky-400/8 to-transparent blur-2xl dark:from-cyan-500/12 dark:via-blue-500/6" />

      {/* Center-Right Ambient Bloom (fills empty space softly) */}
      <div className="absolute top-1/3 -right-16 h-[440px] w-[440px] rounded-full bg-linear-to-tr from-purple-500/14 via-indigo-500/8 to-transparent blur-2xl dark:from-purple-600/10 dark:via-indigo-600/6" />

      {/* Center-Left Ambient Bloom */}
      <div className="absolute top-1/2 -left-20 h-[400px] w-[400px] rounded-full bg-linear-to-br from-sky-400/12 via-blue-500/8 to-transparent blur-2xl dark:from-sky-500/8 dark:via-blue-600/5" />

      {/* Bottom Center / Left: Emerald / Teal Soft Glow */}
      <div className="absolute -bottom-20 left-1/4 h-[420px] w-[420px] rounded-full bg-linear-to-tr from-teal-400/14 via-sky-400/8 to-transparent blur-2xl dark:from-teal-500/8 dark:via-blue-500/5" />

      {/* Bottom Right: Violet Accent Glow */}
      <div className="absolute -bottom-16 right-12 h-[400px] w-[400px] rounded-full bg-linear-to-tl from-indigo-500/14 via-blue-500/8 to-transparent blur-2xl dark:from-indigo-600/10 dark:via-blue-600/6" />

      {/* ================= 3. TECH MATRIX GRID & COORDINATE CROSSES ================= */}
      {/* Crisp, subtle Dot Grid */}
      <svg
        className="absolute inset-0 size-full opacity-[0.50] dark:opacity-[0.20]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="workspace-dot-grid"
            width="32"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <circle
              cx="2"
              cy="2"
              r="1.15"
              className="fill-slate-400/70 dark:fill-slate-500/35"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#workspace-dot-grid)" />
      </svg>

      {/* Precision Crosshairs (+) at key nodes */}
      <svg
        className="absolute inset-0 size-full opacity-[0.25] dark:opacity-[0.14] pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="workspace-cross-grid"
            width="160"
            height="160"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M16 12v8M12 16h8"
              stroke="currentColor"
              strokeWidth="1.2"
              className="text-blue-500/70 dark:text-blue-400/30"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#workspace-cross-grid)" />
      </svg>

      {/* ================= 4. ACOUSTIC RADAR & VOICE PULSE RINGS (WATERMARK) ================= */}
      {/* Right-Center Acoustic Radar: subtle architectural watermark */}
      <div className="absolute top-1/2 right-8 -translate-y-1/2 pointer-events-none opacity-[0.18] dark:opacity-[0.10] text-blue-600 dark:text-blue-400 hidden lg:block">
        <svg width="480" height="480" viewBox="0 0 480 480" fill="none">
          {/* Outer ring */}
          <circle cx="240" cy="240" r="230" stroke="currentColor" strokeWidth="1" strokeDasharray="10 10" strokeOpacity="0.35" />
          <circle cx="240" cy="240" r="190" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.5" />
          {/* Middle frequency ring */}
          <circle cx="240" cy="240" r="140" stroke="currentColor" strokeWidth="1.2" strokeDasharray="5 7" />
          <circle cx="240" cy="240" r="95" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.6" />
          {/* Inner core pulse */}
          <circle cx="240" cy="240" r="50" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 5" />
          <circle cx="240" cy="240" r="12" fill="currentColor" fillOpacity="0.12" />
          
          {/* Frequency cross axes */}
          <line x1="240" y1="20" x2="240" y2="460" stroke="currentColor" strokeWidth="1" strokeDasharray="4 8" strokeOpacity="0.25" />
          <line x1="20" y1="240" x2="460" y2="240" stroke="currentColor" strokeWidth="1" strokeDasharray="4 8" strokeOpacity="0.25" />
        </svg>
      </div>

      {/* Left-Middle Voice Harmonic Arc */}
      <div className="absolute top-1/3 left-4 -translate-y-1/2 pointer-events-none opacity-[0.14] dark:opacity-[0.08] text-indigo-600 dark:text-indigo-400 hidden xl:block">
        <svg width="260" height="380" viewBox="0 0 260 380" fill="none">
          <circle cx="0" cy="190" r="90" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 6" />
          <circle cx="0" cy="190" r="145" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="0" cy="190" r="200" stroke="currentColor" strokeWidth="1" strokeDasharray="6 8" strokeOpacity="0.5" />
        </svg>
      </div>

      {/* ================= 5. SOUNDWAVE SPECTROGRAM FLOW (BOTTOM & MID) ================= */}
      {/* Elegant, softened soundwave curves */}
      <div className="absolute bottom-0 inset-x-0 h-80 overflow-hidden opacity-[0.22] dark:opacity-[0.13]">
        <svg
          className="w-full h-full"
          preserveAspectRatio="none"
          viewBox="0 0 1440 320"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="wave-grad-primary" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.75" />
              <stop offset="35%" stopColor="#4f46e5" stopOpacity="0.8" />
              <stop offset="70%" stopColor="#06b6d4" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.7" />
            </linearGradient>

            <linearGradient id="wave-grad-secondary" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.7" />
              <stop offset="50%" stopColor="#8b5cf6" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.7" />
            </linearGradient>

            <linearGradient id="wave-grad-tertiary" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.6" />
              <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.65" />
            </linearGradient>

            <linearGradient id="wave-fill-ambient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Harmonic Area Fill Layer */}
          <path
            d="M0,190 C240,130 480,250 720,170 C960,95 1200,230 1440,160 L1440,320 L0,320 Z"
            fill="url(#wave-fill-ambient)"
          />

          {/* Wave 1: Primary Speech Envelope */}
          <path
            d="M0,150 C180,80 360,240 540,150 C720,70 900,240 1080,145 C1260,70 1380,200 1440,145"
            stroke="url(#wave-grad-primary)"
            strokeWidth="2.2"
            strokeDasharray="5 5"
          />

          {/* Wave 2: Vocal Pitch Flow Line */}
          <path
            d="M0,190 C160,260 380,100 560,190 C740,270 930,110 1110,190 C1280,260 1380,120 1440,190"
            stroke="url(#wave-grad-secondary)"
            strokeWidth="2.5"
          />

          {/* Wave 3: Fine Acoustic Harmonic */}
          <path
            d="M0,120 C220,200 440,60 660,130 C880,210 1100,70 1320,130 C1380,150 1420,120 1440,130"
            stroke="url(#wave-grad-tertiary)"
            strokeWidth="1.8"
          />

          {/* Wave 4: Subtle ripple */}
          <path
            d="M0,230 C120,195 240,260 360,225 C480,190 600,260 720,215 C840,180 960,250 1080,210 C1200,175 1320,235 1440,200"
            stroke="url(#wave-grad-primary)"
            strokeWidth="1.2"
            strokeOpacity="0.5"
            strokeDasharray="3 4"
          />
        </svg>
      </div>

      {/* ================= 6. FLOATING AUDIO SPECTRUM & EQUALIZERS ================= */}
      {/* Top right equalizer pill */}
      <div className="absolute top-16 right-10 hidden lg:flex items-center gap-2 rounded-2xl border border-blue-200/50 dark:border-blue-800/30 bg-card/50 dark:bg-card/30 backdrop-blur-md px-3 py-1.5 shadow-2xs opacity-[0.55] dark:opacity-[0.35]">
        <div className="flex items-end gap-1 h-5">
          <span className="w-1 h-2.5 rounded-full bg-linear-to-t from-blue-600 to-cyan-400 animate-pulse" style={{ animationDuration: "2.4s" }} />
          <span className="w-1 h-5 rounded-full bg-linear-to-t from-blue-600 to-indigo-500 animate-pulse" style={{ animationDuration: "1.8s" }} />
          <span className="w-1 h-3.5 rounded-full bg-linear-to-t from-blue-600 to-cyan-400 animate-pulse" style={{ animationDuration: "2.8s" }} />
          <span className="w-1 h-4.5 rounded-full bg-linear-to-t from-indigo-600 to-blue-400 animate-pulse" style={{ animationDuration: "2.1s" }} />
          <span className="w-1 h-2 rounded-full bg-linear-to-t from-blue-600 to-cyan-400 animate-pulse" style={{ animationDuration: "2.6s" }} />
        </div>
        <span className="text-[9px] font-mono font-medium tracking-wider text-blue-600/90 dark:text-blue-400/90 uppercase">
          AI Audio
        </span>
      </div>

      {/* Bottom left equalizer bars */}
      <div className="absolute bottom-20 left-8 hidden lg:flex items-end gap-1 opacity-[0.38] dark:opacity-[0.24]">
        <span className="w-1 h-4 rounded-full bg-linear-to-t from-indigo-600 to-teal-400 animate-pulse" style={{ animationDuration: "2.2s" }} />
        <span className="w-1 h-10 rounded-full bg-linear-to-t from-blue-600 to-indigo-400 animate-pulse" style={{ animationDuration: "1.7s" }} />
        <span className="w-1 h-14 rounded-full bg-linear-to-t from-cyan-600 to-blue-500 animate-pulse" style={{ animationDuration: "2.5s" }} />
        <span className="w-1 h-7 rounded-full bg-linear-to-t from-indigo-600 to-teal-400 animate-pulse" style={{ animationDuration: "2.0s" }} />
        <span className="w-1 h-12 rounded-full bg-linear-to-t from-blue-600 to-cyan-400 animate-pulse" style={{ animationDuration: "2.9s" }} />
        <span className="w-1 h-6 rounded-full bg-linear-to-t from-blue-600 to-teal-400 animate-pulse" style={{ animationDuration: "2.3s" }} />
      </div>

      {/* ================= 7. SOFT VIGNETTE TO RETAIN CRISP CONTRAST ================= */}
      <div className="absolute inset-0 bg-radial from-transparent via-transparent to-background/20 dark:to-background/50" />
    </div>
  );
}
