// Drawing only: garden state in, pixels out. The 1280x720 field is scaled to
// fit the window. Plants are drawn per growth stage so a bed reads at a
// glance: sprout, leaves, buds, fruit.

import { BEDS, FIELD, FONT, PALETTE, SEASON, TOOLS, TOOL_LABELS, TOOL_ORDER, WATER, WEATHER } from './config.js';
import { CROPS, CROP_ORDER, isRipe, stageOf } from './crops.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const LAYOUT = {
  shopX: 952,
  shopY: 168,
  shopW: 272,
  shopRowH: 86,
  toolY: 640,
  toolH: 56,
  toolW: 196,
  wellX: 880,
  wellY: 96,
  wellW: 120,
  wellH: 52,
};

export function plotRect(col, row) {
  return {
    x: BEDS.x + col * (BEDS.cellW + BEDS.gapX),
    y: BEDS.y + row * (BEDS.cellH + BEDS.gapY),
    w: BEDS.cellW,
    h: BEDS.cellH,
  };
}

export function shopRowRect(index) {
  return { x: LAYOUT.shopX, y: LAYOUT.shopY + index * LAYOUT.shopRowH, w: LAYOUT.shopW, h: LAYOUT.shopRowH - 8 };
}

export function toolRect(index) {
  return { x: 56 + index * (LAYOUT.toolW + 12), y: LAYOUT.toolY, w: LAYOUT.toolW, h: LAYOUT.toolH };
}

