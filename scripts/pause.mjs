import {MODULE_ID} from "./constants.mjs";

export const PAUSE_ICON = `modules/${MODULE_ID}/styles/owl.svg`;

/** Swap Foundry's spinning pause icon and "Game Paused" text for the owl and the show title. */
export function registerPauseHooks() {
  Hooks.on("renderGamePause", (_app, element) => {
    const img = element.querySelector("img");
    if (img) {
      img.src = PAUSE_ICON;
      img.classList.remove("fa-spin");
    }
    const caption = element.querySelector("figcaption");
    if (caption) caption.textContent = game.i18n.localize("MAGNUS_QOL.Pause");
  });
}
