import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ChevronDown } from 'lucide-react';
import { PROFILE } from '../../data/profile';
import { STACK_LAYERS } from '../../data/stack';
import { InteractivePill } from '../layout/InteractivePill';
import { StageControlButton } from '../layout/StageControlButton';
import { StepBadge } from '../layout/StepBadge';

export function Step02Stack() {
  const sectionRef = useRef<HTMLElement>(null);
  const { about, education, courses, languages } = PROFILE;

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
    <section ref={sectionRef} id="sobre" data-step="2" aria-labelledby="stack-title" className="min-h-[135vh] py-16 lg:py-24">
      <div className="chapter-shell">
        <header className="text-center">
          <StepBadge step={2} label="SOBRE & STACK" />
          <h2 id="stack-title" className="chapter-title mt-4">MEUS BLOCOS DE CONSTRUÇÃO</h2>
        </header>

        <div className="relative mt-5 grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)_300px] lg:items-center xl:gap-8">
          <div id="stack" className="row-start-1 flex min-w-0 flex-col items-center lg:col-start-2">
            <InteractivePill />
            <div data-stage-window className="stage-window w-full" />
            <div className="flex justify-center gap-4">
              <StageControlButton control="orbit" />
              <StageControlButton control="reset" />
            </div>
          </div>

          <article data-stack-card className="studio-card lg:col-start-1 lg:row-start-1">
            <h3 className="card-title">{about.cardTitle}</h3>
            <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{about.bio}</p>
            <ul className="mt-5 divide-y divide-gray-100 border-t border-gray-100">
              {STACK_LAYERS.map((layer) => (
                <li key={layer.id}>
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center gap-2.5 rounded-sm py-2.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                      <span aria-hidden="true" className="size-2 rounded-sm" style={{ backgroundColor: layer.hex }} />
                      {layer.title}
                      <ChevronDown aria-hidden="true" size={14} className="ml-auto text-gray-500 transition-transform group-open:rotate-180" />
                    </summary>
                    <ul className="mb-2 flex flex-wrap gap-1.5">
                      {layer.items.map((item) => <li key={item} className="tech-tag">{item}</li>)}
                    </ul>
                  </details>
                </li>
              ))}
            </ul>
          </article>

          <article data-stack-card className="studio-card lg:col-start-3 lg:row-start-1">
            <h3 className="card-title">{about.baseCardTitle}</h3>
            <ul className="mt-4 grid gap-3 text-sm">
              <li className="flex items-start gap-2.5">
                <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-lego-yellow" />
                <div>
                  <p className="font-semibold">{education.degree}</p>
                  <p className="mt-0.5 text-xs text-ink-secondary">{education.institution} · {education.period}</p>
                </div>
              </li>
              {courses.map(({ name, provider }) => (
                <li key={name} className="flex items-start gap-2.5">
                  <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-lego-yellow" />
                  <div>
                    <p className="font-semibold">{name}</p>
                    <p className="mt-0.5 text-xs text-ink-secondary">{provider}</p>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="mt-4 grid gap-2 border-t border-gray-100 pt-4 text-sm">
              {languages.map(({ name, level }) => (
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
