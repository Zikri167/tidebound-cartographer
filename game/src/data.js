// Tidebound Cartographer — card, enemy, relic and event data.
// Pure data only: no DOM, no randomness. The engine in engine.js reads
// these tables; the renderer in render.js paints them.
//
// Card fields:
//   cost/type/rarity  the basics every deckbuilder card carries
//   art               which procedural canvas painting the card shows
//   fx                base effects; fxUp overrides fields when upgraded
//   text / textUp     rules text shown on the card face
// Effect vocabulary understood by the engine:
//   dmg hits aoe block draw energy vuln weak silt str dex heal gold
//   thorns regen exhaust retainAll bonusVsVuln loseHp energyNext
//   drawPerTurn energyPerTurn siltOnHit blockPerTurn

export const CARD_TYPES = { attack: 'Attack', skill: 'Skill', power: 'Power' };

export const CARDS = [
  // ---- starter deck staples (also in the common pool) ----
  { id: 'ink_strike', name: 'Ink Strike', cost: 1, type: 'attack', rarity: 'common', art: 'quill',
    fx: { dmg: 6 }, fxUp: { dmg: 9 }, text: 'Deal 6 damage.', textUp: 'Deal 9 damage.' },
  { id: 'chart_guard', name: 'Chart Guard', cost: 1, type: 'skill', rarity: 'common', art: 'map',
    fx: { block: 5 }, fxUp: { block: 8 }, text: 'Gain 5 Block.', textUp: 'Gain 8 Block.' },
  { id: 'sound_depths', name: 'Sound the Depths', cost: 1, type: 'skill', rarity: 'common', art: 'plumb',
    fx: { draw: 2 }, fxUp: { draw: 3 }, text: 'Draw 2 cards.', textUp: 'Draw 3 cards.' },

  // ---- common attacks ----
  { id: 'harpoon_cast', name: 'Harpoon Cast', cost: 1, type: 'attack', rarity: 'common', art: 'harpoon',
    fx: { dmg: 7 }, fxUp: { dmg: 10 }, text: 'Deal 7 damage.', textUp: 'Deal 10 damage.' },
  { id: 'twin_currents', name: 'Twin Currents', cost: 1, type: 'attack', rarity: 'common', art: 'wave',
    fx: { dmg: 4, hits: 2 }, fxUp: { dmg: 5, hits: 2 }, text: 'Deal 4 damage twice.', textUp: 'Deal 5 damage twice.' },
  { id: 'reef_scrape', name: 'Reef Scrape', cost: 0, type: 'attack', rarity: 'common', art: 'reef',
    fx: { dmg: 4 }, fxUp: { dmg: 6 }, text: 'Deal 4 damage.', textUp: 'Deal 6 damage.' },
  { id: 'salt_dart', name: 'Salt Dart', cost: 1, type: 'attack', rarity: 'common', art: 'dart',
    fx: { dmg: 5, silt: 2 }, fxUp: { dmg: 6, silt: 3 },
    text: 'Deal 5 damage. Apply 2 Silt.', textUp: 'Deal 6 damage. Apply 3 Silt.' },
  { id: 'breaker_swing', name: 'Breaker Swing', cost: 2, type: 'attack', rarity: 'common', art: 'anchor',
    fx: { dmg: 13 }, fxUp: { dmg: 17 }, text: 'Deal 13 damage.', textUp: 'Deal 17 damage.' },
  { id: 'gull_dive', name: 'Gull Dive', cost: 1, type: 'attack', rarity: 'common', art: 'gull',
    fx: { dmg: 6, draw: 1 }, fxUp: { dmg: 8, draw: 1 },
    text: 'Deal 6 damage. Draw 1 card.', textUp: 'Deal 8 damage. Draw 1 card.' },
  { id: 'undertow', name: 'Undertow', cost: 1, type: 'attack', rarity: 'common', art: 'spiral',
    fx: { dmg: 5, weak: 1 }, fxUp: { dmg: 7, weak: 2 },
    text: 'Deal 5 damage. Apply 1 Weak.', textUp: 'Deal 7 damage. Apply 2 Weak.' },
  { id: 'lantern_flare', name: 'Lantern Flare', cost: 1, type: 'attack', rarity: 'common', art: 'lantern',
    fx: { dmg: 4, vuln: 1 }, fxUp: { dmg: 5, vuln: 2 },
    text: 'Deal 4 damage. Apply 1 Vulnerable.', textUp: 'Deal 5 damage. Apply 2 Vulnerable.' },

  // ---- common skills ----
  { id: 'raise_sail', name: 'Raise Sail', cost: 1, type: 'skill', rarity: 'common', art: 'sail',
    fx: { block: 6, draw: 1 }, fxUp: { block: 9, draw: 1 },
    text: 'Gain 6 Block. Draw 1 card.', textUp: 'Gain 9 Block. Draw 1 card.' },
  { id: 'tide_pool', name: 'Tide Pool', cost: 0, type: 'skill', rarity: 'common', art: 'pool',
    fx: { block: 3, retain: true }, fxUp: { block: 5, retain: true },
    text: 'Retain. Gain 3 Block.', textUp: 'Retain. Gain 5 Block.' },
  { id: 'steady_helm', name: 'Steady Helm', cost: 1, type: 'skill', rarity: 'common', art: 'wheel',
    fx: { block: 7 }, fxUp: { block: 10 }, text: 'Gain 7 Block.', textUp: 'Gain 10 Block.' },
  { id: 'fog_bank', name: 'Fog Bank', cost: 1, type: 'skill', rarity: 'common', art: 'fog',
    fx: { weak: 2, block: 4 }, fxUp: { weak: 3, block: 6 },
    text: 'Apply 2 Weak. Gain 4 Block.', textUp: 'Apply 3 Weak. Gain 6 Block.' },
  { id: 'fresh_chart', name: 'Fresh Chart', cost: 0, type: 'skill', rarity: 'common', art: 'compass',
    fx: { draw: 1, energy: 1, exhaust: true }, fxUp: { draw: 2, energy: 1, exhaust: true },
    text: 'Draw 1 card. Gain 1 Energy. Exhaust.', textUp: 'Draw 2 cards. Gain 1 Energy. Exhaust.' },
  { id: 'mend_sails', name: 'Mend Sails', cost: 1, type: 'skill', rarity: 'common', art: 'needle',
    fx: { heal: 4, exhaust: true }, fxUp: { heal: 7, exhaust: true },
    text: 'Heal 4 HP. Exhaust.', textUp: 'Heal 7 HP. Exhaust.' },

  // ---- uncommon attacks ----
  { id: 'squall_lash', name: 'Squall Lash', cost: 1, type: 'attack', rarity: 'uncommon', art: 'storm',
    fx: { dmg: 6, aoe: true }, fxUp: { dmg: 8, aoe: true },
    text: 'Deal 6 damage to ALL enemies.', textUp: 'Deal 8 damage to ALL enemies.' },
  { id: 'keelbreaker', name: 'Keelbreaker', cost: 2, type: 'attack', rarity: 'uncommon', art: 'keel',
    fx: { dmg: 11, vuln: 2 }, fxUp: { dmg: 14, vuln: 3 },
    text: 'Deal 11 damage. Apply 2 Vulnerable.', textUp: 'Deal 14 damage. Apply 3 Vulnerable.' },
  { id: 'riptide', name: 'Riptide', cost: 1, type: 'attack', rarity: 'uncommon', art: 'wave',
    fx: { dmg: 5, bonusVsVuln: 6 }, fxUp: { dmg: 7, bonusVsVuln: 9 },
    text: 'Deal 5 damage. +6 if the target is Vulnerable.', textUp: 'Deal 7 damage. +9 if the target is Vulnerable.' },
  { id: 'barnacle_burst', name: 'Barnacle Burst', cost: 1, type: 'attack', rarity: 'uncommon', art: 'barnacle',
    fx: { dmg: 3, hits: 3 }, fxUp: { dmg: 4, hits: 3 },
    text: 'Deal 3 damage 3 times.', textUp: 'Deal 4 damage 3 times.' },
  { id: 'dredge_hook', name: 'Dredge Hook', cost: 2, type: 'attack', rarity: 'uncommon', art: 'hook',
    fx: { dmg: 12, silt: 3 }, fxUp: { dmg: 15, silt: 4 },
    text: 'Deal 12 damage. Apply 3 Silt.', textUp: 'Deal 15 damage. Apply 4 Silt.' },
  { id: 'second_wind_cut', name: 'Second-Wind Cut', cost: 1, type: 'attack', rarity: 'uncommon', art: 'sail',
    fx: { dmg: 8, energy: 1, exhaust: true }, fxUp: { dmg: 11, energy: 1, exhaust: true },
    text: 'Deal 8 damage. Gain 1 Energy. Exhaust.', textUp: 'Deal 11 damage. Gain 1 Energy. Exhaust.' },
  { id: 'glass_eel', name: 'Glass Eel Strike', cost: 0, type: 'attack', rarity: 'uncommon', art: 'eel',
    fx: { dmg: 5, retain: true }, fxUp: { dmg: 8, retain: true },
    text: 'Retain. Deal 5 damage.', textUp: 'Retain. Deal 8 damage.' },

  // ---- uncommon skills ----
  { id: 'brass_sextant', name: 'Brass Sextant', cost: 1, type: 'skill', rarity: 'uncommon', art: 'sextant',
    fx: { draw: 2, block: 4 }, fxUp: { draw: 3, block: 5 },
    text: 'Draw 2 cards. Gain 4 Block.', textUp: 'Draw 3 cards. Gain 5 Block.' },
  { id: 'crosswind', name: 'Crosswind', cost: 0, type: 'skill', rarity: 'uncommon', art: 'wind',
    fx: { energy: 1, draw: 1 }, fxUp: { energy: 2, draw: 1 },
    text: 'Gain 1 Energy. Draw 1 card.', textUp: 'Gain 2 Energy. Draw 1 card.' },
  { id: 'hold_fast', name: 'Hold Fast', cost: 2, type: 'skill', rarity: 'uncommon', art: 'anchor',
    fx: { block: 14 }, fxUp: { block: 19 }, text: 'Gain 14 Block.', textUp: 'Gain 19 Block.' },
  { id: 'ink_cloud', name: 'Ink Cloud', cost: 1, type: 'skill', rarity: 'uncommon', art: 'squid',
    fx: { weak: 1, aoe: true, draw: 1 }, fxUp: { weak: 2, aoe: true, draw: 1 },
    text: 'Apply 1 Weak to ALL enemies. Draw 1 card.', textUp: 'Apply 2 Weak to ALL enemies. Draw 1 card.' },
  { id: 'salvage', name: 'Salvage Rights', cost: 1, type: 'skill', rarity: 'uncommon', art: 'coin',
    fx: { gold: 18, draw: 1, exhaust: true }, fxUp: { gold: 28, draw: 1, exhaust: true },
    text: 'Gain 18 Gold. Draw 1 card. Exhaust.', textUp: 'Gain 28 Gold. Draw 1 card. Exhaust.' },
  { id: 'moon_tide', name: 'Moon Tide', cost: 1, type: 'skill', rarity: 'uncommon', art: 'moon',
    fx: { retainAll: true, block: 5 }, fxUp: { retainAll: true, block: 8 },
    text: 'Retain your hand this turn. Gain 5 Block.', textUp: 'Retain your hand this turn. Gain 8 Block.' },
  { id: 'signal_mirror', name: 'Signal Mirror', cost: 1, type: 'skill', rarity: 'uncommon', art: 'mirror',
    fx: { vuln: 2, draw: 1 }, fxUp: { vuln: 3, draw: 1 },
    text: 'Apply 2 Vulnerable. Draw 1 card.', textUp: 'Apply 3 Vulnerable. Draw 1 card.' },

  // ---- powers ----
  { id: 'trade_winds', name: 'Trade Winds', cost: 1, type: 'power', rarity: 'uncommon', art: 'wind',
    fx: { dex: 1 }, fxUp: { dex: 2 },
    text: 'Gain 1 Steady: your Block cards give +1.', textUp: 'Gain 2 Steady: your Block cards give +2.' },
  { id: 'rising_pressure', name: 'Rising Pressure', cost: 1, type: 'power', rarity: 'uncommon', art: 'storm',
    fx: { str: 2 }, fxUp: { str: 3 },
    text: 'Gain 2 Strength.', textUp: 'Gain 3 Strength.' },
  { id: 'barnacle_hull', name: 'Barnacle Hull', cost: 1, type: 'power', rarity: 'uncommon', art: 'barnacle',
    fx: { thorns: 3 }, fxUp: { thorns: 5 },
    text: 'Gain 3 Barnacles: attackers take 3 damage.', textUp: 'Gain 5 Barnacles: attackers take 5 damage.' },
  { id: 'warm_current', name: 'Warm Current', cost: 1, type: 'power', rarity: 'uncommon', art: 'spiral',
    fx: { regen: 2 }, fxUp: { regen: 3 },
    text: 'Heal 2 HP at the start of your turn.', textUp: 'Heal 3 HP at the start of your turn.' },
  { id: 'silt_veins', name: 'Silt Veins', cost: 1, type: 'power', rarity: 'rare', art: 'squid',
    fx: { siltOnHit: 1 }, fxUp: { siltOnHit: 2 },
    text: 'Your attacks apply 1 Silt.', textUp: 'Your attacks apply 2 Silt.' },
  { id: 'lighthouse_heart', name: 'Lighthouse Heart', cost: 2, type: 'power', rarity: 'rare', art: 'lighthouse',
    fx: { energyPerTurn: 1 }, fxUp: { energyPerTurn: 1, drawPerTurn: 1 },
    text: 'Gain 1 extra Energy each turn.', textUp: 'Gain 1 extra Energy and draw 1 extra card each turn.' },
  { id: 'cartographers_eye', name: "Cartographer's Eye", cost: 1, type: 'power', rarity: 'rare', art: 'compass',
    fx: { drawPerTurn: 1 }, fxUp: { drawPerTurn: 1, dex: 1 },
    text: 'Draw 1 extra card each turn.', textUp: 'Draw 1 extra card each turn. Gain 1 Steady.' },
  { id: 'deep_anchor', name: 'Deep Anchor', cost: 2, type: 'power', rarity: 'rare', art: 'anchor',
    fx: { blockPerTurn: 6 }, fxUp: { blockPerTurn: 9 },
    text: 'Gain 6 Block at the start of your turn.', textUp: 'Gain 9 Block at the start of your turn.' },

  // ---- rare attacks & skills ----
  { id: 'maelstrom', name: 'Maelstrom', cost: 3, type: 'attack', rarity: 'rare', art: 'spiral',
    fx: { dmg: 9, hits: 2, aoe: true }, fxUp: { dmg: 12, hits: 2, aoe: true },
    text: 'Deal 9 damage twice to ALL enemies.', textUp: 'Deal 12 damage twice to ALL enemies.' },
  { id: 'final_bearing', name: 'Final Bearing', cost: 2, type: 'attack', rarity: 'rare', art: 'sextant',
    fx: { dmg: 18, draw: 1 }, fxUp: { dmg: 24, draw: 1 },
    text: 'Deal 18 damage. Draw 1 card.', textUp: 'Deal 24 damage. Draw 1 card.' },
  { id: 'drown_the_chart', name: 'Drown the Chart', cost: 2, type: 'skill', rarity: 'rare', art: 'map',
    fx: { silt: 6, aoe: true, exhaust: true }, fxUp: { silt: 9, aoe: true, exhaust: true },
    text: 'Apply 6 Silt to ALL enemies. Exhaust.', textUp: 'Apply 9 Silt to ALL enemies. Exhaust.' },
  { id: 'storm_surge', name: 'Storm Surge', cost: 0, type: 'skill', rarity: 'rare', art: 'storm',
    fx: { energy: 2, draw: 2, exhaust: true }, fxUp: { energy: 3, draw: 2, exhaust: true },
    text: 'Gain 2 Energy. Draw 2 cards. Exhaust.', textUp: 'Gain 3 Energy. Draw 2 cards. Exhaust.' },
  { id: 'unsinkable', name: 'Unsinkable', cost: 2, type: 'skill', rarity: 'rare', art: 'keel',
    fx: { block: 12, heal: 6 }, fxUp: { block: 16, heal: 9 },
    text: 'Gain 12 Block. Heal 6 HP.', textUp: 'Gain 16 Block. Heal 9 HP.' },
  { id: 'blood_compass', name: 'Blood Compass', cost: 0, type: 'skill', rarity: 'rare', art: 'compass',
    fx: { loseHp: 3, energy: 2, draw: 1, exhaust: true }, fxUp: { loseHp: 3, energy: 2, draw: 2, exhaust: true },
    text: 'Lose 3 HP. Gain 2 Energy. Draw 1 card. Exhaust.', textUp: 'Lose 3 HP. Gain 2 Energy. Draw 2 cards. Exhaust.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const STARTER_DECK = [
  'ink_strike', 'ink_strike', 'ink_strike', 'ink_strike', 'harpoon_cast',
  'chart_guard', 'chart_guard', 'chart_guard', 'chart_guard', 'sound_depths',
];

export function cardFx(card) {
  const def = CARD_BY_ID[card.id];
  return card.up ? { ...def.fx, ...def.fxUp } : def.fx;
}

export function cardText(card) {
  const def = CARD_BY_ID[card.id];
  return card.up ? def.textUp : def.text;
}

export function cardName(card) {
  const def = CARD_BY_ID[card.id];
  return card.up ? def.name + '+' : def.name;
}

// Enemies. moves: intent kinds the UI renders with numbers —
// attack (dmg x hits), defend (block), buff (strength), debuff (kind+amount),
// silt, summon-free special 'charge' telegraphs a heavier next attack.
export const ENEMIES = [
  { id: 'reef_crab', name: 'Reefback Crab', art: 'crab', hp: [24, 30], tier: 1,
    moves: [
      { kind: 'attack', dmg: 6, weight: 3, label: 'Pincer Snap' },
      { kind: 'defend', block: 8, weight: 2, label: 'Shell Up' },
      { kind: 'attack', dmg: 4, hits: 2, weight: 2, label: 'Double Pinch' },
    ] },
  { id: 'lantern_eel', name: 'Lantern Eel', art: 'eel', hp: [20, 26], tier: 1,
    moves: [
      { kind: 'attack', dmg: 7, weight: 3, label: 'Lure Bite' },
      { kind: 'debuff', status: 'weak', amount: 1, weight: 2, label: 'False Light' },
      { kind: 'attack', dmg: 3, hits: 3, weight: 1, label: 'Coil Lash' },
    ] },
  { id: 'brine_jelly', name: 'Brine Jelly', art: 'jelly', hp: [18, 24], tier: 1,
    moves: [
      { kind: 'attack', dmg: 5, silt: 2, weight: 3, label: 'Sting Drift' },
      { kind: 'defend', block: 6, weight: 1, label: 'Thicken' },
      { kind: 'buff', str: 2, weight: 1, label: 'Swell' },
    ] },
  { id: 'gull_brigand', name: 'Gull Brigand', art: 'gull', hp: [22, 28], tier: 1,
    moves: [
      { kind: 'attack', dmg: 8, weight: 3, label: 'Dive Peck' },
      { kind: 'debuff', status: 'vuln', amount: 1, weight: 2, label: 'Screech' },
      { kind: 'attack', dmg: 5, hits: 2, weight: 2, label: 'Wing Buffet' },
    ] },
  { id: 'hermit_hoarder', name: 'Hermit Hoarder', art: 'hermit', hp: [34, 42], tier: 2,
    moves: [
      { kind: 'attack', dmg: 9, weight: 3, label: 'Wreck Claw' },
      { kind: 'defend', block: 12, weight: 2, label: 'Hoard Guard' },
      { kind: 'buff', str: 3, weight: 1, label: 'Polish Shell' },
    ] },
  { id: 'silt_wraith', name: 'Silt Wraith', art: 'wraith', hp: [28, 36], tier: 2,
    moves: [
      { kind: 'attack', dmg: 6, silt: 3, weight: 3, label: 'Drowning Touch' },
      { kind: 'debuff', status: 'weak', amount: 2, weight: 2, label: 'Murk Veil' },
      { kind: 'attack', dmg: 12, weight: 2, label: 'Grave Wave' },
    ] },
  { id: 'urchin_phalanx', name: 'Urchin Phalanx', art: 'urchin', hp: [38, 46], tier: 2,
    moves: [
      { kind: 'defend', block: 10, thorns: 3, weight: 2, label: 'Spine Wall' },
      { kind: 'attack', dmg: 5, hits: 2, weight: 3, label: 'Needle Volley' },
      { kind: 'attack', dmg: 11, weight: 2, label: 'Rolling Charge' },
    ] },
  { id: 'angler_priest', name: 'Angler Priest', art: 'angler', hp: [36, 44], tier: 2,
    moves: [
      { kind: 'attack', dmg: 10, weight: 3, label: 'Sermon Bite' },
      { kind: 'debuff', status: 'vuln', amount: 2, weight: 2, label: 'Hypnotic Lure' },
      { kind: 'buff', str: 2, block: 8, weight: 2, label: 'Deep Blessing' },
    ] },
  { id: 'tide_tortoise', name: 'Tide Tortoise', art: 'tortoise', hp: [46, 54], tier: 3,
    moves: [
      { kind: 'attack', dmg: 12, weight: 3, label: 'Island Slam' },
      { kind: 'defend', block: 16, weight: 2, label: 'Withdraw' },
      { kind: 'attack', dmg: 7, hits: 2, weight: 2, label: 'Twin Flippers' },
    ] },
  { id: 'siren_of_shoals', name: 'Siren of the Shoals', art: 'siren', hp: [36, 44], tier: 3,
    moves: [
      { kind: 'debuff', status: 'weak', amount: 2, weight: 2, label: 'Shoal Song' },
      { kind: 'attack', dmg: 13, weight: 3, label: 'Reef Lullaby' },
      { kind: 'attack', dmg: 6, hits: 3, weight: 2, label: 'Three Verses' },
    ] },
  { id: 'rust_shark', name: 'Rust Shark', art: 'shark', hp: [36, 44], tier: 3,
    moves: [
      { kind: 'attack', dmg: 14, weight: 3, label: 'Hull Breach' },
      { kind: 'buff', str: 3, weight: 1, label: 'Blood Frenzy' },
      { kind: 'attack', dmg: 8, hits: 2, weight: 2, label: 'Circling Bites' },
    ] },
  { id: 'chart_eater', name: 'The Chart-Eater', art: 'squid', hp: [38, 46], tier: 3,
    moves: [
      { kind: 'attack', dmg: 9, silt: 4, weight: 3, label: 'Ink Flood' },
      { kind: 'attack', dmg: 5, hits: 3, weight: 2, label: 'Tentacle Census' },
      { kind: 'debuff', status: 'vuln', amount: 2, weight: 2, label: 'Erase Bearing' },
    ] },
];

export const ELITES = [
  { id: 'drowned_keeper', name: 'Drowned Keeper', art: 'keeper', hp: [68, 78], tier: 4,
    moves: [
      { kind: 'attack', dmg: 13, weight: 3, label: 'Bell Toll' },
      { kind: 'defend', block: 14, buff: 2, weight: 2, label: 'Trim the Lamp' },
      { kind: 'attack', dmg: 7, hits: 3, weight: 2, label: 'Rope and Pulley' },
      { kind: 'debuff', status: 'vuln', amount: 2, weight: 1, label: 'Blinding Beam' },
    ] },
  { id: 'kraken_arm', name: 'Kraken Arm', art: 'kraken', hp: [80, 92], tier: 4,
    moves: [
      { kind: 'attack', dmg: 16, weight: 3, label: 'Crush the Mast' },
      { kind: 'attack', dmg: 6, hits: 3, weight: 2, label: 'Sucker Grasp' },
      { kind: 'buff', str: 3, weight: 1, label: 'Tighten Grip' },
    ] },
  { id: 'widow_of_wrecks', name: 'Widow of Wrecks', art: 'widow', hp: [62, 72], tier: 4,
    moves: [
      { kind: 'attack', dmg: 11, silt: 4, weight: 3, label: 'Mourning Tide' },
      { kind: 'debuff', status: 'weak', amount: 2, weight: 2, label: 'Funeral Fog' },
      { kind: 'attack', dmg: 18, weight: 2, label: 'Final Keening' },
    ] },
];

export const BOSS = {
  id: 'last_lighthouse', name: 'The Last Lighthouse', art: 'lighthouse_boss', hp: [162, 162], tier: 5,
  moves: [
    { kind: 'attack', dmg: 15, weight: 3, label: 'Rotating Beam' },
    { kind: 'attack', dmg: 8, hits: 3, weight: 2, label: 'Three Flashes' },
    { kind: 'defend', block: 18, buff: 2, weight: 2, label: 'Fortify the Rock' },
    { kind: 'debuff', status: 'vuln', amount: 2, weight: 1, label: 'False Harbor' },
    { kind: 'charge', weight: 1, label: 'The Lamp Gathers…' },
    { kind: 'attack', dmg: 26, weight: 0, label: 'EXTINCTION FLASH', afterCharge: true },
  ],
};

export const ENEMY_BY_ID = Object.fromEntries(
  [...ENEMIES, ...ELITES, BOSS].map((e) => [e.id, e]),
);

// Relics: passive treasures. hook names are interpreted by the engine;
// desc is what the player reads in the top bar tooltip and treasure room.
export const RELICS = [
  { id: 'brass_astrolabe', name: 'Brass Astrolabe', icon: '✦', hook: 'extraChoice',
    desc: 'Card rewards offer 4 choices instead of 3.' },
  { id: 'keepsake_anchor', name: 'Keepsake Anchor', icon: '⚓', hook: 'startBlock', amount: 8,
    desc: 'Start each combat with 8 Block.' },
  { id: 'storm_glass', name: 'Storm Glass', icon: '◍', hook: 'firstTurnEnergy', amount: 1,
    desc: 'Gain 1 extra Energy on the first turn of combat.' },
  { id: 'whalebone_charm', name: 'Whalebone Charm', icon: '♡', hook: 'maxHp', amount: 12,
    desc: 'Raise max HP by 12 and heal 12.' },
  { id: 'gilded_compass', name: 'Gilded Compass', icon: '◎', hook: 'goldBonus', amount: 8,
    desc: 'Gain 8 extra Gold after every combat.' },
  { id: 'salt_cellar', name: 'Salt Cellar', icon: '✧', hook: 'healAfterCombat', amount: 4,
    desc: 'Heal 4 HP after every combat.' },
  { id: 'tide_ledger', name: 'Tide Ledger', icon: '☰', hook: 'startDraw', amount: 2,
    desc: 'Draw 2 extra cards on the first turn of combat.' },
  { id: 'iron_rudder', name: 'Iron Rudder', icon: '⚙', hook: 'startStr', amount: 1,
    desc: 'Start each combat with 1 Strength.' },
  { id: 'pearl_of_mercy', name: 'Pearl of Mercy', icon: '●', hook: 'restHeal', amount: 15,
    desc: 'Resting heals 15 extra HP.' },
  { id: 'smugglers_scale', name: "Smuggler's Scale", icon: '⚖', hook: 'shopDiscount', amount: 25,
    desc: 'Shop prices are 25% lower.' },
  { id: 'ebb_stone', name: 'Ebb Stone', icon: '◆', hook: 'retainOne',
    desc: 'Retain 1 random card at the end of your turn.' },
  { id: 'beacon_shard', name: 'Beacon Shard', icon: '☀', hook: 'energyPerTurn', amount: 1,
    desc: 'Gain 1 extra Energy every turn.' },
  { id: 'barnacle_crown', name: 'Barnacle Crown', icon: '♛', hook: 'startThorns', amount: 3,
    desc: 'Start each combat with 3 Barnacles.' },
  { id: 'unfinished_atlas', name: 'Unfinished Atlas', icon: '▤', hook: 'eliteGold', amount: 40,
    desc: 'Elites drop 40 extra Gold.' },
  { id: 'moonwater_flask', name: 'Moonwater Flask', icon: '☾', hook: 'startDex', amount: 1,
    desc: 'Start each combat with 1 Steady.' },
  { id: 'captains_seal', name: "Captain's Seal", icon: '✪', hook: 'vulnBonus', amount: 1,
    desc: 'Vulnerable you apply lasts 1 turn longer.' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// Chart-room events: a small story, then a real choice with real teeth.
export const EVENTS = [
  { id: 'stranded_bell', title: 'The Stranded Bell', art: 'bell',
    body: 'A ship\'s bell hangs in a drowned chapel, green with age. It still wants to ring. The tide is listening.',
    choices: [
      { label: 'Ring it once', detail: 'Gain a random relic. Lose 6 HP.', fx: { relic: true, loseHp: 6 } },
      { label: 'Muffle it with sailcloth', detail: 'Heal 12 HP.', fx: { heal: 12 } },
      { label: 'Sail on', detail: 'Nothing happens.', fx: {} },
    ] },
  { id: 'floating_market', title: 'The Floating Market', art: 'coin',
    body: 'Rafts lashed together, lanterns swaying. A merchant with too many rings offers to redraw your charts — for a price.',
    choices: [
      { label: 'Pay 40 Gold to redraw', detail: 'Remove a card from your deck.', fx: { payGold: 40, removeCard: true } },
      { label: 'Trade stories', detail: 'Gain 35 Gold.', fx: { gold: 35 } },
      { label: 'Leave', detail: 'Nothing happens.', fx: {} },
    ] },
  { id: 'glass_tide', title: 'The Glass Tide', art: 'wave',
    body: 'For one hour the sea turns clear as blown glass. You can see every wreck below — and everything in them.',
    choices: [
      { label: 'Dive for the strongbox', detail: 'Gain 70 Gold. Lose 8 HP.', fx: { gold: 70, loseHp: 8 } },
      { label: 'Study the wrecks', detail: 'Upgrade a random card.', fx: { upgradeRandom: true } },
      { label: 'Watch from the rail', detail: 'Heal 6 HP.', fx: { heal: 6 } },
    ] },
  { id: 'hungry_shrine', title: 'Shrine of the Ninth Wave', art: 'spiral',
    body: 'Nine stones, nine offerings, one empty socket shaped exactly like a memory you are fond of.',
    choices: [
      { label: 'Offer blood', detail: 'Lose 10 HP. Raise max HP by 8.', fx: { loseHp: 10, maxHp: 8 } },
      { label: 'Offer gold', detail: 'Pay 50 Gold. Gain a random relic.', fx: { payGold: 50, relic: true } },
      { label: 'Offer nothing', detail: 'Nothing happens.', fx: {} },
    ] },
  { id: 'cartographers_ghost', title: "The Previous Cartographer", art: 'map',
    body: 'Her charts are perfect. Her handwriting is yours. "The islands move," she says. "Draw faster."',
    choices: [
      { label: 'Accept her lesson', detail: 'Upgrade a random card. Gain 20 Gold.', fx: { upgradeRandom: true, gold: 20 } },
      { label: 'Ask about the lighthouse', detail: 'Heal 10 HP. Gain 20 Gold.', fx: { heal: 10, gold: 20 } },
      { label: 'Burn the chart', detail: 'Remove a card from your deck.', fx: { removeCard: true } },
    ] },
  { id: 'storm_cellar', title: 'The Storm Cellar', art: 'storm',
    body: 'A cellar door floats alone on the swell, knocking from underneath. Whatever is stored there is stored against you.',
    choices: [
      { label: 'Open it', detail: 'Gain a random rare card. Lose 7 HP.', fx: { rareCard: true, loseHp: 7 } },
      { label: 'Weight it down', detail: 'Gain 45 Gold.', fx: { gold: 45 } },
      { label: 'Row away', detail: 'Nothing happens.', fx: {} },
    ] },
];

export const NODE_TYPES = {
  combat: { label: 'Combat', icon: '⚔', blurb: 'Something with teeth guards this water.' },
  elite: { label: 'Elite', icon: '♛', blurb: 'A named terror. Rich reward, real danger.' },
  rest: { label: 'Rest', icon: '☾', blurb: 'A dry rock. Heal, or refine a card.' },
  shop: { label: 'Shop', icon: '◎', blurb: 'A raft-market. Spend gold wisely.' },
  event: { label: 'Event', icon: '?', blurb: 'An uncharted oddity.' },
  treasure: { label: 'Treasure', icon: '✦', blurb: 'A relic, waiting in the shallows.' },
  boss: { label: 'The Last Lighthouse', icon: '☀', blurb: 'The end of every chart.' },
};
