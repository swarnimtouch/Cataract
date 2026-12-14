import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { animate, AnimatePresence, motion, useAnimationControls, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { scenes } from '../config/scenes';
import { TRANSITION_MS, type Severity } from '../config/simulation';
import { fmt, useI18n } from '../i18n';
import { track } from '../lib/analytics';
import { foundCount, seconds, totalMs } from '../lib/results';
import { isHit, useChallenge, type AnswerResult } from '../lib/useChallenge';
import { SceneViewer } from '../components/SceneViewer';
import type { ViewMode } from '../components/ViewControls';
import { SeverityPicker } from '../components/SeverityPicker';
import { LiquidToggle } from '../components/LiquidToggle';
import { ModeSelect } from '../components/ModeSelect';
import { BLUE, IntroBackdrop, IntroScreen, LaunchButton } from '../components/IntroScreen';
import { ResultScreen, SummaryScreen } from '../components/ResultScreens';
import { LiveRegion, Modal } from '../components/ui';
import { LearnSection } from '../components/LearnSection';
import { CheckIcon, EyeCloudyIcon, EyeIcon, TimerIcon, XIcon } from '../components/icons';

/** Tap targets count as hit within this multiple of their configured radius. */
const TAP_TOLERANCE = 1.35;

function clock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function HomePage() {
  const { m, L } = useI18n();
  const reduce = useReducedMotion();

  /* ---------- scene, view and severity ---------- */
  const [sceneId, setSceneId] = useState(scenes[0].id);
  const scene = scenes.find((s) => s.id === sceneId) ?? scenes[0];
  const ratio = scene.aspectRatio ?? 1.6;
  const [mode, setMode] = useState<ViewMode>('split');
  const [severity, setSeverity] = useState<Severity>('moderate');
  const position = useMotionValue(50);
  // the toggle's shared liquid: each button holds its view's share of the picture
  const cataractLevel = useTransform(position, (v) => 100 - v);
  const splitPos = useRef(50);
  const shake = useAnimationControls();
  const [learnOpen, setLearnOpen] = useState(false);
  const [screen, setScreen] = useState<'intro' | 'map' | 'play'>('intro');

  /* ---------- challenge (a series of questions, always in Cataract View) ---------- */
  const [results, setResults] = useState<Record<string, AnswerResult[]>>({});
  const [resultOpen, setResultOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [announce, setAnnounce] = useState('');
  const [miss, setMiss] = useState<{ x: number; y: number; key: number } | null>(null);
  /** The option picked wrongly on a choice question. */
  const [wrong, setWrong] = useState<string | null>(null);

  const onComplete = useCallback(
    (answers: AnswerResult[]) => {
      setResults((r) => ({ ...r, [scene.id]: answers }));
      track('challenge_completed', {
        scene: scene.id,
        questions: answers.length,
        found: foundCount(answers),
        time_ms: Math.round(totalMs(answers)),
      });
    },
    [scene],
  );
  const { state: ch, start, cancel, hit, miss: answerWrong, limitMs, question } = useChallenge(scene, onComplete);
  const challengeActive = ch.phase === 'countdown' || ch.phase === 'running' || ch.phase === 'feedback';
  const lastAnswer = ch.answers[ch.qIndex];
  const completed = useMemo(() => new Set(scenes.filter((s) => results[s.id]).map((s) => s.id)), [results]);
  const allDone = completed.size === scenes.length;
  const total = scene.questions.length;
  const sceneIndex = scenes.findIndex((s) => s.id === scene.id);
  // every mode is open: players pick any one they like
  const nextIndex = scenes.findIndex((s) => !completed.has(s.id));

  useEffect(() => {
    track('scene_viewed', { scene: scenes[0].id });
  }, []);

  // New question → clear per-question feedback.
  useEffect(() => {
    setMiss(null);
    setWrong(null);
  }, [ch.qIndex, ch.phase === 'countdown']);

  useEffect(() => {
    if (ch.phase === 'result') setResultOpen(true);
    if (ch.phase === 'countdown') setAnnounce(ch.count > 0 ? String(ch.count) : m.challenge.go);
    if (ch.phase === 'running' && question)
      setAnnounce(`${fmt(m.challenge.questionOf, { n: ch.qIndex + 1, total })}. ${L(question.prompt)}`);
    if (ch.phase === 'feedback' && lastAnswer && !lastAnswer.completed && !lastAnswer.wrong) setAnnounce(m.challenge.timeUp);
  }, [ch.phase, ch.count, ch.qIndex, m, L, question, total, lastAnswer]);

  // Move the split to match the view mode, or lock it to full Cataract View during a challenge.
  useEffect(() => {
    let target: number;
    if (challengeActive) target = 0;
    else if (mode === 'clear') target = 100;
    else if (mode === 'cataract') target = 0;
    else target = splitPos.current;
    if (Math.abs(position.get() - target) < 0.5) return;
    const controls = animate(position, target, { duration: reduce ? 0 : TRANSITION_MS / 1000, ease: 'easeInOut' });
    return () => controls.stop();
  }, [challengeActive, mode, reduce, position]);

  // Only phones scroll; on wide screens everything is already in view.
  const scrollToStage = () => {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  /** Set on the mode screen's Start: the game starts once the play screen shows the chosen mode. */
  const [pendingStart, setPendingStart] = useState(false);

  /** Choose a mode on the mode screen. */
  const pickLevel = (id: string) => {
    if (id === sceneId) return;
    setSceneId(id);
    setMiss(null);
  };

  const openLevel = (id: string) => {
    setResultOpen(false);
    if (id !== sceneId) {
      setSceneId(id);
      setMiss(null);
    }
    track('scene_viewed', { scene: id });
    setScreen('play');
    window.scrollTo({ top: 0 });
  };

  const backToMap = () => {
    cancel();
    setResultOpen(false);
    setSummaryOpen(false);
    // after clearing a level, the start screen shows the next one to play
    if (completed.has(sceneId) && nextIndex >= 0) setSceneId(scenes[nextIndex].id);
    setScreen('map');
    window.scrollTo({ top: 0 });
  };

  /* ---------- handlers ---------- */
  const onSliderChange = (v: number) => {
    position.stop();
    position.set(v);
    splitPos.current = v;
    if (mode !== 'split') setMode('split');
  };

  // tap a view to fill the picture with it; tap it again to go back to comparing
  const onToggle = (v: 'clear' | 'cataract') => {
    const next: ViewMode = v === mode ? 'split' : v;
    if (next === 'split') splitPos.current = 50;
    setMode(next);
    track('view_mode_toggled', { mode: next, scene: scene.id });
  };

  const onSeverity = (s: Severity) => {
    setSeverity(s);
    track('severity_changed', { severity: s, scene: scene.id });
  };

  const startRun = () => {
    setResultOpen(false);
    setSummaryOpen(false);
    // the game is played in Cataract View only: show it at once, without sliding over from the split
    position.stop();
    position.set(0);
    start();
    track('challenge_started', { scene: scene.id });
    scrollToStage();
  };

  const onSceneTap =
    question?.type === 'tap' && ch.phase === 'running'
      ? (pt: { x: number; y: number }) => {
          // a little extra tolerance around each target makes tapping easier
          if (isHit(pt, { ...question.target, radius: question.target.radius * TAP_TOLERANCE }, ratio)) {
            setMiss(null);
            hit();
            setAnnounce(m.challenge.found);
          } else {
            // one try only: a wrong tap ends the question
            setMiss({ ...pt, key: Date.now() });
            if (!reduce) shake.start({ x: [0, -10, 10, -6, 6, 0], transition: { duration: 0.4 } });
            answerWrong();
            setAnnounce(`${m.challenge.miss} ${m.challenge.itWasHere}`);
          }
        }
      : undefined;

  const onChoose = (id: string) => {
    if (question?.type !== 'choice' || ch.phase !== 'running') return;
    if (id === question.correctOptionId) {
      hit();
      setAnnounce(m.challenge.correct);
    } else {
      // one try only: a wrong answer ends the question
      setWrong(id);
      answerWrong();
      setAnnounce(m.challenge.wrongChoice);
    }
  };

  const closeResult = () => {
    setResultOpen(false);
    cancel();
  };

  const goLearn = (location: string) => {
    track('cta_clicked', { cta: 'learn', location });
    // the Learn window opens over the current screen, which stays as it is
    setLearnOpen(true);
  };

  const playAgain = () => {
    setSummaryOpen(false);
    setResults({});
    cancel();
    setSceneId(scenes[0].id);
    setScreen('map');
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    if (!pendingStart || screen !== 'play') return;
    setPendingStart(false);
    startRun();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingStart, screen]);

  /* ---------- timer ---------- */
  const remaining = ch.phase === 'running' || ch.phase === 'feedback' ? limitMs - ch.elapsed : limitMs;
  const lowTime = ch.phase === 'running' && remaining <= 3000;
  const timePct = Math.max(0, Math.min(100, (remaining / limitMs) * 100));
  const feedbackOk = ch.phase === 'feedback' && lastAnswer?.completed;
  const feedbackWrong = ch.phase === 'feedback' && !!lastAnswer?.wrong;
  const feedbackTimeout = ch.phase === 'feedback' && lastAnswer && !lastAnswer.completed && !lastAnswer.wrong;

  /* ---------- question card (light panel beside the picture) ---------- */
  const questionCard = challengeActive && question && (
    <section aria-labelledby="question-text">
      <p className="eyebrow text-teal-dark!">{fmt(m.challenge.questionOf, { n: ch.qIndex + 1, total })}</p>
      <motion.p
        key={ch.qIndex}
        id="question-text"
        className="mt-2 text-2xl leading-snug font-semibold text-navy"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.25 }}
      >
        {L(question.prompt)}
      </motion.p>

      {feedbackOk ? (
        <p className="mt-3 flex items-center gap-2 text-lg font-semibold text-success">
          <CheckIcon size={24} /> {question.type === 'tap' ? m.challenge.found : m.challenge.correct}
        </p>
      ) : feedbackWrong ? (
        <p className="mt-3 flex items-center gap-2 text-lg font-semibold text-coral">
          <XIcon size={22} /> {m.challenge.wrong}
        </p>
      ) : feedbackTimeout ? (
        <p className="mt-3 flex items-center gap-2 text-lg font-semibold text-warm">
          <TimerIcon size={22} /> {m.challenge.timeUp}
        </p>
      ) : question.type === 'tap' ? (
        <p className="mt-2 text-base text-navy-soft">{m.challenge.tapHint}</p>
      ) : null}

      {question.type === 'choice' && (
        <fieldset className="mt-4" disabled={ch.phase !== 'running'}>
          <legend className="sr-only">{m.challenge.chooseAnswer}</legend>
          <div className="grid grid-cols-2 gap-2.5">
            {question.options.map((o) => {
              const isWrong = wrong === o.id;
              const correctShown = ch.phase === 'feedback' && o.id === question.correctOptionId;
              return (
                <motion.button
                  key={`${ch.qIndex}-${o.id}`}
                  type="button"
                  onClick={() => onChoose(o.id)}
                  initial={{ x: 0 }}
                  animate={isWrong && !reduce ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
                  transition={{ duration: 0.4 }}
                  className={`min-h-14 rounded-xl border px-3 py-2 text-base leading-tight font-medium transition-colors disabled:cursor-not-allowed ${
                    correctShown
                      ? 'border-success bg-success text-white'
                      : isWrong
                        ? 'border-coral bg-coral/10 text-coral line-through'
                        : 'border-navy/12 bg-surface text-navy hover:border-teal hover:bg-teal-soft'
                  }`}
                >
                  {L(o.label)}
                </motion.button>
              );
            })}
          </div>
        </fieldset>
      )}
    </section>
  );

  /* ---------- answers so far (below the question card) ---------- */
  const answersList = challengeActive && ch.answers.length > 0 && (
    <section aria-labelledby="answers-so-far" className="mt-3 rounded-3xl border border-white/70 bg-surface/60 p-4 shadow-card backdrop-blur-sm">
      <h3 id="answers-so-far" className="text-xs font-medium text-navy-soft">
        {m.challenge.answersSoFar}
      </h3>
      <ol className="mt-2 flex flex-col gap-1.5">
        {ch.answers.map((a, i) => {
          const q = scene.questions[i];
          if (!q) return null;
          const tone = a.completed ? 'ok' : a.wrong ? 'wrong' : 'time';
          const correct = q.type === 'choice' ? q.options.find((o) => o.id === q.correctOptionId) : undefined;
          return (
            <motion.li
              key={i}
              className="flex items-start gap-2.5 rounded-xl bg-surface/80 px-3 py-2"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              <span
                aria-hidden
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                  tone === 'ok' ? 'bg-success/12 text-success' : tone === 'wrong' ? 'bg-coral/12 text-coral' : 'bg-warm/15 text-warm'
                }`}
              >
                {tone === 'ok' ? <CheckIcon size={14} /> : tone === 'wrong' ? <XIcon size={13} /> : <TimerIcon size={13} />}
              </span>
              <span className="min-w-0 flex-1 text-sm leading-snug">
                <span className="block text-navy">{L(q.prompt)}</span>
                <span className="mt-0.5 flex flex-wrap gap-x-2 text-xs">
                  <span className={`font-medium ${tone === 'ok' ? 'text-success' : tone === 'wrong' ? 'text-coral' : 'text-warm'}`}>
                    {a.completed ? fmt(m.result.seconds, { s: seconds(a.ms) }) : a.wrong ? m.result.wrong : m.result.timedOut}
                  </span>
                  {correct && <span className="text-navy-soft">{fmt(m.challenge.answerIs, { a: L(correct.label) })}</span>}
                </span>
              </span>
            </motion.li>
          );
        })}
      </ol>
    </section>
  );

  /* ---------- overlays on the picture ---------- */
  const overlays = (
    <>

      {/* 3-2-1 countdown */}
      <AnimatePresence>
        {ch.phase === 'countdown' && (
          <motion.div
            key={ch.count}
            aria-hidden
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.3 }}
            transition={{ duration: 0.3 }}
          >
            <span className="glass tnum flex h-28 w-28 items-center justify-center rounded-full text-5xl font-light text-navy sm:h-32 sm:w-32 sm:text-6xl">
              {ch.count > 0 ? ch.count : m.challenge.go}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* wrong tap marker */}
      <AnimatePresence>
        {miss && (ch.phase === 'running' || ch.phase === 'feedback') && (
          <motion.span
            key={miss.key}
            aria-hidden
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${miss.x}%`, top: `${miss.y}%` }}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: [0, 1, 1, 0], scale: 1 }}
            transition={{ duration: 1.4, times: [0, 0.15, 0.7, 1] }}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-white bg-coral text-white shadow-[0_0_0_5px_rgb(194_65_45/0.25)]">
              <XIcon size={24} />
            </span>
          </motion.span>
        )}
      </AnimatePresence>

      {/* answer feedback */}
      <AnimatePresence>
        {ch.phase === 'feedback' && question && question.type === 'tap' && (
          // tap questions: a thin ring sitting exactly on the target, sized to its real hit area,
          // with the label hanging just below it
          <motion.div
            key={`fb-${ch.qIndex}`}
            aria-hidden
            className="pointer-events-none absolute z-20 aspect-square min-w-7 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${question.target.x}%`, top: `${question.target.y}%`, width: `${question.target.radius * 2}%` }}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 20 }}
          >
            <span
              className={`absolute inset-0 rounded-full border-2 shadow-[0_0_0_2px_rgba(255,255,255,0.75)] ${
                feedbackOk ? 'border-success bg-success/15' : feedbackWrong ? 'border-success bg-surface/15' : 'border-warm bg-surface/15'
              }`}
            />
            {feedbackOk && (
              <span className="absolute top-1/2 left-1/2 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-success text-white">
                <CheckIcon size={15} />
              </span>
            )}
            <span
              className={`absolute top-full left-1/2 mt-1.5 -translate-x-1/2 rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap text-white ${
                feedbackOk || feedbackWrong ? 'bg-success' : 'bg-warm'
              }`}
            >
              {feedbackOk ? m.challenge.found : feedbackWrong ? m.challenge.itWasHere : m.challenge.timeUp}
            </span>
          </motion.div>
        )}
        {ch.phase === 'feedback' && question && question.type === 'choice' && (
          <motion.div
            key={`fb-${ch.qIndex}`}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-1/2 z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2"
            initial={{ opacity: 0, scale: 0.3 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 18 }}
          >
            {feedbackOk && (
              <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white bg-success text-white shadow-[0_0_0_4px_rgba(30,125,79,0.2)]">
                <CheckIcon size={26} />
              </span>
            )}
            <span
              className={`rounded-full px-3 py-1 text-base font-semibold whitespace-nowrap text-white ${
                feedbackOk ? 'bg-success' : feedbackWrong ? 'bg-coral' : 'bg-warm'
              }`}
            >
              {feedbackOk ? m.challenge.correct : feedbackWrong ? m.challenge.wrong : m.challenge.timeUp}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );

  const sceneResult = results[scene.id];

  /* which full screen is showing */
  const view: 'intro' | 'map' | 'play' | 'result' | 'summary' = summaryOpen ? 'summary' : resultOpen ? 'result' : screen;

  return (
    <div>
      <LiveRegion message={announce} />
      <h1 className="sr-only">{m.home.title}</h1>

      {/* one full screen at a time */}
      {view === 'intro' && (
        <IntroScreen
          scene={scenes[0]}
          onStart={() => {
            track('cta_clicked', { cta: 'start', location: 'intro' });
            setScreen('map');
            window.scrollTo({ top: 0 });
          }}
        />
      )}

      {view === 'map' && (
        <ModeSelect
          scenes={scenes}
          selectedId={sceneId}
          onSelect={pickLevel}
          severity={severity}
          onSeverity={onSeverity}
          results={results}
          onStart={() => {
            openLevel(sceneId);
            setPendingStart(true);
          }}
          onBack={() => {
            setScreen('intro');
            window.scrollTo({ top: 0 });
          }}
          onLearn={() => goLearn('map')}
          onSummary={() => setSummaryOpen(true)}
        />
      )}

      {view === 'play' && (
        <motion.div
          key="play"
          className="relative isolate flex min-h-dvh flex-col overflow-hidden px-5 py-5 text-navy sm:px-8 lg:h-dvh lg:min-h-[34rem] lg:px-12 lg:py-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35 }}
        >
          <IntroBackdrop />

          {/* top row: back + which mode on the left; Start, or the timer and Stop, on the right */}
          <header className="flex shrink-0 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={backToMap}
                aria-label={m.game.backToMap}
                title={m.game.backToMap}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-navy/10 bg-surface/70 text-navy transition-colors hover:bg-surface active:translate-y-px"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M19 12H5M11 6l-6 6 6 6" />
                </svg>
              </button>
              <p className="hidden min-h-11 min-w-0 items-center gap-2 rounded-full border border-navy/10 bg-surface/60 px-4 text-sm sm:flex">
                <span aria-hidden>{scene.icon}</span>
                <span className="truncate font-semibold">{L(scene.title)}</span>
                <span className="hidden shrink-0 text-navy-soft sm:inline">· {fmt(m.game.levelOf, { n: sceneIndex + 1, total: scenes.length })}</span>
              </p>
            </div>

            {challengeActive ? (
              <div className="flex shrink-0 items-center gap-2">
                <span
                  role="timer"
                  aria-label={m.challenge.timeLeft}
                  className={`tnum flex min-h-11 items-center gap-2 rounded-full bg-surface/80 px-4 text-lg font-semibold shadow-card transition-colors ${
                    lowTime ? 'text-warm' : 'text-navy'
                  }`}
                >
                  <TimerIcon size={20} />
                  {clock(remaining)}
                </span>
                <button
                  type="button"
                  onClick={cancel}
                  className="min-h-11 rounded-full border border-navy/10 bg-surface/60 px-4 text-sm font-medium text-navy-soft transition-colors hover:bg-surface hover:text-navy"
                >
                  {m.challenge.stop}
                </button>
              </div>
            ) : (
              <LaunchButton label={sceneResult ? m.challenge.playAgain : m.challenge.start} onLaunch={startRun} className="w-36 shrink-0" />
            )}
          </header>

          <div className="mt-4 grid gap-5 sm:mt-5 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(15rem,20rem)_minmax(0,1fr)] lg:gap-8">
            {/* left: the question while playing; otherwise the mode and its cataract strength */}
            <aside className="order-2 flex flex-col lg:order-1 lg:min-h-0 lg:overflow-y-auto">
              <div className="lg:my-auto">
              <div className="rounded-3xl border border-white/70 bg-surface/70 p-5 shadow-card backdrop-blur-sm">
                {questionCard || (
                  <>
                    <p className="eyebrow">{fmt(m.game.levelOf, { n: sceneIndex + 1, total: scenes.length })}</p>
                    <h2 className="mt-1 text-2xl leading-tight font-semibold tracking-tight">{L(scene.title)}</h2>
                    {sceneResult && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-teal-dark">
                        <CheckIcon size={14} />
                        {fmt(m.result.score, { found: foundCount(sceneResult), total: sceneResult.length })}
                      </p>
                    )}
                    <h3 id="play-strength" className="mt-5 text-sm font-medium text-navy-soft">
                      {m.modes.step2}
                    </h3>
                    <div className="mt-2.5">
                      <SeverityPicker severity={severity} onChange={onSeverity} labelledBy="play-strength" />
                    </div>
                  </>
                )}
              </div>
              {answersList}
              </div>
            </aside>

            {/* right: time left, progress, and the picture */}
            <section className="order-1 flex flex-col lg:order-2 lg:min-h-0">
              <div className="flex h-6 shrink-0 items-center gap-4" aria-hidden={!challengeActive}>
                {challengeActive && (
                  <>
                    {/* time left */}
                    <span aria-hidden className="h-1.5 flex-1 overflow-hidden rounded-full bg-navy/10">
                      <span
                        className={`block h-full rounded-full transition-[width] duration-200 ease-linear ${lowTime ? 'bg-warm' : 'bg-accent'}`}
                        style={{ width: `${ch.phase === 'countdown' ? 100 : timePct}%` }}
                      />
                    </span>
                    {/* one dot per question */}
                    <ol className="flex items-center gap-2" aria-label={fmt(m.challenge.questionOf, { n: ch.qIndex + 1, total })}>
                      {scene.questions.map((_, i) => {
                        const a = ch.answers[i];
                        const current = !a && i === ch.qIndex;
                        return (
                          <li
                            key={i}
                            className={`h-2.5 w-2.5 rounded-full transition-colors ${
                              a
                                ? a.completed
                                  ? 'bg-success'
                                  : a.wrong
                                    ? 'bg-coral'
                                    : 'bg-warm'
                                : current
                                  ? 'bg-accent shadow-[0_0_0_4px_rgb(45_212_191/0.25)]'
                                  : 'bg-navy/15'
                            }`}
                          >
                            <span className="sr-only">
                              {fmt(m.challenge.questionOf, { n: i + 1, total })}:{' '}
                              {a ? (a.completed ? m.challenge.found : a.wrong ? m.challenge.wrong : m.challenge.timeUp) : current ? m.challenge.now : m.challenge.upcoming}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  </>
                )}
              </div>

              <div className="mt-2 flex justify-center lg:min-h-0 lg:flex-1 lg:items-center lg:[container-type:size]">
                <div className="relative w-full lg:w-[min(100cqw,calc(100cqh*var(--r)))]" style={{ '--r': ratio } as CSSProperties}>
                  <div className="overflow-hidden rounded-[2rem] shadow-[0_30px_70px_-30px_rgb(19_38_58/0.45)]">
                    <SceneViewer
                      scene={scene}
                      position={position}
                      severity={severity}
                      sliderEnabled={!challengeActive}
                      onSliderChange={onSliderChange}
                      onSceneTap={onSceneTap}
                      overlays={overlays}
                      shakeControls={shake}
                      sceneLabel={L(scene.title)}
                      labelsAt="top"
                    />
                  </div>
                  {/* Clear / Cataract toggle on the picture's bottom edge (hidden while playing) */}
                  {!challengeActive && (
                    <div className="relative z-20 mx-auto mt-3 w-full max-w-[19rem] sm:absolute sm:bottom-4 sm:left-1/2 sm:mt-0 sm:w-[min(19rem,calc(100%-1.5rem))] sm:-translate-x-1/2">
                      <LiquidToggle
                        label={m.view.label}
                        liquid={BLUE}
                        value={mode === 'split' ? null : mode}
                        onChange={onToggle}
                        options={[
                          { value: 'clear', label: m.view.clear, icon: <EyeIcon size={15} />, level: position, from: 'right' },
                          { value: 'cataract', label: m.view.cataract, icon: <EyeCloudyIcon size={15} />, level: cataractLevel, from: 'left' },
                        ]}
                      />
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        </motion.div>
      )}

      {view === 'result' && (
        <ResultScreen
          key="result"
          scene={scene}
          sceneIndex={sceneIndex}
          sceneCount={scenes.length}
          answers={results[scene.id] ?? ch.answers}
          severity={severity}
          allDone={allDone}
          onSummary={() => {
            closeResult();
            setSummaryOpen(true);
          }}
          onReplay={startRun}
          onLearn={() => goLearn('result')}
          onBack={backToMap}
        />
      )}

      {view === 'summary' && (
        <SummaryScreen
          key="summary"
          scenes={scenes}
          results={results}
          onPlayAgain={playAgain}
          onLearn={() => goLearn('summary')}
          onBack={backToMap}
        />
      )}

      <Modal open={learnOpen} onClose={() => setLearnOpen(false)} labelledBy="learn-title" wide>
        <LearnSection onClose={() => setLearnOpen(false)} />
      </Modal>
    </div>
  );
}
