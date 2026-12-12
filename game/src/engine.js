// Tidebound Cartographer — the pure game engine.
// No DOM anywhere in this file: a run is plain data plus a seeded rng,
// so the whole game can be simulated headlessly in Node (and is, in tests).

import { makeRng } from './rng.js';
import {
  CARDS, CARD_BY_ID, STARTER_DECK, ENEMIES, ELITES, BOSS, ENEMY_BY_ID,
  RELICS, RELIC_BY_ID, EVENTS, cardFx,
} from './data.js';

export const TOTAL_FLOORS = 15;
export const BASE_ENERGY = 3;
export const BASE_HAND = 5;

let uidCounter = 1;
function nextUid() {
  return uidCounter++;
}

export function hasRelic(run, hook) {
  return run.relics.some((id) => RELIC_BY_ID[id].hook === hook);
}

export function relicAmount(run, hook) {
  let total = 0;
  for (const id of run.relics) {
    const r = RELIC_BY_ID[id];
    if (r.hook === hook) total += r.amount || 0;
  }
  return total;
}

function makeCardInstance(id, up = false) {
  return { uid: nextUid(), id, up };
}

function log(run, line) {
  run.log.push(line);
  if (run.log.length > 60) run.log.shift();
}

function fx(run, event) {
  run.fx.push(event);
}

// ---------------------------------------------------------------- map ----

function generateMap(rng) {
  const floors = [];
  for (let f = 0; f < TOTAL_FLOORS; f++) {
    let lanes;
    if (f === TOTAL_FLOORS - 1) lanes = [1];
    else if (f === 0) lanes = rng.shuffle([0, 1, 2, 3]).slice(0, 3).sort();
    else if (f === TOTAL_FLOORS - 2) lanes = [0, 1, 2, 3].filter(() => rng.chance(0.75));
    else {
      const count = rng.weighted([
        { value: 2, weight: 3 }, { value: 3, weight: 5 }, { value: 4, weight: 2 },
      ]);
      lanes = rng.shuffle([0, 1, 2, 3]).slice(0, count).sort();
    }
    if (lanes.length === 0) lanes = [1, 2];
    floors.push(lanes.map((lane) => ({
      id: `f${f}l${lane}`, floor: f, lane, type: 'combat', edges: [],
    })));
  }
  // Edges: each node sails to one or two nodes on the next floor,
  // never crossing more than one lane; every node keeps an approach.
  for (let f = 0; f < TOTAL_FLOORS - 1; f++) {
    const here = floors[f];
    const next = floors[f + 1];
    for (const node of here) {
      const near = next.filter((n) => Math.abs(n.lane - node.lane) <= 1);
      const pool = near.length ? near : [nearestNode(next, node.lane)];
      const targets = [rng.pick(pool)];
      if (pool.length > 1 && rng.chance(0.45)) {
        const extra = rng.pick(pool);
        if (extra.id !== targets[0].id) targets.push(extra);
      }
      node.edges = targets.map((t) => t.id);
    }
    for (const target of next) {
      const approached = here.some((n) => n.edges.includes(target.id));
      if (!approached) {
        const from = nearestNode(here, target.lane);
        if (!from.edges.includes(target.id)) from.edges.push(target.id);
      }
    }
  }
  // Node types, with the shape of a good run: fights early, a treasure
  // mid-voyage, a guaranteed rest before the lighthouse.
  for (let f = 0; f < TOTAL_FLOORS; f++) {
    for (const node of floors[f]) {
      if (f === 0) node.type = 'combat';
      else if (f === TOTAL_FLOORS - 1) node.type = 'boss';
      else if (f === TOTAL_FLOORS - 2) node.type = 'rest';
      else if (f === 7 && node.lane === floors[f][Math.floor(floors[f].length / 2)].lane) node.type = 'treasure';
      else {
        const options = [{ value: 'combat', weight: 52 }, { value: 'event', weight: 16 }];
        if (f >= 2) options.push({ value: 'shop', weight: 10 });
        if (f >= 3) options.push({ value: 'rest', weight: 12 });
        if (f >= 5) options.push({ value: 'elite', weight: 11 });
        if (f >= 4) options.push({ value: 'treasure', weight: 3 });
        node.type = rng.weighted(options);
      }
    }
  }
  const byId = {};
  for (const floor of floors) for (const node of floor) byId[node.id] = node;
  return { floors, byId };
}

