import { site } from '../config/site';
import { isKiosk } from './kiosk';

export type AnalyticsEvent =
  | 'scene_viewed'
  | 'view_mode_toggled'
  | 'severity_changed'
  | 'challenge_started'
  | 'challenge_completed'
  | 'cta_clicked'
  | 'share_clicked'
  | 'kiosk_reset';

export type AnalyticsParams = Record<string, string | number | boolean | undefined>;
export type AnalyticsProvider = (event: AnalyticsEvent, params: AnalyticsParams) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: ((...args: unknown[]) => void) & { queue?: unknown[]; callMethod?: (...a: unknown[]) => void };
    _fbq?: unknown;
  }
}

const providers: AnalyticsProvider[] = [];

/**
 * Plug in any analytics tool:
 *   registerAnalyticsProvider((event, params) => myTool.send(event, params));
 * Returns a function that removes the provider again.
 */
export function registerAnalyticsProvider(p: AnalyticsProvider): () => void {
  providers.push(p);
  return () => {
    const i = providers.indexOf(p);
    if (i >= 0) providers.splice(i, 1);
  };
}

export function track(event: AnalyticsEvent, params: AnalyticsParams = {}) {
  const enriched = { ...params, kiosk: isKiosk };
  for (const p of providers) {
    try {
      p(event, enriched);
    } catch {
      /* an analytics failure must never break the experience */
    }
  }
}

function loadScript(src: string) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

let initialised = false;

/** Sets up the providers enabled in src/config/site.ts. Safe to call twice. */
export function initAnalytics() {
  if (initialised) return;
  initialised = true;
  const { ga4MeasurementId, metaPixelId, gtmDataLayer, debug } = site.analytics;

  if (debug) {
    registerAnalyticsProvider((e, p) => console.info('[analytics]', e, p));
  }

  if (ga4MeasurementId) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      // gtag expects the real `arguments` object
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', ga4MeasurementId);
    loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4MeasurementId)}`);
    registerAnalyticsProvider((e, p) => window.gtag?.('event', e, p));
  }

  if (metaPixelId) {
    if (!window.fbq) {
      const fbq = function (...args: unknown[]) {
        if (fbq.callMethod) fbq.callMethod(...args);
        else fbq.queue!.push(args);
      } as NonNullable<Window['fbq']> & { push?: unknown; loaded?: boolean; version?: string };
      fbq.queue = [];
      fbq.push = fbq;
      fbq.loaded = true;
      fbq.version = '2.0';
      window.fbq = fbq;
      window._fbq = fbq;
      loadScript('https://connect.facebook.net/en_US/fbevents.js');
    }
    window.fbq('init', metaPixelId);
    window.fbq('track', 'PageView');
    registerAnalyticsProvider((e, p) => window.fbq?.('trackCustom', e, p));
  }

  if (gtmDataLayer) {
    window.dataLayer = window.dataLayer || [];
    registerAnalyticsProvider((e, p) => window.dataLayer!.push({ event: e, ...p }));
  }
}
