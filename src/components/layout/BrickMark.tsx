export function BrickMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" className={className}>
      <path d="m4 13 12-6 12 6v10l-12 6-12-6V13Z" fill="#F5C518" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="m4 13 12 6 12-6M16 19v10" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M9 11V8c0-1.1 1.5-2 3.2-2s3.2.9 3.2 2v3c0 1.1-1.5 2-3.2 2S9 12.1 9 11ZM17 8V5c0-1.1 1.5-2 3.2-2s3.2.9 3.2 2v3c0 1.1-1.5 2-3.2 2S17 9.1 17 8Z" fill="#F5C518" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}
