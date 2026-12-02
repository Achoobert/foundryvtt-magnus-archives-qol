import {DEFAULT_SETTINGS, FORCED_SETTINGS, SYSTEM_ID} from "./constants.mjs";

const FORCED_KEYS = new Map(Object.entries(FORCED_SETTINGS).map(([key, value]) => [`${SYSTEM_ID}.${key}`, value]));

function isResponsibleGM() {
  return game.user.isGM && (game.users.activeGM?.isSelf ?? true);
}

/** Write every forced setting that drifted from its pinned value. */
export async function applyForcedSettings() {
  if (!isResponsibleGM()) return;
  for (const [key, value] of Object.entries(FORCED_SETTINGS)) {
    if (game.settings.get(SYSTEM_ID, key) !== value) await game.settings.set(SYSTEM_ID, key, value);
  }
}

function rootElement(html) {
  return html instanceof HTMLElement ? html : html?.[0];
}

/** Change the default of base system settings. Runs at init, after the system registers them. */
export function applyDefaultSettings() {
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    const config = game.settings.settings.get(`${SYSTEM_ID}.${key}`);
    if (config) config.default = value;
    else console.warn(`${SYSTEM_ID}.${key} is not registered; default not changed.`);
  }
}

export function registerForcedSettingsHooks() {
  // Someone flipped a pinned setting (settings window, GMI form toggle, macro): put it back.
  // A setting still at its default has no document yet, so its first write is a create.
  const revert = (setting) => {
    if (!FORCED_KEYS.has(setting?.key)) return;
    if (!isResponsibleGM()) return;
    const [, key] = setting.key.split(".");
    const pinned = FORCED_KEYS.get(setting.key);
    if (game.settings.get(SYSTEM_ID, key) !== pinned) void game.settings.set(SYSTEM_ID, key, pinned);
  };
  Hooks.on("createSetting", revert);
  Hooks.on("updateSetting", revert);

  // Lock the pinned inputs in Configure Settings.
  Hooks.on("renderSettingsConfig", (_app, html) => {
    const root = rootElement(html);
    if (!root) return;
    const note = game.i18n.localize("MAGNUS_QOL.Locked");
    for (const key of FORCED_KEYS.keys()) {
      for (const input of root.querySelectorAll(`[name="${key}"]`)) {
        input.disabled = true;
        input.dataset.tooltip = note;
        const group = input.closest(".form-group");
        if (group && !group.querySelector(".magnus-qol-locked")) {
          const hint = document.createElement("p");
          hint.className = "hint magnus-qol-locked";
          hint.textContent = note;
          group.append(hint);
        }
      }
    }
  });

  // The Horror Mode (GMI range) window has a global/individual toggle; hide it.
  Hooks.on("renderGMIRangeSheet", (_app, html) => {
    rootElement(html)
      ?.querySelectorAll(".toggle-global-gmi-range")
      .forEach((toggle) => toggle.remove());
  });
}
