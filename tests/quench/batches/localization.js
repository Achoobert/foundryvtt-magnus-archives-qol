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

      describe("pause banner", () => {
        it("shows the owl and the show title", async () => {
          await ui.pause.render({force: true});
          const img = ui.pause.element.querySelector("img");
          assert.include(img.getAttribute("src"), "magnus-archives-qol/styles/owl.svg");
          assert.isFalse(img.classList.contains("fa-spin"));
          assert.equal(ui.pause.element.querySelector("figcaption").textContent, "The Magnus Archives");
        });
      });
    },
    {displayName: "Magnus QoL: naming"}
  );
}
