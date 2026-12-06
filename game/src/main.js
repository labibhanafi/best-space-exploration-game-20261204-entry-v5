// ARGENT SURVEY — game state, loop and rules.
// Fly the SSV Peregrine through the Argent Reach: scan, survey, dock, trade,
// recover 4 relics, resolve the Cantor, survey it to win. The autopilot plays
// itself when you leave the controls alone.

import { CONFIG, PLANETS, DERELICTS, ANOMALIES, COMET, STATION_NAME, SIGNAL_NAME, GAME_TITLE, CREW, CONTRACTS, CHAPTER, EVENT_TEXT, CHARTER_TEXT, CARGO_ITEMS, LOG_STARTER } from './config.js';
import { generateExpanse, kmBetween } from './world.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const sound = createSound();

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

export function newGame(seed) {
  const exp = generateExpanse(seed);
  const S = {
    phase: 'title',
    time: 0,
    sol: 1,
    clockMin: 8 * 60 + 12,
    score: 0,
    ship: { x: 620, y: 1750, vx: 0, vy: 0, angle: 0, hull: 100, fuel: 100, energy: 100 },
    res: { credits: 40, science: 0, samples: 0, codex: 0, relics: 0, cargoUsed: 0 },
    cargo: CARGO_ITEMS.map((c) => ({ ...c })),
    sites: exp.sites,
    asteroids: exp.asteroids,
    caches: exp.caches,
    clouds: exp.clouds,
    stars: exp.stars,
    station: exp.station,
    signal: exp.signal,
    log: [],
    banner: null,
    narration: null,
    event: { text: EVENT_TEXT, until: 1e9 },
    contracts: CONTRACTS.map((c) => ({ ...c, done: false, progress: 0 })),
    crew: CREW.map((c) => ({ ...c })),
    charted: 0,
    surveys: 0,
    species: 0,
    farCharted: 0,
    objectivesDone: 0,
    objectives: {
      chart5: false, chart12: false, relic1: false, relic4: false,
      species2: false, farSite: false, dockOnce: false, anomaly: false, cantor: false,
    },
    survey: null,
    scanPulse: null,
    scanCooldown: 0,
    lastAutoScan: -10,
    autopilot: null,
    lastInputAt: -10,
    docked: false,
    selected: null,
    nearestSite: null,
    cam: { x: 620, y: 1750, zoom: 1 },
    trail: [],
    particles: [],
    upgrades: { engine: 0, scanner: 0, plating: 0 },
    stranded: null,
    invulnUntil: 0,
    thrusting: false,
    boost: false,
    loseReason: '',
    dockMsg: '',
    shotMode: false,
  };
  S.res.cargoUsed = S.cargo.reduce((a, c) => a + c.units, 0);
  return S;
}

let S = newGame(CONFIG.seed);

function clockStamp() {
  const hh = String(Math.floor(S.clockMin / 60)).padStart(2, '0');
  const mm = String(Math.floor(S.clockMin % 60)).padStart(2, '0');
  return `${hh}:${mm}`;
}

function addLog(text) {
  S.log.push({ t: clockStamp(), text });
  if (S.log.length > 40) S.log.shift();
  const status = document.getElementById('status');
  if (status) status.textContent = text;
}

function addScore(n) { S.score += n; }

function showBanner(title, sub, seconds) {
  S.banner = { title, sub, until: S.time + seconds };
}
function showNarration(text, seconds) {
  S.narration = { text, until: S.time + seconds };
}

function checkObjectives() {
  const o = S.objectives;
  const set = (key) => { if (!o[key]) { o[key] = true; S.objectivesDone++; addScore(150); } };
  if (S.charted >= 5) set('chart5');
  if (S.charted >= 12) set('chart12');
  if (S.res.relics >= 1) set('relic1');
  if (S.res.relics >= 4) set('relic4');
  if (S.species >= 2) set('species2');
  if (S.farCharted >= 1) set('farSite');
  if (S.surveys >= 12 && !S.signal.revealed) {
    S.signal.revealed = true;
    showBanner('DEEP SIGNAL RESOLVED', 'THE CANTOR — 4,120 km · survey it to win', 6);
    addLog('Deep signal resolved: the Cantor. It sings in primes.');
    sound.chart();
  }
}

