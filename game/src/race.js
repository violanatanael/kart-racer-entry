// Race rules: kart physics, rival drivers, items and positions.
// The hook is a rule, not a slogan: the further back you are when you grab
// an item box, the stronger the item. First place gets a jam jar to drop.
// Last place gets the lightning.

import {
  TRACK_LENGTH, TRACK_WIDTH, TOTAL_LAPS, pointAt, locate, curvatureAt,
  racingLaneAt, onShortcut, ITEM_BOX_SPOTS, BOOST_PAD_SPOTS,
} from './track.js';

export const RACERS = [
  { name: 'YOU', color: '#ff2e88', dark: '#a11252', helmet: '#ffe45e' },
  { name: 'MISO', color: '#ffb020', dark: '#9c6200', helmet: '#fff3d6' },
  { name: 'PICO', color: '#22c3aa', dark: '#0d6e5f', helmet: '#e8fff9' },
  { name: 'BRAM', color: '#4f7cff', dark: '#27449c', helmet: '#dbe6ff' },
  { name: 'LULA', color: '#9b5cff', dark: '#542a9e', helmet: '#f0e6ff' },
  { name: 'OTTO', color: '#ff6b35', dark: '#9c3a14', helmet: '#ffe9dd' },
  { name: 'NINA', color: '#7ed321', dark: '#41700d', helmet: '#f2ffe0' },
];

export const ITEMS = {
  jam: { label: 'JAM JAR', icon: '🍓', blurb: 'drop it behind you' },
  shield: { label: 'BUBBLE', icon: '🫧', blurb: 'one hit, forgiven' },
  boost: { label: 'TURBO', icon: '🔥', blurb: 'three seconds of yes' },
  rocket: { label: 'ROCKET', icon: '🚀', blurb: 'it hunts the kart ahead' },
  lightning: { label: 'LIGHTNING', icon: '⚡', blurb: 'everyone ahead spins' },
};

// Comeback table: position decides the item. Losing arms you.
export function itemForPosition(position, roll) {
  if (position <= 1) return roll < 0.7 ? 'jam' : 'shield';
  if (position === 2) return roll < 0.45 ? 'jam' : roll < 0.8 ? 'shield' : 'boost';
  if (position <= 4) return roll < 0.55 ? 'boost' : roll < 0.85 ? 'rocket' : 'shield';
  if (position <= 6) return roll < 0.5 ? 'rocket' : 'boost';
  return roll < 0.62 ? 'lightning' : 'rocket';
}

const TOP_SPEED = 430;
const BOOST_SPEED = 640;

export function makeKart(index) {
  // Grid: two columns behind the line, player last — the lightning is
  // earned from the very first box if the start goes badly.
  const slot = index === 0 ? RACERS.length - 1 : index - 1;
  const row = Math.floor(slot / 2);
  const lane = slot % 2 === 0 ? -42 : 42;
  const spot = pointAt(-70 - row * 92, lane);
  return {
    index, isPlayer: index === 0,
    x: spot.x, y: spot.y, angle: spot.angle,
    vx: 0, vy: 0, speed: 0,
    sampleIndex: spot.index, roadDistance: TRACK_LENGTH - 70 - row * 92,
    progress: -70 - row * 92, lap: 1, checkpoint: 0,
    position: index + 1, finished: false, finishTime: 0,
    item: null, boostUntil: 0, spinUntil: 0, shieldUntil: 0,
    drift: 0, driftCharge: 0, offRoad: false, onGravel: false,
    skill: index === 0 ? 1 : 0.9 + ((index * 37) % 10) / 55,
    laneBias: ((index * 53) % 70) - 35,
    itemTimer: 2 + index,
    skid: [],
  };
}

export function makeRace(seed = 1) {
  let s = seed >>> 0 || 1;
  const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  return {
    rand,
    time: 0,
    karts: RACERS.map((_, i) => makeKart(i)),
    boxes: ITEM_BOX_SPOTS.map(([f, lane]) => {
      const p = pointAt(TRACK_LENGTH * f, lane);
      return { x: p.x, y: p.y, readyAt: 0, spin: rand() * 6.28 };
    }),
    pads: BOOST_PAD_SPOTS.map(([f, lane]) => {
      const p = pointAt(TRACK_LENGTH * f, lane);
      return { x: p.x, y: p.y, angle: p.angle };
    }),
    drops: [],      // jam jars waiting on the road
    rockets: [],
    particles: [],
    banners: [],    // floating announcements {text, until, color}
    lightningAt: -9,
    winner: null,
  };
}

