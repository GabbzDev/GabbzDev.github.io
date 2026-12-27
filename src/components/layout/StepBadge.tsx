import type { PortfolioStep } from '../../store/usePortfolioStore';

export function StepBadge({ step, label }: { step: PortfolioStep; label: string }) {
  return (
    <p className="editorial-label justify-center">
      <span aria-hidden="true" className="editorial-pin" />
      <span className="shrink-0">0{step} / 04</span>
      <span aria-hidden="true">—</span>
      <span>{label}</span>
    </p>
  );
}
