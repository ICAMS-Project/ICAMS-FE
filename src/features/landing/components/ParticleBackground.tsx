import { useEffect, useRef } from "react";

interface FlowParticle {
  x: number;
  y: number;
  z: number; // 0.25 (far) .. 1.15 (near)
  vx: number;
  vy: number;
  colorIdx: number;
  seed: number;
  energy: number; // 0..1 boost when disturbed by cursor
}

const PALETTE_DARK = [
  [56, 189, 248],  // Electric Cyan #38BDF8
  [99, 102, 241],  // Deep Indigo #6366F1
  [168, 85, 247],  // Soft Violet #A855F7
  [226, 232, 240], // Slate/White highlight
] as const;

const PALETTE_LIGHT = [
  [37, 99, 235],
  [79, 70, 229],
  [147, 51, 234],
  [56, 189, 248],
] as const;

/**
 * Smooth 2D procedural flow-field noise (fast, deterministic, zero-alloc).
 */
function flowNoise(x: number, y: number, t: number): number {
  const n1 = Math.sin(x * 0.0028 + t * 0.55) * Math.cos(y * 0.0026 - t * 0.42);
  const n2 = Math.sin((x + y) * 0.0019 - t * 0.35);
  const n3 = Math.cos((x - y) * 0.0022 + t * 0.48);
  return (n1 + 0.6 * n2 + 0.4 * n3) * Math.PI;
}

/**
 * Dense, multi-layered 2.5D flow-field particle system (~1,600–2,000 capsules)
 * with organic wave motion, magnetic cursor vortex/ripple, and subtle architectural grid.
 */
