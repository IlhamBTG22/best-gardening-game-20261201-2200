// The garden simulation: beds, soil moisture, growth, weather, aphids,
// coins and the season clock. Pure rules — no drawing, no input devices.

import { BEDS, SEASON, WATER, WEATHER } from './config.js';
import { CROPS, CROP_ORDER, isRipe } from './crops.js';

export const EVENT_PLANTED = 1;
export const EVENT_WATERED = 2;
export const EVENT_HARVESTED = 4;
export const EVENT_SHOOED = 8;
export const EVENT_DAY_ENDED = 16;
export const EVENT_SEASON_OVER = 32;
export const EVENT_DENIED = 64;
export const EVENT_BOUGHT = 128;

const WEATHER_ROLL = [
  { kind: WEATHER.sunny, weight: 0.45 },
  { kind: WEATHER.cloudy, weight: 0.3 },
  { kind: WEATHER.rain, weight: 0.25 },
];

function rollWeather(rng) {
  const roll = rng.next();
  let acc = 0;
  for (const entry of WEATHER_ROLL) {
    acc += entry.weight;
    if (roll < acc) return entry.kind;
  }
  return WEATHER.sunny;
}

function freshPlot() {
  return { cropId: null, growth: 0, moisture: 0.35, aphids: 0, wilted: false, justWatered: 0 };
}

