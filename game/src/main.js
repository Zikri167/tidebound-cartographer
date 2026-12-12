// Tidebound Cartographer — entry point.
// Owns the live run, translates mouse and keyboard into engine calls,
// drains the engine's fx queue into floating numbers and sound, and
// stages deterministic screenshot states via ?shot=…&seed=…

import {
  newRun, startRun, availableNodes, chooseNode, playCard, endTurn,
  pickReward, restHeal, restUpgrade, shopBuyCard, shopBuyRelic, shopRemove,
  claimTreasure, eventChoice, removeCardFromDeck, leaveRoom, gainRelic,
  startCombat, cardNeedsTarget, openShop,
} from './engine.js';
import { CARD_BY_ID, ENEMY_BY_ID, EVENTS } from './data.js';
import { renderRun, renderOverlay, paintAllCreatures, moodFor } from './render.js';
import { paintBackdrop } from './art.js';
import { playSound, toggleMute } from './audio.js';

const stage = document.getElementById('stage');
const uiRoot = document.getElementById('ui');
const overlayRoot = document.getElementById('overlay');
const bgCanvas = document.getElementById('bg');

const params = new URLSearchParams(location.search);
const seedParam = params.get('seed');
const initialSeed = seedParam !== null
  ? seedParam
  : String(Math.floor(1000 + Math.random() * 90000));

let run = newRun(initialSeed);
let selectedCard = null;
let overlay = null;
let lastScreen = null;
let lastMood = null;
let stageScale = 1;

function fitStage() {
  stageScale = Math.min(innerWidth / 1280, innerHeight / 480);
  stage.style.transform = `scale(${stageScale})`;
}
addEventListener('resize', fitStage);
fitStage();

function paintBackground() {
  const mood = moodFor(run);
  if (mood === lastMood) return;
  lastMood = mood;
  paintBackdrop(bgCanvas.getContext('2d'), 1280, 480, mood, run.seed);
}

function render() {
  paintBackground();
  const screenChanged = run.screen !== lastScreen;
  lastScreen = run.screen;
  renderRun(uiRoot, run, { selectedCard, screenChanged }, actions);
  renderOverlay(overlayRoot, run, overlay, actions);
  paintAllCreatures(document, performance.now() / 1000);
  drainFx();
}

// Turn engine fx events into floating numbers, flashes, shake and sound.
function drainFx() {
  const events = run.fx.splice(0, run.fx.length);
  for (const event of events) {
    if (event.kind === 'hit' || event.kind === 'siltTick') {
      floatOver(String(event.enemyUid), `-${event.amount}`, event.kind === 'siltTick' ? 'heal' : '');
      flashFighter(String(event.enemyUid));
      if (event.kind === 'hit') playSound('attack');
    } else if (event.kind === 'playerHit') {
      floatOver('player', `-${event.amount}`, 'hurt');
      flashFighter('player');
      stage.classList.remove('shake');
      void stage.offsetWidth;
      stage.classList.add('shake');
      playSound('hurt');
    } else if (event.kind === 'playerBlocked') {
      floatOver('player', `◆ ${event.amount}`, 'blocked');
      playSound('block');
    } else if (event.kind === 'enemyDown') {
      playSound('enemyDown');
    } else if (event.kind === 'card') {
      playSound(event.cardType === 'attack' ? 'card' : 'card');
    } else if (event.kind === 'relic') {
      playSound('relic');
    } else if (event.kind === 'charge') {
      floatOver(String(event.enemyUid), '☀ …', 'blocked');
    }
  }
}

function fighterCenter(key) {
  const node = uiRoot.querySelector(`[data-fighter="${key}"]`);
  if (!node) return null;
  const stageRect = stage.getBoundingClientRect();
  const rect = node.getBoundingClientRect();
  return {
    x: (rect.left + rect.width / 2 - stageRect.left) / stageScale,
    y: (rect.top - stageRect.top) / stageScale + 34,
  };
}

function floatOver(key, text, cls) {
  const pos = fighterCenter(key);
  if (!pos) return;
  const node = document.createElement('div');
  node.className = `floatnum ${cls}`;
  node.textContent = text;
  node.style.left = `${pos.x - 22 + (Math.random() * 26 - 13)}px`;
  node.style.top = `${pos.y}px`;
  stage.appendChild(node);
  setTimeout(() => node.remove(), 1100);
}

