import { ArrowDown, ArrowUpRight, Code2, Github } from 'lucide-react';
import { PROFILE } from '../../data/profile';
import { PROJECTS } from '../../data/projects';
import { useTranslations } from '../../i18n/useTranslations';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { InteractivePill } from '../layout/InteractivePill';
import { LegoButton } from '../layout/LegoButton';
import { StageControlButton } from '../layout/StageControlButton';
import { StepBadge } from '../layout/StepBadge';

const published = PROJECTS.filter(({ status }) => status !== 'coming-soon');

function ordinal(value: number) {
  return String(value).padStart(2, '0');
}

export function Step03Projects() {
  const { common, step3 } = useTranslations();
  const selectedId = usePortfolioStore((state) => state.selectedProjectId);
  const hoveredId = usePortfolioStore((state) => state.hoveredProjectId);
  const selectProject = usePortfolioStore((state) => state.selectProject);
  const setHoveredProject = usePortfolioStore((state) => state.setHoveredProject);
  const lastSelected = usePortfolioStore((state) => state.lastSelectedProjectId) ?? published[0]?.id ?? null;
  const project = PROJECTS.find(({ id }) => id === selectedId);
  const localizedProject = project ? step3.projects[project.id] : undefined;
  const position = project ? published.indexOf(project) : -1;
  const counter = position >= 0
    ? ordinal(position + 1) + ' / ' + ordinal(published.length)
    : localizedProject?.code ?? project?.code ?? step3.fullViewCounter;

  const clearHover = (id: string) => {
    if (usePortfolioStore.getState().hoveredProjectId === id) setHoveredProject(null);
  };

  return (
    <section id="projetos" data-step="3" aria-labelledby="projects-title" className="py-12 lg:py-16">
      <div className="chapter-shell">
        <header className="text-center">
          <StepBadge step={3} label={step3.badge} />
          <h2 id="projects-title" className="chapter-title mt-4">{step3.title}</h2>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <p className="rounded-full border border-[#F0D275] bg-[#FFF7D6] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider">
              {counter}
            </p>
            {(localizedProject?.stack ?? project?.stack)?.map((item) => (
              <span key={item} className="tech-tag">{item}</span>
            ))}
          </div>
        </header>

        <div className="stage-card-grid mt-5 grid gap-5 lg:items-center xl:gap-x-8">
          <div className="flex min-w-0 flex-col items-center lg:col-start-2 lg:row-start-1">
            <InteractivePill />
            <div data-stage-window className="stage-window w-full" />
            <div className="flex flex-wrap justify-center gap-2 lg:hidden">
              <StageControlButton control="explode" label={common.controls.explodeBuild} />
              <StageControlButton control="orbit" />
            </div>
          </div>

          <article className="studio-card lg:col-start-1 lg:row-start-1" aria-labelledby="specs-title">
            <h3 id="specs-title" className="card-title">{step3.specsTitle}</h3>
            <p className="mt-3 text-sm font-semibold">{localizedProject?.role ?? step3.defaultRole}</p>
            <ul className="mt-3 grid gap-2.5 text-sm leading-relaxed text-ink-secondary">
              {(localizedProject?.highlights ?? step3.defaultHighlights).map((highlight) => (
                <li key={highlight} className="flex items-start gap-2.5">
                  <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-lego-yellow" />
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
            {localizedProject && (
              <dl className="mt-4 grid gap-2 border-t border-gray-100 pt-4 text-xs">
                {localizedProject.metrics.map(({ label, value }) => (
                  <div key={label} className="grid grid-cols-[auto_1fr] gap-x-3">
                    <dt className="font-semibold">{label}</dt>
                    <dd className="text-right text-ink-secondary">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </article>

          <aside className="studio-card lg:col-start-3 lg:row-start-1" aria-labelledby="modules-title">
            <h3 id="modules-title" className="card-title">{step3.structureTitle}</h3>
            <ul className="mt-3 grid gap-1">
              {PROJECTS.map((module) => (
                <li key={module.id}>
                  <button
                    type="button"
                    aria-pressed={selectedId === module.id}
                    className={'group flex min-h-11 w-full items-center gap-2.5 rounded-lg border border-transparent px-2.5 py-2 text-left text-sm leading-snug hover:bg-slate-50 aria-pressed:border-[#F0D275] aria-pressed:bg-[#FFF7D6] ' + (hoveredId === module.id ? 'bg-slate-50' : '')}
                    onClick={() => selectProject(selectedId === module.id ? null : module.id)}
                    onPointerEnter={(event) => {
                      if (event.pointerType !== 'touch') setHoveredProject(module.id);
                    }}
                    onPointerLeave={() => clearHover(module.id)}
                    onFocus={() => setHoveredProject(module.id)}
                    onBlur={() => clearHover(module.id)}
                  >
                    <span className="size-2 shrink-0 rounded-sm" aria-hidden="true" style={{ backgroundColor: module.color }} />
                    <span className="font-semibold">
                      {step3.moduleLabels[module.id] ?? step3.projects[module.id]?.title ?? module.title}
                    </span>
                    <ArrowUpRight size={13} aria-hidden="true" className="ml-auto shrink-0 text-gray-500" />
                  </button>
                </li>
              ))}
            </ul>
            <a href={PROFILE.contact.githubUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-sm text-sm font-semibold underline decoration-gray-300 underline-offset-4 hover:decoration-lego-yellow">
              <Github size={15} aria-hidden="true" /> @{PROFILE.contact.githubHandle}
            </a>
          </aside>

          <div className="grid gap-5 lg:col-span-3 lg:row-start-2 lg:grid-cols-[1fr_minmax(0,620px)_1fr] lg:items-center">
            <div className="col-start-1 row-start-1 hidden items-start justify-center gap-2 lg:flex lg:justify-self-end">
              <StageControlButton control="explode" label={common.controls.explodeBuild} />
              <StageControlButton control="orbit" />
            </div>
            <article className="studio-card col-span-2 row-start-2 text-center lg:col-span-1 lg:col-start-2 lg:row-start-1" aria-live="polite">
              <h3 className="text-xl font-extrabold sm:text-2xl">{localizedProject?.title ?? step3.defaultTitle}</h3>
              <p className="mx-auto mt-2 max-w-[46ch] text-sm leading-relaxed text-ink-secondary">
                {localizedProject?.summary ?? step3.defaultSummary}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-4">
                {project?.githubUrl && (
                  <LegoButton href={project.githubUrl} target="_blank" rel="noopener noreferrer" variant="primary">
                    <Code2 size={15} aria-hidden="true" /> {step3.viewCode}
                  </LegoButton>
                )}
                {project?.demoUrl && (
                  <LegoButton href={project.demoUrl} target="_blank" rel="noopener noreferrer">
                    {step3.viewDemo} <ArrowUpRight size={15} aria-hidden="true" />
                  </LegoButton>
                )}
                {!project?.demoUrl && (project ? (
                  <span className="rounded-lg border border-dashed border-gray-300 px-3 py-2 text-xs font-semibold text-ink-secondary">
                    {step3.inDevelopment}
                  </span>
                ) : (
                  <LegoButton onClick={() => selectProject(lastSelected)}>
                    <ArrowDown size={15} className="-rotate-90" aria-hidden="true" /> {step3.focusBlock}
                  </LegoButton>
                ))}
              </div>
            </article>
            <div className="col-span-2 row-start-1 justify-self-center lg:col-span-1 lg:col-start-3 lg:justify-self-start">
              <StageControlButton control="overview" onToggleView={() => selectProject(project ? null : lastSelected)} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
