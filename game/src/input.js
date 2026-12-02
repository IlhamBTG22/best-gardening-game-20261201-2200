// Input: mouse position and clicks in logical field coordinates, plus
// keyboard shortcuts for tools, seeds, day end and pause.

import { FIELD, TOOL_ORDER } from './config.js';
import { CROP_ORDER } from './crops.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;

export function createInput(canvas, view) {
  const mouse = { x: FIELD.width / 2, y: FIELD.height / 2, down: false, clicked: false };
  let actions = 0;
  let toolIndex = 0;
  let seedIndex = 0;

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const py = ((event.clientY - rect.top) / rect.height) * canvas.height;
    mouse.x = (px - view.x) / view.scale;
    mouse.y = (py - view.y) / view.scale;
  }

  canvas.addEventListener('pointermove', toField);
  canvas.addEventListener('pointerdown', (event) => {
    toField(event);
    mouse.down = true;
    mouse.clicked = true;
    actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointerup', () => {
    mouse.down = false;
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (key === 'p' || key === 'escape') {
      actions |= ACTION_PAUSE;
    } else if (key === 'n') {
      actions |= ACTION_END_DAY;
    } else if (key >= '1' && key <= '4') {
      toolIndex = Number(key) - 1;
    } else if (key === 'q') seedIndex = 0;
    else if (key === 'w') seedIndex = 1;
    else if (key === 'e') seedIndex = 2;
    else if (key === 'r') seedIndex = 3;
  });

  return {
    mouse,
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const clicked = mouse.clicked;
      mouse.clicked = false;
      return clicked;
    },
    tool() {
      return TOOL_ORDER[toolIndex];
    },
    setTool(index) {
      toolIndex = index;
    },
    seed() {
      return CROP_ORDER[seedIndex];
    },
    setSeed(index) {
      seedIndex = index;
    },
  };
}
