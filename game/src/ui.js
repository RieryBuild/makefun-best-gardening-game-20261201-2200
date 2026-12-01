// VERDANT VALE — the interface. One job: the HUD (season calendar, seed
// and harvest inventories, goals, shop, field notes) and the title / pause /
// year-over screens. The world itself is painted by render.js, which hands
// its scene painter in as drawScene so the screens can sit on top of it.
import {
  VIEW_WIDTH, VIEW_HEIGHT, TOP_BAR_H, BOTTOM_BAR_H, SIDE_PANEL_X,
  CROPS, SEASONS, YEAR_GOAL_COINS, seasonOfDay, cropById, isInSeason, sellPrice,
} from './config.js';
import { INK, panel, roundRect, text, wrapText } from './draw.js';
import { drawPlant } from './plants.js';

export function drawSeedIcon(ctx, crop, x, y, r) {
  // tiny plant portrait used by both inventory bars
  drawPlant(ctx, crop, 3, x, y + r * 0.4, r / 16, 0);
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = '#5d4a2e';
  ctx.fillRect(0, 0, VIEW_WIDTH, TOP_BAR_H);
  ctx.fillStyle = '#f2e3c2';
  text(ctx, 'VERDANT VALE', 18, 26, 22, '#f2e3c2');
  text(ctx, 'a garden of seasons', 18, 48, 11, '#d9c49a', 'normal');
  // season calendar: 28 day cells in 4 season blocks
  const calX = 268;
  const calY = 12;
  const cell = 19;
  const gap = 2;
  for (let s = 0; s < 4; s += 1) {
    const season = SEASONS[s];
    const bx = calX + s * (7 * (cell + gap) + 10);
    text(ctx, season.name.toUpperCase(), bx + 3, calY - 2, 9, season.color, 'bold');
    for (let d = 0; d < 7; d += 1) {
      const day = s * 7 + d + 1;
      const cx = bx + d * (cell + gap);
      ctx.fillStyle = day === state.day ? '#fff8e7' : season.color;
      roundRect(ctx, cx, calY + 8, cell, cell, 4);
      ctx.fill();
      if (day === state.day) {
        ctx.strokeStyle = '#c98f1b';
        ctx.lineWidth = 2.5;
        roundRect(ctx, cx - 1, calY + 7, cell + 2, cell + 2, 5);
        ctx.stroke();
      }
      text(ctx, String(day), cx + cell / 2, calY + 18, 10, day === state.day ? '#3a2e22' : '#fff8e7', 'bold', 'center');
    }
  }
  const info = seasonOfDay(state.day);
  text(ctx, `Day ${state.day} · ${info.season.name} ${info.dayInSeason}/7`, calX, calY + 46, 12, '#f2e3c2', 'bold');
  // coins + goal progress
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(908, 32, 12, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'c', 908, 33, 13, '#5d4a2e', 'bold', 'center');
  text(ctx, `${state.coins}`, 926, 32, 20, '#fff8e7');
  text(ctx, `year goal ${YEAR_GOAL_COINS}c`, 926, 50, 10, '#d9c49a', 'normal');
  // energy
  text(ctx, 'ENERGY', 1062, 20, 10, '#d9c49a', 'bold');
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRect(ctx, 1062, 28, 140, 12, 6); ctx.fill();
  ctx.fillStyle = state.energy < 25 ? '#e08a4c' : '#8fc97e';
  roundRect(ctx, 1062, 28, 140 * (state.energy / 100), 12, 6); ctx.fill();
  text(ctx, `${state.energy}`, 1210, 34, 11, '#fff8e7', 'bold');
  text(ctx, 'N = sleep', 1062, 52, 10, '#d9c49a', 'normal');
}

