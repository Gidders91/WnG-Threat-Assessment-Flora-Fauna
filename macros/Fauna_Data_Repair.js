// MACRO: Fauna Data Repair (run as GM)
// Fixes the Flora & Fauna compendiums in place. Safe to run again: anything already fixed is left alone.

const itemPack = game.packs.get("tg-taff.items");
const tablePack = game.packs.get("tg-taff.tables");
if (!itemPack || !tablePack) return ui.notifications.error("Fauna Data Repair: the Flora & Fauna module isn't active.");

const wasLocked = [itemPack.locked, tablePack.locked];
await itemPack.configure({ locked: false });
await tablePack.configure({ locked: false });

const items = await itemPack.getDocuments();
const findItem = name => items.find(i => i.name === name);
const report = [];

// What the beast weapons roll when they're added to a Threat, by script name.
// The swarm weapon is left out, because a Mob's extra dice do that work.
const WEAPON_ROLLS = {
  // 1d3 + 4, on top of Strength
  "Random Base Damage": `const rating = Math.floor(CONFIG.Dice.randomUniform() * 3) + 5;
await this.item.update({ "system.damage.base": rating });`,

  // 1d3 + 1
  "Random ED Damage": `const rating = Math.floor(CONFIG.Dice.randomUniform() * 3) + 2;
await this.item.update({ "system.damage.ed.base": rating });`,

  "Random AP": `const ranges = {
    "tiny": [-2, -2],
    "small": [-2, -2],
    "average": [-1, 0],
    "large": [-3, -1],
    "huge": [-4, -2],
    "gargantuan": [-4, -3]
};
const [min, max] = ranges[this.actor?.system.combat?.size] || ranges["average"];
const rating = Math.floor(CONFIG.Dice.randomUniform() * (max - min + 1)) + min;
await this.item.update({ "system.damage.ap.base": rating });`
};

async function fixItem(item, changes, note) {
  await item.update(changes);
  report.push(`${item.name}: ${note}`);
}

async function fixEffect(itemName, effectName, note, change) {
  const effect = findItem(itemName).effects.getName(effectName);
  const data = effect.toObject();
  if (change(data) === false) return;
  await effect.update({ disabled: data.disabled, "system.scriptData": data.system.scriptData });
  report.push(`${itemName}: ${note}`);
}

try {
  // ---------- Archetypes ----------
  for (const archetype of items.filter(i => i.type === "archetype")) {
    const { initiative, intellect } = archetype.system.attributes;
    if (intellect > initiative) await fixItem(archetype,
      { "system.attributes.initiative": intellect, "system.attributes.intellect": initiative }, "Initiative and Intellect swapped back");

    const wargear = archetype.toObject().system.wargear;
    const wrong = wargear.options.filter(o => findItem(o.name) && o.documentId !== findItem(o.name).id);
    if (wrong.length) {
      for (const option of wrong) option.documentId = findItem(option.name).id;
      await fixItem(archetype, { "system.wargear": wargear }, `wargear now points at ${wrong.map(o => o.name).join(", ")}`);
    }
  }

  // Species and ability links that only work in the original world
  for (const item of items.filter(i => ["archetype", "species"].includes(i.type))) {
    const { species, abilities } = item.toObject().system;
    const changes = {};
    for (const [key, field] of Object.entries({ species, abilities })) {
      const worldLinks = field?.list?.filter(ref => ref.uuid?.startsWith("Item.") && items.some(i => i.id === ref.id)) ?? [];
      if (!worldLinks.length) continue;
      for (const ref of worldLinks) ref.uuid = items.find(i => i.id === ref.id).uuid;
      changes[`system.${key}`] = field;
    }
    if (Object.keys(changes).length) await fixItem(item, changes, "links now point at the compendium");
  }

  // ---------- Traits ----------
  for (const [trait, effect] of [["Swift", "Swift (2)"], ["Thermal Adaptation [Heat]", "Thermal Adaptation [Heat] (2)"]]) {
    await fixEffect(trait, effect, "second stage is off by default", data => {
      if (data.disabled) return false;
      data.disabled = true;
    });
  }

  await fixEffect("Deterrent", "Deterrent (1)", "+2 DN now hits attackers instead of the creature itself", data => {
    if (data.system.scriptData[0].options.targeter) return false;
    data.system.scriptData[0].options.targeter = true;
  });

  await fixEffect("Deathdweller", "Deathdweller (1)", "Rad immunity now cancels the Rad bonus", data => {
    const script = data.system.scriptData[0];
    if (!script.script.includes("==")) return false;
    script.script = "args.fields.damageDice.addValue -= parseInt(args.weapon?.traitList.rad?.rating) || 0;";
  });

  await fixEffect("Fade-Kind", "Set DN", "Fear DN is rolled once instead of on every sheet refresh", data => {
    const script = data.system.scriptData[0];
    if (script.trigger === "onCreate") return false;
    script.trigger = "onCreate";
    script.script = `await this.item.update({ "system.test.dn": Math.floor(CONFIG.Dice.randomUniform() * 3) });`;
  });

  const silicate = findItem("Silicate");
  const description = silicate.system.description.replace("@UUID[Item.kujABpqkTzfiFkxc]", `@UUID[${findItem("Natural Armour").uuid}]`);
  if (description !== silicate.system.description) await fixItem(silicate, { "system.description": description }, "Natural Armour link repaired");

  // ---------- Weapons ----------
  for (const weapon of ["Claws or Fangs", "Sharp Claws or Fangs", "Beak or Talons", "Hooves, Horns, or Heavy Paws"]) {
    await fixEffect(weapon, weapon, "new damage, ED and AP rolls", data => {
      const outdated = data.system.scriptData.filter(s => WEAPON_ROLLS[s.label] && WEAPON_ROLLS[s.label] !== s.script);
      for (const script of outdated) script.script = WEAPON_ROLLS[script.label];
      return outdated.length > 0;
    });
  }

  // ---------- Jungle World ----------
  if (!findItem("Jungle World")) {
    const { img, folder } = findItem("Ice World").toObject();
    await Item.create({ name: "Jungle World", type: "faction", img, folder }, { pack: itemPack.collection });
    report.push("Jungle World: faction added");
  }

  // ---------- Base Profile table ----------
  const table = await tablePack.getDocument("4BLMT7ROEdEsEFEY");
  const results = table.results.filter(r => findItem(r.name) && r.documentUuid !== findItem(r.name).uuid);
  if (results.length) {
    await table.updateEmbeddedDocuments("TableResult", results.map(r => ({ _id: r.id, documentUuid: findItem(r.name).uuid })));
    report.push(`${table.name}: ${results.length} links now point at the compendium`);
  }
}
finally {
  await itemPack.configure({ locked: wasLocked[0] });
  await tablePack.configure({ locked: wasLocked[1] });
}

ChatMessage.create({
  whisper: ChatMessage.getWhisperRecipients("GM"),
  content: `<h3>Fauna Data Repair</h3>${report.length ? `<ul>${report.map(r => `<li>${r}</li>`).join("")}</ul>` : "<p>Nothing left to fix.</p>"}`
});
