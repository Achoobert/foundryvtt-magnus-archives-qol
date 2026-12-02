const STRESS_PATH = "system.settings.combat.stress.active";

function stressActive(actor) {
  return foundry.utils.getProperty(actor, STRESS_PATH) === true;
}

/** Turn stress on for every PC that has it off. Only the active GM writes. */
export async function enableStressOnExistingPCs() {
  if (!game.user.isGM || !(game.users.activeGM?.isSelf ?? true)) return 0;
  const updates = game.actors
    .filter((actor) => actor.type === "pc" && !stressActive(actor))
    .map((actor) => ({_id: actor.id, [STRESS_PATH]: true}));
  if (updates.length) await Actor.implementation.updateDocuments(updates);
  return updates.length;
}

export function registerStressHooks() {
  // New PCs start with stress on.
  Hooks.on("preCreateActor", (actor) => {
    if (actor.type !== "pc") return;
    actor.updateSource({[STRESS_PATH]: true});
  });

  // Keep it on: if someone turns it off, turn it back on.
  Hooks.on("updateActor", (actor, changes) => {
    if (actor.type !== "pc") return;
    if (foundry.utils.getProperty(changes, STRESS_PATH) !== false) return;
    if (!game.user.isGM || !(game.users.activeGM?.isSelf ?? true)) return;
    void actor.update({[STRESS_PATH]: true});
  });

  // Lock the checkbox on the PC sheet's settings tab.
  Hooks.on("renderActorSheet", (app, html) => {
    if (app.actor?.type !== "pc") return;
    const root = html instanceof HTMLElement ? html : html?.[0];
    const input = root?.querySelector(`input[name="${STRESS_PATH}"]`);
    if (!input) return;
    input.checked = true;
    input.disabled = true;
    input.dataset.tooltip = game.i18n.localize("MAGNUS_QOL.Locked");
  });
}
