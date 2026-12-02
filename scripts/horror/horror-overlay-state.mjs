import {HORROR_LEVEL_MAX, normalizeHorrorLevel} from "./horror-mode.mjs";

export const ALL_HORROR_OVERLAY_EFFECTS = Object.freeze({
  vignette: true,
  blood: true,
  static: true,
  glitch: true
});

/**
 * Effect strengths are worked out on an inner 1-20 "intensity" scale; the Horror Mode
 * level the GM sets is mapped onto it:
 *   level 1      -> off (normal play)
 *   level 2      -> intensity 7 (vignette, blood and static already showing)
 *   level 10     -> intensity 20 (every effect at full strength)
 *   level 10-20  -> only the vignette keeps growing, up to VIGNETTE_MAX at 20
 */
export const HORROR_OVERLAY_START_LEVEL = 2;
export const HORROR_OVERLAY_FULL_LEVEL = 10;
export const HORROR_OVERLAY_START_INTENSITY = 7;
export const VIGNETTE_MAX = 1.6;

/** Intensity at which each effect first shows up. */
export const HORROR_OVERLAY_THRESHOLDS = Object.freeze({
  vignette: 2,
  blood: 3,
  static: 6,
  glitch: 12
});

/** Map a Horror Mode level (1-20) onto the 1-20 intensity scale. Level 1 is 0 (off). */
export function horrorIntensity(level) {
  if (level < HORROR_OVERLAY_START_LEVEL) return 0;
  const steps = HORROR_OVERLAY_FULL_LEVEL - HORROR_OVERLAY_START_LEVEL;
  const span = HORROR_LEVEL_MAX - HORROR_OVERLAY_START_INTENSITY;
  const progress = Math.min(1, (level - HORROR_OVERLAY_START_LEVEL) / steps);
  return HORROR_OVERLAY_START_INTENSITY + progress * span;
}

/** Past the full level, the vignette alone keeps closing in. */
function vignetteOverdrive(level) {
  if (level <= HORROR_OVERLAY_FULL_LEVEL) return 0;
  const progress = (level - HORROR_OVERLAY_FULL_LEVEL) / (HORROR_LEVEL_MAX - HORROR_OVERLAY_FULL_LEVEL);
  return progress * (VIGNETTE_MAX - 1);
}

/**
 * Where each blood splat sits, in the order they appear as horror rises.
 * x/y are % of the screen, size is vmin before scaling.
 */
export const BLOOD_SLOTS = Object.freeze([
  {x: 0, y: 0, rotate: 135, size: 46, flip: false},
  {x: 100, y: 100, rotate: -45, size: 50, flip: true},
  {x: 100, y: 0, rotate: 215, size: 40, flip: true},
  {x: 0, y: 100, rotate: 40, size: 44, flip: false},
  {x: 0, y: 48, rotate: 90, size: 34, flip: true},
  {x: 100, y: 58, rotate: -90, size: 36, flip: false},
  {x: 30, y: 0, rotate: 180, size: 30, flip: false},
  {x: 68, y: 100, rotate: 10, size: 32, flip: true},
  {x: 74, y: 0, rotate: 160, size: 28, flip: true},
  {x: 26, y: 100, rotate: -15, size: 30, flip: false},
  {x: 0, y: 78, rotate: 70, size: 26, flip: false},
  {x: 100, y: 22, rotate: -110, size: 26, flip: true}
]);

/** 0 below `start`, then climbs to 1 at intensity 20. */
export function ramp(intensity, start) {
  if (intensity < start) return 0;
  const span = HORROR_LEVEL_MAX - start;
  return span <= 0 ? 1 : Math.min(1, (intensity - start + 1) / (span + 1));
}

function round(value) {
  return Math.round(value * 1000) / 1000;
}

/** Turn a Horror Mode level (1-20) plus the GM's effect toggles into 0-1 strengths for the overlay. */
export function horrorOverlayState(value, toggles = ALL_HORROR_OVERLAY_EFFECTS) {
  const level = normalizeHorrorLevel(value);
  const intensity = horrorIntensity(level);
  const vignette = toggles.vignette
    ? ramp(intensity, HORROR_OVERLAY_THRESHOLDS.vignette) + vignetteOverdrive(level)
    : 0;
  const blood = toggles.blood ? ramp(intensity, HORROR_OVERLAY_THRESHOLDS.blood) : 0;
  const staticStrength = toggles.static ? ramp(intensity, HORROR_OVERLAY_THRESHOLDS.static) : 0;
  const glitch = toggles.glitch ? ramp(intensity, HORROR_OVERLAY_THRESHOLDS.glitch) : 0;
  return {
    level,
    vignette: round(vignette),
    blood: round(blood),
    bloodCount: blood > 0 ? Math.max(1, Math.round(blood * BLOOD_SLOTS.length)) : 0,
    static: round(staticStrength),
    glitch: round(glitch),
    // 14s apart when glitches first appear, about every 3s at full strength
    glitchIntervalSeconds: glitch > 0 ? round(14 - glitch * 11) : 0
  };
}
