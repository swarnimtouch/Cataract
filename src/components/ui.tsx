import { useEffect, useRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

type Variant = 'primary' | 'secondary' | 'ghost' | 'light' | 'gold';

const PRESS = 'active:translate-y-px';

const VARIANTS: Record<Variant, string> = {
  primary: `bg-accent text-on-accent hover:brightness-110 shadow-card ${PRESS} disabled:bg-navy-soft/40 disabled:shadow-none disabled:opacity-60`,
  // outlined button for use directly on the deep-teal background
  secondary: `bg-transparent text-on-bg border border-white/45 hover:bg-white/10 ${PRESS} disabled:opacity-50`,
  ghost: 'bg-transparent text-navy hover:bg-navy/5 disabled:opacity-50',
  light: `bg-surface-2 text-navy border border-navy/10 hover:bg-sky ${PRESS}`,
  gold: `bg-gold text-ink hover:brightness-95 ${PRESS}`,
};

const SIZES = {
  md: 'min-h-12 px-5 py-2.5 text-base',
  lg: 'min-h-14 px-7 py-3 text-lg',
};

export function buttonClass(variant: Variant = 'primary', size: keyof typeof SIZES = 'md', extra = '') {
  return [
    'inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition-colors duration-150',
    'disabled:cursor-not-allowed select-none text-center',
    VARIANTS[variant],
    SIZES[size],
    extra,
  ].join(' ');
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: keyof typeof SIZES };

export function Button({ variant = 'primary', size = 'md', className = '', type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, size, className)} {...rest} />;
}

type LinkButtonProps = AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant; size?: keyof typeof SIZES };

export function LinkButton({ variant = 'primary', size = 'md', className = '', ...rest }: LinkButtonProps) {
  return <a className={buttonClass(variant, size, className)} {...rest} />;
}

/** "Back" pill: arrow plus a short label, for the dark or the light side of a screen. */
export function BackButton({
  label,
  tone = 'dark',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; tone?: 'dark' | 'light' }) {
  const look =
    tone === 'dark'
      ? 'on-dark border-white/30 text-white hover:bg-white/10'
      : 'border-navy/15 bg-surface text-navy hover:bg-teal-soft hover:text-teal-deep';
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${look} ${PRESS} ${className}`}
      {...rest}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M19 12H5M11 6l-6 6 6 6" />
      </svg>
      {label}
    </button>
  );
}

/* ---------- Accessible modal dialog ---------- */

interface ModalProps {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: ReactNode;
  /** Wider dialog for tables. */
  wide?: boolean;
}

export function Modal({ open, onClose, labelledBy, children, wide }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    // focus the first button inside the dialog
    const t = window.setTimeout(() => {
      const first = panelRef.current?.querySelector<HTMLElement>('[data-autofocus], button, a[href]');
      first?.focus();
    }, 30);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      } else if (e.key === 'Tab' && panelRef.current) {
        const items = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'),
        );
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-navy/30 backdrop-blur-md" onClick={onClose} aria-hidden />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            className={`relative max-h-[92vh] w-full overflow-y-auto rounded-[2rem] border border-white/70 bg-[linear-gradient(160deg,#f2fcfa_0%,#f1f6ff_60%,#fdf9f1_100%)] p-5 text-navy shadow-[0_40px_90px_-30px_rgb(19_38_58/0.55)] sm:p-7 ${
              wide ? 'max-w-2xl' : 'max-w-lg'
            }`}
            initial={{ y: 40, scale: 0.97, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Visually hidden live region for screen-reader announcements. */
export function LiveRegion({ message }: { message: string }) {
  return (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {message}
    </div>
  );
}
