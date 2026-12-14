import { useEffect, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { motion, useAnimationControls, useMotionValue } from 'framer-motion';
import type { SceneConfig } from '../config/types';
import type { Severity } from '../config/simulation';
import { SeverityPicker } from './SeverityPicker';
import { useI18n } from '../i18n';
import { asset } from '../lib/asset';
import { foundCount } from '../lib/results';
import type { AnswerResult } from '../lib/useChallenge';
import { SceneViewer } from './SceneViewer';
import { IntroBackdrop, LaunchButton } from './IntroScreen';
import { Button } from './ui';
import { ArrowRightIcon, CheckIcon, InfoIcon } from './icons';

interface Props {
  scenes: SceneConfig[];
  selectedId: string;
  onSelect: (id: string) => void;
  severity: Severity;
  onSeverity: (s: Severity) => void;
  results: Record<string, AnswerResult[]>;
  onStart: () => void;
  onBack: () => void;
  onLearn: () => void;
  onSummary: () => void;
}

/** Split a list into rows of n. */
function chunk<T>(items: T[], n: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += n) rows.push(items.slice(i, i + n));
  return rows;
}

/** True while the media query matches. */
function useMediaQuery(query: string) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

/** Arrow keys move the choice inside a radio group, as in a native one. */
function arrowNav<T>(e: KeyboardEvent<HTMLElement>, items: T[], current: number, pick: (v: T) => void, keyOf: (v: T) => string) {
  const forward = e.key === 'ArrowRight' || e.key === 'ArrowDown';
  const back = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
  if (!forward && !back) return;
  e.preventDefault();
  const next = items[(current + (forward ? 1 : -1) + items.length) % items.length];
  pick(next);
  const group = e.currentTarget.closest('[role="radiogroup"]');
  window.requestAnimationFrame(() => group?.querySelector<HTMLElement>(`[data-key="${keyOf(next)}"]`)?.focus());
}

/**
 * Second screen: pick any mode (scene), pick how strong the cataract is, see a
 * live preview, then Start.
 */
