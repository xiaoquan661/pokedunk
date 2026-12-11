/**
 * systems/xp.js —— 通用经验结算（S16）
 * 与 bag.js / settle.js 的升级循环同款：加经验 → 连续升级 → 每级 2 点自由训练。
 * 升级不再随机加属性，全部由玩家手动分配。
 * 进化不再自动触发，由玩家在详情页手动进化。
 * 供训练草地等非比赛来源复用，避免第三份实现走样。
 */
import { xpToNext, getPokemon } from "../../engine/readable/play-core.js?v=816";
import { FREE_POINTS_PER_LEVEL } from "../../engine/growth.js?v=816";
import { starCapOf } from "./stars.js?v=816";
import { trainHeadroom } from "./build.js?v=816";

/** 给一只精灵加经验：按“一只精灵”汇总，多级只出一条播报；anims 可选，供赛后升级弹窗队列 */
export function grantXp(save, monId, mon, amount, anims = null) {
  const events = [];
  if (!mon || amount <= 0) return events;
  const fromLevel = mon.level;
  const cap = starCapOf(mon);
  let awarded = 0;
  mon.xp = (mon.xp || 0) + amount;
  while (mon.xp >= xpToNext(mon.level)) {
    if (mon.level >= cap) {
      // 达到星级上限后经验最多存到下一级所需 −1；升星后下一次获得经验自动补升
      mon.xp = Math.min(mon.xp, Math.max(0, xpToNext(mon.level) - 1));
      break;
    }
    mon.xp -= xpToNext(mon.level);
    mon.level++;
    mon.train ||= { points: 0, stats: {}, bank: 0, free: 0, freeEarned: 0, paid: 0, adEarned: 0 };
    // 只发放“还能实际加到属性上”的点；八项接近 99 时不再堆积无处可用的自由点
    const unspent = (mon.train.free || 0) + (mon.train.bank || 0);
    const award = Math.min(FREE_POINTS_PER_LEVEL, Math.max(0, trainHeadroom(mon) - unspent));
    mon.train.free = (mon.train.free || 0) + award;
    mon.train.freeEarned = (mon.train.freeEarned || 0) + award;
    awarded += award;
  }
  if (mon.level > fromLevel) {
    const levels = mon.level - fromLevel;
    const points = awarded;
    const pointText = points > 0 ? ` · 自由训练点 +${points}` : " · 能力接近上限，未再发放自由点";
    events.push(`${getPokemon(mon.dex).name} 升了 ${levels} 级（Lv.${fromLevel} → Lv.${mon.level}）${pointText}`);
    anims?.push({ type: "levelup", monId, dex: mon.dex, fromLevel, toLevel: mon.level, levels, points, growth: [] });
  }
  return events;
}
