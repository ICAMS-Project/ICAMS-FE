import { useRef, type ReactNode } from "react";

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  maxTiltDeg?: number;
  spotlightColor?: string;
}

/**
 * Mouse-driven 3D perspective tilt card (capped at +/- maxTiltDeg)
 * with a moving radial border/surface spotlight gradient on hover.
 */
export function TiltCard({
  children,
  className = "",
  maxTiltDeg = 4,
  spotlightColor = "rgba(56, 189, 248, 0.14)",
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const y = (e.clientY - rect.top) / Math.max(rect.height, 1);

    const rotateY = (x - 0.5) * (maxTiltDeg * 2);
    const rotateX = (0.5 - y) * (maxTiltDeg * 2);

    card.style.transform = `perspective(1200px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(6px)`;
    card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
  };

  const handlePointerLeave = () => {
    const card = cardRef.current;
    if (!card) return;
    card.style.transform =
      "perspective(1200px) rotateX(0deg) rotateY(0deg) translateZ(0px)";
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative"
    >
      <div
        ref={cardRef}
        className={`group relative transition-transform duration-200 ease-out will-change-transform ${className}`}
        style={{
          transform:
            "perspective(1200px) rotateX(0deg) rotateY(0deg) translateZ(0px)",
        }}
      >
        {/* Moving border & surface spotlight gradient on hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: `radial-gradient(460px circle at var(--mx, 50%) var(--my, 50%), ${spotlightColor}, transparent 60%)`,
          }}
        />
        {children}
      </div>
    </div>
  );
}