export function drawBottomBar(ctx, state) {
  const y0 = VIEW_HEIGHT - BOTTOM_BAR_H;
  ctx.fillStyle = '#5d4a2e';
  ctx.fillRect(0, y0, VIEW_WIDTH, BOTTOM_BAR_H);
  text(ctx, 'SEEDS  (1–6 to pick · click a bed to plant)', 18, y0 + 18, 11, '#d9c49a', 'bold');
  const slotW = 118;
  CROPS.forEach((crop, i) => {
    const x = 18 + i * (slotW + 8);
    const selected = state.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#f2c14e' : 'rgba(255,248,231,0.14)';
    roundRect(ctx, x, y0 + 28, slotW, 62, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#fff8e7';
      ctx.lineWidth = 2;
      roundRect(ctx, x, y0 + 28, slotW, 62, 8);
      ctx.stroke();
    }
    drawSeedIcon(ctx, crop, x + 22, y0 + 52, 14);
    text(ctx, crop.name, x + 44, y0 + 44, 12, '#fff8e7');
    text(ctx, `x${state.seeds[crop.id] ?? 0} · ${crop.cost}c · ${crop.days}d`, x + 44, y0 + 62, 10, '#d9c49a', 'normal');
    text(ctx, crop.key, x + slotW - 12, y0 + 40, 11, selected ? '#5d4a2e' : '#d9c49a', 'bold', 'center');
    if (isInSeason(crop, state.day)) text(ctx, 'IN SEASON', x + 44, y0 + 78, 9, '#8fc97e', 'bold');
  });
  text(ctx, 'HARVEST  (sold on picking)', 782, y0 + 18, 11, '#d9c49a', 'bold');
  CROPS.forEach((crop, i) => {
    const x = 782 + i * 78;
    ctx.fillStyle = 'rgba(255,248,231,0.14)';
    roundRect(ctx, x, y0 + 28, 70, 62, 8);
    ctx.fill();
    drawSeedIcon(ctx, crop, x + 20, y0 + 52, 13);
    text(ctx, `x${state.harvest[crop.id] ?? 0}`, x + 40, y0 + 48, 13, '#fff8e7');
    text(ctx, `${sellPrice(crop, state.day)}c`, x + 40, y0 + 66, 10, '#d9c49a', 'normal');
  });
  text(ctx, 'WASD / arrows walk · Space or click: plant / water / harvest · E harvest · N sleep · P pause · M mute', 18, y0 + 100, 11, '#d9c49a', 'normal');
}

function soilLabel(fertility) {
  if (fertility >= 70) return 'Rich';
  if (fertility >= 40) return 'Fair';
  return 'Poor';
}

export function drawSidePanel(ctx, state, hoverBed) {
  const x = SIDE_PANEL_X;
  const y = TOP_BAR_H + 16;
  const w = VIEW_WIDTH - x - 16;
  panel(ctx, x, y, w, 118);
  text(ctx, "TODAY'S GOAL", x + 14, y + 18, 12, '#8a6b45', 'bold');
  const g = state.dailyGoal;
  const crop = cropById(g.cropId);
  const plural = crop.id === 'tomato' ? 'Tomatoes' : `${crop.name}s`;
  text(ctx, `Harvest ${g.count} ${plural}`, x + 14, y + 44, 15, INK);
  text(ctx, `${g.done}/${g.count} done · +${g.reward}c`, x + 14, y + 68, 12, '#5d4a2e', 'normal');
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  roundRect(ctx, x + 14, y + 82, w - 28, 10, 5); ctx.fill();
  ctx.fillStyle = '#8fc97e';
  roundRect(ctx, x + 14, y + 82, (w - 28) * (g.done / g.count), 10, 5); ctx.fill();
  text(ctx, `Harvested ${state.harvests} · Planted ${state.planted} · Watered ${state.watered}`, x + 14, y + 106, 10, '#8a6b45', 'normal');

  const y2 = y + 132;
  panel(ctx, x, y2, w, 96);
  text(ctx, 'SEASON GOAL', x + 14, y2 + 18, 12, '#8a6b45', 'bold');
  text(ctx, `Earn ${state.seasonGoalTarget}c this season`, x + 14, y2 + 42, 14, INK);
  // Gross earnings: buying seeds never counts against it, so the wallet and
  // the goal can legitimately move in different directions.
  text(ctx, `${state.seasonGoalCoins}c / ${state.seasonGoalTarget}c · gross`, x + 14, y2 + 62, 12, '#5d4a2e', 'normal');
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  roundRect(ctx, x + 14, y2 + 76, w - 28, 10, 5); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  roundRect(ctx, x + 14, y2 + 76, (w - 28) * Math.min(1, state.seasonGoalCoins / state.seasonGoalTarget), 10, 5); ctx.fill();

  const y3 = y2 + 110;
  panel(ctx, x, y3, w, 218);
  text(ctx, 'SEED SHOP — click to buy', x + 14, y3 + 18, 12, '#8a6b45', 'bold');
  CROPS.forEach((c, i) => {
    const ry = y3 + 34 + i * 29;
    drawSeedIcon(ctx, c, x + 20, ry + 8, 11);
    text(ctx, c.name, x + 38, ry + 8, 12, INK);
    text(ctx, `${c.days}d · sells ${sellPrice(c, state.day)}c${isInSeason(c, state.day) ? ' ★' : ''}`, x + 110, ry + 8, 10, '#5d4a2e', 'normal');
    ctx.fillStyle = state.coins >= c.cost ? '#4c8a3f' : 'rgba(0,0,0,0.25)';
    roundRect(ctx, x + w - 62, ry - 2, 50, 20, 6);
    ctx.fill();
    text(ctx, `${c.cost}c`, x + w - 37, ry + 8, 11, '#fff8e7', 'bold', 'center');
  });

  const y4 = y3 + 232;
  panel(ctx, x, y4, w, 62);
  text(ctx, 'FIELD NOTES', x + 14, y4 + 16, 11, '#8a6b45', 'bold');
  let tip;
  if (state.messageT > 0) tip = state.message;
  else if (hoverBed) {
    const f = hoverBed.fertility;
    tip = `Bed soil: ${soilLabel(f)} (${f}). Harvests drain it; water or rest the bed.`;
  } else tip = 'Watered beds grow overnight. Season goal counts gross earnings only.';
  ctx.font = '11px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  wrapText(ctx, tip, x + 14, y4 + 34, w - 28, 14);
}

