import registerModuleBatch from "./batches/module.js";
import registerHorrorBatch from "./batches/horror.js";
import registerSettingsBatch from "./batches/settings.js";
import registerLocalizationBatch from "./batches/localization.js";
import registerStressBatch from "./batches/stress.js";
import registerLandingBatch from "./batches/landing.js";

const BATCH_REGISTRARS = [
  registerModuleBatch,
  registerHorrorBatch,
  registerSettingsBatch,
  registerLocalizationBatch,
  registerStressBatch,
  registerLandingBatch
];

Hooks.on("quenchReady", (quench) => {
  for (const register of BATCH_REGISTRARS) register(quench);
});