function nearestNode(nodes, lane) {
  return nodes.reduce((best, n) =>
    Math.abs(n.lane - lane) < Math.abs(best.lane - lane) ? n : best, nodes[0]);
}

// ---------------------------------------------------------------- run ----

export function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed: String(seed),
    rng,
    screen: 'title',
    hp: 85,
    maxHp: 85,
    gold: 99,
    deck: STARTER_DECK.map((id) => makeCardInstance(id)),
    relics: [],
    map: generateMap(rng),
    currentNodeId: null,
    visited: [],
    floor: 0,
    combat: null,
    reward: null,
    shop: null,
    event: null,
    treasureRelic: null,
    pendingRemove: false,
    removeCost: 60,
    message: '',
    log: [],
    fx: [],
    stats: { kills: 0, combats: 0, elites: 0, cardsPlayed: 0, goldEarned: 0, turns: 0 },
  };
  log(run, 'The archipelago rearranges itself. Your charts are blank again.');
  return run;
}

export function startRun(run) {
  run.screen = 'map';
  return run;
}

export function availableNodes(run) {
  if (!run.currentNodeId) return run.map.floors[0].slice();
  const current = run.map.byId[run.currentNodeId];
  return current.edges.map((id) => run.map.byId[id]);
}

export function chooseNode(run, nodeId) {
  const node = run.map.byId[nodeId];
  if (!node) return false;
  if (!availableNodes(run).some((n) => n.id === nodeId)) return false;
  run.currentNodeId = nodeId;
  run.floor = node.floor + 1;
  if (!run.visited.includes(nodeId)) run.visited.push(nodeId);
  run.message = '';
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, node.type);
  } else if (node.type === 'rest') {
    run.screen = 'rest';
  } else if (node.type === 'shop') {
    openShop(run);
  } else if (node.type === 'event') {
    run.event = run.rng.pick(EVENTS);
    run.screen = 'event';
  } else if (node.type === 'treasure') {
    run.treasureRelic = randomRelic(run);
    run.screen = 'treasure';
  }
  return true;
}

function backToMap(run) {
  run.combat = null;
  run.reward = null;
  run.shop = null;
  run.event = null;
  run.treasureRelic = null;
  run.pendingRemove = false;
  run.screen = run.hp > 0 ? 'map' : 'defeat';
}

export function leaveRoom(run) {
  backToMap(run);
}

export function randomRelic(run) {
  const pool = RELICS.filter((r) => !run.relics.includes(r.id));
  if (!pool.length) return null;
  return run.rng.pick(pool).id;
}

export function gainRelic(run, relicId) {
  if (!relicId || run.relics.includes(relicId)) return;
  run.relics.push(relicId);
  const relic = RELIC_BY_ID[relicId];
  if (relic.hook === 'maxHp') {
    run.maxHp += relic.amount;
    heal(run, relic.amount);
  }
  log(run, `Relic claimed: ${relic.name}.`);
  fx(run, { kind: 'relic', name: relic.name });
}

export function heal(run, amount) {
  run.hp = Math.min(run.maxHp, run.hp + amount);
}

function loseHp(run, amount, source) {
  run.hp -= amount;
  fx(run, { kind: 'playerHit', amount, source });
  if (run.hp <= 0) {
    run.hp = 0;
    run.screen = 'defeat';
    log(run, 'The tide takes the last page of your atlas.');
  }
}

function gainGold(run, amount) {
  run.gold += amount;
  run.stats.goldEarned += amount;
}

// ------------------------------------------------------------- combat ----

