const faces = (name: 'accent' | 'blue' | 'red') => ({
  top: `var(--brick-${name}-top)`,
  left: `var(--brick-${name}-left)`,
  right: `var(--brick-${name}-right)`,
  studTop: `var(--brick-${name}-stud-top)`,
  studSide: `var(--brick-${name}-stud-side)`,
});

const COLORS = {
  blue: faces('blue'),
  /** Follows the theme accent: yellow in light mode, orange in dark mode. */
  yellow: faces('accent'),
  red: faces('red'),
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
