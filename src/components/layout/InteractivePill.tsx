import { useTranslations } from '../../i18n/useTranslations';

export function InteractivePill() {
  const t = useTranslations();

  return (
    <p className="inline-flex items-center gap-2 rounded-full border border-gray-200/90 bg-white/85 px-3 py-1.5 font-mono text-[10px] font-medium tracking-[0.1em] text-ink-secondary">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-lego-yellow" />
      {t.common.interactivePill}
    </p>
  );
}
