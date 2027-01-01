import { useId } from 'react';
import { StageControlButton } from './StageControlButton';

export interface StageToolbarProps {
  /** Accessible name of the control group, already localized. */
  label: string;
  orbit?: boolean;
  reset?: boolean;
  explode?: boolean;
  /** Overrides the default "explode" text. */
  explodeLabel?: string;
  /** Shows the overview/focus control when provided. */
  onToggleView?: () => void;
  /** Short localized caption below the controls. */
  hint?: string;
  className?: string;
}

export function StageToolbar({
  label,
  orbit = true,
  reset = true,
  explode = false,
  explodeLabel,
  onToggleView,
  hint,
  className = '',
}: StageToolbarProps) {
  const hintId = useId();

  return (
    <div
      role="group"
      aria-label={label}
      aria-describedby={hint ? hintId : undefined}
      className={'flex w-full flex-col items-center gap-2 ' + className}
    >
      <div className="flex flex-wrap items-start justify-center gap-2 sm:gap-4">
        {orbit && <StageControlButton control="orbit" />}
        {reset && <StageControlButton control="reset" />}
        {explode && <StageControlButton control="explode" label={explodeLabel} />}
        {onToggleView && <StageControlButton control="overview" onToggleView={onToggleView} />}
      </div>
      {hint && (
        <p id={hintId} className="max-w-xs text-center text-[11px] leading-snug text-ink-secondary">{hint}</p>
      )}
    </div>
  );
}
