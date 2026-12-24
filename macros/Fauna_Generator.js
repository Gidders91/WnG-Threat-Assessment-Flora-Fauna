// MACRO: W&G Fauna Generator v10.2 (Foundry V14, W&G 8.3)
// Attributes = archetype + size + random bonus + traits. Everything else is worked out from them, so nothing is padded.
// Run the Fauna Data Repair macro once before using this version.

const RANDOM = "Random Roll";
const TOKEN_IMG = "modules/wng-core/assets/tokens/scum-generic.webp";
const KEYWORD_IMG = "modules/wng-core/assets/factions/scum.svg";

// Rolled separately for every attribute: 0 to 3 extra
const RANDOM_BONUS = "1d4 - 1";

const PROFILE_TABLE = "4BLMT7ROEdEsEFEY";
const SIZE_TABLE = "qjxollVUUO37siIU";

// Attributes, skills, tier and abilities come from the archetype item of the same name
const PROFILES = {
  "Avian Beast":     { traits: "3j6EudJF9NJBf0U3", weapon: "Beak or Talons",                 weaponSkill:  0, wounds: 3, speed: -1, fly: 10 },
  "Herd Beast":      { traits: "DSNKfjbTvRna9p0l", weapon: "Hooves, Horns, or Heavy Paws",   weaponSkill: -2, wounds: 5, speed:  1 },
  "Predator":        { traits: "dEttldBNkZS8EYOq", weapon: "Claws or Fangs",                 weaponSkill:  1, wounds: 5, speed: -1 },
  "Scavenger":       { traits: "nupmxUb9WFI3ente", weapon: "Claws or Fangs",                 weaponSkill:  0, wounds: 3, speed:  0 },
  "Verminous Swarm": { traits: "KqMhsGIGI7bkhNVX", weapon: "Tiny Fangs, Claws, or Stingers", weaponSkill: -1, speed: -1, swarm: true }
};

// A swarm is a Mob of Tiny creatures, so its size roll only sets how many there are (mob)
const SIZES = {
  "Tiny":       { strength: -2, toughness: -2, agility:  0, wounds: -4, tier: -1, mob:   5 },
  "Small":      { strength: -1, toughness: -1, agility:  0, wounds: -2, tier:  0, mob:  10 },
  "Average":    { strength:  0, toughness:  0, agility:  0, wounds:  0, tier:  1, mob:  20 },
  "Large":      { strength:  1, toughness:  1, agility: -1, wounds:  4, tier:  2, mob:  35 },
  "Huge":       { strength:  1, toughness:  2, agility: -1, wounds:  8, tier:  3, mob:  50 },
  "Gargantuan": { strength:  2, toughness:  2, agility: -2, wounds: 15, tier:  4, mob: 100 }
};

const WORLDS = {
  "Death World":     "QN6nqzRfmIV33hva",
  "Desert World":    "DkTGs1Ru3y0s45WZ",
  "Ice World":       "TaiY0aTS1RSetDYK",
  "Jungle World":    "o3gyJdLeRHPApMFF",
  "Ocean World":     "FDvzVMlSMMhM07Qu",
  "Temperate World": "Zbu2UXaj5sYAHGIz",
  "Volcanic World":  "lQpTbQ7EEF56cjC9"
};

// Skills a beast relies on. These gain +1 rating per Tier.
const BEAST_SKILLS = ["athletics", "awareness", "stealth", "survival", "weaponSkill"];

// ---------- Compendiums ----------
const tablePack = game.packs.get("tg-taff.tables");
const itemPack = game.packs.get("tg-taff.items");
if (!tablePack || !itemPack) return ui.notifications.error("Fauna Generator: the Flora & Fauna module isn't active.");

const packItems = await itemPack.getDocuments();
const findItem = name => packItems.find(i => i.name === name);
const rollTable = async table => (await table.roll()).results[0];
const randomFrom = list => list[Math.floor(CONFIG.Dice.randomUniform() * list.length)];

function toItem(doc) {
  const data = doc.toObject();
  delete data._id;
  return data;
}

// ---------- Dialog ----------
const select = (name, options) => `<select name="${name}">${[RANDOM, ...options].map(o => `<option>${o}</option>`).join("")}</select>`;

const input = await foundry.applications.api.Dialog.wait({
  window: { title: "W&G Fauna Generator", icon: "fa-solid fa-paw" },
  position: { width: 400 },
  content: `
    <div class="form-group"><label>Name</label><input type="text" name="name" placeholder="Auto"></div>
    <div class="form-group"><label>Profile</label>${select("profile", Object.keys(PROFILES))}</div>
    <div class="form-group"><label>Size</label>${select("size", Object.keys(SIZES))}</div>
    <div class="form-group"><label>World</label>${select("world", Object.keys(WORLDS))}</div>
    <div class="form-group"><label>Summary to chat</label><input type="checkbox" name="chat" checked></div>`,
  buttons: [
    { action: "generate", label: "Generate", icon: "fa-solid fa-dice", default: true,
      callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object },
    { action: "cancel", label: "Cancel" }
  ]
});
if (!input || input === "cancel") return;

