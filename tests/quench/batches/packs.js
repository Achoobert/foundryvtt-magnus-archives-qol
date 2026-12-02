import {MODULE_ID} from "../helpers.js";

/** Expected document counts per pack (folders excluded). Update when content changes. */
const EXPECTED = {
  descriptors: 27,
  types: 4,
  foci: 32,
  "type-abilities": 186,
  "focus-abilities": 212,
  skills: 50,
  "example-characters": 1,
  "weapons-and-armors": 22,
  equipment: 56,
  cyphers: 52,
  "cypher-tables": 3,
  artefacts: 51,
  npcs: 65,
  "gm-macros": 3
};

const pack = (name) => game.packs.get(`${MODULE_ID}.${name}`);

export default function register(quench) {
  quench.registerBatch(
    `${MODULE_ID}.packs`,
    (context) => {
      const {describe, it, assert, after} = context;

      describe("compendium packs", () => {
        for (const [name, count] of Object.entries(EXPECTED)) {
          it(`${name} loads ${count} valid documents`, async () => {
            const p = pack(name);
            assert.exists(p, `pack ${name} should be registered`);
            const docs = await p.getDocuments();
            assert.equal(docs.length, count);
            if (p.documentName === "Item" || p.documentName === "Actor") {
              const types = new Set(game.documentTypes[p.documentName]);
              for (const doc of docs) assert.isTrue(types.has(doc.type), `${doc.name} has unknown type ${doc.type}`);
            }
          });
        }

        it("journal links all resolve", async () => {
          const broken = [];
          for (const name of ["descriptors", "types", "foci"]) {
            for (const entry of await pack(name).getDocuments()) {
              for (const page of entry.pages) {
                const html = await foundry.applications.ux.TextEditor.implementation.enrichHTML(page.text.content);
                const div = document.createElement("div");
                div.innerHTML = html;
                for (const a of div.querySelectorAll("a.content-link.broken"))
                  broken.push(`${entry.name}: ${a.textContent}`);
              }
            }
          }
          assert.deepEqual(broken, []);
        });

        it("cypher table draws resolve to cypher items", async () => {
          const table = (await pack("cypher-tables").getDocuments()).find((t) => t.name === "Random Cyphers");
          assert.exists(table);
          for (const result of table.results) {
            const item = await fromUuid(result.documentUuid);
            assert.equal(item?.type, "cypher", `${result.name} should link a cypher`);
          }
        });

        it("GM macros call this module's horror API", async () => {
          for (const macro of await pack("gm-macros").getDocuments()) {
            assert.include(macro.command, `game.modules.get("${MODULE_ID}").api.horror`);
          }
        });

        describe("importing", () => {
          const created = [];
          after(async () => {
            for (const doc of created) await doc.delete();
          });

          it("example character imports as a cyphersystem PC with its gear", async () => {
            const [source] = await pack("example-characters").getDocuments();
            const actor = await Actor.implementation.create(source.toObject());
            created.push(actor);
            assert.equal(actor.type, "pc");
            assert.equal(actor.system.basic.type, "Investigator");
            assert.equal(actor.system.pools.intellect.max, 14);
            assert.isAbove(actor.items.filter((i) => i.type === "skill").length, 0);
            assert.isAbove(actor.items.filter((i) => i.type === "attack").length, 0);
            assert.exists(actor.items.find((i) => i.type === "armor" && i.name === "Body armor"));
            assert.equal(actor.img, "icons/environment/people/cleric-orange.webp");
            const extraPool = actor.system.settings.general.additionalPool;
            assert.deepInclude(extraPool, {active: true, label: "The Eye", hasEdge: true});
            assert.isTrue(actor.system.settings.combat.stress.active);
          });

          it("weapon drops onto a PC as an attack", async () => {
            const actor = await Actor.implementation.create({name: "Pack test PC", type: "pc"});
            created.push(actor);
            const handgun = (await pack("weapons-and-armors").getDocuments()).find((i) => i.name === "Handgun");
            const [item] = await actor.createEmbeddedDocuments("Item", [handgun.toObject()]);
            assert.equal(item.type, "attack");
            assert.equal(item.system.basic.damage, 4);
          });
        });
      });
    },
    {displayName: "Magnus QoL: compendium packs"}
  );
}