export function ParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const buildParticles = (w: number, h: number): FlowParticle[] => {
      const count = w < 640 ? 850 : w < 1024 ? 1350 : 1850;
      const list: FlowParticle[] = new Array(count);
      for (let i = 0; i < count; i++) {
        // Depth biased slightly toward mid/far for clean layering
        const z = 0.28 + Math.pow(Math.random(), 1.35) * 0.87;
        const r = Math.random();
        const colorIdx = r < 0.44 ? 0 : r < 0.72 ? 1 : r < 0.9 ? 2 : 3;
        list[i] = {
          x: Math.random() * w,
          y: Math.random() * h,
          z,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          colorIdx,
          seed: Math.random() * 100,
          energy: 0,
        };
      }
      return list;
    };

    let particles: FlowParticle[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = buildParticles(width, height);
    };

    resize();
    window.addEventListener("resize", resize);

    let targetX = width * 0.5;
    let targetY = height * 0.45;
    let smoothX = targetX;
    let smoothY = targetY;
    let cursorVx = 0;
    let cursorVy = 0;
    let isPointerActive = false;
    let rafId = 0;
    let lastTime = performance.now();

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const rect = canvas.getBoundingClientRect();
      targetX = e.clientX - rect.left;
      targetY = e.clientY - rect.top;
      if (!isPointerActive) {
        isPointerActive = true;
        smoothX = targetX;
        smoothY = targetY;
      }
    };

    const handlePointerLeave = () => {
      isPointerActive = false;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("pointerleave", handlePointerLeave);

    const render = (now: number) => {
      const dt = Math.min(now - lastTime, 40);
      const dtScale = dt / 16.67;
      lastTime = now;
      const timeSec = now * 0.001;

      ctx.clearRect(0, 0, width, height);

      const isDark = document.documentElement.classList.contains("dark");
      const palette = isDark ? PALETTE_DARK : PALETTE_LIGHT;

      // Smooth cursor & velocity
      const prevX = smoothX;
      const prevY = smoothY;
      const lerp = 1 - Math.exp(-0.24 * dtScale);
      smoothX += (targetX - smoothX) * lerp;
      smoothY += (targetY - smoothY) * lerp;
      cursorVx = cursorVx * 0.78 + (smoothX - prevX) * 0.22;
      cursorVy = cursorVy * 0.78 + (smoothY - prevY) * 0.22;

      // 1. Subtle radial-faded architectural grid (opacity ~0.08) illuminated near cursor
      const gridSize = 64;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxGridR = Math.hypot(cx, cy);
      const gridRgb = isDark ? "148, 163, 184" : "15, 23, 42";

      ctx.lineWidth = 1;
      for (let gx = 0; gx <= width; gx += gridSize) {
        const distCursor = isPointerActive ? Math.abs(gx - smoothX) : 9999;
        const boost = distCursor < 180 ? (1 - distCursor / 180) * 0.1 : 0;
        const edgeFade = 1 - Math.min(1, Math.abs(gx - cx) / maxGridR) * 0.75;
        const alpha = ((isDark ? 0.045 : 0.055) + boost) * edgeFade;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.strokeStyle = `rgba(${gridRgb}, ${alpha.toFixed(3)})`;
        ctx.stroke();
      }
      for (let gy = 0; gy <= height; gy += gridSize) {
        const distCursor = isPointerActive ? Math.abs(gy - smoothY) : 9999;
        const boost = distCursor < 180 ? (1 - distCursor / 180) * 0.1 : 0;
        const edgeFade = 1 - Math.min(1, Math.abs(gy - cy) / maxGridR) * 0.75;
        const alpha = ((isDark ? 0.045 : 0.055) + boost) * edgeFade;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.strokeStyle = `rgba(${gridRgb}, ${alpha.toFixed(3)})`;
        ctx.stroke();
      }

      // 2. Soft magnetic cursor halo
      if (isPointerActive) {
        const aura = ctx.createRadialGradient(
          smoothX,
          smoothY,
          0,
          smoothX,
          smoothY,
          240
        );
        aura.addColorStop(
          0,
          isDark ? "rgba(56, 189, 248, 0.14)" : "rgba(37, 99, 235, 0.10)"
        );
        aura.addColorStop(
          0.45,
          isDark ? "rgba(99, 102, 241, 0.06)" : "rgba(79, 70, 229, 0.045)"
        );
        aura.addColorStop(1, "rgba(7, 11, 20, 0)");
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, width, height);
      }

      // 3. Flow-field 2.5D capsule particles
      const vortexRadius = 210;
      const vortexRadiusSq = vortexRadius * vortexRadius;
      const parallaxX = isPointerActive ? (smoothX - cx) * 0.035 : 0;
      const parallaxY = isPointerActive ? (smoothY - cy) * 0.035 : 0;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Organic noise wave velocity
        const angle = flowNoise(p.x, p.y, timeSec + p.seed * 0.02);
        const baseSpeed = 0.55 + p.z * 0.75;
        const targetVx = Math.cos(angle) * baseSpeed;
        const targetVy = Math.sin(angle) * baseSpeed;

        // Elastic relaxation back to wave flow
        p.vx += (targetVx - p.vx) * 0.06 * dtScale;
        p.vy += (targetVy - p.vy) * 0.06 * dtScale;
        p.energy *= Math.pow(0.94, dtScale);

        // Magnetic cursor vortex + repulsion/swirl ripple
        if (isPointerActive) {
          const px = p.x - parallaxX * (p.z - 0.5);
          const py = p.y - parallaxY * (p.z - 0.5);
          const dx = px - smoothX;
          const dy = py - smoothY;
          const distSq = dx * dx + dy * dy;

          if (distSq < vortexRadiusSq && distSq > 0.1) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / vortexRadius;
            const force = falloff * falloff * (0.7 + p.z * 0.6) * dtScale;

            // Radial push + tangential swirl + cursor drag wake
            const nx = dx / dist;
            const ny = dy / dist;
            const swirlSign = i % 2 === 0 ? 1 : -1;

            p.vx += nx * force * 2.1 - ny * swirlSign * force * 1.65 + cursorVx * falloff * 0.14;
            p.vy += ny * force * 2.1 + nx * swirlSign * force * 1.65 + cursorVy * falloff * 0.14;
            p.energy = Math.min(1, p.energy + falloff * 0.28);
          }
        }

        p.x += p.vx * dtScale;
        p.y += p.vy * dtScale;

        // Wrap around viewport seamlessly
        if (p.x < -20) p.x = width + 20;
        else if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        else if (p.y > height + 20) p.y = -20;

        // 2.5D depth parallax draw position
        const drawX = p.x - parallaxX * (p.z - 0.5);
        const drawY = p.y - parallaxY * (p.z - 0.5);

        const speed = Math.hypot(p.vx, p.vy);
        const heading = Math.atan2(p.vy, p.vx);
        const capsuleLen = (5.2 + Math.min(speed * 2.2, 7.5)) * (0.55 + p.z * 0.55);
        const capsuleThick = (1.35 + p.energy * 0.9) * (0.5 + p.z * 0.55);

        const [r, g, b] = palette[p.colorIdx];
        const alpha = Math.min(
          0.95,
          (0.18 + p.z * 0.42 + p.energy * 0.4) * (p.colorIdx === 3 ? 0.72 : 1)
        );

        const cosH = Math.cos(heading);
        const sinH = Math.sin(heading);
        const half = capsuleLen * 0.5;

        ctx.beginPath();
        ctx.moveTo(drawX - cosH * half, drawY - sinH * half);
        ctx.lineTo(drawX + cosH * half, drawY + sinH * half);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = capsuleThick;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 z-0 pointer-events-none"
    />
  );
}