function checkContracts() {
  for (const c of S.contracts) {
    if (c.done) continue;
    if (c.kind === 'survey' && S.charted >= c.need) {
      c.done = true; S.res.credits += 45;
      addLog('Contract complete: survey 3 new sites — +45 cr.');
    } else if (c.kind === 'species' && S.species >= c.need) {
      c.done = true; S.res.science += 60;
      addLog('Contract complete: catalogue 2 living species — +60 science.');
    } else if (c.kind === 'far' && S.farCharted >= c.need) {
      c.done = true; S.res.credits += 70;
      addLog('Contract complete: chart a site beyond 2,600 km — +70 cr.');
    }
  }
}

function surveyComplete(site) {
  site.charted = true;
  site.surveyed = true;
  S.charted++;
  S.surveys++;
  const [samples, science, credits, relicP] = site.yields;
  S.res.samples += samples;
  S.res.science += science;
  S.res.credits += credits;
  S.res.codex = Math.min(14, S.res.codex + 1);
  S.res.cargoUsed = Math.min(CONFIG.cargoMax, S.res.cargoUsed + samples);
  addScore(100 + science * 2 + credits);
  if (site.kind === 'planet' && (site.cls === 'ocean' || site.cls === 'verdant')) S.species++;
  if (kmBetween(S.station, site) > 2600) S.farCharted++;
  let relic = false;
  if (site.kind === 'signal') {
    if (S.res.relics < 4) S.res.relics++;
    relic = true;
  } else if (site.yields[3] > 0 && S.surveys % 3 === 0 && S.res.relics < 4) {
    // Deterministic relic cadence: every third survey of a relic-bearing site.
    S.res.relics++;
    relic = true;
  }
  const kindWord = site.kind === 'planet' ? 'world' : site.kind === 'derelict' ? 'wreck' : site.kind === 'anomaly' ? 'anomaly' : site.kind;
  addLog(`Charted ${site.name}, ${kindWord}. +${science} science${relic ? ' · RELIC RECOVERED' : ''}.`);
  showBanner(`DISCOVERY — ${site.name.toUpperCase()} CHARTED`, `+${science} science · +${credits} cr · ${site.flavour}`, 4.5);
  showNarration(`"${site.flavour}"`, 6);
  sound.chart();
  checkObjectives();
  checkContracts();
}

