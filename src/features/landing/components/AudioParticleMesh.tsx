import { useEffect, useRef } from "react";

export type AudioMeshMode =
  | "capture"
  | "diarization"
  | "summary"
  | "actions"
  | "pdf";

interface AudioParticleMeshProps {
  mode: AudioMeshMode;
}

interface MeshNode {
  u: number; // -1..1
  v: number; // -1..1
  phase: number;
}

const MODE_CONFIG: Record<
  AudioMeshMode,
  { freq: number; amp: number; twist: number; speed: number }
> = {
  capture: { freq: 3.2, amp: 1.0, twist: 0.45, speed: 1.15 },
  diarization: { freq: 4.5, amp: 1.15, twist: 0.85, speed: 1.35 },
  summary: { freq: 2.4, amp: 0.85, twist: 0.25, speed: 0.9 },
  actions: { freq: 5.2, amp: 1.05, twist: 0.65, speed: 1.5 },
  pdf: { freq: 2.0, amp: 0.75, twist: 0.15, speed: 0.75 },
};

/**
 * Interpolate Cyan (#38BDF8) -> Violet (#A855F7) -> Coral (#FB7185)
 */
function sampleGradientColor(t: number, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  let r: number;
  let g: number;
  let b: number;

  if (clamped < 0.5) {
    const k = clamped * 2;
    r = 56 + (168 - 56) * k;
    g = 189 + (85 - 189) * k;
    b = 248 + (247 - 248) * k;
  } else {
    const k = (clamped - 0.5) * 2;
    r = 168 + (251 - 168) * k;
    g = 85 + (113 - 85) * k;
    b = 247 + (133 - 247) * k;
  }

  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha.toFixed(3)})`;
}

/**
 * 3D morphing audio-reactive particle arch/sphere silhouette inside the showcase container.
 */
export function AudioParticleMesh({ mode }: AudioParticleMeshProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<AudioMeshMode>(mode);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 800;
    let height = 380;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : 800;
      height = parent ? parent.clientHeight : 380;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    // Pre-build structured 3D arch/wave lattice (~960 nodes)
    const rows = 24;
    const cols = 40;
    const nodes: MeshNode[] = [];
    for (let r = 0; r < rows; r++) {
      const v = (r / (rows - 1)) * 2 - 1;
      for (let c = 0; c < cols; c++) {
        const u = (c / (cols - 1)) * 2 - 1;
        nodes.push({
          u,
          v,
          phase: u * 2.4 + v * 1.7,
        });
      }
    }

    let hoverX = 0;
    let hoverY = 0;
    let targetHoverX = 0;
    let targetHoverY = 0;
    let isHovered = false;
    let rafId = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      targetHoverX = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
      targetHoverY = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
      isHovered = true;
    };

    const handlePointerLeave = () => {
      isHovered = false;
      targetHoverX = 0;
      targetHoverY = 0;
    };

    canvas.addEventListener("pointermove", handlePointerMove, { passive: true });
    canvas.addEventListener("pointerleave", handlePointerLeave);

    const render = (now: number) => {
      const timeSec = prefersReducedMotion ? 0.5 : now * 0.001;
      const cfg = MODE_CONFIG[modeRef.current];

      ctx.clearRect(0, 0, width, height);

      hoverX += (targetHoverX - hoverX) * 0.08;
      hoverY += (targetHoverY - hoverY) * 0.08;

      const cx = width * 0.5;
      const cy = height * 0.54;
      const radiusX = Math.min(width * 0.42, 340);
      const radiusY = Math.min(height * 0.36, 150);
      const fov = 560;

      // Ambient center glow
      const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, radiusX * 0.95);
      glow.addColorStop(0, "rgba(56, 189, 248, 0.16)");
      glow.addColorStop(0.5, "rgba(168, 85, 247, 0.10)");
      glow.addColorStop(1, "rgba(7, 11, 20, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      const rotY = hoverX * 0.35 + Math.sin(timeSec * 0.35) * 0.12;
      const rotX = 0.35 + hoverY * 0.25;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const projected: Array<{
        px: number;
        py: number;
        z: number;
        scale: number;
        u: number;
        energy: number;
      }> = new Array(nodes.length);

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        // Morphing 3D audio arch/dome silhouette
        const arch = Math.cos(n.u * Math.PI * 0.48) * Math.cos(n.v * Math.PI * 0.45);
        const voicePulse =
          Math.sin(n.u * cfg.freq + timeSec * 2.6 * cfg.speed) *
          Math.cos(n.v * cfg.freq * 0.8 - timeSec * 1.9 * cfg.speed) *
          cfg.amp;
        const harmonic =
          Math.sin(n.phase * 2.0 + timeSec * 3.2) * 0.35 * (isHovered ? 1.35 : 1);

        const x3d = n.u * radiusX;
        const zBase = n.v * 140;
        const y3d =
          -arch * radiusY * 0.85 -
          (voicePulse + harmonic) * 24 * (0.35 + arch * 0.85) +
          radiusY * 0.22;

        // 3D rotation
        const x1 = x3d * cosY - zBase * sinY;
        const z1 = x3d * sinY + zBase * cosY;
        const y2 = y3d * cosX - z1 * sinX;
        const z2 = y3d * sinX + z1 * cosX;

        const safeZ = Math.max(-fov + 60, z2 + 120);
        const scale = fov / (fov + safeZ);

        projected[i] = {
          px: cx + x1 * scale,
          py: cy + y2 * scale,
          z: z2,
          scale,
          u: (n.u + 1) * 0.5,
          energy: Math.min(1, Math.max(0, 0.35 + Math.abs(voicePulse) * 0.45 + arch * 0.3)),
        };
      }

      // Subtle connecting wave ribs along rows
      ctx.lineWidth = 0.85;
      for (let r = 0; r < rows; r += 2) {
        ctx.beginPath();
        for (let c = 0; c < cols; c++) {
          const pt = projected[r * cols + c];
          if (c === 0) ctx.moveTo(pt.px, pt.py);
          else ctx.lineTo(pt.px, pt.py);
        }
        const rowT = r / (rows - 1);
        ctx.strokeStyle = sampleGradientColor(rowT, 0.16);
        ctx.stroke();
      }

      // Draw glowing 3D particle nodes
      for (let i = 0; i < projected.length; i++) {
        const pt = projected[i];
        const alpha = Math.min(0.95, (0.25 + pt.energy * 0.65) * pt.scale);
        const radius = Math.max(1.0, (1.4 + pt.energy * 1.9) * pt.scale);

        ctx.beginPath();
        ctx.arc(pt.px, pt.py, radius, 0, Math.PI * 2);
        ctx.fillStyle = sampleGradientColor(pt.u, alpha);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Interactive 3D audio-reactive particle mesh"
      className="w-full h-full block"
    />
  );
}
