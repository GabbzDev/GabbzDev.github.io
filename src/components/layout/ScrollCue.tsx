import { useTranslations } from '../../i18n/useTranslations';

export function ScrollCue() {
  const t = useTranslations();

  return (
    <p className="flex items-center justify-center gap-2 font-mono text-[10px] font-medium tracking-[0.15em] text-ink-secondary">
      <svg aria-hidden="true" viewBox="0 0 18 24" width="15" height="20" fill="none" stroke="currentColor" strokeWidth="1.4">
        <rect x="2" y="1.5" width="14" height="21" rx="7" />
        <path className="scroll-cue-wheel" d="M9 6v4" strokeLinecap="round" />
      </svg>
      {t.common.scrollCue}
    </p>
  );
}
