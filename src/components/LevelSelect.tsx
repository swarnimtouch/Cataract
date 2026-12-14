import { useEffect, useRef } from 'react';
import { fmt, useI18n } from '../i18n';
import type { SceneConfig } from '../config/types';
import { asset } from '../lib/asset';
import { Button } from './ui';
import { Brand, SplitLayout } from './SplitLayout';
import { TiltCard } from './TiltCard';
import { ArrowRightIcon, CheckIcon, LockIcon, PlayIcon } from './icons';

interface Props {
  scenes: SceneConfig[];
  /** The level shown in the big picture. */
  selectedId: string;
  onSelect: (id: string) => void;
  /** Ids of the levels already cleared. */
  done: Set<string>;
  unlocked: (index: number) => boolean;
  onPlay: (id: string) => void;
  onLearn: () => void;
  onSummary: () => void;
}

/** Seconds per question as a short label: "10" or "10–15". */
function secondsLabel(scene: SceneConfig) {
  const t = scene.questions.map((q) => q.timeLimit);
  const lo = Math.min(...t);
  const hi = Math.max(...t);
  return lo === hi ? String(lo) : `${lo}–${hi}`;
}

/**
 * Start screen in the style of a game console menu: the chosen level fills the
 * dark side with its picture and details, and every level is listed on the
 * light panel beside it.
 */
