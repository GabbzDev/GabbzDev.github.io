const COLORS = {
  blue: { top: '#3b82f6', left: '#1e64c8', right: '#154996', studTop: '#60a5fa', studSide: '#1a56b0' },
  yellow: { top: '#ffd84d', left: '#f5c518', right: '#d4a100', studTop: '#ffe57f', studSide: '#e0ae00' },
  red: { top: '#f04444', left: '#d92b2b', right: '#a81d1d', studTop: '#ff6b6b', studSide: '#bd2222' },
};

interface LegoBrickIconProps {
  variant: keyof typeof COLORS;
  className?: string;
  size?: number | string;
}

export function LegoBrickIcon({ variant, className, size = 32 }: LegoBrickIconProps) {
  const { top, left, right, studTop, studSide } = COLORS[variant];
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" width={size} height={size} fill="none" className={className}>
      {/* Isometric 2x2 LEGO brick body: top, left, right faces */}
      <polygon points="16,6 29,12.5 16,19 3,12.5" fill={top} />
      <polygon points="3,12.5 16,19 16,27.2 3,20.7" fill={left} />
      <polygon points="16,19 29,12.5 29,20.7 16,27.2" fill={right} />

      {/* Back stud (16, 9.25) */}
      <path d="M13.3 7.15v2.1a2.7 1.45 0 0 0 5.4 0v-2.1Z" fill={studSide} />
      <ellipse cx="16" cy="7.15" rx="2.7" ry="1.45" fill={studTop} />

      {/* Left stud (9.5, 12.5) */}
      <path d="M6.8 10.4v2.1a2.7 1.45 0 0 0 5.4 0v-2.1Z" fill={studSide} />
      <ellipse cx="9.5" cy="10.4" rx="2.7" ry="1.45" fill={studTop} />

      {/* Right stud (22.5, 12.5) */}
      <path d="M19.8 10.4v2.1a2.7 1.45 0 0 0 5.4 0v-2.1Z" fill={studSide} />
      <ellipse cx="22.5" cy="10.4" rx="2.7" ry="1.45" fill={studTop} />

      {/* Front stud (16, 15.75) */}
      <path d="M13.3 13.65v2.1a2.7 1.45 0 0 0 5.4 0v-2.1Z" fill={studSide} />
      <ellipse cx="16" cy="13.65" rx="2.7" ry="1.45" fill={studTop} />
    </svg>
  );
}
