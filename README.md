# Check Your Eyes – Cataract Awareness Interactive Experience

An interactive web app that shows how cataracts can affect everyday vision. Visitors explore four everyday scenes, compare **Clear Vision** with an illustrative **Cataract View**, and answer short timed questions in Cataract View. It ends with a short explainer about cataracts.

It runs as a website embed, a mobile-first social landing page, or an in-clinic touchscreen kiosk.

Built with React, TypeScript, Vite, Tailwind CSS and Framer Motion. There is no backend: `npm run build` produces static files you can host anywhere.

---

## 1. Setup

Requires **Node.js 20 or newer**.

```bash
npm install
npm run dev        # local development at http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build at http://localhost:4173
```

**Deploying:** upload the contents of `dist/` to any static host (Vercel, Netlify, S3, cPanel, etc.).
- Vercel or Netlify: build command `npm run build`, output folder `dist`.
- The build uses relative paths, so it also works from a sub-folder such as `https://yoursite.com/eye-check/`.
- It is a single page, so the host needs no rewrite rules.

**Embedding on an existing website:**

```html
<iframe src="https://your-host/check-your-eyes/" style="width:100%;height:900px;border:0" title="Check Your Eyes" allow="fullscreen"></iframe>
```

---

## 2. Before going live: replace the placeholders

| What | Where |
|---|---|
| Kiosk timeout | `src/config/site.ts` → `kiosk` |
| Analytics IDs (GA4, Meta Pixel) | `src/config/site.ts` → `analytics` |
| Open Graph / social preview: page URL and share image (1200×630 PNG) | `index.html` (`og:` and `twitter:` tags) |
| Favicon / logo | `public/favicon.svg`, `LogoMark` in `src/components/icons.tsx` |

---

## 3. Project structure

```
public/
  scenes/                 Scene illustrations (SVG, 1600×1000)
  favicon.svg, robots.txt
src/
  config/
    scenes.ts             ← ALL scene content: images, glare, challenge questions
    site.ts               ← kiosk and analytics settings
    simulation.ts         ← Mild / Moderate / Advanced filter presets
    types.ts              Types for the config files
  i18n/
    locales/en.ts         ← ALL interface text (buttons, the Learn explainer)
    index.tsx             Language provider and fallback logic
  components/             UI pieces (SceneViewer, view controls, dialogs…)
  pages/                  HomePage (the whole experience)
  lib/                    analytics, kiosk, challenge logic
```

---

## 4. Adding a new scene

No component code changes are needed.

1. **Add an image** to `public/scenes/`, e.g. `bathroom.jpg`. Photos and illustrations both work. The default shape is 16:10 (for example 1600×1000). For a different shape, set `aspectRatio` (width ÷ height).
2. **Add an entry** to the `scenes` array in `src/config/scenes.ts`:

```ts
{
  id: 'bathroom',
  title: 'Bathroom',
  icon: '🛁',
  image: 'scenes/bathroom.jpg',          // no leading slash
  alt: 'A bathroom with a mirror, a sink and a medicine cabinet.',
  glareSources: [{ x: 50, y: 12, radius: 10 }],   // ceiling light
  questions: [                                    // 3–4 questions, asked in order
    { type: 'tap', prompt: 'Find the toothbrush!', timeLimit: 10,
      target: { x: 62, y: 55, radius: 4 } },
    { type: 'tap', prompt: 'Tap the blue towel!', timeLimit: 10,
      target: { x: 20, y: 40, radius: 5 } },
    { type: 'choice', prompt: 'Read the bottle. What is it?', timeLimit: 15,
      options: [{ id: 'a', label: 'Shampoo' }, { id: 'b', label: 'Soap' }],
      correctOptionId: 'a' },
  ],
},
```

**Coordinates** are percentages: `x` is the distance from the left edge, `y` from the top edge. `radius` is a percentage of the image width. Because they are percentages, positions stay correct at every screen size.

> **Measuring a position:** open the image in any editor and divide the pixel position by the image width (for `x`) or height (for `y`), then multiply by 100. For example, pixel (960, 400) in a 1600×1000 image is `x: 60, y: 40`.

**Questions:** each scene's challenge is a list of questions (3–4 works best), asked one after another. The current question is shown in a large banner directly above the picture, with its answer buttons inside the banner. Each question has its own `timeLimit` in seconds.
- `tap`: the visitor taps the `target` circle in the picture. Taps elsewhere give a gentle "keep looking" shake.
- `choice`: the visitor picks from the `options` buttons in the banner. Wrong answers shake and are crossed out.

