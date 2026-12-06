// Renderer: every pixel ARGENT SURVEY shows, on one canvas.
// Screen space is 1280x800 logical; the world is drawn through the camera,
// the HUD and panels are drawn in fixed screen space so screenshots stay dense.

import { CONFIG, PLANET_CLASSES, GAME_TITLE, GAME_SUBTITLE, SHIP_NAME, EXPANSE_NAME, STATION_NAME, CHAPTER, EVENT_TEXT, CHARTER_TEXT, CARGO_ITEMS, FLAVOUR_CAPTIONS } from './config.js';
import { hash2 } from './random.js';
import { kmBetween } from './world.js';

const W = 1280, H = 800;
const LEFT_X = 12, LEFT_W = 284, RIGHT_X = 984, RIGHT_W = 284;
const TOP_H = 58, FOOT_Y = 772;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || 'rgba(8,14,28,0.82)';
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(120,170,255,0.28)'; ctx.lineWidth = 1; ctx.stroke();
}
function text(ctx, s, x, y, font, color, align) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y);
}
function chip(ctx, x, y, label, value, color) {
  text(ctx, label, x, y, '600 10px "Courier New", monospace', '#8fa8c8');
  text(ctx, value, x, y + 14, '700 14px "Courier New", monospace', color || '#e8f0ff');
}
function bar(ctx, x, y, w, frac, color, bg) {
  ctx.fillStyle = bg || 'rgba(255,255,255,0.14)';
  rr(ctx, x, y, w, 8, 4); ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    rr(ctx, x, y, Math.max(8, w * Math.min(1, frac)), 8, 4); ctx.fill();
  }
}
function fmt(n) { return n.toLocaleString('en-US'); }
function clockStr(sol, min) {
  const hh = String(Math.floor(min / 60)).padStart(2, '0');
  const mm = String(Math.floor(min % 60)).padStart(2, '0');
  return `Sol ${sol} ${hh}:${mm}`;
}

// ---- background: nebula clouds, stars, parallax dust ----
function drawBackground(ctx, S) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, W, H);
  const cam = S.cam;
  for (const c of S.clouds) {
    const sx = (c.x - cam.x * 0.15) * cam.zoom + W / 2 - 0;
    const sy = (c.y - cam.y * 0.15) * cam.zoom + H / 2 - 0;
    const r = c.r * cam.zoom;
    if (sx < -r || sx > W + r || sy < -r || sy > H + r) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    g.addColorStop(0, c.colors[0] + Math.round(c.alpha * 255).toString(16).padStart(2, '0'));
    g.addColorStop(0.6, c.colors[1] + '33');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
  }
  for (const st of S.stars) {
    const sx = (st.x - cam.x * 0.3) * cam.zoom + W / 2;
    const sy = (st.y - cam.y * 0.3) * cam.zoom + H / 2;
    if (sx < 0 || sx > W || sy < 0 || sy > H) continue;
    const tw = 0.55 + 0.45 * Math.sin(S.time * 1.4 + st.tw);
    ctx.globalAlpha = tw;
    ctx.fillStyle = st.tint;
    ctx.beginPath(); ctx.arc(sx, sy, st.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- planets: one drawn surface per class, seeded per site ----
function drawPlanet(ctx, s, sx, sy, r, t) {
  const cls = s.cls;
  const tint = PLANET_CLASSES[cls].tint;
  ctx.save();
  ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.clip();
  const g = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.4, r * 0.1, sx, sy, r * 1.05);
  g.addColorStop(0, tint);
  g.addColorStop(0.55, shade(tint, -30));
  g.addColorStop(1, shade(tint, -70));
  ctx.fillStyle = g; ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
  const rnd = (i) => hash2(s.seed + i * 13, 5, 3);
  if (cls === 'ember') {
    ctx.strokeStyle = 'rgba(255,40,10,0.85)'; ctx.lineWidth = Math.max(1.5, r * 0.03);
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      let px = sx - r + rnd(i) * r * 2, py = sy - r + rnd(i + 40) * r * 2;
      ctx.moveTo(px, py);
      for (let k = 0; k < 4; k++) { px += (rnd(i + k + 80) - 0.5) * r * 0.9; py += (rnd(i + k + 120) - 0.5) * r * 0.5; ctx.lineTo(px, py); }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,220,120,0.9)';
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(sx - r + rnd(i + 200) * r * 2, sy - r + rnd(i + 240) * r * 2, r * 0.06, 0, Math.PI * 2); ctx.fill(); }
  } else if (cls === 'ocean') {
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(sx, sy - r * 0.6 + i * r * 0.42, r * 0.95, r * 0.10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(sx - r * 0.3, sy - r * 0.45, r * 0.35, r * 0.12, -0.4, 0, Math.PI * 2); ctx.fill();
  } else if (cls === 'verdant') {
    ctx.fillStyle = 'rgba(20,80,40,0.55)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(sx - r + rnd(i + 7) * r * 2, sy - r + rnd(i + 17) * r * 2, r * (0.22 + rnd(i + 27) * 0.2), r * (0.14 + rnd(i + 37) * 0.14), rnd(i + 47) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(sx - r + rnd(i + 57) * r * 2, sy - r * 0.3 + i * r * 0.25, r * 0.5, r * 0.08, 0, 0, Math.PI * 2); ctx.fill(); }
  } else if (cls === 'crystal') {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 8; i++) {
      const cx = sx - r + rnd(i + 3) * r * 2, cy = sy - r + rnd(i + 13) * r * 2, s2 = r * (0.16 + rnd(i + 23) * 0.2);
      ctx.beginPath();
      ctx.moveTo(cx, cy - s2); ctx.lineTo(cx + s2 * 0.8, cy + s2 * 0.4); ctx.lineTo(cx - s2 * 0.8, cy + s2 * 0.4);
      ctx.closePath(); ctx.fill();
    }
  } else if (cls === 'ringed') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let i = 0; i < 5; i++) ctx.fillRect(sx - r, sy - r * 0.7 + i * r * 0.34, r * 2, r * 0.10);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(sx - r, sy - r * 0.15, r * 2, r * 0.07);
  } else if (cls === 'ice') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 7; i++) {
      const bx = sx - r + rnd(i + 9) * r * 2;
      ctx.beginPath(); ctx.moveTo(bx - r * 0.1, sy + r * 0.9); ctx.lineTo(bx, sy - r * (0.2 + rnd(i + 19) * 0.7)); ctx.lineTo(bx + r * 0.1, sy + r * 0.9); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(120,180,255,0.5)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(sx - r, sy - r * 0.5 + i * r * 0.3); ctx.lineTo(sx + r, sy - r * 0.3 + i * r * 0.3); ctx.stroke(); }
  } else if (cls === 'desert') {
    ctx.strokeStyle = 'rgba(120,70,20,0.4)'; ctx.lineWidth = r * 0.05;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.arc(sx, sy + r * 1.4, r * (1.1 + i * 0.22), Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,240,200,0.5)';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(sx - r + rnd(i + 77) * r * 2, sy - r + rnd(i + 87) * r * 2, r * 0.05, 0, Math.PI * 2); ctx.fill(); }
  }
  // night side
  const night = ctx.createLinearGradient(sx - r, sy, sx + r, sy);
  night.addColorStop(0, 'rgba(0,0,10,0)');
  night.addColorStop(1, 'rgba(0,0,10,0.42)');
  ctx.fillStyle = night; ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
  ctx.restore();
  // rings in front for ringed giants
  if (cls === 'ringed') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,210,130,0.75)'; ctx.lineWidth = Math.max(2, r * 0.06);
    ctx.beginPath(); ctx.ellipse(sx, sy, r * 1.9, r * 0.42, -0.22, 0.15, Math.PI - 0.15); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,210,130,0.4)'; ctx.lineWidth = Math.max(1, r * 0.03);
    ctx.beginPath(); ctx.ellipse(sx, sy, r * 2.15, r * 0.5, -0.22, 0.1, Math.PI - 0.1); ctx.stroke();
    ctx.restore();
  }
  // atmosphere rim
  ctx.strokeStyle = tint + '66'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.stroke();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

