// Farlight Charter — all canvas drawing. One job: turn world state into a readable picture.
import { SHIP, TEXT, VIEW, WIN, WORLD } from './config.js';
import { anomalyCount, chartedCount, distance, fuelEstimate, rankFor } from './world.js';

const FONT = "'Trebuchet MS', 'Segoe UI', sans-serif";
const MONO = "'Consolas', 'Menlo', monospace";

let nebulaCache = null;
let nebulaSeed = -1;

/** Pre-render the deep-space backdrop once per seed: nebula washes and dust. */
function nebulaCanvas(world) {
  if (nebulaCache && nebulaSeed === world.seed) return nebulaCache;
  const c = document.createElement('canvas');
  c.width = WORLD.width;
  c.height = WORLD.height;
  const g = c.getContext('2d');
  g.fillStyle = '#05070f';
  g.fillRect(0, 0, c.width, c.height);
  const washes = [
    { x: 700, y: 600, r: 900, color: 'rgba(46, 64, 140, 0.20)' },
    { x: 2600, y: 1800, r: 1000, color: 'rgba(90, 30, 90, 0.16)' },
    { x: 1800, y: 2200, r: 800, color: 'rgba(20, 90, 90, 0.14)' },
    { x: 3200, y: 500, r: 700, color: 'rgba(140, 60, 30, 0.12)' },
  ];
  for (const w of washes) {
    const grad = g.createRadialGradient(w.x, w.y, 0, w.x, w.y, w.r);
    grad.addColorStop(0, w.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(w.x - w.r, w.y - w.r, w.r * 2, w.r * 2);
  }
  for (const d of world.dust) {
    const grad = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
    grad.addColorStop(0, `rgba(120, 140, 200, ${d.a})`);
    grad.addColorStop(1, 'rgba(120, 140, 200, 0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    g.fill();
  }
  nebulaCache = c;
  nebulaSeed = world.seed;
  return c;
}

function cameraFor(world) {
  const s = world.ship;
  return {
    x: Math.max(0, Math.min(WORLD.width - VIEW.width, s.x - VIEW.width / 2)),
    y: Math.max(0, Math.min(WORLD.height - VIEW.height, s.y - VIEW.height / 2)),
  };
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function drawPlanet(g, p, time) {
  const grad = g.createRadialGradient(p.x - p.radius * 0.35, p.y - p.radius * 0.35, p.radius * 0.1, p.x, p.y, p.radius);
  grad.addColorStop(0, p.color);
  grad.addColorStop(1, p.color2);
  g.fillStyle = grad;
  g.beginPath();
  g.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  g.fill();
  // Terminator shadow on the far side.
  g.fillStyle = 'rgba(0,0,0,0.28)';
  g.beginPath();
  g.arc(p.x + p.radius * 0.18, p.y + p.radius * 0.12, p.radius * 0.92, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = p.color;
  g.beginPath();
  g.arc(p.x - p.radius * 0.15, p.y - p.radius * 0.18, p.radius * 0.86, 0, Math.PI * 2);
  g.fill();
  if (p.ring) {
    g.strokeStyle = 'rgba(230, 200, 140, 0.75)';
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(p.x, p.y, p.radius * 1.7, p.radius * 0.42, -0.35, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = 'rgba(230, 200, 140, 0.35)';
    g.lineWidth = 10;
    g.beginPath();
    g.ellipse(p.x, p.y, p.radius * 1.9, p.radius * 0.5, -0.35, 0, Math.PI * 2);
    g.stroke();
  }
  // Craters / surface marks.
  g.fillStyle = 'rgba(0,0,0,0.18)';
  const marks = [[-0.4, 0.2, 0.16], [0.3, -0.35, 0.12], [0.1, 0.45, 0.1], [-0.1, -0.1, 0.08]];
  for (const [dx, dy, r] of marks) {
    g.beginPath();
    g.arc(p.x + dx * p.radius, p.y + dy * p.radius, r * p.radius, 0, Math.PI * 2);
    g.fill();
  }
  if (p.surveyed) {
    g.strokeStyle = '#8affc1';
    g.lineWidth = 2.5;
    g.setLineDash([6, 5]);
    g.beginPath();
    g.arc(p.x, p.y, p.radius + 10, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
  } else if (p.progress > 0) {
    g.strokeStyle = '#ffd76a';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(p.x, p.y, p.radius + 10, -Math.PI / 2, -Math.PI / 2 + p.progress * Math.PI * 2);
    g.stroke();
  }
  // Label.
  g.font = `600 13px ${FONT}`;
  g.textAlign = 'center';
  g.fillStyle = p.surveyed ? '#8affc1' : '#e8ecf4';
  g.fillText(p.surveyed ? `✓ ${p.name}` : p.name, p.x, p.y - p.radius - 14);
  g.font = `11px ${FONT}`;
  g.fillStyle = 'rgba(200, 212, 232, 0.75)';
  g.fillText(p.kind, p.x, p.y + p.radius + 20);
}

function drawStation(g, st, time) {
  const pulse = 1 + Math.sin(time * 2) * 0.06;
  g.strokeStyle = '#7fd4ff';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(st.x, st.y, st.radius * pulse, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#1d3a52';
  g.beginPath();
  g.arc(st.x, st.y, st.radius * 0.62, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#9fdcff';
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(st.x - st.radius - 8, st.y);
  g.lineTo(st.x + st.radius + 8, st.y);
  g.moveTo(st.x, st.y - st.radius - 8);
  g.lineTo(st.x, st.y + st.radius + 8);
  g.stroke();
  g.font = `600 13px ${FONT}`;
  g.textAlign = 'center';
  g.fillStyle = '#9fdcff';
  g.fillText(st.name, st.x, st.y - st.radius - 14);
  g.font = `11px ${FONT}`;
  g.fillStyle = 'rgba(200, 212, 232, 0.75)';
  g.fillText('refuel — dock slow & close', st.x, st.y + st.radius + 20);
}

function drawAnomaly(g, a, time) {
  const pulse = 0.6 + Math.sin(time * 3) * 0.4;
  g.strokeStyle = `rgba(255, 215, 106, ${0.5 + pulse * 0.5})`;
  g.lineWidth = 2;
  const r = 12 + pulse * 4;
  g.beginPath();
  g.arc(a.x, a.y, r, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(a.x - r - 6, a.y);
  g.lineTo(a.x + r + 6, a.y);
  g.moveTo(a.x, a.y - r - 6);
  g.lineTo(a.x, a.y + r + 6);
  g.stroke();
  g.fillStyle = '#ffd76a';
  g.beginPath();
  g.arc(a.x, a.y, 4, 0, Math.PI * 2);
  g.fill();
  g.font = `600 13px ${FONT}`;
  g.textAlign = 'center';
  g.fillText(`? ${a.name}`, a.x, a.y - r - 12);
}

function drawShip(g, world) {
  const s = world.ship;
  g.save();
  g.translate(s.x, s.y);
  g.rotate(s.angle);
  // Engine flame.
  if (world.thrustOn && s.fuel > 0) {
    const flick = 10 + Math.random() * 10;
    g.fillStyle = 'rgba(255, 170, 60, 0.9)';
    g.beginPath();
    g.moveTo(-12, 5);
    g.lineTo(-12 - flick, 0);
    g.lineTo(-12, -5);
    g.closePath();
    g.fill();
  }
  // Hull: a swept survey skiff.
  g.fillStyle = '#dfe6f2';
  g.beginPath();
  g.moveTo(18, 0);
  g.lineTo(-10, 9);
  g.lineTo(-6, 0);
  g.lineTo(-10, -9);
  g.closePath();
  g.fill();
  g.fillStyle = '#3f8cff';
  g.beginPath();
  g.arc(4, 0, 4.5, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(223, 230, 242, 0.9)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(-10, 9);
  g.lineTo(-14, 14);
  g.moveTo(-10, -9);
  g.lineTo(-14, -14);
  g.stroke();
  g.restore();
}

function drawScanPulse(g, world) {
  const scan = world.scan;
  if (!scan) return;
  const maxR = SHIP.scanRange;
  const r = Math.min(maxR, (scan.t / SHIP.scanLifetime) * maxR);
  const alpha = Math.max(0, 0.7 * (1 - scan.t / SHIP.scanLifetime));
  g.strokeStyle = `rgba(127, 212, 255, ${alpha})`;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(scan.x, scan.y, r, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = `rgba(127, 212, 255, ${alpha * 0.5})`;
  g.lineWidth = 8;
  g.beginPath();
  g.arc(scan.x, scan.y, r * 0.85, 0, Math.PI * 2);
  g.stroke();
}

function drawRoute(g, world) {
  if (!world.route) return;
  const target = [...world.planets, ...world.stations, ...world.anomalies].find((b) => b.id === world.route);
  if (!target) return;
  const s = world.ship;
  g.strokeStyle = 'rgba(143, 255, 193, 0.8)';
  g.lineWidth = 2;
  g.setLineDash([8, 7]);
  g.beginPath();
  g.moveTo(s.x, s.y);
  g.lineTo(target.x, target.y);
  g.stroke();
  g.setLineDash([]);
  const d = Math.round(distance(s.x, s.y, target.x, target.y));
  const fuel = fuelEstimate(world, target.x, target.y);
  const mx = (s.x + target.x) / 2 + 14;
  const my = (s.y + target.y) / 2 - 20;
  g.font = `600 12px ${MONO}`;
  g.textAlign = 'left';
  const label = `ROUTE ${d}px · ~${fuel} fuel`;
  const lw = g.measureText(label).width;
  g.fillStyle = 'rgba(6, 10, 20, 0.75)';
  roundRect(g, mx - 5, my - 15, lw + 10, 20, 4);
  g.fill();
  g.fillStyle = fuel > s.fuel ? '#ff9a7a' : '#8affc1';
  g.fillText(label, mx, my);
}

/** The world view: space, bodies, ship, scan, route. */
function drawWorldView(g, world, cam) {
  g.save();
  g.translate(-cam.x, -cam.y);
  g.drawImage(nebulaCanvas(world), 0, 0);
  const t = world.time;
  for (const star of world.stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.8 + star.tw));
    g.fillStyle = `rgba(255, 255, 255, ${a})`;
    g.beginPath();
    g.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    g.fill();
  }
  // World border.
  g.strokeStyle = 'rgba(120, 140, 200, 0.35)';
  g.lineWidth = 2;
  g.setLineDash([12, 10]);
  g.strokeRect(20, 20, WORLD.width - 40, WORLD.height - 40);
  g.setLineDash([]);
  g.font = `600 12px ${MONO}`;
  g.textAlign = 'left';
  g.fillStyle = 'rgba(160, 175, 205, 0.7)';
  g.fillText('VERIDIAN REACH — SURVEY ZONE', 36, 44);

  for (const st of world.stations) drawStation(g, st, t);
  for (const p of world.planets) drawPlanet(g, p, t);
  for (const a of world.anomalies) if (a.revealed && !a.found) drawAnomaly(g, a, t);
  drawRoute(g, world);
  drawScanPulse(g, world);
  for (const p of world.particles) {
    g.globalAlpha = Math.max(0, p.life / p.max);
    g.fillStyle = p.color || '#ffb35a';
    g.beginPath();
    g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  drawShip(g, world);
  g.restore();
}

function bar(g, x, y, w, h, frac, fill, label, valueText) {
  g.fillStyle = 'rgba(8, 12, 24, 0.72)';
  roundRect(g, x, y, w, h, 5);
  g.fill();
  g.fillStyle = fill;
  const inner = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (inner > 0) {
    roundRect(g, x + 2, y + 2, inner, h - 4, 3);
    g.fill();
  }
  g.font = `600 11px ${MONO}`;
  g.textAlign = 'left';
  g.fillStyle = '#e8ecf4';
  g.fillText(label, x + 6, y + h / 2 + 4);
  g.textAlign = 'right';
  g.fillText(valueText, x + w - 6, y + h / 2 + 4);
}

/** Top bar, log panel, minimap and hints — all drawn on canvas so screenshots show them. */
function drawHud(g, world) {
  const s = world.ship;
  // Top bar.
  g.fillStyle = 'rgba(6, 10, 20, 0.78)';
  g.fillRect(0, 0, VIEW.width, 46);
  g.fillStyle = '#3f8cff';
  g.fillRect(0, 46, VIEW.width, 2);
  g.font = `700 15px ${FONT}`;
  g.textAlign = 'left';
  g.fillStyle = '#e8ecf4';
  g.fillText('KESTREL · FARLIGHT CHARTER', 14, 20);
  g.font = `12px ${MONO}`;
  g.fillStyle = '#9fb0cc';
  g.fillText(`SOL ${world.sols.toFixed(1)}`, 14, 37);

  bar(g, 300, 10, 190, 15, s.fuel / SHIP.fuelMax, s.fuel < 25 ? '#ff7a5a' : '#3fa7c9', 'FUEL', `${Math.round(s.fuel)}`);
  bar(g, 300, 29, 190, 13, Math.min(1, world.data / 500), '#8affc1', 'DATA', `${world.data}`);
  g.font = `600 12px ${MONO}`;
  g.textAlign = 'left';
  g.fillStyle = '#e8ecf4';
  g.fillText(`CHARTED ${chartedCount(world)}/${WIN.planets}`, 510, 21);
  g.fillText(`ANOMALIES ${anomalyCount(world)}/${WIN.anomalies}`, 510, 38);
  g.textAlign = 'right';
  g.fillStyle = s.fuel <= 0 ? '#ff9a7a' : '#9fb0cc';
  g.fillText(s.fuel <= 0 ? 'TANKS DRY — PRESS R' : 'E SCAN · CLICK A WORLD TO ROUTE', VIEW.width - 14, 20);
  g.fillStyle = '#9fb0cc';
  g.fillText('FUEL BURNS ON THRUST · DEEP BODIES PAY DOUBLE', VIEW.width - 14, 37);

  // Survey progress ring text.
  if (world.surveyTarget) {
    const p = world.planets.find((q) => q.id === world.surveyTarget);
    if (p) {
      g.font = `700 15px ${FONT}`;
      g.textAlign = 'center';
      g.fillStyle = '#ffd76a';
      g.fillText(`SURVEYING ${p.name}… ${Math.round(p.progress * 100)}% — hold steady`, VIEW.width / 2, 72);
    }
  }

  // Discovery log, right side.
  const lx = VIEW.width - 308;
  const ly = 60;
  g.fillStyle = 'rgba(6, 10, 20, 0.72)';
  roundRect(g, lx, ly, 294, 236, 8);
  g.fill();
  g.strokeStyle = 'rgba(120, 140, 200, 0.4)';
  g.lineWidth = 1;
  g.stroke();
  g.font = `700 12px ${MONO}`;
  g.textAlign = 'left';
  g.fillStyle = '#9fdcff';
  g.fillText('— DISCOVERY LOG —', lx + 12, ly + 20);
  g.font = `11px ${FONT}`;
  if (world.log.length === 0) {
    g.fillStyle = 'rgba(200, 212, 232, 0.7)';
    g.fillText('No discoveries yet.', lx + 12, ly + 44);
    g.fillText('Fly to a world, slow down,', lx + 12, ly + 62);
    g.fillText('and hold still to survey it.', lx + 12, ly + 80);
    g.fillText('Press E to scan for anomalies.', lx + 12, ly + 98);
  } else {
    let y = ly + 42;
    for (const entry of world.log) {
      g.fillStyle = '#ffd76a';
      g.fillText(`SOL ${entry.sol.toFixed(1)}`, lx + 12, y);
      g.fillStyle = '#e8ecf4';
      wrapText(g, entry.text, lx + 66, y, 216, 14);
      y += 14 * Math.max(1, Math.ceil(g.measureText(entry.text).width / 216)) + 8;
      if (y > ly + 224) break;
    }
  }

  // Minimap, bottom right.
  const mw = 210;
  const mh = 150;
  const mx = VIEW.width - mw - 14;
  const my = VIEW.height - mh - 14;
  g.fillStyle = 'rgba(6, 10, 20, 0.72)';
  roundRect(g, mx, my, mw, mh, 8);
  g.fill();
  g.strokeStyle = 'rgba(120, 140, 200, 0.4)';
  g.stroke();
  const sx = mw / WORLD.width;
  const sy = mh / WORLD.height;
  for (const p of world.planets) {
    g.fillStyle = p.surveyed ? '#8affc1' : p.color;
    g.beginPath();
    g.arc(mx + p.x * sx, my + p.y * sy, p.surveyed ? 3.5 : 3, 0, Math.PI * 2);
    g.fill();
  }
  for (const st of world.stations) {
    g.fillStyle = '#7fd4ff';
    g.fillRect(mx + st.x * sx - 3, my + st.y * sy - 3, 6, 6);
  }
  for (const a of world.anomalies) {
    if (a.revealed && !a.found) {
      g.fillStyle = '#ffd76a';
      g.beginPath();
      g.arc(mx + a.x * sx, my + a.y * sy, 3, 0, Math.PI * 2);
      g.fill();
    }
  }
  // Viewport box.
  const cam = cameraFor(world);
  g.strokeStyle = 'rgba(232, 236, 244, 0.6)';
  g.lineWidth = 1;
  g.strokeRect(mx + cam.x * sx, my + cam.y * sy, VIEW.width * sx, VIEW.height * sy);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(mx + s.x * sx, my + s.y * sy, 3.5, 0, Math.PI * 2);
  g.fill();
  g.font = `600 10px ${MONO}`;
  g.textAlign = 'left';
  g.fillStyle = '#9fb0cc';
  g.fillText('REACH MAP', mx + 8, my + 13);

  // Bottom hint bar.
  g.font = `12px ${FONT}`;
  g.textAlign = 'left';
  g.fillStyle = 'rgba(220, 228, 242, 0.85)';
  g.fillText(TEXT.controls, 14, VIEW.height - 14);

  // Toast.
  if (world.toast) {
    const a = Math.min(1, (3.5 - world.toast.t) / 0.6);
    g.globalAlpha = a;
    g.font = `600 13px ${FONT}`;
    g.textAlign = 'center';
    g.fillStyle = '#e8ecf4';
    g.fillText(world.toast.text, VIEW.width / 2, 92);
    g.globalAlpha = 1;
  }

  // Discovery banner.
  if (world.banner) {
    const a = world.banner.t < 0.3 ? world.banner.t / 0.3 : Math.min(1, (3.2 - world.banner.t) / 0.6);
    g.globalAlpha = a;
    const bw = 620;
    g.fillStyle = 'rgba(6, 10, 20, 0.85)';
    roundRect(g, (VIEW.width - bw) / 2, 150, bw, 86, 10);
    g.fill();
    g.strokeStyle = '#ffd76a';
    g.lineWidth = 2;
    g.stroke();
    g.font = `700 22px ${FONT}`;
    g.textAlign = 'center';
    g.fillStyle = '#ffd76a';
    g.fillText(world.banner.text, VIEW.width / 2, 184);
    g.font = `13px ${FONT}`;
    g.fillStyle = '#e8ecf4';
    wrapText(g, world.banner.sub, VIEW.width / 2, 210, bw - 40, 17, true);
    g.globalAlpha = 1;
  }
}

function wrapText(g, text, x, y, maxWidth, lineHeight, centered) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (g.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  g.textAlign = centered ? 'center' : 'left';
  lines.forEach((l, i) => g.fillText(l, x, y + i * lineHeight));
  return lines.length;
}

function drawTitle(g, world) {
  g.fillStyle = 'rgba(4, 6, 14, 0.55)';
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  g.textAlign = 'center';
  g.font = `700 54px ${FONT}`;
  g.fillStyle = '#e8ecf4';
  g.fillText(TEXT.title, VIEW.width / 2, 210);
  g.strokeStyle = '#3f8cff';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(VIEW.width / 2 - 260, 232);
  g.lineTo(VIEW.width / 2 + 260, 232);
  g.stroke();
  g.font = `16px ${FONT}`;
  g.fillStyle = '#c9d4e8';
  wrapText(g, TEXT.subtitle, VIEW.width / 2, 268, 640, 22, true);
  g.font = `600 15px ${FONT}`;
  g.fillStyle = '#ffd76a';
  g.fillText('8 worlds to chart · 6 hidden anomalies · fuel is the real boss', VIEW.width / 2, 350);
  const blink = 0.6 + 0.4 * Math.sin(world.time * 3);
  g.globalAlpha = blink;
  g.font = `700 18px ${FONT}`;
  g.fillStyle = '#8affc1';
  g.fillText(TEXT.launch, VIEW.width / 2, 420);
  g.globalAlpha = 1;
  g.font = `13px ${FONT}`;
  g.fillStyle = '#9fb0cc';
  g.fillText(TEXT.controls, VIEW.width / 2, 462);
  g.fillText('Survey a world: fly close, slow down, hold still. Scan (E) reveals anomalies.', VIEW.width / 2, 486);
  g.fillText('Dock at a station to refuel. Out of fuel? Press R for a rescue tug.', VIEW.width / 2, 510);
}

function drawComplete(g, world) {
  g.fillStyle = 'rgba(4, 6, 14, 0.62)';
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  g.textAlign = 'center';
  g.font = `700 46px ${FONT}`;
  g.fillStyle = '#ffd76a';
  g.fillText(TEXT.winTitle, VIEW.width / 2, 190);
  g.font = `16px ${FONT}`;
  g.fillStyle = '#e8ecf4';
  g.fillText(TEXT.winLine, VIEW.width / 2, 228);
  g.font = `600 15px ${MONO}`;
  g.fillStyle = '#8affc1';
  g.fillText(`SURVEY DATA  ${world.data}    ·    SOLS  ${world.completeAt.toFixed(1)}    ·    SCANS  ${world.scans}    ·    RESCUES  ${world.rescues}`, VIEW.width / 2, 280);
  g.font = `700 20px ${FONT}`;
  g.fillStyle = '#9fdcff';
  g.fillText(`RANK: ${rankFor(world)}`, VIEW.width / 2, 326);
  g.font = `14px ${FONT}`;
  g.fillStyle = '#c9d4e8';
  g.fillText('The Kestrel sails home. The Reach is no longer uncharted.', VIEW.width / 2, 368);
  const blink = 0.6 + 0.4 * Math.sin(world.time * 3);
  g.globalAlpha = blink;
  g.font = `700 16px ${FONT}`;
  g.fillStyle = '#8affc1';
  g.fillText('Press ENTER to fly again', VIEW.width / 2, 430);
  g.globalAlpha = 1;
}

/** Draw one frame. view: { width, height } of the canvas backing store. */
export function drawFrame(g, world, view) {
  g.clearRect(0, 0, view.width, view.height);
  g.fillStyle = '#05070f';
  g.fillRect(0, 0, view.width, view.height);
  const cam = cameraFor(world);
  drawWorldView(g, world, cam);
  if (world.screen === 'title') drawTitle(g, world);
  if (world.screen === 'complete') drawComplete(g, world);
  if (world.screen !== 'title') drawHud(g, world);
}
