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
        it("is off at level 1 and starts at level 2", () => {
          const state = api().horrorOverlayState;
          assert.deepInclude(state(1), {vignette: 0, blood: 0, static: 0, glitch: 0, bloodCount: 0});
          const start = state(2);
          assert.isAbove(start.vignette, 0, "vignette at 2");
          assert.isAbove(start.blood, 0, "blood at 2");
          assert.isAbove(start.static, 0, "static at 2");
          assert.equal(start.glitch, 0, "glitch waits until 6");
          assert.isAbove(state(6).glitch, 0, "glitch at 6");
        });

        it("reaches full strength at level 10", () => {
          assert.deepInclude(api().horrorOverlayState(10), {
            vignette: 1,
            blood: 1,
            static: 1,
            glitch: 1,
            bloodCount: 12
          });
        });

        it("only the vignette grows from 10 to 20", () => {
          const state = api().horrorOverlayState;
          const full = state(10);
          let previous = full.vignette;
          for (let level = 11; level <= 20; level += 1) {
            const s = state(level);
            assert.isAbove(s.vignette, previous, `vignette grows at ${level}`);
            assert.include(s, {blood: full.blood, static: full.static, glitch: full.glitch, bloodCount: 12});
            previous = s.vignette;
          }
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
            [2, ["data-vignette", "data-blood", "data-static"], ["data-glitch"]],
            [5, ["data-vignette", "data-blood", "data-static"], ["data-glitch"]],
            [6, ["data-glitch"], []]
          ];
          for (const [level, on, off] of expected) {
            assert.isTrue(await setLevelAndWait(level), `layer should reach level ${level}`);
            for (const flag of on) assert.isTrue(layer().hasAttribute(flag), `${flag} on at ${level}`);
            for (const flag of off) assert.isFalse(layer().hasAttribute(flag), `${flag} off at ${level}`);
          }
        });

        it("fills in everything at level 10", async function () {
          if (!game.user.isGM) this.skip();
          assert.isTrue(await setLevelAndWait(10));
          assert.equal(layer().querySelectorAll(".horror-blood-splat").length, 12);
          assert.exists(layer().querySelector("canvas.horror-static"));
        });

        it("keeps darkening the vignette up to level 20", async function () {
          if (!game.user.isGM) this.skip();
          assert.isTrue(await setLevelAndWait(10));
          const at10 = Number(layer().style.getPropertyValue("--horror-vignette"));
          assert.isTrue(await setLevelAndWait(20));
          const at20 = Number(layer().style.getPropertyValue("--horror-vignette"));
          assert.isAbove(at20, at10);
          assert.equal(layer().querySelectorAll(".horror-blood-splat").length, 12);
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