export function createGarden(rng) {
  const state = {
    day: 1,
    dayTime: 0,
    weather: WEATHER.sunny,
    forecast: WEATHER.cloudy,
    coins: SEASON.startCoins,
    tank: WATER.tankMax,
    seeds: { sproutpea: 4, sunberry: 2, emberpepper: 1, moonmelon: 0 },
    harvested: { sproutpea: 0, sunberry: 0, emberpepper: 0, moonmelon: 0 },
    earned: 0,
    planted: 0,
    picked: 0,
    shooed: 0,
    plots: [],
    log: 'Day 1: plant your first seeds!',
    seasonOver: false,
    won: false,
  };

  function reset() {
    state.day = 1;
    state.dayTime = 0;
    state.weather = WEATHER.sunny;
    state.forecast = rollWeather(rng);
    state.coins = SEASON.startCoins;
    state.tank = WATER.tankMax;
    state.seeds = { sproutpea: 4, sunberry: 2, emberpepper: 1, moonmelon: 0 };
    state.harvested = { sproutpea: 0, sunberry: 0, emberpepper: 0, moonmelon: 0 };
    state.earned = 0;
    state.planted = 0;
    state.picked = 0;
    state.shooed = 0;
    state.plots = [];
    for (let i = 0; i < BEDS.cols * BEDS.rows; i += 1) state.plots.push(freshPlot());
    state.log = 'Day 1: plant your first seeds!';
    state.seasonOver = false;
    state.won = false;
  }

  function plotAt(col, row) {
    if (col < 0 || row < 0 || col >= BEDS.cols || row >= BEDS.rows) return null;
    return state.plots[row * BEDS.cols + col];
  }

  function plant(col, row, cropId) {
    const plot = plotAt(col, row);
    if (!plot || plot.cropId || state.seasonOver) return EVENT_DENIED;
    if (state.seeds[cropId] <= 0) {
      state.log = `No ${CROPS[cropId].name} seeds left — buy more in the seed shop.`;
      return EVENT_DENIED;
    }
    state.seeds[cropId] -= 1;
    plot.cropId = cropId;
    plot.growth = 0;
    plot.aphids = 0;
    plot.wilted = false;
    state.planted += 1;
    state.log = `Planted ${CROPS[cropId].name}. Keep it watered!`;
    return EVENT_PLANTED;
  }

  function water(col, row) {
    const plot = plotAt(col, row);
    if (!plot || state.seasonOver) return EVENT_DENIED;
    if (state.tank <= 0) {
      state.log = 'The can is empty — refill at the well (click the well) or wait for rain.';
      return EVENT_DENIED;
    }
    state.tank -= 1;
    plot.moisture = Math.min(1, plot.moisture + WATER.soakPerUse);
    plot.justWatered = 1;
    state.log = 'Watered. Moist soil grows crops.';
    return EVENT_WATERED;
  }

  function refillTank() {
    if (state.tank >= WATER.tankMax) return EVENT_DENIED;
    state.tank = WATER.tankMax;
    state.log = 'Watering can refilled at the well.';
    return EVENT_WATERED;
  }

  function harvest(col, row) {
    const plot = plotAt(col, row);
    if (!plot || !plot.cropId || state.seasonOver) return EVENT_DENIED;
    const crop = CROPS[plot.cropId];
    if (!isRipe(crop, plot.growth)) {
      state.log = `${crop.name} is not ripe yet.`;
      return EVENT_DENIED;
    }
    let price = crop.sellPrice;
    if (state.weather === crop.loves) price = Math.round(price * 1.5);
    state.coins += price;
    state.earned += price;
    state.harvested[plot.cropId] += 1;
    state.picked += 1;
    state.log = `Harvested ${crop.name} for ${price} coins!`;
    plot.cropId = null;
    plot.growth = 0;
    plot.aphids = 0;
    return EVENT_HARVESTED;
  }

  function shoo(col, row) {
    const plot = plotAt(col, row);
    if (!plot || state.seasonOver) return EVENT_DENIED;
    if (plot.aphids > 0) {
      plot.aphids = 0;
      state.shooed += 1;
      state.log = 'Aphids shooed away. The crop breathes again.';
      return EVENT_SHOOED;
    }
    if (plot.cropId && !isRipe(CROPS[plot.cropId], plot.growth)) {
      plot.cropId = null;
      plot.growth = 0;
      state.log = 'Cleared the bed with the trowel.';
      return EVENT_SHOOED;
    }
    return EVENT_DENIED;
  }

  function buySeed(cropId) {
    const crop = CROPS[cropId];
    if (state.seasonOver || state.coins < crop.seedCost) {
      state.log = `Not enough coins for ${crop.name} seeds (${crop.seedCost}).`;
      return EVENT_DENIED;
    }
    state.coins -= crop.seedCost;
    state.seeds[cropId] += 1;
    state.log = `Bought 1 ${crop.name} seed for ${crop.seedCost} coins.`;
    return EVENT_BOUGHT;
  }

  function endDay() {
    let events = EVENT_DAY_ENDED;
    if (state.day >= SEASON.days) {
      state.seasonOver = true;
      state.won = state.coins >= SEASON.goalCoins;
      state.log = state.won ? 'Season complete — goal reached!' : 'Season over.';
      return events | EVENT_SEASON_OVER;
    }
    state.day += 1;
    state.dayTime = 0;
    state.weather = state.forecast;
    state.forecast = rollWeather(rng);
    state.tank = WATER.tankMax;
    state.log = `Day ${state.day}: ${state.weather} skies.`;
    return events;
  }

  function step(dt) {
    if (state.seasonOver) return 0;
    state.dayTime += dt;
    let events = 0;
    const drying =
      state.weather === WEATHER.rain
        ? -0.05
        : state.weather === WEATHER.sunny
          ? WATER.dryPerSecondSunny
          : WATER.dryPerSecondCloudy;
    for (const plot of state.plots) {
      plot.moisture = Math.max(0, Math.min(1, plot.moisture - drying * dt));
      if (plot.justWatered > 0) plot.justWatered = Math.max(0, plot.justWatered - dt * 1.4);
      if (!plot.cropId) continue;
      const crop = CROPS[plot.cropId];
      if (plot.aphids === 0 && plot.growth > 0.35 && rng.next() < dt * 0.012) plot.aphids = 1;
      const aphidDrag = plot.aphids > 0 ? 0.35 : 1;
      const loveBoost = state.weather === crop.loves ? 1.45 : 1;
      if (plot.moisture >= WATER.growMoistureMin) {
        plot.growth = Math.min(1, plot.growth + (dt / (crop.growDays * SEASON.daySeconds)) * aphidDrag * loveBoost);
        plot.wilted = false;
      } else {
        plot.wilted = true;
      }
    }
    if (state.dayTime >= SEASON.daySeconds) events |= endDay();
    return events;
  }

  function score() {
    return state.earned;
  }

  reset();
  return { state, reset, plotAt, plant, water, refillTank, harvest, shoo, buySeed, endDay, step, score, crops: CROPS, cropOrder: CROP_ORDER };
}
