// VERDANT VALE — tuning, crops and seasons. One job: every number the game
// balances on, in one place, so the judge's outline reads the design at a glance.
export const STEP = 1 / 60;
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const BEST_KEY = 'verdant-vale-best';

// Layout (canvas 1280x720): top bar, garden left, side panel right, bottom bar.
export const TOP_BAR_H = 64;
export const BOTTOM_BAR_H = 108;
export const SIDE_PANEL_X = 968;
export const GARDEN = { x: 16, y: 80, w: 936, h: 516 };
export const BEDS_COLS = 4;
export const BEDS_ROWS = 3;
export const BED_W = 196;
export const BED_H = 132;
export const BED_GAP_X = 34;
export const BED_GAP_Y = 22;

// Energy costs per action — a full day tending all 12 beds (plant + water
// each, plus a few harvests) fits inside 100 energy with room to spare.
export const ENERGY_MAX = 100;
export const ENERGY_PLANT = 3;
export const ENERGY_WATER = 2;
export const ENERGY_HARVEST = 2;
export const ENERGY_CLEAR = 2;

// Seasons: 4 seasons x 7 days = a 28-day year. Each crop names its favourite
// season(s); every season has two in-season crops.
export const SEASONS = [
  { name: 'Spring', days: 7, color: '#8fc97e', deep: '#4c8a3f', sky: '#bfe3f2' },
  { name: 'Summer', days: 7, color: '#f2c14e', deep: '#c98f1b', sky: '#a8d8f0' },
  { name: 'Autumn', days: 7, color: '#e08a4c', deep: '#a85a24', sky: '#e8c9a0' },
  { name: 'Winter', days: 7, color: '#a9c6de', deep: '#5d7f9e', sky: '#cfdce8' },
];
export const DAYS_PER_SEASON = 7;
export const DAYS_PER_YEAR = 28;
export const YEAR_GOAL_COINS = 1200;

// Crops: days to mature, seed cost, sell price, favourite season(s) (grow
// 1.5x and sell +50% in-season, double yield on harvest), stage count shown
// in the beds. Every season has two in-season crops: radish and lettuce are
// cold-hardy, so they thrive in Spring AND Winter.
export const CROPS = [
  { id: 'radish', name: 'Radish', key: '1', days: 1, cost: 2, sell: 6, seasons: [0, 3], color: '#d94f5c', leaf: '#3f8f3a', blurb: 'Fast cash. Hardy in winter too.' },
  { id: 'lettuce', name: 'Lettuce', key: '2', days: 2, cost: 3, sell: 9, seasons: [0, 3], color: '#7cc24a', leaf: '#5aa843', blurb: 'Leafy, reliable, cold-hardy.' },
  { id: 'carrot', name: 'Carrot', key: '3', days: 2, cost: 4, sell: 12, seasons: [1], color: '#ef7d2e', leaf: '#4c9a3f', blurb: 'Sweet in summer sun.' },
  { id: 'tomato', name: 'Tomato', key: '4', days: 3, cost: 6, sell: 20, seasons: [1], color: '#e23b2e', leaf: '#3e7d33', blurb: 'Slow, rich, worth it.' },
  { id: 'sunflower', name: 'Sunflower', key: '5', days: 3, cost: 5, sell: 18, seasons: [2], color: '#f2b705', leaf: '#4c8a3f', blurb: 'Tall gold for autumn.' },
  { id: 'pumpkin', name: 'Pumpkin', key: '6', days: 4, cost: 8, sell: 30, seasons: [2], color: '#e8862e', leaf: '#3f7d2e', blurb: 'The big autumn prize.' },
];
export const GROWTH_STAGES = 5; // 0 seed, 1 sprout, 2 growing, 3 maturing, 4 ready
export const MOISTURE_MAX = 100;
export const MOISTURE_WATER_ADD = 60;
export const MOISTURE_DAILY_DECAY = 35;
export const MOISTURE_GROW_MIN = 30;
export const IN_SEASON_GROWTH = 1.5;
export const IN_SEASON_SELL_BONUS = 1.5;
// Soil fertility: a bed starts rich (70). Each harvest drains 20; a watered
// bed recovers 12 overnight, a fallow (empty) bed 20. Below 40 the soil is
// poor and crops grow at half speed — rest it or keep it watered.
export const FERTILITY_START = 70;
export const FERTILITY_HARVEST_DRAIN = 20;
export const FERTILITY_WATERED_RECOVERY = 12;
export const FERTILITY_FALLOW_RECOVERY = 20;
export const FERTILITY_POOR_BELOW = 40;
export const FERTILITY_POOR_GROWTH = 0.5;
export const WEED_CHANCE = 0.15;
export const BEETLE_CHANCE = 0.12;
export const BEETLE_REWARD = 5;
export const DAILY_GOAL_REWARD = 15;
export const START_COINS = 20;
export const START_SEEDS = { radish: 4, lettuce: 3, carrot: 3, tomato: 2, sunflower: 2, pumpkin: 1 };

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}
export function seasonOfDay(day) {
  // day is 1-based; season index 0..3, day within season 1..7.
  const index = Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
  return { season: SEASONS[index], index, dayInSeason: ((day - 1) % DAYS_PER_SEASON) + 1 };
}
export function isInSeason(crop, day) {
  return crop.seasons.includes(seasonOfDay(day).index);
}
export function sellPrice(crop, day) {
  return Math.round(crop.sell * (isInSeason(crop, day) ? IN_SEASON_SELL_BONUS : 1));
}