export function wellRect() {
  return { x: LAYOUT.wellX, y: LAYOUT.wellY, w: LAYOUT.wellW, h: LAYOUT.wellH };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  let rainDrops = [];

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, bold) {
    ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSky(state) {
    const frac = state.dayTime / SEASON.daySeconds;
    const dusk = frac > 0.8;
    const grad = ctx.createLinearGradient(0, 0, 0, 170);
    grad.addColorStop(0, dusk ? PALETTE.duskTop : PALETTE.skyTop);
    grad.addColorStop(1, dusk ? PALETTE.duskBottom : PALETTE.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, 170);
    const sunX = 90 + frac * 820;
    const sunY = 120 - Math.sin(frac * Math.PI) * 70;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,217,77,0.3)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 38, 0, Math.PI * 2);
    ctx.fill();
    if (state.weather !== WEATHER.sunny) {
      ctx.fillStyle = state.weather === WEATHER.rain ? '#8fa8b8' : '#ffffff';
      for (const cx of [180, 520, 860]) {
        ctx.beginPath();
        ctx.arc(cx, 52, 30, 0, Math.PI * 2);
        ctx.arc(cx + 34, 44, 24, 0, Math.PI * 2);
        ctx.arc(cx + 62, 54, 26, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 170, FIELD.width, FIELD.height - 170);
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 40; i += 1) {
      const gx = (i * 173) % FIELD.width;
      const gy = 176 + ((i * 97) % 520);
      ctx.fillRect(gx, gy, 3, 9);
      ctx.fillRect(gx + 6, gy + 2, 3, 7);
    }
    ctx.fillStyle = '#c9a06a';
    ctx.fillRect(0, 158, FIELD.width, 8);
    for (let x = 8; x < FIELD.width; x += 42) ctx.fillRect(x, 142, 7, 24);
  }

  function drawPlant(cx, cy, crop, stage, ripe, wilted, t) {
    const sway = Math.sin(t * 1.6 + cx * 0.05) * 2;
    ctx.strokeStyle = wilted ? '#8a9a5b' : PALETTE.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(cx + sway, cy - 16, cx + sway * 1.4, cy - 26 - stage * 7);
    ctx.stroke();
    const topY = cy - 26 - stage * 7;
    ctx.fillStyle = wilted ? '#a3b86b' : PALETTE.leafLight;
    const leaves = 2 + stage;
    for (let i = 0; i < leaves; i += 1) {
      const ly = cy - 8 - i * 8;
      const side = i % 2 === 0 ? -1 : 1;
      ctx.beginPath();
      ctx.ellipse(cx + side * 10 + sway, ly, 10, 5, side * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage >= 2) {
      ctx.fillStyle = crop.flower;
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx + sway * 1.4 + Math.cos(a) * 6, topY + Math.sin(a) * 6, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.arc(cx + sway * 1.4, topY, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (ripe) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx - 12, cy - 14, 7, 0, Math.PI * 2);
      ctx.arc(cx + 12, cy - 20, 7, 0, Math.PI * 2);
      ctx.arc(cx + sway, cy - 30, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(cx + sway - 2, cy - 33, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBeds(state, hover, t) {
    for (let row = 0; row < BEDS.rows; row += 1) {
      for (let col = 0; col < BEDS.cols; col += 1) {
        const plot = state.plots[row * BEDS.cols + col];
        const r = plotRect(col, row);
        ctx.fillStyle = PALETTE.bedFrame;
        roundRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8, 8);
        ctx.fill();
        const wet = plot.moisture;
        ctx.fillStyle = wet > 0.5 ? PALETTE.soilWet : wet > 0.25 ? '#8a6844' : PALETTE.soilDry;
        roundRect(r.x, r.y, r.w, r.h, 6);
        ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        for (let i = 0; i < 3; i += 1) ctx.fillRect(r.x + 8, r.y + 18 + i * 28, r.w - 16, 5);
        if (plot.cropId) {
          const crop = CROPS[plot.cropId];
          const stage = stageOf(crop, plot.growth);
          const ripe = isRipe(crop, plot.growth);
          for (const [ox, oy] of [[30, 62], [66, 76], [102, 62]]) {
            drawPlant(r.x + ox, r.y + oy, crop, stage, ripe, plot.wilted, t);
          }
          ctx.fillStyle = 'rgba(255,247,224,0.9)';
          roundRect(r.x + 6, r.y + 6, r.w - 12, 10, 5);
          ctx.fill();
          ctx.fillStyle = ripe ? '#e8a33d' : PALETTE.leaf;
          roundRect(r.x + 8, r.y + 8, (r.w - 16) * plot.growth, 6, 3);
          ctx.fill();
          if (ripe) text('RIPE!', r.x + r.w / 2, r.y + r.h - 6, 13, '#ffd94d', 'center', true);
          if (plot.aphids > 0) {
            ctx.fillStyle = '#5a3d99';
            for (const [ax, ay] of [[36, 30], [70, 22], [98, 34]]) {
              ctx.beginPath();
              ctx.arc(r.x + ax, r.y + ay, 5, 0, Math.PI * 2);
              ctx.fill();
            }
            text('APHIDS!', r.x + r.w / 2, r.y + 30, 12, '#e6defc', 'center', true);
          }
        } else {
          text('empty bed', r.x + r.w / 2, r.y + r.h / 2 + 4, 14, 'rgba(255,247,224,0.55)', 'center');
        }
        if (plot.justWatered > 0) {
          ctx.fillStyle = `rgba(61,155,233,${plot.justWatered * 0.35})`;
          roundRect(r.x, r.y, r.w, r.h, 6);
          ctx.fill();
        }
        if (hover && hover.col === col && hover.row === row) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          roundRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8, 8);
          ctx.stroke();
        }
      }
    }
  }

  function drawCalendar(state) {
    const x = 470;
    const y = 14;
    text('SEASON CALENDAR', x, y + 16, 13, PALETTE.ink, 'left', true);
    for (let d = 1; d <= SEASON.days; d += 1) {
      const cx = x + (d - 1) * 40;
      ctx.fillStyle = d < state.day ? '#b8d8a8' : d === state.day ? '#ffd94d' : '#ffffff';
      roundRect(cx, y + 22, 34, 30, 5);
      ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.lineWidth = 1.5;
      roundRect(cx, y + 22, 34, 30, 5);
      ctx.stroke();
      text(String(d), cx + 17, y + 43, 15, PALETTE.ink, 'center', true);
    }
    const frac = state.dayTime / SEASON.daySeconds;
    ctx.fillStyle = '#ffffff';
    roundRect(x, y + 58, 394, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#f2a65a';
    roundRect(x + 2, y + 60, 390 * frac, 6, 3);
    ctx.fill();
  }

  function drawHud(state, best) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(12, 8, 1256, 84, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(12, 8, 1256, 84, 12);
    ctx.stroke();
    text('Sunpatch Garden', 28, 38, 24, PALETTE.ink, 'left', true);
    ctx.fillStyle = PALETTE.coin;
    ctx.beginPath();
    ctx.arc(42, 62, 10, 0, Math.PI * 2);
    ctx.fill();
    text(`Coins ${state.coins} / ${SEASON.goalCoins}`, 58, 70, 19, PALETTE.ink, 'left', true);
    text(`Best ${best}`, 250, 70, 16, PALETTE.muted, 'left');
    drawCalendar(state);
    const wLabel = state.weather === WEATHER.rain ? 'Rain' : state.weather === WEATHER.cloudy ? 'Cloudy' : 'Sunny';
    const fLabel = state.forecast === WEATHER.rain ? 'Rain' : state.forecast === WEATHER.cloudy ? 'Cloudy' : 'Sunny';
    text(`Today: ${wLabel}`, 892, 36, 17, PALETTE.ink, 'left', true);
    text(`Tomorrow: ${fLabel}`, 892, 60, 15, PALETTE.muted, 'left');
    text(`Can: ${state.tank}/${WATER.tankMax}`, 892, 82, 15, PALETTE.water, 'left', true);
    const well = wellRect();
    ctx.fillStyle = '#a8d8f0';
    roundRect(well.x, well.y, well.w, well.h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.water;
    ctx.lineWidth = 2;
    roundRect(well.x, well.y, well.w, well.h, 8);
    ctx.stroke();
    text('WELL', well.x + well.w / 2, well.y + 22, 15, PALETTE.ink, 'center', true);
    text('click: refill', well.x + well.w / 2, well.y + 40, 12, PALETTE.muted, 'center');
    text(state.log, 56, 128, 16, '#ffffff', 'left', true);
    text(`Day ${state.day} of ${SEASON.days}`, 1224, 128, 16, '#ffffff', 'right', true);
  }

  function drawShop(state, selectedSeed) {
    text('SEED SHOP + INVENTORY', LAYOUT.shopX, LAYOUT.shopY - 12, 15, '#ffffff', 'left', true);
    CROP_ORDER.forEach((cropId, i) => {
      const crop = CROPS[cropId];
      const r = shopRowRect(i);
      ctx.fillStyle = cropId === selectedSeed ? '#fff3c4' : PALETTE.panel;
      roundRect(r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.strokeStyle = cropId === selectedSeed ? '#e8a33d' : PALETTE.panelEdge;
      ctx.lineWidth = cropId === selectedSeed ? 3 : 2;
      roundRect(r.x, r.y, r.w, r.h, 10);
      ctx.stroke();
      drawPlant(r.x + 30, r.y + 62, crop, crop.stages - 1, true, false, 0);
      text(crop.name, r.x + 58, r.y + 24, 17, PALETTE.ink, 'left', true);
      text(`${crop.growDays}d · sells ${crop.sellPrice}`, r.x + 58, r.y + 44, 13, PALETTE.muted, 'left');
      text(`Seeds: ${state.seeds[cropId]}  Picked: ${state.harvested[cropId]}`, r.x + 58, r.y + 64, 13, PALETTE.ink, 'left');
      ctx.fillStyle = state.coins >= crop.seedCost ? PALETTE.coin : '#cccccc';
      roundRect(r.x + r.w - 76, r.y + 10, 66, 26, 6);
      ctx.fill();
      text(`Buy ${crop.seedCost}`, r.x + r.w - 43, r.y + 28, 13, PALETTE.ink, 'center', true);
    });
    const by = LAYOUT.shopY + 4 * LAYOUT.shopRowH + 4;
    ctx.fillStyle = PALETTE.panel;
    roundRect(LAYOUT.shopX, by, LAYOUT.shopW, 64, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(LAYOUT.shopX, by, LAYOUT.shopW, 64, 10);
    ctx.stroke();
    text('HARVEST BASKET', LAYOUT.shopX + 14, by + 22, 14, PALETTE.ink, 'left', true);
    text(`Picked ${state.picked} crops · earned ${state.earned} coins`, LAYOUT.shopX + 14, by + 44, 13, PALETTE.muted, 'left');
  }

  function drawTools(selectedTool) {
    TOOL_ORDER.forEach((tool, i) => {
      const r = toolRect(i);
      ctx.fillStyle = tool === selectedTool ? '#fff3c4' : PALETTE.panel;
      roundRect(r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.strokeStyle = tool === selectedTool ? '#e8a33d' : PALETTE.panelEdge;
      ctx.lineWidth = tool === selectedTool ? 3 : 2;
      roundRect(r.x, r.y, r.w, r.h, 10);
      ctx.stroke();
      drawToolIcon(tool, r.x + 30, r.y + 30);
      text(TOOL_LABELS[tool], r.x + 56, r.y + 26, 15, PALETTE.ink, 'left', true);
      text(`key ${i + 1}`, r.x + 56, r.y + 44, 12, PALETTE.muted, 'left');
    });
    text('Space: start · N: end day · P: pause', 1224, LAYOUT.toolY + 34, 14, '#ffffff', 'right');
  }

  function drawToolIcon(tool, x, y) {
    if (tool === TOOLS.water) drawCan(x - 14, y - 12, 0.55);
    else if (tool === TOOLS.plant) {
      ctx.fillStyle = '#c98f3d';
      roundRect(x - 14, y - 12, 28, 26, 6);
      ctx.fill();
      ctx.fillStyle = '#8fe388';
      ctx.beginPath();
      ctx.arc(x - 4, y - 2, 4, 0, Math.PI * 2);
      ctx.arc(x + 5, y + 3, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (tool === TOOLS.harvest) {
      ctx.fillStyle = '#b07a3f';
      ctx.beginPath();
      ctx.moveTo(x - 16, y - 6);
      ctx.lineTo(x + 16, y - 6);
      ctx.lineTo(x + 11, y + 14);
      ctx.lineTo(x - 11, y + 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8a5a33';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y - 6, 12, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#ffb03a';
      ctx.beginPath();
      ctx.arc(x - 5, y - 9, 5, 0, Math.PI * 2);
      ctx.arc(x + 5, y - 9, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#8a5a33';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x + 8, y - 14);
      ctx.lineTo(x - 6, y + 4);
      ctx.stroke();
      ctx.fillStyle = '#b8c4cc';
      ctx.beginPath();
      ctx.moveTo(x - 6, y + 4);
      ctx.lineTo(x - 16, y + 14);
      ctx.lineTo(x - 2, y + 16);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawCan(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#3d9be9';
    roundRect(0, 6, 44, 30, 7);
    ctx.fill();
    ctx.fillStyle = '#2b7fc4';
    ctx.beginPath();
    ctx.moveTo(44, 14);
    ctx.lineTo(66, 4);
    ctx.lineTo(70, 12);
    ctx.lineTo(46, 24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2b7fc4';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(6, 8, 12, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
    ctx.fillStyle = '#bfe6ff';
    ctx.fillRect(4, 2, 36, 6);
    ctx.restore();
  }

  function drawCursor(mouse, tool, seedId) {
    if (tool === TOOLS.water) {
      drawCan(mouse.x - 10, mouse.y - 18, 1);
      ctx.fillStyle = 'rgba(61,155,233,0.7)';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(mouse.x + 52 + i * 7, mouse.y - 2 + i * 8, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (tool === TOOLS.plant) {
      drawToolIcon(TOOLS.plant, mouse.x, mouse.y);
      text(CROPS[seedId].name, mouse.x + 20, mouse.y + 4, 13, '#ffffff', 'left', true);
    } else {
      drawToolIcon(tool, mouse.x, mouse.y);
    }
  }

  function drawRain(state, dt) {
    if (state.weather !== WEATHER.rain) {
      rainDrops = [];
      return;
    }
    if (rainDrops.length < 90) {
      for (let i = rainDrops.length; i < 90; i += 1) {
        rainDrops.push({ x: Math.random() * FIELD.width, y: Math.random() * FIELD.height, v: 520 + Math.random() * 260 });
      }
    }
    ctx.strokeStyle = 'rgba(180,220,255,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const drop of rainDrops) {
      drop.y += drop.v * dt;
      drop.x += 60 * dt;
      if (drop.y > FIELD.height) {
        drop.y = -10;
        drop.x = Math.random() * FIELD.width;
      }
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - 3, drop.y + 14);
    }
    ctx.stroke();
  }

  function drawPanel(title, lines, prompt) {
    const w = 680;
    const h = 130 + lines.length * 30 + 70;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    ctx.fillStyle = 'rgba(23,53,31,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    roundRect(x, y, w, h, 16);
    ctx.stroke();
    text(title, FIELD.width / 2, y + 58, 40, PALETTE.ink, 'center', true);
    lines.forEach((line, i) => text(line, FIELD.width / 2, y + 102 + i * 30, 18, PALETTE.muted, 'center'));
    text(prompt, FIELD.width / 2, y + h - 26, 20, '#e8a33d', 'center', true);
  }

  function draw(state, screen, ui, best, dt) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#17351f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const t = performance.now() / 1000;
    drawSky(state);
    drawBeds(state, ui.hover, t);
    drawShop(state, ui.seed);
    drawTools(ui.tool);
    drawHud(state, best);
    drawRain(state, dt || 0.016);
    if (screen === SCREEN_PLAY) drawCursor(ui.mouse, ui.tool, ui.seed);
    if (screen === SCREEN_TITLE) {
      drawPanel('Sunpatch Garden', [
        'Plant seeds, water the beds, shoo aphids, harvest for coins.',
        `Reach ${SEASON.goalCoins} coins by the end of Day ${SEASON.days}. Rain waters for free!`,
        'Click beds with tools · Buy seeds in the shop · Keys 1-4 tools, Q-W-E-R seeds',
        `Best season: ${best} coins earned`,
      ], 'Press Space or click to start the season');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden waits for you.'], 'Press P to keep gardening');
    } else if (screen === SCREEN_OVER) {
      drawPanel(state.won ? 'Season Won!' : 'Season Over', [
        `Coins in purse: ${state.coins}  (goal ${SEASON.goalCoins})`,
        `Earned ${state.earned} coins · picked ${state.picked} crops · planted ${state.planted}`,
        `Aphids shooed: ${state.shooed} · best season: ${best}`,
      ], 'Press Space or click to plant a new season');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view };
}
