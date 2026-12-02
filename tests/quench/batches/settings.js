import {MODULE_ID, SYSTEM_ID, waitFor} from "../helpers.js";

const FORCED = {useGlobalGMIRange: true, diceTray: 1};

export default function register(quench) {
  quench.registerBatch(
    `${MODULE_ID}.settings`,
    (context) => {
      const {describe, it, assert} = context;
      describe("forced base system settings", () => {
        for (const [key, value] of Object.entries(FORCED)) {
          it(`${SYSTEM_ID}.${key} is ${value}`, () => {
            assert.strictEqual(game.settings.get(SYSTEM_ID, key), value);
          });
        }

        it("puts useGlobalGMIRange back when it is turned off", async function () {
          if (!game.user.isGM) this.skip();
          await game.settings.set(SYSTEM_ID, "useGlobalGMIRange", false);
          const restored = await waitFor(() => game.settings.get(SYSTEM_ID, "useGlobalGMIRange") === true, 1500);
          assert.isTrue(restored, "module should revert the change");
        });

        it("puts diceTray back when it is changed", async function () {
          if (!game.user.isGM) this.skip();
          await game.settings.set(SYSTEM_ID, "diceTray", 0);
          const restored = await waitFor(() => game.settings.get(SYSTEM_ID, "diceTray") === 1, 1500);
          assert.isTrue(restored, "module should revert the change");
        });
      });

      describe("changed base system defaults", () => {
        it("defaults the sheet background to paper", () => {
          const config = game.settings.settings.get(`${SYSTEM_ID}.sheetCustomizationBackgroundImage`);
          assert.strictEqual(config?.default, "paper");
        });
      });
    },
    {displayName: "Magnus QoL: forced settings"}
  );
}