function encounterFor(run, kind) {
  const rng = run.rng;
  const floor = run.floor;
  if (kind === 'boss') return [BOSS.id];
  if (kind === 'elite') {
    const elite = rng.pick(ELITES).id;
    return floor >= 10 && rng.chance(0.5)
      ? [elite, rng.pick(ENEMIES.filter((e) => e.tier <= 2)).id]
      : [elite];
  }
  const tierCap = floor <= 3 ? 1 : floor <= 7 ? 2 : 3;
  const pool = ENEMIES.filter((e) => e.tier <= tierCap);
  let count = 1;
  if (floor >= 2) count = rng.weighted([
    { value: 1, weight: 4 }, { value: 2, weight: 5 }, { value: 3, weight: floor >= 9 ? 1 : 0 },
  ]);
  const ids = [];
  for (let i = 0; i < count; i++) ids.push(rng.pick(pool).id);
  return ids;
}

function makeEnemy(run, defId) {
  const def = ENEMY_BY_ID[defId];
  const hpScale = defId === BOSS.id ? 1 : 1 + Math.max(0, run.floor - 1) * 0.016;
  const hp = Math.round(run.rng.int(def.hp[0], def.hp[1]) * hpScale);
  const enemy = {
    uid: nextUid(), defId, name: def.name, art: def.art,
    hp, maxHp: hp, block: 0, str: 0, weak: 0, vuln: 0, silt: 0, thorns: 0,
    dmgBonus: run.floor >= 12 ? 1 : 0,
    intent: null, lastMove: -1, repeat: 0, charged: false,
  };
  chooseIntent(run, enemy);
  return enemy;
}

function chooseIntent(run, enemy) {
  const def = ENEMY_BY_ID[enemy.defId];
  if (enemy.charged) {
    enemy.intent = def.moves.find((m) => m.afterCharge) || def.moves[0];
    enemy.charged = false;
    return;
  }
  const options = def.moves
    .map((move, i) => ({ value: i, weight: move.weight }))
    .filter((o) => o.weight > 0 && !(o.value === enemy.lastMove && enemy.repeat >= 2));
  const idx = run.rng.weighted(options);
  enemy.repeat = idx === enemy.lastMove ? enemy.repeat + 1 : 1;
  enemy.lastMove = idx;
  enemy.intent = def.moves[idx];
}

export function intentDamage(enemy) {
  const move = enemy.intent;
  if (!move || move.kind !== 'attack') return null;
  let dmg = move.dmg + enemy.str + enemy.dmgBonus;
  if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
  return { dmg: Math.max(0, dmg), hits: move.hits || 1 };
}

export function startCombat(run, kind) {
  const enemies = encounterFor(run, kind).map((id) => makeEnemy(run, id));
  run.combat = {
    kind,
    enemies,
    drawPile: run.rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [],
    discard: [],
    exhaustPile: [],
    energy: 0,
    turn: 0,
    playerBlock: relicAmount(run, 'startBlock'),
    pStr: relicAmount(run, 'startStr'),
    pDex: relicAmount(run, 'startDex'),
    pWeak: 0, pVuln: 0, pSilt: 0,
    pThorns: relicAmount(run, 'startThorns'),
    pRegen: 0,
    powers: { drawPerTurn: 0, energyPerTurn: relicAmount(run, 'energyPerTurn'), blockPerTurn: 0, siltOnHit: 0 },
    retainAll: false,
    over: false,
  };
  run.screen = 'combat';
  run.stats.combats++;
  log(run, kind === 'boss'
    ? 'The Last Lighthouse turns its lamp toward you.'
    : `Floor ${run.floor}: ${enemies.map((e) => e.name).join(' and ')} block the channel.`);
  startPlayerTurn(run, true);
}

function drawCards(run, count) {
  const c = run.combat;
  for (let i = 0; i < count; i++) {
    if (c.hand.length >= 10) return;
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = run.rng.shuffle(c.discard);
      c.discard = [];
      log(run, 'The discard pile is shuffled back into the deck.');
    }
    c.hand.push(c.drawPile.pop());
  }
}

function startPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn++;
  run.stats.turns++;
  if (!first) c.playerBlock = 0;
  c.playerBlock += c.powers.blockPerTurn;
  c.energy = BASE_ENERGY + c.powers.energyPerTurn + (first ? relicAmount(run, 'firstTurnEnergy') : 0);
  if (c.pRegen > 0) heal(run, c.pRegen);
  if (c.pSilt > 0) {
    const tick = c.pSilt;
    c.pSilt = Math.max(0, c.pSilt - 1);
    loseHp(run, tick, 'silt');
    log(run, `Silt drags at you for ${tick}.`);
    if (run.screen === 'defeat') return;
  }
  drawCards(run, BASE_HAND + c.powers.drawPerTurn + (first ? relicAmount(run, 'startDraw') : 0));
}

export function cardNeedsTarget(card) {
  const fxv = cardFx(card);
  if (fxv.aoe) return false;
  return Boolean(fxv.dmg || fxv.vuln || fxv.weak || fxv.silt);
}

function damageEnemy(run, enemy, raw, sourceCard) {
  if (enemy.hp <= 0) return;
  let dmg = raw;
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  fx(run, { kind: 'hit', enemyUid: enemy.uid, amount: dealt, blocked });
  if (sourceCard && run.combat.powers.siltOnHit > 0 && enemy.hp > 0) {
    enemy.silt += run.combat.powers.siltOnHit;
  }
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    run.stats.kills++;
    fx(run, { kind: 'enemyDown', enemyUid: enemy.uid, name: enemy.name });
    log(run, `${enemy.name} sinks beneath the chart.`);
  }
}

function applyToEnemy(run, enemy, fxv) {
  const vulnBonus = relicAmount(run, 'vulnBonus');
  if (fxv.vuln) enemy.vuln += fxv.vuln + vulnBonus;
  if (fxv.weak) enemy.weak += fxv.weak;
  if (fxv.silt) enemy.silt += fxv.silt;
}

export function playCard(run, handIndex, targetUid) {
  const c = run.combat;
  if (!c || c.over || run.screen !== 'combat') return false;
  const card = c.hand[handIndex];
  if (!card) return false;
  const def = CARD_BY_ID[card.id];
  const fxv = cardFx(card);
  if (def.cost > c.energy) return false;
  const living = c.enemies.filter((e) => e.hp > 0);
  let target = living.find((e) => e.uid === targetUid) || living[0];
  if (cardNeedsTarget(card) && !target) return false;

  c.energy -= def.cost;
  c.hand.splice(handIndex, 1);
  run.stats.cardsPlayed++;
  fx(run, { kind: 'card', name: def.name, cardType: def.type });
  log(run, `You play ${def.name}${card.up ? '+' : ''}.`);

  if (fxv.loseHp) {
    loseHp(run, fxv.loseHp, 'card');
    if (run.screen === 'defeat') return true;
  }
  if (fxv.dmg) {
    const targets = fxv.aoe ? living.slice() : [target];
    for (const enemy of targets) {
      for (let hit = 0; hit < (fxv.hits || 1); hit++) {
        if (enemy.hp <= 0) break;
        let raw = fxv.dmg + c.pStr;
        if (fxv.bonusVsVuln && enemy.vuln > 0) raw += fxv.bonusVsVuln;
        if (c.pWeak > 0) raw = Math.floor(raw * 0.75);
        damageEnemy(run, enemy, Math.max(0, raw), true);
        if (enemy.thorns > 0 && enemy.hp > 0) loseHp(run, enemy.thorns, 'thorns');
        if (run.screen === 'defeat') return true;
      }
    }
  }
  if (fxv.vuln || fxv.weak || fxv.silt) {
    const targets = fxv.aoe ? living : [target];
    for (const enemy of targets) if (enemy.hp > 0) applyToEnemy(run, enemy, fxv);
  }
  if (fxv.block) c.playerBlock += fxv.block + c.pDex;
  if (fxv.str) c.pStr += fxv.str;
  if (fxv.dex) c.pDex += fxv.dex;
  if (fxv.thorns) c.pThorns += fxv.thorns;
  if (fxv.regen) c.pRegen += fxv.regen;
  if (fxv.heal) heal(run, fxv.heal);
  if (fxv.gold) gainGold(run, fxv.gold);
  if (fxv.energy) c.energy += fxv.energy;
  if (fxv.retainAll) c.retainAll = true;
  if (fxv.drawPerTurn) c.powers.drawPerTurn += fxv.drawPerTurn;
  if (fxv.energyPerTurn) c.powers.energyPerTurn += fxv.energyPerTurn;
  if (fxv.blockPerTurn) c.powers.blockPerTurn += fxv.blockPerTurn;
  if (fxv.siltOnHit) c.powers.siltOnHit += fxv.siltOnHit;
  if (fxv.draw) drawCards(run, fxv.draw);

  if (def.type === 'power' || fxv.exhaust) c.exhaustPile.push(card);
  else c.discard.push(card);

  checkCombatEnd(run);
  return true;
}

