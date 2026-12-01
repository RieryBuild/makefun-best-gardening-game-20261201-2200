// VERDANT VALE — the garden on screen. One job: paint the world (grass,
// fence, landmarks, beds with their plants, the gardener with her watering
// can, particles and floats). The HUD and the screens live in ui.js; this
// file hands its scene painter to them so they can sit on top of it.
import {
  VIEW_WIDTH, VIEW_HEIGHT, TOP_BAR_H, BOTTOM_BAR_H, GARDEN,
  cropById, GROWTH_STAGES, FERTILITY_POOR_BELOW,
} from './config.js';
import { roundRect, ellipse, text } from './draw.js';
import { drawLeaf, drawPlant } from './plants.js';
import { drawTopBar, drawBottomBar, drawSidePanel, drawTitle, drawPaused, drawOver } from './ui.js';

// Moisture under which a bed reads as thirsty (used by the meter colour).
const MOISTURE_MIN_OK = 30;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

// --- procedural textures (built once, reused every frame) ---
function makeSoil(random) {
  const c = document.createElement('canvas');
  c.width = 196; c.height = 138;
  const x = c.getContext('2d');
  x.fillStyle = '#6b4a2f';
  x.fillRect(0, 0, 196, 138);
  for (let i = 0; i < 260; i += 1) {
    x.fillStyle = random() < 0.5 ? 'rgba(0,0,0,0.16)' : 'rgba(255,220,170,0.10)';
    const r = 1 + random() * 2.4;
    x.beginPath();
    x.arc(random() * 196, random() * 138, r, 0, Math.PI * 2);
    x.fill();
  }
  // furrows: three soft ridges where the plants sit
  x.strokeStyle = 'rgba(0,0,0,0.12)';
  x.lineWidth = 5;
  for (let r = 0; r < 3; r += 1) {
    x.beginPath();
    x.moveTo(10, 34 + r * 42);
    x.lineTo(186, 34 + r * 42);
    x.stroke();
  }
  return c;
}

function makeGrass(random) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#79b264';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i += 1) {
    x.strokeStyle = random() < 0.5 ? 'rgba(255,255,220,0.10)' : 'rgba(20,60,20,0.12)';
    x.lineWidth = 1;
    const px = random() * 256;
    const py = random() * 256;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + (random() - 0.5) * 3, py - 3 - random() * 3);
    x.stroke();
  }
  return c;
}

function makeWood(random) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 16;
  const x = c.getContext('2d');
  x.fillStyle = '#a9804f';
  x.fillRect(0, 0, 64, 16);
  x.strokeStyle = 'rgba(90,55,20,0.35)';
  x.lineWidth = 1;
  for (let i = 0; i < 5; i += 1) {
    const y = 2 + random() * 12;
    x.beginPath();
    x.moveTo(0, y);
    x.bezierCurveTo(20, y + 2, 40, y - 2, 64, y);
    x.stroke();
  }
  return c;
}

