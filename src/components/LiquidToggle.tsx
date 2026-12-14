import type { KeyboardEvent, ReactNode } from 'react';
import { motion, useTransform, type MotionValue } from 'framer-motion';

export interface LiquidOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  /** How full the button is, 0–100 (follows the share of the picture in this view). */
  level: MotionValue<number>;
  /** The side the liquid pours in from (the side facing the other button). */
  from: 'left' | 'right';
}

interface Liquid {
  /** Light and dark shades of the liquid. */
  surface: string;
  depth: string;
  /** Text colour once the liquid covers the label. */
  ink: string;
  /** See-through amount, 0–1 (1 = solid). */
  opacity?: number;
}

interface Props<T extends string> {
  label: string;
  /** Exactly two options: one liquid is shared between them. */
  options: [LiquidOption<T>, LiquidOption<T>];
  liquid: Liquid;
  /** null = neither chosen (comparing both). */
  value: T | null;
  onChange: (v: T) => void;
}

/** A vertical wavy edge; two periods tall so a -50% slide loops seamlessly. */
const EDGE = 'M8 0 Q0 12.5 8 25 T8 50 T8 75 T8 100 T8 125 T8 150 T8 175 T8 200 H16 V0 Z';

const clampPct = (v: number) => `${Math.min(100, Math.max(0, v))}%`;

interface ButtonProps<T extends string> {
  option: LiquidOption<T>;
  liquid: Liquid;
  checked: boolean;
  focusable: boolean;
  onClick: () => void;
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void;
}

function LiquidButton<T extends string>({ option: o, liquid, checked, focusable, onClick, onKeyDown }: ButtonProps<T>) {
  const width = useTransform(o.level, clampPct);
  const edgeOpacity = useTransform(o.level, [0, 1.5], [0, 1]);
  const color = useTransform(o.level, (v) => (v >= 50 ? liquid.ink : 'var(--color-navy)'));
  const fromRight = o.from === 'right';

  return (
    <button
      type="button"
      role="radio"
      data-value={o.value}
      aria-checked={checked}
      tabIndex={focusable ? 0 : -1}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={`relative isolate z-10 min-h-9 overflow-hidden rounded-full border-2 bg-well px-2.5 text-xs font-bold transition-[border-color,transform] duration-300 active:scale-[0.98] sm:text-sm ${
        checked ? 'border-transparent' : 'border-navy/10 hover:border-navy/25'
      }`}
      style={{ boxShadow: checked ? `0 10px 24px -12px ${liquid.depth}` : undefined }}
    >
      {/* the liquid: pours in from the gap side and spreads across the button */}
      <motion.span
        aria-hidden
        className={`absolute inset-y-0 -z-10 ${fromRight ? 'right-0' : 'left-0'}`}
        style={{ width, opacity: liquid.opacity ?? 1, backgroundImage: `linear-gradient(180deg, ${liquid.surface} 0%, ${liquid.depth} 100%)` }}
      >
        {/* rippling front edge of the liquid */}
        <motion.span
          className={`absolute inset-y-0 block w-2 overflow-hidden ${fromRight ? 'right-full' : 'left-full -scale-x-100'}`}
          style={{ opacity: edgeOpacity }}
        >
          <svg className="liquid-ripple absolute top-0 left-0 h-[200%] w-full" viewBox="0 0 16 200" preserveAspectRatio="none">
            <path d={EDGE} fill={liquid.depth} opacity={0.9} />
          </svg>
        </motion.span>
      </motion.span>

      <motion.span className="relative flex items-center justify-center gap-2 whitespace-nowrap" style={{ color }}>
        {o.icon}
        {o.label}
      </motion.span>
    </button>
  );
}

/**
 * Two buttons sharing one liquid. Each holds its view's share of the picture,
 * filling from the side that faces the other button. Works as an accessible radio group.
 */
export function LiquidToggle<T extends string>({ label, options, liquid, value, onChange }: Props<T>) {
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const forward = e.key === 'ArrowRight' || e.key === 'ArrowDown';
    const back = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
    if (!forward && !back) return;
    e.preventDefault();
    const next = options[(i + (forward ? 1 : -1) + options.length) % options.length];
    onChange(next.value);
    const group = e.currentTarget.parentElement;
    window.requestAnimationFrame(() => group?.querySelector<HTMLButtonElement>(`[data-value="${next.value}"]`)?.focus());
  };

  return (
    <div role="radiogroup" aria-label={label} className="glass grid grid-cols-2 gap-1.5 rounded-full p-1">
      {options.map((o, i) => (
        <LiquidButton
          key={o.value}
          option={o}
          liquid={liquid}
          checked={o.value === value}
          focusable={value === null ? i === 0 : o.value === value}
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => onKey(e, i)}
        />
      ))}
    </div>
  );
}
