/**
 * systems/evo-rules.js —— 游戏层进化等级覆盖（S13 定案）
 *
 * 引擎原表（engine/data/evolutions.js）的等级是 2/3/4/5/6，直接沿用会让
 * 精灵在训练系统还没解锁时就进入最终形态。这里在运行时按进化链深度重写：
 *   - 三段进化：第一段 Lv15，最终段 Lv48
 *   - 两段进化：第一段 Lv28
 * 九地区共用 Lv.1–100：第一进化在关都、最终进化在神奥，
 * 避免最终形态在城都就顶掉后续地区的战力空间。
 * 达到门槛后仍需玩家在详情页手动点「进化」，不会自动进化。
 *
 * 只改 level，保留原 to（分支路线、进化目标）不变。
 * 必须在任何 UI/结算读取 EVOLUTIONS[dex].level 之前执行；app.js 顶层导入即可。
 */
import { EVOLUTIONS } from "../../engine/data/evolutions.js?v=770";

const targets = new Set();
for (const ev of Object.values(EVOLUTIONS)) {
  for (const dex of ev.to) targets.add(Number(dex));
}

for (const [key, ev] of Object.entries(EVOLUTIONS)) {
  const dex = Number(key);
  const firstOfThree = ev.to.some((next) => EVOLUTIONS[next]);
  const hasParent = targets.has(dex);
  ev.level = firstOfThree ? 15 : hasParent ? 48 : 28;
}