// ---- per-frame update ----
function nearestUncharted(from, onlyRevealed) {
  let best = null, bd = Infinity;
  for (const s of S.sites) {
    if (s.charted || s.kind === 'station') continue;
    if (s.kind === 'signal' && !s.revealed) continue;
    if (onlyRevealed && !s.revealed) continue;
    const d = Math.hypot(s.x - from.x, s.y - from.y);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}

function steerToward(tx, ty, dt, thrustScale, maxSpeed) {
  const sh = S.ship;
  const dx = tx - sh.x, dy = ty - sh.y;
  const want = Math.atan2(dy, dx);
  let diff = want - sh.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = Math.max(-CONFIG.turnRate * dt, Math.min(CONFIG.turnRate * dt, diff));
  sh.angle += turn;
  // avoid asteroids ahead: veer hard off rocks within 240u, coast inside 150u
  let rockNear = false;
  for (const a of S.asteroids) {
    const d = Math.hypot(a.x - sh.x, a.y - sh.y);
    if (d < 240) {
      const away = Math.atan2(sh.y - a.y, sh.x - a.x);
      let ad = away - sh.angle;
      while (ad > Math.PI) ad -= Math.PI * 2;
      while (ad < -Math.PI) ad += Math.PI * 2;
      sh.angle += Math.max(-CONFIG.turnRate * dt * 2, Math.min(CONFIG.turnRate * dt * 2, ad));
      if (d < 150) rockNear = true;
    }
  }
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(sh.vx, sh.vy);
  const cap = maxSpeed || CONFIG.maxSpeed;
  // arrive slow: brake when faster than the remaining distance allows
  const desired = Math.min(cap, dist * 0.9);
  if (speed > desired) {
    sh.vx *= Math.max(0, 1 - 2.2 * dt);
    sh.vy *= Math.max(0, 1 - 2.2 * dt);
    S.thrusting = false;
  } else if (dist > 40 && !rockNear) {
    const th = CONFIG.thrust * (thrustScale || 1);
    sh.vx += Math.cos(sh.angle) * th * dt;
    sh.vy += Math.sin(sh.angle) * th * dt;
    S.thrusting = true;
    if (sh.fuel > 0) sh.fuel = Math.max(0, sh.fuel - CONFIG.fuelPerSecond * dt * 0.35);
  } else {
    S.thrusting = false;
  }
  return dist;
}

function update(dt) {
  if (S.shotMode) return; // staged screenshots stay frozen
  S.time += dt;
  S.clockMin += dt * (24 * 60) / (CONFIG.solSeconds * CONFIG.missionSols) * 30;
  if (S.clockMin >= 24 * 60) {
    S.clockMin -= 24 * 60;
    S.sol++;
    addLog(`Sol ${S.sol} begins. ${S.missionSols - S.sol} sols left on the charter.`);
    if (S.sol > CONFIG.missionSols) return lose('The charter expired. The Reach keeps its silence.');
  }
  const sh = S.ship;
  const keys = input.keys;
  const held = (c) => keys.has(c);

  // ---- title phase ----
  if (S.phase === 'title') {
    if (input.consumePressed('Enter') || input.consumeClick()) launch();
    // gentle drift behind the title
    sh.angle += dt * 0.1;
    S.cam.x = sh.x; S.cam.y = sh.y;
    return;
  }
  if (S.phase === 'won' || S.phase === 'lost') {
    if (input.consumePressed('KeyR')) { S = newGame(CONFIG.seed); }
    return;
  }

  // ---- global keys ----
  if (input.consumePressed('KeyM')) {
    S.phase = S.phase === 'chart' ? 'play' : 'chart';
  }
  if (input.consumePressed('KeyN')) { sound.muted = !sound.muted; }
  if (input.consumePressed('KeyH')) {
    showNarration('W thrust · A/D steer · S brake · E scan/survey · F dock · Click a world to fly there · M chart', 6);
  }
  if (input.consumePressed('Enter') && S.docked) undock();

  const anyKey = keys.size > 0;
  const click = input.consumeClick();
  if (anyKey || click) {
    S.lastInputAt = S.time;
    sound.unlock();
    if (click) handleClick(click);
  }
  if (S.phase === 'chart') { input.endFrame(); return; }

  // ---- docked: keyboard shop ----
  if (S.docked) {
    handleDockKeys();
    input.endFrame();
    return;
  }

  // ---- manual flight ----
  S.thrusting = false;
  S.boost = false;
  if (held('KeyW') || held('ArrowUp')) {
    sh.vx += Math.cos(sh.angle) * CONFIG.thrust * dt;
    sh.vy += Math.sin(sh.angle) * CONFIG.thrust * dt;
    S.thrusting = true;
    if (sh.fuel > 0) sh.fuel = Math.max(0, sh.fuel - CONFIG.fuelPerSecond * dt);
  }
  if (held('KeyA') || held('ArrowLeft')) sh.angle -= CONFIG.turnRate * dt;
  if (held('KeyD') || held('ArrowRight')) sh.angle += CONFIG.turnRate * dt;
  if (held('ShiftLeft') || held('ShiftRight')) {
    S.boost = true;
    sh.vx += Math.cos(sh.angle) * CONFIG.thrust * 0.8 * dt;
    sh.vy += Math.sin(sh.angle) * CONFIG.thrust * 0.8 * dt;
    if (sh.fuel > 0) sh.fuel = Math.max(0, sh.fuel - CONFIG.fuelPerSecond * dt * 0.8);
  }
  if (held('KeyS') || held('ArrowDown')) {
    sh.vx *= Math.max(0, 1 - 2.4 * dt);
    sh.vy *= Math.max(0, 1 - 2.4 * dt);
  }
  // hold mouse button: fly toward cursor (pointer held = buttons bit 1)
  if (input.mouseDown) {
    const wx = (input.mouse.x - window.innerWidth / 2) / S.cam.zoom + S.cam.x;
    const wy = (input.mouse.y - window.innerHeight / 2) / S.cam.zoom + S.cam.y;
    steerToward(wx, wy, dt, 0.8);
    S.lastInputAt = S.time;
  }

  // ---- autopilot: alive when the pilot is idle ----
  const idleFor = S.time - S.lastInputAt;
  if (!S.autopilot && idleFor > 2 && !S.survey) {
    const target = pickAutopilotTarget();
    if (target) {
      S.autopilot = { target, mode: target.kind === 'station' ? 'refuel' : 'survey' };
      addLog(`Autopilot engaged — course set for ${target.name}.`);
    }
  }
  if (S.autopilot) {
    if (idleFor < 0.5 && keys.size > 0) { S.autopilot = null; }
    else runAutopilot(dt);
  }

  // ---- physics: drift, drag, bounds ----
  sh.vx *= Math.max(0, 1 - 0.12 * dt);
  sh.vy *= Math.max(0, 1 - 0.12 * dt);
  const sp = Math.hypot(sh.vx, sh.vy);
  if (sp > CONFIG.maxSpeed) { sh.vx *= CONFIG.maxSpeed / sp; sh.vy *= CONFIG.maxSpeed / sp; }
  sh.x += sh.vx * dt;
  sh.y += sh.vy * dt;
  sh.x = Math.max(80, Math.min(CONFIG.worldW - 80, sh.x));
  sh.y = Math.max(80, Math.min(CONFIG.worldH - 80, sh.y));
  // trail
  if (S.thrusting) {
    S.trail.push({ x: sh.x - Math.cos(sh.angle) * 30, y: sh.y - Math.sin(sh.angle) * 30, life: 1, color: '#7ec8ff' });
    if (S.trail.length > 26) S.trail.shift();
  }
  for (const p of S.trail) p.life -= dt * 1.6;
  S.trail = S.trail.filter((p) => p.life > 0);
  // energy regen, hull self-repair (Sable Oru)
  sh.energy = Math.min(100, sh.energy + dt * 2.2);
  if (S.upgrades.plating > 0) sh.hull = Math.min(100, sh.hull + dt * 0.25 * S.upgrades.plating);

  // ---- scan + survey ----
  S.scanCooldown = Math.max(0, S.scanCooldown - dt);
  if (S.scanPulse) {
    S.scanPulse.r += dt * 900;
    S.scanPulse.alpha -= dt * 1.4;
    if (S.scanPulse.alpha <= 0) S.scanPulse = null;
  }
  const near = nearestSiteInRange(sh, CONFIG.orbitBand + 40);
  S.nearestSite = near;
  if (held('KeyE') && !S.survey) {
    if (near && near.kind !== 'station') startSurvey(near);
    else if (S.scanCooldown <= 0 && sh.energy >= 6) fireScan();
  }
  if (S.survey) {
    // The autopilot owns survey progress while it flies; manual play owns it
    // while E is held in the orbit band. Anything else cancels the survey.
    if (S.autopilot) {
      // progress is advanced inside runAutopilot; nothing to do here
    } else {
      const s = S.survey.site;
      const d = Math.hypot(s.x - sh.x, s.y - sh.y);
      const inOrbit = d < s.r + CONFIG.orbitBand;
      if (!held('KeyE') || !inOrbit) {
        S.survey = null;
      } else {
        const rate = 1 / (CONFIG.surveySeconds * Math.pow(0.85, S.upgrades.scanner));
        S.survey.progress += rate * dt;
        sh.energy = Math.max(0, sh.energy - dt * 1.5);
        if (S.survey.progress >= 1) {
          const done = S.survey.site;
          S.survey = null;
          if (done.kind === 'signal') return win();
          surveyComplete(done);
        }
      }
    }
  }

  // ---- dock key ----
  if (input.consumePressed('KeyF')) {
    const st = S.station;
    if (Math.hypot(st.x - sh.x, st.y - sh.y) < st.r + 120) dock();
    else if (near) S.selected = near;
  }
  // fuel caches
  for (const c of S.caches) {
    if (!c.taken && Math.hypot(c.x - sh.x, c.y - sh.y) < c.r + 30) {
      c.taken = true;
      sh.fuel = Math.min(100, sh.fuel + 30);
      addLog('Fuel cache tapped — +30 fuel.');
      sound.dock();
    }
  }
  // asteroids: drift + collision
  for (const a of S.asteroids) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.spin * dt;
    if (a.x < 60 || a.x > CONFIG.worldW - 60) a.vx *= -1;
    if (a.y < 60 || a.y > CONFIG.worldH - 60) a.vy *= -1;
    const d = Math.hypot(a.x - sh.x, a.y - sh.y);
    if (d < a.r + 24 && S.time > S.invulnUntil) {
      sh.hull -= 6;
      S.invulnUntil = S.time + 1.8;
      sh.vx += ((sh.x - a.x) / d) * 160;
      sh.vy += ((sh.y - a.y) / d) * 160;
      addLog(`Hull strike — asteroid impact. Hull ${Math.max(0, Math.round(sh.hull))}.`);
      sound.warn();
      if (sh.hull <= 0) return lose('Hull breached on an asteroid. The Peregrine is adrift.');
    }
  }
  // fuel empty → stranded timer
  if (sh.fuel <= 0 && !S.docked) {
    const nearStation = Math.hypot(S.station.x - sh.x, S.station.y - sh.y) < S.station.r + 160;
    if (nearStation) {
      sh.fuel = 5;
      addLog('Drifting into Argent Anchorage on fumes — dock and refuel.');
    } else {
      S.stranded = (S.stranded == null ? 8 : S.stranded - dt);
      if (S.stranded <= 0) return lose('Out of fuel, far from help. The rescue beacon went unanswered.');
    }
  } else S.stranded = null;

  // camera follows the ship
  S.cam.x += (sh.x - S.cam.x) * Math.min(1, dt * 4);
  S.cam.y += (sh.y - S.cam.y) * Math.min(1, dt * 4);
  // selected = nearest revealed site, for the detail card
  if (!S.selected || S.selected.charted) S.selected = S.nearestSite;
  input.endFrame();
}

