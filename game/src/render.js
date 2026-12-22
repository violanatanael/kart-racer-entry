// Drawing: a dusk bay, a magenta ribbon of road, and karts you can tell
// apart at thumbnail size. Pattern interrupt on purpose — nobody else's
// kart game is this colour, and the cover has three seconds to prove it.

import { POINTS, TRACK_WIDTH, TRACK_LENGTH, SCENERY, SHORTCUT, pointAt, TOTAL_LAPS } from './track.js';
import { RACERS, ITEMS, ordinal } from './race.js';

export const VIEW = { width: 1280, height: 720 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, value, x, y, size, color, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(16,8,40,0.55)';
  ctx.fillText(value, x + 2, y + 3);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function drawGround(ctx, cam, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#0e5f63');
  grad.addColorStop(0.55, '#12806f');
  grad.addColorStop(1, '#0b4f57');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.save();
  applyCamera(ctx, cam);
  // The bay: one big sheet of dusk water the circuit loops around.
  const water = ctx.createRadialGradient(-60, 30, 60, -60, 30, 620);
  water.addColorStop(0, '#2fb7c9');
  water.addColorStop(0.75, '#17879f');
  water.addColorStop(1, 'rgba(23,135,159,0)');
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.ellipse(-60, 30, 560, 430, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const y = -300 + i * 95 + Math.sin(time * 0.7 + i) * 7;
    ctx.beginPath();
    ctx.moveTo(-520 + (i % 3) * 130, y);
    ctx.quadraticCurveTo(-180, y - 26, 190 - (i % 2) * 120, y + 8);
    ctx.stroke();
  }
  // Sand apron under the whole circuit.
  strokeTrack(ctx, TRACK_WIDTH + 64, '#e8c98a');
  strokeTrack(ctx, TRACK_WIDTH + 34, '#d9b878');
  ctx.restore();
}

function applyCamera(ctx, cam) {
  ctx.translate(VIEW.width / 2, VIEW.height / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
}

function strokeTrack(ctx, width, style, dash = null) {
  ctx.beginPath();
  POINTS.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.closePath();
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.setLineDash(dash || []);
  ctx.strokeStyle = style;
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawRoad(ctx, time) {
  // Kerbs: alternating blocks hugging both edges.
  for (const side of [-1, 1]) {
    for (let d = 0; d < TRACK_LENGTH; d += 64) {
      const p = pointAt(d + 32, side * (TRACK_WIDTH / 2 + 9));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = (Math.floor(d / 64) % 2 === 0) ? '#ff2e88' : '#fff6e8';
      ctx.fillRect(-32, -10, 64, 20);
      ctx.restore();
    }
  }
  // The road itself: deep plum asphalt, so white karts and yellow boxes pop.
  strokeTrack(ctx, TRACK_WIDTH, '#34224f');
  strokeTrack(ctx, TRACK_WIDTH - 14, '#3d2a5c');
  // Centre dashes that stream past to sell the speed.
  strokeTrack(ctx, 7, 'rgba(255,228,94,0.75)', [46, 54]);
  ctx.lineDashOffset = -time * 60;

  // Gravel shortcut.
  ctx.beginPath();
  ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay);
  ctx.lineTo(SHORTCUT.bx, SHORTCUT.by);
  ctx.lineWidth = SHORTCUT.width;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#cbb27f';
  ctx.stroke();
  ctx.lineWidth = SHORTCUT.width - 22;
  ctx.strokeStyle = '#bfa06c';
  ctx.stroke();
  const midX = (SHORTCUT.ax + SHORTCUT.bx) / 2;
  const midY = (SHORTCUT.ay + SHORTCUT.by) / 2;
  text(ctx, 'SHORTCUT?', midX, midY, 30, 'rgba(70,48,16,0.8)', 'center', 900);

  // Start / finish checker line, wide enough to cross first and know it.
  const start = pointAt(0, 0);
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(start.angle);
  const cell = TRACK_WIDTH / 8;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 8; col++) {
      ctx.fillStyle = (row + col) % 2 ? '#14101f' : '#ffffff';
      ctx.fillRect(-cell * 0.75 + row * cell * 0.5, -TRACK_WIDTH / 2 + col * cell, cell * 0.5, cell);
    }
  }
  ctx.restore();
  // Gantry banner over the line.
  const g = pointAt(-6, 0);
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.angle + Math.PI / 2);
  ctx.fillStyle = '#ff2e88';
  rr(ctx, -TRACK_WIDTH / 2 - 26, -118, TRACK_WIDTH + 52, 44, 12);
  ctx.fill();
  text(ctx, 'LANTERN BAY', 0, -95, 19, '#ffffff', 'center', 900);
  ctx.fillStyle = '#241636';
  ctx.fillRect(-TRACK_WIDTH / 2 - 22, -118, 14, 150);
  ctx.fillRect(TRACK_WIDTH / 2 + 8, -118, 14, 150);
  ctx.restore();
}

