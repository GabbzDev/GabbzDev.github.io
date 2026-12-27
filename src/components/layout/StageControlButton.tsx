import { Box, Focus, Orbit, RotateCcw, ScanLine, Ungroup } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { usePortfolioStore } from '../../store/usePortfolioStore';

type Control = 'orbit' | 'reset' | 'explode' | 'overview';

type Props =
  | { control: Exclude<Control, 'overview'>; label?: string }
  | { control: 'overview'; onToggleView: () => void };

const definitions: Record<Control, { icon: LucideIcon; label: string }> = {
  orbit: { icon: Orbit, label: 'Orbit 360°' },
  reset: { icon: RotateCcw, label: 'Reset Camera' },
  explode: { icon: Ungroup, label: 'Explodir Peças' },
  overview: { icon: ScanLine, label: 'Visão Completa' },
};

export function StageControlButton(props: Props) {
  const { control } = props;
  const { icon, label } = definitions[control];
  const pressed = usePortfolioStore((state) => {
    if (control === 'orbit') return state.isOrbitEnabled;
    if (control === 'explode') return state.isExploded;
    if (control === 'overview') return state.selectedProjectId === null;
  });

  const Icon = control === 'overview' ? (pressed ? Focus : Box) : icon;
  const text = control === 'overview' ? (pressed ? 'Focar Bloco' : label) : props.label ?? label;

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
      <span className={'grid size-10 place-items-center rounded-xl border shadow-sm transition-colors group-hover:border-[#D7A909] ' + (
        pressed ? 'border-[#E2B218] bg-lego-yellow text-ink-primary' : 'border-gray-200 bg-white/95'
      )}>
        <Icon size={18} strokeWidth={1.55} aria-hidden="true" />
      </span>
      <span>{text}</span>
    </button>
  );
}