// ---- derelicts, anomalies, comet, station, signal ----
function drawDerelict(ctx, s, sx, sy, r, t) {
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.sin(s.seed) * 0.6);
  ctx.fillStyle = '#5a5f6a';
  rr(ctx, -r, -r * 0.45, r * 2, r * 0.9, 6); ctx.fill();
  ctx.fillStyle = '#3a3f4a';
  ctx.fillRect(-r * 0.6, -r * 0.75, r * 1.2, r * 0.3);
  ctx.strokeStyle = 'rgba(255,200,90,0.5)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(-r, -r * 0.45, r * 2, r * 0.9);
  const blink = Math.sin(t * 2 + s.seed) > 0;
  ctx.fillStyle = blink ? '#ff5a4a' : '#7a2a22';
  ctx.beginPath(); ctx.arc(r * 0.7, -r * 0.6, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  text(ctx, s.name, sx, sy + r + 16, '600 11px "Courier New", monospace', '#c8b490', 'center');
}

function drawAnomaly(ctx, s, sx, sy, r, t) {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const rr2 = r * (0.5 + i * 0.35) * (1 + 0.06 * Math.sin(t * 1.2 + i));
    ctx.strokeStyle = `rgba(190,140,255,${0.75 - i * 0.2})`;
    ctx.lineWidth = 2.5 - i * 0.6;
    ctx.beginPath(); ctx.arc(sx, sy, rr2, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#e8d8ff';
  ctx.beginPath(); ctx.arc(sx, sy, 5 + Math.sin(t * 3) * 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(200,160,255,0.8)';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + t * 0.15;
    ctx.save(); ctx.translate(sx + Math.cos(a) * r * 0.8, sy + Math.sin(a) * r * 0.8); ctx.rotate(a);
    ctx.fillRect(-2, -8, 4, 16); ctx.restore();
  }
  ctx.restore();
  text(ctx, s.name, sx, sy + r + 16, '600 11px "Courier New", monospace', '#d8bfff', 'center');
}

function drawComet(ctx, s, sx, sy, r, t) {
  const g = ctx.createLinearGradient(sx, sy, sx - r * 4, sy - r * 1.2);
  g.addColorStop(0, 'rgba(180,230,255,0.85)');
  g.addColorStop(1, 'rgba(180,230,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(sx, sy - 6); ctx.lineTo(sx - r * 4, sy - r * 1.2); ctx.lineTo(sx, sy + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#dff4ff';
  ctx.beginPath(); ctx.arc(sx, sy, r * 0.45, 0, Math.PI * 2); ctx.fill();
  text(ctx, s.name, sx, sy + r + 16, '600 11px "Courier New", monospace', '#bfe9ff', 'center');
}

function drawStation(ctx, s, sx, sy, r, t) {
  ctx.save();
  ctx.strokeStyle = '#ffc46b'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,196,107,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(sx, sy, r * 0.72, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#c8a25e'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + t * 0.05;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * r * 0.72, sy + Math.sin(a) * r * 0.72);
    ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(sx, sy, r * 0.2, 0, Math.PI * 2); ctx.fill();
  const blink = Math.sin(t * 2.4) > 0.2;
  ctx.fillStyle = blink ? '#7dff9a' : '#2a6e42';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(sx + Math.cos(a) * r, sy + Math.sin(a) * r, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  text(ctx, s.name, sx, sy + r + 18, '700 12px "Courier New", monospace', '#ffd98a', 'center');
  text(ctx, 'Free port & shipyard · 354 km', sx, sy + r + 33, '11px "Courier New", monospace', '#9ab0cc', 'center');
}

function drawSignal(ctx, s, sx, sy, r, t) {
  ctx.save();
  const pulse = 1 + 0.08 * Math.sin(t * 2.2);
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = `rgba(255,220,150,${0.6 - i * 0.13})`;
    ctx.lineWidth = 3 - i * 0.5;
    ctx.beginPath(); ctx.arc(sx, sy, r * (0.4 + i * 0.28) * pulse, 0, Math.PI * 2); ctx.stroke();
  }
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 0.5);
  g.addColorStop(0, 'rgba(255,240,200,0.95)');
  g.addColorStop(0.5, 'rgba(255,200,90,0.5)');
  g.addColorStop(1, 'rgba(255,200,90,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(sx, sy, r * 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.1;
    ctx.save(); ctx.translate(sx + Math.cos(a) * r * 0.85, sy + Math.sin(a) * r * 0.85); ctx.rotate(a);
    ctx.fillRect(-1.5, -10, 3, 20); ctx.restore();
  }
  ctx.restore();
  text(ctx, s.name.toUpperCase(), sx, sy + r + 18, '700 13px "Courier New", monospace', '#ffe9a8', 'center');
  text(ctx, s.charted ? 'resolved — survey it to win' : s.revealed ? 'resolved — survey it to win' : '??? — resolve 12 surveys to reveal', sx, sy + r + 34, '11px "Courier New", monospace', '#9ab0cc', 'center');
}

// ---- the ship: SSV Peregrine, flame + particle trail ----
function drawShip(ctx, S, sx, sy, toScreen) {
  const sh = S.ship;
  // trail (stored in world coords, drawn in screen coords)
  ctx.save();
  for (const p of S.trail) {
    const [tx, ty] = toScreen(p.x, p.y);
    ctx.globalAlpha = Math.max(0, p.life) * 0.7;
    ctx.fillStyle = p.color || '#7ec8ff';
    ctx.beginPath(); ctx.arc(tx, ty, 2.2 * p.life + 0.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(sh.angle);
  const thrusting = S.thrusting;
  // flame
  if (thrusting) {
    const fl = 16 + Math.sin(S.time * 31) * 6 + (S.boost ? 10 : 0);
    const g = ctx.createLinearGradient(-26, 0, -26 - fl, 0);
    g.addColorStop(0, 'rgba(255,220,120,0.95)');
    g.addColorStop(0.5, 'rgba(255,120,40,0.8)');
    g.addColorStop(1, 'rgba(255,60,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-24, -6); ctx.lineTo(-26 - fl, 0); ctx.lineTo(-24, 6); ctx.closePath(); ctx.fill();
  }
  // hull: long survey vessel, 60 units nose to tail (120 px at zoom 2.0)
  const hg = ctx.createLinearGradient(-30, 0, 30, 0);
  hg.addColorStop(0, '#8a94a8'); hg.addColorStop(0.6, '#d7dee9'); hg.addColorStop(1, '#9fb2c8');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(30, 0); ctx.lineTo(10, -8); ctx.lineTo(-18, -9); ctx.lineTo(-30, -5);
  ctx.lineTo(-30, 5); ctx.lineTo(-18, 9); ctx.lineTo(10, 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,50,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
  // canopy
  ctx.fillStyle = '#7ee7ff';
  ctx.beginPath(); ctx.ellipse(12, 0, 9, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1; ctx.stroke();
  // survey dish + wing stripes
  ctx.fillStyle = '#c8b490';
  ctx.fillRect(-8, -11, 12, 2.5); ctx.fillRect(-8, 8.5, 12, 2.5);
  ctx.fillStyle = '#ff5a4a';
  ctx.beginPath(); ctx.arc(-20, 0, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // name tag
  text(ctx, SHIP_NAME, sx, sy + 44, '600 11px "Courier New", monospace', '#cfe0ff', 'center');
}

// ---- top HUD: 14 figures across two rows ----
function drawHud(ctx, S) {
  ctx.fillStyle = 'rgba(4,8,18,0.88)';
  ctx.fillRect(0, 0, W, TOP_H);
  ctx.fillStyle = 'rgba(120,170,255,0.25)';
  ctx.fillRect(0, TOP_H - 1, W, 1);
  const sh = S.ship, r = S.res;
  let x = 14;
  text(ctx, GAME_TITLE, x, 20, '800 17px "Courier New", monospace', '#ffe9a8');
  text(ctx, SHIP_NAME + ' · ' + EXPANSE_NAME, x, 36, '11px "Courier New", monospace', '#8fa8c8');
  x = 218;
  text(ctx, 'FUEL', x, 16, '600 10px "Courier New", monospace', '#8fa8c8');
  bar(ctx, x, 20, 120, sh.fuel / 100, sh.fuel < 25 ? '#ff5a4a' : '#4fc3ff');
  text(ctx, String(Math.round(sh.fuel)), x + 126, 28, '700 14px "Courier New", monospace', '#e8f0ff');
  x = 392;
  text(ctx, 'HULL', x, 16, '600 10px "Courier New", monospace', '#8fa8c8');
  bar(ctx, x, 20, 120, sh.hull / 100, sh.hull < 30 ? '#ff5a4a' : '#58d68a');
  text(ctx, String(Math.round(sh.hull)), x + 126, 28, '700 14px "Courier New", monospace', '#e8f0ff');
  x = 566;
  text(ctx, 'ENERGY', x, 16, '600 10px "Courier New", monospace', '#8fa8c8');
  bar(ctx, x, 20, 100, sh.energy / 100, '#c98cff');
  text(ctx, String(Math.round(sh.energy)), x + 106, 28, '700 14px "Courier New", monospace', '#e8f0ff');
  x = 730;
  chip(ctx, x, 14, 'CREDITS', fmt(r.credits), '#ffd98a');
  x = 830;
  chip(ctx, x, 14, 'SCIENCE', fmt(r.science), '#7ee7ff');
  x = 930;
  chip(ctx, x, 14, 'SAMPLES', String(r.samples), '#ffb08a');
  x = 1020;
  chip(ctx, x, 14, 'CODEX', `${r.codex}/14`, '#c98cff');
  x = 1110;
  text(ctx, clockStr(S.sol, S.clockMin), 1268, 20, '700 15px "Courier New", monospace', '#ffe9a8', 'right');
  text(ctx, `Day ${S.sol} · ${CONFIG.missionSols - S.sol} left`, 1268, 36, '11px "Courier New", monospace', '#8fa8c8', 'right');
  // row 2
  const row2 = [
    ['RELICS', `${r.relics}/4`, '#ffd98a'],
    ['CHARTED', `${S.charted}/${S.sites.length}`, '#7ee7ff'],
    ['SITES', S.surveys >= CONFIG.winSurveys ? 'RESOLVED ✓' : `${S.surveys}/${CONFIG.winSurveys} to resolve`, '#58d68a'],
    ['SCORE', fmt(S.score), '#ffffff'],
    ['CARGO', `${r.cargoUsed}/${CONFIG.cargoMax}`, '#ffb08a'],
    ['OBJECTIVES', `${S.objectivesDone}/9`, '#c98cff'],
    ['SPEED', `${Math.round(Math.hypot(sh.vx, sh.vy))} u/s`, '#8fa8c8'],
  ];
  let rx = 218;
  for (const [label, value, color] of row2) {
    ctx.font = '600 10px "Courier New", monospace';
    const lw = ctx.measureText(label).width;
    ctx.font = '700 12px "Courier New", monospace';
    const vw = ctx.measureText(value).width;
    text(ctx, label, rx, 50, '600 10px "Courier New", monospace', '#8fa8c8');
    text(ctx, value, rx + lw + 8, 50, '700 12px "Courier New", monospace', color);
    rx += lw + vw + 44;
  }
}

// ---- left column: chapter, contracts, crew, planet detail card ----
function drawLeftPanels(ctx, S) {
  let y = 70;
  // Chapter
  panel(ctx, LEFT_X, y, LEFT_W, 148);
  text(ctx, CHAPTER.number, LEFT_X + 12, y + 20, '700 12px "Courier New", monospace', '#ffe9a8');
  text(ctx, 'Recover the relics (' + S.res.relics + '/4) —', LEFT_X + 12, y + 42, '700 13px "Courier New", monospace', '#ffffff');
  text(ctx, 'next: Cantor Shard.', LEFT_X + 12, y + 60, '700 13px "Courier New", monospace', '#ffffff');
  text(ctx, 'Chart worlds, answer events, and mind the fuel gauge.', LEFT_X + 12, y + 78, '11px "Courier New", monospace', '#b8c8e0');
  text(ctx, 'Deeper sites pay richer science.', LEFT_X + 12, y + 94, '11px "Courier New", monospace', '#b8c8e0');
  ctx.fillStyle = 'rgba(255,217,138,0.12)';
  rr(ctx, LEFT_X + 12, y + 104, LEFT_W - 24, 34, 6); ctx.fill();
  text(ctx, '◉ ' + CHAPTER.route, LEFT_X + 20, y + 118, '600 11px "Courier New", monospace', '#ffd98a');
  text(ctx, '2,140 km · ≈96 fuel — refuel first', LEFT_X + 20, y + 132, '11px "Courier New", monospace', '#ffb08a');
  y += 158;
  // Station contracts
  panel(ctx, LEFT_X, y, LEFT_W, 118);
  text(ctx, '⚓ STATION CONTRACTS', LEFT_X + 12, y + 20, '700 12px "Courier New", monospace', '#7ee7ff');
  S.contracts.forEach((c, i) => {
    const cy = y + 42 + i * 24;
    text(ctx, (c.done ? '✓ ' : '▸ ') + c.text, LEFT_X + 12, cy, '12px "Courier New", monospace', c.done ? '#58d68a' : '#e8f0ff');
    text(ctx, c.reward, LEFT_X + LEFT_W - 12, cy, '700 12px "Courier New", monospace', c.done ? '#58d68a' : '#ffd98a', 'right');
  });
  y += 128;
  // Crew
  panel(ctx, LEFT_X, y, LEFT_W, 104);
  text(ctx, '👥 CREW OF THE PEREGRINE', LEFT_X + 12, y + 20, '700 12px "Courier New", monospace', '#7ee7ff');
  S.crew.forEach((c, i) => {
    const cy = y + 42 + i * 24;
    text(ctx, c.name + ' ' + c.role + ' — ' + c.trait, LEFT_X + 12, cy, '12px "Courier New", monospace', '#e8f0ff');
    text(ctx, '●'.repeat(c.dots) + '○'.repeat(3 - c.dots), LEFT_X + LEFT_W - 12, cy, '11px "Courier New", monospace', '#8fa8c8', 'right');
  });
  y += 114;
  // Planet detail card
  const s = S.selected || S.nearestSite;
  panel(ctx, LEFT_X, y, LEFT_W, 190);
  text(ctx, '◆ PLANET DETAIL', LEFT_X + 12, y + 20, '700 12px "Courier New", monospace', '#7ee7ff');
  if (s) {
    text(ctx, s.name, LEFT_X + 12, y + 44, '800 16px "Courier New", monospace', '#ffffff');
    const cls = PLANET_CLASSES[s.cls];
    const rows = [
      ['Type', cls ? cls.label : s.kind],
      ['Tier', 'Tier ' + (s.tier || 1)],
      ['Distance', fmt(kmBetween(S.ship, s)) + ' km'],
      ['Fuel cost', '≈' + Math.max(4, Math.round(kmBetween(S.ship, s) / 22)) + ' fuel'],
      ['Hazard', s.hazard || '—'],
      ['Status', s.kind === 'signal' ? (s.revealed ? 'Resolved' : 'Hidden') : s.charted ? 'CHARTED ✓' : s.revealed ? 'Revealed' : 'Uncharted'],
      ['Yields', `+${s.yields[0]} samples · +${s.yields[1]} science`],
      ['Contract', s.charted ? '—' : '+14 cr on chart'],
      ['Gravity', (0.4 + (hash2(s.seed, 1, 2) * 1.4)).toFixed(2) + ' g'],
    ];
    rows.forEach((row, i) => {
      const ry = y + 66 + i * 13.5;
      text(ctx, row[0], LEFT_X + 12, ry, '11px "Courier New", monospace', '#8fa8c8');
      text(ctx, row[1], LEFT_X + LEFT_W - 12, ry, '700 11px "Courier New", monospace', '#e8f0ff', 'right');
    });
  } else {
    text(ctx, 'Fly near a world to read it.', LEFT_X + 12, y + 44, '12px "Courier New", monospace', '#b8c8e0');
  }
}

// ---- right column: discovery log, priced cargo, star chart, charter ----
function drawRightPanels(ctx, S) {
  let y = 70;
  // Discovery log
  panel(ctx, RIGHT_X, y, RIGHT_W, 196);
  text(ctx, '◆ DISCOVERY LOG', RIGHT_X + 12, y + 20, '700 12px "Courier New", monospace', '#ffd98a');
  text(ctx, `${S.charted} of ${S.sites.length} worlds charted`, RIGHT_X + 12, y + 36, '11px "Courier New", monospace', '#8fa8c8');
  const entries = S.log.slice(-5);
  entries.forEach((e, i) => {
    const ey = y + 56 + i * 28;
    text(ctx, `[${e.t}]`, RIGHT_X + 12, ey, '600 10px "Courier New", monospace', '#8fa8c8');
    wrapText(ctx, e.text, RIGHT_X + 52, ey, RIGHT_W - 64, 11, '#e8f0ff', 2);
  });
  y += 206;
  // Priced cargo hold
  panel(ctx, RIGHT_X, y, RIGHT_W, 104);
  text(ctx, 'CARGO HOLD', RIGHT_X + 12, y + 20, '700 12px "Courier New", monospace', '#ffd98a');
  S.cargo.forEach((item, i) => {
    const iy = y + 42 + i * 20;
    text(ctx, item.name, RIGHT_X + 12, iy, '12px "Courier New", monospace', '#e8f0ff');
    text(ctx, `${item.units} u · ${item.value} cr`, RIGHT_X + RIGHT_W - 12, iy, '700 12px "Courier New", monospace', '#ffd98a', 'right');
  });
  text(ctx, `Hold ${S.res.cargoUsed}/${CONFIG.cargoMax} · sell at ${STATION_NAME}`, RIGHT_X + 12, y + 42 + S.cargo.length * 20 + 6, '11px "Courier New", monospace', '#8fa8c8');
  y += 114;
  // Star chart minimap
  const mh = 168;
  panel(ctx, RIGHT_X, y, RIGHT_W, mh);
  text(ctx, 'STAR CHART · M full chart · C codex', RIGHT_X + 12, y + 20, '700 12px "Courier New", monospace', '#7ee7ff');
  drawMinimap(ctx, S, RIGHT_X + 12, y + 30, RIGHT_W - 24, mh - 56);
  text(ctx, '● world  ● station  ◆ ruin  ✦ gate  ○ you', RIGHT_X + 12, y + mh - 8, '10px "Courier New", monospace', '#8fa8c8');
  y += mh + 10;
  // Charter
  panel(ctx, RIGHT_X, y, RIGHT_W, 64);
  text(ctx, 'CHARTER', RIGHT_X + 12, y + 20, '700 12px "Courier New", monospace', '#7ee7ff');
  wrapText(ctx, CHARTER_TEXT, RIGHT_X + 12, y + 38, RIGHT_W - 24, 11, '#e8f0ff', 2);
}

function wrapText(ctx, s, x, y, maxW, size, color, maxLines) {
  ctx.font = size + 'px "Courier New", monospace';
  const words = s.split(' ');
  let line = '', ly = y, lines = 0;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillStyle = color; ctx.fillText(line, x, ly);
      line = w; ly += size + 3; lines++;
      if (lines >= maxLines - 1) break;
    } else line = test;
  }
  if (lines < maxLines) { ctx.fillStyle = color; ctx.fillText(line, x, ly); }
}

// ---- minimap: sector chart with coloured dots + route ----
function drawMinimap(ctx, S, x, y, w, h) {
  ctx.fillStyle = 'rgba(2,6,16,0.9)';
  rr(ctx, x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(120,170,255,0.25)'; ctx.stroke();
  // faint sector grid
  ctx.strokeStyle = 'rgba(120,170,255,0.08)'; ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(x + (w * i) / 6, y + 4); ctx.lineTo(x + (w * i) / 6, y + h - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 4, y + (h * i) / 6); ctx.lineTo(x + w - 4, y + (h * i) / 6); ctx.stroke();
  }
  const sx = (wx) => x + 6 + (wx / CONFIG.worldW) * (w - 12);
  const sy = (wy) => y + 6 + (wy / CONFIG.worldH) * (h - 12);
  // route to autopilot target
  if (S.autopilot && S.autopilot.target) {
    ctx.strokeStyle = '#ffd98a'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx(S.ship.x), sy(S.ship.y));
    ctx.lineTo(sx(S.autopilot.target.x), sy(S.autopilot.target.y));
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const s of S.sites) {
    if (!s.revealed && !s.charted) {
      ctx.fillStyle = 'rgba(140,160,200,0.5)';
      ctx.fillRect(sx(s.x) - 1, sy(s.y) - 1, 2, 2);
      continue;
    }
    const col = s.kind === 'station' ? '#ffd98a' : s.kind === 'signal' ? '#ffe9a8'
      : s.kind === 'derelict' ? '#c8b490' : s.kind === 'anomaly' ? '#c98cff'
      : s.kind === 'comet' ? '#bfe9ff' : (PLANET_CLASSES[s.cls] ? PLANET_CLASSES[s.cls].tint : '#fff');
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), s.charted ? 4 : 3, 0, Math.PI * 2); ctx.fill();
    if (s.charted) { ctx.strokeStyle = '#58d68a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), 6, 0, Math.PI * 2); ctx.stroke(); }
  }
  // ship
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(sx(S.ship.x), sy(S.ship.y), 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sx(S.ship.x), sy(S.ship.y), 6.5, 0, Math.PI * 2); ctx.stroke();
}

// ---- banners, caption, footer, survey status ----
function drawBanners(ctx, S) {
  // event banner (live, always during play)
  if (S.phase === 'play' && S.event && S.time < S.event.until) {
    const bw = 560;
    ctx.fillStyle = 'rgba(90,40,10,0.9)';
    rr(ctx, W / 2 - bw / 2, 66, bw, 30, 15); ctx.fill();
    ctx.strokeStyle = 'rgba(255,180,90,0.6)'; ctx.stroke();
    text(ctx, '⚠ ' + S.event.text, W / 2, 86, '700 13px "Courier New", monospace', '#ffd9a8', 'center');
  }
  // giant discovery banner (32px: stays inside the centre gap, off the panels)
  if (S.banner && S.time < S.banner.until) {
    const a = Math.min(1, (S.banner.until - S.time) / 1.2);
    ctx.globalAlpha = Math.min(1, a * 2);
    text(ctx, S.banner.title, W / 2, 330, '800 32px "Courier New", monospace', '#ffe9a8', 'center');
    text(ctx, S.banner.sub, W / 2, 358, '700 15px "Courier New", monospace', '#ffffff', 'center');
    ctx.globalAlpha = 1;
  }
  // narration banner
  if (S.narration && S.time < S.narration.until) {
    const bw = 620;
    ctx.fillStyle = 'rgba(8,14,28,0.85)';
    rr(ctx, W / 2 - bw / 2, 700, bw, 34, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(120,170,255,0.3)'; ctx.stroke();
    text(ctx, S.narration.text, W / 2, 722, 'italic 13px "Courier New", monospace', '#d8e4ff', 'center');
  }
  // flavour caption bar
  const cap = S.selected ? (FLAVOUR_CAPTIONS[S.selected.name] || FLAVOUR_CAPTIONS.default) : FLAVOUR_CAPTIONS.default;
  if (S.phase === 'play') {
    ctx.fillStyle = 'rgba(8,14,28,0.8)';
    rr(ctx, W / 2 - 330, 736, 660, 26, 13); ctx.fill();
    text(ctx, cap, W / 2, 754, '12px "Courier New", monospace', '#b8c8e0', 'center');
  }
  // footer controls
  ctx.fillStyle = 'rgba(4,8,18,0.9)';
  ctx.fillRect(0, FOOT_Y, W, H - FOOT_Y);
  text(ctx, 'W thrust  A/D turn / drive  S brake  Shift boost  E scan  F land · dock · board  hold mouse fly to cursor  click waypoint  wheel zoom  M chart  C codex  H help  N sound', W / 2, 790, '11px "Courier New", monospace', '#8fa8c8', 'center');
  // survey status, bottom-left
  if (S.phase === 'play') {
    panel(ctx, LEFT_X, 664, LEFT_W, 52);
    if (S.survey) {
      text(ctx, `SURVEYING ${S.survey.site.name.toUpperCase()} — ${Math.round(S.survey.progress * 100)}%`, LEFT_X + 12, 684, '700 12px "Courier New", monospace', '#7ee7ff');
      bar(ctx, LEFT_X + 12, 692, LEFT_W - 24, S.survey.progress, '#7ee7ff');
    } else if (S.scanPulse) {
      text(ctx, 'SCANNING… hold position', LEFT_X + 12, 684, '700 12px "Courier New", monospace', '#7ee7ff');
      bar(ctx, LEFT_X + 12, 692, LEFT_W - 24, 1 - S.scanPulse.alpha, '#7ee7ff');
    } else {
      text(ctx, 'SURVEY', LEFT_X + 12, 684, '700 12px "Courier New", monospace', '#8fa8c8');
      text(ctx, 'Hold E near a world', LEFT_X + 12, 702, '11px "Courier New", monospace', '#b8c8e0');
    }
  }
}

// ---- full sector chart overlay (M) ----
function drawChartOverlay(ctx, S) {
  ctx.fillStyle = 'rgba(3,6,14,0.94)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'SECTOR CHART — THE ARGENT REACH', W / 2, 90, '800 26px "Courier New", monospace', '#ffe9a8', 'center');
  text(ctx, `${S.charted}/${S.sites.length} charted · ${S.surveys} surveys · ${S.res.relics}/4 relics · press M to return`, W / 2, 116, '13px "Courier New", monospace', '#b8c8e0', 'center');
  drawMinimap(ctx, S, 180, 150, 920, 480);
  // legend
  const legend = [
    ['#58d68a', 'charted'], ['#7ec8ff', 'revealed'], ['#8fa8c8', 'uncharted'],
    ['#ffd98a', 'station'], ['#c8b490', 'derelict'], ['#c98cff', 'anomaly'], ['#ffe9a8', 'the Cantor'],
  ];
  let lx = 180;
  legend.forEach(([c, label]) => {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(lx + 6, 652, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, label, lx + 16, 656, '12px "Courier New", monospace', '#e8f0ff');
    lx += 16 + ctx.measureText(label).width + 34;
  });
  // site list: four columns of six, charted state shown
  S.sites.forEach((s, i) => {
    const col = Math.floor(i / 6);
    const row = i % 6;
    const x = 180 + col * 235;
    const y = 690 + row * 13;
    text(ctx, s.charted ? '✓ ' : '· ', x, y, '11px "Courier New", monospace', s.charted ? '#58d68a' : '#8fa8c8');
    text(ctx, s.name, x + 16, y, '11px "Courier New", monospace', s.charted ? '#e8f0ff' : '#9ab0cc');
  });
}

// ---- dock overlay: refuel / repair / sell / upgrade ----
function drawDockOverlay(ctx, S) {
  const sh = S.ship, r = S.res;
  ctx.fillStyle = 'rgba(3,6,14,0.78)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 260, y = 170, w = 520, h = 380;
  panel(ctx, x, y, w, h, 'rgba(10,18,36,0.95)');
  text(ctx, '⚓ DOCKED — ARGENT ANCHORAGE', x + 24, y + 36, '800 18px "Courier New", monospace', '#ffd98a');
  text(ctx, 'Free port & shipyard · fuel, repairs, upgrades · sell your samples', x + 24, y + 58, '12px "Courier New", monospace', '#b8c8e0');
  const rows = [
    ['1', 'Refuel to full', '25 cr', r.credits >= 25 && sh.fuel < 100],
    ['2', 'Repair hull to full', '20 cr', r.credits >= 20 && sh.hull < 100],
    ['3', `Sell ${r.samples} samples`, `+${r.samples * 6} cr`, r.samples > 0],
    ['4', 'Fit an upgrade (engine / scanner / plating)', '40 cr + 2 codex', r.credits >= 40 && r.codex >= 2],
  ];
  rows.forEach((row, i) => {
    const ry = y + 96 + i * 52;
    ctx.fillStyle = row[3] ? 'rgba(88,214,138,0.10)' : 'rgba(255,255,255,0.04)';
    rr(ctx, x + 16, ry - 22, w - 32, 40, 6); ctx.fill();
    text(ctx, `[${row[0]}]`, x + 28, ry + 4, '700 14px "Courier New", monospace', row[3] ? '#58d68a' : '#8fa8c8');
    text(ctx, row[1], x + 64, ry + 4, '13px "Courier New", monospace', '#e8f0ff');
    text(ctx, row[2], x + w - 28, ry + 4, '700 13px "Courier New", monospace', row[3] ? '#ffd98a' : '#8fa8c8', 'right');
  });
  text(ctx, `Your purse: ${r.credits} cr · ${r.samples} samples · codex ${r.codex}/14`, x + 24, y + 96 + 4 * 52 + 18, '12px "Courier New", monospace', '#b8c8e0');
  text(ctx, `Upgrades fitted: engine Mk${S.upgrades.engine + 1} · scanner Mk${S.upgrades.scanner + 1} · plating Mk${S.upgrades.plating + 1}`, x + 24, y + 96 + 4 * 52 + 40, '12px "Courier New", monospace', '#b8c8e0');
  if (S.dockMsg) text(ctx, S.dockMsg, x + 24, y + 96 + 4 * 52 + 66, '700 13px "Courier New", monospace', '#7ee7ff');
  text(ctx, 'Press F or Esc to undock', x + w / 2, y + h - 18, '700 13px "Courier New", monospace', '#ffe9a8', 'center');
}

// ---- title / won / lost screens ----
function drawTitle(ctx, S) {
  ctx.fillStyle = 'rgba(3,6,14,0.72)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'MAKE.FUN PRESENTS · A SURVEY EXPEDITION', W / 2, 190, '600 13px "Courier New", monospace', '#8fa8c8', 'center');
  text(ctx, GAME_TITLE, W / 2, 260, '800 64px "Courier New", monospace', '#ffe9a8', 'center');
  text(ctx, GAME_SUBTITLE, W / 2, 296, 'italic 17px "Courier New", monospace', '#d8e4ff', 'center');
  text(ctx, 'Pilot the survey ship Peregrine. Scan planets, harvest what they hold,', W / 2, 350, '14px "Courier New", monospace', '#e8f0ff', 'center');
  text(ctx, 'mind your fuel, dodge the asteroid field — and answer the Cantor.', W / 2, 372, '14px "Courier New", monospace', '#e8f0ff', 'center');
  text(ctx, 'Goal: chart 24 worlds, recover 4 relics, resolve the Cantor — then survey it.', W / 2, 410, '700 14px "Courier New", monospace', '#ffd98a', 'center');
  // launch button
  ctx.fillStyle = '#ffd98a';
  rr(ctx, W / 2 - 130, 450, 260, 48, 8); ctx.fill();
  text(ctx, '▶  LAUNCH EXPEDITION', W / 2, 480, '800 16px "Courier New", monospace', '#1a1206', 'center');
  text(ctx, 'W / ↑ thrust · A / D steer · S brake · E scan / survey · F dock · Click map to autopilot · M mute', W / 2, 540, '12px "Courier New", monospace', '#8fa8c8', 'center');
  text(ctx, 'Fuel is life: dock at Argent Anchorage or a fuel cache to refuel.', W / 2, 562, '12px "Courier New", monospace', '#8fa8c8', 'center');
  text(ctx, 'Click or press Enter to launch', W / 2, 610, '700 15px "Courier New", monospace', '#ffe9a8', 'center');
}

function drawEnd(ctx, S, won) {
  ctx.fillStyle = won ? 'rgba(6,20,10,0.82)' : 'rgba(20,6,6,0.82)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, won ? 'THE CANTOR ANSWERS' : 'EXPEDITION LOST', W / 2, 220, '800 44px "Courier New", monospace', won ? '#a8ffbe' : '#ff9a8a', 'center');
  text(ctx, won
    ? 'The Cantor sings your name back — in primes, in light, in charted worlds.'
    : S.loseReason || 'The Reach keeps its silence.', W / 2, 260, 'italic 16px "Courier New", monospace', '#e8f0ff', 'center');
  const rows = [
    ['Worlds charted', `${S.charted} / ${S.sites.length}`],
    ['Surveys completed', String(S.surveys)],
    ['Relics recovered', `${S.res.relics} / 4`],
    ['Science banked', fmt(S.res.science)],
    ['Credits earned', fmt(S.res.credits)],
    ['Sols used', `${S.sol} / ${CONFIG.missionSols}`],
    ['FINAL SCORE', fmt(S.score)],
  ];
  rows.forEach((row, i) => {
    const y = 320 + i * 34;
    text(ctx, row[0], W / 2 - 180, y, '13px "Courier New", monospace', '#b8c8e0');
    text(ctx, row[1], W / 2 + 180, y, '700 14px "Courier New", monospace', '#ffffff', 'right');
  });
  text(ctx, 'Press R to fly again', W / 2, 600, '700 15px "Courier New", monospace', '#ffe9a8', 'center');
}

// ---- main draw ----
export function drawGame(ctx, S) {
  const cam = S.cam;
  const toScreen = (wx, wy) => [
    (wx - cam.x) * cam.zoom + W / 2,
    (wy - cam.y) * cam.zoom + H / 2,
  ];
  drawBackground(ctx, S);
  // fuel caches
  for (const c of S.caches) {
    if (c.taken) continue;
    const [sx, sy] = toScreen(c.x, c.y);
    if (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60) continue;
    ctx.strokeStyle = '#7ee7ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, sy, 18, 0, Math.PI * 2); ctx.stroke();
    text(ctx, 'FUEL', sx, sy + 4, '700 9px "Courier New", monospace', '#7ee7ff', 'center');
  }
  // asteroids
  for (const a of S.asteroids) {
    const [sx, sy] = toScreen(a.x, a.y);
    const r = a.r * cam.zoom;
    if (sx < -r - 20 || sx > W + r + 20 || sy < -r - 20 || sy > H + 20) continue;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(a.rot);
    ctx.fillStyle = a.shade;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const rr2 = r * (0.75 + hash2(a.x | 0, i, 9) * 0.4);
      const px = Math.cos(ang) * rr2, py = Math.sin(ang) * rr2;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  }
  // sites (planets, derelicts, anomalies, comet, station, signal)
  for (const s of S.sites) {
    const [sx, sy] = toScreen(s.x, s.y);
    const r = s.r * cam.zoom;
    if (sx < -r * 2.2 - 80 || sx > W + r * 2.2 + 80 || sy < -r * 2.2 - 80 || sy > H + r * 2.2 + 80) continue;
    if (s.kind === 'planet') {
      drawPlanet(ctx, s, sx, sy, r, S.time);
      text(ctx, s.name, sx, sy + r + 16, '600 11px "Courier New", monospace', s.charted ? '#58d68a' : '#c8d4e8', 'center');
      if (s.charted) {
        ctx.strokeStyle = 'rgba(88,214,138,0.7)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(sx, sy, r + 8, 0, Math.PI * 2); ctx.stroke();
      } else if (s.revealed) {
        ctx.strokeStyle = 'rgba(255,217,138,0.55)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(sx, sy, r + 8, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      }
    } else if (s.kind === 'derelict') drawDerelict(ctx, s, sx, sy, r, S.time);
    else if (s.kind === 'anomaly') drawAnomaly(ctx, s, sx, sy, r, S.time);
    else if (s.kind === 'comet') drawComet(ctx, s, sx, sy, r, S.time);
    else if (s.kind === 'station') drawStation(ctx, s, sx, sy, r, S.time);
    else if (s.kind === 'signal') {
      if (s.revealed) drawSignal(ctx, s, sx, sy, r, S.time);
      else {
        ctx.strokeStyle = 'rgba(255,233,168,0.35)'; ctx.setLineDash([3, 6]); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        text(ctx, '???', sx, sy + 4, '700 12px "Courier New", monospace', '#ffe9a8', 'center');
      }
    }
    // survey orbit ring + progress arc, at the ship's actual orbit distance
    if (S.survey && S.survey.site === s) {
      const orbitR = Math.hypot(S.ship.x - s.x, S.ship.y - s.y) * cam.zoom;
      ctx.strokeStyle = '#7ee7ff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx, sy, orbitR, -Math.PI / 2, -Math.PI / 2 + S.survey.progress * Math.PI * 2); ctx.stroke();
    }
  }
  // scan pulse (stored in world coords)
  if (S.scanPulse) {
    const [px, py] = toScreen(S.scanPulse.x, S.scanPulse.y);
    ctx.strokeStyle = `rgba(126,231,255,${S.scanPulse.alpha})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(px, py, S.scanPulse.r * cam.zoom, 0, Math.PI * 2); ctx.stroke();
  }
  // ship
  const [shx, shy] = toScreen(S.ship.x, S.ship.y);
  drawShip(ctx, S, shx, shy, toScreen);
  // autopilot route line
  if (S.autopilot && S.autopilot.target && S.phase === 'play') {
    const [tx, ty] = toScreen(S.autopilot.target.x, S.autopilot.target.y);
    ctx.strokeStyle = 'rgba(255,217,138,0.6)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(shx, shy); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(tx, ty, 4, 0, Math.PI * 2); ctx.fill();
  }
  if (S.phase === 'play' || S.phase === 'chart') {
    drawHud(ctx, S);
    drawLeftPanels(ctx, S);
    drawRightPanels(ctx, S);
    drawBanners(ctx, S);
    if (S.docked) drawDockOverlay(ctx, S);
    if (S.phase === 'chart') drawChartOverlay(ctx, S);
  }
  if (S.phase === 'title') drawTitle(ctx, S);
  if (S.phase === 'won') drawEnd(ctx, S, true);
  if (S.phase === 'lost') drawEnd(ctx, S, false);
  // stranded warning
  if (S.stranded != null && S.phase === 'play') {
    text(ctx, `STRANDED — fuel empty · rescue in ${Math.ceil(S.stranded)}s`, W / 2, 120, '800 18px "Courier New", monospace', '#ff5a4a', 'center');
  }
}

