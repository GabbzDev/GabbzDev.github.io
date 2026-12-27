import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { MouseEvent, RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { PORTFOLIO_STEPS, usePortfolioStore } from '../store/usePortfolioStore';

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

  useLayoutEffect(() => {
    const main = mainRef.current;
    const stage = stageRef.current;
    if (!main || !stage) return;

    const windows = PORTFOLIO_STEPS.flatMap((step) => {
      const element = main.querySelector<HTMLElement>(`[data-step="${step}"] [data-stage-window]`);
      return element ? [element] : [];
    });
    if (windows.length !== PORTFOLIO_STEPS.length) return;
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
      if (usePortfolioStore.getState().isPreloaderVisible) lenis.stop();
      lenisRef.current = lenis;
    };

    const sync = () => {
      const y = window.scrollY;
      const viewportHeight = window.innerHeight;
      const maxScroll = ScrollTrigger.maxScroll(window);
      const atEnd = maxScroll > 0 && y >= maxScroll - 1;
      const headerHeight = document.getElementById('portfolio-header')?.offsetHeight ?? 0;
      const viewportCenter = (headerHeight + viewportHeight) / 2;
      const slots = windows.map((element) => element.getBoundingClientRect());
      // Switch when the gap between slots crosses the usable viewport's center.
      // Normalize these layout-dependent bands to the four equal progress intervals.
      const cuts = slots.slice(1).map((slot, index) =>
        y + (slots[index].bottom + slot.top) / 2 - viewportCenter,
      );
      const nextCut = cuts.findIndex((cut) => y < cut);
      const index = nextCut === -1 ? cuts.length : nextCut;
      const start = index === 0 ? 0 : cuts[index - 1];
      const end = cuts[index] ?? maxScroll;
      const progress = (index + (y - start) / Math.max(1, end - start)) / slots.length;
      usePortfolioStore.getState().setScrollProgress(atEnd ? 1 : progress);

      const { activeStep } = usePortfolioStore.getState();
      const slot = slots[activeStep - 1];
      stage.style.visibility = slot.bottom > headerHeight && slot.top < viewportHeight ? 'visible' : 'hidden';
      stage.style.width = slot.width + 'px';
      stage.style.height = slot.height + 'px';
      stage.style.transform = `translate3d(${slot.left}px, ${slot.top}px, 0)`;

      const anchor = anchors.reduce<SectionAnchor>((active, { id, element }) => (
        element.getBoundingClientRect().top <= headerHeight + 20 ? id : active
      ), 'inicio');
      const nextAnchor = atEnd && document.getElementById('contato') ? 'contato' : anchor;
      if (nextAnchor !== currentAnchor) {
        currentAnchor = nextAnchor;
        setActiveAnchor(nextAnchor);
      }

    };

    syncMotion();
    const unsubscribe = usePortfolioStore.subscribe((state, previous) => {
      if (state.isPreloaderVisible === previous.isPreloaderVisible) return;
      if (state.isPreloaderVisible) lenisRef.current?.stop();
      else lenisRef.current?.start();
    });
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
    windows.forEach((element) => layoutObserver.observe(element));
    const initialAnchor = anchors.find(({ id }) => window.location.hash === '#' + id);
    if (window.scrollY === 0) initialAnchor?.element.scrollIntoView({ behavior: 'instant' });
    sync();

    return () => {
      unsubscribe();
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
