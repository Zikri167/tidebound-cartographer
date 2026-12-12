// Tidebound Cartographer — DOM rendering for every screen.
// The engine owns the truth; this file only paints it and reports clicks
// back through the actions object main.js supplies.

import {
  CARD_BY_ID, RELIC_BY_ID, NODE_TYPES, cardText, cardName, cardFx,
} from './data.js';
import { availableNodes, intentDamage, restHealAmount, scoreRun } from './engine.js';
import { paintCardArt, paintCreature } from './art.js';
import { isMuted } from './audio.js';

function el(tag, cls, html) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

// ------------------------------------------------------------- pieces ----

export function cardElement(card, opts = {}) {
  const def = CARD_BY_ID[card.id];
  const node = el('div', `card ${def.rarity}${opts.unaffordable ? ' unaffordable' : ''}${opts.selected ? ' selected' : ''}${opts.sold ? ' sold' : ''}${opts.pickable ? ' pickable' : ''}`);
  node.title = `${cardName(card)} — ${def.rarity} ${def.type}. ${cardText(card)}`;
  node.appendChild(el('div', 'cost', String(def.cost)));
  node.appendChild(el('div', 'cname', esc(cardName(card))));
  const art = document.createElement('canvas');
  art.className = 'cart';
  art.width = 220;
  art.height = 128;
  art.dataset.cardArt = def.art;
  art.dataset.cardType = def.type;
  art.dataset.cardSeed = card.id + (card.up ? '+' : '');
  node.appendChild(art);
  node.appendChild(el('div', 'ctype', `${def.rarity} ${def.type}`));
  node.appendChild(el('div', 'ctext', esc(cardText(card))));
  if (opts.keyHint) node.appendChild(el('div', 'ckey', opts.keyHint));
  if (opts.onClick) node.addEventListener('click', opts.onClick);
  return node;
}

export function paintAllCardArt(root) {
  for (const canvas of root.querySelectorAll('canvas[data-card-art]')) {
    const ctx = canvas.getContext('2d');
    paintCardArt(ctx, canvas.width, canvas.height,
      canvas.dataset.cardArt, canvas.dataset.cardType, canvas.dataset.cardSeed);
  }
}

export function paintAllCreatures(root, t) {
  for (const canvas of root.querySelectorAll('canvas[data-creature]')) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    paintCreature(ctx, canvas.width, canvas.height,
      canvas.dataset.creature, t, canvas.dataset.creatureSeed || '');
  }
}

function creatureCanvas(art, seed, w = 392, h = 336) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.dataset.creature = art;
  canvas.dataset.creatureSeed = seed;
  return canvas;
}

function statusChips(pairs) {
  const row = el('div', 'statusrow');
  for (const [label, cls] of pairs) {
    if (label) row.appendChild(el('span', `status ${cls || ''}`, esc(label)));
  }
  return row;
}

function topBar(run, actions) {
  const bar = el('div');
  bar.id = 'topbar';
  bar.appendChild(el('span', 'brand', '⚓ Tidebound Cartographer'));
  const hp = el('span', 'stat',
    `<span class="lbl">Hull</span> ♥ ${run.hp}/${run.maxHp}`);
  const hpbar = el('span', 'hpbar');
  const fill = el('div');
  fill.style.width = `${Math.max(0, (run.hp / run.maxHp) * 100)}%`;
  hpbar.appendChild(fill);
  hp.appendChild(hpbar);
  bar.appendChild(hp);
  bar.appendChild(el('span', 'stat', `<span class="lbl">Gold</span> ◎ ${run.gold}`));
  bar.appendChild(el('span', 'stat',
    `<span class="lbl">Floor</span> ${run.floor || '—'} / 15`));
  bar.appendChild(el('span', 'stat', `<span class="lbl">Deck</span> ▤ ${run.deck.length}`));
  bar.appendChild(el('span', 'stat', `<span class="lbl">Seed</span> ${esc(run.seed)}`));
  const relics = el('div');
  relics.id = 'relicrow';
  for (const id of run.relics) {
    const relic = RELIC_BY_ID[id];
    const chip = el('span', 'relic', relic.icon);
    chip.title = `${relic.name} — ${relic.desc}`;
    relics.appendChild(chip);
  }
  bar.appendChild(relics);
  const deckBtn = el('button', 'topbtn', 'Deck (D)');
  deckBtn.addEventListener('click', () => actions.openDeck());
  bar.appendChild(deckBtn);
  const muteBtn = el('button', 'topbtn', isMuted() ? '♪ off' : '♪ on');
  muteBtn.title = 'Toggle sound';
  muteBtn.addEventListener('click', () => actions.toggleMute());
  bar.appendChild(muteBtn);
  return bar;
}

