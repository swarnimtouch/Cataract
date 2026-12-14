import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { useI18n } from './i18n';
import { site } from './config/site';
import { enterFullscreen, isKiosk, useInactivity } from './lib/kiosk';
import { track } from './lib/analytics';
import { AttractScreen } from './components/AttractScreen';
import { HomePage } from './pages/HomePage';

export default function App() {
  const { m } = useI18n();
  const mainRef = useRef<HTMLElement>(null);

  /* ----- kiosk mode ----- */
  const [attract, setAttract] = useState(isKiosk);
  const [resetKey, setResetKey] = useState(0);

  const resetKiosk = useCallback(() => {
    setResetKey((k) => k + 1); // remounts the page → clears all challenge state
    setAttract(true);
    window.scrollTo(0, 0);
    track('kiosk_reset');
  }, []);

  useInactivity(isKiosk && !attract, site.kiosk.inactivityMs, resetKiosk);

  const startKiosk = () => {
    setAttract(false);
    void enterFullscreen();
  };

  useEffect(() => {
    document.title = `${m.brand.appTitle} – ${m.brand.wordmark}`;
  }, [m]);

  return (
    <MotionConfig reducedMotion="user">
      <div className={`flex min-h-dvh flex-col ${isKiosk ? 'select-none' : ''}`}>
        <a
          href="#main"
          onClick={(e) => {
            e.preventDefault();
            mainRef.current?.focus();
          }}
          className="sr-only z-50 rounded-xl bg-accent px-4 py-3 font-semibold text-on-accent focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          {m.nav.skip}
        </a>
        <main id="main" ref={mainRef} tabIndex={-1} className="flex-1 outline-none" key={resetKey}>
          <HomePage />
        </main>
      </div>
      <AnimatePresence>{isKiosk && attract && <AttractScreen onStart={startKiosk} />}</AnimatePresence>
    </MotionConfig>
  );
}
