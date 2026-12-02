import {MODULE_ID, createdDocsTracker, requireModuleActive, waitFor} from "../helpers.js";

const STRESS_PATH = "system.settings.combat.stress.active";

export default function register(quench) {
  quench.registerBatch(
    `${MODULE_ID}.stress`,
    (context) => {
      const {describe, it, assert, before} = context;
      const docs = createdDocsTracker(context);

      describe("stress on PC sheets", () => {
        before(() => requireModuleActive());

        it("new PCs start with stress on", async () => {
          const actor = await docs.createActor({name: "Quench Stress PC"});
          assert.isTrue(foundry.utils.getProperty(actor, STRESS_PATH));
        });

        it("NPCs are left alone", async () => {
          const actor = docs.track(await Actor.create({name: "Quench NPC", type: "npc"}));
          assert.notStrictEqual(foundry.utils.getProperty(actor, STRESS_PATH), true);
        });

        it("every existing PC has stress on", () => {
          const off = game.actors.filter((a) => a.type === "pc" && foundry.utils.getProperty(a, STRESS_PATH) !== true);
          assert.lengthOf(off, 0, `PCs with stress off: ${off.map((a) => a.name).join(", ")}`);
        });

        it("turns stress back on if a GM turns it off", async function () {
          if (!game.user.isGM) this.skip();
          const actor = await docs.createActor({name: "Quench Stress Revert PC"});
          await actor.update({[STRESS_PATH]: false});
          assert.isTrue(await waitFor(() => foundry.utils.getProperty(actor, STRESS_PATH) === true));
        });

        it("locks the checkbox on the PC sheet", async () => {
          const actor = await docs.createActor({name: "Quench Sheet PC"});
          const sheet = actor.sheet;
          sheet.render(true);
          assert.isTrue(await waitFor(() => sheet.rendered, 5000), "sheet should render");
          const root = sheet.element instanceof HTMLElement ? sheet.element : sheet.element?.[0];
          const input = root?.querySelector(`input[name="${STRESS_PATH}"]`);
          assert.exists(input, "stress checkbox should be on the settings tab");
          assert.isTrue(input.checked);
          assert.isTrue(input.disabled);
          await actor.sheet.close();
        });
      });
    },
    {displayName: "Magnus QoL: stress"}
  );
}
