import { ArrowDown, FileText } from 'lucide-react';
import type { Navigate } from '../../hooks/useScrollSync';
import { useTranslations } from '../../i18n/useTranslations';
import { CV_URL } from '../layout/FixedHeader';
import { InteractivePill } from '../layout/InteractivePill';
import { LegoButton } from '../layout/LegoButton';
import { ScrollCue } from '../layout/ScrollCue';
import { StageControlButton } from '../layout/StageControlButton';
import { StepBadge } from '../layout/StepBadge';

export function Step01Hero({ navigate }: { navigate: Navigate }) {
  const { step1 } = useTranslations();

  return (
    <section id="inicio" data-step="1" aria-labelledby="hero-title" className="pt-[var(--header-height)]">
      <div className="chapter-shell pt-8 pb-16 text-center sm:pt-11 lg:pt-10">
        <StepBadge step={1} label={step1.badge} />
        <h1 id="hero-title" className="chapter-title mx-auto mt-4 max-w-5xl text-[clamp(2rem,5.6vw,4.7rem)]">
          {step1.title}
        </h1>
        <p className="mt-4 text-sm font-semibold sm:text-base">{step1.subtitle}</p>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base">{step1.description}</p>
        <div className="mt-4"><InteractivePill /></div>

        <div className="mx-auto grid max-w-[1020px] grid-cols-[1fr_auto] items-center justify-items-center lg:grid-cols-[1fr_minmax(0,640px)_1fr]">
          <div className="col-start-1 row-start-2 flex justify-center gap-2 lg:row-start-1 lg:flex-col lg:gap-4">
            <StageControlButton control="orbit" />
            <StageControlButton control="reset" />
          </div>
          <div data-stage-window className="stage-window col-span-2 col-start-1 row-start-1 w-full lg:col-span-1 lg:col-start-2" />
          <div className="col-start-2 row-start-2 lg:col-start-3 lg:row-start-1">
            <StageControlButton control="explode" />
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-3 gap-y-4 lg:mt-0">
          <LegoButton href="#sobre" variant="primary" onClick={(event) => navigate(event, 'sobre')}>
            {step1.primaryCta}<ArrowDown aria-hidden="true" size={16} />
          </LegoButton>
          <LegoButton href={CV_URL} target="_blank" rel="noopener noreferrer">
            <FileText aria-hidden="true" size={16} />{step1.secondaryCta}
          </LegoButton>
        </div>
        <div className="mt-6"><ScrollCue /></div>
      </div>
    </section>
  );
}
