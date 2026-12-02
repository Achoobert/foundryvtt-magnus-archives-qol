import {MODULE_ID} from "../helpers.js";

export default function register(quench) {
  quench.registerBatch(
    `${MODULE_ID}.landing`,
    (context) => {
      const {describe, it, assert} = context;
      describe("landing scene", () => {
        it("the world has at least one scene", () => {
          assert.isAbove(game.scenes.size, 0, "a landing scene should be imported into an empty world");
        });

        it("a scene is active so players don't land on a blank canvas", () => {
          assert.exists(game.scenes.active, "an active scene");
        });

        it("the base system scene compendium has a Tabletop scene", async () => {
          const pack = game.packs.get("cyphersystem.scenes");
          assert.exists(pack);
          const names = [...(await pack.getIndex())].map((e) => e.name);
          assert.isTrue(
            names.some((name) => name.startsWith("Tabletop")),
            `Tabletop scene missing; pack has: ${names.join(", ")}`
          );
        });
      });
    },
    {displayName: "Magnus QoL: landing scene"}
  );
}
