import { useEffect, useRef, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { fmt, useI18n } from '../i18n';
import type { SceneConfig } from '../config/types';
import { cataractFilter, SEVERITY_PRESETS, type Severity } from '../config/simulation';
import { asset } from '../lib/asset';
import { foundCount, insightFor, seconds, totalMs } from '../lib/results';
import type { AnswerResult } from '../lib/useChallenge';
import { IntroBackdrop, LaunchButton } from './IntroScreen';
import { CheckIcon, InfoIcon, TimerIcon, TrophyIcon, XIcon } from './icons';

/** Moves focus to the screen's heading when it appears (for keyboard and screen-reader users). */
function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  return ref;
}

/* ---------- shared pieces ---------- */

/** Light page with the soft backdrop used on every screen. */
function LightPage({ children }: { children: ReactNode }) {
  return (
    <motion.div
      className="relative isolate flex min-h-dvh flex-col overflow-hidden px-5 py-5 text-navy sm:px-8 lg:h-dvh lg:min-h-[34rem] lg:px-12 lg:py-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
    >
      <IntroBackdrop />
      {children}
    </motion.div>
  );
}

function RoundBack({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-navy/10 bg-surface/70 text-navy transition-colors hover:bg-surface active:translate-y-px"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M19 12H5M11 6l-6 6 6 6" />
      </svg>
    </button>
  );
}

/** Light pill for secondary actions. */
function PillButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-11 rounded-full border border-navy/10 bg-surface/60 px-5 text-sm font-medium text-navy-soft transition-colors hover:bg-surface hover:text-navy"
    >
      {children}
    </button>
  );
}

/** Round score meter that fills to found / total. */
function ScoreRing({ found, total, size = 132 }: { found: number; total: number; size?: number }) {
  const reduce = useReducedMotion();
  const share = total ? found / total : 0;
  return (
    <span className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r="44" fill="none" stroke="rgb(19 38 58 / 0.08)" strokeWidth="7" />
        <motion.circle
          cx="50"
          cy="50"
          r="44"
          fill="none"
          stroke="var(--color-teal)"
          strokeWidth="7"
          strokeLinecap="round"
          // with a score of 0 the round cap would still draw a dot
          opacity={share > 0 ? 1 : 0}
          initial={{ pathLength: reduce ? share : 0 }}
          animate={{ pathLength: share }}
          transition={{ duration: 1, ease: 'easeOut', delay: 0.25 }}
        />
      </svg>
      <span className="tnum text-[2.1rem] leading-none font-semibold">
        {found}
        <span className="text-lg text-navy-soft">/{total}</span>
      </span>
    </span>
  );
}

/* ---------- results of one mode ---------- */

interface ResultProps {
  scene: SceneConfig;
  sceneIndex: number;
  sceneCount: number;
  answers: AnswerResult[];
  /** Cataract strength the mode was played at. */
  severity: Severity;
  allDone: boolean;
  onSummary: () => void;
  onReplay: () => void;
  onLearn: () => void;
  onBack: () => void;
}

