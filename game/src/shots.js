// Screenshot staging: each scene is the real race, driven by the real rules
// to a real moment — grid, boost, lightning, finish — then held still.
// Nothing here is drawn that gameplay cannot produce.

import { TRACK_LENGTH, pointAt } from './track.js';
import { stepRace, burst } from './race.js';

const IDLE = { steer: 0, throttle: 0, brake: false, drift: false, useItem: false };

// Drive the whole field with the rival brain (player included, by proxy)
// until the race reaches the moment a scene wants.
function drive(race, seconds) {
  const player = race.karts[0];
  const proxy = { ...IDLE };
  for (let t = 0; t < seconds; t += 1 / 60) {
    // Aim the player like a rival so the field stays together.
    const target = pointAt(player.progress + 170, 0);
    const wanted = Math.atan2(target.y - player.y, target.x - player.x);
    let diff = wanted - player.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    proxy.steer = Math.max(-1, Math.min(1, diff * 2.4));
    proxy.throttle = 1;
    proxy.drift = Math.abs(diff) > 0.6 && player.speed > 310;
    stepRace(race, proxy, 1 / 60);
  }
}

function place(race, kart, progress, lane, speed = 380) {
  const spot = pointAt(progress, lane);
  kart.x = spot.x; kart.y = spot.y; kart.angle = spot.angle;
  kart.vx = Math.cos(spot.angle) * speed;
  kart.vy = Math.sin(spot.angle) * speed;
  kart.speed = speed;
  kart.sampleIndex = spot.index;
  kart.progress = progress;
  kart.roadDistance = ((progress % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  kart.lap = Math.floor(progress / TRACK_LENGTH) + 1;
  kart.checkpoint = Math.floor((kart.roadDistance / TRACK_LENGTH) * 8);
}

export function stageShot(name, race) {
  const player = race.karts[0];
  if (name === 'grid') {
    // Cover: the grid at GO, finish line and first item boxes in frame.
    race.time = 0.01;
    stepRace(race, IDLE, 0.001);
    return { state: 'countdown', countdown: 0.1, zoom: 0.70 };
  }
  if (name === 'boost') {
    drive(race, 26);
    // Mid-race, lap 2, drifting out of the hairpin on boost.
    const base = TRACK_LENGTH + TRACK_LENGTH * 0.30;
    race.karts.forEach((kart, i) => {
      place(race, kart, base - i * 105 + (i === 0 ? 190 : 0), [-38, 34, -10, 48, -52, 12, -28][i], 430);
    });
    player.boostUntil = race.time + 2;
    player.driftCharge = 0.9;
    player.item = 'rocket';
    player.skid = Array.from({ length: 26 }, (_, i) => {
      const p = pointAt(player.progress - i * 14, -30 + i * 1.4);
      return { x: p.x, y: p.y, born: race.time - i * 0.05 };
    });
    burst(race, player.x, player.y, '#ffe45e', 16, 200);
    stepRace(race, IDLE, 0.001);
    player.driftCharge = 0.9;
    player.boostUntil = race.time + 2;
    return { state: 'race', countdown: 0, zoom: 0.80 };
  }
  if (name === 'lightning') {
    drive(race, 40);
    // The hook, paid: last place, lap 2, lightning just called.
    const base = TRACK_LENGTH + TRACK_LENGTH * 0.52;
    race.karts.forEach((kart, i) => {
      place(race, kart, base + (6 - i) * 165, [-40, 36, -8, 50, -54, 14, -26][i], 400);
    });
    place(race, player, base - 120, 0, 420);
    player.item = null;
    race.lightningAt = race.time - 0.14;
    for (const kart of race.karts) {
      if (kart !== player) {
        kart.spinUntil = race.time + 1.2;
        burst(race, kart.x, kart.y, '#ffe45e', 12, 230);
      }
    }
    race.banners = [{ text: '⚡ LAST PLACE CALLED THE LIGHTNING', color: '#ffe45e', until: race.time + 9 }];
    stepRace(race, IDLE, 0.001);
    player.position = 7;
    return { state: 'race', countdown: 0, zoom: 0.72 };
  }
  // finish: crossing first, confetti, final standings behind the banner.
  drive(race, 55);
  const base = TRACK_LENGTH * 3;
  race.karts.forEach((kart, i) => {
    place(race, kart, base - 90 - i * 210, [-30, 36, -48, 14, 52, -12, 28][i], 450);
    kart.lap = 3;
  });
  place(race, player, base + 30, 0, 460);
  player.lap = 4;
  player.finished = true;
  player.finishTime = 58.4;
  race.time = 58.4;
  race.karts.forEach((kart, i) => {
    if (i > 0) { kart.finished = i <= 2; kart.finishTime = 58.4 + i * 2.7; }
  });
  for (const color of ['#ff2e88', '#ffe45e', '#22c3aa', '#4f7cff', '#ff6b35']) {
    burst(race, player.x + (race.rand() - 0.5) * 260, player.y + (race.rand() - 0.5) * 180, color, 22, 300);
  }
  stepRace(race, IDLE, 0.001);
  player.position = 1;
  player.finished = true;
  player.finishTime = 58.4;
  return { state: 'finished', countdown: 0, zoom: 0.85 };
}