function announce(race, text, color = '#ffffff') {
  race.banners.push({ text, color, until: race.time + 2.4 });
  if (race.banners.length > 2) race.banners.shift();
}

export function burst(race, x, y, color, count = 14, speed = 160) {
  for (let i = 0; i < count; i++) {
    const a = race.rand() * Math.PI * 2;
    const v = speed * (0.35 + race.rand() * 0.85);
    race.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.55 + race.rand() * 0.6, born: race.time, color,
      size: 3 + race.rand() * 6,
    });
  }
}

function useItem(race, kart) {
  if (!kart.item || kart.finished) return;
  const item = kart.item;
  kart.item = null;
  if (item === 'boost') {
    kart.boostUntil = race.time + 2.6;
    burst(race, kart.x, kart.y, '#ffb020', 18, 220);
  } else if (item === 'shield') {
    kart.shieldUntil = race.time + 9;
  } else if (item === 'jam') {
    race.drops.push({
      x: kart.x - Math.cos(kart.angle) * 44,
      y: kart.y - Math.sin(kart.angle) * 44,
      owner: kart.index, born: race.time,
    });
  } else if (item === 'rocket') {
    const ahead = race.karts
      .filter((k) => k !== kart && !k.finished && k.progress > kart.progress)
      .sort((a, b) => a.progress - b.progress)[0];
    race.rockets.push({
      x: kart.x + Math.cos(kart.angle) * 40,
      y: kart.y + Math.sin(kart.angle) * 40,
      angle: kart.angle, owner: kart.index,
      target: ahead ? ahead.index : -1, born: race.time,
    });
  } else if (item === 'lightning') {
    race.lightningAt = race.time;
    let hit = 0;
    for (const other of race.karts) {
      if (other === kart || other.finished || other.progress <= kart.progress) continue;
      if (race.time < other.shieldUntil) { other.shieldUntil = 0; continue; }
      other.spinUntil = race.time + 1.35;
      burst(race, other.x, other.y, '#ffe45e', 16, 240);
      hit++;
    }
    announce(race, hit ? `⚡ ${RACERS[kart.index].name} CALLED THE LIGHTNING` : '⚡ LIGHTNING, WASTED', '#ffe45e');
  }
  if (kart.isPlayer) announce(race, `${ITEMS[item].icon} ${ITEMS[item].label}!`, '#ffffff');
}

function spinKart(race, kart, seconds = 1.15) {
  if (race.time < kart.shieldUntil) {
    kart.shieldUntil = 0;
    burst(race, kart.x, kart.y, '#9be7ff', 14, 180);
    if (kart.isPlayer) announce(race, '🫧 BUBBLE SAVED YOU', '#9be7ff');
    return;
  }
  kart.spinUntil = race.time + seconds;
  burst(race, kart.x, kart.y, '#ff5d5d', 16, 200);
  if (kart.isPlayer) announce(race, '💫 YOU SPUN — GRAB A BOX, GET EVEN', '#ffb3b3');
}

// Rival brain: chase a point on the racing line, brake for curvature,
// use items after a beat, and ease off a little when far ahead so the
// race stays a race (the comeback table does the rest).
function rivalInput(race, kart) {
  const look = 130 + kart.speed * 0.42;
  const lane = racingLaneAt(kart.progress + look) * 0.8 + kart.laneBias * 0.35;
  const target = pointAt(kart.progress + look, lane);
  const wanted = Math.atan2(target.y - kart.y, target.x - kart.x);
  let diff = wanted - kart.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const bend = Math.abs(curvatureAt(kart.progress + 150));
  const player = race.karts[0];
  const gap = kart.progress - player.progress;
  const mercy = gap > 900 ? 0.93 : gap < -900 ? 1.045 : 1;
  const cruise = TOP_SPEED * kart.skill * mercy * (bend > 0.85 ? 0.62 : bend > 0.5 ? 0.78 : 1);
  kart.itemTimer -= 1 / 60;
  if (kart.item && kart.itemTimer <= 0) {
    useItem(race, kart);
    kart.itemTimer = 3 + race.rand() * 4;
  }
  return {
    steer: Math.max(-1, Math.min(1, diff * 2.4)),
    throttle: kart.speed < cruise ? 1 : 0.25,
    brake: kart.speed > cruise + 90,
    drift: Math.abs(diff) > 0.55 && kart.speed > 300,
  };
}

