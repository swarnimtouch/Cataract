import { motion } from 'framer-motion';
import { useI18n } from '../i18n';
import { scenes } from '../config/scenes';
import { cataractFilter, SEVERITY_PRESETS } from '../config/simulation';
import { asset } from '../lib/asset';
import { LogoMark } from './icons';

/** Kiosk "Touch to Start" screen. The whole screen is one big button. */
export function AttractScreen({ onStart }: { onStart: () => void }) {
  const { m } = useI18n();
  const preview = scenes[0];

  return (
    <motion.div
      className="on-dark fixed inset-0 z-[60]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      <button
        type="button"
        onClick={onStart}
        className="flex h-full w-full flex-col items-center justify-center gap-8 bg-gradient-to-br from-teal-soft via-bg to-surface p-8 text-center text-navy"
      >
        <span className="flex items-center gap-4">
          <LogoMark size={72} />
          <span className="text-3xl font-bold sm:text-4xl">{m.brand.wordmark}</span>
        </span>

        <span className="relative block aspect-[16/10] w-[min(70vw,640px)] overflow-hidden rounded-2xl border-4 border-white/80 shadow-2xl">
          <img src={asset(preview.image)} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <img
            src={asset(preview.image)}
            alt=""
            className="attract-swap absolute inset-0 h-full w-full object-cover"
            style={{ filter: cataractFilter(SEVERITY_PRESETS.moderate, 640) }}
          />
        </span>

        <span className="max-w-2xl">
          <span className="block text-4xl font-bold sm:text-5xl">{m.kiosk.title}</span>
          <span className="mt-3 block text-xl text-navy-soft sm:text-2xl">{m.kiosk.subtitle}</span>
        </span>

        <span className="attract-pulse rounded-full bg-surface px-12 py-5 text-2xl font-bold text-teal-deep sm:text-3xl">
          {m.kiosk.touch}
        </span>
      </button>
    </motion.div>
  );
}