// ------------------------------------------------------------ screens ----

function titleScreen(run, actions) {
  const wrap = el('div', 'titlewrap');
  const box = el('div', 'titlebox');
  box.appendChild(el('div', 'over', 'A roguelike deckbuilder'));
  box.appendChild(el('h1', '', 'Tidebound<br><em>Cartographer</em>'));
  box.appendChild(el('p', '',
    'You chart a drowned archipelago that rearranges itself every run. '
    + 'Your cards are maps, storms and tides; the deep sends its wardens to stop the survey. '
    + 'Sail 15 floors of branching water and put out the Last Lighthouse.'));
  const how = el('div', 'panel howto');
  how.innerHTML =
    '<div><b>Play cards</b> with mouse or keys <span class="kbd">1</span>–<span class="kbd">9</span>; '
    + 'click a glowing enemy to aim. <span class="kbd">E</span> ends the turn.</div>'
    + '<div><b>Read intents</b> above each enemy — the number is the damage coming. Block, Weak and Vulnerable bend it.</div>'
    + '<div><b>Build the deck</b>: draft a card after every fight, upgrade at rests, '
    + 'buy relics at raft-markets, and choose your route on the chart. <span class="kbd">D</span> views your deck.</div>';
  box.appendChild(how);
  const row = el('div', 'title-actions');
  const start = el('button', 'btn gold', '⚓ &nbsp;Begin the survey');
  start.addEventListener('click', () => actions.start());
  row.appendChild(start);
  row.appendChild(el('span', 'seednote',
    `Seed ${esc(run.seed)} · 45 cards · 16 relics · every run different`));
  box.appendChild(row);
  wrap.appendChild(box);
  const hero = creatureCanvas('cartographer', 'hero', 420, 420);
  hero.style.width = '300px';
  hero.style.height = '300px';
  hero.style.filter = 'drop-shadow(0 18px 30px rgba(0,0,0,.6))';
  wrap.appendChild(hero);
  return wrap;
}

