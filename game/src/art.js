// Tidebound Cartographer — all artwork is painted here, in code.
// Layered canvas seascapes, one motif per card, and a distinct silhouette
// for every creature. No image files, no fonts, no network: just paths.

import { artRng } from './rng.js';

function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

function limb(ctx, x1, y1, cx, cy, x2, y2, width) {
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, x2, y2);
  ctx.stroke();
}

function glowEye(ctx, x, y, r, color = '#ffd97a') {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = r * 3.2;
  ctx.fillStyle = color;
  ellipse(ctx, x, y, r, r);
  ctx.restore();
}

function waveLines(ctx, w, h, rng, color, count, yBase) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < count; i++) {
    const y = yBase + rng.next() * (h - yBase - 4);
    const x = rng.next() * w * 0.8;
    const len = 26 + rng.next() * 90;
    ctx.globalAlpha = 0.14 + rng.next() * 0.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 3.5, x + len, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function islandSilhouette(ctx, w, horizon, rng, color, peaks) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-10, horizon);
  let x = -10;
  while (x < w + 10) {
    const peakW = 90 + rng.next() * 190;
    const peakH = 12 + rng.next() * peaks;
    ctx.quadraticCurveTo(x + peakW * 0.4, horizon - peakH, x + peakW * 0.62, horizon - peakH * 0.55);
    ctx.quadraticCurveTo(x + peakW * 0.85, horizon - peakH * 0.25, x + peakW, horizon);
    x += peakW;
  }
  ctx.lineTo(w + 10, horizon + 4);
  ctx.lineTo(-10, horizon + 4);
  ctx.closePath();
  ctx.fill();
}

function distantLighthouse(ctx, x, baseY, scale, beamAlpha) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  if (beamAlpha > 0) {
    const beam = ctx.createLinearGradient(0, -118, -260, -70);
    beam.addColorStop(0, `rgba(255,224,150,${beamAlpha})`);
    beam.addColorStop(1, 'rgba(255,224,150,0)');
    ctx.fillStyle = beam;
    poly(ctx, [[0, -122], [-270, -150], [-270, -38], [0, -108]]);
  }
  ctx.fillStyle = '#101c2c';
  poly(ctx, [[-13, 0], [-8, -104], [8, -104], [13, 0]]);
  ctx.fillStyle = '#1d3247';
  poly(ctx, [[-10.5, -34], [10.5, -34], [11.5, -14], [-11.5, -14]]);
  poly(ctx, [[-9, -72], [9, -72], [9.8, -54], [-9.8, -54]]);
  ctx.fillStyle = '#0a1420';
  poly(ctx, [[-11, -104], [11, -104], [6, -126], [-6, -126]]);
  glowEye(ctx, 0, -113, 5.5);
  ctx.restore();
}

// The drowned-archipelago backdrop behind every screen. `mood` shifts the
// palette: dusk for combat, deep night for the boss, parchment dawn for
// the map, storm grey for events.
export function paintBackdrop(ctx, w, h, mood, seedKey) {
  const rng = artRng(seedKey + mood);
  const palettes = {
    dusk: ['#1b2f4a', '#2e4a63', '#7a5a4e', '#0d2233', '#12303f'],
    night: ['#060d1a', '#10233a', '#27435c', '#071624', '#0b2436'],
    dawn: ['#274b63', '#4a7a8c', '#c9a06a', '#17384a', '#1d4a55'],
    storm: ['#1a2534', '#33465c', '#5d6b74', '#0e1e2c', '#16303c'],
  };
  const [skyTop, skyMid, glow, seaTop, seaDeep] = palettes[mood] || palettes.dusk;
  const horizon = h * 0.58;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, skyTop);
  sky.addColorStop(0.72, skyMid);
  sky.addColorStop(1, glow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon + 1);

  // Stars fading toward the horizon glow.
  for (let i = 0; i < 90; i++) {
    const y = rng.next() * horizon * 0.8;
    ctx.globalAlpha = 0.5 * (1 - y / horizon) * rng.next();
    ctx.fillStyle = '#e8f2ff';
    ellipse(ctx, rng.next() * w, y, 1.1, 1.1);
  }
  ctx.globalAlpha = 1;

  // A low moon with a halo, always off to one side.
  const moonX = w * 0.84;
  const moonY = h * 0.16;
  const halo = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, 74);
  halo.addColorStop(0, 'rgba(255,240,200,0.5)');
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo;
  ellipse(ctx, moonX, moonY, 74, 74);
  ctx.fillStyle = '#f4e8c8';
  ellipse(ctx, moonX, moonY, 21, 21);
  ctx.fillStyle = skyMid;
  ctx.globalAlpha = 0.55;
  ellipse(ctx, moonX - 9, moonY - 4, 17, 17);
  ctx.globalAlpha = 1;

  islandSilhouette(ctx, w, horizon, rng, 'rgba(16,34,50,0.55)', 44);
  distantLighthouse(ctx, w * 0.955, horizon + 2, 0.62, mood === 'night' ? 0.4 : 0.22);
  islandSilhouette(ctx, w, horizon + 6, rng, 'rgba(8,20,32,0.85)', 26);

  const sea = ctx.createLinearGradient(0, horizon, 0, h);
  sea.addColorStop(0, seaTop);
  sea.addColorStop(1, seaDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, w, h - horizon);
  // Moon glitter on the water.
  for (let i = 0; i < 46; i++) {
    const y = horizon + 4 + rng.next() * (h - horizon - 8);
    const spread = 8 + (y - horizon) * 0.55;
    const x = moonX + (rng.next() - 0.5) * spread * 2;
    ctx.globalAlpha = 0.1 + rng.next() * 0.3;
    ctx.fillStyle = '#ffe9b0';
    ctx.fillRect(x, y, 7 + rng.next() * 22, 1.6);
  }
  ctx.globalAlpha = 1;
  waveLines(ctx, w, h, rng, '#bfe0ea', 42, horizon + 6);

  // Soft vignette so panels and cards sit on top comfortably.
  const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, w * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(2,8,14,0.5)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------- card art ----

