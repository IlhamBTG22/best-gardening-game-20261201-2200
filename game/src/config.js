// Sunpatch Garden tuning: field size, bed grid, season length, tools, palette.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

export const STEP = 1 / 60;

export const BEDS = {
  cols: 6,
  rows: 4,
  x: 56,
  y: 168,
  cellW: 132,
  cellH: 104,
  gapX: 14,
  gapY: 14,
};

export const SEASON = {
  days: 10,
  daySeconds: 50,
  goalCoins: 500,
  startCoins: 60,
};

export const WATER = {
  tankMax: 10,
  tankRefillPerDay: 10,
  soakPerUse: 1.0,
  dryPerSecondSunny: 0.016,
  dryPerSecondCloudy: 0.009,
  growMoistureMin: 0.25,
};

export const TOOLS = {
  plant: 'plant',
  water: 'water',
  harvest: 'harvest',
  shovel: 'shovel',
};

export const TOOL_ORDER = [TOOLS.plant, TOOLS.water, TOOLS.harvest, TOOLS.shovel];

export const TOOL_LABELS = {
  plant: 'Seed Pouch',
  water: 'Watering Can',
  harvest: 'Harvest Basket',
  shovel: 'Trowel',
};

export const WEATHER = {
  sunny: 'sunny',
  cloudy: 'cloudy',
  rain: 'rain',
};

export const PALETTE = {
  skyTop: '#7ec8e3',
  skyBottom: '#cdeffd',
  duskTop: '#f2a65a',
  duskBottom: '#ffd9a0',
  grass: '#5da653',
  grassDark: '#4c8f43',
  soilDry: '#b08954',
  soilWet: '#6e4f2a',
  bedFrame: '#8a5a33',
  panel: '#fff7e0',
  panelEdge: '#c98f3d',
  ink: '#2e2413',
  muted: '#7a6a4a',
  coin: '#f2c94c',
  water: '#3d9be9',
  danger: '#d9534f',
  leaf: '#3e9e4f',
  leafLight: '#7ed07f',
  petal: '#ff8fb2',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const BEST_KEY = 'sunpatch-garden.best';
