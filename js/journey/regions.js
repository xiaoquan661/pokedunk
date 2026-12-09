/**
 * journey/regions.js —— 主线地区与等级上限（S65 / S109）
 * 一个地区 = 8 馆 + 四天王 + 冠军；九个地区共用 Lv.1–100。
 * 地区等级带允许重叠：冠军后进入下一地区，不会从 Lv.1 重开。
 * 每个地区三档徽章上限：0–1 / 2–5 / 6–8 徽章。
 * 当前开放：关都 / 城都；其余地区预留等级与 OVR 预算，内容待接入。
 */
export const REGIONS = [
  {
    no: 1, id: "kanto", name: "关都", from: 1, to: 20, caps: [10, 15, 20], available: true,
    gyms: [
      { name: "深灰道馆", leader: "小刚", type: "岩石", badge: "Boulder" },
      { name: "华蓝道馆", leader: "小霞", type: "水", badge: "Cascade" },
      { name: "枯叶道馆", leader: "马志士", type: "电", badge: "Thunder" },
      { name: "彩虹道馆", leader: "莉佳", type: "草", badge: "Rainbow" },
      { name: "浅红道馆", leader: "阿桔", type: "毒", badge: "Soul" },
      { name: "金黄道馆", leader: "娜姿", type: "超能", badge: "Marsh" },
      { name: "红莲道馆", leader: "夏伯", type: "火", badge: "Volcano" },
      { name: "常磐道馆", leader: "坂木", type: "地面", badge: "Earth" },
    ],
  },
  {
    no: 2, id: "johto", name: "城都", from: 18, to: 33, caps: [24, 29, 33], available: true,
    gyms: [
      { name: "桔梗道馆", leader: "阿速", type: "飞行", badge: "Zephyr", types: ["Flying"], abbr: "VIO", color: "#8fb3d9", color2: "#2a3550" },
      { name: "桧皮道馆", leader: "阿笔", type: "虫", badge: "Hive", types: ["Bug"], abbr: "AZA", color: "#8fbf4a", color2: "#1f3512" },
      { name: "满金道馆", leader: "小茜", type: "一般", badge: "Plain", types: ["Normal"], abbr: "GOL", color: "#c9b58a", color2: "#3a2f1e" },
      { name: "圆朱道馆", leader: "松叶", type: "幽灵", badge: "Fog", types: ["Ghost"], abbr: "ECR", color: "#8a6ad8", color2: "#241a3a" },
      { name: "湛蓝道馆", leader: "阿四", type: "格斗", badge: "Storm", types: ["Fighting"], abbr: "CIQ", color: "#d86a4a", color2: "#3a1a12" },
      { name: "浅葱道馆", leader: "阿蜜", type: "钢", badge: "Mineral", types: ["Steel"], abbr: "OLI", color: "#9aa8b3", color2: "#1f2a35" },
      { name: "卡吉道馆", leader: "柳伯", type: "冰", badge: "Glacier", types: ["Ice"], abbr: "MAH", color: "#6ac8d8", color2: "#12303a" },
      { name: "烟墨道馆", leader: "小椿", type: "龙", badge: "Rising", types: ["Dragon"], abbr: "BLA", color: "#7a5ad8", color2: "#241a3a" },
    ],
  },
  {
    no: 3, id: "hoenn", name: "丰缘", from: 31, to: 45, caps: [36, 41, 45], available: true,
    gyms: [
      { name: "卡那兹道馆", leader: "杜娟", type: "岩石", badge: "Stone", types: ["Rock"], abbr: "RUS", color: "#b08a5a", color2: "#33261a" },
      { name: "武斗道馆", leader: "藤树", type: "格斗", badge: "Knuckle", types: ["Fighting"], abbr: "DEW", color: "#d0714a", color2: "#3a1e12" },
      { name: "紫堇道馆", leader: "铁旋", type: "电", badge: "Dynamo", types: ["Electric"], abbr: "MAU", color: "#f2c522", color2: "#3a2f06" },
      { name: "釜炎道馆", leader: "亚莎", type: "火", badge: "Heat", types: ["Fire"], abbr: "LAV", color: "#e8622c", color2: "#3d160b" },
      { name: "橙华道馆", leader: "千里", type: "一般", badge: "Balance", types: ["Normal"], abbr: "PET", color: "#c9b58a", color2: "#3a2f1e" },
      { name: "茵郁道馆", leader: "娜琪", type: "飞行", badge: "Feather", types: ["Flying"], abbr: "FOR", color: "#8fb3d9", color2: "#2a3550" },
      { name: "绿岭道馆", leader: "小枫小南", type: "超能", badge: "Mind", types: ["Psychic"], abbr: "MOS", color: "#8a6ad8", color2: "#241a3a" },
      { name: "琉璃道馆", leader: "亚当", type: "水", badge: "Rain", types: ["Water"], abbr: "SOO", color: "#2bb3d6", color2: "#0b2c38" },
    ],
  },
  {
    no: 4, id: "sinnoh", name: "神奥", from: 43, to: 56, caps: [47, 52, 56], available: true,
    gyms: [
      { name: "黑金道馆", leader: "瓢太", type: "岩石", badge: "Coal", types: ["Rock"], abbr: "ORB", color: "#b08a5a", color2: "#33261a" },
      { name: "百代道馆", leader: "菜种", type: "草", badge: "Forest", types: ["Grass"], abbr: "ETE", color: "#5cb85c", color2: "#13301a" },
      { name: "帷幕道馆", leader: "阿李", type: "格斗", badge: "Cobble", types: ["Fighting"], abbr: "VEI", color: "#d0714a", color2: "#3a1e12" },
      { name: "野原道馆", leader: "吉宪", type: "水", badge: "Fen", types: ["Water"], abbr: "PAS", color: "#2bb3d6", color2: "#0b2c38" },
      { name: "家缘道馆", leader: "梅丽莎", type: "幽灵", badge: "Relic", types: ["Ghost"], abbr: "HEA", color: "#8a6ad8", color2: "#241a3a" },
      { name: "水脉道馆", leader: "东瓜", type: "钢", badge: "Mine", types: ["Steel"], abbr: "CAN", color: "#9aa8b3", color2: "#1f2a35" },
      { name: "雪峰道馆", leader: "小菘", type: "冰", badge: "Icicle", types: ["Ice"], abbr: "SNO", color: "#6ac8d8", color2: "#12303a" },
      { name: "滨海道馆", leader: "电次", type: "电", badge: "Beacon", types: ["Electric"], abbr: "SUN", color: "#f2c522", color2: "#3a2f06" },
    ],
  },
  {
    no: 5, id: "unova", name: "合众", from: 54, to: 66, caps: [58, 62, 66], available: true,
    gyms: [
      { name: "三曜道馆", leader: "天桐", type: "草", badge: "Trio", types: ["Grass"], abbr: "STR", color: "#5cb85c", color2: "#13301a" },
      { name: "七宝道馆", leader: "芦荟", type: "一般", badge: "Basic", types: ["Normal"], abbr: "NAC", color: "#c9b58a", color2: "#3a2f1e" },
      { name: "飞云道馆", leader: "亚堤", type: "虫", badge: "Insect", types: ["Bug"], abbr: "CAS", color: "#8fbf4a", color2: "#1f3512" },
      { name: "雷文道馆", leader: "小菊儿", type: "电", badge: "Bolt", types: ["Electric"], abbr: "NIM", color: "#f2c522", color2: "#3a2f06" },
      { name: "帆巴道馆", leader: "菊老大", type: "地面", badge: "Quake", types: ["Ground"], abbr: "DRI", color: "#b08a5a", color2: "#33261a" },
      { name: "吹寄道馆", leader: "风露", type: "飞行", badge: "Jet", types: ["Flying"], abbr: "MIS", color: "#8fb3d9", color2: "#2a3550" },
      { name: "雪花道馆", leader: "哈奇库", type: "冰", badge: "Freeze", types: ["Ice"], abbr: "ICI", color: "#6ac8d8", color2: "#12303a" },
      { name: "双龙道馆", leader: "夏卡", type: "龙", badge: "Legend", types: ["Dragon"], abbr: "OPE", color: "#7a5ad8", color2: "#241a3a" },
    ],
  },
  { no: 6, id: "kalos", name: "卡洛斯", from: 64, to: 75, caps: [68, 72, 75], available: false, gyms: [] },
  { no: 7, id: "alola", name: "阿罗拉", from: 73, to: 83, caps: [77, 80, 83], available: false, gyms: [] },
  { no: 8, id: "galar", name: "伽勒尔", from: 81, to: 91, caps: [85, 88, 91], available: false, gyms: [] },
  { no: 9, id: "paldea", name: "帕底亚", from: 89, to: 100, caps: [93, 96, 100], available: false, gyms: [] },
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function regionOf(save) {
  const no = clamp(Number(save?.journey?.regionNo) || 1, 1, REGIONS.length);
  return REGIONS[no - 1];
}

/** 旧档兼容：没有 capV 的档不强制上限；有 capV 的新档正常吃等级上限 */
export function ensureMainline(save) {
  const j = (save.journey ||= {});
  j.regionNo = clamp(Number(j.regionNo) || 1, 1, REGIONS.length);
  j.mainQuest ||= { seen: {}, claimed: {} };
  if (!j.capV) {
    j.capV = 1;
    const maxLv = Math.max(1, ...Object.values(save.mons || {}).map((m) => Number(m?.level) || 1));
    j.legacyCap = maxLv;
    j.capExempt = maxLv > REGIONS[0].to;
  }
  return regionOf(save);
}

export function badgeCountOf(save) {
  const s = save?.journey?.season;
  if (!s) return 0;
  return (s.badges || []).filter((b) => b !== "champion").length;
}

export function levelCapOf(save) {
  const j = (save.journey ||= {});
  if (j.capExempt) return 99;
  const reg = regionOf(save);
  const s = j.season;
  const n = badgeCountOf(save);
  const caps = reg.caps || [reg.from + 9, reg.from + 14, reg.to];
  if (s?.champion || n >= 6) return caps[2];
  if (n >= 2) return caps[1];
  return caps[0];
}

/** UI 用：当前等级上限、地区、徽章与下一档提示 */
export function capInfo(save) {
  ensureMainline(save);
  const j = save.journey;
  const reg = regionOf(save);
  const n = badgeCountOf(save);
  const champion = !!j.season?.champion;
  const caps = reg.caps || [reg.from + 9, reg.from + 14, reg.to];
  let nextText;
  if (j.capExempt) nextText = "旧档兼容：不受等级上限限制";
  else if (champion) nextText = "冠军达成，前往下一地区";
  else if (n < 2) nextText = `再拿 ${2 - n} 枚徽章 → Lv.${caps[1]}`;
  else if (n < 6) nextText = `再拿 ${6 - n} 枚徽章 → Lv.${caps[2]}`;
  else if (n < 8) nextText = `再拿 ${8 - n} 枚徽章 → 解锁四天王`;
  else nextText = "8 徽章达成，挑战四天王";
  return {
    cap: levelCapOf(save), region: reg, badges: n, champion,
    exempt: !!j.capExempt, nextText,
  };
}

export function nextRegionOf(save) {
  ensureMainline(save);
  return REGIONS[(save.journey.regionNo || 1)] || null;
}

/** 徽章数 → 设施解锁文案（与 badge-unlocks 的阈值一致） */
export function badgeUnlockText(n) {
  return {
    2: "第 2 个孵蛋槽",
    3: "路线宝箱金币 +10",
    4: "商店精灵货架 +1 格",
    5: "训练上限 +5 点",
    6: "第 3 个孵蛋槽",
    7: "商店免费刷新 +1 次/天",
    8: "第 4 个孵蛋槽 + 训练上限再 +5 点",
  }[n] || "";
}
