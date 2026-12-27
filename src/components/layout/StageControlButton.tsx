import { Box, Focus, Orbit, RotateCcw, ScanLine, Ungroup } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useTranslations } from '../../i18n/useTranslations';
import { usePortfolioStore } from '../../store/usePortfolioStore';

type Control = 'orbit' | 'reset' | 'explode' | 'overview';

type Props =
  | { control: Exclude<Control, 'overview'>; label?: string }
  | { control: 'overview'; onToggleView: () => void };

const icons: Record<Control, LucideIcon> = {
  orbit: Orbit,
  reset: RotateCcw,
  explode: Ungroup,
  overview: ScanLine,
};

export function StageControlButton(props: Props) {
  const { control } = props;
  const t = useTranslations();
  const pressed = usePortfolioStore((state) => {
    if (control === 'orbit') return state.isOrbitEnabled;
    if (control === 'explode') return state.isExploded;
    if (control === 'overview') return state.selectedProjectId === null;
  });

  const defaultLabels: Record<Control, string> = {
    orbit: t.common.controls.orbit,
    reset: t.common.controls.reset,
    explode: t.common.controls.explode,
    overview: t.common.controls.fullView,
  };

  const Icon = control === 'overview' ? (pressed ? Focus : Box) : icons[control];
  const text = control === 'overview'
    ? (pressed ? t.common.controls.focusBlock : defaultLabels.overview)
    : props.label ?? defaultLabels[control];

  const handleClick = () => {
    const store = usePortfolioStore.getState();
    if (control === 'orbit') store.toggleOrbitEnabled();
    if (control === 'explode') store.toggleExploded();
    if (control === 'reset') store.triggerCameraReset();
    if (props.control === 'overview') props.onToggleView();
  };

  return (
    <button
      type="button"
      aria-pressed={control === 'overview' ? undefined : pressed}
      className="group pointer-events-auto flex w-[76px] shrink-0 flex-col items-center gap-1.5 rounded-lg px-1 text-center text-[10px] font-semibold leading-tight text-ink-secondary hover:text-ink-primary"
      onClick={handleClick}
    >
      <span className={'grid size-10 place-items-center rounded-lg border shadow-sm transition-colors group-hover:border-accent-edge ' + (
        pressed ? 'border-active-edge bg-lego-yellow text-on-accent' : 'border-border-subtle bg-panel/95'
      )}>
        <Icon size={18} strokeWidth={1.55} aria-hidden="true" />
      </span>
      <span>{text}</span>
    </button>
  );
}