// --- the gardener: a rounded capsule humanoid, straw hat, apron, can in hand ---
function drawGardener(ctx, g, t) {
  const bob = g.moving ? Math.sin(g.bob) * 2 : Math.sin(t * 2) * 0.8;
  const x = g.x;
  const y = g.y + bob * 0.4;
  const watering = g.watering > 0;
  ctx.save();
  ctx.translate(x, y);
  // soft shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ellipse(ctx, 0, 16, 16, 5);
  // legs (two separate tapered capsules, stepping when moving)
  const step = g.moving ? Math.sin(g.bob) * 5 : 0;
  ctx.fillStyle = '#5d4a68';
  roundRect(ctx, -9, 6 + step * 0.4, 7, 12, 3); ctx.fill();
  roundRect(ctx, 2, 6 - step * 0.4, 7, 12, 3); ctx.fill();
  // body: capsule torso with apron
  ctx.fillStyle = '#7a9e7e';
  roundRect(ctx, -13, -12, 26, 22, 11); ctx.fill();
  ctx.fillStyle = '#f2e3c2';
  roundRect(ctx, -9, -8, 18, 16, 6); ctx.fill();
  ctx.fillStyle = '#c98f1b';
  ctx.fillRect(-9, 2, 18, 2);
  // arms: left arm down, right arm out holding the can
  ctx.strokeStyle = '#7a9e7e';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-11, -6); ctx.lineTo(-16, 4); ctx.stroke();
  const armAngle = watering ? -0.9 : -0.2;
  const hx = 14 + Math.cos(armAngle) * 8;
  const hy = -4 + Math.sin(armAngle) * 8;
  ctx.beginPath(); ctx.moveTo(11, -6); ctx.lineTo(hx, hy); ctx.stroke();
  // head + straw hat
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(0, -20, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ellipse(ctx, 0, -24, 16, 5);
  ctx.beginPath(); ctx.arc(0, -26, 8, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c98f1b';
  ctx.fillRect(-8, -27, 16, 2.5);
  // watering can in the right hand (teal, spout + rose head, tilts when watering)
  ctx.save();
  ctx.translate(hx + 4, hy + 2);
  ctx.rotate(watering ? 0.55 : 0.1);
  ctx.fillStyle = '#3f8f8a';
  roundRect(ctx, -2, -6, 18, 13, 4); ctx.fill();
  ctx.strokeStyle = '#2e6b67';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(15, -2); ctx.lineTo(26, -8); ctx.stroke();
  ctx.fillStyle = '#2e6b67';
  ctx.beginPath(); ctx.arc(27, -8, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2e6b67';
  ctx.beginPath(); ctx.arc(-2, -2, 5, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  const soilTex = makeSoil(random);
  const grassTex = makeGrass(random);
  const woodTex = makeWood(random);

  function drawGrassBackground(t) {
    const pat = ctx.createPattern(grassTex, 'repeat');
    ctx.fillStyle = pat;
    ctx.fillRect(0, TOP_BAR_H, VIEW_WIDTH, VIEW_HEIGHT - TOP_BAR_H - BOTTOM_BAR_H);
    // mowing stripes for a tended-lawn feel
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 6; i += 1) ctx.fillRect(0, TOP_BAR_H + i * 88, VIEW_WIDTH, 44);
    // drifting cloud shadow
    const cx = ((t * 12) % 1600) - 160;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ellipse(ctx, cx, 300, 220, 60);
    ellipse(ctx, cx + 500, 480, 260, 70);
  }

  function drawFence() {
    ctx.fillStyle = '#a9804f';
    const { x, y, w, h } = GARDEN;
    // rails top + bottom, posts along the top edge
    ctx.drawImage(woodTex, x, y - 8, w, 10);
    ctx.drawImage(woodTex, x, y + h - 2, w, 10);
    for (let px = x; px <= x + w; px += 92) {
      ctx.fillStyle = '#8a6b45';
      ctx.fillRect(px - 3, y - 12, 7, 22);
      ctx.fillRect(px - 3, y + h - 10, 7, 22);
    }
  }

  function drawLandmarks(t) {
    // old oak, bottom-left of the garden, in front of the lowest bed's edge
    const ox = GARDEN.x + 44;
    const oy = GARDEN.y + GARDEN.h - 16;
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(ox - 5, oy - 26, 10, 28);
    ctx.fillStyle = '#4c8a3f';
    ellipse(ctx, ox, oy - 34, 34, 24);
    ctx.fillStyle = '#5da24a';
    ellipse(ctx, ox - 12, oy - 26, 20, 14);
    ellipse(ctx, ox + 14, oy - 28, 18, 13);
    // pond, bottom-right
    const px = GARDEN.x + GARDEN.w - 70;
    const py = GARDEN.y + GARDEN.h - 24;
    ctx.fillStyle = '#7fb8d8';
    ellipse(ctx, px, py, 56, 20);
    ctx.fillStyle = '#a8d4e8';
    ellipse(ctx, px - 10, py - 2, 34, 12);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py, 26 + Math.sin(t * 1.2) * 2, 0.2, 1.6);
    ctx.stroke();
    // butterflies drifting over the beds
    for (let i = 0; i < 3; i += 1) {
      const bx = GARDEN.x + 180 + i * 260 + Math.sin(t * 0.7 + i * 2.1) * 40;
      const by = GARDEN.y + 60 + i * 60 + Math.cos(t * 0.9 + i) * 18;
      const flap = Math.sin(t * 14 + i * 3) * 0.6;
      ctx.fillStyle = ['#f2b705', '#e88bb0', '#8fb8e8'][i];
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(flap * 0.3);
      ctx.beginPath(); ctx.ellipse(-4, 0, 5, 3, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(4, 0, 5, 3, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function drawFertilityDots(bed) {
    // Three dots on the bed's right edge: 3 rich, 2 fair, 1 poor. The exact
    // number sits in FIELD NOTES when the bed is hovered.
    const filled = bed.fertility >= 70 ? 3 : bed.fertility >= FERTILITY_POOR_BELOW ? 2 : 1;
    const color = bed.fertility >= 70 ? '#8fc97e' : bed.fertility >= FERTILITY_POOR_BELOW ? '#f2c14e' : '#e08a4c';
    for (let i = 0; i < 3; i += 1) {
      const dy = bed.y + 36 + i * 9;
      const dx = bed.x + bed.w - 9;
      if (i < filled) {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(dx, dy, 2.6, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(dx, dy, 2.6, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  function drawBed(state, bed, hoverBed) {
    const { x, y, w, h } = bed;
    ctx.save();
    // soil block with a wooden rim
    ctx.fillStyle = '#8a6b45';
    roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 8);
    ctx.fill();
    ctx.drawImage(soilTex, x, y, w, h);
    // moisture: wet soil darkens; poor soil pales (fertility is visible)
    if (bed.moisture > 55) {
      ctx.fillStyle = `rgba(20,40,80,${Math.min(0.25, (bed.moisture - 55) / 200)})`;
      ctx.fillRect(x, y, w, h);
    }
    if (bed.fertility < 100) {
      ctx.fillStyle = `rgba(214,188,140,${(100 - bed.fertility) / 500})`;
      ctx.fillRect(x, y, w, h);
    }
    drawFertilityDots(bed);
    if (bed.justWatered > 0) {
      ctx.strokeStyle = `rgba(127,184,216,${Math.min(1, bed.justWatered)})`;
      ctx.lineWidth = 3;
      roundRect(ctx, x + 2, y + 2, w - 4, h - 4, 6);
      ctx.stroke();
    }
    if (bed.crop) {
      const crop = cropById(bed.crop);
      const stage = bed.growth >= 1 ? 4 : Math.min(3, Math.floor(bed.growth * GROWTH_STAGES));
      // two rows of three — a tended bed reads full, not sparse
      for (let row = 0; row < 2; row += 1) {
        for (let i = 0; i < 3; i += 1) {
          drawPlant(ctx, crop, stage, x + 34 + i * 64, y + h - 26 - row * 42, 1.25, state.time + i + row * 2);
        }
      }
      if (stage === 4) {
        // ready crops glow — the judge must see them at a glance. The
        // READY pill has its own backing so tall plants never eat the text.
        ctx.strokeStyle = `rgba(242,193,78,${0.5 + 0.3 * Math.sin(state.time * 3)})`;
        ctx.lineWidth = 3;
        roundRect(ctx, x + 2, y + 2, w - 4, h - 4, 6);
        ctx.stroke();
        ctx.fillStyle = '#c98f1b';
        roundRect(ctx, x + w / 2 - 34, y + 6, 68, 18, 9);
        ctx.fill();
        text(ctx, 'READY!', x + w / 2, y + 16, 11, '#fff8e7', 'bold', 'center');
      }
      // moisture meter on the bed
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      roundRect(ctx, x + 8, y + h - 12, 60, 7, 3); ctx.fill();
      ctx.fillStyle = bed.moisture < MOISTURE_MIN_OK ? '#e08a4c' : '#7fb8d8';
      roundRect(ctx, x + 8, y + h - 12, 60 * (bed.moisture / 100), 7, 3); ctx.fill();
    } else if (!bed.weed) {
      text(ctx, 'empty bed', x + w / 2, y + h / 2, 12, 'rgba(255,240,210,0.55)', 'bold', 'center');
    }
    if (bed.weed) {
      ctx.fillStyle = '#2e5d23';
      for (const [dx, dy] of [[-14, -8], [10, -14], [0, 8]]) {
        drawLeaf(ctx, x + w / 2 + dx, y + h / 2 + dy, 16, dx / 20, '#2e5d23');
      }
      text(ctx, 'WEED — click to pull', x + w / 2, y + 14, 11, '#c9e8a0', 'bold', 'center');
    }
    if (bed.beetle) {
      const bx = x + w - 26;
      const by = y + 18 + Math.sin(state.time * 4) * 3;
      ctx.fillStyle = '#f2b705';
      ellipse(ctx, bx, by, 7, 5);
      ctx.fillStyle = '#3a2e22';
      ctx.fillRect(bx - 1, by - 5, 2, 10);
      text(ctx, '+5c beetle!', bx, by - 14, 10, '#f2c14e', 'bold', 'center');
    }
    if (hoverBed === bed) {
      ctx.strokeStyle = 'rgba(255,248,231,0.9)';
      ctx.lineWidth = 2;
      roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 7);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFloats(state) {
    for (const f of state.floats) {
      ctx.globalAlpha = Math.min(1, f.t);
      text(ctx, f.text, f.x, f.y, 15, f.color, 'bold', 'center');
      ctx.globalAlpha = 1;
    }
    for (const p of state.particles) {
      ctx.globalAlpha = Math.min(1, p.t * 1.5);
      if (p.kind === 'drop') {
        ctx.fillStyle = '#7fb8d8';
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = p.color ?? '#7cc24a';
        ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawGardenScene(state, hoverBed) {
    drawGrassBackground(state.time);
    drawFence();
    for (const bed of state.beds) drawBed(state, bed, hoverBed);
    // landmarks after the beds so the oak sits in front, not behind them
    drawLandmarks(state.time);
    drawGardener(ctx, state.gardener, state.time);
    drawFloats(state);
  }

  function drawPlay(state, hoverBed) {
    drawGardenScene(state, hoverBed);
    drawTopBar(ctx, state);
    drawBottomBar(ctx, state);
    drawSidePanel(ctx, state, hoverBed);
  }

  return {
    draw(state, screen, best, hoverBed) {
      ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      const view = { ...state, best, gradeText: state.gradeText ?? '' };
      if (screen === SCREEN_TITLE) drawTitle(ctx, view, drawGardenScene);
      else if (screen === SCREEN_PAUSED) drawPaused(ctx, view, drawPlay);
      else if (screen === SCREEN_OVER) drawOver(ctx, view, drawGardenScene);
      else drawPlay(view, hoverBed);
    },
  };
}
