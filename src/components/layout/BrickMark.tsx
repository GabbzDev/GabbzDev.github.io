export function BrickMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" className={className}>
      {/* Isometric 2x2 LEGO brick body: top, left, right faces */}
      <polygon points="16,6 29,12.5 16,19 3,12.5" fill="#FFD84D" />
      <polygon points="3,12.5 16,19 16,27.2 3,20.7" fill="#F5C518" />
      <polygon points="16,19 29,12.5 29,20.7 16,27.2" fill="#D4A100" />

      {/* Back stud (16, 9.25) */}
      <path d="M13.3 7.15v2.1a2.7 1.45 0 0 0 5.4 0v-2.1Z" fill="#E0AE00" />
      <ellipse cx="16" cy="7.15" rx="2.7" ry="1.45" fill="#FFE57F" />

      {/* Left stud (9.5, 12.5) */}
      <path d="M6.8 10.4v2.1a2.7 1.45 0 0 0 5.4 0v-2.1Z" fill="#E0AE00" />
      <ellipse cx="9.5" cy="10.4" rx="2.7" ry="1.45" fill="#FFE57F" />

      {/* Right stud (22.5, 12.5) */}
      <path d="M19.8 10.4v2.1a2.7 1.45 0 0 0 5.4 0v-2.1Z" fill="#E0AE00" />
      <ellipse cx="22.5" cy="10.4" rx="2.7" ry="1.45" fill="#FFE57F" />

      {/* Front stud (16, 15.75) */}
      <path d="M13.3 13.65v2.1a2.7 1.45 0 0 0 5.4 0v-2.1Z" fill="#E0AE00" />
      <ellipse cx="16" cy="13.65" rx="2.7" ry="1.45" fill="#FFE57F" />
    </svg>
  );
}
