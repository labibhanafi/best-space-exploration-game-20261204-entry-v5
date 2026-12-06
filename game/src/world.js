// World generation: the Argent Reach, 24 sites, asteroids, fuel caches,
// nebula clouds and stars — all from the fixed seed, so every load agrees.

import { CONFIG, PLANETS, DERELICTS, ANOMALIES, COMET, STATION_NAME, SIGNAL_NAME, YIELDS } from './config.js';
import { mulberry32, range, pick, hash2 } from './random.js';

let siteId = 0;
function makeSite(kind, cls, name, flavour, x, y, r, tier) {
  return {
    id: siteId++, kind, cls, name, flavour, x, y, r, tier,
    revealed: false, charted: false, surveyed: false,
    yields: YIELDS[kind] ? [...YIELDS[kind]] : [0, 0, 0, 0],
    hazard: kind === 'station' ? 'Safe' : kind === 'signal' ? 'Unknown' : '—',
    seed: Math.floor(hash2(Math.floor(x), Math.floor(y), 7) * 1e9),
  };
}

export function generateExpanse(seed) {
  siteId = 0;
  const rng = mulberry32(seed);
  const W = CONFIG.worldW, H = CONFIG.worldH;
  const sites = [];
  const placed = [];
  const farEnough = (x, y, min) => placed.every((p) => Math.hypot(p.x - x, p.y - y) >= min);

  // Station near the west edge — the safe harbour every route passes through.
  const station = makeSite('station', 'station', STATION_NAME, 'Free port & shipyard. Fuel, repairs, upgrades.', 520, 1750, 64, 0);
  station.revealed = true;
  sites.push(station); placed.push(station);

  // The deep signal sits far east, hidden until 12 surveys resolve it.
  const signal = makeSite('signal', 'signal', SIGNAL_NAME, 'A signal singing in prime intervals. It knows your name.', 4680, 900, 78, 5);
  sites.push(signal); placed.push(signal);

  // Planets: 14, spread across the sector, never closer than 430u to a neighbour.
  for (const [name, cls, tier, flavour] of PLANETS) {
    let x, y, tries = 0;
    do {
      x = range(rng, 500, W - 420);
      y = range(rng, 420, H - 420);
      tries++;
    } while (!farEnough(x, y, 430) && tries < 200);
    const r = cls === 'ringed' ? range(rng, 120, 150) : range(rng, 58, 96);
    const s = makeSite('planet', cls, name, flavour, x, y, r, tier);
    s.hazard = { ember: 'High', desert: 'High', crystal: 'Med', ringed: 'Med', ice: 'Med', ocean: 'Low', verdant: 'Low' }[cls];
    sites.push(s); placed.push(s);
  }

  // Derelicts, anomalies, comet — the odd corners of the Reach.
  for (const [name, flavour] of DERELICTS) {
    let x, y, tries = 0;
    do { x = range(rng, 420, W - 380); y = range(rng, 380, H - 380); tries++; }
    while (!farEnough(x, y, 400) && tries < 200);
    sites.push(makeSite('derelict', 'derelict', name, flavour, x, y, range(rng, 34, 48), 2));
    placed.push(sites[sites.length - 1]);
  }
  for (const [name, flavour] of ANOMALIES) {
    let x, y, tries = 0;
    do { x = range(rng, 420, W - 380); y = range(rng, 380, H - 380); tries++; }
    while (!farEnough(x, y, 420) && tries < 200);
    sites.push(makeSite('anomaly', 'anomaly', name, flavour, x, y, range(rng, 52, 70), 3));
    placed.push(sites[sites.length - 1]);
  }
  {
    let x, y, tries = 0;
    do { x = range(rng, 600, W - 500); y = range(rng, 500, H - 500); tries++; }
    while (!farEnough(x, y, 420) && tries < 200);
    sites.push(makeSite('comet', 'comet', COMET[0], COMET[1], x, y, 40, 2));
  }

  // Drifting asteroids — the autopilot's obstacle course.
  const asteroids = [];
  for (let i = 0; i < CONFIG.asteroidCount; i++) {
    let x, y, tries = 0;
    do { x = range(rng, 300, W - 300); y = range(rng, 300, H - 300); tries++; }
    while (placed.some((p) => Math.hypot(p.x - x, p.y - y) < p.r + 90) && tries < 60);
    asteroids.push({
      x, y, r: range(rng, 12, 30), rot: range(rng, 0, Math.PI * 2),
      spin: range(rng, -0.25, 0.25), vx: range(rng, -6, 6), vy: range(rng, -6, 6),
      shade: pick(rng, ['#8a7a68', '#7a6a58', '#9a8a78', '#6a5f52']),
    });
  }

  // Fuel caches — free refills for a careful pilot.
  const caches = [];
  for (let i = 0; i < CONFIG.cacheCount; i++) {
    let x, y, tries = 0;
    do { x = range(rng, 400, W - 400); y = range(rng, 400, H - 400); tries++; }
    while (placed.some((p) => Math.hypot(p.x - x, p.y - y) < p.r + 120) && tries < 60);
    caches.push({ x, y, r: 22, taken: false });
  }

  // Nebula clouds + stars, drawn behind everything.
  const clouds = [];
  const palette = [
    ['#5b2a86', '#2a1a5e'], ['#0e5a6e', '#123a6e'], ['#8a3a1e', '#5e2410'],
    ['#1e4a8a', '#122a5e'], ['#6e2a6e', '#3a1a4e'], ['#2a6e5a', '#143a3a'],
  ];
  for (let i = 0; i < CONFIG.cloudCount; i++) {
    clouds.push({
      x: range(rng, 0, W), y: range(rng, 0, H), r: range(rng, 420, 900),
      colors: pick(rng, palette), alpha: range(rng, 0.16, 0.30),
    });
  }
  const stars = [];
  for (let i = 0; i < CONFIG.starCount; i++) {
    stars.push({
      x: range(rng, 0, W), y: range(rng, 0, H),
      r: range(rng, 0.6, 2.2), tw: range(rng, 0, Math.PI * 2),
      tint: pick(rng, ['#ffffff', '#cfe4ff', '#ffe9c4', '#ffc4c4']),
    });
  }

  return { sites, asteroids, caches, clouds, stars, station, signal };
}

// Distance in "km" as the HUD reports it (1 unit = 1.2 km, rounded to 10).
export function kmBetween(a, b) { return Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 1.2 / 10) * 10; }