export function ModeSelect({ scenes, selectedId, onSelect, severity, onSeverity, results, onStart, onBack, onLearn, onSummary }: Props) {
  const { m, L } = useI18n();
  const g = m.game;
  const index = Math.max(
    0,
    scenes.findIndex((s) => s.id === selectedId),
  );
  const scene = scenes[index];
  const ratio = scene.aspectRatio ?? 1.6;
  const allDone = scenes.every((s) => results[s.id]);

  // live preview: clear on the left, the chosen cataract on the right
  const position = useMotionValue(50);
  const shake = useAnimationControls();

  // four modes on one thread, or two threads of two on narrow phones
  const perRow = useMediaQuery('(min-width: 640px)') ? 4 : 2;

  return (
    <motion.div
      className="relative isolate flex min-h-dvh flex-col overflow-hidden px-5 py-5 text-navy sm:px-8 lg:h-dvh lg:min-h-[36rem] lg:px-12 lg:py-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
    >
      <IntroBackdrop />

      {/* top row: back + learn on the left, title in the middle, Start on the right */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-3 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:gap-3">
        <div className="flex items-center gap-1.5 justify-self-start sm:gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label={m.modes.back}
            title={m.modes.back}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-navy/10 bg-surface/70 text-navy transition-colors hover:bg-surface active:translate-y-px"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onLearn}
            aria-label={g.whatAre}
            title={g.whatAre}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-navy/10 bg-surface/60 text-navy-soft transition-colors hover:bg-surface hover:text-navy"
          >
            <InfoIcon size={20} />
          </button>
        </div>
        <div className="order-last w-full text-center sm:order-none sm:w-auto">
          <h2 className="text-[32px] leading-tight font-semibold tracking-tight">{m.modes.title}</h2>
          <p className="mt-1 text-[12px] text-navy-soft">{m.modes.subtitle}</p>
        </div>
        <div className="justify-self-end">
          <LaunchButton label={m.modes.start} onLaunch={onStart} className="w-[6.5rem] sm:w-32" />
        </div>
      </header>

      {/* step 1: the modes, hanging from a thread like photos on a string */}
      <section aria-labelledby="step-modes" className="mt-5 shrink-0">
        <h3 id="step-modes" className="text-sm font-medium text-navy-soft">
          <span className="mr-1.5 text-teal-dark">1</span>
          {m.modes.step1}
        </h3>
        {/* one thread of four on wide screens, two threads of two on phones */}
        <div role="radiogroup" aria-labelledby="step-modes" className="flex flex-col gap-2">
          {chunk(scenes, perRow).map((row, r) => (
            <div key={r} className="relative grid gap-x-4 pt-1 pb-3 sm:gap-x-6" style={{ gridTemplateColumns: `repeat(${perRow}, minmax(0, 1fr))` }}>
              {/* the thread: a gentle sag across the row */}
              <svg aria-hidden className="pointer-events-none absolute inset-x-0 top-1 h-12 w-full overflow-visible" viewBox="0 0 100 40" preserveAspectRatio="none">
                <path d="M0 6 Q50 42 100 6" fill="none" stroke="rgb(19 38 58 / 0.35)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              </svg>
              {row.map((s, j) => {
                const i = r * perRow + j;
                const selected = s.id === scene.id;
                const played = results[s.id];
                // where this card's peg meets the thread (same curve as the path above)
                const t = (j + 0.5) / perRow;
                const sag = (6 + 72 * t * (1 - t)) / 40; // 0–1 of the thread's height
                const tilt = [-2.5, 1.8, -1.4, 2.4][i % 4];
                return (
                  <div key={s.id} className="flex justify-center" style={{ paddingTop: `calc(0.25rem + 3rem * ${sag} - 7px)` }}>
                    <div
                      className={`hang-swing relative w-full origin-top lg:max-w-[calc(22dvh*1.6)] ${selected ? 'is-picked' : ''}`}
                      style={{ '--tilt': `${tilt}deg`, animationDelay: `${-i * 0.9}s` } as CSSProperties}
                    >
                      {/* clothes peg */}
                      <span
                        aria-hidden
                        className={`absolute -top-0.5 left-1/2 z-10 h-5 w-2.5 -translate-x-1/2 rounded-[3px] shadow-sm ${selected ? 'bg-teal' : 'bg-[#c9a47a]'}`}
                      />
                      <button
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        data-key={s.id}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => onSelect(s.id)}
                        onKeyDown={(e) => arrowNav(e, scenes, index, (v) => onSelect(v.id), (v) => v.id)}
                        className={`relative mt-2.5 block aspect-[16/10] w-full overflow-hidden rounded-xl bg-well text-left transition-[box-shadow] duration-300 ${
                          selected
                            ? 'shadow-[0_0_0_2.5px_var(--color-teal),0_22px_40px_-18px_rgb(15_118_110/0.6)]'
                            : 'shadow-[0_14px_28px_-16px_rgb(19_38_58/0.5)] hover:shadow-[0_18px_34px_-16px_rgb(19_38_58/0.55)]'
                        }`}
                      >
                        <img src={asset(s.image)} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                        {/* name inside the picture, on a soft dark fade */}
                        <span className="absolute inset-x-0 bottom-0 flex items-end gap-1.5 bg-[linear-gradient(0deg,rgb(7_26_30/0.82),rgb(7_26_30/0.4)_60%,transparent)] px-2 pt-6 pb-1.5 text-white sm:px-2.5 sm:pb-2">
                          <span aria-hidden className="text-sm">
                            {s.icon}
                          </span>
                          <span className={`min-w-0 text-xs leading-tight sm:text-sm ${selected ? 'font-semibold' : 'font-medium'}`}>{L(s.title)}</span>
                          {played && (
                            <span className="ml-auto flex shrink-0 items-center gap-0.5 text-xs text-mint">
                              <CheckIcon size={11} />
                              {foundCount(played)}/{played.length}
                            </span>
                          )}
                        </span>
                        {selected && (
                          <motion.span
                            layoutId="mode-check"
                            className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-on-accent shadow-card"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          >
                            <CheckIcon size={14} />
                          </motion.span>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      {/* step 2: strength options on the left, the preview on the right */}
      <section aria-labelledby="step-vision" className="mt-4 grid flex-1 gap-5 lg:min-h-0 lg:grid-cols-[minmax(10rem,13rem)_minmax(0,1fr)] lg:gap-8">
        <div className="flex flex-col">
          <h3 id="step-vision" className="text-sm font-medium text-navy-soft">
            <span className="mr-1.5 text-teal-dark">2</span>
            {m.modes.step2}
          </h3>
          <div className="mt-3">
            <SeverityPicker severity={severity} onChange={onSeverity} labelledBy="step-vision" />
          </div>
        </div>

        <div className="flex items-center justify-center lg:min-h-0 lg:[container-type:size]">
          <div className="w-full lg:w-[min(100cqw,calc(100cqh*var(--r)))]" style={{ '--r': ratio } as CSSProperties}>
            <SceneViewer
              scene={scene}
              position={position}
              severity={severity}
              sliderEnabled
              onSliderChange={(v) => position.set(v)}
              shakeControls={shake}
              sceneLabel={L(scene.title)}
            />
          </div>
        </div>
      </section>

      {/* once every mode is played: the results */}
      {allDone && (
        <footer className="mt-4 flex shrink-0 justify-end">
          <Button variant="ghost" onClick={onSummary} className="font-medium">
            {m.result.summary}
            <ArrowRightIcon size={18} />
          </Button>
        </footer>
      )}
    </motion.div>
  );
}