export function LevelSelect({ scenes, selectedId, onSelect, done, unlocked, onPlay, onLearn, onSummary }: Props) {
  const { m, L } = useI18n();
  const g = m.game;
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);
  const index = Math.max(
    0,
    scenes.findIndex((s) => s.id === selectedId),
  );
  const scene = scenes[index];
  const open = unlocked(index);
  const isDone = done.has(scene.id);
  const allDone = done.size === scenes.length;

  // ↑ / ↓ choose a level, Enter plays it, L opens Learn (like a console menu).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('[role="dialog"]')) return;
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [role="radiogroup"]')) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const next = (index + (e.key === 'ArrowDown' ? 1 : -1) + scenes.length) % scenes.length;
        onSelect(scenes[next].id);
        tiles.current[next]?.focus();
      } else if (e.key === 'l' || e.key === 'L') {
        onLearn();
      } else if (e.key === 'Enter' && (t === document.body || t.id === 'main') && open) {
        onPlay(scene.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, scenes, onSelect, onLearn, onPlay, open, scene.id]);

  const eyebrow = isDone ? g.clearedTag : open ? g.upNext : g.lockedTag;

  return (
    <SplitLayout
      image={asset(scene.image)}
      imageKey={scene.id}
      panelLabel={m.scenes.heading}
      top={<Brand />}
      hero={
        <div key={scene.id} className="animate-[hero-in_.4s_ease-out]">
          <p className="eyebrow text-mint!">{fmt(eyebrow, { n: index + 1 })}</p>
          <h2 className="mt-2 text-5xl leading-none font-bold tracking-tight text-white sm:text-6xl">{L(scene.title)}</h2>
          {scene.blurb && <p className="mt-4 max-w-lg text-base leading-relaxed text-on-bg-soft sm:text-lg">{L(scene.blurb)}</p>}
          <ul className="mt-4 flex flex-wrap gap-2" aria-label={L(scene.title)}>
            {[fmt(g.tasks, { n: scene.questions.length }), fmt(g.perTask, { s: secondsLabel(scene) }), m.view.cataract].map((c) => (
              <li key={c} className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-sm font-semibold text-white">
                {c}
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap gap-3">
            {allDone && (
              <Button size="lg" onClick={onSummary}>
                {m.result.summary}
                <ArrowRightIcon size={20} />
              </Button>
            )}
            {open ? (
              <Button size="lg" variant={allDone ? 'secondary' : 'primary'} onClick={() => onPlay(scene.id)}>
                <PlayIcon size={18} />
                {isDone ? m.challenge.playAgain : g.playLevel}
              </Button>
            ) : (
              <p className="flex min-h-14 items-center gap-2.5 rounded-2xl border border-white/20 bg-white/10 px-6 text-lg font-semibold text-white/85">
                <LockIcon size={18} />
                {fmt(g.locked, { n: index })}
              </p>
            )}
            <Button size="lg" variant="secondary" onClick={onLearn}>
              {g.whatAre}
            </Button>
          </div>

          {/* journey progress */}
          <div className="mt-7 flex items-center gap-2.5 text-sm text-on-bg-soft">
            <span aria-hidden className="flex gap-1.5">
              {scenes.map((s) => (
                <span key={s.id} className={`h-1.5 w-8 rounded-full ${done.has(s.id) ? 'bg-accent' : 'bg-white/20'}`} />
              ))}
            </span>
            {fmt(m.challenge.progress, { done: done.size, total: scenes.length })}
          </div>
        </div>
      }
      panel={
        <>
          <div className="flex items-center justify-between">
            <h2 className="eyebrow">{g.levels}</h2>
            <span className="eyebrow tnum">
              {done.size} / {scenes.length}
            </span>
          </div>

          <ol className="mt-3 flex flex-col gap-2.5">
            {scenes.map((s, i) => {
              const sOpen = unlocked(i);
              const sDone = done.has(s.id);
              const selected = i === index;
              const title = L(s.title);
              return (
                <li key={s.id}>
                  <TiltCard
                    ref={(el) => {
                      tiles.current[i] = el;
                    }}
                    type="button"
                    maxTilt={5}
                    onClick={() => (selected && sOpen ? onPlay(s.id) : onSelect(s.id))}
                    onDoubleClick={() => sOpen && onPlay(s.id)}
                    aria-current={selected || undefined}
                    aria-label={`${fmt(g.levelFull, { n: i + 1 })}: ${title}${
                      !sOpen ? ` – ${fmt(g.locked, { n: i })}` : sDone ? ` – ${g.cleared}` : ''
                    }`}
                    className={`flex w-full items-center gap-4 rounded-2xl border p-2.5 text-left transition-colors ${
                      selected
                        ? 'border-teal bg-surface shadow-[0_0_0_4px_rgb(20_184_166/0.14),0_14px_30px_-16px_rgb(11_42_51/0.35)]'
                        : 'border-transparent hover:bg-surface'
                    }`}
                  >
                    <span className="block aspect-[16/10] w-24 shrink-0 xl:w-28 overflow-hidden rounded-xl bg-well" style={{ transform: 'translateZ(20px)' }}>
                      <img
                        src={asset(s.image)}
                        alt=""
                        decoding="async"
                        className={`h-full w-full object-cover ${sOpen ? '' : 'opacity-70 blur-[1.5px] grayscale'}`}
                      />
                    </span>
                    <span className="min-w-0 flex-1" style={{ transform: 'translateZ(12px)' }}>
                      <span className="eyebrow block">{fmt(g.levelFull, { n: i + 1 })}</span>
                      <span className={`block text-lg leading-snug font-bold ${sOpen ? 'text-navy' : 'text-navy-soft'}`}>{title}</span>
                    </span>
                    <span aria-hidden className="shrink-0 pr-1.5 text-sm font-bold">
                      {!sOpen ? (
                        <LockIcon size={18} className="text-navy-soft" />
                      ) : selected ? (
                        <span className="flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-on-accent">
                          <PlayIcon size={13} />
                          {sDone ? g.replay : g.play}
                        </span>
                      ) : sDone ? (
                        <span className="flex items-center gap-1 text-teal-dark">
                          <CheckIcon size={16} />
                          {g.cleared}
                        </span>
                      ) : (
                        <span className="text-teal-dark">{g.play}</span>
                      )}
                    </span>
                  </TiltCard>
                </li>
              );
            })}
          </ol>

        </>
      }
    />
  );
}
