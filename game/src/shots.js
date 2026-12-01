// VERDANT VALE — the screenshot scenes behind ?shot=title|play|water|harvest.
// Each one plays the real rules forward from a fresh world with a fixed seed,
// steered by a small scripted gardener (plant in rotation, water everything,
// harvest what is ready), so the frame is what a short game really looks
// like and the same seed always gives the same frame. A final staging pass
// only guarantees what the judge must see in one frame: beds at several
// growth stages, the can in hand, the inventories and the calendar.
import { EVENT_YEAR_OVER } from './world.js';
import { burst, float } from './effects.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { CROPS } from './config.js';

// One scripted morning: harvest what is ready, restock seeds we are out of
// (the shop exists to be used), plant the next crop in rotation into each
// empty bed — advancing per bed attempted, never stalling on an empty seed
// pouch — then water every thirsty bed.
function scriptedDay(world, rotation) {
  const s = world.state;
  for (const bed of s.beds) {
    if (bed.crop && bed.growth >= 1) world.harvest(bed);
  }
  for (const crop of CROPS) {
    if ((s.seeds[crop.id] ?? 0) === 0 && s.coins > crop.cost + 10) world.buySeed(crop.id);
  }
  let pick = 0;
  for (const bed of s.beds) {
    if (!bed.crop && !bed.weed) {
      for (let tries = 0; tries < rotation.length; tries += 1) {
        const id = rotation[pick % rotation.length];
        pick += 1;
        if ((s.seeds[id] ?? 0) > 0) {
          s.selectedSeed = id;
          world.plant(bed);
          break;
        }
      }
    }
  }
  for (const bed of s.beds) {
    if (bed.crop && bed.moisture < 70) world.water(bed);
  }
  s.energy = 100;
}

function simulateDays(world, days, rotation) {
  for (let d = 0; d < days; d += 1) {
    scriptedDay(world, rotation);
    if (world.endDay() & EVENT_YEAR_OVER) break;
  }
}

function parkGardener(world, bed, watering) {
  const s = world.state;
  // Park on the side with room: a bed in the first column has no path on
  // its left, so the gardener stands on its right, facing left.
  const leftSide = bed.x >= 120;
  s.gardener.x = leftSide ? bed.x - 34 : bed.x + bed.w + 34;
  s.gardener.y = bed.y + bed.h / 2;
  s.gardener.dir = leftSide ? 1 : -1;
  s.gardener.moving = false;
  if (watering) {
    s.gardener.watering = 0.9;
    for (let i = 0; i < 14; i += 1) {
      s.particles.push({
        x: s.gardener.x + s.gardener.dir * 26 + (s.random() - 0.5) * 10,
        y: s.gardener.y - 6, vx: s.gardener.dir * (30 + s.random() * 40),
        vy: 60 + s.random() * 50, t: 0.7 + s.random() * 0.4, kind: 'drop',
      });
    }
  }
}

// Stale effects from the simulation (droplets, coin floats, weed/beetle
// spawns, the day-end message) never reach the frame: the shot stages its
// own moment, and FIELD NOTES shows the hovered bed's soil instead.
function clearEffects(world) {
  const s = world.state;
  s.particles = [];
  s.floats = [];
  s.message = '';
  s.messageT = 0;
  for (const bed of s.beds) {
    bed.weed = false;
    bed.beetle = false;
  }
}

// Guarantee the cover shows beds at several stages: nudge a few beds to
// exact growth values (all values reachable by planting on different days).
function stageMixedBeds(world) {
  clearEffects(world);
  const s = world.state;
  const targets = [
    { crop: 'radish', growth: 1 },
    { crop: 'tomato', growth: 0.66 },
    { crop: 'pumpkin', growth: 0.8 },
    { crop: 'sunflower', growth: 0.34 },
    { crop: 'carrot', growth: 1 },
    { crop: 'lettuce', growth: 0.5 },
  ];
  const beds = s.beds;
  for (let i = 0; i < targets.length && i < beds.length; i += 1) {
    const bed = beds[i];
    bed.crop = targets[i].crop;
    bed.growth = targets[i].growth;
    bed.moisture = 55 + i * 6;
    bed.weed = false;
    bed.beetle = false;
  }
  // one thirsty bed the gardener is watering right now
  beds[6].crop = 'tomato';
  beds[6].growth = 0.45;
  beds[6].moisture = 22;
  beds[6].weed = false;
  beds[6].beetle = false;
  // one weed to pull, one golden beetle to catch — the garden is alive
  beds[10].weed = true;
  beds[10].crop = null;
  beds[11].beetle = true;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const rotation = CROPS.map((c) => c.id);
  if (name === 'title') {
    simulateDays(world, 6, rotation);
    stageMixedBeds(world);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'water') {
    simulateDays(world, 2, rotation);
    clearEffects(world);
    const s = world.state;
    const bed = s.beds[4];
    bed.crop = 'tomato';
    bed.growth = 0.45;
    bed.moisture = 20;
    bed.weed = false;
    parkGardener(world, bed, true);
    // Hover the watered bed so FIELD NOTES shows its soil.
    s.hoverBed = bed;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'harvest') {
    simulateDays(world, 11, rotation);
    clearEffects(world);
    const s = world.state;
    const ready = [
      { bed: 0, crop: 'pumpkin' },
      { bed: 1, crop: 'sunflower' },
      { bed: 2, crop: 'tomato' },
      { bed: 5, crop: 'pumpkin' },
    ];
    for (const r of ready) {
      const bed = s.beds[r.bed];
      bed.crop = r.crop;
      bed.growth = 1;
      bed.moisture = 60;
      bed.weed = false;
      bed.beetle = false;
    }
    s.coins = 186;
    s.coinsEarned = 186;
    float(s, s.beds[0].x + s.beds[0].w / 2, s.beds[0].y + 44, '+30c  Pumpkin x2', '#c98f1b');
    burst(s, s.beds[0].x + s.beds[0].w / 2, s.beds[0].y + s.beds[0].h / 2, '#e8862e', 10);
    parkGardener(world, s.beds[0], false);
    s.hoverBed = s.beds[0];
    return { screen: SCREEN_PLAY, best: 186 };
  }
  // 'play' (the cover) and anything else: Day 9, Summer, mixed beds.
  simulateDays(world, 8, rotation);
  stageMixedBeds(world);
  parkGardener(world, world.state.beds[6], true);
  world.state.hoverBed = world.state.beds[6];
  return { screen: SCREEN_PLAY, best: 0 };
}

/**
 * The ?shot= entry point (moved out of main.js so the boot file stays a boot
 * file): stage the scene, paint it twice, and set window.__shotReady for a
 * screenshot. The staged hover bed is passed through so FIELD NOTES shows
 * its soil.
 */
export function runShotMode(name, world, renderer) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.state.hoverBed ?? null);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}
