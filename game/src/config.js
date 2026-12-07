// Farlight Charter — world data and tuning. One job: every number and name the game runs on.
// All names, places and flavour text are original to this game.
export const VIEW = { width: 1280, height: 720 };

export const WORLD = { width: 3600, height: 2600 };

export const SHIP = {
  turnRate: 3.4,        // radians per second
  thrust: 260,          // px per second squared
  brake: 220,           // px per second squared
  maxSpeed: 340,        // px per second
  fuelMax: 100,
  thrustBurn: 5.5,      // fuel per second of thrust
  scanCost: 4,          // fuel per scan pulse
  scanRange: 780,       // px, anomalies inside this ring are revealed
  scanCooldown: 2.5,    // seconds between scans
  scanLifetime: 8.0,    // seconds a scan pulse stays visible
  surveyRange: 150,     // px, must be this close to survey a body
  surveySpeed: 70,      // px/s, must be slower than this to survey
  surveyTime: 2.2,      // seconds held in range to complete a survey
  dockRange: 110,       // px, must be this close to dock at a station
  dockSpeed: 60,        // px/s, must be slower than this to dock
  rescueCost: 5,        // survey data lost to a rescue tug
  rescueFuel: 55,       // fuel a rescue tug restores
};

export const HOME = { x: 420, y: 1300 };

// Planets and moons worth reaching. data is the survey value; deep bodies (far from home)
// pay double, so the map rewards going further out.
export const PLANETS = [
  { id: 'cinderfall', name: 'Cinderfall', kind: 'volcanic world', x: 820, y: 980, radius: 46, color: '#e2583a', color2: '#7a1f10', data: 30, blurb: 'Rivers of glass run between cooling basalt plains.' },
  { id: 'tideglass', name: 'Tideglass', kind: 'ocean world', x: 1080, y: 1680, radius: 58, color: '#3fa7c9', color2: '#144a6b', data: 35, blurb: 'One endless sea. Something huge moves under the ice shelf.' },
  { id: 'hollowspire', name: 'Hollowspire', kind: 'ringed giant', x: 1560, y: 760, radius: 84, color: '#d9a05b', color2: '#8a5a28', ring: true, data: 45, blurb: 'Its rings are shattered moon — a billion years of debris.' },
  { id: 'mossvale', name: 'Mossvale', kind: 'jungle moon', x: 1980, y: 1520, radius: 40, color: '#5fae4e', color2: '#1e4d22', data: 40, blurb: 'Canopy from orbit, ruins under the canopy. Both are alive.' },
  { id: 'ironwake', name: 'Ironwake', kind: 'asteroid field', x: 2260, y: 900, radius: 62, color: '#9aa3ad', color2: '#4c545e', data: 45, blurb: 'A shipyard that died mid-build. Ore drifts in neat rows.' },
  { id: 'palechoir', name: 'Pale Choir', kind: 'ice world', x: 2680, y: 1760, radius: 52, color: '#cfe8f2', color2: '#6d93a8', data: 55, blurb: 'The ice sings when the wind crosses the ridges. Recorded.' },
  { id: 'gildedreef', name: 'Gilded Reef', kind: 'asteroid reef', x: 3050, y: 1080, radius: 48, color: '#e8c25a', color2: '#8a6a1d', data: 60, blurb: 'Gold-veined rock, rich enough to fund the whole charter.' },
  { id: 'emberdeep', name: 'Emberdeep', kind: 'ember world', x: 3200, y: 1980, radius: 44, color: '#b8457a', color2: '#4d1230', data: 65, blurb: 'The farthest ember. Nothing here should be warm — it is.' },
];

export const STATIONS = [
  { id: 'firstlight', name: 'First Light Station', x: 420, y: 1300, radius: 30 },
  { id: 'wayfarer', name: 'Wayfarer Anchorage', x: 2560, y: 1250, radius: 30 },
];

// Hidden until a scan pulse reveals them. Worth more the further out they sit.
export const ANOMALIES = [
  { id: 'whisper', name: 'Whisper Beacon', x: 1450, y: 1230, data: 40, blurb: 'A beacon broadcasting prime numbers. Nobody built it. Nobody claims it.' },
  { id: 'ark', name: 'Derelict Ark', x: 2050, y: 2050, data: 50, blurb: 'A generation ship, dark for centuries, gardens still growing inside.' },
  { id: 'comet', name: 'Comet Choir', x: 900, y: 2050, data: 35, blurb: 'A comet that hums in harmony with your engine note.' },
  { id: 'bloom', name: 'Void Bloom', x: 2950, y: 620, data: 60, blurb: 'A flower the size of a city, blooming in hard vacuum.' },
  { id: 'relay', name: 'Ancient Relay', x: 1750, y: 420, data: 45, blurb: 'A relay older than the charter, still forwarding a signal from nowhere.' },
  { id: 'leviathan', name: 'Sleeping Leviathan', x: 3350, y: 1500, data: 80, blurb: 'It breathes once a century. You arrived on the inhale.' },
];

export const WIN = { planets: 8, anomalies: 4 };

export const TEXT = {
  title: 'FARLIGHT CHARTER',
  subtitle: 'Survey the Veridian Reach — chart 8 worlds, find 4 anomalies, and bring the Kestrel home.',
  launch: 'Click or press ENTER to launch',
  controls: 'W thrust · A/D steer · S brake · E scan · click a world to autopilot · R rescue tug',
  winTitle: 'CHARTER COMPLETE',
  winLine: 'The Veridian Reach is charted. The Kestrel flies home a legend.',
};
