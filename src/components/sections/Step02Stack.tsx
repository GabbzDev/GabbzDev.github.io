import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { STACK_LAYERS } from '../../data/stack';
import { useTranslations } from '../../i18n/useTranslations';
import { StageToolbar } from '../layout/StageToolbar';

export function Step02Stack() {
  const sectionRef = useRef<HTMLElement>(null);
  const { common, step2 } = useTranslations();

  useEffect(() => {
    const motion = gsap.matchMedia();
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      sectionRef.current?.querySelectorAll('[data-stack-card]').forEach((card) => {
        gsap.from(card, {
          y: 20,
          opacity: 0,
          duration: 0.6,
          ease: 'power2.out',
          scrollTrigger: { trigger: card, start: 'top 92%', once: true },
        });
      });
    }, sectionRef);
    return () => motion.revert();
  }, []);

  return (
    <section ref={sectionRef} id="sobre" data-step="2" aria-labelledby="stack-title" className="py-12 lg:py-16">
      <div className="chapter-shell">
        <header className="text-center">
          <h2 id="stack-title" className="chapter-title">{step2.title}</h2>
        </header>

        <div className="stage-card-grid relative mt-5 grid gap-5 lg:items-center xl:gap-8">
          <div className="row-start-1 flex min-w-0 flex-col items-center lg:col-start-2">
            <div data-stage-window className="stage-window w-full" />
            <StageToolbar label={common.toolbar.stackLabel} hint={common.toolbar.hint} className="mt-2" />
          </div>

          <article data-stack-card className="studio-card lg:col-start-1 lg:row-start-1">
            <h3 className="card-title">{step2.aboutCardTitle}</h3>
            <ul className="mt-4 grid gap-4">
              {STACK_LAYERS.map((layer) => {
                const localized = step2.stackLayers[layer.id];
                return (
                  <li key={layer.id}>
                    <h4 className="flex items-center gap-2.5 text-sm font-semibold">
                      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm ring-1 ring-ink-primary/30 ring-inset" style={{ backgroundColor: layer.cssColor }} />
                      {localized.title}
                    </h4>
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {localized.items.map((item) => <li key={item} className="tech-chip">{item}</li>)}
                    </ul>
                  </li>
                );
              })}
            </ul>
            <p className="mt-5 border-t border-border-subtle pt-4 text-sm leading-relaxed text-ink-secondary">{step2.bio}</p>
          </article>

          <article data-stack-card className="studio-card lg:col-start-3 lg:row-start-1">
            <h3 className="card-title">{step2.baseCardTitle}</h3>
            <ul className="mt-4 grid gap-3 text-sm">
              <li className="flex items-start gap-2.5">
                <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-lego-yellow" />
                <div>
                  <p className="font-semibold">{step2.education.degree}</p>
                  <p className="mt-0.5 text-xs text-ink-secondary">{step2.education.institution} · {step2.education.period}</p>
                </div>
              </li>
              {step2.courses.map(({ name, provider }) => (
                <li key={name} className="flex items-start gap-2.5">
                  <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-lego-yellow" />
                  <div>
                    <p className="font-semibold">{name}</p>
                    <p className="mt-0.5 text-xs text-ink-secondary">{provider}</p>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="mt-4 grid gap-2 border-t border-border-subtle pt-4 text-sm">
              {step2.languages.map(({ name, level }) => (
                <div key={name} className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-2.5 font-semibold">
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-lego-yellow" />{name}
                  </dt>
                  <dd className="text-xs text-ink-secondary">{level}</dd>
                </div>
              ))}
            </dl>
          </article>
        </div>
      </div>
    </section>
  );
}
