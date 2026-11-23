import { useEffect, useRef } from "react";

interface TrailNode {
  x: number;
  y: number;
  z: number;
  age: number;
  maxAge: number;
}

interface DepthParticle {
  x: number; // normalized -0.6..0.6
  y: number; // normalized -0.6..0.6
  z: number; // 100..440
  size: number;
  speedX: number;
  speedY: number;
  phase: number;
}

interface CursorSpark {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  age: number;
  maxAge: number;
}

interface WaveRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  strength: number;
  age: number;
  maxAge: number;
}

interface OrbitalRing3D {
  nx: number;
  ny: number;
  z: number;
  radius: number;
  tiltX: number;
  tiltY: number;
  speed: number;
}

const FOV = 720;
const TRAIL_LIFETIME_MS = 560;
const MAX_TRAIL_NODES = 48;
const MAX_SPARKS = 64;
const MAX_RIPPLES = 6;

function projectPoint(
  x: number,
  y: number,
  z: number,
  cx: number,
  cy: number,
  camRotX: number,
  camRotY: number
) {
  const dx = x - cx;
  const dy = y - cy;

  const cosY = Math.cos(camRotY);
  const sinY = Math.sin(camRotY);
  const x1 = dx * cosY - z * sinY;
  const z1 = dx * sinY + z * cosY;

  const cosX = Math.cos(camRotX);
  const sinX = Math.sin(camRotX);
  const y2 = dy * cosX - z1 * sinX;
  const z2 = dy * sinX + z1 * cosX;

  const safeZ = Math.max(-FOV + 60, z2);
  const scale = FOV / (FOV + safeZ);

  return {
    px: cx + x1 * scale,
    py: cy + y2 * scale,
    scale,
    depth: z2,
  };
}

/**
 * Interactive 3D spatial mesh background, neural depth particles, orbital rings,
 * wave ripples, and smooth cursor light stream with 3D sparks.
 */