function flashFighter(key) {
  const node = uiRoot.querySelector(`[data-fighter="${key}"]`);
  if (!node) return;
  node.classList.add('hitflash');
  setTimeout(() => node.classList.remove('hitflash'), 190);
}

function afterAction(sound) {
  if (sound) playSound(sound);
  if (run.screen === 'victory') playSound('victory');
  if (run.screen === 'defeat') playSound('defeat');
  if (run.screen === 'remove' && !overlay) {
    overlay = {
      title: '✂ Scrape a Chart',
      sub: 'Choose one card to remove from your deck forever.',
      onPick: (card) => {
        overlay = null;
        removeCardFromDeck(run, card.uid);
        render();
      },
    };
  }
  render();
}

const actions = {
  start() {
    startRun(run);
    afterAction('sail');
  },
  newRun() {
    run = newRun(String(Math.floor(1000 + Math.random() * 90000)));
    selectedCard = null;
    overlay = null;
    lastMood = null;
    startRun(run);
    afterAction('sail');
  },
  chooseNode(nodeId) {
    selectedCard = null;
    if (chooseNode(run, nodeId)) afterAction('sail');
  },
  clickCard(index) {
    const c = run.combat;
    if (!c) return;
    const card = c.hand[index];
    if (!card) return;
    if (CARD_BY_ID[card.id].cost > c.energy) {
      playSound('click');
      return;
    }
    const living = c.enemies.filter((e) => e.hp > 0);
    if (cardNeedsTarget(card) && living.length > 1) {
      selectedCard = selectedCard === index ? null : index;
      playSound('click');
      render();
      return;
    }
    selectedCard = null;
    if (playCard(run, index, living[0] && living[0].uid)) afterAction();
  },
  clickEnemy(uid) {
    if (selectedCard === null) return;
    const index = selectedCard;
    selectedCard = null;
    if (playCard(run, index, uid)) afterAction();
    else render();
  },
  endTurn() {
    selectedCard = null;
    if (endTurn(run)) afterAction('turn');
  },
  pickReward(cardId) {
    if (pickReward(run, cardId)) afterAction(cardId ? 'gold' : 'click');
  },
  restHeal() {
    if (restHeal(run)) afterAction('heal');
  },
  openUpgrade() {
    overlay = {
      title: '✎ Redraw a Card',
      sub: 'Choose a card to upgrade to its stronger + version.',
      cards: run.deck.filter((c) => !c.up),
      onPick: (card) => {
        overlay = null;
        if (restUpgrade(run, card.uid)) afterAction('relic');
        else render();
      },
    };
    render();
  },
  shopBuyCard(index) {
    if (shopBuyCard(run, index)) afterAction('gold');
    else playSound('click');
  },
  shopBuyRelic(index) {
    if (shopBuyRelic(run, index)) afterAction('relic');
    else playSound('click');
  },
  openShopRemove() {
    if (!run.shop || run.shop.removed || run.gold < run.shop.removePrice) {
      playSound('click');
      return;
    }
    overlay = {
      title: '✂ Scrape a Chart',
      sub: `Pay ◎ ${run.shop.removePrice} Gold to remove one card forever.`,
      onPick: (card) => {
        overlay = null;
        if (shopRemove(run, card.uid)) afterAction('gold');
        else render();
      },
    };
    render();
  },
  claimTreasure() {
    if (claimTreasure(run)) afterAction('relic');
  },
  eventChoice(index) {
    if (eventChoice(run, index)) afterAction('click');
    else render();
  },
  leaveRoom() {
    leaveRoom(run);
    afterAction('sail');
  },
  openDeck() {
    overlay = {
      title: `▤ Your Atlas — ${run.deck.length} cards`,
      sub: 'Every card you have drafted, bought or been given on this survey.',
    };
    render();
  },
  closeOverlay() {
    overlay = null;
    if (run.screen === 'remove') {
      // The event already happened; leaving the picker keeps the deck.
      leaveRoom(run);
    }
    render();
  },
  toggleMute() {
    toggleMute();
    render();
  },
};

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'escape') {
    if (overlay) actions.closeOverlay();
    else if (selectedCard !== null) { selectedCard = null; render(); }
    return;
  }
  if (overlay) return;
  if (key === 'd') { actions.openDeck(); return; }
  if (run.screen === 'title' && (key === 'enter' || key === ' ')) {
    event.preventDefault();
    actions.start();
    return;
  }
  if (run.screen === 'combat') {
    if (key === 'e' || key === ' ') {
      event.preventDefault();
      actions.endTurn();
      return;
    }
    const num = Number.parseInt(key, 10);
    if (num >= 1 && num <= 9) {
      if (selectedCard !== null) {
        const living = run.combat.enemies.filter((e) => e.hp > 0);
        const target = living[num - 1];
        if (target) actions.clickEnemy(target.uid);
      } else if (num <= run.combat.hand.length) {
        actions.clickCard(num - 1);
      }
    }
    return;
  }
  if (run.screen === 'reward') {
    const num = Number.parseInt(key, 10);
    if (num >= 1 && num <= run.reward.cards.length) {
      actions.pickReward(run.reward.cards[num - 1]);
    }
    return;
  }
  if (run.screen === 'event') {
    const num = Number.parseInt(key, 10);
    if (num >= 1 && num <= run.event.choices.length) actions.eventChoice(num - 1);
  }
});

