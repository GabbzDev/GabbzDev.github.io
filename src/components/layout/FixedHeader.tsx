import { useRef, useState } from 'react';
import { Download, Menu, X } from 'lucide-react';
import { PROFILE } from '../../data/profile';
import { NAVIGATION } from '../../hooks/useScrollSync';
import type { Navigate, SectionAnchor } from '../../hooks/useScrollSync';
import { BrickMark } from './BrickMark';
import { LegoButton } from './LegoButton';

export const CV_URL = import.meta.env.BASE_URL + PROFILE.cvFileName;

type Props = { activeAnchor: SectionAnchor; navigate: Navigate };

export function FixedHeader({ activeAnchor, navigate }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  return (
    <header
      id="portfolio-header"
      className="pointer-events-auto fixed inset-x-0 top-0 z-30 border-b border-gray-200/80 bg-white/85 backdrop-blur-md"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !menuOpen) return;
        setMenuOpen(false);
        menuButton.current?.focus();
      }}
    >
      <div className="mx-auto grid h-[var(--header-height)] max-w-[1440px] grid-cols-[1fr_auto] items-center gap-3 px-5 sm:px-8 lg:grid-cols-[1fr_auto_1fr]">
        <a href="#inicio" className="flex w-fit items-center gap-2 rounded-sm font-display text-lg font-extrabold tracking-tight no-underline hover:no-underline focus:no-underline" onClick={(event) => {
          setMenuOpen(false);
          navigate(event, 'inicio');
        }}>
          <BrickMark className="size-8" />
          {PROFILE.brand}
        </a>

        <nav aria-label="Navegação principal" className="hidden items-center lg:flex">
          {NAVIGATION.map(({ id, label }, index) => (
            <div key={id} className="flex items-center">
              {index > 0 && <span aria-hidden="true" className="mx-2 size-[3px] rounded-full bg-gray-300 xl:mx-3" />}
              <a
                href={'#' + id}
                aria-current={activeAnchor === id ? 'location' : undefined}
                className="nav-link relative rounded-sm px-1 py-2 text-sm font-medium text-ink-secondary hover:text-ink-primary"
                onClick={(event) => navigate(event, id)}
              >
                {label}
              </a>
            </div>
          ))}
        </nav>

        <div className="hidden justify-self-end lg:block">
          <LegoButton href={CV_URL} download variant="primary">
            <Download size={15} aria-hidden="true" /> Baixar CV (PDF)
          </LegoButton>
        </div>

        <button
          ref={menuButton}
          type="button"
          aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          className="grid size-11 place-items-center rounded-lg border border-gray-200 bg-white lg:hidden"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <nav
        id="mobile-navigation"
        data-lenis-prevent
        aria-label="Navegação mobile"
        hidden={!menuOpen}
        className="max-h-[calc(100dvh-var(--header-height))] overflow-y-auto border-t border-gray-100 bg-white px-5 py-4 sm:px-8 lg:hidden"
      >
        {NAVIGATION.map(({ id, label }) => (
          <a
            key={id}
            href={'#' + id}
            aria-current={activeAnchor === id ? 'location' : undefined}
            className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold text-ink-secondary aria-[current=location]:bg-[#FFF7D6] aria-[current=location]:text-ink-primary"
            onClick={(event) => {
              setMenuOpen(false);
              navigate(event, id);
            }}
          >
            {label}
          </a>
        ))}
        <LegoButton href={CV_URL} download variant="primary" className="mt-4 w-full">
          <Download size={15} aria-hidden="true" /> Baixar CV (PDF)
        </LegoButton>
      </nav>
    </header>
  );
}