function enemyAct(run, enemy) {
  const c = run.combat;
  const move = enemy.intent;
  enemy.block = 0;
  if (move.kind === 'attack') {
    const { dmg, hits } = intentDamage(enemy);
    for (let i = 0; i < hits; i++) {
      let incoming = dmg;
      if (c.pVuln > 0) incoming = Math.floor(incoming * 1.5);
      const blocked = Math.min(c.playerBlock, incoming);
      c.playerBlock -= blocked;
      const dealt = incoming - blocked;
      if (dealt > 0) loseHp(run, dealt, enemy.name);
      else fx(run, { kind: 'playerBlocked', amount: blocked });
      if (c.pThorns > 0) damageEnemy(run, enemy, c.pThorns, false);
      if (run.screen === 'defeat' || enemy.hp <= 0) break;
    }
    if (move.silt && run.screen !== 'defeat') c.pSilt += move.silt;
    log(run, `${enemy.name} uses ${move.label}.`);
  } else if (move.kind === 'defend') {
    enemy.block += move.block || 0;
    if (move.thorns) enemy.thorns += move.thorns;
    if (move.buff) enemy.str += move.buff;
    log(run, `${enemy.name} uses ${move.label} (+${move.block || 0} Block).`);
  } else if (move.kind === 'buff') {
    enemy.str += move.str || move.buff || 0;
    if (move.block) enemy.block += move.block;
    log(run, `${enemy.name} uses ${move.label} (+${move.str || move.buff || 0} Strength).`);
  } else if (move.kind === 'debuff') {
    if (move.status === 'weak') c.pWeak += move.amount;
    if (move.status === 'vuln') c.pVuln += move.amount;
    fx(run, { kind: 'debuff', status: move.status, amount: move.amount });
    log(run, `${enemy.name} uses ${move.label}: you gain ${move.amount} ${move.status === 'weak' ? 'Weak' : 'Vulnerable'}.`);
  } else if (move.kind === 'charge') {
    enemy.charged = true;
    fx(run, { kind: 'charge', enemyUid: enemy.uid });
    log(run, `${enemy.name}: ${move.label}`);
  }
}

export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over || run.screen !== 'combat') return false;
  // Discard the hand, honouring Retain cards, Moon Tide and the Ebb Stone.
  const kept = [];
  const retainable = c.hand.filter((card) => cardFx(card).retain);
  for (const card of c.hand) {
    if (c.retainAll || cardFx(card).retain) kept.push(card);
    else c.discard.push(card);
  }
  if (!c.retainAll && !retainable.length && hasRelic(run, 'retainOne') && c.discard.length) {
    kept.push(c.discard.pop());
  }
  c.hand = kept;
  c.retainAll = false;

  for (const enemy of c.enemies) {
    if (enemy.hp <= 0) continue;
    if (enemy.silt > 0) {
      const tick = enemy.silt;
      enemy.silt = Math.max(0, enemy.silt - 1);
      enemy.hp -= tick;
      fx(run, { kind: 'siltTick', enemyUid: enemy.uid, amount: tick });
      log(run, `Silt eats ${enemy.name} for ${tick}.`);
      if (enemy.hp <= 0) {
        enemy.hp = 0;
        run.stats.kills++;
        fx(run, { kind: 'enemyDown', enemyUid: enemy.uid, name: enemy.name });
        continue;
      }
    }
    enemyAct(run, enemy);
    if (run.screen === 'defeat') return true;
    if (enemy.hp > 0) chooseIntent(run, enemy);
    enemy.weak = Math.max(0, enemy.weak - 1);
    enemy.vuln = Math.max(0, enemy.vuln - 1);
  }
  c.pWeak = Math.max(0, c.pWeak - 1);
  c.pVuln = Math.max(0, c.pVuln - 1);
  if (checkCombatEnd(run)) return true;
  startPlayerTurn(run);
  return true;
}

