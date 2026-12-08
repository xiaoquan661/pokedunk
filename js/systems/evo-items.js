/**
 * systems/evo-items.js —— 特定进化道具（S111）
 *
 * 九地区节奏下，部分进化不再只靠等级：
 *   - 雷/水/火/叶/月之石：关都可用
 *   - 日之石/金属膜/王者之证/龙之鳞/升级数据：城都起可用
 * 道具本身是进化门槛；目标形态仍受当前地区等级上限约束。
 */
import { EVOLUTIONS } from "../../engine/data/evolutions.js?v=811";
import { itemCount } from "./build.js?v=811";

export const EVO_ITEM_MIN_BADGES = 4;
const REGION_NAMES = ["关都", "城都", "丰缘", "神奥", "合众", "卡洛斯", "阿罗拉", "伽勒尔", "帕底亚"];

export const EVO_ITEMS = {
  stoneThunder: {
    name: "雷之石", price: 600, minRegion: 1, color: "#f2c522",
    desc: "让皮卡丘进化为雷丘，或让伊布进化为雷伊布。",
  },
  stoneWater: {
    name: "水之石", price: 600, minRegion: 1, color: "#4aa3e8",
    desc: "让蚊香君/大舌贝/海星星/伊布进化为水属性形态。",
  },
  stoneFire: {
    name: "火之石", price: 600, minRegion: 1, color: "#e8622c",
    desc: "让六尾/卡蒂狗/伊布进化为火属性形态。",
  },
  stoneLeaf: {
    name: "叶之石", price: 600, minRegion: 1, color: "#7cbf4a",
    desc: "让臭臭花/口呆花/蛋蛋进化为草属性形态。",
  },
  stoneMoon: {
    name: "月之石", price: 600, minRegion: 1, color: "#b08ad8",
    desc: "让尼多娜/尼多力诺/皮皮/胖丁进化。",
  },
  stoneSun: {
    name: "日之石", price: 900, minRegion: 2, color: "#f5a623",
    desc: "让臭臭花进化为美丽花，或让向日种子进化为向日花怪。",
  },
  metalCoat: {
    name: "金属膜", price: 900, minRegion: 2, color: "#9aa8b3",
    desc: "让大岩蛇进化为大钢蛇，或让飞天螳螂进化为巨钳螳螂。",
  },
  kingsRock: {
    name: "王者之证", price: 900, minRegion: 2, color: "#d8b23b",
    desc: "让蚊香君进化为牛蛙君，或让呆呆兽进化为呆呆王。",
  },
  dragonScale: {
    name: "龙之鳞", price: 1200, minRegion: 2, color: "#7a5ad8",
    desc: "让海刺龙进化为刺龙王。",
  },
  upgrade: {
    name: "升级数据", price: 1200, minRegion: 2, color: "#5ad8c8",
    desc: "让多边兽进化为多边兽2型。",
  },
  dawnStone: {
    name: "觉醒之石", price: 1200, minRegion: 3, color: "#d8cfe8",
    desc: "让奇鲁莉安进化为艾路雷朵。",
  },
  prismScale: {
    name: "美丽鳞片", price: 1200, minRegion: 3, color: "#7ad8d0",
    desc: "让丑丑鱼进化为美纳斯。",
  },
  deepSeaTooth: {
    name: "深海之牙", price: 1000, minRegion: 3, color: "#5a9ad8",
    desc: "让珍珠贝进化为猎斑鱼。",
  },
  deepSeaScale: {
    name: "深海鳞片", price: 1000, minRegion: 3, color: "#d87aa8",
    desc: "让珍珠贝进化为樱花鱼。",
  },
  stoneShiny: {
    name: "光之石", price: 1200, minRegion: 4, minBadges: 0, color: "#f6e27a",
    desc: "让毒蔷薇进化为罗丝雷朵，或让波克基古进化为波克基斯。",
  },
  stoneDusk: {
    name: "暗之石", price: 1200, minRegion: 4, minBadges: 0, color: "#6a5a8a",
    desc: "让黑暗鸦进化为乌鸦头头，或让梦妖进化为梦妖魔。",
  },
  iceStone: {
    name: "冰之石", price: 1200, minRegion: 4, minBadges: 0, color: "#8ad8f0",
    desc: "让伊布进化为冰伊布。",
  },
  protector: {
    name: "护具", price: 1200, minRegion: 4, minBadges: 0, color: "#8a8f98",
    desc: "让钻角犀兽进化为超铁暴龙。",
  },
  electirizer: {
    name: "电力增幅器", price: 1200, minRegion: 4, minBadges: 0, color: "#f2c94c",
    desc: "让电击兽进化为电击魔兽。",
  },
  magmarizer: {
    name: "熔岩增幅器", price: 1200, minRegion: 4, minBadges: 0, color: "#e86a3a",
    desc: "让鸭嘴火兽进化为鸭嘴炎兽。",
  },
  dubiousDisc: {
    name: "可疑补丁", price: 1200, minRegion: 4, minBadges: 0, color: "#7a6ad8",
    desc: "让多边兽2型进化为多边兽Z。",
  },
  reaperCloth: {
    name: "灵界之布", price: 1200, minRegion: 4, minBadges: 0, color: "#6a5a8a",
    desc: "让彷徨夜灵进化为夜黑魔人。",
  },
  razorClaw: {
    name: "锐利之爪", price: 1000, minRegion: 4, minBadges: 0, color: "#c0c8d0",
    desc: "让狃拉进化为玛狃拉。",
  },
  razorFang: {
    name: "锐利之牙", price: 1000, minRegion: 4, minBadges: 0, color: "#b8a078",
    desc: "让天蝎进化为天蝎王。",
  },
  ovalStone: {
    name: "圆圆石", price: 900, minRegion: 4, minBadges: 0, color: "#f0d8a8",
    desc: "让好运蛋进化为吉利蛋。",
  },
};

