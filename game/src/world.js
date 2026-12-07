// Farlight Charter — world state and rules. One job: the simulation (ship, fuel, survey, scan, time).
import { ANOMALIES, HOME, PLANETS, SHIP, STATIONS, WIN, WORLD } from './config.js';
import { mulberry32, range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_COMPLETE = 'complete';

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function isDeep(x, y) {
  return distance(x, y, HOME.x, HOME.y) > 1500;
}

/** A fresh world. seed drives the starfield and the drift of background dust. */
export function createWorld(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 420; i += 1) {
    stars.push({ x: range(rng, 0, WORLD.width), y: range(rng, 0, WORLD.height), r: range(rng, 0.5, 1.9), tw: range(rng, 0, Math.PI * 2) });
  }
  const dust = [];
  for (let i = 0; i < 90; i += 1) {
    dust.push({ x: range(rng, 0, WORLD.width), y: range(rng, 0, WORLD.height), r: range(rng, 4, 26), a: range(rng, 0.04, 0.1) });
  }
  return {
    seed,
    stars,
    dust,
    time: 0,            // seconds of flight
    sols: 0,            // mission clock, in sols (1 sol = 25 s of flight)
    data: 0,            // survey data collected (the score)
    rescues: 0,
    scans: 0,
    screen: SCREEN_TITLE,
    ship: { x: HOME.x, y: HOME.y, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: SHIP.fuelMax },
    planets: PLANETS.map((p) => ({ ...p, surveyed: false, progress: 0 })),
    stations: STATIONS.map((s) => ({ ...s })),
    anomalies: ANOMALIES.map((a) => ({ ...a, found: false, revealed: false })),
    log: [],
    particles: [],
    scan: null,         // { x, y, t } while a scan pulse expands
    scanCooldown: 0,
    dockCooldown: 0,    // seconds before the same station can refuel again
    route: null,        // planet/station id the autopilot is flying to
    banner: null,       // { text, sub, t } discovery flash
    toast: null,        // { text, t } small notice
    surveyTarget: null, // planet id currently being surveyed
    completeAt: null,
  };
}

/** Add a line to the discovery log, newest first, capped at 9 entries. */
export function addLog(world, text) {
  world.log.unshift({ sol: world.sols, text });
  if (world.log.length > 9) world.log.length = 9;
}

function flashBanner(world, text, sub) {
  world.banner = { text, sub, t: 0 };
}

function toast(world, text) {
  world.toast = { text, t: 0 };
}

function spawnThrust(world, on) {
  if (!on) return;
  const s = world.ship;
  const back = s.angle + Math.PI;
  for (let i = 0; i < 2; i += 1) {
    world.particles.push({
      x: s.x + Math.cos(back) * 14 + (Math.random() - 0.5) * 6,
      y: s.y + Math.sin(back) * 14 + (Math.random() - 0.5) * 6,
      vx: Math.cos(back) * 60 + (Math.random() - 0.5) * 30,
      vy: Math.sin(back) * 60 + (Math.random() - 0.5) * 30,
      life: 0.5, max: 0.5, size: 2.5,
    });
  }
}

function burst(world, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const sp = 30 + Math.random() * 90;
    world.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.8, max: 0.8, size: 2, color });
  }
}

/** Survey value of a body: deep bodies pay double. */
export function surveyValue(body) {
  return isDeep(body.x, body.y) ? body.data * 2 : body.data;
}

/** Fuel the autopilot expects a leg to cost, for the route readout. */
export function fuelEstimate(world, tx, ty) {
  const d = distance(world.ship.x, world.ship.y, tx, ty);
  return Math.min(SHIP.fuelMax, Math.ceil((d / 900) * 9));
}

