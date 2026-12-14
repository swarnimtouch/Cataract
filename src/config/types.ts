/** Language codes the app is structured for. English ships first. */
export type LangCode = 'en' | 'hi' | 'gu';

/**
 * Any text shown to users from config. Either a plain string (used for every
 * language) or an object with one string per language, e.g.
 *   { en: 'Living Room', hi: 'बैठक', gu: 'બેઠક રૂમ' }
 * Missing languages fall back to English.
 */
export type LocalizedText = string | Partial<Record<LangCode, string>>;

/** A position on the scene image, in percent of its width (x) and height (y). */
export interface Point {
  x: number;
  y: number;
}

/** A bright light that blooms into a glare halo in Cataract View. */
export interface GlareSource extends Point {
  /** Size of the glare, in percent of the image width. */
  radius: number;
  /** Optional strength multiplier (default 1). */
  intensity?: number;
}

/** "Tap the object" question. */
export interface TapQuestion {
  type: 'tap';
  prompt: LocalizedText;
  /** Seconds allowed. */
  timeLimit: number;
  /** Where the correct object is; radius is in percent of image width. */
  target: Point & { radius: number };
}

/** Multiple-choice question, e.g. reading a message. */
export interface ChoiceQuestion {
  type: 'choice';
  prompt: LocalizedText;
  timeLimit: number;
  options: { id: string; label: LocalizedText }[];
  correctOptionId: string;
}

export type QuestionConfig = TapQuestion | ChoiceQuestion;

export interface SceneConfig {
  id: string;
  title: LocalizedText;
  /** One or two sentences shown on the level select screen. */
  blurb?: LocalizedText;
  /** Emoji shown on the scene thumbnail card. */
  icon: string;
  /** Path inside /public, e.g. "scenes/kitchen.svg" (no leading slash). */
  image: string;
  /** Text alternative describing the image for screen readers. */
  alt: LocalizedText;
  /** Image width ÷ height. Defaults to 1.6 (1600×1000). */
  aspectRatio?: number;
  glareSources: GlareSource[];
  /** The mini challenge: 3–4 questions asked one after another, in Cataract View. */
  questions: QuestionConfig[];
}