function nearestSiteInRange(from, extra) {
  let best = null, bd = Infinity;
  for (const s of S.sites) {
    if (s.charted) continue;
    if (s.kind === 'station' || s.kind === 'signal' && !s.revealed) continue;
    const d = Math.hypot(s.x - from.x, s.y - from.y) - s.r;
    if (d < (extra || 0) && d < bd) { bd = d; best = s; }
  }
  return best;
}

function fireScan() {
  const sh = S.ship;
  sh.energy -= 6;
  S.scanCooldown = 1.2;
  S.scanPulse = { x: sh.x, y: sh.y, r: 30, alpha: 1 };
  let found = 0;
  for (const s of S.sites) {
    if (!s.revealed && Math.hypot(s.x - sh.x, s.y - sh.y) < CONFIG.scanRange + s.r) {
      s.revealed = true;
      found++;
    }
  }
  if (found > 0) {
    addLog(`Scan pulse — ${found} new site${found > 1 ? 's' : ''} revealed.`);
    sound.scan();
  }
}

function startSurvey(site) {
  S.survey = { site, progress: 0 };
  addLog(`Surveying ${site.name} — hold position.`);
}

function pickAutopilotTarget() {
  const sh = S.ship;
  if (sh.fuel < 35) return S.station;
  if (S.signal.revealed && !S.signal.charted) return S.signal;
  return nearestUncharted(sh, true) || nearestUncharted(sh, false);
}