function mapScreen(run, actions) {
  const wrap = el('div');
  const head = el('div', 'maphead');
  head.appendChild(el('h2', '', 'The Shifting Chart'));
  head.appendChild(el('span', 'hint',
    run.currentNodeId
      ? 'The tide has moved the islands again. Choose the next leg of the survey.'
      : 'Three channels open before you. Pick where the survey begins.'));
  wrap.appendChild(head);
  const map = el('div', 'mapwrap');
  const available = new Set(availableNodes(run).map((n) => n.id));
  const pos = (node) => ({
    x: 52 + node.floor * 81,
    y: node.type === 'boss' ? 168 : 52 + node.lane * 82,
  });
  let paths = '';
  for (const floor of run.map.floors) {
    for (const node of floor) {
      for (const edgeId of node.edges) {
        const target = run.map.byId[edgeId];
        const a = pos(node);
        const b = pos(target);
        const travelled = run.visited.includes(node.id) && run.visited.includes(edgeId);
        const open = node.id === run.currentNodeId && available.has(edgeId)
          || (!run.currentNodeId && node.floor === 0);
        const midX = (a.x + b.x) / 2;
        const stroke = travelled ? '#ffcf7d' : open ? 'rgba(255,233,176,.85)' : 'rgba(159,196,207,.34)';
        const width = travelled || open ? '3' : '2';
        const dash = !travelled && !open ? ' stroke-dasharray="5 6"' : '';
        paths += `<path d="M ${a.x} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${b.x} ${b.y}"`
          + ` fill="none" stroke="${stroke}" stroke-width="${width}"${dash}/>`;
      }
    }
  }
  const svgWrap = el('div');
  svgWrap.innerHTML = `<svg viewBox="0 0 1264 356">${paths}</svg>`;
  map.appendChild(svgWrap.firstChild);
  for (const floor of run.map.floors) {
    for (const node of floor) {
      const info = NODE_TYPES[node.type];
      const isAvailable = available.has(node.id);
      const visited = run.visited.includes(node.id);
      const cls = ['mapnode'];
      if (node.type === 'boss') cls.push('boss');
      if (visited) cls.push('visited');
      if (node.id === run.currentNodeId) cls.push('current');
      if (isAvailable) cls.push('available');
      if (!visited && !isAvailable) cls.push('dim');
      const btn = el('button', cls.join(' '), info.icon);
      const p = pos(node);
      btn.style.left = `${p.x}px`;
      btn.style.top = `${p.y}px`;
      btn.title = `Floor ${node.floor + 1} — ${info.label}. ${info.blurb}`;
      btn.appendChild(el('span', 'nlabel', info.label));
      if (isAvailable) btn.addEventListener('click', () => actions.chooseNode(node.id));
      map.appendChild(btn);
    }
  }
  wrap.appendChild(map);
  const legend = el('div', 'maplegend');
  legend.innerHTML = Object.values(NODE_TYPES)
    .map((n) => `<span><b>${n.icon}</b> ${n.label}</span>`).join('');
  wrap.appendChild(legend);
  return wrap;
}

function intentBadge(enemy) {
  const move = enemy.intent;
  let cls = 'intent';
  let text = '';
  if (move.kind === 'attack') {
    const { dmg, hits } = intentDamage(enemy);
    text = `⚔ ${dmg}${hits > 1 ? ` × ${hits}` : ''}${move.silt ? ` · Silt ${move.silt}` : ''}`;
  } else if (move.kind === 'defend') {
    cls += ' defend';
    text = `◆ Block ${move.block || 0}${move.buff ? ` · +${move.buff} Str` : ''}`;
  } else if (move.kind === 'buff') {
    cls += ' buff';
    text = `▲ +${move.str || move.buff || 0} Strength`;
  } else if (move.kind === 'debuff') {
    cls += ' debuff';
    text = `▼ ${move.status === 'weak' ? 'Weak' : 'Vulnerable'} ${move.amount}`;
  } else if (move.kind === 'charge') {
    cls += ' buff';
    text = '☀ Charging…';
  }
  const badge = el('span', cls, `${esc(text)} <span class="iname">${esc(move.label)}</span>`);
  return badge;
}

function enemyStatuses(enemy) {
  return statusChips([
    enemy.str ? [`▲ Strength ${enemy.str}`, 'bad'] : null,
    enemy.vuln ? [`Vulnerable ${enemy.vuln}`, 'good'] : null,
    enemy.weak ? [`Weak ${enemy.weak}`, 'good'] : null,
    enemy.silt ? [`Silt ${enemy.silt}`, 'good'] : null,
    enemy.thorns ? [`Barnacles ${enemy.thorns}`, 'bad'] : null,
  ].filter(Boolean));
}

