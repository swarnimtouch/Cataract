import { useId } from 'react';
import { useI18n } from '../i18n';
import { AlertIcon, CheckIcon, EyeCloudyIcon, EyeIcon, XIcon } from './icons';

/**
 * A drawn eye: almond outline, iris and pupil. With `cloudy`, a milky,
 * yellowish haze sits over the lens – the way a cataract clouds it.
 */
function EyeDrawing({ cloudy }: { cloudy?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 120 72" className="h-auto w-full" aria-hidden>
      <defs>
        <clipPath id={`eye-${id}`}>
          <path d="M6 36C22 12 42 4 60 4s38 8 54 32c-16 24-36 32-54 32S22 60 6 36Z" />
        </clipPath>
        <radialGradient id={`iris-${id}`}>
          <stop offset="0" stopColor="#14b8a6" />
          <stop offset="0.7" stopColor="#0f766e" />
          <stop offset="1" stopColor="#115e59" />
        </radialGradient>
        <radialGradient id={`haze-${id}`}>
          <stop offset="0" stopColor="#fffbea" stopOpacity="0.95" />
          <stop offset="0.6" stopColor="#f6e7b8" stopOpacity="0.8" />
          <stop offset="1" stopColor="#f6e7b8" stopOpacity="0" />
        </radialGradient>
        <filter id={`soft-${id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>
      </defs>
      <g clipPath={`url(#eye-${id})`}>
        <rect width="120" height="72" fill="#ffffff" />
        <circle cx="60" cy="36" r="22" fill={`url(#iris-${id})`} />
        <circle cx="60" cy="36" r="9" fill="#0b1220" />
        <circle cx="66" cy="29" r="4" fill="#ffffff" opacity="0.9" />
        {cloudy && <circle cx="60" cy="36" r="20" fill={`url(#haze-${id})`} filter={`url(#soft-${id})`} />}
      </g>
      <path
        d="M6 36C22 12 42 4 60 4s38 8 54 32c-16 24-36 32-54 32S22 60 6 36Z"
        fill="none"
        stroke="rgb(19 38 58 / 0.55)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** A short, one-screen explainer about cataracts, shown in a pop-up. */
export function LearnSection({ onClose }: { onClose: () => void }) {
  const { m } = useI18n();
  const l = m.learn;

  return (
    <section aria-labelledby="learn-title" className="relative">
      <button
        type="button"
        onClick={onClose}
        aria-label={l.close}
        title={l.close}
        className="absolute -top-1 -right-1 flex h-10 w-10 items-center justify-center rounded-full border border-navy/10 bg-surface/80 text-navy-soft transition-colors hover:bg-surface hover:text-navy sm:-top-2 sm:-right-2"
      >
        <XIcon size={18} />
      </button>

      {/* title and what a cataract is */}
      <div className="pr-12">
        <h2 id="learn-title" className="text-[28px] leading-tight font-semibold tracking-tight">
          {l.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-navy-soft sm:text-base">{l.whatBody}</p>
      </div>

      {/* clear lens vs cloudy lens */}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <figure className="flex flex-col items-center gap-2 rounded-2xl border border-white/70 bg-surface/80 px-4 pt-4 pb-3 shadow-card">
          <span className="block w-full max-w-36">
            <EyeDrawing />
          </span>
          <figcaption className="flex items-center gap-1.5 text-sm font-medium">
            <EyeIcon size={16} className="text-teal-dark" />
            {l.healthy}
          </figcaption>
        </figure>
        <figure className="flex flex-col items-center gap-2 rounded-2xl border border-white/70 bg-surface/80 px-4 pt-4 pb-3 shadow-card">
          <span className="block w-full max-w-36">
            <EyeDrawing cloudy />
          </span>
          <figcaption className="flex items-center gap-1.5 text-sm font-medium">
            <EyeCloudyIcon size={16} className="text-warm" />
            {l.cloudy}
          </figcaption>
        </figure>
      </div>

      {/* signs, and the good news */}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/70 bg-surface/80 p-4 shadow-card">
          <h3 className="text-sm font-medium text-navy-soft">{l.symptomsTitle}</h3>
          <ul className="mt-2.5 space-y-2">
            {l.symptoms.map((s) => (
              <li key={s} className="flex items-center gap-2.5 text-sm">
                <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />
                {s}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-teal/20 bg-teal-soft/80 p-4 shadow-card">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-teal-deep">
            <span aria-hidden className="flex h-6 w-6 items-center justify-center rounded-full bg-success text-white">
              <CheckIcon size={14} />
            </span>
            {l.treatTitle}
          </h3>
          <p className="mt-2.5 text-sm leading-relaxed">{l.treatBody}</p>
        </div>
      </div>

      {/* when to get help straight away */}
      <p className="mt-3 flex items-start gap-2.5 rounded-2xl border border-warm/25 bg-gold-soft px-4 py-3 text-sm text-gold-dark">
        <AlertIcon size={18} className="mt-0.5 shrink-0" />
        {l.urgent}
      </p>

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 rounded-full bg-accent px-6 text-sm font-semibold text-on-accent shadow-[0_10px_22px_-10px_rgb(15_118_110/0.7)] transition-[filter] hover:brightness-105 active:translate-y-px"
        >
          {l.gotIt}
        </button>
      </div>
    </section>
  );
}
