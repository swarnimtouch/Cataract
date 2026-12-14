import type { KeyboardEvent, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useI18n } from '../i18n';
import { SEVERITIES, type Severity } from '../config/simulation';
import { EyeCloudyIcon, EyeIcon } from './icons';

export type ViewMode = 'clear' | 'cataract' | 'split';

interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

interface SegmentedProps<T extends string> {
  label: string;
  options: SegmentOption<T>[];
  value: T | null;
  onChange: (v: T) => void;
  disabled?: boolean;
  layoutId: string;
  size?: 'sm' | 'md' | 'lg';
}

/** Accessible segmented control (radio group with arrow-key support). */
function Segmented<T extends string>({ label, options, value, onChange, disabled, layoutId, size = 'md' }: SegmentedProps<T>) {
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
  const focusIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={`flex w-full rounded-2xl border border-navy/10 bg-well p-1 ${disabled ? 'opacity-60' : ''}`}
    >
      {options.map((o, i) => {
        const checked = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            data-value={o.value}
            aria-checked={checked}
            tabIndex={i === focusIndex ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={`relative flex flex-1 items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed ${
              size === 'lg' ? 'min-h-14 px-3 text-base sm:px-6 sm:text-lg' : size === 'sm' ? 'min-h-9 px-2 text-sm' : 'min-h-11 px-2 text-base'
            } ${checked ? 'text-on-accent' : 'text-navy-soft hover:text-navy'}`}
          >
            {checked && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-xl bg-accent"
                transition={{ type: 'spring', stiffness: 400, damping: 34 }}
              />
            )}
            <span className="relative flex items-center gap-2">
              {o.icon}
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function ViewModeToggle({
  mode,
  onChange,
  disabled,
  size,
}: {
  mode: ViewMode;
  onChange: (m: 'clear' | 'cataract') => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
}) {
  const { m } = useI18n();
  return (
    <Segmented
      label={m.view.label}
      layoutId="view-mode-pill"
      disabled={disabled}
      size={size}
      value={mode === 'split' ? null : mode}
      onChange={onChange}
      options={[
        { value: 'clear', label: m.view.clear, icon: <EyeIcon size={size === 'sm' ? 17 : 20} /> },
        { value: 'cataract', label: m.view.cataract, icon: <EyeCloudyIcon size={size === 'sm' ? 17 : 20} /> },
      ]}
    />
  );
}

export function SeveritySelector({
  severity,
  onChange,
  disabled,
  size,
}: {
  severity: Severity;
  onChange: (s: Severity) => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
}) {
  const { m } = useI18n();
  return (
    <div className="flex flex-col gap-1">
      <span className={`px-1 font-semibold text-navy ${size === 'sm' ? 'text-xs' : 'text-sm'}`} aria-hidden>
        {m.severity.label}
      </span>
      <Segmented
        label={m.severity.label}
        layoutId="severity-pill"
        disabled={disabled}
        size={size}
        value={severity}
        onChange={onChange}
        options={SEVERITIES.map((s) => ({ value: s, label: m.severity[s] }))}
      />
    </div>
  );
}
