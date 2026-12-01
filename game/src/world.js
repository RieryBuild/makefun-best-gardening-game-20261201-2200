// VERDANT VALE — the garden itself. One job: state + rules (beds, crops,
// water and soil, days and seasons, goals, coins). No drawing here.
import {
  BEDS_COLS, BEDS_ROWS, BED_W, BED_H, BED_GAP_X, BED_GAP_Y, GARDEN,
  CROPS, START_COINS, START_SEEDS, ENERGY_MAX, ENERGY_PLANT, ENERGY_WATER,
  ENERGY_HARVEST, ENERGY_CLEAR, MOISTURE_MAX, MOISTURE_WATER_ADD,
  MOISTURE_DAILY_DECAY, MOISTURE_GROW_MIN, IN_SEASON_GROWTH, WEED_CHANCE,
  BEETLE_CHANCE, BEETLE_REWARD, DAILY_GOAL_REWARD, DAYS_PER_YEAR,
  FERTILITY_START, FERTILITY_HARVEST_DRAIN, FERTILITY_WATERED_RECOVERY,
  FERTILITY_FALLOW_RECOVERY, FERTILITY_POOR_BELOW, FERTILITY_POOR_GROWTH,
  seasonOfDay, isInSeason, sellPrice, cropById,
} from './config.js';
import { burst, float, say } from './effects.js';
import { gradeYear } from './scoring.js';

export const EVENT_NONE = 0;
export const EVENT_PLANTED = 1;
export const EVENT_WATERED = 2;
export const EVENT_HARVESTED = 4;
export const EVENT_DAY = 8;
export const EVENT_YEAR_OVER = 16;
export const EVENT_GOAL = 32;
export const EVENT_BEETLE = 64;
export const EVENT_ERROR = 128;

export const STEP = 1 / 60;

function emptyBed(col, row) {
  return {
    col, row,
    x: GARDEN.x + 14 + col * (BED_W + BED_GAP_X),
    y: GARDEN.y + 14 + row * (BED_H + BED_GAP_Y),
    w: BED_W, h: BED_H,
    crop: null, growth: 0, moisture: 45, fertility: FERTILITY_START,
    weed: false, beetle: false,
    justWatered: 0, justHarvested: 0, sparkle: 0,
  };
}

function newDailyGoal(state) {
  const crop = CROPS[Math.floor(state.random() * CROPS.length)];
  const count = crop.days <= 1 ? 3 : 2;
  return { cropId: crop.id, count, done: 0, reward: DAILY_GOAL_REWARD };
}

