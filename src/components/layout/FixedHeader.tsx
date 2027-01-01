import { useRef, useState } from 'react';
import { Download, Menu, Moon, Sun, X } from 'lucide-react';
import { PROFILE } from '../../data/profile';
import { NAVIGATION } from '../../hooks/useScrollSync';
import type { Navigate, SectionAnchor } from '../../hooks/useScrollSync';
import { useTranslations } from '../../i18n/useTranslations';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { Locale } from '../../store/usePortfolioStore';
import { LegoBrickIcon } from '../LegoBrickIcon';
import { LegoButton } from './LegoButton';

/** CV of the active language: link target and the name it is saved under. */
export function useCv() {
  const fileName = PROFILE.cvFileNames[usePortfolioStore((state) => state.locale)];
  return { href: import.meta.env.BASE_URL + fileName, fileName };
}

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
        'relative inline-grid h-9 w-[86px] shrink-0 grid-cols-2 items-center rounded-lg border border-border-subtle bg-language-panel p-0.5 font-mono text-[11px] font-bold shadow-inner ' +
        className
      }
    >
      <span
        aria-hidden="true"
        className={
          'pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-md bg-lego-yellow shadow-sm transition-transform duration-200 ease-out ' +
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
              'relative z-10 flex h-full w-full cursor-pointer items-center justify-center rounded-md uppercase tracking-wider transition-colors duration-200 ' +
              (active ? 'text-on-accent' : 'text-language-ink hover:text-white')
            }
          >
            {code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}

function ThemeSwitch() {
  const dark = usePortfolioStore((state) => state.theme === 'dark');
  const locale = usePortfolioStore((state) => state.locale);
  const toggle = usePortfolioStore((state) => state.toggleTheme);
  const Icon = dark ? Moon : Sun;
  const label = locale === 'pt' ? 'Modo noturno' : 'Night mode';

  return (
    <button type="button" role="switch" aria-checked={dark} aria-label={label} title={label}
      className="theme-switch grid h-9 w-11 shrink-0 place-items-center rounded-lg border border-border-subtle bg-panel"
      onClick={({ currentTarget }) => {
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
          toggle();
          return;
        }
        const bounds = currentTarget.getBoundingClientRect();
        document.querySelector('.theme-pulse')?.remove();
        const pulse = document.createElement('span');
        pulse.className = 'theme-pulse';
        pulse.dataset.direction = dark ? 'light' : 'dark';
        pulse.setAttribute('aria-hidden', 'true');
        pulse.style.left = (bounds.left + bounds.width / 2) + 'px';
        pulse.style.top = (bounds.top + bounds.height / 2) + 'px';
        document.body.appendChild(pulse);
        const removal = window.setTimeout(() => pulse.remove(), 650);
        pulse.addEventListener('animationend', () => {
          window.clearTimeout(removal);
          pulse.remove();
        }, { once: true });
        toggle();
      }}>
      <Icon size={17} aria-hidden="true" />
    </button>
  );
}

export function FixedHeader({ activeAnchor, navigate }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const t = useTranslations();
  const cv = useCv();

  return (
    <header
      id="portfolio-header"
      className="pointer-events-auto fixed inset-x-0 top-0 z-30 border-b border-border-subtle/80 bg-panel/85 backdrop-blur-md"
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
              {index > 0 && <span aria-hidden="true" className="mx-2 size-[3px] rounded-full bg-border-subtle xl:mx-3" />}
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
          <ThemeSwitch />
          <LegoButton href={cv.href} download={cv.fileName} aria-label={t.header.downloadCvAria} className="whitespace-nowrap">
            <Download size={15} aria-hidden="true" /> {t.header.downloadCv}
          </LegoButton>
        </div>

        <button
          ref={menuButton}
          type="button"
          aria-label={menuOpen ? t.header.closeMenuAria : t.header.openMenuAria}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          className="grid size-11 place-items-center rounded-lg border border-border-subtle bg-panel lg:hidden"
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
        className="max-h-[calc(100dvh-var(--header-height))] overflow-y-auto border-t border-border-subtle bg-panel px-5 py-4 sm:px-8 lg:hidden"
      >
        <div className="mb-3 flex items-center justify-end border-b border-border-subtle pb-3">
          <div className="flex items-center gap-2"><LocaleSwitch /><ThemeSwitch /></div>
        </div>
        {NAVIGATION.map(({ id }) => (
          <a
            key={id}
            href={'#' + id}
            aria-current={activeAnchor === id ? 'location' : undefined}
            className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold text-ink-secondary aria-[current=location]:bg-active-wash aria-[current=location]:text-ink-primary"
            onClick={(event) => {
              setMenuOpen(false);
              navigate(event, id);
            }}
          >
            {t.header.nav[id]}
          </a>
        ))}
        <LegoButton href={cv.href} download={cv.fileName} aria-label={t.header.downloadCvAria} className="mt-4 w-full">
          <Download size={15} aria-hidden="true" /> {t.header.downloadCv}
        </LegoButton>
      </nav>
    </header>
  );
}
