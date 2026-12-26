import { PROFILE } from './data/profile';
import { StageCanvas } from './scene/StageCanvas';

export default function App() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-[var(--surface)] text-[var(--ink-primary)]">
      <header className="pointer-events-none fixed inset-x-0 top-0 z-10 flex items-center justify-between px-6 py-5 sm:px-10">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="inline-block h-3.5 w-3.5 rounded-sm bg-[var(--lego-yellow)] ring-2 ring-[var(--ink-primary)]/15"
          />
          <span
            className="text-lg font-extrabold tracking-tight text-[var(--ink-primary)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {PROFILE.brand}
          </span>
        </div>
        <span
          className="text-xs font-medium text-[var(--ink-secondary)]"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          STAGE 01 • HELLO BRICK
        </span>
      </header>

      <section className="flex h-[70vh] w-full max-w-3xl flex-col items-center justify-center px-6">
        <div className="h-full w-full">
          <StageCanvas />
        </div>
        <h1
          className="mt-4 text-center text-3xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-4xl"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {PROFILE.brand}
        </h1>
        <p className="mt-1.5 text-center text-sm text-[var(--ink-secondary)]">
          {PROFILE.hero.subtitle}
        </p>
      </section>
    </main>
  );
}
