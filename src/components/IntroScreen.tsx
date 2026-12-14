import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { animate, motion, useAnimationControls, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import type { SceneConfig } from '../config/types';
import { TRANSITION_MS } from '../config/simulation';
import { useI18n } from '../i18n';
import { track } from '../lib/analytics';
import { SceneViewer } from './SceneViewer';
import { LiquidToggle } from './LiquidToggle';
import { ArrowRightIcon, EyeCloudyIcon, EyeIcon } from './icons';

interface Props {
  scene: SceneConfig;
  onStart: () => void;
}

type Mode = 'split' | 'clear' | 'cataract';

/** The one blue liquid shared by both view buttons. */
export const BLUE = { surface: '#60a5fa', depth: '#1d4ed8', ink: '#0b2a6b', opacity: 0.45 };

/** Time the Start button's launch animation runs before the game opens. */
const LAUNCH_MS = 750;

/**
 * Start button: on click a fill sweeps across it to the right, the label and
 * arrow race off the right edge, and then the game opens.
 */
export function LaunchButton({ label, onLaunch, className = 'w-32' }: { label: string; onLaunch: () => void; className?: string }) {
  const reduce = useReducedMotion();
  const [going, setGoing] = useState(false);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const go = () => {
    if (going) return;
    if (reduce) return onLaunch();
    setGoing(true);
    timer.current = window.setTimeout(onLaunch, LAUNCH_MS);
  };

  const ease = [0.7, 0, 0.3, 1] as const;

  return (
    <motion.button
      type="button"
      onClick={go}
      aria-busy={going || undefined}
      whileHover={going ? undefined : { scale: 1.04 }}
      whileTap={going ? undefined : { scale: 0.96 }}
      className={`relative isolate inline-flex min-h-10 items-center justify-center overflow-hidden rounded-full bg-accent px-5 text-sm font-semibold text-on-accent shadow-[0_10px_22px_-10px_rgb(15_118_110/0.7)] ${className}`}
    >
      {/* sweep: a darker fill runs left → right, led by a bright edge */}
      <motion.span
        aria-hidden
        className="absolute inset-y-0 left-0 -z-10 bg-teal-deep"
        initial={{ width: '0%' }}
        animate={{ width: going ? '100%' : '0%' }}
        transition={{ duration: LAUNCH_MS / 1000 - 0.15, ease }}
      >
        <span className="absolute inset-y-0 -right-2 w-4 rounded-full bg-mint/90 blur-sm" />
      </motion.span>

      {/* speed streaks */}
      {going &&
        [28, 50, 72].map((top, i) => (
          <motion.span
            key={top}
            aria-hidden
            className="absolute left-0 h-0.5 w-6 rounded-full bg-white/70"
            style={{ top: `${top}%` }}
            initial={{ x: -24, opacity: 0 }}
            animate={{ x: 150, opacity: [0, 1, 0] }}
            transition={{ duration: 0.45, delay: 0.08 * i, ease: 'easeOut' }}
          />
        ))}

      <motion.span
        className="flex items-center gap-2.5"
        animate={going ? { x: 90, opacity: 0, color: '#ffffff' } : { x: 0, opacity: 1 }}
        transition={going ? { duration: 0.5, delay: 0.2, ease: [0.6, 0, 0.9, 0.4] } : { duration: 0.2 }}
      >
        {label}
        <motion.span
          className="flex"
          animate={going ? { x: [0, -4, 40] } : reduce ? undefined : { x: [0, 4, 0] }}
          transition={going ? { duration: 0.45, times: [0, 0.3, 1] } : { duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ArrowRightIcon size={16} />
        </motion.span>
      </motion.span>
    </motion.button>
  );
}

/**
 * Soft, light backdrop: a mint → sky → cream wash, slowly drifting colour
 * glows, faint iris rings behind the title, and a fine dot grid.
 */
export function IntroBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(160deg,#ecfbf8_0%,#eef4ff_55%,#fdf7ec_100%)]" />

      {/* drifting colour glows */}
      <div className="intro-blob absolute -top-[18%] -left-[12%] h-[60vmax] w-[60vmax] rounded-full bg-[radial-gradient(circle,rgb(45_212_191/0.35),transparent_65%)]" />
      <div className="intro-blob intro-blob-2 absolute top-[10%] -right-[18%] h-[55vmax] w-[55vmax] rounded-full bg-[radial-gradient(circle,rgb(96_165_250/0.3),transparent_65%)]" />
      <div className="intro-blob intro-blob-3 absolute -bottom-[25%] left-[20%] h-[50vmax] w-[50vmax] rounded-full bg-[radial-gradient(circle,rgb(242_182_49/0.18),transparent_65%)]" />

      {/* iris rings centred on the title */}
      <div className="absolute top-[3.2rem] left-1/2 -translate-x-1/2 -translate-y-1/2">
        {[22, 38, 56, 78].map((r, i) => (
          <span
            key={r}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-teal/20"
            style={{ width: `${r}rem`, height: `${r}rem`, opacity: 1 - i * 0.2 }}
          />
        ))}
      </div>

      {/* fine dot grid, fading out towards the bottom */}
      <div className="absolute inset-0 bg-[radial-gradient(rgb(19_38_58/0.09)_1px,transparent_1.2px)] [background-size:22px_22px] [mask-image:linear-gradient(180deg,#000_0%,transparent_75%)]" />
    </div>
  );
}

/**
 * First screen: title, a short line, and a picture split between Clear Vision
 * and Cataract View, with the view toggle on its bottom edge. Start sits
 * top right.
 */
export function IntroScreen({ scene, onStart }: Props) {
  const { m, L } = useI18n();
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>('split');
  const position = useMotionValue(50);
  const shake = useAnimationControls();
  const ratio = scene.aspectRatio ?? 1.6;

  // one liquid split between the buttons: each holds its view's share of the picture,
  // so whatever leaves one button flows into the other
  const cataractLevel = useTransform(position, (v) => 100 - v);

  /** Where the divider was last left when comparing both views. */
  const splitPos = useRef(50);

  useEffect(() => {
    const target = mode === 'clear' ? 100 : mode === 'cataract' ? 0 : splitPos.current;
    if (Math.abs(position.get() - target) < 0.5) return;
    const controls = animate(position, target, { duration: reduce ? 0 : TRANSITION_MS / 1000, ease: 'easeInOut' });
    return () => controls.stop();
  }, [mode, reduce, position]);

  // tap a view to fill the picture with it; tap it again to go back to the split
  const onToggle = (v: 'clear' | 'cataract') => {
    const next = v === mode ? 'split' : v;
    if (next === 'split') splitPos.current = 50;
    setMode(next);
    track('view_mode_toggled', { mode: next, scene: scene.id, location: 'intro' });
  };

  // drag the divider (or use the arrow keys on it) to set any mix of the two views;
  // pushing it all the way to one side fills that view's button
  const onSlide = (v: number) => {
    position.stop();
    position.set(v);
    splitPos.current = v;
    const next: Mode = v >= 99 ? 'clear' : v <= 1 ? 'cataract' : 'split';
    if (next !== mode) setMode(next);
  };

  return (
    <motion.div
      className="relative isolate flex min-h-dvh flex-col overflow-hidden px-5 py-5 text-navy sm:px-8 lg:h-dvh lg:min-h-[32rem] lg:px-12 lg:py-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
    >
      <IntroBackdrop />
      {/* top row: heading centred, Start on the right */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 sm:grid sm:grid-cols-[1fr_auto_1fr]">
        <span aria-hidden className="hidden sm:block" />
        <div className="text-left sm:text-center">
          <h2 className="flex items-center gap-3 text-[32px] leading-tight font-bold tracking-tight text-navy sm:justify-center">
            <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-on-accent shadow-card">
              <EyeIcon size={26} strokeWidth={2.4} />
            </span>
            {m.intro.title}
          </h2>
          <p className="mt-1 text-[12px] font-semibold tracking-wide text-navy-soft">{m.intro.subtitle}</p>
        </div>
        <div className="flex w-full justify-end sm:block sm:w-auto sm:justify-self-end">
          <LaunchButton label={m.intro.start} onLaunch={onStart} />
        </div>
      </header>

      {/* the frame fills all the space left below the top row */}
      <div className="flex flex-1 items-center justify-center pt-4 lg:min-h-0 lg:[container-type:size]">
        <section
          aria-label={m.view.label}
          className="relative w-full lg:w-[min(100cqw,calc(100cqh*var(--r)))]"
          style={{ '--r': ratio } as CSSProperties}
        >
          <div className="overflow-hidden rounded-[2rem] shadow-[0_30px_70px_-30px_rgb(19_38_58/0.45)]">
            <SceneViewer
              scene={scene}
              position={position}
              severity="moderate"
              sliderEnabled
              onSliderChange={onSlide}
              shakeControls={shake}
              sceneLabel={L(scene.title)}
              labelsAt="top"
            />
          </div>

          <div className="absolute bottom-3 left-1/2 z-20 w-[min(19rem,calc(100%-1.5rem))] -translate-x-1/2 sm:bottom-4">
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
        </section>
      </div>

    </motion.div>
  );
}
