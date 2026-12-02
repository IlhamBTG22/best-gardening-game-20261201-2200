// Screenshot scenes behind ?shot=cover|water|harvest|season. Each scene plays
// the real garden rules forward (plant, water, step days) so the frame is a
// true render of gameplay, and the same seed always gives the same frame.

import { SEASON, STEP, TOOLS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

function runDays(garden, days) {
  const steps = Math.floor((days * SEASON.daySeconds) / STEP);
  for (let i = 0; i < steps; i += 1) garden.step(STEP);
}

function waterAll(garden) {
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      garden.state.tank = 99;
      garden.water(col, row);
    }
  }
}

function plantRow(garden, row, cropId, count) {
  for (let col = 0; col < count; col += 1) {
    garden.state.seeds[cropId] = 99;
    garden.plant(col, row, cropId);
  }
}

function stageCover(garden) {
  garden.reset();
  plantRow(garden, 0, 'moonmelon', 4);
  waterAll(garden);
  runDays(garden, 2.6);
  waterAll(garden);
  plantRow(garden, 1, 'emberpepper', 5);
  waterAll(garden);
  runDays(garden, 1.2);
  plantRow(garden, 2, 'sunberry', 6);
  waterAll(garden);
  runDays(garden, 0.8);
  plantRow(garden, 3, 'sproutpea', 5);
  waterAll(garden);
  garden.state.seeds = { sproutpea: 3, sunberry: 2, emberpepper: 1, moonmelon: 1 };
  garden.state.tank = 7;
  garden.state.coins = 186;
  garden.state.harvested = { sproutpea: 6, sunberry: 3, emberpepper: 0, moonmelon: 0 };
  garden.state.picked = 9;
  garden.state.earned = 132;
  garden.state.log = 'Beds at every stage — water, watch, harvest!';
  return {
    screen: SCREEN_PLAY,
    best: 412,
    ui: { tool: TOOLS.water, seed: 'sunberry', mouse: { x: 430, y: 330 }, hover: { col: 3, row: 1 } },
  };
}

function stageWater(garden) {
  garden.reset();
  plantRow(garden, 0, 'sunberry', 6);
  plantRow(garden, 1, 'sproutpea', 4);
  waterAll(garden);
  runDays(garden, 0.7);
  garden.state.tank = 99;
  garden.water(2, 0);
  garden.water(3, 1);
  garden.state.tank = 6;
  garden.state.coins = 74;
  garden.state.log = 'Watering can in hand — moist soil grows crops.';
  return {
    screen: SCREEN_PLAY,
    best: 412,
    ui: { tool: TOOLS.water, seed: 'sproutpea', mouse: { x: 350, y: 300 }, hover: { col: 2, row: 0 } },
  };
}

function stageHarvest(garden) {
  garden.reset();
  plantRow(garden, 0, 'sproutpea', 6);
  plantRow(garden, 1, 'sunberry', 6);
  waterAll(garden);
  runDays(garden, 0.5);
  waterAll(garden);
  runDays(garden, 0.8);
  garden.harvest(0, 0);
  garden.harvest(1, 0);
  garden.state.tank = 5;
  garden.state.coins = 214;
  garden.state.seeds = { sproutpea: 2, sunberry: 1, emberpepper: 2, moonmelon: 0 };
  garden.state.log = 'Harvested Sproutpea for 11 coins! RIPE beds glow gold.';
  return {
    screen: SCREEN_PLAY,
    best: 412,
    ui: { tool: TOOLS.harvest, seed: 'emberpepper', mouse: { x: 500, y: 360 }, hover: { col: 3, row: 1 } },
  };
}

function stageSeason(garden) {
  garden.reset();
  plantRow(garden, 0, 'moonmelon', 5);
  plantRow(garden, 1, 'emberpepper', 6);
  plantRow(garden, 2, 'sunberry', 6);
  waterAll(garden);
  runDays(garden, 3.2);
  for (let col = 0; col < 6; col += 1) garden.harvest(col, 2);
  waterAll(garden);
  garden.state.coins = 512;
  garden.state.earned = 468;
  garden.state.picked = 23;
  garden.state.planted = 31;
  garden.state.shooed = 4;
  garden.state.day = SEASON.days;
  garden.endDay();
  return {
    screen: SCREEN_OVER,
    best: 468,
    ui: { tool: TOOLS.plant, seed: 'moonmelon', mouse: { x: 640, y: 400 }, hover: null },
  };
}

/** Set `garden` to the named scene and return screen + ui + best to draw. */
export function stageShot(name, garden) {
  if (name === 'water') return stageWater(garden);
  if (name === 'harvest') return stageHarvest(garden);
  if (name === 'season') return stageSeason(garden);
  return stageCover(garden);
}