// ---------- Profile, size and world ----------
const profileName = input.profile === RANDOM ? (await rollTable(await tablePack.getDocument(PROFILE_TABLE))).name : input.profile;
const sizeName = input.size === RANDOM ? (await rollTable(await tablePack.getDocument(SIZE_TABLE))).name : input.size;
const worldName = input.world === RANDOM ? randomFrom(Object.keys(WORLDS)) : input.world;

const profile = PROFILES[profileName];
const rolledSize = SIZES[sizeName];
const archetype = findItem(profileName);
const species = findItem("Beast");
if (!profile || !rolledSize || !archetype || !species) return ui.notifications.error(`Fauna Generator: can't build "${sizeName} ${profileName}".`);

const size = profile.swarm ? { tier: 0 } : rolledSize;
const tier = Math.clamp(archetype.system.tier + size.tier, 1, 5);

// ---------- Traits ----------
// Second-stage effects are either switched off in the compendium or marked "(2)"
const isSecondStage = effect => effect.disabled || effect.name.includes("(2)");
const linksIn = doc => [...doc.system.description.matchAll(/@UUID\[([^\]]+)\]/g)].map(match => match[1]);

function maxStacks(doc) {
  if (doc.name === "Armoured") return 4;
  return doc.effects.some(isSecondStage) || linksIn(doc).filter(uuid => uuid.includes("RollTable")).length > 1 ? 2 : 1;
}

const traits = new Map();
async function rollTrait(table) {
  // Re-roll a trait that can't stack any further (Koronus Bestiary p.139)
  for (let attempt = 0; attempt < 20; attempt++) {
    const doc = await fromUuid((await rollTable(table)).documentUuid);
    if (doc instanceof RollTable) return rollTrait(doc);
    const trait = traits.get(doc.name) ?? { doc, count: 0 };
    if (trait.count >= maxStacks(doc)) continue;
    trait.count++;
    return traits.set(doc.name, trait);
  }
}

const profileTraits = await tablePack.getDocument(profile.traits);
const worldTraits = await tablePack.getDocument(WORLDS[worldName]);
await rollTrait(profileTraits);
await rollTrait(profileTraits);
await rollTrait(worldTraits);
if (worldName === "Death World") await rollTrait(worldTraits);

// ---------- Items ----------
const faction = findItem(worldName);
const items = [archetype, species].map(toItem);
items.push(faction ? toItem(faction) : { name: worldName, type: "faction" });

for (const { id } of [...species.system.abilities.list, ...archetype.system.abilities.list]) {
  const ability = packItems.find(i => i.id === id);
  if (ability) items.push(toItem(ability));
}

const keywords = new Set(["BEAST", "XENOS", worldName.replace(" World", "").toUpperCase()]);
if (profile.swarm) keywords.add("SWARM");
if (traits.has("Warped")) keywords.add("CHAOS").add("WARP");
for (const name of keywords) items.push({ type: "keyword", name, img: KEYWORD_IMG });

const onHitEffects = [];
const granted = new Set();
let armourSources = 0;

for (const { doc, count } of traits.values()) {
  const trait = toItem(doc);
  for (const effect of trait.effects) {
    const second = isSecondStage(effect);
    if (effect.system.transferData.type === "damage") {
      // On-hit effects only work from the weapon that hits, and the second stage replaces the first
      effect.disabled = second !== count > 1;
      if (!effect.disabled) onHitEffects.push(effect);
    }
    // Extra Armoured rolls are added below, once Natural Armour has rolled its rating
    else effect.disabled = second && (count < 2 || doc.name === "Armoured");
  }
  items.push(trait);

  // Anything a trait's text links to comes with it: items are added, tables are rolled once per stack
  let tablesLeft = count;
  for (const uuid of linksIn(doc)) {
    let linked = await fromUuid(uuid);
    if (linked instanceof RollTable) linked = tablesLeft-- > 0 ? await fromUuid((await rollTable(linked)).documentUuid ?? "") : null;
    if (!linked) continue;
    if (linked.name === "Natural Armour") armourSources += count;
    if (granted.has(linked.name)) continue;
    granted.add(linked.name);
    items.push(toItem(linked));
  }
}

// ---------- Actor ----------
const sizeChange = {};
const randomBonus = {};
const attributes = {};
for (const [key, base] of Object.entries(archetype.system.attributes)) {
  sizeChange[key] = Math.max(size[key] ?? 0, 1 - base); // never below 1
  randomBonus[key] = (await new Roll(RANDOM_BONUS).evaluate()).total;
  attributes[key] = { base, rating: sizeChange[key] + randomBonus[key] };
}