function runAutopilot(dt) {
  const ap = S.autopilot;
  const sh = S.ship;
  if (!ap || !ap.target) { S.autopilot = null; return; }
  const t = ap.target;
  // a clicked waypoint is a destination, not a survey: fly there, then stop
  if (ap.mode === 'waypoint') {
    const d = steerToward(t.x, t.y, dt, 1);
    if (d < 60) S.autopilot = null;
    return;
  }
  if (t.kind === 'station') {
    const d = steerToward(t.x, t.y, dt, 1, 320);
    if (d < t.r + 90) { S.autopilot = null; dock(); }
    return;
  }
  // keep the chart fresh while flying: scan every few seconds, and re-route
  // to a nearer revealed site if one turned up
  if (S.scanCooldown <= 0 && sh.energy >= 10 && S.time - (S.lastAutoScan || 0) > 2.5) {
    S.lastAutoScan = S.time;
    fireScan();
    const near = nearestUncharted(sh, true);
    if (near && near !== t && Math.hypot(near.x - sh.x, near.y - sh.y) < Math.hypot(t.x - sh.x, t.y - sh.y) * 0.6) {
      ap.target = near;
      addLog(`Autopilot re-routed — ${near.name} is nearer.`);
    }
  }
  const d = Math.hypot(t.x - sh.x, t.y - sh.y);
  const orbitR = t.r + CONFIG.orbitBand * 0.55;
  if (d > orbitR + 30) {
    steerToward(t.x, t.y, dt, 1, 320);
  } else {
    // hold orbit: gentle thrust to stay in the band, survey running
    sh.vx *= Math.max(0, 1 - 1.8 * dt);
    sh.vy *= Math.max(0, 1 - 1.8 * dt);
    S.thrusting = false;
    if (!t.revealed) { t.revealed = true; addLog(`Autopilot scan — ${t.name} revealed.`); }
    if (!S.survey && t.kind !== 'station') startSurvey(t);
    if (S.survey && S.survey.site === t) {
      const rate = 1 / (CONFIG.surveySeconds * Math.pow(0.85, S.upgrades.scanner));
      S.survey.progress += rate * dt;
      sh.energy = Math.max(0, sh.energy - dt * 1.5);
      if (S.survey.progress >= 1) {
        const done = S.survey.site;
        S.survey = null;
        S.autopilot = null;
        if (done.kind === 'signal') return win();
        surveyComplete(done);
      }
    }
  }
  // autopilot re-targets when its site is done
  if (t.charted) S.autopilot = null;
}

