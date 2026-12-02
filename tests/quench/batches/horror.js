import {LAYER_ID, MODULE_ID, SYSTEM_ID, api, requireModuleActive, waitFor} from "../helpers.js";

const EFFECT_KEYS = ["horrorOverlayVignette", "horrorOverlayBlood", "horrorOverlayStatic", "horrorOverlayGlitch"];

const layer = () => document.getElementById(LAYER_ID);

async function setLevelAndWait(level) {
  await api().horror.set(level, {notify: false});
  return waitFor(() => layer()?.dataset.horrorLevel === String(level));
}

export default function register(quench) {
  quench.registerBatch(
    `${MODULE_ID}.horror`,
    (context) => {
      const {describe, it, assert, before, after} = context;
      let originalLevel = 1;

      describe("overlay state", () => {
        it("ramps each effect in at its threshold", () => {
          const state = api().horrorOverlayState;
          const at = (level) => state(level);
          assert.equal(at(1).vignette, 0);
          assert.isAbove(at(2).vignette, 0);
          assert.equal(at(2).blood, 0);
          assert.isAbove(at(3).blood, 0);
          assert.equal(at(5).static, 0);
          assert.isAbove(at(6).static, 0);
          assert.equal(at(11).glitch, 0);
          assert.isAbove(at(12).glitch, 0);
          const max = at(20);
          assert.deepInclude(max, {vignette: 1, blood: 1, static: 1, glitch: 1, bloodCount: 12});
        });

        it("clamps out of range levels", () => {
          const state = api().horrorOverlayState;
          assert.equal(state(0).level, 1);
          assert.equal(state(99).level, 20);
          assert.equal(state("nonsense").level, 1);
        });
      });

      describe("overlay layer", () => {
        before(async () => {
          requireModuleActive();
          originalLevel = api().horror.level();
          if (game.user.isGM) for (const key of EFFECT_KEYS) await game.settings.set(MODULE_ID, key, true);
        });

        after(async () => {
          if (game.user.isGM) await api().horror.set(originalLevel, {notify: false});
        });

        it("is mounted over the map and lets clicks through", () => {
          const el = layer();
          assert.exists(el, "layer should be mounted on ready");
          const style = getComputedStyle(el);
          assert.equal(style.position, "fixed");
          assert.equal(style.pointerEvents, "none");
        });

        it("reads its level from the base system's global GMI range", async function () {
          if (!game.user.isGM) this.skip();
          await game.settings.set(SYSTEM_ID, "globalGMIRange", 7);
          assert.isTrue(await waitFor(() => layer()?.dataset.horrorLevel === "7"), "layer should follow the setting");
          assert.equal(api().horror.level(), 7);
        });

        it("shows nothing at level 1", async function () {
          if (!game.user.isGM) this.skip();
          assert.isTrue(await setLevelAndWait(1));
          for (const flag of ["data-vignette", "data-blood", "data-static", "data-glitch"]) {
            assert.isFalse(layer().hasAttribute(flag), `${flag} should be off`);
          }
        });

        it("adds effects as horror rises", async function () {
          if (!game.user.isGM) this.skip();
          const expected = [
            [2, ["data-vignette"], ["data-blood"]],
            [3, ["data-vignette", "data-blood"], ["data-static"]],
            [6, ["data-static"], ["data-glitch"]],
            [12, ["data-glitch"], []]
          ];
          for (const [level, on, off] of expected) {
            assert.isTrue(await setLevelAndWait(level), `layer should reach level ${level}`);
            for (const flag of on) assert.isTrue(layer().hasAttribute(flag), `${flag} on at ${level}`);
            for (const flag of off) assert.isFalse(layer().hasAttribute(flag), `${flag} off at ${level}`);
          }
        });

        it("fills in everything at level 20", async function () {
          if (!game.user.isGM) this.skip();
          assert.isTrue(await setLevelAndWait(20));
          assert.equal(layer().querySelectorAll(".horror-blood-splat").length, 12);
          assert.exists(layer().querySelector("canvas.horror-static"));
        });

        it("drops an effect when the GM switches it off", async function () {
          if (!game.user.isGM) this.skip();
          await game.settings.set(MODULE_ID, "horrorOverlayBlood", false);
          assert.isTrue(await waitFor(() => !layer().hasAttribute("data-blood")));
          assert.equal(layer().querySelectorAll(".horror-blood-splat").length, 0);
          assert.isTrue(layer().hasAttribute("data-static"), "other effects stay on");
          await game.settings.set(MODULE_ID, "horrorOverlayBlood", true);
        });

        it("increase, decrease and end move the level", async function () {
          if (!game.user.isGM) this.skip();
          await api().horror.set(5, {notify: false});
          assert.equal(await api().horror.increase(), 6);
          assert.equal(await api().horror.decrease(2), 4);
          assert.equal(await api().horror.end(), 1);
          assert.isTrue(await waitFor(() => layer().dataset.horrorLevel === "1"));
        });
      });
    },
    {displayName: "Magnus QoL: Horror Mode overlay"}
  );
}
