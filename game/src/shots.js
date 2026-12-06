// Deterministic screenshot staging (?shot=1..4&seed=11).
// Staging only pre-sets the same state fields live play uses — the game then
// renders itself. Time is frozen by shotMode in main.js, so the frame is stable.

import { CONFIG, LOG_STARTER } from './config.js';

function findSite(S, name) { return S.sites.find((s) => s.name === name); }

function markCharted(S, names) {
  for (const n of names) {
    const s = findSite(S, n);
    if (s) { s.revealed = true; s.charted = true; }
  }
  S.charted = S.sites.filter((s) => s.charted).length;
}

function baseHud(S, o) {
  S.sol = o.sol;
  S.clockMin = o.clockMin;
  S.score = o.score;
  S.ship.fuel = o.fuel;
  S.ship.hull = o.hull;
  S.ship.energy = o.energy;
  S.res.credits = o.credits;
  S.res.science = o.science;
  S.res.samples = o.samples;
  S.res.codex = o.codex;
  S.res.relics = o.relics;
  S.res.cargoUsed = o.cargo;
  S.surveys = o.surveys;
  S.objectivesDone = o.objectives;
  S.log = o.log.map((e) => ({ ...e }));
  S.time = o.time;
  S.selected = o.selected ? findSite(S, o.selected) : null;
  S.nearestSite = S.selected;
}

function placeCamera(S, worldX, worldY, zoom, shipScreenX, shipScreenY) {
  // Camera centre (worldX, worldY) maps to screen centre (640, 400); the ship
  // is then placed so it lands at (shipScreenX, shipScreenY) on screen.
  S.cam.zoom = zoom;
  S.cam.x = worldX;
  S.cam.y = worldY;
  S.ship.x = worldX + (shipScreenX - 640) / zoom;
  S.ship.y = worldY + (shipScreenY - 400) / zoom;
}

