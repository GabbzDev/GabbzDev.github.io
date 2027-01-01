import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { MouseEvent, RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { PORTFOLIO_STEPS, usePortfolioStore } from '../store/usePortfolioStore';

gsap.registerPlugin(ScrollTrigger);

export const NAVIGATION = [
  { id: 'inicio', label: 'Início' },
  { id: 'sobre', label: 'Sobre & Stack' },
  { id: 'projetos', label: 'Projetos' },
  { id: 'experiencia', label: 'Experiência' },
  { id: 'contato', label: 'Contato' },
] as const;

export type SectionAnchor = (typeof NAVIGATION)[number]['id'];
export type Navigate = (event: MouseEvent<HTMLAnchorElement>, id: SectionAnchor) => void;

/** Fade-out of the current 3D scene before the canvas jumps to the next slot (ms). */
const STAGE_EXIT_MS = 100;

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
    const header = document.getElementById('portfolio-header');
    const contact = anchors.some(({ id }) => id === 'contato');
    let currentAnchor: SectionAnchor = 'inicio';
    let viewportHeight = 0;
    let headerHeight = 0;
    let maxScroll = 0;
    let slots: { top: number; bottom: number; left: number; width: string; height: string }[] = [];
    let cuts: number[] = [];
    let anchorTops: number[] = [];

    let exitTimer: number | undefined;

    const endExit = () => {
      window.clearTimeout(exitTimer);
      exitTimer = undefined;
      stage.style.transition = '';
      stage.style.opacity = '';
    };
    const tick = (seconds: number) => lenisRef.current?.raf(seconds * 1000);
    const syncMotion = () => {
      lenisRef.current?.destroy();
      lenisRef.current = null;
      if (motionPreference.matches) return;

      const lenis = new Lenis({ lerp: 0.095, smoothWheel: true, autoRaf: false });
      lenis.on('scroll', ScrollTrigger.update);
      if (usePortfolioStore.getState().isPreloaderVisible) lenis.stop();
      lenisRef.current = lenis;
    };

    const sync = (exited = false) => {
      if (!slots.length) return;
      const y = window.scrollY;
      const atEnd = maxScroll > 0 && y >= maxScroll - 1;
      let index = 0;
      while (index < cuts.length && y >= cuts[index]) index++;
      const start = index === 0 ? 0 : cuts[index - 1];
      const end = cuts[index] ?? maxScroll;
      const progress = (index + (y - start) / Math.max(1, end - start)) / slots.length;
      const store = usePortfolioStore.getState();
      const leaving = (atEnd ? slots.length : index + 1) !== store.activeStep;
      if (leaving && !exited && !store.isPreloaderVisible && !motionPreference.matches
        && stage.style.visibility === 'visible') {
        // Keep the old scene in its own slot until it has faded; then switch to wherever the scroll is.
        if (exitTimer === undefined) {
          stage.style.transition = `opacity ${STAGE_EXIT_MS}ms linear`;
          stage.style.opacity = '0';
          exitTimer = window.setTimeout(() => { endExit(); sync(true); }, STAGE_EXIT_MS);
        }
      } else {
        if (exitTimer !== undefined) endExit();
        store.setScrollProgress(atEnd ? 1 : progress);
      }

      const { activeStep } = usePortfolioStore.getState();
      const slot = slots[activeStep - 1];
      const top = slot.top - y;
      const visibility = slot.bottom - y > headerHeight && top < viewportHeight ? 'visible' : 'hidden';
      if (stage.style.visibility !== visibility) stage.style.visibility = visibility;
      if (stage.style.width !== slot.width) stage.style.width = slot.width;
      if (stage.style.height !== slot.height) stage.style.height = slot.height;
      stage.style.transform = `translate3d(${slot.left - window.scrollX}px, ${top}px, 0)`;

      let nextAnchor: SectionAnchor = 'inicio';
      for (let i = 0; i < anchors.length; i++) {
        if (anchorTops[i] - y <= headerHeight + 20) nextAnchor = anchors[i].id;
      }
      if (atEnd && contact) nextAnchor = 'contato';
      if (nextAnchor !== currentAnchor) {
        currentAnchor = nextAnchor;
        setActiveAnchor(nextAnchor);
      }
    };

    const refresh = () => {
      const y = window.scrollY;
      const x = window.scrollX;
      viewportHeight = window.innerHeight;
      headerHeight = header?.offsetHeight ?? 0;
      maxScroll = ScrollTrigger.maxScroll(window);
      const viewportCenter = (headerHeight + viewportHeight) / 2;
      slots = windows.map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          top: rect.top + y, bottom: rect.bottom + y, left: rect.left + x,
          width: rect.width + 'px', height: rect.height + 'px',
        };
      });
      // Switch when the gap between slots crosses the usable viewport's center.
      cuts = slots.slice(1).map((slot, index) => (slots[index].bottom + slot.top) / 2 - viewportCenter);
      anchorTops = anchors.map(({ element }) => element.getBoundingClientRect().top + y);
      sync();
    };

    // '#stack' was its own menu item before merging into 'sobre'; keep old links working.
    const hash = window.location.hash === '#stack' ? '#sobre' : window.location.hash;
    const deepLink = window.scrollY === 0 ? anchors.find(({ id }) => hash === '#' + id) : undefined;
    const alignDeepLink = () => deepLink?.element.scrollIntoView({ behavior: 'instant' });

    syncMotion();
    const unsubscribe = usePortfolioStore.subscribe((state, previous) => {
      if (state.isPreloaderVisible === previous.isPreloaderVisible) return;
      if (state.isPreloaderVisible) lenisRef.current?.stop();
      else {
        // Late fonts shift the layout after the first jump; realign while the page is still locked.
        alignDeepLink();
        lenisRef.current?.start();
      }
    });
    motionPreference.addEventListener('change', syncMotion);
    gsap.ticker.add(tick);
    const trigger = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: () => sync(),
      onRefresh: refresh,
    });
    let lastViewportWidth = window.innerWidth;
    let lastViewportHeight = window.innerHeight;
    let refreshTimer: number | undefined;
    let ignoreInitialObserver = true;

    const layoutObserver = new ResizeObserver(() => {
      if (ignoreInitialObserver) {
        ignoreInitialObserver = false;
        return;
      }
      if (refreshTimer !== undefined) window.clearTimeout(refreshTimer);
      const viewportChanged =
        window.innerWidth !== lastViewportWidth || window.innerHeight !== lastViewportHeight;
      lastViewportWidth = window.innerWidth;
      lastViewportHeight = window.innerHeight;
      // Avoid synchronous ScrollTrigger.refresh() layout reads mid-animation when clicking projects;
      // defer content-only height adjustments until the 60fps camera/spring transition settles.
      refreshTimer = window.setTimeout(() => {
        refreshTimer = undefined;
        ScrollTrigger.refresh();
      }, viewportChanged ? 16 : 480);
    });
    layoutObserver.observe(main);
    windows.forEach((element) => layoutObserver.observe(element));
    anchors.forEach(({ element }) => layoutObserver.observe(element));
    if (header) layoutObserver.observe(header);
    alignDeepLink();
    refresh();

    return () => {
      if (refreshTimer !== undefined) window.clearTimeout(refreshTimer);
      endExit();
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
