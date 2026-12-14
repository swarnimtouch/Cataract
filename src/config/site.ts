/**
 * Kiosk and analytics switches.
 */
export const site = {
  kiosk: {
    /** Reset to the attract screen after this many ms without a touch. */
    inactivityMs: 60_000,
  },

  analytics: {
    /** Google Analytics 4 measurement ID, e.g. "G-XXXXXXX". Empty = off. */
    ga4MeasurementId: '',
    /** Meta (Facebook) Pixel ID. Empty = off. */
    metaPixelId: '',
    /** Push events to window.dataLayer for Google Tag Manager. */
    gtmDataLayer: false,
    /** Log every event to the browser console (on automatically in dev). */
    debug: import.meta.env.DEV,
  },
} as const;
