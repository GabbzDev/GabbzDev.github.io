import { useRef, useState } from 'react';
import { Download, Menu, X } from 'lucide-react';
import { PROFILE } from '../../data/profile';
import { NAVIGATION } from '../../hooks/useScrollSync';
import type { Navigate, SectionAnchor } from '../../hooks/useScrollSync';
import { useTranslations } from '../../i18n/useTranslations';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { Locale } from '../../store/usePortfolioStore';
import { LegoBrickIcon } from '../LegoBrickIcon';
import { LegoButton } from './LegoButton';

export const CV_URL = import.meta.env.BASE_URL + PROFILE.cvFileName;

type Props = { activeAnchor: SectionAnchor; navigate: Navigate };

function LocaleSwitch({ className = '' }: { className?: string }) {
  const locale = usePortfolioStore((state) => state.locale);
  const setLocale = usePortfolioStore((state) => state.setLocale);
  const t = useTranslations();

  const select = (next: Locale) => {
    if (next !== locale) setLocale(next);
  };

  return (
    <div
      role="group"
      aria-label={t.header.languageSwitchAria}
      className={
        'relative inline-grid h-9 w-[86px] shrink-0 grid-cols-2 items-center rounded-full border border-gray-800/15 bg-[#1F2937] p-0.5 font-mono text-[11px] font-bold shadow-inner ' +
        className
      }
    >
      <span
        aria-hidden="true"
        className={
          'pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-lego-yellow shadow-sm transition-transform duration-200 ease-out ' +
          (locale === 'en' ? 'translate-x-full' : 'translate-x-0')
        }
      />
      {(['pt', 'en'] as const).map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            aria-pressed={active}
            aria-label={code === 'pt' ? 'Português' : 'English'}
            onClick={() => select(code)}
            className={
              'relative z-10 flex h-full w-full cursor-pointer items-center justify-center rounded-full uppercase tracking-wider transition-colors duration-200 ' +
              (active ? 'text-[#111827]' : 'text-gray-300 hover:text-white')
            }
          >
            {code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}

export function FixedHeader({ activeAnchor, navigate }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const t = useTranslations();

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
        <a
          href="#inicio"
          className="flex w-fit items-center gap-2 rounded-sm border-b-0 font-display text-lg font-extrabold tracking-tight no-underline hover:no-underline focus:no-underline"
          onClick={(event) => {
            setMenuOpen(false);
            navigate(event, 'inicio');
          }}
        >
          <LegoBrickIcon variant="yellow" />
          {PROFILE.brand}
        </a>

        <nav aria-label={t.header.mainNavAria} className="hidden items-center lg:flex">
          {NAVIGATION.map(({ id }, index) => (
            <div key={id} className="flex items-center">
              {index > 0 && <span aria-hidden="true" className="mx-2 size-[3px] rounded-full bg-gray-300 xl:mx-3" />}
              <a
                href={'#' + id}
                aria-current={activeAnchor === id ? 'location' : undefined}
                className="nav-link relative rounded-sm px-1 py-2 text-sm font-medium text-ink-secondary hover:text-ink-primary"
                onClick={(event) => navigate(event, id)}
              >
                {t.header.nav[id]}
              </a>
            </div>
          ))}
        </nav>

        <div className="hidden items-center gap-3 justify-self-end lg:flex">
          <LocaleSwitch />
          <LegoButton href={CV_URL} download variant="primary">
            <Download size={15} aria-hidden="true" /> {t.header.downloadCv}
          </LegoButton>
        </div>

        <button
          ref={menuButton}
          type="button"
          aria-label={menuOpen ? t.header.closeMenuAria : t.header.openMenuAria}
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
        aria-label={t.header.mobileNavAria}
        hidden={!menuOpen}
        className="max-h-[calc(100dvh-var(--header-height))] overflow-y-auto border-t border-gray-100 bg-white px-5 py-4 sm:px-8 lg:hidden"
      >
        <div className="mb-3 flex items-center justify-between border-b border-gray-100 pb-3">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-secondary">
            PT / EN
          </span>
          <LocaleSwitch />
        </div>
        {NAVIGATION.map(({ id }) => (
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
            {t.header.nav[id]}
          </a>
        ))}
        <LegoButton href={CV_URL} download variant="primary" className="mt-4 w-full">
          <Download size={15} aria-hidden="true" /> {t.header.downloadCv}
        </LegoButton>
      </nav>
    </header>
  );
}
