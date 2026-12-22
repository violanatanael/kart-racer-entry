// Entry point: input, camera, the frame loop, and the race state machine
// (title on the grid -> countdown -> race -> finish). Rules live in
// race.js, the circuit in track.js, drawing in render.js.

import { makeRace, stepRace } from './race.js';
import { drawScene, VIEW } from './render.js';
import { stageShot } from './shots.js';
import { startAudio, toggleMute, engineSound, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed')) || 7;

let race = makeRace(seed);
let state = 'title';
let countdown = 3.2;
let lastCount = 4;
const cam = { x: 0, y: 0, zoom: 0.78 };

if (shot) {
  const staged = stageShot(shot, race);
  state = staged.state;
  countdown = staged.countdown;
  cam.zoom = staged.zoom;
  const player = race.karts[0];
  cam.x = player.x;
  cam.y = player.y;
  drawScene(ctx, race, cam, state, countdown);
  status.textContent = `Screenshot scene: ${shot}`;
}

const keys = new Set();
let useItemQueued = false;
let mouseSteer = 0;

function beginCountdown() {
  race = makeRace(seed + Math.floor(Math.random() * 100000));
  state = 'countdown';
  countdown = 3.2;
  lastCount = 4;
  startAudio();
  status.textContent = 'Race starting. Three laps, seven karts.';
}

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  keys.add(key);
  if (key === 'e' || key === 'enter' && state === 'race') useItemQueued = true;
  if (key === 'm') status.textContent = toggleMute() ? 'Sound off' : 'Sound on';
  if ((key === 'enter' || key === ' ') && (state === 'title' || state === 'finished')) beginCountdown();
  if (key === 'r' && state === 'race') beginCountdown();
});
addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

canvas.addEventListener('pointerdown', (event) => {
  startAudio();
  if (state === 'title' || state === 'finished') { beginCountdown(); return; }
  // Mouse: hold left/right third to steer, middle (or any click) uses item.
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width;
  mouseSteer = x < 0.36 ? -1 : x > 0.64 ? 1 : 0;
  if (mouseSteer === 0) useItemQueued = true;
});
addEventListener('pointerup', () => { mouseSteer = 0; });

function playerInput() {
  const steer =
    (keys.has('a') || keys.has('arrowleft') ? -1 : 0) +
    (keys.has('d') || keys.has('arrowright') ? 1 : 0) +
    mouseSteer;
  const input = {
    steer: Math.max(-1, Math.min(1, steer)),
    throttle: keys.has('w') || keys.has('arrowup') ? 1 : 0,
    brake: keys.has('s') || keys.has('arrowdown'),
    drift: keys.has(' ') || keys.has('shift'),
    useItem: useItemQueued,
  };
  useItemQueued = false;
  return input;
}

let previousItem = null;
let previousLap = 1;
let previousSpin = 0;
let previousBolt = -9;
let announcedFinish = false;

function watchForSounds() {
  const player = race.karts[0];
  if (player.item && player.item !== previousItem) sfx.pickup();
  if (!player.item && previousItem) {
    if (previousItem === 'lightning') sfx.lightning();
    else if (previousItem === 'boost') sfx.boost();
    else sfx.use();
  }
  previousItem = player.item;
  if (player.lap > previousLap && player.lap <= 3) sfx.lap();
  previousLap = player.lap;
  if (player.spinUntil > previousSpin) sfx.spin();
  previousSpin = player.spinUntil;
  if (race.lightningAt > previousBolt && previousBolt !== -9) sfx.lightning();
  previousBolt = race.lightningAt;
  if (player.finished && !announcedFinish) {
    announcedFinish = true;
    state = 'finished';
    if (player.position === 1) sfx.win();
    status.textContent = `Finished ${player.position} of 7. Press Enter to race again.`;
  }
}

let lastFrame = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (shot) return; // staged scene: hold the exact moment
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const player = race.karts[0];

  if (state === 'countdown') {
    countdown -= dt;
    const count = Math.ceil(countdown);
    if (count !== lastCount && count >= 1) { lastCount = count; sfx.count(); }
    if (countdown <= 0) {
      state = 'race';
      announcedFinish = false;
      previousItem = null;
      previousLap = 1;
      sfx.go();
      status.textContent = 'Go! Lap 1 of 3.';
    }
  } else if (state === 'race' || state === 'finished') {
    // Fixed small steps keep physics honest on slow frames.
    const steps = Math.max(1, Math.round(dt / (1 / 120)));
    for (let i = 0; i < steps; i++) stepRace(race, playerInput(), dt / steps);
    watchForSounds();
  }

  // Camera: lead the player, pull back as speed builds.
  const targetZoom = state === 'title' || state === 'countdown'
    ? 0.78
    : 0.98 - Math.min(0.3, player.speed / 2200);
  cam.zoom += (targetZoom - cam.zoom) * Math.min(1, dt * 3);
  const lead = 0.32;
  cam.x += (player.x + player.vx * lead - cam.x) * Math.min(1, dt * 5);
  cam.y += (player.y + player.vy * lead - cam.y) * Math.min(1, dt * 5);
  if (state === 'title') { cam.x = player.x; cam.y = player.y - 60; }

  engineSound(state === 'race' ? Math.min(1, player.speed / 640) : 0, race.time < player.boostUntil);
  drawScene(ctx, race, cam, state, countdown);
}
requestAnimationFrame(frame);