export function createWorld(random) {
  const world = {
    random,
    state: null,
    reset() {
      const beds = [];
      for (let row = 0; row < BEDS_ROWS; row += 1) {
        for (let col = 0; col < BEDS_COLS; col += 1) beds.push(emptyBed(col, row));
      }
      this.state = {
        day: 1,
        random,
        coins: START_COINS,
        coinsEarned: 0,
        energy: ENERGY_MAX,
        seeds: { ...START_SEEDS },
        harvest: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
        beds,
        selectedSeed: 'radish',
        dailyGoal: null,
        seasonGoalCoins: 0,
        seasonGoalTarget: 120,
        goalsDone: 0,
        harvests: 0,
        planted: 0,
        watered: 0,
        gardener: { x: GARDEN.x + 480, y: GARDEN.y + 430, dir: 1, moving: false, bob: 0, watering: 0 },
        particles: [],
        floats: [],
        message: '',
        messageT: 0,
        muted: false,
        hoverBed: null,
        time: 0,
      };
      this.state.dailyGoal = newDailyGoal(this.state);
      this.state.seasonGoalCoins = 0;
    },
    bedAt(px, py) {
      for (const bed of this.state.beds) {
        if (px >= bed.x && px <= bed.x + bed.w && py >= bed.y && py <= bed.y + bed.h) return bed;
      }
      return null;
    },
    nearestBed() {
      const g = this.state.gardener;
      let best = null;
      let bestD = Infinity;
      for (const bed of this.state.beds) {
        const cx = bed.x + bed.w / 2;
        const cy = bed.y + bed.h / 2;
        const d = Math.hypot(cx - g.x, cy - g.y);
        if (d < bestD) { bestD = d; best = bed; }
      }
      return bestD < 190 ? best : null;
    },
    canAfford(cost) {
      return this.state.coins >= cost;
    },
    // --- actions (each answers at once; the renderer shows the result) ---
    plant(bed) {
      const s = this.state;
      if (!bed || bed.crop || bed.weed) return EVENT_ERROR;
      if ((s.seeds[s.selectedSeed] ?? 0) <= 0) { say(s, `No ${cropById(s.selectedSeed).name} seeds — buy more in the shop.`); return EVENT_ERROR; }
      if (s.energy < ENERGY_PLANT) { say(s, 'Out of energy — sleep (N) to rest.'); return EVENT_ERROR; }
      s.seeds[s.selectedSeed] -= 1;
      bed.crop = s.selectedSeed;
      bed.growth = 0;
      bed.moisture = Math.max(bed.moisture, 40);
      s.energy -= ENERGY_PLANT;
      s.planted += 1;
      burst(s, bed.x + bed.w / 2, bed.y + bed.h / 2, '#7cc24a', 8);
      say(s, `Planted ${cropById(bed.crop).name}. Water it to wake it up.`);
      return EVENT_PLANTED;
    },
    water(bed) {
      const s = this.state;
      if (!bed || !bed.crop) return EVENT_ERROR;
      if (s.energy < ENERGY_WATER) { say(s, 'Out of energy — sleep (N) to rest.'); return EVENT_ERROR; }
      bed.moisture = Math.min(MOISTURE_MAX, bed.moisture + MOISTURE_WATER_ADD);
      bed.justWatered = 1.2;
      s.energy -= ENERGY_WATER;
      s.watered += 1;
      s.gardener.watering = 0.9;
      for (let i = 0; i < 14; i += 1) {
        s.particles.push({
          x: s.gardener.x + s.gardener.dir * 26 + (s.random() - 0.5) * 10,
          y: s.gardener.y - 6, vx: s.gardener.dir * (30 + s.random() * 40),
          vy: 60 + s.random() * 50, t: 0.7 + s.random() * 0.4, kind: 'drop',
        });
      }
      say(s, 'Watered. The soil drinks it in — growth carries to tomorrow.');
      return EVENT_WATERED;
    },
    harvest(bed) {
      const s = this.state;
      if (!bed || !bed.crop || bed.growth < 1) return EVENT_ERROR;
      if (s.energy < ENERGY_HARVEST) { say(s, 'Out of energy — sleep (N) to rest.'); return EVENT_ERROR; }
      const crop = cropById(bed.crop);
      const price = sellPrice(crop, s.day);
      const yieldCount = isInSeason(crop, s.day) ? 2 : 1;
      s.coins += price;
      s.coinsEarned += price;
      s.seasonGoalCoins += price;
      s.harvest[bed.crop] += yieldCount;
      s.harvests += yieldCount;
      s.energy -= ENERGY_HARVEST;
      // A harvest drains the bed: soil is a resource, not a free refill.
      bed.fertility = Math.max(0, bed.fertility - FERTILITY_HARVEST_DRAIN);
      bed.justHarvested = 1.0;
      float(s, bed.x + bed.w / 2, bed.y + 10, `+${price}c  ${crop.name} x${yieldCount}`, '#c98f1b');
      burst(s, bed.x + bed.w / 2, bed.y + bed.h / 2, crop.color, 10);
      if (s.dailyGoal.cropId === bed.crop && s.dailyGoal.done < s.dailyGoal.count) {
        s.dailyGoal.done += 1;
        if (s.dailyGoal.done >= s.dailyGoal.count) {
          s.coins += s.dailyGoal.reward;
          s.coinsEarned += s.dailyGoal.reward;
          s.goalsDone += 1;
          say(s, `Daily goal done! +${s.dailyGoal.reward}c bonus.`);
          bed.crop = null; bed.growth = 0;
          return EVENT_HARVESTED | EVENT_GOAL;
        }
      }
      say(s, `Harvested ${crop.name} for ${price}c${yieldCount > 1 ? ' — in season, double yield!' : '.'}`);
      bed.crop = null;
      bed.growth = 0;
      return EVENT_HARVESTED;
    },
    clearWeed(bed) {
      const s = this.state;
      if (!bed || !bed.weed) return EVENT_ERROR;
      if (s.energy < ENERGY_CLEAR) { say(s, 'Out of energy — sleep (N) to rest.'); return EVENT_ERROR; }
      bed.weed = false;
      s.energy -= ENERGY_CLEAR;
      say(s, 'Weed pulled. The bed is free again.');
      return EVENT_PLANTED;
    },
    catchBeetle(bed) {
      const s = this.state;
      if (!bed || !bed.beetle) return EVENT_ERROR;
      bed.beetle = false;
      s.coins += BEETLE_REWARD;
      s.coinsEarned += BEETLE_REWARD;
      float(s, bed.x + bed.w / 2, bed.y + 10, `Golden beetle! +${BEETLE_REWARD}c`, '#c98f1b');
      return EVENT_BEETLE;
    },
    buySeed(cropId) {
      const s = this.state;
      const crop = cropById(cropId);
      if (!crop || s.coins < crop.cost) { say(s, `Not enough coins for ${crop?.name ?? 'that'} seeds.`); return EVENT_ERROR; }
      s.coins -= crop.cost;
      s.seeds[cropId] = (s.seeds[cropId] ?? 0) + 1;
      say(s, `Bought 1 ${crop.name} seed (${crop.cost}c).`);
      return EVENT_PLANTED;
    },
    // One tap on a bed does the obvious thing: harvest if ready, clear a
    // weed, catch a beetle, water if thirsty, plant if empty.
    interact(bed) {
      if (!bed) return EVENT_NONE;
      if (bed.beetle) return this.catchBeetle(bed);
      if (bed.weed) return this.clearWeed(bed);
      if (bed.crop && bed.growth >= 1) return this.harvest(bed);
      if (bed.crop && bed.moisture < 70) return this.water(bed);
      if (!bed.crop) return this.plant(bed);
      if (bed.crop && bed.moisture >= 70) { say(this.state, 'This bed is watered — it grows overnight.'); return EVENT_NONE; }
      return EVENT_NONE;
    },
    // --- the day ends cleanly: growth, drying soil, weeds, beetles, goals ---
    endDay() {
      const s = this.state;
      const today = seasonOfDay(s.day);
      for (const bed of s.beds) {
        if (bed.crop) {
          const crop = cropById(bed.crop);
          const wasWatered = bed.moisture >= MOISTURE_GROW_MIN;
          if (wasWatered) {
            let rate = (1 / crop.days) * (isInSeason(crop, s.day) ? IN_SEASON_GROWTH : 1);
            // Poor soil halves growth — the fertility system, not a hidden tax.
            if (bed.fertility < FERTILITY_POOR_BELOW) rate *= FERTILITY_POOR_GROWTH;
            bed.growth = Math.min(1, bed.growth + rate);
          }
          bed.moisture = Math.max(0, bed.moisture - MOISTURE_DAILY_DECAY);
          // Tended soil recovers overnight; neglected soil stays poor.
          if (wasWatered) {
            bed.fertility = Math.min(100, bed.fertility + FERTILITY_WATERED_RECOVERY);
          }
        } else {
          // A fallow bed rests and rebuilds its soil.
          bed.fertility = Math.min(100, bed.fertility + FERTILITY_FALLOW_RECOVERY);
          if (!bed.weed && s.random() < WEED_CHANCE) bed.weed = true;
        }
        if (!bed.beetle && s.random() < BEETLE_CHANCE) bed.beetle = true;
        bed.justWatered = 0;
        bed.justHarvested = 0;
      }
      s.day += 1;
      s.energy = ENERGY_MAX;
      s.dailyGoal = newDailyGoal(s);
      const next = seasonOfDay(s.day);
      if (next.index !== today.index) {
        s.seasonGoalCoins = 0;
        say(s, `A new season — ${next.season.name}! ${next.season.name} crops grow faster and sell for more.`);
      } else {
        say(s, `Day ${s.day} — ${next.season.name}. The garden kept what you gave it.`);
      }
      if (s.day > DAYS_PER_YEAR) return EVENT_DAY | EVENT_YEAR_OVER;
      return EVENT_DAY;
    },
    // --- per-frame advance (fixed 1/60 s steps) ---
    step(dt, moveX, moveY) {
      const s = this.state;
      s.time += dt;
      const g = s.gardener;
      const speed = 170;
      const nx = g.x + moveX * speed * dt;
      const ny = g.y + moveY * speed * dt;
      g.moving = moveX !== 0 || moveY !== 0;
      if (g.moving) {
        g.dir = moveX !== 0 ? Math.sign(moveX) : g.dir;
        g.bob += dt * 10;
      }
      g.x = Math.max(GARDEN.x + 20, Math.min(GARDEN.x + GARDEN.w - 20, nx));
      g.y = Math.max(GARDEN.y + 24, Math.min(GARDEN.y + GARDEN.h - 20, ny));
      if (g.watering > 0) g.watering -= dt;
      if (s.messageT > 0) s.messageT -= dt;
      for (const bed of s.beds) {
        if (bed.justWatered > 0) bed.justWatered -= dt;
        if (bed.justHarvested > 0) bed.justHarvested -= dt;
        if (bed.sparkle > 0) bed.sparkle -= dt;
      }
      for (let i = s.particles.length - 1; i >= 0; i -= 1) {
        const p = s.particles[i];
        p.t -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'drop') p.vy += 260 * dt;
        if (p.t <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.floats.length - 1; i >= 0; i -= 1) {
        const f = s.floats[i];
        f.t -= dt;
        f.y -= 26 * dt;
        if (f.t <= 0) s.floats.splice(i, 1);
      }
      return EVENT_NONE;
    },
    grade() {
      return gradeYear(this.state.coinsEarned);
    },
  };
  world.reset();
  return world;
}