function combatScreen(run, ui, actions) {
  const c = run.combat;
  const wrap = el('div');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.height = '100%';
  const arena = el('div', 'arena');

  if (ui.selectedCard !== null && ui.selectedCard !== undefined) {
    const card = c.hand[ui.selectedCard];
    if (card) {
      arena.appendChild(el('div', 'targetbanner',
        `Aiming ${esc(CARD_BY_ID[card.id].name)} — click an enemy (or press its number), Esc to cancel`));
    }
  }

  // The cartographer, stage left.
  const player = el('div', 'fighter playerbox');
  player.dataset.fighter = 'player';
  player.appendChild(creatureCanvas('cartographer', 'player'));
  player.appendChild(el('div', 'fname', 'The Cartographer'));
  const php = el('div', 'fhp', `<span>♥ ${run.hp}/${run.maxHp}</span>`);
  const phpbar = el('span', 'hpbar');
  const pfill = el('div');
  pfill.style.width = `${Math.max(0, (run.hp / run.maxHp) * 100)}%`;
  phpbar.appendChild(pfill);
  php.appendChild(phpbar);
  if (c.playerBlock > 0) php.appendChild(el('span', 'blockchip', `◆ ${c.playerBlock}`));
  player.appendChild(php);
  player.appendChild(statusChips([
    c.pStr ? [`▲ Strength ${c.pStr}`, 'good'] : null,
    c.pDex ? [`Steady ${c.pDex}`, 'good'] : null,
    c.pThorns ? [`Barnacles ${c.pThorns}`, 'good'] : null,
    c.pRegen ? [`Regen ${c.pRegen}`, 'good'] : null,
    c.pWeak ? [`Weak ${c.pWeak}`, 'bad'] : null,
    c.pVuln ? [`Vulnerable ${c.pVuln}`, 'bad'] : null,
    c.pSilt ? [`Silt ${c.pSilt}`, 'bad'] : null,
  ].filter(Boolean)));
  arena.appendChild(player);

  const logBox = el('div', 'combatlog');
  for (const line of run.log.slice(-4)) logBox.appendChild(el('div', '', esc(line)));
  arena.appendChild(logBox);

  const living = c.enemies.filter((e) => e.hp > 0);
  const centers = c.enemies.length === 1 ? [930]
    : c.enemies.length === 2 ? [770, 1060]
      : [640, 880, 1120];
  c.enemies.forEach((enemy, i) => {
    const isBoss = enemy.defId === 'last_lighthouse';
    const box = el('div', `fighter${enemy.hp <= 0 ? ' dead' : ''}${ui.selectedCard !== null && ui.selectedCard !== undefined && enemy.hp > 0 ? ' targetable' : ''}`);
    box.dataset.fighter = String(enemy.uid);
    box.style.left = `${centers[i] - (isBoss ? 135 : 98)}px`;
    if (isBoss) box.style.width = '270px';
    if (enemy.hp > 0) box.appendChild(intentBadge(enemy));
    const canvas = creatureCanvas(enemy.art, String(enemy.uid), isBoss ? 540 : 392, isBoss ? 400 : 336);
    if (isBoss) { canvas.style.width = '196px'; canvas.style.height = '145px'; }
    box.appendChild(canvas);
    box.appendChild(el('div', 'fname', esc(enemy.name)));
    const hp = el('div', 'fhp', `<span>♥ ${enemy.hp}/${enemy.maxHp}</span>`);
    const hpbar = el('span', 'hpbar');
    const fill = el('div');
    fill.style.width = `${Math.max(0, (enemy.hp / enemy.maxHp) * 100)}%`;
    hpbar.appendChild(fill);
    hp.appendChild(hpbar);
    if (enemy.block > 0) hp.appendChild(el('span', 'blockchip', `◆ ${enemy.block}`));
    box.appendChild(hp);
    box.appendChild(enemyStatuses(enemy));
    if (enemy.hp > 0) {
      box.addEventListener('click', () => actions.clickEnemy(enemy.uid));
    }
    arena.appendChild(box);
  });
  wrap.appendChild(arena);

  const handbar = el('div', 'handbar');
  const orb = el('div', 'energyorb');
  orb.appendChild(el('div', 'orb', `${c.energy}`));
  orb.appendChild(el('div', 'elbl', 'ENERGY'));
  handbar.appendChild(orb);
  const hand = el('div');
  hand.id = 'hand';
  c.hand.forEach((card, i) => {
    const def = CARD_BY_ID[card.id];
    const node = cardElement(card, {
      unaffordable: def.cost > c.energy,
      selected: ui.selectedCard === i,
      keyHint: String(i + 1),
      onClick: () => actions.clickCard(i),
    });
    if (c.hand.length > 6) node.style.setProperty('--cw', '112px');
    hand.appendChild(node);
  });
  if (!c.hand.length) {
    hand.appendChild(el('div', 'hint', 'Your hand is empty — end the turn to draw again.'));
  }
  handbar.appendChild(hand);
  const piles = el('div', 'pilebox');
  const pileRow = el('div', 'piles');
  pileRow.appendChild(el('div', 'pile', `<b>${c.drawPile.length}</b>Draw pile`));
  pileRow.appendChild(el('div', 'pile', `<b>${c.discard.length}</b>Discard`));
  pileRow.appendChild(el('div', 'pile', `<b>${c.exhaustPile.length}</b>Exhaust`));
  piles.appendChild(pileRow);
  const endBtn = el('button', 'btn gold', 'End Turn (E) ▸');
  endBtn.id = 'endturn';
  endBtn.addEventListener('click', () => actions.endTurn());
  piles.appendChild(endBtn);
  handbar.appendChild(piles);
  wrap.appendChild(handbar);
  return wrap;
}