// Idle animation: creatures bob and glow; the backdrop stays painted.
function animate() {
  paintAllCreatures(document, performance.now() / 1000);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

// ------------------------------------------------- screenshot staging ----
// ?shot=combat|map|reward|boss&seed=7 builds a real mid-run state through
// the same engine calls a player makes, then arranges the details a
// screenshot should show (a drafted deck, relics, wounds, statuses).

let stagingUid = 9000;
function stagedCard(id, up = false) {
  return { uid: stagingUid++, id, up };
}

function stageDeck(extraIds) {
  for (const id of extraIds) run.deck.push(stagedCard(id));
}

function stageRelics(ids) {
  for (const id of ids) gainRelic(run, id);
  run.fx.length = 0;
}

function stageCombat() {
  startRun(run);
  stageDeck(['squall_lash', 'riptide', 'lantern_flare', 'crosswind', 'hold_fast']);
  stageRelics(['keepsake_anchor', 'gilded_compass', 'tide_ledger']);
  chooseNode(run, availableNodes(run)[0].id);
  run.floor = 6;
  run.hp = 63;
  run.gold = 137;
  const c = run.combat;
  const hermit = ENEMY_BY_ID.hermit_hoarder;
  const jelly = ENEMY_BY_ID.brine_jelly;
  c.enemies = [
    {
      uid: 9101, defId: hermit.id, name: hermit.name, art: hermit.art,
      hp: 27, maxHp: 42, block: 0, str: 0, weak: 0, vuln: 2, silt: 0, thorns: 0,
      dmgBonus: 0, intent: hermit.moves[0], lastMove: 0, repeat: 1, charged: false,
    },
    {
      uid: 9102, defId: jelly.id, name: jelly.name, art: jelly.art,
      hp: 14, maxHp: 24, block: 0, str: 0, weak: 1, vuln: 0, silt: 3, thorns: 0,
      dmgBonus: 0, intent: jelly.moves[0], lastMove: 0, repeat: 1, charged: false,
    },
  ];
  c.hand = [
    stagedCard('squall_lash'), stagedCard('chart_guard', true),
    stagedCard('riptide'), stagedCard('lantern_flare'), stagedCard('crosswind'),
  ];
  c.energy = 2;
  c.playerBlock = 9;
  c.pStr = 1;
  c.drawPile = run.deck.slice(0, 7).map((card) => ({ ...card }));
  c.discard = run.deck.slice(7, 11).map((card) => ({ ...card }));
  c.exhaustPile = [stagedCard('fresh_chart')];
  run.log = [
    'Floor 6: Hermit Hoarder and Brine Jelly block the channel.',
    'You play Rising Pressure. (+1 Strength shown)',
    'Silt eats Brine Jelly for 3.',
  ];
}

function stageMap() {
  startRun(run);
  stageDeck(['squall_lash', 'riptide', 'brass_sextant', 'barnacle_hull', 'keelbreaker']);
  stageRelics(['keepsake_anchor', 'gilded_compass', 'pearl_of_mercy']);
  run.hp = 58;
  run.gold = 164;
  const preference = ['combat', 'event', 'shop', 'treasure', 'rest', 'elite', 'boss'];
  for (let step = 0; step < 6; step++) {
    const options = availableNodes(run).slice()
      .sort((a, b) => preference.indexOf(a.type) - preference.indexOf(b.type));
    const node = options[step % options.length] || options[0];
    run.currentNodeId = node.id;
    run.floor = node.floor + 1;
    run.visited.push(node.id);
  }
  run.screen = 'map';
}

function stageReward() {
  startRun(run);
  stageDeck(['squall_lash', 'riptide', 'brass_sextant', 'barnacle_hull', 'keelbreaker', 'moon_tide']);
  stageRelics(['keepsake_anchor', 'salt_cellar']);
  run.floor = 9;
  run.hp = 52;
  run.gold = 205;
  gainRelic(run, 'storm_glass');
  run.fx.length = 0;
  run.reward = {
    kind: 'elite',
    gold: 68,
    cards: ['squall_lash', 'lighthouse_heart', 'riptide'],
    relicId: 'storm_glass',
  };
  run.screen = 'reward';
}

function stageBoss() {
  startRun(run);
  stageDeck(['final_bearing', 'hold_fast', 'maelstrom', 'storm_surge',
    'squall_lash', 'riptide', 'rising_pressure', 'ink_cloud', 'deep_anchor']);
  stageRelics(['keepsake_anchor', 'gilded_compass', 'tide_ledger', 'iron_rudder', 'beacon_shard']);
  run.floor = 15;
  run.gold = 88;
  startCombat(run, 'boss');
  run.hp = 41;
  const c = run.combat;
  const boss = c.enemies[0];
  boss.hp = 118;
  boss.str = 2;
  boss.vuln = 2;
  boss.silt = 5;
  boss.intent = ENEMY_BY_ID.last_lighthouse.moves.find((m) => m.afterCharge);
  c.hand = [
    stagedCard('final_bearing'), stagedCard('hold_fast'),
    stagedCard('maelstrom'), stagedCard('storm_surge'), stagedCard('ink_strike', true),
  ];
  c.energy = 3;
  c.playerBlock = 12;
  c.pStr = 2;
  c.pWeak = 1;
  c.drawPile = run.deck.slice(0, 11).map((card) => ({ ...card }));
  c.discard = run.deck.slice(11, 17).map((card) => ({ ...card }));
  c.exhaustPile = [stagedCard('drown_the_chart')];
  run.log = [
    'The Last Lighthouse turns its lamp toward you.',
    'The Lamp Gathers…',
    'Silt eats The Last Lighthouse for 5.',
  ];
}

function stageRoom(kind) {
  startRun(run);
  stageDeck(['squall_lash', 'riptide', 'brass_sextant', 'barnacle_hull', 'keelbreaker']);
  stageRelics(['keepsake_anchor', 'gilded_compass']);
  run.floor = 8;
  run.hp = 57;
  run.gold = 214;
  if (kind === 'shop') openShop(run);
  else if (kind === 'event') { run.event = EVENTS[2]; run.screen = 'event'; }
  else if (kind === 'rest') run.screen = 'rest';
  else if (kind === 'treasure') { run.treasureRelic = 'beacon_shard'; run.screen = 'treasure'; }
  else if (kind === 'victory' || kind === 'defeat') {
    run.floor = kind === 'victory' ? 15 : 11;
    run.hp = kind === 'victory' ? 34 : 0;
    run.stats = { kills: 23, combats: 14, elites: 2, cardsPlayed: 96, goldEarned: 640, turns: 61 };
    run.screen = kind;
  }
}

const shot = params.get('shot');
if (shot) document.body.classList.add('staged');
if (shot === 'combat') stageCombat();
else if (shot === 'map') stageMap();
else if (shot === 'reward') stageReward();
else if (shot === 'boss') stageBoss();
else if (['shop', 'event', 'rest', 'treasure', 'victory', 'defeat'].includes(shot)) stageRoom(shot);

render();
