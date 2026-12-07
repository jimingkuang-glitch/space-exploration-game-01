// Farlight Charter — boot and game loop. One job: run the game (screens, loop, clicks, shots).
import { VIEW } from './config.js';
import { attachInput, createInput, pollInput } from './input.js';
import { drawFrame } from './render.js';
import { stageShot } from './shots.js';
import { SCREEN_COMPLETE, SCREEN_PLAY, SCREEN_TITLE, addLog, createWorld, distance, fuelEstimate, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;
const shot = params.get('shot');
const world = createWorld(seed);
const input = createInput();

let screen = SCREEN_TITLE;
let thrustOn = false;

function announce(text) {
  statusEl.textContent = text;
}

function launch() {
  if (screen !== SCREEN_TITLE) return;
  screen = SCREEN_PLAY;
  world.screen = SCREEN_PLAY;
  addLog(world, 'Kestrel away from First Light Station — the Reach is uncharted');
  announce('Launched. Fly to a world, slow down, hold still to survey it.');
}

function restart() {
  const fresh = createWorld(seed);
  Object.keys(world).forEach((k) => delete world[k]);
  Object.assign(world, fresh);
  screen = SCREEN_TITLE;
  world.screen = SCREEN_TITLE;
  announce('Farlight Charter. Press Enter to launch.');
}

function onAction(action) {
  if (action === 'confirm') {
    if (screen === SCREEN_TITLE) launch();
    else if (screen === SCREEN_COMPLETE) restart();
  }
}

attachInput(input, canvas, onAction);

/** Click handling: route to a world/station/anomaly, or confirm on the title screen. */
function handleClick() {
  if (!input.click) return;
  const click = input.click;
  input.click = null;
  if (screen === SCREEN_TITLE) { launch(); return; }
  if (screen === SCREEN_COMPLETE) { restart(); return; }
  // Convert the click from screen space to world space via the camera.
  const camX = Math.max(0, Math.min(3600 - VIEW.width, world.ship.x - VIEW.width / 2));
  const camY = Math.max(0, Math.min(2600 - VIEW.height, world.ship.y - VIEW.height / 2));
  const wx = click.x + camX;
  const wy = click.y + camY;
  const bodies = [...world.planets, ...world.stations, ...world.anomalies.filter((a) => a.revealed)];
  let best = null;
  let bestD = Infinity;
  for (const b of bodies) {
    const d = distance(wx, wy, b.x, b.y);
    const reach = Math.max(70, (b.radius || 20) + 30);
    if (d <= reach && d < bestD) { bestD = d; best = b; }
  }
  if (best) {
    if (world.route === best.id) {
      world.route = null;
      announce('Route cancelled.');
    } else {
      world.route = best.id;
      const fuel = fuelEstimate(world, best.x, best.y);
      announce(`Autopilot set for ${best.name}. About ${fuel} fuel.`);
    }
  }
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

// Shot mode (?shot=play&seed=7): stage a deterministic scene for screenshots.
if (shot) {
  const staged = stageShot(shot, world);
  screen = staged.screen;
  world.screen = staged.screen;
  if (screen === SCREEN_TITLE) announce('Farlight Charter. Press Enter to launch.');
} else {
  announce('Farlight Charter. Press Enter to launch.');
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (screen === SCREEN_PLAY) {
    const frameInput = pollInput(input);
    handleClick();
    stepWorld(world, dt, frameInput);
    thrustOn = frameInput.thrust;
  } else {
    // Title and complete screens still animate the starfield.
    world.time += dt;
    if (screen === SCREEN_TITLE) handleClick();
    else if (screen === SCREEN_COMPLETE) handleClick();
  }
  world.thrustOn = thrustOn;
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  drawFrame(ctx, world, VIEW);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
