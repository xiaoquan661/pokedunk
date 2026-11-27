/**
 * journey/route-plan.js —— 道馆路线等级与经验预算（S102）
 * 每馆路线目标推进 2 级；经验预算按等级曲线反推，再分配到野生 / 训练家 / 馆主。
 */
import { xpToNext } from "../../engine/growth.js?v=709";

/** 各地区 8 馆的路线入口等级；出口 = 入口 + 2，最后一馆收在地区等级上限 */
const ENTRY_LEVELS_BY_REGION = {
  1: [4, 6, 8, 10, 12, 14, 16, 18],
  2: [22, 24, 26, 28, 30, 32, 35, 38],
};
const REGION_MAX_LEVEL = { 1: 20, 2: 40 };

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
  const exit = Math.min(REGION_MAX_LEVEL[regionNo] || 20, entry + 2);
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