If time runs out, the answer is highlighted briefly and the next question starts. Challenges are always played in Cataract View. The results card shows each question's time and a score such as "You got 3 of 4".

---

## 5. Editing text

- **Interface text, plus the Learn explainer:** `src/i18n/locales/en.ts`.
- **Scene text** (titles, image descriptions, challenge prompts): `src/config/scenes.ts`.


### Adding a language (e.g. Hindi, Gujarati)

1. Create `src/i18n/locales/hi.ts`:
   ```ts
   import type { LocaleMessages } from '../index';
   const hi: LocaleMessages = {
     nav: { home: 'होम', learn: 'जानकारी' /* … */ },
     // translate any subset – anything missing falls back to English
   };
   export default hi;
   ```
2. Register it in `LOCALES` in `src/i18n/index.tsx` (`hi: hi,`). A language picker appears in the navigation automatically once there is more than one language.
3. Translate scene text in `scenes.ts` by replacing a string with an object:
   ```ts
   title: { en: 'Kitchen', hi: 'रसोई', gu: 'રસોડું' },
   ```
4. You can also link to a language directly: `?lang=hi`.

---

## 6. The cataract simulation

The Cataract View is generated in real time from the same image. No second image is needed:

| Effect | How |
|---|---|
| Cloudy, less sharp | CSS `blur()`, scaled to the displayed width so it looks the same on a phone and a kiosk |
| Reduced contrast and brightness | `contrast()`, `brightness()` |
| Yellow/brown tint, faded colours | `sepia()`, `hue-rotate()`, `saturate()` |
| Glare and halos | Radial-gradient blooms and rings at each `glareSources` position |
| Milky haze | Semi-transparent overlay |

Tune the three severity levels in `src/config/simulation.ts`. Only the scene image is ever filtered; buttons and text stay sharp.

---

## 7. Kiosk mode

Open the app with **`?mode=kiosk`**, for example `https://your-host/?mode=kiosk`.

- An animated **"Touch to Start"** attract screen appears. The first touch requests fullscreen.
- After **60 seconds without a touch**, the app clears all challenge results, returns to Home and shows the attract screen again. Change the timeout with `kiosk.inactivityMs` in `site.ts`.

**Recommended tablet setup:** use the device's kiosk or guided-access feature (Android "Screen pinning" or a kiosk browser app such as Fully Kiosk; iPad "Guided Access"), landscape orientation, auto-lock off. If the browser refuses fullscreen (as iOS Safari does), the app still works; use "Add to Home Screen" for a full-screen launch.

---

## 8. Analytics

Events are sent through `track()` in `src/lib/analytics.ts`:

| Event | Parameters |
|---|---|
| `scene_viewed` | `scene` |
| `view_mode_toggled` | `mode`, `scene` |
| `severity_changed` | `severity`, `scene` |
| `challenge_started` | `scene` |
| `challenge_completed` | `scene`, `questions`, `found`, `time_ms` (total) |
| `cta_clicked` | `cta` (`learn`), `location` |
| `kiosk_reset` | — |

Every event also includes `kiosk: true/false`.

**To turn on built-in providers**, fill in `src/config/site.ts`:
- `ga4MeasurementId: 'G-XXXXXXX'` for Google Analytics 4
- `metaPixelId: '1234567890'` for Meta Pixel (sent as custom events)
- `gtmDataLayer: true` to push events to `window.dataLayer` for Google Tag Manager

**Any other tool** can be added from anywhere in the code:

```ts
import { registerAnalyticsProvider } from './lib/analytics';
registerAnalyticsProvider((event, params) => myTool.send(event, params));
```

During `npm run dev`, every event is also logged to the browser console.

---

## 9. Accessibility and senior-friendly design

- Base text size is 18px. All touch targets are at least 48×48px.
- Brand teal `#0F8B8D` is used for decoration. A darker teal (`#0B7375`) is used wherever teal sits behind or forms text, so contrast meets WCAG AA.
- Everything works with a keyboard:
  - The split slider: arrow keys, Page Up/Down, Home/End.
  - The segmented toggles: arrow keys.
  - Dialogs close with Esc, and dialogs keep focus inside them.
- Toggles, the slider and the timer have ARIA labels. Countdown and results are announced to screen readers.
- `prefers-reduced-motion` is respected: pulses, slides and shakes are switched off.

**Measured with Lighthouse (mobile, production build):** Performance 98, Accessibility 100, Best Practices 100.

---

## 10. Medical content note

All copy is written to be neutral, simple and encouraging. Results never imply a diagnosis. The disclaimer appears at the bottom of the play screen and on the final results. Please have the Learn text reviewed by your clinical team before launch.