function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || c.over) return false;
  if (run.hp <= 0) {
    c.over = true;
    run.screen = 'defeat';
    return true;
  }
  if (c.enemies.every((e) => e.hp <= 0)) {
    c.over = true;
    winCombat(run);
    return true;
  }
  return false;
}

function rewardCardChoices(run, kind) {
  const pool = CARDS.filter((card) => !['ink_strike', 'chart_guard', 'sound_depths'].includes(card.id));
  const weights = kind === 'elite'
    ? { common: 35, uncommon: 45, rare: 20 }
    : { common: 45, uncommon: 40, rare: 15 };
  const count = hasRelic(run, 'extraChoice') ? 4 : 3;
  const choices = [];
  let guard = 0;
  while (choices.length < count && guard++ < 200) {
    const rarity = run.rng.weighted(
      Object.entries(weights).map(([value, weight]) => ({ value, weight })),
    );
    const card = run.rng.pick(pool.filter((p) => p.rarity === rarity));
    if (!choices.includes(card.id)) choices.push(card.id);
  }
  return choices;
}

function winCombat(run) {
  const kind = run.combat.kind;
  if (kind === 'boss') {
    run.screen = 'victory';
    log(run, 'The lamp goes dark. Every island holds still, charted at last.');
    return;
  }
  let gold = kind === 'elite'
    ? run.rng.int(55, 78) + relicAmount(run, 'eliteGold')
    : run.rng.int(18, 32) + run.floor;
  gold += relicAmount(run, 'goldBonus');
  gainGold(run, gold);
  const healAmt = relicAmount(run, 'healAfterCombat');
  if (healAmt) heal(run, healAmt);
  if (kind === 'elite') run.stats.elites++;
  run.reward = {
    kind,
    gold,
    cards: rewardCardChoices(run, kind),
    relicId: kind === 'elite' ? randomRelic(run) : null,
  };
  if (run.reward.relicId) gainRelic(run, run.reward.relicId);
  run.screen = 'reward';
  log(run, `Victory. +${gold} Gold. Choose a card for the atlas.`);
}

export function pickReward(run, cardId) {
  if (run.screen !== 'reward' || !run.reward) return false;
  if (cardId) {
    if (!run.reward.cards.includes(cardId)) return false;
    run.deck.push(makeCardInstance(cardId));
    log(run, `${CARD_BY_ID[cardId].name} joins your deck (${run.deck.length} cards).`);
  } else {
    log(run, 'You leave the offered charts behind.');
  }
  backToMap(run);
  return true;
}

// -------------------------------------------------------------- rooms ----

export function restHealAmount(run) {
  return Math.floor(run.maxHp * 0.35) + relicAmount(run, 'restHeal');
}

export function restHeal(run) {
  if (run.screen !== 'rest') return false;
  heal(run, restHealAmount(run));
  log(run, 'You sleep on dry stone and wake with the tide.');
  backToMap(run);
  return true;
}

export function restUpgrade(run, deckUid) {
  if (run.screen !== 'rest') return false;
  const card = run.deck.find((c) => c.uid === deckUid && !c.up);
  if (!card) return false;
  card.up = true;
  log(run, `${CARD_BY_ID[card.id].name} is redrawn in finer ink (+).`);
  backToMap(run);
  return true;
}

function shopPrice(run, base) {
  const discount = relicAmount(run, 'shopDiscount');
  return Math.max(1, Math.round(base * (1 - discount / 100)));
}

