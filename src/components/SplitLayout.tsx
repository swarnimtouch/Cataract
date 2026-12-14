import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useI18n } from '../i18n';
import { EyeIcon } from './icons';

/** App name with its mark, for the top of the dark side. */
export function Brand() {
  const { m } = useI18n();
  return (
    <span className="flex items-center gap-2.5 text-sm font-extrabold tracking-[0.06em] text-white uppercase">
      <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-on-accent">
        <EyeIcon size={20} strokeWidth={2.4} />
      </span>
      {m.brand.appTitle}
    </span>
  );
}

interface Props {
  /** Picture shown, softly blurred, behind the dark side. */
  image: string;
  /** Changes when the picture should cross-fade to a new one. */
  imageKey: string;
  /** Top row of the dark side (brand, back button…). */
  top: ReactNode;
  /** Main content of the dark side, pinned to its bottom. */
  hero: ReactNode;
  /** Content of the light panel on the right. */
  panel: ReactNode;
  panelLabel: string;
}

/**
 * Dark + light screen: a big, cinematic picture on the left with white text,
 * and a light panel on the right. On phones the panel sits below the picture.
 */
export function SplitLayout({ image, imageKey, top, hero, panel, panelLabel }: Props) {
  return (
    <motion.div
      className="flex min-h-dvh flex-col lg:grid lg:h-dvh lg:min-h-[30rem] lg:grid-cols-[1fr_minmax(24rem,36%)]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
    >
      <section className="on-dark relative isolate flex min-h-[30rem] flex-col justify-between overflow-hidden px-6 py-6 sm:px-10 lg:min-h-0 lg:px-14 lg:py-9">
        <AnimatePresence initial={false}>
          <motion.img
            key={imageKey}
            src={image}
            alt=""
            aria-hidden
            className="absolute inset-0 -z-20 h-full w-full scale-105 object-cover blur-[3px] brightness-[.85] sepia-[.3]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
          />
        </AnimatePresence>
        {/* darken towards the text so it always reads well */}
        <span
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,var(--color-bg)_0%,rgb(7_26_30/0.6)_45%,rgb(7_26_30/0.1)_75%),linear-gradient(90deg,rgb(7_26_30/0.55)_0%,transparent_60%)]"
        />
        <div className="flex items-center justify-between gap-3">{top}</div>
        <div className="mt-10 max-w-xl">{hero}</div>
      </section>

      <section
        aria-label={panelLabel}
        className="flex flex-col bg-panel px-5 py-6 text-navy sm:px-8 lg:min-h-0 lg:overflow-y-auto lg:px-9 lg:py-8"
      >
        {panel}
      </section>
    </motion.div>
  );
}
