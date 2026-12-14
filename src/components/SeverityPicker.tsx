import type { KeyboardEvent } from 'react';
import { SEVERITIES, type Severity } from '../config/simulation';
import { useI18n } from '../i18n';

interface Props {
  severity: Severity;
  onChange: (s: Severity) => void;
  /** id of the heading that names this group. */
  labelledBy: string;
  /** Lay the three options side by side at every width. */
  row?: boolean;
}

/**
 * Mild / Medium / Strong picker: small light boxes with a 1–3 dot strength
 * marker. Stacked on wide screens (unless `row`), side by side on phones.
 */
export function SeverityPicker({ severity, onChange, labelledBy, row }: Props) {
  const { m } = useI18n();
  const current = SEVERITIES.indexOf(severity);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const forward = e.key === 'ArrowRight' || e.key === 'ArrowDown';
    const back = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
    if (!forward && !back) return;
    e.preventDefault();
    const next = SEVERITIES[(current + (forward ? 1 : -1) + SEVERITIES.length) % SEVERITIES.length];
    onChange(next);
    const group = e.currentTarget.parentElement;
    window.requestAnimationFrame(() => group?.querySelector<HTMLElement>(`[data-key="${next}"]`)?.focus());
  };

  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className={`grid grid-cols-3 gap-2 ${row ? '' : 'lg:grid-cols-1'}`}>
      {SEVERITIES.map((s, i) => {
        const on = s === severity;
        return (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={on}
            data-key={s}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(s)}
            onKeyDown={onKey}
            className={`relative flex min-h-11 items-center justify-center gap-2.5 rounded-xl px-2 py-2 text-left transition-[background-color,box-shadow] duration-200 sm:justify-start sm:px-3 ${
              on ? 'bg-surface shadow-[0_0_0_2px_var(--color-teal),0_10px_24px_-14px_rgb(15_118_110/0.5)]' : 'bg-surface/50 hover:bg-surface/80'
            }`}
          >
            {/* strength: 1, 2 or 3 dots */}
            <span aria-hidden className="hidden shrink-0 gap-1 sm:flex">
              {[0, 1, 2].map((b) => (
                <span key={b} className={`h-1.5 w-1.5 rounded-full ${b <= i ? (on ? 'bg-teal' : 'bg-navy-soft/60') : 'bg-navy/10'}`} />
              ))}
            </span>
            <span className={`min-w-0 text-sm sm:flex-1 ${on ? 'font-semibold text-navy' : 'font-medium text-navy-soft'}`}>{m.severity[s]}</span>
            <span
              aria-hidden
              className={`hidden h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 sm:flex ${on ? 'border-teal' : 'border-navy/20'}`}
            >
              {on && <span className="h-2 w-2 rounded-full bg-teal" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
