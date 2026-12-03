import { useId } from "react";

interface IcamsLogoProps {
  className?: string;
}

/**
 * Theme-adaptive ICAMS speech-bubble & soundwave icon:
 * - Light mode: deep navy bubble with bright cyan soundwaves
 * - Dark mode: bright white/icy bubble with vibrant cyan-blue soundwaves
 */
export function IcamsLogo({ className = "size-8 shrink-0" }: IcamsLogoProps) {
  const uid = useId().replace(/:/g, "");
  const navyId = `icams-navy-${uid}`;
  const cyanId = `icams-cyan-${uid}`;
  const lightBubbleId = `icams-light-${uid}`;
  const darkCyanId = `icams-dcyan-${uid}`;

  return (
    <svg
      viewBox="0 0 128 128"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="ICAMS"
      className={className}
    >
      <defs>
        <linearGradient id={navyId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0F2E55" />
          <stop offset="100%" stopColor="#081A33" />
        </linearGradient>
        <linearGradient id={cyanId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#00D4F0" />
          <stop offset="100%" stopColor="#0091B8" />
        </linearGradient>
        <linearGradient id={lightBubbleId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E0F2FE" />
        </linearGradient>
        <linearGradient id={darkCyanId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
      </defs>

      {/* Light mode */}
      <g transform="translate(14, 0)" className="dark:hidden">
        <path
          d="M14 0 H86 C93.7 0 100 6.3 100 14 V90 C100 97.7 93.7 104 86 104 H42 L18 128 L24 104 H14 C6.3 104 0 97.7 0 90 V14 C0 6.3 6.3 0 14 0 Z"
          fill={`url(#${navyId})`}
        />
        <rect x="20" y="42" width="8" height="20" rx="4" fill={`url(#${cyanId})`} />
        <rect x="34" y="34" width="8" height="36" rx="4" fill={`url(#${cyanId})`} />
        <rect x="48" y="24" width="8" height="56" rx="4" fill={`url(#${cyanId})`} />
        <rect x="62" y="34" width="8" height="36" rx="4" fill={`url(#${cyanId})`} />
        <rect x="76" y="42" width="8" height="20" rx="4" fill={`url(#${cyanId})`} />
        <circle cx="88" cy="16" r="3.5" fill="#00D4F0" />
      </g>

      {/* Dark mode */}
      <g transform="translate(14, 0)" className="hidden dark:block">
        <path
          d="M14 0 H86 C93.7 0 100 6.3 100 14 V90 C100 97.7 93.7 104 86 104 H42 L18 128 L24 104 H14 C6.3 104 0 97.7 0 90 V14 C0 6.3 6.3 0 14 0 Z"
          fill={`url(#${lightBubbleId})`}
        />
        <rect x="20" y="42" width="8" height="20" rx="4" fill={`url(#${darkCyanId})`} />
        <rect x="34" y="34" width="8" height="36" rx="4" fill={`url(#${darkCyanId})`} />
        <rect x="48" y="24" width="8" height="56" rx="4" fill={`url(#${darkCyanId})`} />
        <rect x="62" y="34" width="8" height="36" rx="4" fill={`url(#${darkCyanId})`} />
        <rect x="76" y="42" width="8" height="20" rx="4" fill={`url(#${darkCyanId})`} />
        <circle cx="88" cy="16" r="3.5" fill="#0284C7" />
      </g>
    </svg>
  );
}
