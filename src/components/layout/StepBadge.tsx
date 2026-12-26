import type { PortfolioStep } from '../../store/usePortfolioStore';

export function StepBadge({ step, label }: { step: PortfolioStep; label: string }) {
  return (
    <p className="inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 rounded-full border border-gray-200/90 bg-white/85 px-3 py-1.5 text-center font-mono text-[10px] font-medium tracking-[0.07em] text-ink-secondary sm:text-[11px]">
      <span>PASSO 0{step} / 04</span>
      <span aria-hidden="true" className="size-1 rounded-full bg-lego-yellow" />
      <span>{label}</span>
    </p>
  );
}