function deckStrip(run) {
  const strip = el('div', 'panel deckstrip');
  strip.appendChild(el('span', '', `<b>Your deck (${run.deck.length})</b> — it grows by every card you draft:`));
  const minis = el('div', 'minis');
  const sorted = run.deck.slice().sort((a, b) =>
    CARD_BY_ID[a.id].name.localeCompare(CARD_BY_ID[b.id].name));
  for (const card of sorted) {
    minis.appendChild(el('span', `minicard ${CARD_BY_ID[card.id].rarity}`, esc(cardName(card))));
  }
  strip.appendChild(minis);
  return strip;
}

function rewardScreen(run, actions) {
  const wrap = el('div', 'choicescreen');
  const reward = run.reward;
  wrap.appendChild(el('h2', '', reward.kind === 'elite' ? '♛ Elite Sunk!' : '⚔ Channel Cleared'));
  let sub = `+${reward.gold} Gold salvaged. Draft one card into your atlas — or skip to keep the deck lean.`;
  if (reward.relicId) {
    const relic = RELIC_BY_ID[reward.relicId];
    sub += ` Relic claimed: ${relic.icon} ${relic.name} (${relic.desc})`;
  }
  wrap.appendChild(el('div', 'sub', esc(sub)));
  const row = el('div', 'cardrow');
  reward.cards.forEach((id, i) => {
    row.appendChild(cardElement({ id, up: false }, {
      keyHint: String(i + 1),
      onClick: () => actions.pickReward(id),
    }));
  });
  wrap.appendChild(row);
  const skip = el('button', 'btn', 'Skip — draft nothing');
  skip.style.marginTop = '14px';
  skip.addEventListener('click', () => actions.pickReward(null));
  wrap.appendChild(skip);
  wrap.appendChild(deckStrip(run));
  return wrap;
}

function restScreen(run, actions) {
  const wrap = el('div', 'choicescreen');
  wrap.appendChild(el('h2', '', '☾ A Dry Rock'));
  wrap.appendChild(el('div', 'sub',
    'Gulls, a fire of driftwood, and one quiet hour before the tide turns. Choose one.'));
  const row = el('div', 'optionrow');
  const healBtn = el('button', 'panel option');
  healBtn.innerHTML = `<h3>♥ Rest</h3><p>Heal <b>${restHealAmount(run)} HP</b> `
    + `(now ${run.hp}/${run.maxHp}). The charts can wait until morning.</p>`;
  healBtn.addEventListener('click', () => actions.restHeal());
  row.appendChild(healBtn);
  const upBtn = el('button', 'panel option');
  const upgradable = run.deck.filter((c) => !c.up).length;
  upBtn.innerHTML = `<h3>✎ Redraw a card</h3><p>Upgrade one of your ${upgradable} un-upgraded cards `
    + 'to its stronger + version, permanently.</p>';
  upBtn.disabled = upgradable === 0;
  upBtn.addEventListener('click', () => actions.openUpgrade());
  row.appendChild(upBtn);
  wrap.appendChild(row);
  wrap.appendChild(deckStrip(run));
  return wrap;
}

