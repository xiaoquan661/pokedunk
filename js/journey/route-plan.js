/**
 * journey/route-plan.js —— 道馆路线等级与经验预算（S102 / S109）
 * 九地区共用 Lv.1–100 的重叠等级带；每馆路线目标推进 1–2 级。
 * 经验预算按等级曲线反推，再分配到野生 / 训练家 / 馆主。
 */
import { xpToNext } from "../../engine/growth.js?v=788";

/** 各地区 8 馆的路线入口等级；出口 = 入口 + 2，最后一馆收在地区等级上限 */
const ENTRY_LEVELS_BY_REGION = {
  1: [4, 6, 8, 10, 12, 14, 16, 18],
  2: [19, 21, 23, 24, 26, 28, 29, 31],
  3: [32, 34, 36, 37, 39, 40, 42, 43],
  4: [44, 46, 47, 49, 50, 52, 53, 54],
  5: [55, 56, 58, 59, 61, 62, 63, 64],
  6: [65, 66, 67, 68, 70, 71, 72, 73],
  7: [74, 75, 76, 77, 78, 79, 80, 81],
  8: [82, 83, 84, 85, 86, 87, 88, 89],
  9: [90, 91, 92, 93, 95, 96, 97, 98],
};
const REGION_MAX_LEVEL = { 1: 20, 2: 33, 3: 45, 4: 56, 5: 66, 6: 75, 7: 83, 8: 91, 9: 100 };

const clampVenue = (venue) => Math.max(0, Math.min(7, Number(venue) || 0));

function xpBetween(from, to) {
  let total = 0;
  for (let lv = from; lv < to; lv++) total += xpToNext(lv);
  return total;
}

/** 当前道馆的路线计划：入口/出口等级、总经验预算与各节点经验 */
export function routePlanFor(venue, regionNo = 1) {
  const i = clampVenue(venue);
  const levels = ENTRY_LEVELS_BY_REGION[regionNo] || ENTRY_LEVELS_BY_REGION[1];
  const entry = levels[i];
  const exit = Math.min(REGION_MAX_LEVEL[regionNo] || 100, entry + 2);
  const budget = xpBetween(entry, exit);
  const wildXp = Math.round(budget * 0.15);
  const trainerXp = Math.round(budget * 0.3);
  return {
    venue: i,
    entry,
    exit,
    budget,
    wildXp,
    trainerXp,
    leaderXp: Math.max(1, budget - wildXp * 2 - trainerXp),
  };
}

/** 野生关等级带：入口等级 ±1 */
export function routeWildBand(venue, regionNo = 1) {
  const plan = routePlanFor(venue, regionNo);
  return { min: Math.max(1, plan.entry - 1), max: plan.entry + 1 };
}
