import { ArrowDown, FileText } from 'lucide-react';
import type { Navigate } from '../../hooks/useScrollSync';
import { useTranslations } from '../../i18n/useTranslations';
import { useCv } from '../layout/FixedHeader';
import { LegoButton } from '../layout/LegoButton';
import { StageToolbar } from '../layout/StageToolbar';

export function Step01Hero({ navigate }: { navigate: Navigate }) {
  const { common, header, step1 } = useTranslations();
  const cv = useCv();

  return (
    <section id="inicio" data-step="1" aria-labelledby="hero-title" className="pt-[var(--header-height)]">
      <div className="chapter-shell grid gap-8 pt-6 pb-16 sm:pt-9 lg:grid-cols-2 lg:items-start lg:gap-10">
        <div className="min-w-0 text-center lg:self-center lg:text-left">
          <p className="inline-block rounded-md border border-border-strong bg-panel px-3 py-1.5 font-mono text-[11px] font-semibold leading-relaxed tracking-wide text-ink-secondary">
            {step1.badge}
          </p>
          <h1 id="hero-title" className="chapter-title mt-4 text-[clamp(2rem,5.6vw,3.4rem)] lg:text-[clamp(2.4rem,4vw,3.6rem)]">
            {step1.title}
          </h1>
          <p className="mt-4 text-sm font-semibold sm:text-base">{step1.subtitle}</p>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base lg:mx-0">{step1.description}</p>
          <p className="mt-3 text-xs font-semibold leading-relaxed">
            <span aria-hidden="true" className="mr-2 inline-block size-2 rounded-full bg-lego-green" />
            {step1.availability}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-4 lg:justify-start">
            <LegoButton href="#sobre" variant="primary" onClick={(event) => navigate(event, 'sobre')}>
              {step1.primaryCta}<ArrowDown aria-hidden="true" size={16} />
            </LegoButton>
            <LegoButton href={cv.href} target="_blank" rel="noopener noreferrer" aria-label={header.viewCvAria}>
              <FileText aria-hidden="true" size={16} />{step1.secondaryCta}
            </LegoButton>
          </div>
        </div>

        <div className="flex min-w-0 flex-col items-center">
          <div data-stage-window className="stage-window hero-stage w-full" />
          <StageToolbar label={common.toolbar.heroLabel} hint={common.toolbar.hint} explode className="mt-2" />
        </div>
      </div>
    </section>
  );
}
