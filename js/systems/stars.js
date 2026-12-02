/**
 * systems/stars.js —— 精灵星级（S147）
 *
 * 星级决定单只精灵的等级上限，不再使用账号级地区上限卡成长。
 * 升星材料只在对应地区掉落：
 *   1★→2★ 关都星屑、2★→3★ 城都星辉、3★→4★ 丰缘星钻……
 * 当前版本只开放关都/城都，因此单只精灵当前最高 3★ / Lv.50；
 * 后续地区开放后自然接入 4★–6★。
 */
export const STAR_MAX = 6;

/** 下标 = 星级；0 位不用 */
export const STAR_CAPS = [0, 20, 35, 50, 65, 80, 99];

/** 升星材料：按当前星级索引 */
export const STAR_ITEMS = {
  1: { id: "star_kanto", name: "关都星屑", region: 1, desc: "关都地区掉落，用于 1★→2★。" },
  2: { id: "star_johto", name: "城都星辉", region: 2, desc: "城都地区掉落，用于 2★→3★。" },
  3: { id: "star_hoenn", name: "丰缘星钻", region: 3, desc: "丰缘地区掉落，用于 3★→4★。" },
  4: { id: "star_sinnoh", name: "神奥星核", region: 4, desc: "神奥地区掉落，用于 4★→5★。" },
  5: { id: "star_unova", name: "合众星耀", region: 5, desc: "合众地区掉落，用于 5★→6★。" },
};

/** 升星消耗：材料数量 + 篮球币 */
export const STAR_UP = {
  1: { count: 2, coins: 300 },
  2: { count: 3, coins: 600 },
  3: { count: 5, coins: 1000 },
  4: { count: 8, coins: 1500 },
  5: { count: 12, coins: 2500 },
};

const clampStar = (star) => Math.max(1, Math.min(STAR_MAX, Math.floor(Number(star) || 1)));

/** 当前等级至少要几星才能承载（旧档迁移/直接获得高等级形态） */
export function minStarForLevel(level) {
  const lv = Math.max(1, Number(level) || 1);
  for (let star = 1; star <= STAR_MAX; star++) {
    if (lv <= STAR_CAPS[star]) return star;
  }
  return STAR_MAX;
}

/** 补齐星级：旧档按当前等级补，不降级；低等级可保留玩家已升的更高星 */
export function ensureMonStar(mon) {
  if (!mon) return 1;
  const min = minStarForLevel(mon.level);
  mon.star = Math.max(min, clampStar(mon.star || min));
  return mon.star;
}

export function starCap(star) {
  return STAR_CAPS[clampStar(star)] || STAR_CAPS[1];
}

export function starCapOf(mon) {
  return starCap(ensureMonStar(mon));
}

export function starOf(mon) {
  return ensureMonStar(mon);
}

/** 当前星级 → 下一星级的消耗与材料 */
export function starUpInfo(save, mon) {
  if (!mon) return null;
  const star = ensureMonStar(mon);
  if (star >= STAR_MAX) return { star, max: true, cap: starCap(star) };
  const cfg = STAR_UP[star] || STAR_UP[1];
  const item = STAR_ITEMS[star];
  const have = save?.bag?.items?.[item.id] || 0;
  return {
    star, max: false, next: star + 1, cap: starCap(star), nextCap: starCap(star + 1),
    itemId: item.id, itemName: item.name, need: cfg.count, have,
    coins: cfg.coins, can: have >= cfg.count && (save?.coins || 0) >= cfg.coins,
  };
}

/** 升星：扣材料与币；返回结果由 UI 负责写档 */
export function starUp(save, monId) {
  const mon = save?.mons?.[monId];
  if (!mon) return { ok: false, error: "找不到这只精灵" };
  const info = starUpInfo(save, mon);
  if (info.max) return { ok: false, error: "已达最高星级" };
  if (info.have < info.need) return { ok: false, error: `${info.itemName}不足（${info.have}/${info.need}）` };
  if ((save.coins || 0) < info.coins) return { ok: false, error: `篮球币不足（需 ${info.coins}）` };
  save.bag ||= {};
  save.bag.items ||= {};
  save.bag.items[info.itemId] = info.have - info.need;
  save.coins -= info.coins;
  mon.star = info.next;
  return {
    ok: true, star: mon.star, cap: starCap(mon.star), nextCap: starCap(mon.star + 1),
    itemName: info.itemName, spent: info.need, coins: info.coins,
  };
}

export function starItemForRegion(regionNo) {
  const it = STAR_ITEMS[Number(regionNo)];
  return it && it.region === Number(regionNo) ? it : null;
}

/** 地区掉落升星材料；返回 {id,name,count} 或 null */
export function grantStarItem(save, regionNo, n = 1) {
  const it = starItemForRegion(regionNo);
  if (!it) return null;
  save.bag ||= {};
  save.bag.items ||= {};
  save.bag.items[it.id] = (save.bag.items[it.id] || 0) + Math.max(0, Math.floor(n));
  return { id: it.id, name: it.name, count: save.bag.items[it.id] };
}

/** 拥有某个材料数量 */
export function starItemCount(save, itemId) {
  return save?.bag?.items?.[itemId] || 0;
}
