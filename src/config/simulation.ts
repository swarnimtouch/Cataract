/**
 * Cataract simulation presets. Values are applied as CSS filters and overlay
 * opacities on the scene image only – never on buttons or text.
 */
export type Severity = 'mild' | 'moderate' | 'advanced';

export interface SimulationPreset {
  /** Blur in px per 1000 px of displayed image width (scales with screen size). */
  blur: number;
  contrast: number;
  brightness: number;
  /** Yellow/brown tint, 0–1. */
  sepia: number;
  hueRotate: number;
  /** Colour strength, 1 = normal. */
  saturate: number;
  /** Milky haze overlay opacity, 0–1. */
  haze: number;
  /** Glare halo strength, 0–1. */
  glare: number;
  /** Multiplier for each glare source's radius. */
  glareScale: number;
}

export const SEVERITIES: Severity[] = ['mild', 'moderate', 'advanced'];

export const SEVERITY_PRESETS: Record<Severity, SimulationPreset> = {
  mild: {
    blur: 1.6,
    contrast: 0.88,
    brightness: 0.98,
    sepia: 0.22,
    hueRotate: -4,
    saturate: 0.8,
    haze: 0.12,
    glare: 0.5,
    glareScale: 1,
  },
  moderate: {
    blur: 3.6,
    contrast: 0.76,
    brightness: 0.95,
    sepia: 0.42,
    hueRotate: -8,
    saturate: 0.6,
    haze: 0.22,
    glare: 0.75,
    glareScale: 1.25,
  },
  advanced: {
    blur: 6.5,
    contrast: 0.62,
    brightness: 0.92,
    sepia: 0.6,
    hueRotate: -12,
    saturate: 0.42,
    haze: 0.34,
    glare: 1,
    glareScale: 1.5,
  },
};

/** Duration of every view/severity transition, in ms. */
export const TRANSITION_MS = 400;

export function cataractFilter(p: SimulationPreset, imageWidthPx: number): string {
  const blur = ((p.blur * imageWidthPx) / 1000).toFixed(2);
  return [
    `blur(${blur}px)`,
    `contrast(${p.contrast})`,
    `brightness(${p.brightness})`,
    `sepia(${p.sepia})`,
    `hue-rotate(${p.hueRotate}deg)`,
    `saturate(${p.saturate})`,
  ].join(' ');
}
