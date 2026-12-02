/**
 * journey/gyms.js —— 八馆 + 四天王配置（pokedunk-v2）
 * 从 match-screen.js 抽出，供主线与比赛屏共用。
 */
import { LEAGUE_GYMS, buildPlayer, POKEMON_LIST } from "../../engine/readable/play-core.js?v=790";

const GYM_DEXES = {
  Rock: [95, 111, 74, 138, 247],
  Water: [7, 54, 79, 116, 183],
  Electric: [25, 81, 100, 172, 179],
  Grass: [1, 43, 69, 102, 191],
  Poison: [23, 42, 88, 109, 45],
  Psychic: [63, 96, 122, 97, 124],
  Fire: [4, 37, 58, 77, 126],
  Ground: [27, 51, 104, 231, 220],
  Ice: [124, 86, 87, 131, 91],
  Fighting: [56, 66, 106, 107, 236],
  Ghost: [92, 93, 94, 200, 302],
  Dragon: [147, 148, 149, 230, 635],
};

/** 八馆+四天王：原作馆主代表阵容（各取 5 只，含招牌精灵） */
export const GYM_ROSTERS = {
  // 小刚：岩石
  1: [74, 75, 95, 111, 140],   // 小拳石 / 隆隆石 / 大岩蛇 / 独角犀牛 / 化石盔
  // 小霞：水
  2: [120, 121, 118, 119, 60], // 海星星 / 宝石海星 / 角金鱼 / 金鱼王 / 蚊香蝌蚪
  // 马志士：电
  3: [100, 101, 81, 82, 26],   // 霹雳电球 / 顽皮雷弹 / 小磁怪 / 三合一磁怪 / 雷丘
  // 莉佳：草
  4: [43, 44, 45, 114, 71],    // 走路草 / 臭臭花 / 霸王花 / 蔓藤怪 / 大食花
  // 阿桔：毒
  5: [109, 110, 88, 89, 49],   // 瓦斯弹 / 双弹瓦斯 / 臭泥 / 臭臭泥 / 摩鲁蛾
  // 娜姿：超能
  6: [63, 64, 65, 122, 97],    // 凯西 / 勇基拉 / 胡地 / 魔墙人偶 / 引梦貘人
  // 夏伯：火
  7: [58, 59, 77, 78, 126],    // 卡蒂狗 / 风速狗 / 小火马 / 烈焰马 / 鸭嘴火兽
  // 坂木：地面
  8: [111, 112, 31, 34, 115],  // 独角犀牛 / 钻角犀兽 / 尼多后 / 尼多王 / 袋兽
  // 四天王联队
  elite: [131, 68, 94, 149, 130], // 拉普拉斯 / 怪力 / 耿鬼 / 快龙 / 暴鲤龙
};

/**
 * 九地区共用 Lv.1–100，馆主 OVR 也必须共用 55–99 的预算。
 * 每地区按「8 馆 + 四天王」留出一段，不能再用关都 60–81 → 城都 85–98 的写法，
 * 否则第三地区就会撞上 99 上限。
 */
export const GYM_TARGETS_BY_REGION = {
  kanto: [55, 57, 59, 61, 63, 65, 67, 70, 73],
  johto: [67, 69, 70, 72, 73, 75, 76, 77, 81],
  hoenn: [75, 77, 79, 80, 81, 82, 83, 84, 86],
  sinnoh: [81, 82, 83, 84, 85, 86, 87, 88, 90],
  unova: [85, 86, 87, 88, 89, 90, 91, 92, 93],
  kalos: [89, 90, 91, 92, 93, 94, 94, 95, 96],
  alola: [92, 93, 94, 95, 95, 96, 96, 97, 98],
  galar: [94, 95, 96, 96, 97, 97, 98, 98, 99],
  paldea: [96, 97, 97, 98, 98, 99, 99, 99, 99],
};
export const GYM_TARGETS = { 1: 55, 2: 57, 3: 59, 4: 61, 5: 63, 6: 65, 7: 67, 8: 70, elite: 73 };
export const GYM_BONUS = { 1: -7, 2: -9, 3: -12, 4: -5, 5: -5, 6: -9, 7: -6, 8: -7, elite: -10 };

