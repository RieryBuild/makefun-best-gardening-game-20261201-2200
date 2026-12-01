// VERDANT VALE — the year-end grade. One job: turn coins earned into a rank.
import { YEAR_GOAL_COINS } from './config.js';

export function gradeYear(coinsEarned) {
  if (coinsEarned >= YEAR_GOAL_COINS) return 'S — Master Gardener';
  if (coinsEarned >= 800) return 'A — Fine Harvest';
  if (coinsEarned >= 500) return 'B — Growing Strong';
  if (coinsEarned >= 250) return 'C — Green Shoots';
  return 'D — Keep Digging';
}