const CARD_ART_BG = {
  attack: ['#3a2333', '#6e3540', '#c96f4a'],
  skill: ['#12303c', '#1d5563', '#3f9a8c'],
  power: ['#241a3e', '#45306e', '#8a6ac9'],
};

export function paintCardArt(ctx, w, h, kind, type, seedKey) {
  const rng = artRng(seedKey);
  const [deep, mid, bright] = CARD_ART_BG[type] || CARD_ART_BG.skill;
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, deep);
  bg.addColorStop(0.62, mid);
  bg.addColorStop(1, bright);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Chart grid: every card is a piece of a map.
  ctx.strokeStyle = 'rgba(255,240,210,0.13)';
  ctx.lineWidth = 1;
  for (let x = 12; x < w; x += 18) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 10; y < h; y += 16) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  ctx.save();
  ctx.translate(w / 2, h / 2);
  const s = Math.min(w, h) / 64;
  ctx.scale(s, s);
  drawMotif(ctx, kind, rng);
  ctx.restore();
  waveLines(ctx, w, h, rng, '#ffffff', 7, h * 0.62);
}

function drawMotif(ctx, kind, rng) {
  const ink = '#f7ecd2';
  const gold = '#ffcf7d';
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  switch (kind) {
    case 'wave': case 'pool': case 'spiral': {
      for (let row = 0; row < 3; row++) {
        ctx.globalAlpha = 0.95 - row * 0.24;
        ctx.beginPath();
        for (let x = -30; x <= 30; x += 3) {
          const y = -12 + row * 13 + Math.sin((x + row * 9) / 8) * 5;
          if (x === -30) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (kind === 'spiral') {
        ctx.strokeStyle = gold;
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 5; a += 0.22) {
          const r = 2 + a * 1.7;
          const x = Math.cos(a) * r;
          const y = -16 + Math.sin(a) * r * 0.62;
          if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      break;
    }
    case 'anchor': case 'hook': {
      ctx.strokeStyle = gold;
      ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.arc(0, -20, 6.5, 0, Math.PI * 2); ctx.stroke();
      limb(ctx, 0, -13, 0, 4, 0, 20, 4.4);
      limb(ctx, -15, -4, 0, -4, 15, -4, 4);
      ctx.beginPath(); ctx.arc(0, 2, 19, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
      poly(ctx, [[-21, 6], [-13, 4], [-17, 14]]);
      poly(ctx, [[21, 6], [13, 4], [17, 14]]);
      break;
    }
    case 'compass': case 'sextant': case 'mirror': {
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 18.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = gold;
      poly(ctx, [[0, -17], [4.5, 0], [0, 17], [-4.5, 0]]);
      ctx.fillStyle = '#fff6e0';
      poly(ctx, [[-17, 0], [0, -4.5], [17, 0], [0, 4.5]]);
      ellipse(ctx, 0, 0, 3.4, 3.4);
      break;
    }
    case 'storm': case 'wind': {
      ctx.fillStyle = 'rgba(247,236,210,0.92)';
      ellipse(ctx, -9, -13, 16, 10);
      ellipse(ctx, 8, -16, 15, 11);
      ellipse(ctx, 0, -8, 19, 9);
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(3, -4); ctx.lineTo(-5, 10); ctx.lineTo(2, 10); ctx.lineTo(-4, 24);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(191,224,234,0.8)';
      ctx.lineWidth = 2.2;
      for (const dx of [-20, -13, 13, 20]) limb(ctx, dx, 2, dx - 3, 10, dx - 5, 18, 2.2);
      break;
    }
    case 'lantern': case 'lighthouse': case 'bell': {
      const beam = ctx.createRadialGradient(0, -6, 2, 0, -6, 34);
      beam.addColorStop(0, 'rgba(255,220,140,0.85)');
      beam.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = beam;
      ellipse(ctx, 0, -6, 34, 34);
      ctx.fillStyle = '#22303e';
      poly(ctx, [[-8, 24], [-5, -12], [5, -12], [8, 24]]);
      ctx.fillStyle = ink;
      poly(ctx, [[-6.6, 8], [6.6, 8], [7.4, 18], [-7.4, 18]]);
      ctx.fillStyle = '#22303e';
      poly(ctx, [[-8, -12], [8, -12], [4, -24], [-4, -24]]);
      glowEye(ctx, 0, -16, 4);
      break;
    }
    case 'squid': case 'eel': {
      ctx.fillStyle = 'rgba(247,236,210,0.94)';
      ellipse(ctx, 0, -12, 13, 16);
      ctx.strokeStyle = ink;
      for (let i = -2; i <= 2; i++) {
        limb(ctx, i * 6, 2, i * 11, 13, i * 8 + (i % 2 ? 6 : -6), 25, 3.6);
      }
      ctx.fillStyle = '#22303e';
      ellipse(ctx, -5, -14, 2.6, 3.4);
      ellipse(ctx, 5, -14, 2.6, 3.4);
      break;
    }
    case 'map': {
      ctx.fillStyle = '#f2e3bd';
      poly(ctx, [[-27, -18], [-9, -23], [9, -17], [27, -22], [27, 18], [9, 23], [-9, 17], [-27, 22]]);
      ctx.strokeStyle = '#8a6a45';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-9, -23); ctx.lineTo(-9, 17); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(9, -17); ctx.lineTo(9, 23); ctx.stroke();
      ctx.strokeStyle = '#a34a3a';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([4, 3.4]);
      ctx.beginPath();
      ctx.moveTo(-21, 13);
      ctx.quadraticCurveTo(-6, -8, 6, 2);
      ctx.quadraticCurveTo(14, 8, 19, -9);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#a34a3a';
      limb(ctx, 15, -13, 19, -9, 23, -5, 3);
      limb(ctx, 23, -13, 19, -9, 15, -5, 3);
      break;
    }
    case 'coin': {
      for (const [x, y, r] of [[-11, 9, 12], [11, 11, 10], [0, -7, 13]]) {
        ctx.fillStyle = gold;
        ellipse(ctx, x, y, r, r);
        ctx.strokeStyle = '#a8742c';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(x, y, r * 0.68, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#a8742c';
        ellipse(ctx, x, y, 2.4, 2.4);
      }
      break;
    }
    case 'moon': {
      ctx.fillStyle = '#f7ecd2';
      ellipse(ctx, 2, -4, 19, 19);
      ctx.globalCompositeOperation = 'destination-out';
      ellipse(ctx, -7, -10, 16, 16);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = gold;
      for (const [x, y] of [[18, -16], [24, 2], [-20, 14]]) {
        poly(ctx, [[x, y - 5], [x + 1.8, y - 1.8], [x + 5, y], [x + 1.8, y + 1.8], [x, y + 5], [x - 1.8, y + 1.8], [x - 5, y], [x - 1.8, y - 1.8]]);
      }
      break;
    }
    case 'sail': case 'keel': {
      ctx.strokeStyle = gold;
      limb(ctx, 0, -26, 0, 0, 0, 18, 3.6);
      ctx.fillStyle = ink;
      poly(ctx, [[2, -24], [2, 8], [24, 8]]);
      ctx.globalAlpha = 0.75;
      poly(ctx, [[-2, -18], [-2, 8], [-19, 8]]);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#5a3d2c';
      poly(ctx, [[-24, 13], [26, 13], [17, 24], [-15, 24]]);
      break;
    }
    case 'gull': {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(-14, 2, 15, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.beginPath(); ctx.arc(14, 2, 15, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.fillStyle = ink;
      ellipse(ctx, 0, 8, 7, 5);
      ctx.fillStyle = gold;
      poly(ctx, [[6, 6], [15, 9], [6, 11]]);
      break;
    }
    case 'barnacle': case 'reef': {
      for (let i = 0; i < 9; i++) {
        const x = -22 + (i % 3) * 21 + rng.next() * 6;
        const y = -14 + Math.floor(i / 3) * 15 + rng.next() * 5;
        const r = 7 + rng.next() * 5;
        ctx.fillStyle = i % 2 ? '#d9c9a8' : ink;
        ellipse(ctx, x, y, r, r * 0.82);
        ctx.fillStyle = '#4a3a30';
        ellipse(ctx, x, y - 1, r * 0.36, r * 0.28);
      }
      break;
    }
    case 'harpoon': case 'dart': case 'quill': {
      ctx.strokeStyle = gold;
      limb(ctx, -20, 22, -2, 2, 15, -17, 4);
      ctx.fillStyle = ink;
      poly(ctx, [[13, -24], [25, -25], [18, -12]]);
      ctx.strokeStyle = 'rgba(247,236,210,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-14, 16, 9, 0.4, 4.6); ctx.stroke();
      break;
    }
    case 'fog': {
      for (let row = 0; row < 4; row++) {
        ctx.globalAlpha = 0.32 + row * 0.16;
        ctx.fillStyle = ink;
        ellipse(ctx, -8 + (row % 2) * 15, -15 + row * 11, 24, 6.5);
      }
      ctx.globalAlpha = 1;
      glowEye(ctx, 13, -19, 3.4);
      break;
    }
    case 'wheel': {
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        limb(ctx, Math.cos(a) * 5, Math.sin(a) * 5, Math.cos(a) * 16, Math.sin(a) * 16, Math.cos(a) * 25, Math.sin(a) * 25, 3.4);
      }
      ctx.fillStyle = gold;
      ellipse(ctx, 0, 0, 5, 5);
      break;
    }
    case 'plumb': case 'needle': {
      ctx.strokeStyle = ink;
      ctx.setLineDash([3, 3]);
      limb(ctx, 0, -26, 0, -6, 0, 8, 2.4);
      ctx.setLineDash([]);
      ctx.fillStyle = gold;
      poly(ctx, [[-7, 8], [7, 8], [0, 26]]);
      ctx.strokeStyle = 'rgba(191,224,234,0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 22, 17, 0.25, Math.PI - 0.25); ctx.stroke();
      break;
    }
    default: {
      ctx.fillStyle = gold;
      poly(ctx, [[0, -24], [6, -6], [24, -6], [10, 5], [15, 22], [0, 12], [-15, 22], [-10, 5], [-24, -6], [-6, -6]]);
    }
  }
}

// ------------------------------------------------------- creature art ----

// Each creature is drawn facing left, toward the cartographer, inside a
// box of w x h. `t` (seconds) drives idle bobbing and glow pulsing.
export function paintCreature(ctx, w, h, art, t = 0, seedKey = '') {
  const rng = artRng(art + seedKey);
  const bob = Math.sin(t * 1.7 + rng.next() * 6) * h * 0.014;
  ctx.save();
  ctx.translate(w / 2, h * 0.54 + bob);
  const s = Math.min(w, h) / 120;
  ctx.scale(s, s);
  // Waterline shadow.
  ctx.fillStyle = 'rgba(3,12,20,0.4)';
  ellipse(ctx, 0, 52 - bob / s, 44, 8);
  drawCreature(ctx, art, t, rng);
  ctx.restore();
}

function drawCreature(ctx, art, t, rng) {
  const sway = Math.sin(t * 2.1) * 2.4;
  switch (art) {
    case 'crab': case 'hermit': {
      ctx.strokeStyle = '#7a3b2e';
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          limb(ctx, side * 22, 18 + i * 6, side * (44 + i * 4), 30 + i * 7, side * (52 + i * 3), 48, 5);
        }
      }
      const shell = ctx.createLinearGradient(0, -34, 0, 30);
      shell.addColorStop(0, art === 'hermit' ? '#8a6a4a' : '#b0553c');
      shell.addColorStop(1, '#5e2c22');
      ctx.fillStyle = shell;
      ellipse(ctx, 0, 2, 40, 30);
      ctx.fillStyle = 'rgba(255,220,190,0.22)';
      ellipse(ctx, -10, -14, 22, 11, -0.35);
      if (art === 'hermit') {
        ctx.strokeStyle = '#d9c9a8';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(16, -12, 17, 0.4, 5.6); ctx.stroke();
        ctx.beginPath(); ctx.arc(16, -12, 9, 0.4, 5.9); ctx.stroke();
        ctx.fillStyle = '#ffcf7d';
        ellipse(ctx, -26, -22, 5, 5);
        ellipse(ctx, 30, 16, 4, 4);
      }
      for (const side of [-1, 1]) {
        ctx.strokeStyle = '#8a4433';
        limb(ctx, side * 30, 4, side * 50, -8 + sway, side * 54, -20, 7);
        ctx.fillStyle = '#c96a4a';
        ellipse(ctx, side * 56, -24, 13, 9, side * 0.5);
        ctx.fillStyle = '#5e2c22';
        poly(ctx, [[side * 62, -32], [side * 74, -26], [side * 60, -20]]);
      }
      limb(ctx, -9, -24, -11, -34, -12, -40, 3.4);
      limb(ctx, 9, -24, 11, -34, 12, -40, 3.4);
      glowEye(ctx, -12, -42, 3.6);
      glowEye(ctx, 12, -42, 3.6);
      break;
    }
    case 'eel': case 'angler': {
      ctx.strokeStyle = art === 'angler' ? '#33465c' : '#2e6b63';
      limb(ctx, 44, 26, 8, 44, -16, 18, 17);
      limb(ctx, -16, 18, -34, -2, -22, -22, 15);
      ctx.fillStyle = art === 'angler' ? '#3d5875' : '#3f8a7c';
      ellipse(ctx, -20, -26, 24, 17, -0.25);
      ctx.fillStyle = '#10222e';
      poly(ctx, [[-42, -20], [-22, -14], [-40, -4]]);
      ctx.fillStyle = '#f2e9d2';
      for (let i = 0; i < 4; i++) poly(ctx, [[-40 + i * 6, -18], [-37 + i * 6, -11], [-34 + i * 6, -18]]);
      glowEye(ctx, -28, -32, 3.8, '#9fe8ff');
      const lureX = -34 + sway;
      ctx.strokeStyle = '#22303e';
      limb(ctx, -12, -40, -26, -58, lureX, -52, 3);
      glowEye(ctx, lureX, -50, 5.5, '#ffe9a0');
      ctx.strokeStyle = 'rgba(159,232,255,0.5)';
      for (let i = 0; i < 4; i++) limb(ctx, 26 - i * 12, 30 - i * 2, 20 - i * 12, 38, 12 - i * 12, 40, 2.4);
      break;
    }
    case 'jelly': {
      const pulse = 1 + Math.sin(t * 2.6) * 0.045;
      ctx.save();
      ctx.scale(pulse, 1 / pulse);
      const dome = ctx.createLinearGradient(0, -52, 0, 6);
      dome.addColorStop(0, 'rgba(196,170,255,0.95)');
      dome.addColorStop(1, 'rgba(120,90,200,0.55)');
      ctx.fillStyle = dome;
      ctx.beginPath();
      ctx.arc(0, 2, 36, Math.PI, 0);
      ctx.quadraticCurveTo(20, 14, 0, 8);
      ctx.quadraticCurveTo(-20, 14, -36, 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,230,255,0.5)';
      ellipse(ctx, -12, -30, 13, 8, -0.5);
      glowEye(ctx, -11, -16, 3.2, '#ffd7ff');
      glowEye(ctx, 11, -16, 3.2, '#ffd7ff');
      ctx.restore();
      ctx.strokeStyle = 'rgba(196,170,255,0.8)';
      for (let i = -3; i <= 3; i++) {
        limb(ctx, i * 9, 8, i * 11 + sway, 30, i * 8 - sway, 52, 3.4);
      }
      break;
    }
    case 'gull': {
      ctx.fillStyle = '#dfe6ea';
      ellipse(ctx, 2, 8, 34, 20, -0.18);
      ctx.fillStyle = '#9fb4c0';
      const flap = Math.sin(t * 3.4) * 9;
      poly(ctx, [[-2, -4], [30, -34 - flap], [44, -26 - flap], [16, 6]]);
      poly(ctx, [[-8, -2], [-40, -30 + flap], [-50, -18 + flap], [-18, 8]]);
      ctx.fillStyle = '#f2f5f7';
      ellipse(ctx, -30, -8, 14, 12);
      ctx.fillStyle = '#e8a13c';
      poly(ctx, [[-42, -8], [-60, -3], [-42, 1]]);
      glowEye(ctx, -34, -12, 3, '#20242a');
      ctx.fillStyle = '#31424f';
      poly(ctx, [[-40, -16], [-26, -18], [-32, -10]]);
      ctx.strokeStyle = '#e8a13c';
      limb(ctx, -4, 26, -6, 36, -12, 42, 3);
      limb(ctx, 10, 26, 10, 36, 4, 42, 3);
      break;
    }
    case 'wraith': case 'widow': case 'keeper': {
      const cloak = ctx.createLinearGradient(0, -52, 0, 54);
      cloak.addColorStop(0, art === 'keeper' ? '#2c3e50' : '#243447');
      cloak.addColorStop(1, 'rgba(16,28,42,0.25)');
      ctx.fillStyle = cloak;
      ctx.beginPath();
      ctx.moveTo(0, -52);
      ctx.quadraticCurveTo(30, -44, 32, -6);
      ctx.quadraticCurveTo(34, 30, 24, 52);
      for (let i = 0; i < 5; i++) {
        ctx.quadraticCurveTo(16 - i * 9, 40 + (i % 2) * 9, 8 - i * 9, 52);
      }
      ctx.quadraticCurveTo(-34, 26, -32, -8);
      ctx.quadraticCurveTo(-29, -44, 0, -52);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0a141f';
      ellipse(ctx, 0, -34, 15, 17);
      glowEye(ctx, -6, -36, 3.2, art === 'widow' ? '#c9a0ff' : '#9fe8ff');
      glowEye(ctx, 6, -36, 3.2, art === 'widow' ? '#c9a0ff' : '#9fe8ff');
      if (art === 'keeper') {
        ctx.fillStyle = '#16222f';
        poly(ctx, [[-17, -48], [17, -48], [11, -62], [-11, -62]]);
        const lx = -42 + sway;
        ctx.strokeStyle = '#3d5875';
        limb(ctx, -26, -6, -40, 4, lx, 12, 6);
        ctx.fillStyle = '#22303e';
        ctx.fillRect(lx - 8, 10, 16, 21);
        glowEye(ctx, lx, 20, 5.5);
        ctx.strokeStyle = '#3d5875';
        limb(ctx, 26, -6, 42, 8, 46, 26, 6);
      } else if (art === 'widow') {
        ctx.strokeStyle = 'rgba(201,160,255,0.65)';
        ctx.lineWidth = 2;
        for (let i = -2; i <= 2; i++) limb(ctx, i * 8, -50, i * 13, -18, i * 11, 16, 2);
        ctx.strokeStyle = '#31465e';
        limb(ctx, -26, -2, -44, 12 + sway, -50, 30, 6);
        limb(ctx, 26, -2, 44, 12 - sway, 50, 30, 6);
      } else {
        ctx.strokeStyle = '#31465e';
        limb(ctx, -26, -2, -46, 10 + sway, -52, 28, 6.5);
        limb(ctx, 26, -2, 46, 10 - sway, 52, 28, 6.5);
        ctx.fillStyle = 'rgba(159,232,255,0.16)';
        ellipse(ctx, 0, 6, 20, 26);
      }
      break;
    }
    case 'urchin': {
      ctx.strokeStyle = '#1c1426';
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        const len = 42 + rng.next() * 16;
        limb(ctx, Math.cos(a) * 18, Math.sin(a) * 15, Math.cos(a) * 32, Math.sin(a) * 27, Math.cos(a) * len, Math.sin(a) * len * 0.86, 3.6);
      }
      const body = ctx.createRadialGradient(-8, -12, 4, 0, 0, 34);
      body.addColorStop(0, '#4a3566');
      body.addColorStop(1, '#1c1426');
      ctx.fillStyle = body;
      ellipse(ctx, 0, 0, 31, 27);
      glowEye(ctx, -10, -4, 3.4, '#ff9d7a');
      glowEye(ctx, 10, -4, 3.4, '#ff9d7a');
      ctx.strokeStyle = '#ff9d7a';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, 8, 9, 0.25, Math.PI - 0.25); ctx.stroke();
      break;
    }
    case 'tortoise': {
      ctx.fillStyle = '#2e5b4a';
      ellipse(ctx, -42, -2, 15, 12);
      glowEye(ctx, -48, -6, 3);
      const shell = ctx.createLinearGradient(0, -44, 0, 26);
      shell.addColorStop(0, '#4a8a68');
      shell.addColorStop(1, '#24473a');
      ctx.fillStyle = shell;
      ctx.beginPath();
      ctx.arc(4, 16, 46, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(220,255,230,0.3)';
      ctx.lineWidth = 2.2;
      for (const dx of [-26, -4, 18, 36]) {
        ctx.beginPath(); ctx.arc(dx, 14, 15, Math.PI, 0); ctx.stroke();
      }
      ctx.fillStyle = '#7a5a3a';
      poly(ctx, [[-8, -46], [10, -58], [22, -42], [4, -34]]);
      ctx.fillStyle = '#2e5b4a';
      ellipse(ctx, -26, 30, 16, 8, 0.4);
      ellipse(ctx, 34, 30, 16, 8, -0.4);
      break;
    }
    case 'siren': {
      ctx.strokeStyle = '#2e7a72';
      limb(ctx, 8, 6, 34, 26, 52, 12 + sway, 15);
      ctx.fillStyle = '#3f9a8c';
      poly(ctx, [[50, 10], [72, -8], [68, 16], [74, 34], [52, 24]]);
      const torso = ctx.createLinearGradient(0, -44, 0, 20);
      torso.addColorStop(0, '#e8c9a8');
      torso.addColorStop(1, '#3f9a8c');
      ctx.fillStyle = torso;
      ellipse(ctx, 0, -12, 17, 27, 0.12);
      ctx.fillStyle = '#e8c9a8';
      ellipse(ctx, -3, -46, 13, 14);
      ctx.strokeStyle = '#17424a';
      for (let i = -2; i <= 2; i++) limb(ctx, -3 + i * 5, -56, 8 + i * 7, -30, 4 + i * 8 + sway, 2, 4.6);
      glowEye(ctx, -9, -47, 2.8, '#7affd4');
      ctx.strokeStyle = '#e8c9a8';
      limb(ctx, -12, -24, -34, -12 + sway, -46, -20, 6);
      limb(ctx, 12, -24, 30, -8 - sway, 42, -18, 6);
      ctx.strokeStyle = 'rgba(122,255,212,0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.arc(-52, -18, 8 + i * 7, -0.8, 0.9); ctx.stroke();
      }
      break;
    }
    case 'shark': {
      const body = ctx.createLinearGradient(0, -30, 0, 30);
      body.addColorStop(0, '#6b7f8c');
      body.addColorStop(0.62, '#93a8b4');
      body.addColorStop(1, '#e3e9ec');
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(-58, 2);
      ctx.quadraticCurveTo(-30, -26, 18, -20);
      ctx.quadraticCurveTo(48, -14, 58, -34);
      ctx.quadraticCurveTo(56, -6, 44, 4);
      ctx.quadraticCurveTo(58, 16, 56, 34);
      ctx.quadraticCurveTo(40, 18, 12, 20);
      ctx.quadraticCurveTo(-32, 24, -58, 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#546874';
      poly(ctx, [[-2, -21], [12, -44], [22, -19]]);
      poly(ctx, [[-16, 14], [2, 36], [14, 15]]);
      ctx.fillStyle = '#7a4a35';
      ellipse(ctx, 24, -8, 10, 6, 0.4);
      ellipse(ctx, -6, 8, 8, 5, -0.3);
      ctx.fillStyle = '#10222e';
      poly(ctx, [[-58, 2], [-34, 8], [-56, 13]]);
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 5; i++) poly(ctx, [[-56 + i * 6, 4], [-53 + i * 6, 11], [-50 + i * 6, 4]]);
      glowEye(ctx, -40, -8, 3.2, '#ffb37a');
      break;
    }
    case 'squid': case 'kraken': {
      const big = art === 'kraken';
      ctx.strokeStyle = big ? '#6e3a4a' : '#7a4a63';
      for (let i = -3; i <= 3; i++) {
        limb(ctx, i * 10, 14, i * 17 + sway, 36, i * 13 - sway * 1.6, 56, big ? 10 : 8);
        ctx.fillStyle = 'rgba(255,220,230,0.75)';
        ellipse(ctx, i * 14, 40, 2.6, 2.6);
      }
      const mantle = ctx.createLinearGradient(0, -58, 0, 22);
      mantle.addColorStop(0, big ? '#9a4a5e' : '#a86a8a');
      mantle.addColorStop(1, big ? '#4e2432' : '#5e3550');
      ctx.fillStyle = mantle;
      ctx.beginPath();
      ctx.moveTo(0, big ? -34 : -60);
      ctx.quadraticCurveTo(30, -38, 27, 4);
      ctx.quadraticCurveTo(24, 24, 0, 22);
      ctx.quadraticCurveTo(-24, 24, -27, 4);
      ctx.quadraticCurveTo(-30, -38, 0, big ? -34 : -60);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,230,240,0.25)';
      ellipse(ctx, -10, -28, 9, 18, 0.3);
      glowEye(ctx, -11, -2, 4.2, '#ffd97a');
      glowEye(ctx, 11, -2, 4.2, '#ffd97a');
      if (big) {
        ctx.strokeStyle = '#6e3a4a';
        limb(ctx, -24, -18, -56, -30 + sway, -70, -6, 12);
        limb(ctx, 24, -18, 56, -30 - sway, 70, -6, 12);
      }
      break;
    }
    case 'lighthouse_boss': {
      const beamPulse = 0.32 + Math.sin(t * 1.4) * 0.12;
      const beam = ctx.createLinearGradient(0, -66, -120, -30);
      beam.addColorStop(0, `rgba(255,224,150,${beamPulse})`);
      beam.addColorStop(1, 'rgba(255,224,150,0)');
      ctx.fillStyle = beam;
      poly(ctx, [[0, -72], [-128, -104], [-128, -6], [0, -56]]);
      ctx.fillStyle = '#14222f';
      poly(ctx, [[-46, 56], [-30, 30], [30, 30], [48, 56]]);
      const tower = ctx.createLinearGradient(-20, 0, 20, 0);
      tower.addColorStop(0, '#3d4c5c');
      tower.addColorStop(0.5, '#6b7f8c');
      tower.addColorStop(1, '#2c3a48');
      ctx.fillStyle = tower;
      poly(ctx, [[-19, 36], [-13, -52], [13, -52], [19, 36]]);
      ctx.fillStyle = '#8a4433';
      poly(ctx, [[-16.6, -6], [16.6, -6], [17.8, 14], [-17.8, 14]]);
      poly(ctx, [[-14.4, -38], [14.4, -38], [15.2, -22], [-15.2, -22]]);
      ctx.strokeStyle = 'rgba(10,20,30,0.65)';
      ctx.lineWidth = 2;
      limb(ctx, -8, 30, -4, 8, -9, -16, 2);
      limb(ctx, 10, 34, 6, 12, 11, -10, 2);
      ctx.fillStyle = '#0d1826';
      poly(ctx, [[-16, -52], [16, -52], [9, -78], [-9, -78]]);
      const lamp = ctx.createRadialGradient(0, -64, 2, 0, -64, 30);
      lamp.addColorStop(0, 'rgba(255,240,190,0.95)');
      lamp.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = lamp;
      ellipse(ctx, 0, -64, 30, 30);
      glowEye(ctx, 0, -64, 7);
      glowEye(ctx, -6, 24, 2.8, '#9fe8ff');
      glowEye(ctx, 7, -14, 2.8, '#9fe8ff');
      ctx.strokeStyle = '#243447';
      limb(ctx, -17, 22, -44, 34 + sway, -58, 52, 8);
      limb(ctx, 17, 22, 44, 34 - sway, 58, 52, 8);
      break;
    }
    case 'cartographer': {
      // The player: oilskin coat, wide hat, a chart that will not stay dry.
      ctx.fillStyle = '#8a6a35';
      poly(ctx, [[-16, 54], [-12, -6], [12, -6], [17, 54], [6, 54], [2, 22], [-3, 54]]);
      ctx.fillStyle = '#a8834a';
      poly(ctx, [[-12, -6], [12, -6], [14, 26], [-13, 26]]);
      ctx.strokeStyle = '#5e4520';
      limb(ctx, 0, -6, 0, 10, 0, 26, 3);
      ctx.fillStyle = '#e8c9a8';
      ellipse(ctx, 0, -20, 12, 13);
      ctx.fillStyle = '#31424f';
      ellipse(ctx, 0, -30, 21, 5.5);
      poly(ctx, [[-12, -30], [-9, -44], [9, -44], [12, -30]]);
      glowEye(ctx, 14, -44, 3);
      ctx.strokeStyle = '#8a6a35';
      limb(ctx, 11, 2, 30, 10 + sway, 38, 2, 7);
      limb(ctx, -11, 2, -28, 14 - sway, -34, 26, 7);
      ctx.fillStyle = '#f2e3bd';
      ctx.save();
      ctx.translate(40, -2);
      ctx.rotate(0.24);
      ctx.fillRect(-4, -13, 26, 19);
      ctx.strokeStyle = '#a34a3a';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([3, 2.6]);
      ctx.beginPath(); ctx.moveTo(0, 3); ctx.quadraticCurveTo(9, -8, 18, -4); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.strokeStyle = '#5e4520';
      limb(ctx, -34, 26, -38, 40, -36, 54, 3.4);
      glowEye(ctx, -36, 22, 4.4);
      break;
    }
    default: {
      ctx.fillStyle = '#31465e';
      ellipse(ctx, 0, 0, 34, 40);
      glowEye(ctx, -10, -8, 3.6);
      glowEye(ctx, 10, -8, 3.6);
    }
  }
}