function shopScreen(run, actions) {
  const wrap = el('div', 'choicescreen');
  wrap.appendChild(el('h2', '', '◎ The Raft-Market'));
  wrap.appendChild(el('div', 'sub',
    `"Charts, charms, and other people's luck," says the merchant. You carry ◎ ${run.gold} Gold.`));
  const grid = el('div', 'shopgrid');
  run.shop.cards.forEach((item, i) => {
    const col = el('div', 'shopcol');
    col.appendChild(cardElement({ id: item.id, up: false }, {
      sold: item.sold,
      unaffordable: !item.sold && run.gold < item.price,
      onClick: () => actions.shopBuyCard(i),
    }));
    col.appendChild(el('div', 'pricetag', item.sold ? 'SOLD' : `◎ ${item.price}`));
    grid.appendChild(col);
  });
  run.shop.relics.forEach((item, i) => {
    const relic = RELIC_BY_ID[item.id];
    const col = el('div', 'shopcol');
    const card = el('div', `panel reliccard${item.sold ? ' sold' : ''}`);
    card.innerHTML = `<div class="ricon">${relic.icon}</div><h3>${esc(relic.name)}</h3><p>${esc(relic.desc)}</p>`;
    card.addEventListener('click', () => actions.shopBuyRelic(i));
    col.appendChild(card);
    col.appendChild(el('div', 'pricetag', item.sold ? 'SOLD' : `◎ ${item.price}`));
    grid.appendChild(col);
  });
  const removeCol = el('div', 'shopcol');
  const removeCard = el('div', `panel reliccard${run.shop.removed ? ' sold' : ''}`);
  removeCard.innerHTML = '<div class="ricon">✂</div><h3>Scrape a Chart</h3>'
    + '<p>Remove one card from your deck forever. A lean deck draws its best pages.</p>';
  removeCard.addEventListener('click', () => actions.openShopRemove());
  removeCol.appendChild(removeCard);
  removeCol.appendChild(el('div', 'pricetag',
    run.shop.removed ? 'DONE' : `◎ ${run.shop.removePrice}`));
  grid.appendChild(removeCol);
  wrap.appendChild(grid);
  const leave = el('button', 'btn gold', 'Sail on ▸');
  leave.style.marginTop = '12px';
  leave.addEventListener('click', () => actions.leaveRoom());
  wrap.appendChild(leave);
  return wrap;
}

function eventScreen(run, actions) {
  const wrap = el('div', 'choicescreen');
  wrap.appendChild(el('h2', '', `? ${esc(run.event.title)}`));
  const box = el('div', 'panel eventbox');
  box.appendChild(el('div', 'body', esc(run.event.body)));
  if (run.message) {
    box.appendChild(el('div', 'sub', esc(run.message)));
  }
  const choices = el('div', 'eventchoices');
  run.event.choices.forEach((choice, i) => {
    const btn = el('button', 'eventchoice',
      `<b>${i + 1}. ${esc(choice.label)}</b><span>${esc(choice.detail)}</span>`);
    btn.addEventListener('click', () => actions.eventChoice(i));
    choices.appendChild(btn);
  });
  box.appendChild(choices);
  wrap.appendChild(box);
  return wrap;
}

function treasureScreen(run, actions) {
  const wrap = el('div', 'choicescreen');
  wrap.appendChild(el('h2', '', '✦ Treasure in the Shallows'));
  if (run.treasureRelic) {
    const relic = RELIC_BY_ID[run.treasureRelic];
    wrap.appendChild(el('div', 'sub', 'Half-buried in wet sand, something that remembers being important.'));
    const card = el('div', 'panel reliccard');
    card.style.width = '240px';
    card.style.marginTop = '20px';
    card.innerHTML = `<div class="ricon" style="font-size:52px">${relic.icon}</div>`
      + `<h3 style="font-size:21px">${esc(relic.name)}</h3><p style="font-size:14.5px">${esc(relic.desc)}</p>`;
    wrap.appendChild(card);
  } else {
    wrap.appendChild(el('div', 'sub', 'The strongbox holds 60 Gold and a smell of tar.'));
  }
  const claim = el('button', 'btn gold', 'Claim it ▸');
  claim.style.marginTop = '20px';
  claim.addEventListener('click', () => actions.claimTreasure());
  wrap.appendChild(claim);
  return wrap;
}