const skills = {};
for (const [key, base] of Object.entries(archetype.system.skills)) {
  const rating = BEAST_SKILLS.includes(key) ? tier + (key === "weaponSkill" ? profile.weaponSkill : 0) : 0;
  skills[key] = { base: base ?? 0, rating: Math.max(rating, 0) };
}

// Adversary up to its own Tier, Elite one above, Troop beyond that. Swarms are always Troops.
const threat = {};
["first", "second", "third", "fourth", "fifth"].forEach((key, i) => {
  threat[key] = profile.swarm || i > tier ? "T" : i === tier ? "E" : "A";
});

const actor = await Actor.create({
  name: input.name?.trim() || `${sizeName} ${profileName}`,
  type: "threat",
  img: TOKEN_IMG,
  prototypeToken: { texture: { src: TOKEN_IMG } },
  system: {
    attributes,
    skills,
    combat: { size: profile.swarm ? "tiny" : sizeName.toLowerCase(), speed: 5 + tier + profile.speed, fly: profile.fly ?? 0 },
    bio: { threat },
    ...(profile.swarm ? { mob: { value: rolledSize.mob } } : {})
  }
});

// Items go on after the actor so their own scripts run. appliedArchetype stops the "Apply Archetype?" popup.
await actor.createEmbeddedDocuments("Item", items, { appliedArchetype: true });

// Weapons come last, so they use the finished Strength
const weapons = [toItem(findItem(profile.weapon))];
if (traits.has("Projectile Attack")) weapons.push({
  name: "Spines / Acid Spit / Quills",
  type: "weapon",
  system: {
    rarity: "common", category: "ranged",
    damage: { base: actor.system.attributes.strength.total, bonus: 8, ed: { base: 1 } },
    range: { short: 12, medium: 24, long: 36, melee: 0 }
  }
});
for (const weapon of weapons) {
  weapon.system.equipped = true;
  weapon.effects = [...(weapon.effects ?? []), ...onHitEffects];
}
await actor.createEmbeddedDocuments("Item", weapons);

// Natural Armour rolls its own rating just after it's added, so wait for that before adding to it
const armour = actor.items.getName("Natural Armour");
for (let i = 0; armour && !armour.system.rating && i < 40; i++) await new Promise(resolve => setTimeout(resolve, 50));
if (armourSources > 1) await armour.update({ "system.rating": Math.min(8, armour.system.rating + 2 * (armourSources - 1)) });

// The system doesn't work these out for Threats. Corebook p.37: Wounds = Tier x2 + Toughness, Shock = Willpower + Tier.
// Each creature in a Mob has 1 Wound (p.325).
const total = actor.system.attributes;
const { wounds, shock } = actor.system.combat;
await actor.update({
  "system.combat.wounds.max": profile.swarm ? 1 : Math.max(2, total.toughness.total + tier * 2 + size.wounds + profile.wounds + wounds.bonus),
  "system.combat.shock.max": total.willpower.total + tier + shock.bonus
});

actor.sheet.render(true);

// ---------- Summary ----------
if (input.chat) {
  const { combat } = actor.system;
  const signed = n => n > 0 ? `+${n}` : n || "";
  const mob = profile.swarm ? `, Mob of ${rolledSize.mob}` : "";
  const rows = Object.entries(actor.system.attributes).map(([key, a]) =>
    `<tr><td>${game.wng.config.attributes[key]}</td><td>${a.base}</td><td>${signed(sizeChange[key])}</td><td>${signed(randomBonus[key])}</td><td>${signed(a.bonus)}</td><td><strong>${a.total}</strong></td></tr>`);
  const traitList = [...traits.values()].map(({ doc, count }) => count > 1 ? `${doc.name} ×${count}` : doc.name).join(", ");

  ChatMessage.create({
    whisper: ChatMessage.getWhisperRecipients("GM"),
    content: `
      <h3>@UUID[${actor.uuid}]{${actor.name}}</h3>
      <p>${sizeName} ${profileName}, ${worldName}, Tier ${tier}${mob}</p>
      <table>
        <tr><th></th><th>Base</th><th>Size</th><th>Random</th><th>Traits</th><th>Total</th></tr>
        ${rows.join("")}
      </table>
      <p><strong>Defence</strong> ${combat.defence.total}, <strong>Resilience</strong> ${combat.resilience.total}${combat.resilience.armour ? ` (${combat.resilience.armour} AR)` : ""}</p>
      <p><strong>Wounds</strong> ${combat.wounds.max}, <strong>Shock</strong> ${combat.shock.max}</p>
      <p><strong>Conviction</strong> ${combat.conviction.total}, <strong>Resolve</strong> ${combat.resolve.total}</p>
      <p><strong>Speed</strong> ${combat.speed}${combat.fly ? `, <strong>Fly</strong> ${combat.fly}` : ""}</p>
      <p><strong>Traits</strong> ${traitList}</p>`
  });
}