function drawScenery(ctx, time) {
  for (const item of SCENERY) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.scale(item.size, item.size);
    if (item.kind === 'pine') {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.ellipse(10, 12, 30, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = item.hue < 0.5 ? '#0d6e4f' : '#12805c';
      for (let tier = 0; tier < 3; tier++) {
        const w = 34 - tier * 8, y = 14 - tier * 20;
        ctx.beginPath();
        ctx.moveTo(-w, y); ctx.lineTo(w, y); ctx.lineTo(0, y - 34);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#ffe45e';
      ctx.beginPath(); ctx.arc(0, -52, 4.5, 0, Math.PI * 2); ctx.fill();
    } else if (item.kind === 'lantern') {
      const glow = 0.75 + Math.sin(time * 2.4 + item.x) * 0.25;
      const halo = ctx.createRadialGradient(0, -16, 2, 0, -16, 46);
      halo.addColorStop(0, `rgba(255,205,80,${0.75 * glow})`);
      halo.addColorStop(1, 'rgba(255,205,80,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(0, -16, 46, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a2a18';
      ctx.fillRect(-3, -14, 6, 34);
      ctx.fillStyle = '#ffcf50';
      rr(ctx, -10, -34, 20, 26, 6); ctx.fill();
      ctx.fillStyle = '#c73e1d';
      ctx.beginPath(); ctx.moveTo(-14, -34); ctx.lineTo(14, -34); ctx.lineTo(0, -48); ctx.closePath(); ctx.fill();
    } else if (item.kind === 'house') {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(-30, -6, 68, 44);
      ctx.fillStyle = ['#fff1d6', '#ffe0ec', '#dff4ff'][Math.floor(item.hue * 3) % 3];
      ctx.fillRect(-34, -22, 68, 46);
      ctx.fillStyle = ['#c73e1d', '#7a3ea1', '#14666b'][Math.floor(item.hue * 7) % 3];
      ctx.beginPath();
      ctx.moveTo(-42, -22); ctx.lineTo(42, -22); ctx.lineTo(0, -58);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffcf50';
      ctx.fillRect(-20, -8, 13, 15);
      ctx.fillRect(9, -8, 13, 15);
    } else {
      ctx.fillStyle = '#8d99ae';
      ctx.beginPath();
      ctx.moveTo(-24, 14); ctx.lineTo(-10, -16); ctx.lineTo(14, -22); ctx.lineTo(26, 14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#aeb9cc';
      ctx.beginPath();
      ctx.moveTo(-10, -16); ctx.lineTo(14, -22); ctx.lineTo(8, 2); ctx.lineTo(-14, 4);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}

function drawPickups(ctx, race, time) {
  for (const pad of race.pads) {
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.rotate(pad.angle);
    const pulse = 0.8 + Math.sin(time * 7) * 0.2;
    ctx.fillStyle = `rgba(255,140,0,${0.9 * pulse})`;
    rr(ctx, -34, -34, 68, 68, 12); ctx.fill();
    ctx.fillStyle = '#ffe45e';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 20 - 8, 18); ctx.lineTo(i * 20 + 10, 0); ctx.lineTo(i * 20 - 8, -18);
      ctx.lineTo(i * 20 - 2, 0);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  for (const box of race.boxes) {
    if (race.time < box.readyAt) continue;
    const bob = Math.sin(time * 3.2 + box.spin) * 6;
    ctx.save();
    ctx.translate(box.x, box.y + bob);
    ctx.rotate(Math.sin(time * 2 + box.spin) * 0.22);
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 58);
    halo.addColorStop(0, 'rgba(255,228,94,0.85)');
    halo.addColorStop(1, 'rgba(255,228,94,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe45e';
    rr(ctx, -24, -24, 48, 48, 10); ctx.fill();
    ctx.strokeStyle = '#ff2e88';
    ctx.lineWidth = 5;
    rr(ctx, -24, -24, 48, 48, 10); ctx.stroke();
    text(ctx, '?', 0, 2, 40, '#7a1042', 'center', 900);
    ctx.restore();
  }
  for (const drop of race.drops) {
    ctx.save();
    ctx.translate(drop.x, drop.y);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(3, 10, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e63950';
    rr(ctx, -15, -16, 30, 32, 8); ctx.fill();
    ctx.fillStyle = '#fff6e8';
    rr(ctx, -15, -22, 30, 10, 4); ctx.fill();
    text(ctx, '🍓', 0, 2, 20, '#ffffff', 'center');
    ctx.restore();
  }
  for (const rocket of race.rockets) {
    ctx.save();
    ctx.translate(rocket.x, rocket.y);
    ctx.rotate(rocket.angle);
    ctx.fillStyle = '#ff9f43';
    ctx.beginPath();
    ctx.moveTo(-26, 0); ctx.lineTo(-44, -10); ctx.lineTo(-38, 0); ctx.lineTo(-44, 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4f6fb';
    rr(ctx, -24, -11, 46, 22, 10); ctx.fill();
    ctx.fillStyle = '#e63950';
    ctx.beginPath(); ctx.moveTo(10, -11); ctx.lineTo(30, 0); ctx.lineTo(10, 11); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawKart(ctx, race, kart, time) {
  const spec = RACERS[kart.index];
  // Skid marks first, under everything.
  ctx.fillStyle = 'rgba(10,6,20,0.4)';
  for (const mark of kart.skid) {
    const age = race.time - mark.born;
    if (age > 3.5) continue;
    ctx.globalAlpha = 0.45 * (1 - age / 3.5);
    ctx.beginPath(); ctx.arc(mark.x, mark.y, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(kart.x, kart.y);
  // Boost flames read before the kart does.
  if (race.time < kart.boostUntil) {
    const flicker = 34 + Math.sin(time * 42 + kart.index) * 12;
    ctx.save();
    ctx.rotate(kart.angle);
    const flame = ctx.createLinearGradient(-24, 0, -24 - flicker - 30, 0);
    flame.addColorStop(0, '#ffffff');
    flame.addColorStop(0.35, '#ffe45e');
    flame.addColorStop(0.75, '#ff7b00');
    flame.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-22, -13); ctx.lineTo(-30 - flicker, 0); ctx.lineTo(-22, 13);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.rotate(kart.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(5, 10, 34, 22, 0, 0, Math.PI * 2); ctx.fill();
  // Wheels
  ctx.fillStyle = '#14101f';
  for (const [wx, wy] of [[18, -21], [18, 21], [-19, -22], [-19, 22]]) {
    rr(ctx, wx - 10, wy - 7, 20, 14, 5); ctx.fill();
  }
  // Body: nose, cockpit, spoiler — one silhouette per colour.
  ctx.fillStyle = spec.dark;
  rr(ctx, -30, -20, 62, 40, 14); ctx.fill();
  ctx.fillStyle = spec.color;
  rr(ctx, -28, -18, 58, 36, 13); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(16, -15); ctx.lineTo(40, -6); ctx.lineTo(40, 6); ctx.lineTo(16, 15);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  rr(ctx, 22, -5, 15, 10, 4); ctx.fill();
  ctx.fillStyle = spec.dark;
  rr(ctx, -36, -24, 12, 48, 5); ctx.fill();
  ctx.fillStyle = '#241636';
  rr(ctx, -14, -13, 28, 26, 9); ctx.fill();
  // Driver: helmet + visor, facing where the kart faces.
  ctx.fillStyle = spec.helmet;
  ctx.beginPath(); ctx.arc(0, 0, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#241636';
  rr(ctx, 3, -8, 10, 16, 5); ctx.fill();
  ctx.fillStyle = spec.color;
  ctx.fillRect(-12, -3, 9, 6);
  ctx.restore();

  if (race.time < kart.shieldUntil) {
    ctx.strokeStyle = 'rgba(155,231,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(kart.x, kart.y, 46 + Math.sin(time * 6) * 3, 0, Math.PI * 2); ctx.stroke();
  }
  if (race.time < kart.spinUntil) {
    text(ctx, '💫', kart.x, kart.y - 52, 34, '#ffffff', 'center');
  }
  // Name tag: YOU is unmissable, rivals are labelled small.
  if (kart.isPlayer) {
    ctx.fillStyle = '#ff2e88';
    ctx.beginPath();
    ctx.moveTo(kart.x - 11, kart.y - 66);
    ctx.lineTo(kart.x + 11, kart.y - 66);
    ctx.lineTo(kart.x, kart.y - 48);
    ctx.closePath(); ctx.fill();
    text(ctx, 'YOU', kart.x, kart.y - 82, 26, '#ffffff', 'center', 900);
  } else {
    text(ctx, spec.name, kart.x, kart.y - 44, 17, 'rgba(255,255,255,0.92)', 'center', 800);
  }
}

function drawParticles(ctx, race) {
  for (const p of race.particles) {
    const t = 1 - (race.time - p.born) / p.life;
    ctx.globalAlpha = Math.max(0, t);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * t + 1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMinimap(ctx, race) {
  const x = 26, y = VIEW.height - 196, w = 230, h = 170;
  ctx.fillStyle = 'rgba(20,10,44,0.62)';
  rr(ctx, x - 10, y - 10, w + 20, h + 20, 16); ctx.fill();
  const sx = (wx) => x + (wx + 950) / 1900 * w;
  const sy = (wy) => y + (wy + 780) / 1560 * h;
  ctx.beginPath();
  POINTS.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(sx(px), sy(py)); else ctx.lineTo(sx(px), sy(py)); });
  ctx.closePath();
  ctx.lineWidth = 13;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#5a4390';
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.stroke();
  for (const kart of race.karts) {
    ctx.fillStyle = RACERS[kart.index].color;
    ctx.beginPath(); ctx.arc(sx(kart.x), sy(kart.y), kart.isPlayer ? 8 : 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function drawHud(ctx, race, state) {
  const player = race.karts[0];
  // Lap + position, the two numbers a kart screenshot must prove.
  ctx.fillStyle = 'rgba(20,10,44,0.66)';
  rr(ctx, 24, 22, 252, 104, 18); ctx.fill();
  text(ctx, `LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 44, 56, 42, '#ffffff', 'left', 900);
  text(ctx, `${ordinal(player.position)} of 7`, 44, 100, 30, player.position === 1 ? '#ffe45e' : '#ffb3d1', 'left', 900);

  ctx.fillStyle = 'rgba(20,10,44,0.66)';
  rr(ctx, VIEW.width - 236, 22, 212, 66, 18); ctx.fill();
  text(ctx, `⏱ ${formatTime(race.time)}`, VIEW.width - 130, 56, 34, '#ffffff', 'center', 900);

  // Item slot: what you hold, and the rule that gave it to you.
  const slotX = VIEW.width - 236, slotY = VIEW.height - 168;
  ctx.fillStyle = 'rgba(20,10,44,0.72)';
  rr(ctx, slotX, slotY, 212, 140, 20); ctx.fill();
  ctx.strokeStyle = player.item ? '#ffe45e' : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 4;
  rr(ctx, slotX, slotY, 212, 140, 20); ctx.stroke();
  if (player.item) {
    text(ctx, ITEMS[player.item].icon, slotX + 106, slotY + 48, 58, '#ffffff', 'center');
    text(ctx, ITEMS[player.item].label, slotX + 106, slotY + 96, 26, '#ffe45e', 'center', 900);
    text(ctx, 'E / CLICK', slotX + 106, slotY + 124, 19, '#ffffff', 'center', 800);
  } else {
    text(ctx, '?', slotX + 106, slotY + 50, 56, 'rgba(255,255,255,0.4)', 'center', 900);
    text(ctx, 'GRAB A BOX', slotX + 106, slotY + 100, 23, 'rgba(255,255,255,0.75)', 'center', 900);
    text(ctx, 'behind = stronger', slotX + 106, slotY + 126, 18, '#ffb3d1', 'center', 700);
  }
  text(ctx, `${Math.round(player.speed * 0.36)} km/h`, VIEW.width - 130, VIEW.height - 196, 30, '#ffffff', 'center', 900);
  if (player.driftCharge > 0.15) {
    ctx.fillStyle = 'rgba(20,10,44,0.66)';
    rr(ctx, VIEW.width / 2 - 130, VIEW.height - 54, 260, 26, 13); ctx.fill();
    ctx.fillStyle = player.driftCharge > 0.45 ? '#ffe45e' : '#4fc3ff';
    rr(ctx, VIEW.width / 2 - 124, VIEW.height - 48, 248 * Math.min(1, player.driftCharge / 1.2), 14, 7); ctx.fill();
    text(ctx, 'DRIFT BOOST', VIEW.width / 2, VIEW.height - 76, 19, '#ffffff', 'center', 900);
  }

  drawMinimap(ctx, race);

  race.banners.forEach((banner, i) => {
    const y = 158 + i * 52;
    ctx.font = '900 34px "Trebuchet MS", system-ui, sans-serif';
    const w = ctx.measureText(banner.text).width + 52;
    ctx.fillStyle = 'rgba(20,10,44,0.78)';
    rr(ctx, VIEW.width / 2 - w / 2, y - 28, w, 56, 28); ctx.fill();
    text(ctx, banner.text, VIEW.width / 2, y + 1, 34, banner.color, 'center', 900);
  });

  if (state === 'countdown' || state === 'title') {
    // Title block lives over the grid: hook first, controls second.
    ctx.fillStyle = 'rgba(20,10,44,0.55)';
    rr(ctx, VIEW.width / 2 - 385, 22, 770, state === 'title' ? 196 : 122, 26); ctx.fill();
    text(ctx, 'LAST PLACE GETS THE LIGHTNING ⚡', VIEW.width / 2, 66, 39, '#ffe45e', 'center', 900);
    text(ctx, '7 karts · 3 laps · further back = stronger item', VIEW.width / 2, 112, 26, '#ffffff', 'center', 800);
    if (state === 'title') {
      text(ctx, 'WASD / arrows drive · SPACE drift · E or click uses item · M mute', VIEW.width / 2, 164, 24, '#ffb3d1', 'center', 800);
      text(ctx, '▶  PRESS ENTER OR CLICK TO RACE', VIEW.width / 2, 202, 28, '#ffffff', 'center', 900);
    }
  }
}

export function drawScene(ctx, race, cam, state, countdown) {
  const time = race.time;
  drawGround(ctx, cam, time);
  ctx.save();
  applyCamera(ctx, cam);
  drawRoad(ctx, time);
  drawScenery(ctx, time);
  drawPickups(ctx, race, time);
  const sorted = [...race.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) drawKart(ctx, race, kart, time);
  drawParticles(ctx, race);
  ctx.restore();

  // Speed lines at the edges when boosting: feel, without hiding the road.
  const player = race.karts[0];
  if (race.time < player.boostUntil && state === 'race') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const y = (i * 173 + Math.floor(time * 900)) % VIEW.height;
      const left = i % 2 === 0;
      ctx.beginPath();
      ctx.moveTo(left ? 0 : VIEW.width, y);
      ctx.lineTo(left ? 90 + (i % 4) * 26 : VIEW.width - 90 - (i % 4) * 26, y);
      ctx.stroke();
    }
  }
  // Lightning flash: one white beat, then the spins tell the story.
  const sinceBolt = race.time - race.lightningAt;
  if (sinceBolt >= 0 && sinceBolt < 0.32) {
    ctx.fillStyle = `rgba(255,250,210,${0.26 * (1 - sinceBolt / 0.32)})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.strokeStyle = '#ffe45e';
    ctx.lineWidth = 7;
    ctx.beginPath();
    let x = VIEW.width * 0.62, y = 0;
    ctx.moveTo(x, y);
    while (y < VIEW.height * 0.55) {
      x += ((Math.floor(y) * 37) % 90) - 45;
      y += 74;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  drawHud(ctx, race, state);

  if (state === 'countdown') {
    const label = countdown > 0.25 ? String(Math.ceil(countdown)) : 'GO!';
    ctx.fillStyle = 'rgba(20,10,44,0.72)';
    ctx.beginPath(); ctx.arc(VIEW.width / 2 + 330, VIEW.height / 2 + 150, 76, 0, Math.PI * 2); ctx.fill();
    text(ctx, label, VIEW.width / 2 + 330, VIEW.height / 2 + 152, label === 'GO!' ? 58 : 80, label === 'GO!' ? '#7ed321' : '#ffe45e', 'center', 900);
  }

  if (state === 'finished') {
    const player2 = race.karts[0];
    ctx.fillStyle = 'rgba(16,8,40,0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = 'rgba(20,10,44,0.92)';
    rr(ctx, VIEW.width / 2 - 380, 110, 760, 500, 30); ctx.fill();
    ctx.strokeStyle = '#ffe45e';
    ctx.lineWidth = 5;
    rr(ctx, VIEW.width / 2 - 380, 110, 760, 500, 30); ctx.stroke();
    text(ctx, player2.position === 1 ? '🏆 YOU CROSSED FIRST!' : `🏁 ${ordinal(player2.position).toUpperCase()} PLACE`, VIEW.width / 2, 182, 54, '#ffe45e', 'center', 900);
    text(ctx, `3 laps in ${formatTime(player2.finishTime || race.time)}`, VIEW.width / 2, 236, 30, '#ffffff', 'center', 800);
    const ranked = [...race.karts].sort((a, b) => a.position - b.position);
    ranked.forEach((kart, i) => {
      const y = 292 + i * 40;
      ctx.fillStyle = RACERS[kart.index].color;
      rr(ctx, VIEW.width / 2 - 250, y - 16, 34, 32, 9); ctx.fill();
      text(ctx, `${ordinal(kart.position)}  ${RACERS[kart.index].name}`, VIEW.width / 2 - 196, y + 1, 28, kart.isPlayer ? '#ffe45e' : '#ffffff', 'left', 900);
      text(ctx, kart.finished ? formatTime(kart.finishTime) : `lap ${Math.min(kart.lap, TOTAL_LAPS)}`, VIEW.width / 2 + 250, y + 1, 26, '#cfc4ee', 'right', 800);
    });
    text(ctx, 'ENTER — race again', VIEW.width / 2, 582, 27, '#ffb3d1', 'center', 900);
  }
}
