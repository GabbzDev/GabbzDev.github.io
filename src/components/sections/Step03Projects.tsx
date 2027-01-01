import { ArrowDown, ArrowUpRight, Code2, Lock } from 'lucide-react';
import { HUB_MODULES, PROJECTS } from '../../data/projects';
import type { ProjectModule } from '../../data/projects';
import type { Navigate } from '../../hooks/useScrollSync';
import { useTranslations } from '../../i18n/useTranslations';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { LegoButton } from '../layout/LegoButton';
import { StageToolbar } from '../layout/StageToolbar';

const BADGE = 'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-semibold leading-none';

function ProjectListItem({ module, label, note }: { module: ProjectModule; label: string; note: string }) {
  const isSelected = usePortfolioStore((state) => state.selectedProjectId === module.id);
  const isHovered = usePortfolioStore((state) => state.hoveredProjectId === module.id);
  const selectProject = usePortfolioStore((state) => state.selectProject);
  const setHoveredProject = usePortfolioStore((state) => state.setHoveredProject);

  const clearHover = () => {
    if (usePortfolioStore.getState().hoveredProjectId === module.id) {
      setHoveredProject(null);
    }
  };

  return (
    <li>
      <button
        type="button"
        aria-pressed={isSelected}
        className={
          'group flex min-h-11 w-full items-center gap-2.5 rounded-lg border border-transparent px-2.5 py-2 text-left text-sm leading-snug hover:bg-surface-subtle aria-pressed:border-active-edge aria-pressed:bg-active-wash ' +
          (isHovered ? 'bg-surface-subtle' : '')
        }
        onClick={() => selectProject(isSelected ? null : module.id)}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'touch') setHoveredProject(module.id);
        }}
        onPointerLeave={clearHover}
        onFocus={() => setHoveredProject(module.id)}
        onBlur={clearHover}
      >
        <span className="size-2 shrink-0 rounded-sm" aria-hidden="true" style={{ backgroundColor: module.color }} />
        <span>
          <span className="block font-semibold">{label}</span>
          <span className="block text-xs text-ink-secondary">{note}</span>
        </span>
        <ArrowUpRight size={13} aria-hidden="true" className="ml-auto shrink-0 text-ink-secondary" />
      </button>
    </li>
  );
}

