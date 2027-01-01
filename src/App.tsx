import { useEffect, useRef } from 'react';
import { ArrowUp, Download, Github, Linkedin, Mail } from 'lucide-react';
import { LegoBrickIcon } from './components/LegoBrickIcon';
import { StudioPreloader } from './components/StudioPreloader';
import { FixedHeader, useCv } from './components/layout/FixedHeader';
import { LegoButton } from './components/layout/LegoButton';
import { Step01Hero } from './components/sections/Step01Hero';
import { Step02Stack } from './components/sections/Step02Stack';
import { Step03Projects } from './components/sections/Step03Projects';
import { Step04ExperienceContact } from './components/sections/Step04ExperienceContact';
import { PROFILE } from './data/profile';
import { useScrollSync } from './hooks/useScrollSync';
import type { Navigate } from './hooks/useScrollSync';
import { syncDocumentLocale } from './i18n/detectLocale';
import { TRANSLATIONS } from './i18n/translations';
import { useTranslations } from './i18n/useTranslations';
import { StageCanvas } from './scene/StageCanvas';
import { usePortfolioStore } from './store/usePortfolioStore';

function SiteFooter({ navigate }: { navigate: Navigate }) {
  const { footer, header, step4 } = useTranslations();
  const { contact } = PROFILE;
  const cv = useCv();
  const links = [
    { label: 'GitHub', href: contact.githubUrl, icon: Github, external: true },
    { label: 'LinkedIn', href: contact.linkedinUrl, icon: Linkedin, external: true },
    { label: step4.contact.emailChannel, href: 'mailto:' + contact.email, icon: Mail },
    { label: header.downloadCv, href: cv.href, icon: Download, download: cv.fileName, ariaLabel: header.downloadCvAria },
  ];

  return (
    <footer className="pointer-events-auto relative z-10 border-t border-border-subtle bg-panel">
      <div className="chapter-shell flex flex-col items-center gap-5 py-8 text-center">
        <div className="flex w-full flex-col items-center gap-5 lg:flex-row lg:justify-between">
          <p className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight">
            <LegoBrickIcon variant="yellow" />
            {PROFILE.brand}
          </p>
          <nav aria-label={footer.navAria}>
            <ul className="flex flex-wrap justify-center gap-x-5">
              {links.map(({ label, href, icon: Icon, external, download, ariaLabel }) => (
                <li key={label}>
                  <a
                    href={href}
                    download={download}
                    aria-label={ariaLabel}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noopener noreferrer' : undefined}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-semibold text-ink-secondary hover:text-ink-primary hover:underline"
                  >
                    <Icon size={15} aria-hidden="true" /> {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <LegoButton href="#inicio" onClick={(event) => navigate(event, 'inicio')}>
            <ArrowUp size={15} aria-hidden="true" /> {footer.backToTop}
          </LegoButton>
        </div>
        <p className="text-xs leading-relaxed text-ink-secondary">
          © {new Date().getFullYear()} {PROFILE.fullName}. {footer.rights} {footer.builtWith}
        </p>
      </div>
    </footer>
  );
}

export default function App() {
  const mainRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const { activeAnchor, navigate } = useScrollSync(mainRef, stageRef);
  const locale = usePortfolioStore((state) => state.locale);
  const isPreloaderVisible = usePortfolioStore((state) => state.isPreloaderVisible);

  useEffect(() => {
    syncDocumentLocale(locale, TRANSLATIONS[locale].meta);
  }, [locale]);

  return (
    <>
      <div ref={(element) => { if (element) element.inert = isPreloaderVisible; }}>
        <div className="studio-stage pointer-events-none fixed inset-0 z-0">
          <div ref={stageRef} className="stage-art pointer-events-auto absolute top-0 left-0">
            <StageCanvas />
          </div>
        </div>
        <FixedHeader activeAnchor={activeAnchor} navigate={navigate} />
        <main ref={mainRef} className="pointer-events-none relative z-10">
          <Step01Hero navigate={navigate} />
          <Step02Stack />
          <Step03Projects navigate={navigate} />
          <Step04ExperienceContact />
        </main>
        <SiteFooter navigate={navigate} />
      </div>
      <StudioPreloader />
    </>
  );
}
