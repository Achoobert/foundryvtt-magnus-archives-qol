/** Rebrand the base system's GM Intrusion Range button as Horror Mode. */
export function registerSceneControlHooks() {
  Hooks.on("getSceneControlButtons", (controls) => {
    const tool = controls?.tokens?.tools?.gmiRange;
    if (!tool) return;
    tool.title = game.i18n.localize("CYPHERSYSTEM.GMIRange");
    tool.icon = "fa-solid fa-skull";
  });
}
