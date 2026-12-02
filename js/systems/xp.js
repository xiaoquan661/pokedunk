/**
 * systems/xp.js —— 通用经验结算（S16）
 * 与 bag.js / settle.js 的升级循环同款：加经验 → 连续升级 → 每级 2 点自由训练。
 * 升级不再随机加属性，全部由玩家手动分配。
 * 进化不再自动触发，由玩家在详情页手动进化。
 * 供训练草地等非比赛来源复用，避免第三份实现走样。
 */
import { xpToNext, getPokemon } from "../../engine/readable/play-core.js?v=752";
import { FREE_POINTS_PER_LEVEL } from "../../engine/growth.js?v=752";
import { levelCapOf } from "../journey/regions.js?v=752";

/** 给一只精灵加经验：按“一只精灵”汇总，多级只出一条播报；anims 可选，供赛后升级弹窗队列 */
export function grantXp(save, monId, mon, amount, anims = null) {
  const events = [];
  if (!mon || amount <= 0) return events;
  const fromLevel = mon.level;
  const cap = levelCapOf(save);
  mon.xp = (mon.xp || 0) + amount;
  while (mon.xp >= xpToNext(mon.level)) {
    if (mon.level >= cap) {
      // 满级后经验最多存到下一级所需 −1；拿到徽章后下一次获得经验自动补升
      mon.xp = Math.min(mon.xp, Math.max(0, xpToNext(mon.level) - 1));
      break;
    }
    mon.xp -= xpToNext(mon.level);
    mon.level++;
    mon.train ||= { points: 0, stats: {}, bank: 0, free: 0, freeEarned: 0, paid: 0, adEarned: 0 };
    mon.train.free = (mon.train.free || 0) + FREE_POINTS_PER_LEVEL;
    mon.train.freeEarned = (mon.train.freeEarned || 0) + FREE_POINTS_PER_LEVEL;
  }
  if (mon.level > fromLevel) {
    const levels = mon.level - fromLevel;
    const points = levels * FREE_POINTS_PER_LEVEL;
    events.push(`${getPokemon(mon.dex).name} 升了 ${levels} 级（Lv.${fromLevel} → Lv.${mon.level}）· 自由训练点 +${points}`);
    anims?.push({ type: "levelup", monId, dex: mon.dex, fromLevel, toLevel: mon.level, levels, points, growth: [] });
  }
  return events;
}