export function drawTitle(ctx, view, drawScene) {
  drawScene(view, null);
  ctx.fillStyle = 'rgba(40,30,15,0.45)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  panel(ctx, 340, 150, 600, 330);
  text(ctx, 'VERDANT VALE', 640, 210, 52, '#4c8a3f', 'bold', 'center');
  text(ctx, 'a garden of seasons', 640, 250, 18, '#8a6b45', 'normal', 'center');
  text(ctx, 'Plant. Water. Harvest. Mind the seasons.', 640, 300, 16, INK, 'normal', 'center');
  text(ctx, '28 days · 6 crops · weeds, beetles & golden mornings', 640, 328, 13, '#5d4a2e', 'normal', 'center');
  ctx.fillStyle = '#4c8a3f';
  roundRect(ctx, 490, 356, 300, 48, 10);
  ctx.fill();
  text(ctx, 'PRESS SPACE OR CLICK TO START', 640, 380, 15, '#fff8e7', 'bold', 'center');
  text(ctx, 'WASD walk · 1–6 seeds · Space plant / water / harvest · N sleep · P pause', 640, 428, 12, '#5d4a2e', 'normal', 'center');
  if (view.best > 0) text(ctx, `Best year: ${view.best}c earned`, 640, 456, 12, '#8a6b45', 'bold', 'center');
}

export function drawPaused(ctx, view, drawPlay) {
  drawPlay(view, null);
  ctx.fillStyle = 'rgba(40,30,15,0.5)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  text(ctx, 'PAUSED', 640, 330, 48, '#fff8e7', 'bold', 'center');
  text(ctx, 'Press P or Esc to keep gardening', 640, 380, 16, '#f2e3c2', 'normal', 'center');
}

export function drawOver(ctx, view, drawScene) {
  drawScene(view, null);
  ctx.fillStyle = 'rgba(40,30,15,0.5)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  panel(ctx, 340, 130, 600, 380);
  text(ctx, 'THE YEAR IS DONE', 640, 180, 36, '#4c8a3f', 'bold', 'center');
  text(ctx, view.gradeText, 640, 224, 20, '#c98f1b', 'bold', 'center');
  text(ctx, `Coins earned: ${view.coinsEarned}c   ·   Harvests: ${view.harvests}`, 640, 268, 15, INK, 'normal', 'center');
  text(ctx, `Planted ${view.planted} · Watered ${view.watered} · Daily goals ${view.goalsDone}`, 640, 296, 14, '#5d4a2e', 'normal', 'center');
  text(ctx, `Year goal was ${YEAR_GOAL_COINS}c — ${view.coinsEarned >= YEAR_GOAL_COINS ? 'beaten!' : 'next year, gardener.'}`, 640, 324, 14, '#5d4a2e', 'normal', 'center');
  ctx.fillStyle = '#4c8a3f';
  roundRect(ctx, 490, 356, 300, 48, 10);
  ctx.fill();
  text(ctx, 'PRESS SPACE TO PLANT AGAIN', 640, 380, 15, '#fff8e7', 'bold', 'center');
  if (view.best > 0) text(ctx, `Best year: ${view.best}c earned`, 640, 440, 12, '#8a6b45', 'bold', 'center');
}
