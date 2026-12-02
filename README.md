# Magnus Archives QoL for Cypher System

Opinionated Foundry VTT module that sets up the [Cypher System](https://github.com/mrkwnzl/cyphersystem-foundryvtt) for a Magnus Archives game. Needs to be added to <https://foundryvtt.com/packages/cyphersystem/>

Much thanks to the actual maintainers. This essentially a playlist of other mods, changing some settings, and re-labeling some UI to make the system more intuitive for those starting with the MG.

## What it does

- **Horror Mode overlay.** GM Intrusion Range sets a screen overlay on every client: dark vignette, blood, VCR static, tracking glitches, and heartbeat pulses. Each effect has a toggle settings.
- **Horror Mode naming.** "GM Intrusion Range" is renamed "Horror Mode" in the token controls and its window, with a skull icon.
- **Pinned settings.** `cyphersystem.useGlobalGMIRange` is kept on and `cyphersystem.diceTray` is kept on the left of the sheet.
- **Stress.** Stress is on for every PC sheet
- **Landing scene.** If the world has no scenes, the GM imports "Tabletop" from the Cypher System scene compendium and activates it.
- **Required modules:** Dice Tray (`dice-calculator`), Dice So Nice, Modern Names.

## Macros

```js
const horror = game.modules.get("magnus-archives-qol").api.horror;
horror.level(); // current level
await horror.increase(1);
await horror.decrease(1);
await horror.set(8);
await horror.end(); // back to 1
```

## Development

```sh
pnpm install
cp fvtt.config.example.js fvtt.config.js   # fill in userDataPath etc.
pnpm dev:sync            # copy the module into Data/modules/magnus-archives-qol
pnpm watch               # same, on every save
pnpm test:quench:sync    # copy tests/quench into Data/modules/magnus-archives-qol-quench-tests
pnpm test:e2e            # headless Cypress: runs every Quench batch in the test world
pnpm format
```

The test world (`testWorldName`, default `magnusarchivesv1`) must run the `cyphersystem` system and have these enabled: this module, `dice-calculator`, `dice-so-nice`, `modern-names`, `quench`, `magnus-archives-qol-quench-tests`.