function handleClick(click) {
  // convert screen click to world coords
  const wx = (click.x - window.innerWidth / 2) / S.cam.zoom + S.cam.x;
  const wy = (click.y - window.innerHeight / 2) / S.cam.zoom + S.cam.y;
  // clicked a site? fly there
  let best = null, bd = 90;
  for (const s of S.sites) {
    const d = Math.hypot(s.x - wx, s.y - wy);
    if (d < s.r + 40 && d < bd + s.r) { best = s; bd = d; }
  }
  if (best) {
    S.selected = best;
    S.autopilot = { target: best, mode: best.kind === 'station' ? 'refuel' : 'survey' };
    S.lastInputAt = -10; // let the autopilot run right away
    addLog(`Course plotted — ${best.name}.`);
  } else {
    S.autopilot = { target: { x: wx, y: wy, name: 'waypoint', kind: 'waypoint', r: 10 }, mode: 'waypoint' };
    S.lastInputAt = -10;
  }
}

function dock() {
  const sh = S.ship;
  S.docked = true;
  S.autopilot = null;
  S.survey = null;
  sh.vx = 0; sh.vy = 0;
  S.dockMsg = 'Docked at Argent Anchorage.';
  addLog('Docked at Argent Anchorage — fuel, repairs, upgrades.');
  if (!S.objectives.dockOnce) { S.objectives.dockOnce = true; S.objectivesDone++; addScore(150); }
  sound.dock();
}

function undock() {
  S.docked = false;
  S.dockMsg = '';
  S.ship.x = S.station.x + S.station.r + 120;
  S.ship.y = S.station.y;
  addLog('Undocked. The Reach is waiting.');
}

function handleDockKeys() {
  const sh = S.ship, r = S.res;
  if (input.consumePressed('Digit1')) {
    if (r.credits >= CONFIG.refuelCost && sh.fuel < 100) {
      r.credits -= CONFIG.refuelCost;
      sh.fuel = 100;
      S.dockMsg = 'Refuelled — 25 cr. Tanks full.';
      addLog('Refuelled at Argent Anchorage — 25 cr.');
    } else S.dockMsg = sh.fuel >= 100 ? 'Tanks already full.' : 'Not enough credits to refuel (25 cr).';
  }
  if (input.consumePressed('Digit2')) {
    if (r.credits >= CONFIG.repairCost && sh.hull < 100) {
      r.credits -= CONFIG.repairCost;
      sh.hull = 100;
      S.dockMsg = 'Hull repaired — 20 cr. Good as new.';
      addLog('Hull repaired — 20 cr.');
    } else S.dockMsg = sh.hull >= 100 ? 'Hull already sound.' : 'Not enough credits to repair (20 cr).';
  }
  if (input.consumePressed('Digit3')) {
    if (r.samples > 0) {
      const gain = r.samples * CONFIG.samplePrice;
      r.credits += gain;
      addLog(`Sold ${r.samples} samples — +${gain} cr.`);
      r.samples = 0;
      S.dockMsg = `Samples sold — +${gain} cr.`;
    } else S.dockMsg = 'No samples to sell.';
  }
  if (input.consumePressed('Digit4')) {
    if (r.credits >= CONFIG.upgradeCost && S.res.codex >= CONFIG.upgradeCores) {
      r.credits -= CONFIG.upgradeCost;
      S.res.codex -= CONFIG.upgradeCores;
      const pick = ['engine', 'scanner', 'plating'][(S.upgrades.engine + S.upgrades.scanner + S.upgrades.plating) % 3];
      S.upgrades[pick]++;
      S.dockMsg = `Upgrade fitted: ${pick} Mk${S.upgrades[pick] + 1}.`;
      addLog(`Upgrade fitted: ${pick}.`);
    } else S.dockMsg = 'Upgrades cost 40 cr + 2 codex.';
  }
  if (input.consumePressed('KeyF') || input.consumePressed('Escape')) undock();
}

