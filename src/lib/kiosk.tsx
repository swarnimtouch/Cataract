import { useEffect, useRef } from 'react';

/** True when the page was opened with ?mode=kiosk. */
export const isKiosk = new URLSearchParams(window.location.search).get('mode') === 'kiosk';

/** Calls onIdle after `timeoutMs` without any touch, click, key or wheel input. */
export function useInactivity(enabled: boolean, timeoutMs: number, onIdle: () => void) {
  const cb = useRef(onIdle);
  cb.current = onIdle;

  useEffect(() => {
    if (!enabled) return;
    let id = window.setTimeout(() => cb.current(), timeoutMs);
    const reset = () => {
      window.clearTimeout(id);
      id = window.setTimeout(() => cb.current(), timeoutMs);
    };
    const events = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const;
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    return () => {
      window.clearTimeout(id);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [enabled, timeoutMs]);
}

export async function enterFullscreen() {
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    }
  } catch {
    /* fullscreen refused (e.g. iOS) – the app still works in the browser window */
  }
}