export function Cursor3DTrail() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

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
    };

    resize();
    window.addEventListener("resize", resize);

    // 3D depth particles (also form neural constellation links near cursor)
    const particles: DepthParticle[] = Array.from({ length: 54 }, (_, i) => ({
      x: ((i * 73) % 100) / 100 - 0.5,
      y: ((i * 37) % 100) / 100 - 0.5,
      z: 80 + ((i * 53) % 340),
      size: 1.1 + ((i * 19) % 14) / 10,
      speedX: ((i % 7) - 3) * 0.000018,
      speedY: (((i + 3) % 7) - 3) * 0.000015,
      phase: i * 0.8,
    }));

    // Ambient 3D orbital wireframe rings in deep background
    const orbitalRings: OrbitalRing3D[] = [
      { nx: 0.22, ny: 0.28, z: 220, radius: 130, tiltX: 0.9, tiltY: 0.4, speed: 0.35 },
      { nx: 0.78, ny: 0.68, z: 260, radius: 165, tiltX: -0.7, tiltY: 0.6, speed: -0.28 },
      { nx: 0.52, ny: 0.2, z: 320, radius: 95, tiltX: 1.1, tiltY: -0.5, speed: 0.42 },
    ];

    const trail: TrailNode[] = [];
    const sparks: CursorSpark[] = [];
    const ripples: WaveRipple[] = [];

    let targetX = width * 0.5;
    let targetY = height * 0.45;
    let smoothX = targetX;
    let smoothY = targetY;
    let prevSmoothX = smoothX;
    let prevSmoothY = smoothY;
    let cursorSpeed = 0;
    let isPointerActive = false;
    let lastAutoRippleAt = 0;
    let rafId = 0;
    let lastTime = performance.now();

    const spawnSparks = (x: number, y: number, vx: number, vy: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.04 + Math.random() * 0.12;
        sparks.push({
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 6,
          z: -8 + (Math.random() - 0.5) * 20,
          vx: vx * 0.04 + Math.cos(angle) * speed,
          vy: vy * 0.04 + Math.sin(angle) * speed,
          vz: 0.08 + Math.random() * 0.18,
          size: 1.2 + Math.random() * 1.8,
          age: 0,
          maxAge: 420 + Math.random() * 320,
        });
        if (sparks.length > MAX_SPARKS) {
          sparks.shift();
        }
      }
    };

    const spawnRipple = (x: number, y: number, strength = 1, maxRadius = 320) => {
      ripples.push({
        x,
        y,
        radius: 10,
        maxRadius,
        strength,
        age: 0,
        maxAge: 950,
      });
      if (ripples.length > MAX_RIPPLES) {
        ripples.shift();
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const rect = canvas.getBoundingClientRect();
      targetX = e.clientX - rect.left;
      targetY = e.clientY - rect.top;
      if (!isPointerActive) {
        isPointerActive = true;
        smoothX = targetX;
        smoothY = targetY;
        prevSmoothX = targetX;
        prevSmoothY = targetY;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      spawnRipple(x, y, 1.35, 380);
      spawnSparks(x, y, 0, 0, 10);
    };

    const handlePointerLeave = () => {
      isPointerActive = false;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    document.addEventListener("pointerleave", handlePointerLeave);

    const render = (now: number) => {
      const dt = Math.min(now - lastTime, 48);
      lastTime = now;
      const timeSec = now * 0.001;

      ctx.clearRect(0, 0, width, height);

      const isDark = document.documentElement.classList.contains("dark");
      const cx = width * 0.5;
      const cy = height * 0.5;

      // Smoothly interpolate cursor position
      const lerp = 1 - Math.exp(-0.22 * (dt / 16.67));
      prevSmoothX = smoothX;
      prevSmoothY = smoothY;
      smoothX += (targetX - smoothX) * lerp;
      smoothY += (targetY - smoothY) * lerp;

      const dx = smoothX - prevSmoothX;
      const dy = smoothY - prevSmoothY;
      const dist = Math.hypot(dx, dy);
      cursorSpeed = cursorSpeed * 0.85 + (dist / Math.max(dt, 1)) * 16.67 * 0.15;

      // 3D camera tilt driven by cursor offset
      const normX = (smoothX - cx) / Math.max(width, 1);
      const normY = (smoothY - cy) / Math.max(height, 1);
      const camRotY = normX * 0.11;
      const camRotX = -normY * 0.085;

      // Record smooth trail points + sparks + occasional fast-move wave ripple
      if (isPointerActive && dist > 1.2) {
        const steps = Math.min(4, Math.max(1, Math.floor(dist / 11)));
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          trail.push({
            x: prevSmoothX + dx * t,
            y: prevSmoothY + dy * t,
            z: -14,
            age: 0,
            maxAge: TRAIL_LIFETIME_MS,
          });
          if (trail.length > MAX_TRAIL_NODES) {
            trail.shift();
          }
        }

        if (dist > 3.5) {
          spawnSparks(smoothX, smoothY, dx, dy, dist > 14 ? 2 : 1);
        }

        if (dist > 22 && now - lastAutoRippleAt > 280) {
          lastAutoRippleAt = now;
          spawnRipple(smoothX, smoothY, 0.7, 250);
        }
      }

      // Age trail nodes
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].age += dt;
        trail[i].z += dt * 0.17;
        if (trail[i].age >= trail[i].maxAge) {
          trail.splice(i, 1);
        }
      }

      // Update sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        s.vx *= 0.96;
        s.vy *= 0.96;
        if (s.age >= s.maxAge) {
          sparks.splice(i, 1);
        }
      }

      // Update 3D wave ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.age += dt;
        const p = rp.age / rp.maxAge;
        rp.radius = 12 + (rp.maxRadius - 12) * (1 - Math.pow(1 - p, 2.2));
        if (rp.age >= rp.maxAge) {
          ripples.splice(i, 1);
        }
      }

      // 1. Soft radial 3D spotlight aura behind cursor
      if (isPointerActive) {
        const spotlightRadius = 290 + Math.min(cursorSpeed * 2.5, 90);
        const spotlight = ctx.createRadialGradient(
          smoothX,
          smoothY,
          0,
          smoothX,
          smoothY,
          spotlightRadius
        );
        spotlight.addColorStop(
          0,
          isDark ? "rgba(56, 189, 248, 0.16)" : "rgba(59, 130, 246, 0.11)"
        );
        spotlight.addColorStop(
          0.45,
          isDark ? "rgba(37, 99, 235, 0.06)" : "rgba(37, 99, 235, 0.04)"
        );
        spotlight.addColorStop(1, "rgba(59, 130, 246, 0)");
        ctx.fillStyle = spotlight;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Deep background 3D rotating orbital wireframe rings
      for (const ring of orbitalRings) {
        const rcx = width * ring.nx;
        const rcy = height * ring.ny;
        const rot = timeSec * ring.speed;
        const segments = 36;
        let prevProj: { px: number; py: number } | null = null;

        ctx.beginPath();
        for (let s = 0; s <= segments; s++) {
          const theta = (s / segments) * Math.PI * 2;
          const lx = Math.cos(theta) * ring.radius;
          const ly = Math.sin(theta) * ring.radius;

          // Tilt in 3D
          const y1 = ly * Math.cos(ring.tiltX + Math.sin(rot) * 0.25);
          const z1 = ly * Math.sin(ring.tiltX + Math.sin(rot) * 0.25);
          const x2 = lx * Math.cos(ring.tiltY + rot) - z1 * Math.sin(ring.tiltY + rot);
          const z2 = lx * Math.sin(ring.tiltY + rot) + z1 * Math.cos(ring.tiltY + rot);

          const proj = projectPoint(
            rcx + x2,
            rcy + y1,
            ring.z + z2,
            cx,
            cy,
            camRotX * 1.3,
            camRotY * 1.3
          );
          if (!prevProj) {
            ctx.moveTo(proj.px, proj.py);
          } else {
            ctx.lineTo(proj.px, proj.py);
          }
          prevProj = proj;
        }
        ctx.strokeStyle = isDark
          ? "rgba(56, 189, 248, 0.09)"
          : "rgba(37, 99, 235, 0.075)";
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      // 3. Interactive 3D Spatial Perspective Grid with magnetic elevation + wave ripples
      const spacing = width < 768 ? 72 : 62;
      const cols = Math.ceil(width / spacing) + 3;
      const rows = Math.ceil(height / spacing) + 3;
      const startX = cx - ((cols - 1) * spacing) / 2;
      const startY = cy - ((rows - 1) * spacing) / 2;
      const influenceRadius = 250;

      const grid: Array<Array<{ px: number; py: number; glow: number; scale: number }>> = [];

      for (let r = 0; r < rows; r++) {
        const rowPts: Array<{ px: number; py: number; glow: number; scale: number }> = [];
        const wy = startY + r * spacing;
        for (let c = 0; c < cols; c++) {
          const wx = startX + c * spacing;
          const distCursor = Math.hypot(wx - smoothX, wy - smoothY);
          const falloff =
            isPointerActive && distCursor < influenceRadius
              ? Math.pow(1 - distCursor / influenceRadius, 2)
              : 0;

          // Ripple distortion from active 3D waves
          let rippleOffset = 0;
          let rippleGlow = 0;
          for (const rp of ripples) {
            const dRp = Math.hypot(wx - rp.x, wy - rp.y);
            const band = Math.abs(dRp - rp.radius);
            if (band < 55) {
              const rpLife = 1 - rp.age / rp.maxAge;
              const wave = Math.cos((band / 55) * Math.PI * 0.5) * rpLife * rp.strength;
              rippleOffset -= wave * 42;
              rippleGlow = Math.max(rippleGlow, wave * 0.65);
            }
          }

          const ambientWave =
            Math.sin(wx * 0.008 + timeSec * 0.95) *
            Math.cos(wy * 0.008 + timeSec * 0.75) *
            13;
          const wz = 42 + ambientWave - falloff * 78 + rippleOffset;

          const proj = projectPoint(wx, wy, wz, cx, cy, camRotX, camRotY);
          rowPts.push({
            px: proj.px,
            py: proj.py,
            glow: Math.min(1, falloff + rippleGlow),
            scale: proj.scale,
          });
        }
        grid.push(rowPts);
      }

      ctx.lineWidth = 1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const curr = grid[r][c];
          const baseAlpha = isDark ? 0.055 : 0.045;

          if (c + 1 < cols) {
            const right = grid[r][c + 1];
            const glow = Math.max(curr.glow, right.glow);
            const alpha = baseAlpha + glow * (isDark ? 0.3 : 0.24);
            ctx.beginPath();
            ctx.moveTo(curr.px, curr.py);
            ctx.lineTo(right.px, right.py);
            ctx.strokeStyle =
              glow > 0.02
                ? isDark
                  ? `rgba(56, 189, 248, ${alpha.toFixed(3)})`
                  : `rgba(37, 99, 235, ${alpha.toFixed(3)})`
                : isDark
                  ? `rgba(148, 163, 184, ${baseAlpha})`
                  : `rgba(15, 23, 42, ${baseAlpha})`;
            ctx.stroke();
          }

          if (r + 1 < rows) {
            const down = grid[r + 1][c];
            const glow = Math.max(curr.glow, down.glow);
            const alpha = baseAlpha + glow * (isDark ? 0.3 : 0.24);
            ctx.beginPath();
            ctx.moveTo(curr.px, curr.py);
            ctx.lineTo(down.px, down.py);
            ctx.strokeStyle =
              glow > 0.02
                ? isDark
                  ? `rgba(56, 189, 248, ${alpha.toFixed(3)})`
                  : `rgba(37, 99, 235, ${alpha.toFixed(3)})`
                : isDark
                  ? `rgba(148, 163, 184, ${baseAlpha})`
                  : `rgba(15, 23, 42, ${baseAlpha})`;
            ctx.stroke();
          }

          // Illuminated 3D intersection nodes & subtle crosshairs near cursor
          if (curr.glow > 0.08) {
            const nodeAlpha = curr.glow * (isDark ? 0.7 : 0.5);
            ctx.beginPath();
            ctx.arc(curr.px, curr.py, (1.2 + curr.glow * 1.8) * curr.scale, 0, Math.PI * 2);
            ctx.fillStyle = isDark
              ? `rgba(125, 211, 252, ${nodeAlpha.toFixed(3)})`
              : `rgba(37, 99, 235, ${nodeAlpha.toFixed(3)})`;
            ctx.fill();

            if (curr.glow > 0.32) {
              const arm = 4.5 * curr.glow * curr.scale;
              ctx.beginPath();
              ctx.moveTo(curr.px - arm, curr.py);
              ctx.lineTo(curr.px + arm, curr.py);
              ctx.moveTo(curr.px, curr.py - arm);
              ctx.lineTo(curr.px, curr.py + arm);
              ctx.strokeStyle = isDark
                ? `rgba(186, 230, 253, ${(curr.glow * 0.45).toFixed(3)})`
                : `rgba(37, 99, 235, ${(curr.glow * 0.35).toFixed(3)})`;
              ctx.stroke();
            }
          }
        }
      }

      // 4. Projected 3D shockwave rings
      for (const rp of ripples) {
        const life = Math.max(0, 1 - rp.age / rp.maxAge);
        const projCenter = projectPoint(rp.x, rp.y, 10, cx, cy, camRotX, camRotY);
        const rx = rp.radius * projCenter.scale;
        const ry = rx * 0.88;
        ctx.beginPath();
        ctx.ellipse(projCenter.px, projCenter.py, rx, ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = isDark
          ? `rgba(56, 189, 248, ${(life * 0.35 * rp.strength).toFixed(3)})`
          : `rgba(37, 99, 235, ${(life * 0.25 * rp.strength).toFixed(3)})`;
        ctx.lineWidth = 1.4 * life;
        ctx.stroke();
      }

      // 5. Floating 3D depth particles + neural constellation links near cursor
      const projectedParticles: Array<{ px: number; py: number; scale: number; near: number; size: number }> = [];
      for (const p of particles) {
        p.x += p.speedX * dt;
        p.y += p.speedY * dt;
        if (p.x > 0.55) p.x = -0.55;
        if (p.x < -0.55) p.x = 0.55;
        if (p.y > 0.55) p.y = -0.55;
        if (p.y < -0.55) p.y = 0.55;

        const wx = cx + p.x * width * 1.15;
        const wy = cy + p.y * height * 1.15;
        const wz = p.z + Math.sin(timeSec + p.phase) * 18;
        const proj = projectPoint(wx, wy, wz, cx, cy, camRotX * 1.45, camRotY * 1.45);

        const distCursor = isPointerActive
          ? Math.hypot(proj.px - smoothX, proj.py - smoothY)
          : 9999;
        const nearBoost = distCursor < 210 ? 1 - distCursor / 210 : 0;

        projectedParticles.push({
          px: proj.px,
          py: proj.py,
          scale: proj.scale,
          near: nearBoost,
          size: p.size,
        });

        const alpha = Math.min(0.7, 0.14 * proj.scale + nearBoost * 0.42);
        ctx.beginPath();
        ctx.arc(
          proj.px,
          proj.py,
          Math.max(0.8, p.size * proj.scale * (1 + nearBoost * 0.55)),
          0,
          Math.PI * 2
        );
        ctx.fillStyle = isDark
          ? `rgba(147, 197, 253, ${alpha.toFixed(3)})`
          : `rgba(37, 99, 235, ${(alpha * 0.78).toFixed(3)})`;
        ctx.fill();
      }

      // Connect nearby 3D particles into neural constellation lines when illuminated by cursor
      if (isPointerActive) {
        for (let i = 0; i < projectedParticles.length; i++) {
          const a = projectedParticles[i];
          if (a.near <= 0.05) continue;
          for (let j = i + 1; j < projectedParticles.length; j++) {
            const b = projectedParticles[j];
            const d = Math.hypot(a.px - b.px, a.py - b.py);
            if (d < 130) {
              const linkAlpha =
                (1 - d / 130) * Math.max(a.near, b.near) * (isDark ? 0.34 : 0.24);
              ctx.beginPath();
              ctx.moveTo(a.px, a.py);
              ctx.lineTo(b.px, b.py);
              ctx.strokeStyle = isDark
                ? `rgba(125, 211, 252, ${linkAlpha.toFixed(3)})`
                : `rgba(37, 99, 235, ${linkAlpha.toFixed(3)})`;
              ctx.lineWidth = 0.85;
              ctx.stroke();
            }
          }
        }
      }

      // 6. 3D cursor sparks drifting in Z-depth
      for (const s of sparks) {
        const life = Math.max(0, 1 - s.age / s.maxAge);
        const proj = projectPoint(s.x, s.y, s.z, cx, cy, camRotX * 0.5, camRotY * 0.5);
        ctx.beginPath();
        ctx.arc(
          proj.px,
          proj.py,
          Math.max(0.5, s.size * life * proj.scale),
          0,
          Math.PI * 2
        );
        ctx.fillStyle = isDark
          ? `rgba(186, 230, 253, ${(life * 0.78).toFixed(3)})`
          : `rgba(37, 99, 235, ${(life * 0.58).toFixed(3)})`;
        ctx.fill();
      }

      // 7. Silky tapered 3D light stream following the cursor
      if (trail.length >= 3) {
        const projectedTrail = trail.map((node) => {
          const proj = projectPoint(
            node.x,
            node.y,
            node.z,
            cx,
            cy,
            camRotX * 0.4,
            camRotY * 0.4
          );
          const life = Math.max(0, 1 - node.age / node.maxAge);
          return { ...proj, life };
        });

        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.shadowBlur = isDark ? 18 : 14;
        ctx.shadowColor = isDark
          ? "rgba(56, 189, 248, 0.55)"
          : "rgba(37, 99, 235, 0.38)";

        for (let i = 1; i < projectedTrail.length - 1; i++) {
          const p0 = projectedTrail[i - 1];
          const p1 = projectedTrail[i];
          const p2 = projectedTrail[i + 1];
          const midX1 = (p0.px + p1.px) * 0.5;
          const midY1 = (p0.py + p1.py) * 0.5;
          const midX2 = (p1.px + p2.px) * 0.5;
          const midY2 = (p1.py + p2.py) * 0.5;

          const progress = i / projectedTrail.length;
          const alpha = Math.pow(p1.life, 1.3) * progress * (isDark ? 0.8 : 0.6);
          const lineWidth = Math.max(0.6, 3.8 * progress * p1.life * p1.scale);

          ctx.beginPath();
          ctx.moveTo(midX1, midY1);
          ctx.quadraticCurveTo(p1.px, p1.py, midX2, midY2);
          ctx.strokeStyle = isDark
            ? `rgba(125, 211, 252, ${alpha.toFixed(3)})`
            : `rgba(37, 99, 235, ${alpha.toFixed(3)})`;
          ctx.lineWidth = lineWidth;
          ctx.stroke();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 z-[1] pointer-events-none"
    />
  );
}
