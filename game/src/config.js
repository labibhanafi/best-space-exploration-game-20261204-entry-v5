// ARGENT SURVEY — configuration and fiction data.
// Fresh fiction for entry v5: ship SSV Peregrine, the Argent Reach, the Cantor.
// Nothing here is reused from earlier entries or from other builders' covers.

export const CONFIG = {
  seed: 11,
  worldW: 5200,
  worldH: 3600,
  missionSols: 30,
  solSeconds: 150,
  winSurveys: 12,
  surveySeconds: 1.8,
  scanRange: 950,
  orbitBand: 95,
  thrust: 260,
  turnRate: 3.4,
  maxSpeed: 320,
  fuelBurn: 0.9,
  fuelPerSecond: 0.8,
  hullMax: 100,
  fuelMax: 100,
  energyMax: 100,
  cargoMax: 24,
  refuelCost: 25,
  repairCost: 20,
  samplePrice: 6,
  upgradeCost: 40,
  upgradeCores: 2,
  asteroidCount: 90,
  cacheCount: 6,
  starCount: 420,
  cloudCount: 16,
};

export const SHIP_NAME = 'SSV Peregrine';
export const EXPANSE_NAME = 'the Argent Reach';
export const STATION_NAME = 'Argent Anchorage';
export const SIGNAL_NAME = 'the Cantor';
export const GAME_TITLE = 'ARGENT SURVEY';
export const GAME_SUBTITLE = 'Chart the Argent Reach — and answer the Cantor.';

// Planet classes: two worlds each, distinct drawn surfaces.
export const PLANET_CLASSES = {
  ember:   { label: 'Ember world',   tint: '#ff7a3c', hazard: 'High' },
  ocean:   { label: 'Ocean world',   tint: '#3fb7ff', hazard: 'Low' },
  verdant: { label: 'Verdant world', tint: '#58d68a', hazard: 'Low' },
  crystal: { label: 'Crystal world', tint: '#c98cff', hazard: 'Med' },
  ringed:  { label: 'Ringed giant',  tint: '#ffc46b', hazard: 'Med' },
  ice:     { label: 'Ice world',     tint: '#bfe9ff', hazard: 'Med' },
  desert:  { label: 'Desert world',  tint: '#e0a458', hazard: 'High' },
};

// [name, class, tier, flavour line]
export const PLANETS = [
  ['Pyrrhos',   'ember',   3, 'Lava rivers run uphill here. Nobody knows why.'],
  ['Kindle',    'ember',   2, 'A young ember world, still cooling its temper.'],
  ['Pelagia',   'ocean',   2, 'A blue ocean world, warm under a cold sun.'],
  ['Nereid',    'ocean',   1, 'Shallow seas hide deep ruins.'],
  ['Sylva',     'verdant', 2, 'Forests that photosynthesise starlight.'],
  ['Greenward', 'verdant', 1, 'Meadows of glass grass, humming in the wind.'],
  ['Prismere',  'crystal', 3, 'Facets catch the sun and throw it back in chords.'],
  ['Quartzfall','crystal', 2, 'Crystal rain, slow as snowfall.'],
  ['Argenta',   'ringed',  4, 'The great ringed giant. Its rings sing back.'],
  ['Bandora',   'ringed',  2, 'Thin bright rings, sharp as a drawn blade.'],
  ['Glaciem',   'ice',     2, 'Ice spires taller than mountains.'],
  ['Wintermere','ice',     1, 'Frozen lakes that remember being seas.'],
  ['Duneheart', 'desert',  2, 'Dunes that migrate a kilometre a year.'],
  ['Sirocco',   'desert',  1, 'Wind-scoured plains, rich in rare metals.'],
];

export const DERELICTS = [
  ['Gilded Wreck', 'A luxury liner, gilded hull, empty chairs.'],
  ['Seventh Ark',  'A colony ark that never arrived. Its logs end mid-sentence.'],
  ['Brass Hulk',   'A freighter of brass and stubbornness, adrift since the first chart.'],
  ['Silent Barge', 'A barge full of ore and no crew. The ore is still warm.'],
];

export const ANOMALIES = [
  ['Glass Storm',  'A storm of frozen light, beautiful and lethal.'],
  ['Hollow Note',  'A patch of space that hums one low note, forever.'],
  ['Pale Beacon',  'A beacon with no sender, blinking in primes.'],
];

export const COMET = ['Comet Vagabond', 'A comet that visits once a century. It is early.'];

// Yields per site kind, as [samples, science, credits, relicChance]
export const YIELDS = {
  planet:   [2, 11, 14, 0.10],
  derelict: [3, 8, 22, 0.25],
  anomaly:  [1, 18, 8, 0.35],
  comet:    [2, 14, 10, 0.20],
  station:  [0, 0, 0, 0],
  signal:   [0, 40, 0, 1.00],
};

export const CREW = [
  { name: 'Ivo Kade',  role: 'navigator', trait: 'fuel-saver',    dots: 3 },
  { name: 'Sable Oru', role: 'engineer',  trait: 'self-repair',   dots: 3 },
  { name: 'Tove Aris', role: 'xenobio',   trait: '+science',      dots: 2 },
];

export const CONTRACTS = [
  { text: 'Survey 3 new sites',        reward: '+45 cr',     need: 3, kind: 'survey' },
  { text: 'Catalogue 2 species',       reward: '+60 science', need: 2, kind: 'species' },
  { text: 'Chart a site past 2,600 km', reward: '+70 cr',    need: 1, kind: 'far' },
];

export const CHAPTER = {
  number: 'CHAPTER II — THE CANTOR',
  objective: 'Recover the relics (1/4) — next: Cantor Shard.',
  route: 'Route to Cantor Shard via Argent Anchorage',
  routeDetail: '2,140 km · ≈96 fuel · beyond your fuel — refuel or hop via a station',
};

export const EVENT_TEXT = 'Encounter ahead: argent storm front crossing your route';

export const CHARTER_TEXT = 'Chart all 24 sites of the Argent Reach. 12 to go. Fuel is the question; the map is the answer.';

export const CARGO_ITEMS = [
  { name: 'Argent Ore',   units: 5, value: 85 },
  { name: 'Prism Shards', units: 3, value: 120 },
  { name: 'Ice Cores',    units: 4, value: 60 },
];

export const LOG_STARTER = [
  { t: '09:12', text: "Charted Argenta's rings. +18 science." },
  { t: '09:07', text: "Relic in hold: the Cantor's First Note." },
  { t: '09:02', text: 'Catalogued the Glass Eel — +18 science.' },
  { t: '08:54', text: 'Charted Pelagia, ocean world. +11 science.' },
  { t: '08:41', text: 'Docked at Argent Anchorage — fuel, repairs.' },
];

export const FLAVOUR_CAPTIONS = {
  Argenta: 'Argenta — Ringed giant. Its rings sing back in primes.',
  Pelagia: 'Pelagia — Biosamples +4 · A blue ocean world, warm under a cold sun.',
  Pyrrhos: 'Pyrrhos — Ember world. Lava rivers run uphill here.',
  default: 'The Argent Reach — every world a question, every answer a price.',
};
