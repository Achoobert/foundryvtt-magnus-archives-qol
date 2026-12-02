import {HORROR_LEVEL_SETTING, MODULE_ID, SYSTEM_ID} from "./constants.mjs";
import {normalizeHorrorLevel} from "./horror/horror-mode.mjs";

export const OVERLAY_SETTINGS = Object.freeze([
  ["vignette", "horrorOverlayVignette", "Vignette"],
  ["blood", "horrorOverlayBlood", "Blood"],
  ["static", "horrorOverlayStatic", "Static"],
  ["glitch", "horrorOverlayGlitch", "Glitch"]
]);

export const HOOK_OVERLAY_SETTINGS_CHANGED = "magnusArchivesQolOverlaySettingsChanged";

export function registerSettings() {
  for (const [, key, label] of OVERLAY_SETTINGS) {
    game.settings.register(MODULE_ID, key, {
      name: `MAGNUS_QOL.Overlay.${label}.Name`,
      hint: `MAGNUS_QOL.Overlay.${label}.Hint`,
      scope: "world",
      config: true,
      type: Boolean,
      default: true,
      onChange: () => Hooks.callAll(HOOK_OVERLAY_SETTINGS_CHANGED, currentOverlayToggles())
    });
  }
}

export function currentOverlayToggles() {
  const toggles = {};
  for (const [effect, key] of OVERLAY_SETTINGS) {
    try {
      toggles[effect] = game.settings.get(MODULE_ID, key) !== false;
    } catch {
      toggles[effect] = true;
    }
  }
  return toggles;
}

export function currentHorrorLevel() {
  try {
    return normalizeHorrorLevel(game.settings.get(SYSTEM_ID, HORROR_LEVEL_SETTING));
  } catch {
    return 1;
  }
}
