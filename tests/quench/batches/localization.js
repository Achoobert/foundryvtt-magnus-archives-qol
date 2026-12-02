import {MODULE_ID} from "../helpers.js";

export default function register(quench) {
  quench.registerBatch(
    `${MODULE_ID}.localization`,
    (context) => {
      const {describe, it, assert} = context;
      describe("Horror Mode naming", () => {
        it("renames GM Intrusion Range to Horror Mode", () => {
          assert.equal(game.i18n.localize("CYPHERSYSTEM.GMIRange"), "Horror Mode");
        });

        it("relabels the token scene control button", () => {
          const tool = ui.controls?.controls?.tokens?.tools?.gmiRange;
          assert.exists(tool, "gmiRange tool should exist on the token controls");
          assert.equal(tool.title, "Horror Mode");
          assert.include(tool.icon, "fa-skull");
        });
      });
    },
    {displayName: "Magnus QoL: naming"}
  );
}