function endScreen(run, actions) {
  const wrap = el('div', 'endscreen');
  const box = el('div', 'panel endbox');
  const score = scoreRun(run);
  if (score.won) {
    box.appendChild(el('h2', '', '☀ The Atlas Is Complete'));
    box.appendChild(el('div', 'epitaph',
      'The Last Lighthouse goes dark, and for one held breath every island stays where you drew it. '
      + 'Then the tide, politely, begins again.'));
  } else {
    box.appendChild(el('h2', '', '≈ The Tide Takes the Chart'));
    box.appendChild(el('div', 'epitaph',
      `Your survey ends on floor ${run.floor}. Somewhere below, a crab is wearing your hat. `
      + 'The archipelago rearranges itself for the next cartographer.'));
  }
  const table = el('div', 'scoretable');
  const rows = [
    ['Floors charted', `${score.floor} / 15`],
    ['Creatures sunk', score.kills],
    ['Elites defeated', score.elites],
    ['Deck size', score.deckSize],
    ['Relics carried', score.relics],
    ['Gold remaining', score.gold],
    ['Hull remaining', `${score.hpLeft} HP`],
  ];
  for (const [label, value] of rows) {
    table.appendChild(el('span', '', esc(label)));
    table.appendChild(el('span', '', esc(value)));
  }
  table.appendChild(el('span', 'total', 'Survey score'));
  table.appendChild(el('span', 'total', String(score.score)));
  box.appendChild(table);
  const again = el('button', 'btn gold', '⚓ &nbsp;Chart a new archipelago');
  again.addEventListener('click', () => actions.newRun());
  box.appendChild(again);
  wrap.appendChild(box);
  return wrap;
}

// -------------------------------------------------------------- entry ----

const MOOD_BY_SCREEN = {
  title: 'dusk', map: 'dawn', combat: 'dusk', reward: 'dawn',
  rest: 'night', shop: 'dusk', event: 'storm', treasure: 'dawn',
  remove: 'storm', victory: 'dawn', defeat: 'night',
};

export function moodFor(run) {
  if (run.screen === 'combat' && run.combat && run.combat.kind === 'boss') return 'night';
  if (run.screen === 'combat' && run.combat && run.combat.kind === 'elite') return 'storm';
  return MOOD_BY_SCREEN[run.screen] || 'dusk';
}

export function renderRun(root, run, ui, actions) {
  root.innerHTML = '';
  root.appendChild(topBar(run, actions));
  const screen = el('div', 'screen');
  if (ui.screenChanged) screen.classList.add('screen-in');
  let content;
  switch (run.screen) {
    case 'title': content = titleScreen(run, actions); break;
    case 'map': content = mapScreen(run, actions); break;
    case 'combat': content = combatScreen(run, ui, actions); break;
    case 'reward': content = rewardScreen(run, actions); break;
    case 'rest': content = restScreen(run, actions); break;
    case 'shop': content = shopScreen(run, actions); break;
    case 'event': content = eventScreen(run, actions); break;
    case 'treasure': content = treasureScreen(run, actions); break;
    case 'victory': case 'defeat': content = endScreen(run, actions); break;
    default: content = mapScreen(run, actions); break;
  }
  screen.appendChild(content);
  root.appendChild(screen);
  paintAllCardArt(root);
}

export function renderOverlay(root, run, overlay, actions) {
  root.innerHTML = '';
  if (!overlay) {
    root.classList.remove('open');
    return;
  }
  root.classList.add('open');
  root.appendChild(el('h2', '', esc(overlay.title)));
  root.appendChild(el('div', 'sub', esc(overlay.sub)));
  const grid = el('div', 'deckgrid');
  const cards = overlay.cards || run.deck;
  for (const card of cards) {
    grid.appendChild(cardElement(card, {
      pickable: Boolean(overlay.onPick),
      onClick: overlay.onPick ? () => overlay.onPick(card) : undefined,
    }));
  }
  root.appendChild(grid);
  const close = el('button', 'btn', overlay.closeLabel || 'Close (Esc)');
  close.addEventListener('click', () => actions.closeOverlay());
  root.appendChild(close);
  paintAllCardArt(root);
}
