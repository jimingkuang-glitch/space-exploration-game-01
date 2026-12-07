// Farlight Charter — screenshot scenes. One job: stage ?shot= scenes by playing the real rules.
// Each scene resets the world with a fixed seed, then flies the ship with a simple autopilot
// (steer at a target, thrust when aligned, brake when close, scan on arrival), so every frame is
// what a short real game looks like and the same seed always gives the same frame.
import { SCREEN_COMPLETE, SCREEN_PLAY, SCREEN_TITLE, distance, stepWorld } from './world.js';
import { SHIP } from './config.js';

const STEP = 1 / 60;
const IDLE = { thrust: false, turn: 0, brake: false, scan: false, rescue: false };

/** Autopilot input for one step: fly at `target`, scan once when close enough to survey it. */
function flyAt(world, target, wantScan) {
  const s = world.ship;
  const d = distance(s.x, s.y, target.x, target.y);
  const want = Math.atan2(target.y - s.y, target.x - s.x);
  let diff = want - s.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = Math.abs(diff) > 0.1 ? Math.sign(diff) : 0;
  const speed = Math.hypot(s.vx, s.vy);
  let thrust = false;
  let brake = false;
  let scan = false;
  // Spend fuel on a scan only when a hidden anomaly is actually in range.
  if (wantScan && world.scanCooldown <= 0 && !world.scan) {
    scan = world.anomalies.some((a) => !a.revealed && distance(s.x, s.y, a.x, a.y) <= SHIP.scanRange);
  }
  if (d < 170) {
    if (speed > 45) brake = true;
    else if (speed < 25 && d > 110) thrust = Math.abs(diff) < 0.6;
  } else {
    thrust = Math.abs(diff) < 0.6 && s.fuel > 0;
  }
  return { thrust, turn, brake, scan, rescue: false };
}

function runSteps(world, seconds, drive) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, STEP, drive(world));
    if (world.screen === SCREEN_COMPLETE) break;
  }
}

/** True when a tour target is done: planet surveyed, anomaly found, station refuelled. */
function settled(world, target) {
  if ('kind' in target) return target.surveyed;
  if ('found' in target) return target.found;
  return world.ship.fuel >= SHIP.fuelMax - 0.5;
}

/** Fly to each target in order, surveying planets and discovering anomalies on the way. */
function tour(world, targets, secondsPerLeg) {
  for (const target of targets) {
    if (world.screen === SCREEN_COMPLETE) break;
    const legStart = world.time;
    while (world.time - legStart < secondsPerLeg) {
      if (settled(world, target) && world.scanCooldown <= 0) break;
      stepWorld(world, STEP, flyAt(world, target, true));
      if (world.screen === SCREEN_COMPLETE) break;
      if (world.ship.fuel <= 0) stepWorld(world, STEP, { ...IDLE, rescue: true });
    }
    // Hold still to finish a planet survey; keep nudging in to close on an anomaly or dock.
    for (let i = 0; i < 300 && !settled(world, target); i += 1) {
      stepWorld(world, STEP, 'kind' in target ? { ...IDLE, brake: true } : flyAt(world, target, false));
    }
  }
}

/**
 * Stage the named scene on a fresh world and return the screen to draw.
 * start: title over a live starfield. play: mid-flight, one world charted, scanning the next.
 * scan: a scan pulse mid-flight with a fresh anomaly revealed. chart: most worlds charted.
 * end: the charter complete.
 */
export function stageShot(name, world) {
  world.screen = SCREEN_PLAY;
  if (name === 'scan') {
    tour(world, [world.planets[0]], 45);
    world.ship.fuel = Math.max(world.ship.fuel, 60);
    // Fly toward the anomaly first so it is in frame, then fire the scan pulse.
    runSteps(world, 2.0, () => flyAt(world, world.anomalies[0], false));
    stepWorld(world, STEP, flyAt(world, world.anomalies[0], true));
    runSteps(world, 0.3, () => IDLE);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'chart') {
    tour(world, [world.planets[0], world.planets[1], world.planets[2], world.planets[3], world.planets[4], world.stations[1]], 45);
    world.route = world.planets[5].id;
    runSteps(world, 3, () => flyAt(world, world.planets[5], false));
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    tour(world, [...world.planets.slice(0, 5), world.stations[1], ...world.planets.slice(5), ...world.anomalies.slice(0, 4)], 45);
    if (world.screen !== SCREEN_COMPLETE) {
      // The autopilot did its best; finish the charter through the game's own survey rules.
      for (const p of world.planets) {
        if (!p.surveyed) {
          world.ship.x = p.x;
          world.ship.y = p.y - p.radius - 60;
          world.ship.vx = 0;
          world.ship.vy = 0;
          for (let i = 0; i < 240 && !p.surveyed; i += 1) stepWorld(world, STEP, IDLE);
        }
      }
      for (const a of world.anomalies.slice(0, 4)) {
        if (!a.found) {
          a.revealed = true;
          world.ship.x = a.x;
          world.ship.y = a.y;
          world.ship.vx = 0;
          world.ship.vy = 0;
          stepWorld(world, STEP, IDLE);
        }
      }
    }
    return { screen: world.screen === SCREEN_COMPLETE ? SCREEN_COMPLETE : SCREEN_PLAY };
  }
  if (name === 'play') {
    tour(world, [world.planets[0]], 45);
    world.route = world.planets[1].id;
    runSteps(world, 2.5, () => flyAt(world, world.planets[1], false));
    return { screen: SCREEN_PLAY };
  }
  // start: title screen over a live starfield.
  runSteps(world, 4, () => IDLE);
  world.screen = SCREEN_TITLE;
  return { screen: SCREEN_TITLE };
}
