import { useCallback, useEffect, useRef, useState } from 'react';
import type { MouseEvent, RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { usePortfolioStore } from '../store/usePortfolioStore';
import type { PortfolioStep } from '../store/usePortfolioStore';

gsap.registerPlugin(ScrollTrigger);

export const NAVIGATION = [
  { id: 'inicio', label: 'Início' },
  { id: 'sobre', label: 'Sobre' },
  { id: 'stack', label: 'Stack' },
  { id: 'projetos', label: 'Projetos' },
  { id: 'experiencia', label: 'Experiência' },
  { id: 'contato', label: 'Contato' },
] as const;

export type SectionAnchor = (typeof NAVIGATION)[number]['id'];
export type Navigate = (event: MouseEvent<HTMLAnchorElement>, id: SectionAnchor) => void;

export function useScrollSync(
  mainRef: RefObject<HTMLElement>,
  stageRef: RefObject<HTMLDivElement>,
) {
  const lenisRef = useRef<Lenis | null>(null);
  const [activeAnchor, setActiveAnchor] = useState<SectionAnchor>('inicio');

  useEffect(() => {
    const main = mainRef.current;
    const stage = stageRef.current;
    if (!main || !stage) return;

    const sections = Array.from(main.querySelectorAll<HTMLElement>('[data-step]'));
    const windows = Array.from(main.querySelectorAll<HTMLElement>('[data-stage-window]'));
    const anchors = NAVIGATION.flatMap(({ id }) => {
      const element = document.getElementById(id);
      return element ? [{ id, element }] : [];
    });
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let currentAnchor: SectionAnchor = 'inicio';

    const tick = (seconds: number) => lenisRef.current?.raf(seconds * 1000);
    const syncMotion = () => {
      lenisRef.current?.destroy();
      lenisRef.current = null;
      if (motionPreference.matches) return;

      const lenis = new Lenis({ lerp: 0.095, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      lenisRef.current = lenis;
    };

    const sync = () => {
      const y = window.scrollY;
      const viewportHeight = window.innerHeight;
      const maxScroll = ScrollTrigger.maxScroll(window);
      const atEnd = maxScroll > 0 && y >= maxScroll - 1;
      const scrollLine = viewportHeight / 2;
      const measuredSections = sections.map((element) => ({ element, rect: element.getBoundingClientRect() }));
      const nextIndex = measuredSections.findIndex(({ rect }) => rect.top > scrollLine);
      const activeIndex = atEnd || nextIndex === -1 ? measuredSections.length - 1 : Math.max(0, nextIndex - 1);
      const section = measuredSections[activeIndex];
      if (section) {
        const start = activeIndex === 0 ? 0 : y + section.rect.top - scrollLine;
        const next = measuredSections[activeIndex + 1];
        const end = next ? y + next.rect.top - scrollLine : maxScroll;
        usePortfolioStore.getState().setScrollState(
          maxScroll ? y / maxScroll : 0,
          atEnd ? 1 : (y - start) / Math.max(1, end - start),
          Number(section.element.dataset.step) as PortfolioStep,
        );
      }

      const headerHeight = document.getElementById('portfolio-header')?.offsetHeight ?? 0;
      const anchor = anchors.reduce<SectionAnchor>((active, { id, element }) => (
        element.getBoundingClientRect().top <= headerHeight + 20 ? id : active
      ), 'inicio');
      const nextAnchor = atEnd && document.getElementById('contato') ? 'contato' : anchor;
      if (nextAnchor !== currentAnchor) {
        currentAnchor = nextAnchor;
        setActiveAnchor(nextAnchor);
      }

      let stageWindow: DOMRect | undefined;
      let visibleHeight = 0;
      for (const element of windows) {
        const rect = element.getBoundingClientRect();
        const overlap = Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, headerHeight);
        if (overlap > visibleHeight) {
          stageWindow = rect;
          visibleHeight = overlap;
        }
      }

      stage.style.visibility = stageWindow ? 'visible' : 'hidden';
      if (stageWindow) {
        const width = Math.min(680, stageWindow.width);
        const height = Math.min(stageWindow.height, width * 1.08);
        const top = stageWindow.top + (stageWindow.height - height) / 2;
        stage.style.width = width + 'px';
        stage.style.height = height + 'px';
        stage.style.transform = 'translate3d(-50%, ' + top + 'px, 0)';
        stage.style.opacity = String(Math.min(1, visibleHeight / 110));
      }
    };

    syncMotion();
    motionPreference.addEventListener('change', syncMotion);
    gsap.ticker.add(tick);
    const trigger = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: sync,
      onRefresh: sync,
    });
    const layoutObserver = new ResizeObserver(() => ScrollTrigger.refresh());
    layoutObserver.observe(main);
    const initialAnchor = anchors.find(({ id }) => window.location.hash === '#' + id);
    if (window.scrollY === 0) initialAnchor?.element.scrollIntoView({ behavior: 'instant' });
    sync();

    return () => {
      layoutObserver.disconnect();
      trigger.kill();
      gsap.ticker.remove(tick);
      motionPreference.removeEventListener('change', syncMotion);
      lenisRef.current?.destroy();
      lenisRef.current = null;
    };
  }, [mainRef, stageRef]);

  const navigate = useCallback<Navigate>((event, id) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(id);
    if (!target) return;

    event.preventDefault();
    if (window.location.hash !== '#' + id) window.history.pushState(null, '', '#' + id);

    if (lenisRef.current) {
      const offset = Number.parseFloat(window.getComputedStyle(target).scrollMarginTop) || 0;
      lenisRef.current.scrollTo(window.scrollY + target.getBoundingClientRect().top - offset);
    } else {
      target.scrollIntoView({ behavior: 'instant' });
    }
  }, []);

  return { activeAnchor, navigate };
}