function launch() {
  S.phase = 'play';
  S.lastInputAt = S.time - 1; // autopilot picks up ~1 s after launch
  addLog('Survey launched from Argent Anchorage. Eight worlds to chart.');
  addLog('Signal V-9 decoded. A pocket of folded space, humming at a prime.');
  showBanner('ARGENT SURVEY', 'Chart 24 worlds · recover 4 relics · answer the Cantor', 5);
  showNarration('"The Reach is open, Captain. Nine sites on the chart, one tank of fuel." — Ivo Kade', 7);
  sound.unlock();
}

function win() {
  S.phase = 'won';
  S.score += 5000 + Math.max(0, (CONFIG.missionSols - S.sol)) * 200;
  S.objectives.cantor = true;
  S.objectivesDone++;
  showBanner('THE CANTOR ANSWERS', '', 0);
  addLog('The Cantor answers — in primes, in light, in charted worlds.');
  sound.win();
}

function lose(reason) {
  S.phase = 'lost';
  S.loseReason = reason;
  addLog('Expedition lost: ' + reason);
  sound.warn();
}

// ---- render loop, boot, shot staging, test hooks ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  try {
    update(dt);
  } catch (err) {
    console.error('update failed', err);
  }
  const scaleX = canvas.width / 1280;
  const scaleY = canvas.height / 800;
  const scale = Math.min(scaleX, scaleY);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - 1280 * scale) / 2, (canvas.height - 800 * scale) / 2);
  try {
    drawGame(ctx, S);
  } catch (err) {
    console.error('render failed', err);
  }
  requestAnimationFrame(frame);
}

// wheel zoom (0.6–2.0)
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  S.cam.zoom = Math.max(0.6, Math.min(2.0, S.cam.zoom * (e.deltaY > 0 ? 0.92 : 1.09)));
}, { passive: false });

// shot staging (?shot=1..4&seed=11): deterministic scenes for screenshots.
// The game renders itself; staging only pre-sets state through the same fields
// live play uses, then freezes time so the frame is stable.
const params = new URLSearchParams(location.search);
const shotNum = Number(params.get('shot') || 0);
const seedParam = Number(params.get('seed') || CONFIG.seed);
if (shotNum >= 1 && shotNum <= 4) {
  S = newGame(seedParam);
  stageShot(S, shotNum);
  S.shotMode = true;
  window.__shotReady = true;
}

window.__argent = {
  get state() { return S; },
  newGame,
  launch,
  version: 'argent-survey-v5',
};

// expose a state dump for headless play-tests (game state only, no secrets)
window.__dump = () => JSON.stringify({
  phase: S.phase, charted: S.charted, surveys: S.surveys,
  hull: Math.round(S.ship.hull), fuel: Math.round(S.ship.fuel),
  energy: Math.round(S.ship.energy), score: S.score,
  credits: S.res.credits, science: S.res.science, samples: S.res.samples,
  codex: S.res.codex, relics: S.res.relics, sol: S.sol,
  x: Math.round(S.ship.x), y: Math.round(S.ship.y),
  autopilot: !!S.autopilot, docked: S.docked, log: S.log.length,
});

requestAnimationFrame(frame);