export function openShop(run) {
  const pool = CARDS.filter((c) => !['ink_strike', 'chart_guard'].includes(c.id));
  const cards = [];
  let guard = 0;
  while (cards.length < 3 && guard++ < 100) {
    const card = run.rng.pick(pool);
    if (cards.some((c) => c.id === card.id)) continue;
    const base = card.rarity === 'rare' ? 115 : card.rarity === 'uncommon' ? 72 : 46;
    cards.push({ id: card.id, price: shopPrice(run, base + run.rng.int(-6, 8)), sold: false });
  }
  const relics = [];
  guard = 0;
  while (relics.length < 2 && guard++ < 100) {
    const id = randomRelic(run);
    if (!id || relics.some((r) => r.id === id)) break;
    relics.push({ id, price: shopPrice(run, run.rng.int(125, 165)), sold: false });
  }
  run.shop = { cards, relics, removePrice: shopPrice(run, run.removeCost), removed: false };
  run.screen = 'shop';
}

export function shopBuyCard(run, index) {
  const item = run.shop && run.shop.cards[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.deck.push(makeCardInstance(item.id));
  log(run, `Bought ${CARD_BY_ID[item.id].name} for ${item.price} Gold.`);
  return true;
}

export function shopBuyRelic(run, index) {
  const item = run.shop && run.shop.relics[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  gainRelic(run, item.id);
  return true;
}

export function shopRemove(run, deckUid) {
  if (!run.shop || run.shop.removed || run.gold < run.shop.removePrice) return false;
  const idx = run.deck.findIndex((c) => c.uid === deckUid);
  if (idx < 0 || run.deck.length <= 5) return false;
  run.gold -= run.shop.removePrice;
  const [gone] = run.deck.splice(idx, 1);
  run.shop.removed = true;
  run.removeCost += 25;
  log(run, `${CARD_BY_ID[gone.id].name} is scraped off the chart.`);
  return true;
}

export function claimTreasure(run) {
  if (run.screen !== 'treasure') return false;
  if (run.treasureRelic) gainRelic(run, run.treasureRelic);
  else gainGold(run, 60);
  backToMap(run);
  return true;
}

export function eventChoice(run, index) {
  if (run.screen !== 'event' || !run.event) return false;
  const choice = run.event.choices[index];
  if (!choice) return false;
  const f = choice.fx;
  if (f.payGold && run.gold < f.payGold) {
    run.message = `You need ${f.payGold} Gold for that.`;
    return false;
  }
  if (f.payGold) run.gold -= f.payGold;
  if (f.gold) gainGold(run, f.gold);
  if (f.heal) heal(run, f.heal);
  if (f.maxHp) { run.maxHp += f.maxHp; heal(run, f.maxHp); }
  if (f.relic) gainRelic(run, randomRelic(run));
  if (f.rareCard) {
    const rare = run.rng.pick(CARDS.filter((c) => c.rarity === 'rare'));
    run.deck.push(makeCardInstance(rare.id));
    log(run, `${rare.name} joins your deck.`);
  }
  if (f.upgradeRandom) {
    const candidates = run.deck.filter((c) => !c.up);
    if (candidates.length) {
      const card = run.rng.pick(candidates);
      card.up = true;
      log(run, `${CARD_BY_ID[card.id].name} is upgraded (+).`);
    }
  }
  if (f.loseHp) {
    loseHp(run, f.loseHp, 'event');
    if (run.screen === 'defeat') return true;
  }
  if (f.removeCard) {
    run.pendingRemove = true;
    run.screen = 'remove';
    return true;
  }
  backToMap(run);
  return true;
}

export function removeCardFromDeck(run, deckUid) {
  if (run.screen !== 'remove') return false;
  const idx = run.deck.findIndex((c) => c.uid === deckUid);
  if (idx < 0 || run.deck.length <= 5) return false;
  const [gone] = run.deck.splice(idx, 1);
  log(run, `${CARD_BY_ID[gone.id].name} is scraped off the chart.`);
  backToMap(run);
  return true;
}

export function scoreRun(run) {
  const won = run.screen === 'victory';
  return {
    won,
    floor: run.floor,
    kills: run.stats.kills,
    elites: run.stats.elites,
    deckSize: run.deck.length,
    relics: run.relics.length,
    gold: run.gold,
    hpLeft: run.hp,
    score: run.floor * 40 + run.stats.kills * 25 + run.stats.elites * 120
      + run.relics.length * 60 + run.gold + run.hp * 2 + (won ? 1000 : 0),
  };
}
