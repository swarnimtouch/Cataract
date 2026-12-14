import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import {
  motion,
  useMotionValueEvent,
  useTransform,
  useAnimationControls,
  type MotionValue,
} from 'framer-motion';
import type { SceneConfig } from '../config/types';
import { cataractFilter, SEVERITY_PRESETS, TRANSITION_MS, type Severity } from '../config/simulation';
import { asset } from '../lib/asset';
import { fmt, useI18n } from '../i18n';

interface Props {
  scene: SceneConfig;
  /** 0–100: how much of the image (from the left) shows Clear Vision. */
  position: MotionValue<number>;
  severity: Severity;
  /** Show the draggable compare handle. */
  sliderEnabled: boolean;
  onSliderChange: (value: number) => void;
  /** Called with the tap position (in %) when a tap challenge is running. */
  onSceneTap?: (pt: { x: number; y: number }) => void;
  /** Elements placed on top of the image (label, timer, markers…). */
  overlays?: ReactNode;
  shakeControls: ReturnType<typeof useAnimationControls>;
  sceneLabel: string;
  /** Where the Clear / Cataract side labels sit while comparing. */
  labelsAt?: 'top' | 'bottom';
}

export function SceneViewer({
  scene,
  position,
  severity,
  sliderEnabled,
  onSliderChange,
  onSceneTap,
  overlays,
  shakeControls,
  sceneLabel,
  labelsAt = 'bottom',
}: Props) {
  const { m, L } = useI18n();
  const frameRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1000);
  const [sliderValue, setSliderValue] = useState(() => Math.round(position.get()));
  const ratio = scene.aspectRatio ?? 1.6;
  const preset = SEVERITY_PRESETS[severity];
  const src = asset(scene.image);

  // Track the displayed width so the blur looks the same on a phone and a kiosk.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useMotionValueEvent(position, 'change', (v) => setSliderValue(Math.round(v)));

  const clipPath = useTransform(position, (v) => `inset(0 0 0 ${v}%)`);
  const lineLeft = useTransform(position, (v) => `${v}%`);
  const handleLeft = useTransform(position, (v) => `clamp(30px, ${v}%, calc(100% - 30px))`);
  const clearLabelOpacity = useTransform(position, [8, 22], [0, 1]);
  const cataractLabelOpacity = useTransform(position, [78, 92], [1, 0]);

  const transition = `filter ${TRANSITION_MS}ms ease, opacity ${TRANSITION_MS}ms ease, width ${TRANSITION_MS}ms ease`;

  /* ----- slider drag & keyboard ----- */
  const dragging = useRef(false);
  const pctFromEvent = (clientX: number) => {
    const rect = frameRef.current!.getBoundingClientRect();
    return Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
  };
  const onHandleDown = (e: PointerEvent<HTMLElement>) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    onSliderChange(pctFromEvent(e.clientX));
    e.stopPropagation();
  };
  const onHandleMove = (e: PointerEvent<HTMLElement>) => {
    if (dragging.current) onSliderChange(pctFromEvent(e.clientX));
  };
  const onHandleUp = (e: PointerEvent<HTMLElement>) => {
    dragging.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };
  const onHandleKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const v = position.get();
    const map: Record<string, number> = {
      ArrowLeft: v - 5,
      ArrowDown: v - 5,
      ArrowRight: v + 5,
      ArrowUp: v + 5,
      PageDown: v - 20,
      PageUp: v + 20,
      Home: 0,
      End: 100,
    };
    if (e.key in map) {
      e.preventDefault();
      onSliderChange(Math.min(100, Math.max(0, map[e.key])));
    }
  };

  const onFrameClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!onSceneTap) return;
    const rect = frameRef.current!.getBoundingClientRect();
    onSceneTap({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  return (
    <div className="relative">
      <motion.div
        ref={frameRef}
        animate={shakeControls}
        className={`relative w-full touch-manipulation overflow-hidden rounded-2xl bg-well shadow-[0_24px_60px_-24px_rgb(0_0_0/0.7)] ring-1 ring-white/10 select-none ${
          onSceneTap ? 'cursor-crosshair' : ''
        }`}
        style={{ aspectRatio: String(ratio) }}
        onClick={onFrameClick}
        role="group"
        aria-label={fmt(m.viewer.sceneRegion, { scene: sceneLabel })}
      >
        {/* Clear Vision layer */}
        <img
          src={src}
          alt={L(scene.alt)}
          className="absolute inset-0 h-full w-full object-cover"
          draggable={false}
          decoding="async"
        />

        {/* Cataract View layer – same image with real-time filters, clipped to the right of the handle */}
        <motion.div className="pointer-events-none absolute inset-0" style={{ clipPath, WebkitClipPath: clipPath }} aria-hidden>
          <img
            src={src}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            draggable={false}
            style={{ filter: cataractFilter(preset, width), transition }}
          />
          {scene.glareSources.map((g, i) => {
            const strength = preset.glare * (g.intensity ?? 1);
            const size = g.radius * 2 * preset.glareScale;
            return (
              <div key={i}>
                <div
                  className="absolute rounded-full"
                  style={{
                    left: `${g.x}%`,
                    top: `${g.y}%`,
                    width: `${size}%`,
                    aspectRatio: '1',
                    transform: 'translate(-50%, -50%)',
                    mixBlendMode: 'screen',
                    background: `radial-gradient(circle, rgba(255,250,228,${0.95 * strength}) 0%, rgba(255,238,196,${0.6 * strength}) 20%, rgba(255,230,180,${0.22 * strength}) 45%, rgba(255,230,180,0) 70%)`,
                    transition,
                  }}
                />
                {/* faint halo ring */}
                <div
                  className="absolute rounded-full"
                  style={{
                    left: `${g.x}%`,
                    top: `${g.y}%`,
                    width: `${size * 1.3}%`,
                    aspectRatio: '1',
                    transform: 'translate(-50%, -50%)',
                    mixBlendMode: 'screen',
                    background: `radial-gradient(circle, rgba(255,240,205,0) 50%, rgba(255,236,190,${0.3 * strength}) 57%, rgba(255,240,205,0) 66%)`,
                    transition,
                  }}
                />
              </div>
            );
          })}
          {/* milky haze */}
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse at 50% 45%, rgba(255,251,238,${preset.haze * 0.55}) 0%, rgba(246,238,214,${preset.haze}) 100%)`,
              transition,
            }}
          />
        </motion.div>

        {/* Side labels while comparing */}
        {sliderEnabled && (
          <>
            <motion.span
              aria-hidden
              style={{ opacity: clearLabelOpacity }}
              className={`glass pointer-events-none absolute ${labelsAt === 'top' ? 'top-3' : 'bottom-3'} left-3 z-10 rounded-full px-3 py-1 text-sm font-semibold text-navy`}
            >
              {m.viewer.clearSide}
            </motion.span>
            <motion.span
              aria-hidden
              style={{ opacity: cataractLabelOpacity }}
              className={`glass pointer-events-none absolute right-3 ${labelsAt === 'top' ? 'top-3' : 'bottom-3'} z-10 rounded-full px-3 py-1 text-sm font-semibold text-navy`}
            >
              {m.viewer.cataractSide}
            </motion.span>
          </>
        )}

        {/* Compare handle */}
        {sliderEnabled && (
          <>
            <motion.div
              aria-hidden
              className="absolute top-0 bottom-0 z-10 w-1 -translate-x-1/2 cursor-ew-resize bg-white shadow-[0_0_8px_rgba(0,0,0,0.35)]"
              style={{ left: lineLeft }}
              onPointerDown={onHandleDown}
              onPointerMove={onHandleMove}
              onPointerUp={onHandleUp}
              onPointerCancel={onHandleUp}
            >
              {/* wider invisible touch area */}
              <span className="absolute inset-y-0 -left-5 -right-5" />
            </motion.div>
            <motion.div
              role="slider"
              tabIndex={0}
              aria-label={m.viewer.slider}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={sliderValue}
              aria-valuetext={fmt(m.viewer.sliderValue, { clear: sliderValue, cataract: 100 - sliderValue })}
              aria-orientation="horizontal"
              className="absolute top-1/2 z-20 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center rounded-full border-4 border-white bg-teal-dark text-xl font-bold text-white shadow-lg"
              style={{ left: handleLeft }}
              onPointerDown={onHandleDown}
              onPointerMove={onHandleMove}
              onPointerUp={onHandleUp}
              onPointerCancel={onHandleUp}
              onKeyDown={onHandleKey}
              onClick={(e) => e.stopPropagation()}
            >
              <svg width="30" height="20" viewBox="0 0 30 20" aria-hidden focusable={false}>
                <path d="M10 3 3 10l7 7M20 3l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </motion.div>
          </>
        )}

        {overlays}
      </motion.div>


    </div>
  );
}