export function Step03Projects({ navigate }: { navigate: Navigate }) {
  const { common, step3 } = useTranslations();
  const selectedId = usePortfolioStore((state) => state.selectedProjectId);
  const selectProject = usePortfolioStore((state) => state.selectProject);
  const lastSelected = usePortfolioStore((state) => state.lastSelectedProjectId) ?? PROJECTS[0]?.id ?? null;
  const module = HUB_MODULES.find(({ id }) => id === selectedId);
  /** Undefined for the overview and for the free expansion slot. */
  const project = PROJECTS.find(({ id }) => id === selectedId);
  const copy = module ? step3.projects[module.id] : undefined;
  const isPrivate = project?.repoVisibility === 'private';
  const repositoryUrl = project?.repoVisibility === 'public' ? project.githubUrl : null;
  const media = project?.media;
  const mediaCaption = media?.captionKey ? step3.mediaText[media.captionKey] : undefined;
  const mediaAlt = (media?.altKey && step3.mediaText[media.altKey]) || step3.mediaAlt.replace('{title}', copy?.title ?? '');

  const pillars = copy && (
    <div className="min-w-0">
      <h3 className="card-title">{step3.pillarsTitle}</h3>
      <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        {copy.metrics.map(({ label, value }) => (
          <div key={label} className="border-l-2 border-lego-yellow pl-3">
            <dt className="text-xs text-ink-secondary">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {copy.stack.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-1.5">
          {copy.stack.map((item) => <li key={item} className="tech-chip">{item}</li>)}
        </ul>
      )}
    </div>
  );

  return (
    <section id="projetos" data-step="3" aria-labelledby="projects-title" className="py-10 lg:pt-6 lg:pb-14">
      <div className="chapter-shell">
        <header className="text-center">
          <h2 id="projects-title" className="chapter-title">{step3.title}</h2>
        </header>

        <div className="stage-card-grid mt-3 grid gap-4 lg:items-center xl:gap-x-8">
          <div className="flex min-w-0 flex-col items-center lg:col-start-2 lg:row-start-1">
            <div data-stage-window className="stage-window w-full" />
            <StageToolbar
              label={common.toolbar.projectsLabel}
              hint={common.toolbar.hint}
              reset={false}
              explode
              explodeLabel={common.controls.explodeBuild}
              onToggleView={() => selectProject(module ? null : lastSelected)}
              className="mt-2"
            />
          </div>

          <aside className="studio-card lg:col-start-3 lg:row-start-1" aria-labelledby="modules-title">
            <h3 id="modules-title" className="card-title">{step3.structureTitle}</h3>
            <ul className="mt-3 grid gap-1">
              {HUB_MODULES.map((entry) => (
                <ProjectListItem
                  key={entry.id}
                  module={entry}
                  label={step3.projects[entry.id].title}
                  note={'status' in entry ? step3.status[entry.status] : step3.openSlotBadge}
                />
              ))}
            </ul>
          </aside>

          <article className="studio-card lg:col-start-1 lg:row-start-1" aria-live="polite" aria-labelledby="project-title">
            {module && (
              <ul className="mb-3 flex flex-wrap gap-1.5">
                <li className={BADGE + ' border-active-edge bg-active-wash'}>
                  {project ? step3.status[project.status] : step3.openSlotBadge}
                </li>
                {isPrivate && (
                  <li className={BADGE + ' border-border-strong bg-surface-subtle'}>
                    <Lock size={11} aria-hidden="true" /> {step3.privateBadge}
                  </li>
                )}
              </ul>
            )}
            <h3 id="project-title" className="text-xl leading-tight font-extrabold">{copy?.title ?? step3.defaultTitle}</h3>
            <p className="mt-1.5 text-sm font-semibold">{copy?.role ?? step3.defaultRole}</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{copy?.summary ?? step3.defaultSummary}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3 empty:hidden">
              {repositoryUrl && (
                <LegoButton href={repositoryUrl} target="_blank" rel="noopener noreferrer" variant="primary">
                  <Code2 size={15} aria-hidden="true" /> {step3.viewCode}
                </LegoButton>
              )}
              {project?.demoUrl && (
                <LegoButton href={project.demoUrl} target="_blank" rel="noopener noreferrer">
                  {step3.viewDemo} <ArrowUpRight size={15} aria-hidden="true" />
                </LegoButton>
              )}
              {isPrivate && (
                <LegoButton href="#contato" onClick={(event) => navigate(event, 'contato')}>
                  {step3.requestDetails}
                </LegoButton>
              )}
              {!module && (
                <LegoButton onClick={() => selectProject(lastSelected)}>
                  <ArrowDown size={15} className="-rotate-90" aria-hidden="true" /> {step3.focusBlock}
                </LegoButton>
              )}
            </div>
          </article>

          <article
            className={
              'studio-card grid gap-5 lg:col-span-3 lg:row-start-2 lg:w-full lg:justify-self-center lg:gap-8 '
              + (copy ? 'lg:grid-cols-2' : 'lg:max-w-[680px]')
            }
            aria-labelledby="specs-title"
          >
            <div className="min-w-0">
              <h3 id="specs-title" className="card-title">{step3.specsTitle}</h3>
              <ul className="mt-3 grid gap-2 text-sm leading-relaxed text-ink-secondary">
                {(copy?.highlights ?? step3.defaultHighlights).map((highlight) => (
                  <li key={highlight} className="flex items-start gap-2.5">
                    <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-lego-yellow" />
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
              {media && <div className="mt-5">{pillars}</div>}
            </div>

            {media ? (
              <figure className="min-w-0">
                <img
                  src={media.src}
                  alt={mediaAlt}
                  loading="lazy"
                  decoding="async"
                  className="aspect-video w-full rounded-lg border border-border-subtle bg-surface-subtle object-contain"
                />
                {mediaCaption && <figcaption className="mt-2 text-xs text-ink-secondary">{mediaCaption}</figcaption>}
              </figure>
            ) : pillars}
          </article>
        </div>
      </div>
    </section>
  );
}
