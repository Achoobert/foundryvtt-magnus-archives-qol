import {MODULE_ID} from "../constants.mjs";
import {BLOOD_SLOTS, horrorOverlayState} from "./horror-overlay-state.mjs";

export const HORROR_LAYER_ID = "magnus-archives-horror-layer";

const BLOOD_PATH = `modules/${MODULE_ID}/assets/horror-blood.webp`;

// Small canvas stretched to the screen: cheap grain that still reads as tape noise.
const STATIC_WIDTH = 256;
const STATIC_HEIGHT = 144;
const STATIC_FPS = 24;
const STATIC_FPS_CALM = 6;

/**
 * Full-screen horror effects that sit on top of the map but under Foundry's UI.
 * The layer uses the canvas z-index, so Foundry's UI panels (higher z-index) paint over it.
 */
export class HorrorOverlay {
  #blood;
  #static;
  #state = null;
  #staticFrame = null;
  #glitchTimer = null;
  #glitchEndTimer = null;
  #bloodSrc;

  constructor(doc = document, bloodSrc = resolveRoute(BLOOD_PATH)) {
    this.#bloodSrc = bloodSrc;
    const root = doc.createElement("div");
    root.id = HORROR_LAYER_ID;
    root.className = "magnus-archives-horror-layer";
    root.setAttribute("aria-hidden", "true");

    const vignette = doc.createElement("div");
    vignette.className = "horror-vignette";

    this.#blood = doc.createElement("div");
    this.#blood.className = "horror-blood";

    this.#static = doc.createElement("canvas");
    this.#static.className = "horror-static";
    this.#static.width = STATIC_WIDTH;
    this.#static.height = STATIC_HEIGHT;

    const scanlines = doc.createElement("div");
    scanlines.className = "horror-scanlines";

    const glitch = doc.createElement("div");
    glitch.className = "horror-glitch";

    root.append(vignette, this.#blood, this.#static, scanlines, glitch);
    this.root = root;
  }

  /** Put the layer right after the map canvas; fall back to the top of <body>. */
  mount(doc = document) {
    if (this.root.isConnected) return;
    const stale = doc.getElementById(HORROR_LAYER_ID);
    if (stale && stale !== this.root) stale.remove();
    const board = doc.getElementById("board");
    if (board) board.after(this.root);
    else doc.body.prepend(this.root);
  }

  get state() {
    return this.#state;
  }

  apply(state) {
    this.#state = state;
    const root = this.root;
    root.dataset.horrorLevel = String(state.level);
    root.toggleAttribute("data-vignette", state.vignette > 0);
    root.toggleAttribute("data-blood", state.bloodCount > 0);
    root.toggleAttribute("data-static", state.static > 0);
    root.toggleAttribute("data-glitch", state.glitch > 0);
    // CSS can read the OS media query but not Foundry's Photosensitivity Mode, so hand it over
    root.toggleAttribute("data-calm", prefersReducedMotion());
    root.style.setProperty("--horror-vignette", String(state.vignette));
    root.style.setProperty("--horror-blood", String(state.blood));
    root.style.setProperty("--horror-static", String(state.static));
    root.style.setProperty("--horror-glitch", String(state.glitch));
    this.#syncBlood(state.bloodCount);
    if (state.static > 0) this.#startStatic();
    else this.#stopStatic();
    if (state.glitch > 0) this.#scheduleGlitch();
    else this.#stopGlitch();
  }

  destroy() {
    this.#stopStatic();
    this.#stopGlitch();
    this.root.remove();
  }

  #syncBlood(count) {
    const splats = this.#blood.children;
    while (splats.length > count) splats[splats.length - 1]?.remove();
    for (let index = splats.length; index < count; index += 1) {
      const slot = BLOOD_SLOTS[index];
      if (!slot) break;
      const img = this.#blood.ownerDocument.createElement("img");
      img.className = "horror-blood-splat";
      img.src = this.#bloodSrc;
      img.alt = "";
      img.decoding = "async";
      img.draggable = false;
      img.dataset.slot = String(index);
      img.style.setProperty("--slot-x", `${slot.x}%`);
      img.style.setProperty("--slot-y", `${slot.y}%`);
      img.style.setProperty("--slot-rotate", `${slot.rotate}deg`);
      img.style.setProperty("--slot-size", `${slot.size}vmin`);
      img.style.setProperty("--slot-flip", slot.flip ? "-1" : "1");
      this.#blood.append(img);
    }
  }

  #startStatic() {
    if (this.#staticFrame !== null) return;
    const view = this.root.ownerDocument.defaultView;
    if (!view?.requestAnimationFrame) return;
    const context = this.#static.getContext("2d");
    if (!context) return;
    const interval = 1000 / (prefersReducedMotion() ? STATIC_FPS_CALM : STATIC_FPS);
    const frame = context.createImageData(STATIC_WIDTH, STATIC_HEIGHT);
    const pixels = frame.data;
    let last = 0;
    const loop = (now) => {
      if (!this.root.isConnected) {
        this.#staticFrame = null;
        return;
      }
      if (now - last >= interval) {
        last = now;
        for (let i = 0; i < pixels.length; i += 4) {
          const value = Math.random() * 255;
          pixels[i] = value;
          pixels[i + 1] = value;
          pixels[i + 2] = value;
          pixels[i + 3] = 255;
        }
        context.putImageData(frame, 0, 0);
      }
      this.#staticFrame = view.requestAnimationFrame(loop);
    };
    this.#staticFrame = view.requestAnimationFrame(loop);
  }

  #stopStatic() {
    if (this.#staticFrame === null) return;
    this.root.ownerDocument.defaultView?.cancelAnimationFrame(this.#staticFrame);
    this.#staticFrame = null;
  }

  /** Random short tracking tears; the CSS animation runs while data-glitching is set. */
  #scheduleGlitch() {
    if (this.#glitchTimer !== null) return;
    if (prefersReducedMotion()) return;
    const next = () => {
      const interval = this.#state?.glitchIntervalSeconds ?? 0;
      if (interval <= 0) {
        this.#glitchTimer = null;
        return;
      }
      // Jitter each wait so tears don't land on a beat
      const wait = interval * (0.5 + Math.random()) * 1000;
      this.#glitchTimer = setTimeout(() => {
        this.root.setAttribute("data-glitching", "");
        this.#glitchEndTimer = setTimeout(
          () => {
            this.root.removeAttribute("data-glitching");
            this.#glitchEndTimer = null;
          },
          180 + Math.random() * 320
        );
        next();
      }, wait);
    };
    next();
  }

  #stopGlitch() {
    if (this.#glitchTimer !== null) clearTimeout(this.#glitchTimer);
    if (this.#glitchEndTimer !== null) clearTimeout(this.#glitchEndTimer);
    this.#glitchTimer = null;
    this.#glitchEndTimer = null;
    this.root.removeAttribute("data-glitching");
  }
}

function resolveRoute(path) {
  try {
    return foundry.utils.getRoute(path);
  } catch {
    return `/${path}`;
  }
}

/** Foundry's Photosensitivity Mode and the OS reduced-motion flag both calm the flicker. */
function prefersReducedMotion() {
  try {
    if (game.settings.get("core", "photosensitiveMode")) return true;
  } catch {
    // core setting not available very early in boot
  }
  return globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}