/** from dex → { to dex: item id } */
export const EVO_ITEM_RULES = {
  25: { 26: "stoneThunder" },
  30: { 31: "stoneMoon" },
  33: { 34: "stoneMoon" },
  35: { 36: "stoneMoon" },
  37: { 38: "stoneFire" },
  39: { 40: "stoneMoon" },
  44: { 45: "stoneLeaf", 182: "stoneSun" },
  58: { 59: "stoneFire" },
  61: { 62: "stoneWater", 186: "kingsRock" },
  70: { 71: "stoneLeaf" },
  79: { 199: "kingsRock" },
  82: { 462: "stoneThunder" },
  90: { 91: "stoneWater" },
  95: { 208: "metalCoat" },
  102: { 103: "stoneLeaf" },
  112: { 464: "protector" },
  117: { 230: "dragonScale" },
  120: { 121: "stoneWater" },
  123: { 212: "metalCoat" },
  125: { 466: "electirizer" },
  126: { 467: "magmarizer" },
  133: { 134: "stoneWater", 135: "stoneThunder", 136: "stoneFire", 470: "stoneLeaf", 471: "iceStone" },
  137: { 233: "upgrade" },
  176: { 468: "stoneShiny" },
  191: { 192: "stoneSun" },
  198: { 430: "stoneDusk" },
  200: { 429: "stoneDusk" },
  207: { 472: "razorFang" },
  215: { 461: "razorClaw" },
  233: { 474: "dubiousDisc" },
  274: { 275: "stoneLeaf" },
  281: { 475: "dawnStone" },
  299: { 476: "stoneThunder" },
  315: { 407: "stoneShiny" },
  349: { 350: "prismScale" },
  356: { 477: "reaperCloth" },
  361: { 478: "dawnStone" },
  366: { 367: "deepSeaTooth", 368: "deepSeaScale" },
  440: { 113: "ovalStone" },
};

export const evoItemFor = (fromDex, toDex) => EVO_ITEM_RULES[fromDex]?.[toDex] || null;

/** 道具所需徽章：神奥新道具进入神奥地区即可获取，不再额外卡 4 徽章 */
const badgesNeededFor = (it) => it?.minBadges ?? EVO_ITEM_MIN_BADGES;

/** 当前地区/徽章数可购买/持有的进化道具 */
export function evoItemsForRegion(regionNo = 1, badges = 0) {
  return Object.entries(EVO_ITEMS)
    .filter(([, it]) => it.minRegion <= regionNo && badges >= badgesNeededFor(it))
    .map(([id, it]) => ({ id, ...it }));
}

/** 详情页用：该个体所有可进化分支（含未满足条件的道具分支） */
export function evoOptionsFor(mon, save, cap = 99) {
  if (!mon) return [];
  const ev = EVOLUTIONS[mon.dex];
  if (!ev) return [];
  const regionNo = Number(save?.journey?.regionNo) || 1;
  const badges = (save?.journey?.season?.badges || []).filter((b) => b !== "champion").length;
  return ev.to.map((to) => {
    const item = evoItemFor(mon.dex, to);
    if (item) {
      const it = EVO_ITEMS[item];
      const regionOk = (it?.minRegion || 1) <= regionNo;
      const needBadges = badgesNeededFor(it);
      const badgeOk = badges >= needBadges;
      return {
        to, item, itemName: it?.name || item, minRegion: it?.minRegion || 1,
        ready: regionOk && badgeOk && itemCount(save, item) > 0 && mon.level <= cap,
        reason: !regionOk ? `该形态要在${REGION_NAMES[(it?.minRegion || 1) - 1] || "后续地区"}解锁` : !badgeOk ? `需要 ${needBadges} 枚徽章` : itemCount(save, item) <= 0 ? `缺少${it?.name || "道具"}` : mon.level > cap ? "已超过当前地区上限" : "",
      };
    }
    return {
      to, item: null,
      ready: mon.level >= ev.level && mon.level <= cap,
      reason: mon.level < ev.level ? `需要 Lv.${ev.level}` : mon.level > cap ? "已超过当前地区上限" : "",
    };
  });
}

/** 按当前地区/徽章从可购买池随机抽一个进化道具（不扣币，用于掉落） */
export function randomEvoItem(save, rng = Math.random) {
  const regionNo = Number(save?.journey?.regionNo) || 1;
  const badges = (save?.journey?.season?.badges || []).filter((b) => b !== "champion").length;
  const pool = evoItemsForRegion(regionNo, badges);
  if (!pool.length) return null;
  return pool[Math.floor(rng() * pool.length)];
}

/** 发放 n 个随机进化道具；返回 {id,name,n} 或 null */
export function grantEvoItem(save, n = 1, rng = Math.random) {
  const it = randomEvoItem(save, rng);
  if (!it) return null;
  save.bag ||= {};
  save.bag.items ||= {};
  save.bag.items[it.id] = (save.bag.items[it.id] || 0) + n;
  return { id: it.id, name: it.name, n };
}

/** 消耗一个进化道具；失败返回 false 且不扣 */
export function consumeEvoItem(save, itemId) {
  if (!itemId || itemCount(save, itemId) <= 0) return false;
  save.bag.items[itemId]--;
  return true;
}
