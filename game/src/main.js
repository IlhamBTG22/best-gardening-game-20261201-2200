// Boot and the one loop: input every frame, the garden advances in fixed
// 1/60 s steps, the renderer paints. Screens: title, play, paused, season
// summary. ?seed=N fixes weather; ?shot=cover|water|harvest|season stages a
// screenshot scene and sets window.__shotReady.

import { BEDS, BEST_KEY, STEP, TOOLS, TOOL_ORDER } from './config.js';
import { CROP_ORDER } from './crops.js';
import { createRandom } from './random.js';
import {
  createGarden,
  EVENT_BOUGHT,
  EVENT_DAY_ENDED,
  EVENT_DENIED,
  EVENT_HARVESTED,
  EVENT_PLANTED,
  EVENT_SEASON_OVER,
  EVENT_SHOOED,
  EVENT_WATERED,
} from './garden.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, plotRect, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, shopRowRect, toolRect, wellRect } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off; the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, garden);
  let painted = 0;
  function paint() {
    renderer.draw(garden.state, scene.screen, scene.ui, scene.best, 0.016);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

function hoverPlot(mouse) {
  for (let row = 0; row < BEDS.rows; row += 1) {
    for (let col = 0; col < BEDS.cols; col += 1) {
      if (inside(plotRect(col, row), mouse.x, mouse.y)) return { col, row };
    }
  }
  return null;
}

function runGame() {
  const input = createInput(canvas, renderer.view);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let birdTimer = 4;

  function announce(message) {
    status.textContent = message;
  }

  function startSeason() {
    garden.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Season started. Plant your first seeds.');
  }

  function endSeason() {
    screen = SCREEN_OVER;
    if (garden.state.earned > best) {
      best = garden.state.earned;
      saveBest(best);
    }
    audio.seasonEnd(garden.state.won);
    announce(`Season over. Earned ${garden.state.earned} coins.`);
  }

  function playEvents(events) {
    if (events & EVENT_PLANTED) audio.plant();
    else if (events & EVENT_WATERED) audio.water();
    else if (events & EVENT_HARVESTED) audio.harvest();
    else if (events & EVENT_SHOOED) audio.shoo();
    else if (events & EVENT_BOUGHT) audio.buy();
    else if (events & EVENT_DENIED) audio.denied();
    if (events & EVENT_DAY_ENDED) audio.dayEnd();
    if (events & EVENT_SEASON_OVER) endSeason();
  }

  function handleClick() {
    const mouse = input.mouse;
    for (let i = 0; i < TOOL_ORDER.length; i += 1) {
      if (inside(toolRect(i), mouse.x, mouse.y)) {
        input.setTool(i);
        return;
      }
    }
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      if (inside(shopRowRect(i), mouse.x, mouse.y)) {
        input.setSeed(i);
        playEvents(garden.buySeed(CROP_ORDER[i]));
        return;
      }
    }
    if (inside(wellRect(), mouse.x, mouse.y)) {
      playEvents(garden.refillTank());
      return;
    }
    const plot = hoverPlot(mouse);
    if (!plot) return;
    const tool = input.tool();
    let events = 0;
    if (tool === TOOLS.plant) events = garden.plant(plot.col, plot.row, input.seed());
    else if (tool === TOOLS.water) events = garden.water(plot.col, plot.row);
    else if (tool === TOOLS.harvest) events = garden.harvest(plot.col, plot.row);
    else events = garden.shoo(plot.col, plot.row);
    playEvents(events);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startSeason();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      else if (screen === SCREEN_PLAY && input.takeClick()) handleClick();
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if ((actions & ACTION_END_DAY) && screen === SCREEN_PLAY) {
      playEvents(garden.endDay());
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      accumulator += dt;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        playEvents(garden.step(STEP));
        accumulator -= STEP;
      }
      birdTimer -= dt;
      if (birdTimer <= 0) {
        audio.bird();
        birdTimer = 3 + Math.random() * 6;
      }
    } else {
      accumulator = 0;
    }
    const ui = {
      tool: input.tool(),
      seed: input.seed(),
      mouse: input.mouse,
      hover: screen === SCREEN_PLAY ? hoverPlot(input.mouse) : null,
    };
    renderer.draw(garden.state, screen, ui, best, dt);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  });

  announce('Sunpatch Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