/** 城都八馆 + 四天王阵容（原作代表阵容） */
const JOHTO_ROSTERS = {
  1: [16, 17, 164, 84, 22],      // 波波 / 比比鸟 / 猫头夜鹰 / 嘟嘟 / 大嘴雀
  2: [11, 14, 167, 168, 123],    // 铁甲蛹 / 铁壳蛹 / 圆丝蛛 / 阿利多斯 / 飞天螳螂
  3: [35, 36, 241, 203, 210],    // 皮皮 / 皮可西 / 大奶罐 / 麒麟奇 / 布鲁皇
  4: [92, 93, 94, 200, 197],     // 鬼斯 / 鬼斯通 / 耿鬼 / 梦妖 / 月伊布
  5: [57, 62, 67, 106, 107],     // 火爆猴 / 快泳蛙 / 豪力 / 飞腿郎 / 快拳郎
  6: [81, 82, 208, 205, 227],    // 小磁怪 / 三合一磁怪 / 大钢蛇 / 佛烈托斯 / 盔甲鸟
  7: [86, 87, 221, 91, 131],     // 小海狮 / 白海狮 / 长毛猪 / 刺甲贝 / 拉普拉斯
  8: [147, 148, 149, 230, 130],  // 迷你龙 / 哈克龙 / 快龙 / 刺龙王 / 暴鲤龙
  elite: [149, 230, 130, 248, 227], // 快龙 / 刺龙王 / 暴鲤龙 / 班基拉斯 / 盔甲鸟
};
/** 丰缘八馆 + 四天王阵容（原作代表阵容，S163） */
const HOENN_ROSTERS = {
  1: [74, 75, 299, 95, 111],       // 小拳石 / 隆隆石 / 朝北鼻 / 大岩蛇 / 独角犀牛
  2: [66, 67, 296, 297, 307],      // 腕力 / 豪力 / 幕下力士 / 铁掌力士 / 冥想力士
  3: [81, 82, 100, 101, 310],      // 小磁怪 / 三合一磁怪 / 霹雳电球 / 顽皮雷弹 / 雷电兽
  4: [218, 219, 322, 323, 324],    // 熔岩虫 / 熔岩蜗牛 / 呆火驼 / 煤炭龟 / 喷火驼
  5: [263, 264, 288, 289, 293],    // 蛇纹熊 / 直冲熊 / 过动猿 / 请假王 / 咕妞妞
  6: [276, 277, 333, 334, 279],    // 傲骨燕 / 大王燕 / 青绵鸟 / 七夕青鸟 / 大嘴鸥
  7: [337, 338, 344, 178, 282],    // 月石 / 太阳岩 / 念力土偶 / 天然鸟 / 沙奈朵
  8: [340, 342, 230, 350, 364],    // 鲶鱼王 / 铁螯龙虾 / 刺龙王 / 美纳斯 / 海魔狮
  elite: [359, 354, 362, 373, 376], // 阿勃梭鲁 / 诅咒娃娃 / 冰鬼护 / 暴飞龙 / 巨金怪
};
const GYM_BONUS_BY_REGION = {
  kanto: GYM_BONUS,
  // 城都目标 67 → 77，四天王 81；为丰缘及以后留出 78–99 的空间
  johto: { 1: 4, 2: 7, 3: 1, 4: -2, 5: -2, 6: 0, 7: 1, 8: 0, elite: -3 },
  // 丰缘目标 75 → 86；馆主基础阵容偏低，用正向加成贴近目标
  hoenn: { 1: 9, 2: 13, 3: 6, 4: 16, 5: 13, 6: 13, 7: 8, 8: 9, elite: 8 },
};
const GYM_ROSTERS_BY_REGION = { kanto: GYM_ROSTERS, johto: JOHTO_ROSTERS, hoenn: HOENN_ROSTERS };

const STAT_KEYS = ["spd", "sht", "ins", "pas", "def", "blk", "reb", "hnd"];

/** 按馆主配置挑 5 只；extra = 地区周目加成（全八维 +N） */
export function pickGymRoster(stage, types, extra = 0, regionId = "kanto") {
  const table = GYM_ROSTERS_BY_REGION[regionId] || GYM_ROSTERS;
  const dexes = table[stage] ?? GYM_DEXES[types[0]] ?? [];
  const pool = [];
  for (const d of dexes) if (!pool.includes(d)) pool.push(d);
  for (const p of POKEMON_LIST) if (pool.length < 5 && !pool.includes(p.dex)) pool.push(p.dex);
  const bonus = {};
  const b = ((GYM_BONUS_BY_REGION[regionId] || GYM_BONUS)[stage] ?? 0) + extra;
  if (b !== 0) for (const k of STAT_KEYS) bonus[k] = b;
  return pool.slice(0, 5).map((d) => buildPlayer(d, bonus));
}

/** gym 序号（"gym1".."gym8","elite"）→ LEAGUE_GYMS 行 */
export function gymOfStage(stage) {
  if (stage === "elite") return LEAGUE_GYMS.find((g) => g.elite);
  const n = Number(String(stage).replace("gym", ""));
  return LEAGUE_GYMS.find((g) => g.gym === n) ?? LEAGUE_GYMS[0];
}

export { STAT_KEYS };