export function stageShot(S, n) {
  S.phase = 'play';
  S.lastInputAt = 1e9; // autopilot stays off in staged shots
  if (n === 1) {
    // COVER — mid-action: ringed giant Argenta right, Peregrine in flight.
    markCharted(S, ['Argenta', 'Pelagia', 'Sylva', 'Pyrrhos', 'Glaciem', 'Gilded Wreck']);
    baseHud(S, {
      sol: 7, clockMin: 8 * 60 + 12, score: 2941, fuel: 77, hull: 94, energy: 78,
      credits: 212, science: 54, samples: 5, codex: 3, relics: 1, cargo: 8,
      surveys: 6, objectives: 3, time: 12.4, selected: 'Argenta', log: LOG_STARTER,
    });
    const arg = findSite(S, 'Argenta');
    // Argenta's centre lands at screen (880, 360); ship at (560, 440), 112 px hull.
    placeCamera(S, arg.x - (880 - 640) / 2.0, arg.y - (360 - 400) / 2.0, 2.0, 560, 440);
    S.ship.angle = Math.atan2(arg.y - S.ship.y, arg.x - S.ship.x);
    S.ship.vx = 120; S.ship.vy = 20;
    S.thrusting = true;
    for (let i = 0; i < 14; i++) {
      S.trail.push({
        x: S.ship.x - Math.cos(S.ship.angle) * (34 + i * 9),
        y: S.ship.y - Math.sin(S.ship.angle) * (34 + i * 9),
        life: 1 - i / 16, color: '#7ec8ff',
      });
    }
    S.scanPulse = { x: S.ship.x, y: S.ship.y, r: 260, alpha: 0.8 };
    S.banner = { title: 'DISCOVERY — ARGENTA\u2019S RINGS CHARTED', sub: '+18 science · +14 cr · The rings sing back.', until: 1e9 };
    S.narration = { text: '"The rings sing back," says Tove. "Charted, Captain — and they answered."', until: 1e9 };
    S.autopilot = { target: arg, mode: 'survey' };
  } else if (n === 2) {
    // SURVEY — in orbit around the ember world Pyrrhos, ring at 62%.
    // Pyrrhos is NOT charted yet: it is the survey in progress (10 done).
    markCharted(S, ['Argenta', 'Pelagia', 'Sylva', 'Glaciem', 'Gilded Wreck', 'Nereid', 'Kindle', 'Prismere', 'Bandora', 'Sirocco']);
    baseHud(S, {
      sol: 9, clockMin: 11 * 60 + 47, score: 5120, fuel: 58, hull: 82, energy: 64,
      credits: 341, science: 96, samples: 9, codex: 6, relics: 2, cargo: 13,
      surveys: 10, objectives: 4, time: 21.7, selected: 'Pyrrhos',
      log: [
        { t: '11:47', text: 'Charted Bandora, ringed giant. +11 science.' },
        { t: '11:39', text: 'Catalogued the Glass Eel — +18 science.' },
        { t: '11:31', text: 'Surveyed Prismere — +120 data.' },
        { t: '11:24', text: 'A signal with no sender, repeating primes.' },
        { t: '11:18', text: 'Cratered highlands rich in rare metals.' },
      ],
    });
    const pyr = findSite(S, 'Pyrrhos');
    placeCamera(S, pyr.x, pyr.y, 1.4, 640, 560);
    S.ship.angle = -Math.PI / 2 + 0.6;
    S.survey = { site: pyr, progress: 0.62 };
    S.thrusting = false;
    S.banner = { title: 'SURVEYING PYRRHOS — 62%', sub: 'Hold position in the orbit ring.', until: 1e9 };
    S.narration = { text: '"Lava rivers run uphill here. Nobody knows why." — Tove Aris', until: 1e9 };
  } else if (n === 3) {
    // THE CANTOR — the deep signal, ship small against it, resources spent.
    markCharted(S, ['Argenta', 'Pelagia', 'Sylva', 'Pyrrhos', 'Glaciem', 'Gilded Wreck', 'Nereid', 'Kindle', 'Prismere', 'Bandora', 'Sirocco', 'Greenward', 'Quartzfall', 'Wintermere', 'Duneheart']);
    S.signal.revealed = true;
    baseHud(S, {
      sol: 14, clockMin: 16 * 60 + 3, score: 8930, fuel: 34, hull: 58, energy: 41,
      credits: 486, science: 178, samples: 12, codex: 11, relics: 3, cargo: 19,
      surveys: 15, objectives: 6, time: 31.2, selected: 'the Cantor',
      log: [
        { t: '16:03', text: 'DEEP SIGNAL RESOLVED: the Cantor.' },
        { t: '15:52', text: "Relic in hold: the Cantor's Second Note." },
        { t: '15:44', text: 'Charted Duneheart, desert world. +11 science.' },
        { t: '15:31', text: 'Docked at Argent Anchorage — fuel, repairs.' },
        { t: '15:12', text: 'Charted Wintermere, ice world. +14 science.' },
        { t: '15:02', text: 'The Hollow Note hums one low note.' },
      ],
    });
    const sig = S.signal;
    placeCamera(S, sig.x, sig.y, 1.0, 430, 470);
    S.ship.angle = Math.atan2(sig.y - S.ship.y, sig.x - S.ship.x);
    S.banner = { title: 'DEEP SIGNAL RESOLVED', sub: 'THE CANTOR — survey it to win', until: 1e9 };
    S.narration = { text: '"It knows your name, Captain." — Ivo Kade, very quietly.', until: 1e9 };
    S.autopilot = { target: sig, mode: 'survey' };
  } else if (n === 4) {
    // SECTOR CHART — fullscreen chart, 11/24 charted.
    markCharted(S, ['Argenta', 'Pelagia', 'Sylva', 'Pyrrhos', 'Glaciem', 'Gilded Wreck', 'Nereid', 'Kindle', 'Prismere', 'Bandora', 'Sirocco']);
    baseHud(S, {
      sol: 9, clockMin: 11 * 60 + 47, score: 5120, fuel: 58, hull: 82, energy: 64,
      credits: 341, science: 96, samples: 9, codex: 6, relics: 2, cargo: 13,
      surveys: 11, objectives: 4, time: 21.7, selected: 'Argenta', log: LOG_STARTER,
    });
    S.phase = 'chart';
    S.cam.zoom = 1.0;
    S.cam.x = S.ship.x;
    S.cam.y = S.ship.y;
  }
}