// input: {steer -1..1, throttle 0..1, brake, drift, useItem}
export function stepRace(race, playerInput, dt) {
  race.time += dt;
  for (const kart of race.karts) {
    const input = kart.isPlayer ? playerInput : rivalInput(race, kart);
    if (input.useItem) useItem(race, kart);

    const spinning = race.time < kart.spinUntil;
    const boosting = race.time < kart.boostUntil;
    const here = locate(kart.x, kart.y, kart.sampleIndex);
    kart.sampleIndex = here.index;
    kart.onGravel = onShortcut(kart.x, kart.y);
    kart.offRoad = here.offRoadBy > TRACK_WIDTH / 2 && !kart.onGravel;

    const grip = kart.onGravel ? 4.2 : kart.offRoad ? 5.5 : 9.5;
    const topSpeed = (boosting ? BOOST_SPEED : TOP_SPEED) * (kart.offRoad ? 0.52 : kart.onGravel ? 0.86 : 1);

    if (spinning) {
      kart.angle += dt * 11;
      kart.vx *= Math.pow(0.12, dt);
      kart.vy *= Math.pow(0.12, dt);
    } else {
      const steerAuthority = 2.55 * Math.min(1, Math.abs(kart.speed) / 150 + 0.25);
      kart.drift = input.drift && kart.speed > 240 ? (input.steer || kart.drift || 1) : 0;
      kart.angle += input.steer * steerAuthority * dt * (kart.drift ? 1.45 : 1);
      if (kart.drift) kart.driftCharge = Math.min(1.6, kart.driftCharge + dt);
      else if (kart.driftCharge > 0.45) {
        // Drift, release, go: the mini-turbo is the skill ceiling.
        kart.boostUntil = Math.max(kart.boostUntil, race.time + kart.driftCharge * 0.75);
        kart.driftCharge = 0;
      } else kart.driftCharge = 0;

      const forwardX = Math.cos(kart.angle), forwardY = Math.sin(kart.angle);
      const forwardNow = kart.vx * forwardX + kart.vy * forwardY;
      // Acceleration tapers as the kart nears its top speed, so the cap is
      // a ceiling it settles under, not a wall it slams into.
      const headroom = Math.max(0, 1 - forwardNow / (topSpeed * 1.05));
      const accel = (boosting ? 620 : 430) * (0.12 + 0.88 * headroom);
      if (input.throttle) {
        kart.vx += forwardX * accel * input.throttle * dt;
        kart.vy += forwardY * accel * input.throttle * dt;
      }
      if (input.brake) { kart.vx *= Math.pow(0.25, dt); kart.vy *= Math.pow(0.25, dt); }
      // Kill sideways slide by grip; drifting keeps some of it on purpose.
      const forwardSpeed = kart.vx * forwardX + kart.vy * forwardY;
      const sideX = kart.vx - forwardX * forwardSpeed;
      const sideY = kart.vy - forwardY * forwardSpeed;
      const keep = Math.exp(-(kart.drift ? grip * 0.32 : grip) * dt);
      kart.vx = forwardX * forwardSpeed + sideX * keep;
      kart.vy = forwardY * forwardSpeed + sideY * keep;
      const drag = kart.offRoad ? 1.6 : 0.22;
      kart.vx *= Math.exp(-drag * dt);
      kart.vy *= Math.exp(-drag * dt);
      const speedNow = Math.hypot(kart.vx, kart.vy);
      if (speedNow > topSpeed) {
        const settle = Math.pow(topSpeed / speedNow, Math.min(1, dt * 4));
        kart.vx *= settle;
        kart.vy *= settle;
      }
      if (!input.throttle) { kart.vx *= Math.pow(0.55, dt); kart.vy *= Math.pow(0.55, dt); }
    }

    kart.x += kart.vx * dt;
    kart.y += kart.vy * dt;
    kart.speed = Math.hypot(kart.vx, kart.vy);
    if (kart.drift && kart.speed > 200) {
      kart.skid.push({ x: kart.x, y: kart.y, born: race.time });
      if (kart.skid.length > 90) kart.skid.shift();
    }

    // Progress: unwrap road distance, count a lap only past every
    // checkpoint sector in order, so cutting across the infield (or the
    // gravel shortcut, which rejoins before its sector ends) cannot
    // fake a lap.
    const now = locate(kart.x, kart.y, kart.sampleIndex);
    kart.sampleIndex = now.index;
    let delta = now.distance - kart.roadDistance;
    if (delta > TRACK_LENGTH / 2) delta -= TRACK_LENGTH;
    if (delta < -TRACK_LENGTH / 2) delta += TRACK_LENGTH;
    // A kart cannot cover more road than it drove: a bigger jump means the
    // nearest sample snapped to a parallel straight, so resync the sample
    // without crediting the distance.
    const plausible = kart.speed * dt * 1.9 + 5;
    if (Math.abs(delta) <= plausible) kart.progress += delta;
    kart.roadDistance = now.distance;
    const sector = Math.floor((((kart.progress % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH) / (TRACK_LENGTH / 8));
    if (sector === (kart.checkpoint + 1) % 8) kart.checkpoint = sector;
    const lapNow = Math.floor(kart.progress / TRACK_LENGTH) + 1;
    if (lapNow > kart.lap && kart.checkpoint >= 6) {
      kart.lap = lapNow;
      kart.checkpoint = 0;
      if (kart.isPlayer && kart.lap <= TOTAL_LAPS) {
        announce(race, kart.lap === TOTAL_LAPS ? '🏁 FINAL LAP' : `LAP ${kart.lap} / ${TOTAL_LAPS}`, '#ffffff');
      }
    }
    if (!kart.finished && kart.lap > TOTAL_LAPS) {
      kart.finished = true;
      kart.finishTime = race.time;
      if (!race.winner) race.winner = kart;
      if (kart.isPlayer) announce(race, '🏆 YOU CROSSED FIRST', '#ffe45e');
    }

    // Item boxes: the comeback table decides what you get.
    for (const box of race.boxes) {
      if (race.time < box.readyAt) continue;
      if (Math.hypot(box.x - kart.x, box.y - kart.y) < 46 && !kart.item) {
        kart.item = itemForPosition(kart.position, race.rand());
        box.readyAt = race.time + 6;
        burst(race, box.x, box.y, '#ffe45e', 12, 170);
        if (kart.isPlayer) {
          announce(race, `${ITEMS[kart.item].icon} ${ITEMS[kart.item].label} — ${ITEMS[kart.item].blurb}`, '#ffe45e');
        }
      }
    }
    for (const pad of race.pads) {
      if (Math.hypot(pad.x - kart.x, pad.y - kart.y) < 52 && !spinning) {
        kart.boostUntil = Math.max(kart.boostUntil, race.time + 1.1);
      }
    }
  }

  // Kart-on-kart: a soft shove, never a full stop.
  for (let i = 0; i < race.karts.length; i++) {
    for (let j = i + 1; j < race.karts.length; j++) {
      const a = race.karts[i], b = race.karts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < 46) {
        const push = (46 - d) / d * 0.5;
        a.x -= dx * push; a.y -= dy * push;
        b.x += dx * push; b.y += dy * push;
        const faster = a.speed > b.speed ? a : b;
        const slower = faster === a ? b : a;
        slower.vx += faster.vx * dt * 1.4; slower.vy += faster.vy * dt * 1.4;
      }
    }
  }

  // Jam jars and rockets.
  race.drops = race.drops.filter((drop) => {
    if (race.time - drop.born > 26) return false;
    for (const kart of race.karts) {
      if (kart.index === drop.owner && race.time - drop.born < 1.2) continue;
      if (Math.hypot(drop.x - kart.x, drop.y - kart.y) < 34) {
        spinKart(race, kart);
        return false;
      }
    }
    return true;
  });
  race.rockets = race.rockets.filter((rocket) => {
    if (race.time - rocket.born > 5) return false;
    const target = race.karts[rocket.target];
    if (target && !target.finished) {
      const wanted = Math.atan2(target.y - rocket.y, target.x - rocket.x);
      let diff = wanted - rocket.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rocket.angle += Math.max(-2.6, Math.min(2.6, diff * 4)) * dt;
    }
    rocket.x += Math.cos(rocket.angle) * 620 * dt;
    rocket.y += Math.sin(rocket.angle) * 620 * dt;
    if (race.rand() < 0.75) {
      race.particles.push({
        x: rocket.x, y: rocket.y, vx: 0, vy: 0,
        life: 0.4, born: race.time, color: '#ffd9a0', size: 5,
      });
    }
    for (const kart of race.karts) {
      if (kart.index === rocket.owner) continue;
      if (Math.hypot(rocket.x - kart.x, rocket.y - kart.y) < 38) {
        spinKart(race, kart);
        burst(race, rocket.x, rocket.y, '#ff9f43', 20, 260);
        return false;
      }
    }
    return true;
  });

  race.particles = race.particles.filter((p) => race.time - p.born < p.life);
  for (const p of race.particles) { p.x += p.vx * dt; p.y += p.vy * dt; }
  race.banners = race.banners.filter((b) => race.time < b.until);

  const ranked = [...race.karts].sort((a, b) =>
    (b.finished - a.finished) || (a.finished && b.finished ? a.finishTime - b.finishTime : b.progress - a.progress));
  ranked.forEach((kart, i) => { kart.position = i + 1; });
  return ranked;
}

export function ordinal(n) {
  return ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th'][n - 1] || `${n}th`;
}