export function ResultScreen(p: ResultProps) {
  const { m, L } = useI18n();
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const found = foundCount(p.answers);
  const total = p.answers.length;

  return (
    <LightPage>
      {/* top row: which mode on the left; Modes (back to the mode page) on the right */}
      <header className="flex shrink-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <p className="hidden min-h-11 min-w-0 items-center gap-2 rounded-full border border-navy/10 bg-surface/60 px-4 text-sm sm:flex">
            <span aria-hidden>{p.scene.icon}</span>
            <span className="truncate font-semibold">{L(p.scene.title)}</span>
            <span className="shrink-0 text-navy-soft">· {fmt(m.game.levelOf, { n: p.sceneIndex + 1, total: p.sceneCount })}</span>
          </p>
        </div>
        <LaunchButton label={m.game.backToMap} onLaunch={p.onBack} className="ml-auto w-32 shrink-0" />
      </header>

      <div className="mt-5 grid gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)] lg:gap-10">
        {/* left: score over the picture as it looked, the title and a short insight */}
        <section aria-labelledby="result-title" className="flex flex-col justify-center lg:min-h-0">
          <div className="relative mx-auto w-full overflow-hidden rounded-[2rem] shadow-[0_30px_70px_-30px_rgb(19_38_58/0.45)] lg:max-w-[calc((100dvh-20rem)*1.6)]">
            <div className="relative aspect-[4/3] sm:aspect-[16/10]">
              <img
                src={asset(p.scene.image)}
                alt=""
                className="absolute inset-0 h-full w-full scale-105 object-cover"
                style={{ filter: cataractFilter(SEVERITY_PRESETS[p.severity], 700) }}
              />
              <span className="absolute inset-0 bg-white/25" />
              <div className="absolute inset-0 flex items-center justify-center">
                <motion.div
                  className="glass flex items-center gap-4 rounded-[1.75rem] px-5 py-4 sm:gap-5 sm:px-6 sm:py-5"
                  initial={{ opacity: 0, y: 12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 22, delay: 0.1 }}
                >
                  <ScoreRing found={found} total={total} />
                  <span className="flex flex-col gap-2">
                    <span className="text-sm font-medium text-navy-soft">{fmt(m.result.score, { found, total })}</span>
                    <span className="flex flex-wrap gap-1.5 text-xs font-medium">
                      <span className="rounded-full bg-surface px-2.5 py-1 shadow-card">{m.severity[p.severity]}</span>
                      <span className="rounded-full bg-surface px-2.5 py-1 shadow-card">{m.result.cataract}</span>
                    </span>
                  </span>
                </motion.div>
              </div>
            </div>
          </div>

          <div className="mx-auto mt-5 w-full text-center lg:max-w-[calc((100dvh-20rem)*1.6)]">
            <h1 id="result-title" ref={headingRef} tabIndex={-1} className="text-[32px] leading-tight font-semibold tracking-tight outline-none">
              {m.result.title}
            </h1>
            <p className="mx-auto mt-1.5 max-w-xl text-sm text-navy-soft">{insightFor(p.answers, m)}</p>
          </div>
        </section>

        {/* right: each answer, then the other actions */}
        <section aria-labelledby="answers-title" className="flex flex-col justify-center lg:min-h-0">
          <h2 id="answers-title" className="text-sm font-medium text-navy-soft">
            {m.game.yourAnswers}
          </h2>
          <ol className="mt-3 flex flex-col gap-2 lg:min-h-0 lg:overflow-y-auto">
            {p.scene.questions.map((q, i) => {
              const a = p.answers[i];
              const tone = a?.completed ? 'ok' : a?.wrong ? 'wrong' : 'time';
              return (
                <motion.li
                  key={i}
                  className="flex items-center gap-3.5 rounded-2xl border border-white/70 bg-surface/70 px-4 py-3 shadow-card backdrop-blur-sm"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.15 + i * 0.07 }}
                >
                  <span
                    aria-hidden
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      tone === 'ok' ? 'bg-success/12 text-success' : tone === 'wrong' ? 'bg-coral/12 text-coral' : 'bg-warm/15 text-warm'
                    }`}
                  >
                    {tone === 'ok' ? <CheckIcon size={17} /> : tone === 'wrong' ? <XIcon size={16} /> : <TimerIcon size={16} />}
                  </span>
                  <span className="min-w-0 flex-1 text-sm leading-snug">
                    <span className="block text-xs text-navy-soft">{fmt(m.result.question, { n: i + 1 })}</span>
                    {L(q.prompt)}
                  </span>
                  <span
                    className={`tnum shrink-0 text-sm font-medium ${tone === 'ok' ? 'text-navy' : tone === 'wrong' ? 'text-coral' : 'text-warm'}`}
                  >
                    {!a ? '–' : a.completed ? fmt(m.result.seconds, { s: seconds(a.ms) }) : a.wrong ? m.result.wrong : m.result.timedOut}
                  </span>
                </motion.li>
              );
            })}
          </ol>

          <div className="mt-4 flex flex-wrap gap-2.5">
            {p.allDone && <PillButton onClick={p.onSummary}>{m.result.summary}</PillButton>}
            <PillButton onClick={p.onReplay}>{m.challenge.playAgain}</PillButton>
            <button
              type="button"
              onClick={p.onLearn}
              aria-label={m.game.whatAre}
              title={m.game.whatAre}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-navy/10 bg-surface/60 text-navy-soft transition-colors hover:bg-surface hover:text-navy"
            >
              <InfoIcon size={20} />
            </button>
          </div>
        </section>
      </div>
    </LightPage>
  );
}

/* ---------- results of all four modes ---------- */

interface SummaryProps {
  scenes: SceneConfig[];
  results: Record<string, AnswerResult[]>;
  onPlayAgain: () => void;
  onLearn: () => void;
  onBack: () => void;
}

export function SummaryScreen({ scenes, results, onPlayAgain, onLearn, onBack }: SummaryProps) {
  const { m, L } = useI18n();
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const allAnswers = scenes.flatMap((s) => results[s.id] ?? []);
  const found = foundCount(allAnswers);

  return (
    <LightPage>
      <header className="flex shrink-0 items-center justify-between gap-3">
        <RoundBack label={m.game.backToMap} onClick={onBack} />
        <LaunchButton label={m.summary.playAgain} onLaunch={onPlayAgain} className="w-36 shrink-0" />
      </header>

      <div className="mt-5 grid gap-8 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,1fr)] lg:items-center lg:gap-12">
        {/* left: badge, total score and a thank-you */}
        <section aria-labelledby="summary-title" className="flex flex-col items-center text-center">
          <motion.span
            aria-hidden
            className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold text-ink shadow-card"
            initial={{ scale: 0.4, rotate: -12, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 14, delay: 0.1 }}
          >
            <TrophyIcon size={28} />
          </motion.span>
          <p className="mt-3 text-sm font-medium text-gold-dark">{m.summary.badge}</p>
          <h1 id="summary-title" ref={headingRef} tabIndex={-1} className="mt-1 text-[32px] leading-tight font-semibold tracking-tight outline-none">
            {fmt(m.summary.title, { n: scenes.length })}
          </h1>
          <div className="mt-5">
            <ScoreRing found={found} total={allAnswers.length} size={150} />
          </div>
          <p className="mt-5 max-w-md text-sm text-navy-soft">{m.summary.text}</p>
        </section>

        {/* right: one row per mode, then Learn */}
        <section aria-labelledby="summary-answers" className="flex flex-col">
          <h2 id="summary-answers" className="text-sm font-medium text-navy-soft">
            {m.game.yourAnswers}
          </h2>
          <ul className="mt-3 flex flex-col gap-2">
            {scenes.map((s, i) => {
              const r = results[s.id];
              return (
                <motion.li
                  key={s.id}
                  className="flex items-center gap-3.5 rounded-2xl border border-white/70 bg-surface/70 p-2 pr-4 shadow-card backdrop-blur-sm"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.15 + i * 0.07 }}
                >
                  <img src={asset(s.image)} alt="" className="aspect-[16/10] w-20 shrink-0 rounded-xl object-cover" />
                  <span className="min-w-0 flex-1 text-sm font-medium">{L(s.title)}</span>
                  <span className="tnum shrink-0 text-sm font-semibold">{r ? `${foundCount(r)}/${r.length}` : '–'}</span>
                  <span className="tnum w-14 shrink-0 text-right text-xs text-navy-soft">
                    {r ? fmt(m.result.seconds, { s: seconds(totalMs(r)) }) : '–'}
                  </span>
                </motion.li>
              );
            })}
          </ul>
          <p className="mt-3 flex items-center justify-between rounded-2xl bg-teal-soft/80 px-4 py-3 text-sm">
            <span className="font-medium">{m.summary.total}</span>
            <span className="tnum font-semibold">
              {found}/{allAnswers.length} · <span className="font-normal text-navy-soft">{fmt(m.result.seconds, { s: seconds(totalMs(allAnswers)) })}</span>
            </span>
          </p>
          <div className="mt-4">
            <PillButton onClick={onLearn}>{m.cta.learn}</PillButton>
          </div>
        </section>
      </div>
    </LightPage>
  );
}