function nearestStation(world) {
  let best = null;
  let bestD = Infinity;
  for (const s of world.stations) {
    const d = distance(world.ship.x, world.ship.y, s.x, s.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

function doScan(world) {
  const s = world.ship;
  if (world.scanCooldown > 0 || s.fuel < SHIP.scanCost) return false;
  s.fuel -= SHIP.scanCost;
  world.scans += 1;
  world.scanCooldown = SHIP.scanCooldown;
  world.scan = { x: s.x, y: s.y, t: 0 };
  let revealed = 0;
  for (const a of world.anomalies) {
    if (!a.revealed && distance(s.x, s.y, a.x, a.y) <= SHIP.scanRange) {
      a.revealed = true;
      revealed += 1;
      burst(world, a.x, a.y, '#ffd76a', 14);
    }
  }
  if (revealed > 0) {
    toast(world, `Scan pulse: ${revealed} anomal${revealed === 1 ? 'y' : 'ies'} revealed — fly to the gold markers`);
  } else {
    toast(world, 'Scan pulse: nothing new in range — push further out');
  }
  return true;
}

function dockCheck(world) {
  if (world.dockCooldown > 0) return;
  const s = world.ship;
  const speed = Math.hypot(s.vx, s.vy);
  for (const st of world.stations) {
    if (distance(s.x, s.y, st.x, st.y) <= SHIP.dockRange && speed <= SHIP.dockSpeed) {
      if (s.fuel < SHIP.fuelMax - 0.5) {
        s.fuel = SHIP.fuelMax;
        world.sols += 1;
        world.dockCooldown = 8;
        addLog(world, `Docked at ${st.name} — tanks full, +1 sol`);
        toast(world, `${st.name}: refuelled to 100`);
        burst(world, s.x, s.y, '#7fd4ff', 10);
      }
      return;
    }
  }
}

function callRescue(world) {
  const s = world.ship;
  if (s.fuel > 0) return;
  world.rescues += 1;
  world.data = Math.max(0, world.data - SHIP.rescueCost);
  world.sols += 2;
  s.fuel = SHIP.rescueFuel;
  s.vx = 0;
  s.vy = 0;
  addLog(world, `Rescue tug hauled the Kestrel in — −${SHIP.rescueCost} data, +2 sols`);
  flashBanner(world, 'RESCUE TUG', `Tanks at ${SHIP.rescueFuel}. The charter goes on.`);
  burst(world, s.x, s.y, '#ff9a5a', 18);
}

function checkWin(world) {
  const charted = world.planets.filter((p) => p.surveyed).length;
  const found = world.anomalies.filter((a) => a.found).length;
  if (charted >= WIN.planets && found >= WIN.anomalies && world.screen === SCREEN_PLAY) {
    world.screen = SCREEN_COMPLETE;
    world.completeAt = world.sols;
    addLog(world, 'Charter complete — the Reach is mapped');
  }
}

/**
 * Advance the world one step. input: { thrust, turn (-1..1), brake, scan, rescue, routeTarget }
 * Returns nothing; the world is mutated in place.
 */
export function stepWorld(world, dt, input) {
  if (world.screen !== SCREEN_PLAY) return;
  const s = world.ship;
  world.time += dt;
  world.sols += dt / 25;
  if (world.scanCooldown > 0) world.scanCooldown -= dt;
  if (world.dockCooldown > 0) world.dockCooldown -= dt;
  if (world.banner) { world.banner.t += dt; if (world.banner.t > 3.2) world.banner = null; }
  if (world.toast) { world.toast.t += dt; if (world.toast.t > 3.5) world.toast = null; }
  if (world.scan) { world.scan.t += dt; if (world.scan.t > SHIP.scanLifetime) world.scan = null; }

  // Autopilot: steer toward the routed target, thrust when aligned, brake when close.
  let thrust = input.thrust;
  let turn = input.turn;
  if (world.route) {
    const target = [...world.planets, ...world.stations, ...world.anomalies].find((b) => b.id === world.route);
    if (target) {
      const d = distance(s.x, s.y, target.x, target.y);
      const want = Math.atan2(target.y - s.y, target.x - s.x);
      let diff = want - s.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      turn = Math.abs(diff) > 0.12 ? Math.sign(diff) : 0;
      const speed = Math.hypot(s.vx, s.vy);
      if (d < 160) {
        thrust = false;
        if (speed > 40) { s.vx -= (s.vx / speed) * SHIP.brake * dt; s.vy -= (s.vy / speed) * SHIP.brake * dt; }
      } else {
        thrust = Math.abs(diff) < 0.6 && s.fuel > 0;
      }
      if (d < 90) world.route = null;
    } else {
      world.route = null;
    }
  }

  if (input.scan) doScan(world);
  if (input.rescue && s.fuel <= 0) callRescue(world);

  s.angle += turn * SHIP.turnRate * dt;
  if (thrust && s.fuel > 0) {
    s.vx += Math.cos(s.angle) * SHIP.thrust * dt;
    s.vy += Math.sin(s.angle) * SHIP.thrust * dt;
    s.fuel = Math.max(0, s.fuel - SHIP.thrustBurn * dt);
    spawnThrust(world, true);
  }
  if (input.brake) {
    const speed = Math.hypot(s.vx, s.vy);
    if (speed > 0) {
      const dec = Math.min(speed, SHIP.brake * dt);
      s.vx -= (s.vx / speed) * dec;
      s.vy -= (s.vy / speed) * dec;
    }
  }
  const speed = Math.hypot(s.vx, s.vy);
  if (speed > SHIP.maxSpeed) {
    s.vx = (s.vx / speed) * SHIP.maxSpeed;
    s.vy = (s.vy / speed) * SHIP.maxSpeed;
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.x = Math.max(40, Math.min(WORLD.width - 40, s.x));
  s.y = Math.max(40, Math.min(WORLD.height - 40, s.y));
  if ((s.x === 40 || s.x === WORLD.width - 40) && Math.abs(s.vx) > 5) s.vx *= -0.3;
  if ((s.y === 40 || s.y === WORLD.height - 40) && Math.abs(s.vy) > 5) s.vy *= -0.3;

  // Survey: slow and close to an unsurveyed planet, hold to complete it.
  world.surveyTarget = null;
  const shipSpeed = Math.hypot(s.vx, s.vy);
  for (const p of world.planets) {
    if (p.surveyed) continue;
    if (distance(s.x, s.y, p.x, p.y) <= SHIP.surveyRange + p.radius && shipSpeed <= SHIP.surveySpeed) {
      world.surveyTarget = p.id;
      p.progress += dt / SHIP.surveyTime;
      if (p.progress >= 1) {
        p.surveyed = true;
        const value = surveyValue(p);
        world.data += value;
        addLog(world, `Charted ${p.name} (${p.kind}) — +${value} data. ${p.blurb}`);
        flashBanner(world, `CHARTED: ${p.name.toUpperCase()}`, `+${value} survey data · ${p.blurb}`);
        burst(world, p.x, p.y, '#8affc1', 22);
      }
      break;
    }
  }
  // Discover a revealed anomaly by flying close to it.
  for (const a of world.anomalies) {
    if (a.found || !a.revealed) continue;
    if (distance(s.x, s.y, a.x, a.y) <= 130) {
      a.found = true;
      const value = surveyValue(a);
      world.data += value;
      addLog(world, `Discovered ${a.name} — +${value} data. ${a.blurb}`);
      flashBanner(world, `DISCOVERY: ${a.name.toUpperCase()}`, `+${value} survey data · ${a.blurb}`);
      burst(world, a.x, a.y, '#ffd76a', 26);
    }
  }

  dockCheck(world);

  // Particles drift and fade.
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }

  if (s.fuel <= 0 && shipSpeed < 12) {
    toast(world, 'Tanks dry — press R to call the rescue tug (−5 data, +2 sols)');
  }

  checkWin(world);
}

export function chartedCount(world) {
  return world.planets.filter((p) => p.surveyed).length;
}

export function anomalyCount(world) {
  return world.anomalies.filter((a) => a.found).length;
}

export function rankFor(world) {
  if (world.completeAt === null) return '—';
  if (world.completeAt <= 14) return 'S — Master Cartographer';
  if (world.completeAt <= 20) return 'A — Star Chart Maker';
  if (world.completeAt <= 28) return 'B — Seasoned Surveyor';
  return 'C — Charter Finished';
}
