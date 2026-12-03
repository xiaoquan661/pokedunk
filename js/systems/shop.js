/**
 * shop.js —— 每日商店（S2）· pokedunk-v2 · v13（S13 经济定案）
 * 行为规格移植自旧 pokedunk journey-core/shop（用户定稿设计）：
 *   货架 10 格 = 6 精灵 + 普通蛋 + 高级蛋 + 普通树果 + 高级树果；懒刷新（跨天重摇）；撞车置灰；
 *   蛋购买时定 dex（防改时间刷稀有）；树果库存制入背包。
 * S15：精灵 4→6 格，普通蛋 3 个/天、高级蛋 2 个/天；精灵按种族 OVR 分档 100/150/220/300/400；普通蛋 50/20min；高级蛋 160/2h/必稀有；
 *            撞车返还商店价 50%（普通 35 / 高级 110）；传说撞车 200。
 */
import { getPokemon } from "../../engine/data/pokemon.js?v=807";
import { addMon, hasDex, writeSave } from "../storage.js?v=807";
import { rarityOf, LEGENDARY_DEX } from "./build.js?v=807";
import { facilityState } from "./badge-unlocks.js?v=807";
import { minAcquireLevel } from "./acquire.js?v=807";
import { levelCapOf } from "../journey/regions.js?v=807";
import { EVO_ITEMS, evoItemsForRegion } from "./evo-items.js?v=807";

const MIN20 = 20 * 60 * 1000;
const HOUR2 = 2 * 60 * 60 * 1000;

/** 蛋档位：传说独立判定；高级蛋未出传说时 32% 普通 / 68% 稀有（合计约 64% 稀有 / 30% 普通） */
export const EGG_TIERS = {
  normal: { id: "normal", name: "普通蛋", price: 150, hatchMs: MIN20, legendOdds: 1, odds: { 普通: 70, 稀有: 30 } },
  premium: { id: "premium", name: "高级蛋", price: 600, hatchMs: HOUR2, legendOdds: 6, odds: { 普通: 32, 稀有: 68 } },
};
export const PRICES = { mon: 300, monMax: 1800, egg: 150, premiumEgg: 600, berry: 25, berryPremium: 150, ball: 100 };
export const HATCH_MS = MIN20;
export const EGG_SLOTS = 1;
export const DUPE_REFUND = 40;
export const DUPE_REFUND_PREMIUM = 80;
export const DUPE_REFUND_LEGEND = 300;
export const BERRY_XP = { normal: 50, premium: 800 };
/** 每日限购：蛋按档位；普通树果不限购，高级树果每日 3 个 */
export const SHOP_LIMITS = {
  egg_normal: 3,
  egg_premium: 2,       // 看广告领取
  egg_premium_buy: 1,   // 金币购买
  berry_premium: 3,
  ball: 10,             // 精灵球每日购买上限
};
const emptyBought = () => ({ egg_normal: 0, egg_premium: 0, egg_premium_buy: 0, berry_premium: 0, ball: 0 });
/** 高级蛋：金币每日限购 1 个 + 看广告限领 2 个；高级树果金币购买，每日限购 */
const isPremiumAd = (it) => it.t === "egg" && it.tier === "premium";
const limitKeyOf = (it) => {
  if (it.t === "ball") return "ball";
  if (it.t === "egg") return it.tier === "premium" ? "egg_premium" : "egg_normal";
  if (it.t === "berry" && it.tier === "premium") return "berry_premium";
  return null;
};

/** 精灵售价：按种族 OVR 分档，购买时用未养成个体 */
export function monPrice(dex) {
  const ovr = getPokemon(dex).ovr || 0;
  if (ovr < 60) return 300;
  if (ovr < 70) return 500;
  if (ovr < 80) return 800;
  if (ovr < 84) return 1200;
  return 1800;
}

/** 新手之路特惠：OVR<70 的精灵 150 币一只（开局 200 币够买），走完新手之路即恢复原价 */
export const NEWBIE_MON_PRICE = 150;
export function priceFor(save, dex) {
  const ovr = getPokemon(dex).ovr || 0;
  if (save?.newbie && !save.newbie.done && ovr < 70) return NEWBIE_MON_PRICE;
  return monPrice(dex);
}

const todayStr = () => {
  const t = new Date();
  return `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`;
};

/** 按档位概率抽一只蛋中精灵：未拥有优先；传说独立 1% 判定 */
export function rollEggDex(save, tier) {
  const rows = window.__PJ_DEX_ROWS || [];
  const cap = levelCapOf(save);
  const eligible = (r) => minAcquireLevel(r[0]) <= cap;
  const legendPool = rows.filter((r) => LEGENDARY_DEX.has(r[0]));
  if (legendPool.length && Math.random() * 100 < (EGG_TIERS[tier] || EGG_TIERS.normal).legendOdds) {
    const unownedLegend = legendPool.filter((r) => !save.dex || !save.dex[r[0]]);
    const pool = unownedLegend.length ? unownedLegend : legendPool;
    return pool[Math.floor(Math.random() * pool.length)][0];
  }

  const all = rows.filter((r) => !LEGENDARY_DEX.has(r[0]) && eligible(r));
  const unowned = all.filter((r) => !save.dex || !save.dex[r[0]]);
  const base = unowned.length ? unowned : all;
  const odds = (EGG_TIERS[tier] || EGG_TIERS.normal).odds;
  const wantRare = Math.random() * 100 >= odds.普通;
  const want = wantRare ? "稀有" : "普通";
  let pool = base.filter((r) => rarityOf(r[0]) === want);
  if (!pool.length && wantRare) {
    // 未拥有的稀有已抽完时，优先未拥有的其他稀有度，最后才撞已拥有
    pool = unowned.filter((r) => rarityOf(r[0]) === "稀有");
    if (!pool.length) pool = unowned.length ? unowned : all.filter((r) => rarityOf(r[0]) === "稀有");
  }
  if (!pool.length) pool = base.length ? base : [[25, "皮皮"]];
  return pool[Math.floor(Math.random() * pool.length)][0];
}

/**
 * 待孵栏内避免同种蛋重复：优先用货架预定的 dex（首颗，防改时间刷稀有），
 * 若该 dex 已在待孵栏/孵化槽或已经拥有，则重新抽一只未重复的。
 */
export function eggDexForStock(save, tier, preferred) {
  const used = new Set((save.eggs?.stock || []).map((e) => e.dex));
  for (const e of save.eggs?.slots || []) if (e && e.dex != null) used.add(e.dex);
  const owned = (d) => !!(save.dex && save.dex[d]);
  const fresh = (d) => d != null && !used.has(d) && !owned(d);
  if (fresh(preferred)) return preferred;
  for (let i = 0; i < 24; i++) {
    const d = rollEggDex(save, tier);
    if (fresh(d)) return d;
  }
  return rollEggDex(save, tier);
}

/** 精灵出现权重：低 OVR 更常见，高 OVR 稀有 */
function spawnWeight(dex) {
  const ovr = getPokemon(dex).ovr || 0;
  if (ovr < 50) return 5;
  if (ovr < 60) return 4;
  if (ovr < 70) return 3;
  if (ovr < 80) return 2;
  if (ovr < 84) return 1;
  return 0.5;
}
/** 按权重抽一只，排除已抽出 */
function weightedPick(list, used) {
  const pool = list.filter((r) => !used.has(r[0]));
  if (!pool.length) return null;
  const total = pool.reduce((a, r) => a + spawnWeight(r[0]), 0);
  let roll = Math.random() * total;
  for (const r of pool) {
    roll -= spawnWeight(r[0]);
    if (roll <= 0) return r;
  }
  return pool[pool.length - 1];
}

const RARE_SLOT_CHANCE = 0.55;
const SHOP_MON_SLOTS = 3;
/** 货架精灵：3 格；只出未拥有；每天至少 1 只稀有（新手期除外） */
function pickShopMons(save) {
  const cap = levelCapOf(save);
  const all = (window.__PJ_DEX_ROWS || []).filter((r) => !LEGENDARY_DEX.has(r[0]) && minAcquireLevel(r[0]) <= cap);
  let pool = all.filter((r) => !save.dex || !save.dex[r[0]]);
  if (!pool.length) return [];
  const slots = SHOP_MON_SLOTS + (facilityState(save).shopBonus || 0);
  const isNewbie = !!(save.newbie && !save.newbie.done);
  // 新手之路：货架只出低价精灵，保证开局 300 币能买两只
  if (isNewbie) {
    const cheap = pool.filter((r) => (getPokemon(r[0]).ovr || 0) < 70);
    if (cheap.length >= slots) pool = cheap;
  }
  const common = pool.filter((r) => rarityOf(r[0]) === "普通");
  const rare = pool.filter((r) => rarityOf(r[0]) !== "普通");
  const picks = [];
  const used = new Set();
  const take = (list) => {
    const r = weightedPick(list, used);
    if (!r) return false;
    picks.push(r);
    used.add(r[0]);
    return true;
  };
  // 第 1 格：普通档；没有普通档时用稀有档
  if (!take(common)) take(rare);
  // 第 2 格：55% 稀有，否则普通；池子不足时从全量补
  if (rare.length && Math.random() < RARE_SLOT_CHANCE) take(rare);
  else take(common);
  // 第 3 格：普通档为主，补足每日可购数量
  if (!take(common)) take(rare);
  while (picks.length < slots && take(pool)) {}
  // 每日稀有保底：非新手期货架至少 1 只稀有（OVR≥70）
  if (!isNewbie && picks.length && !picks.some((r) => rarityOf(r[0]) !== "普通")) {
    const pickedDex = new Set(picks.map((r) => r[0]));
    const rareLeft = rare.filter((r) => !pickedDex.has(r[0]));
    const rr = weightedPick(rareLeft, new Set());
    if (rr) picks[picks.length - 1] = rr;
  }
  return picks.slice(0, slots);
}

/** 重摇当日货架（3 精灵 + 精灵球 + 普通蛋 + 高级蛋 + 树果） */
function rollShop(save) {
  const items = [];
  for (const r of pickShopMons(save)) {
    items.push({ t: "mon", dex: r[0], price: monPrice(r[0]) });
  }
  items.push({ t: "ball", price: PRICES.ball });
  items.push({ t: "egg", tier: "normal", dex: rollEggDex(save, "normal"), price: EGG_TIERS.normal.price });
  items.push({ t: "egg", tier: "premium", dex: rollEggDex(save, "premium"), price: EGG_TIERS.premium.price });
  items.push({ t: "berry", tier: "normal", price: PRICES.berry });
  items.push({ t: "berry", tier: "premium", price: PRICES.berryPremium });
  const badges = (save.journey?.season?.badges || []).filter((b) => b !== "champion").length;
  const evoPool = evoItemsForRegion(Number(save.journey?.regionNo) || 1, badges);
  if (evoPool.length) {
    const evo = evoPool[Math.floor(Math.random() * evoPool.length)];
    items.push({ t: "evo", itemId: evo.id, price: evo.price });
  }
  const day = todayStr();
  const sameDay = save.shop?.date === day;
  const bought = sameDay ? { ...emptyBought(), ...(save.shop.bought || {}) } : emptyBought();
  save.shop = { date: day, genV: 9, slots: items, soldFlags: {}, adDay: save.shop?.adDay || null, freeDay: save.shop?.freeDay || null, bought };
}

/** 懒刷新：跨天重摇货架（写回 save.shop） */
function shopEnsure(save) {
  const slots = Array.isArray(save.shop?.slots) ? save.shop.slots : [];
  const hasPremium = slots.some((it) => it.t === "egg" && it.tier === "premium");
  const hasBall = slots.some((it) => it.t === "ball");
  const hasLegendMon = slots.some((it) => it.t === "mon" && LEGENDARY_DEX.has(it.dex));
  if (save.shop && save.shop.date === todayStr() && save.shop.genV === 9 && hasPremium && hasBall && !hasLegendMon) {
    save.shop.bought = { ...emptyBought(), ...(save.shop.bought || {}) };
    return;
  }
  rollShop(save);
  // 懒刷新必须立刻落盘，否则下次进入读到旧货架会再次重摇，表现为“每次进商店都刷新”
  writeSave(save);
}

/** 看广告刷新当日货架：每天 1 次 */
export function shopAdRefresh(save) {
  shopEnsure(save);
  const day = todayStr();
  const cur = save.shop.adDay || {};
  const used = cur.date === day ? (cur.count || 0) : 0;
  if (used >= 1) return { ok: false, error: "今日广告刷新已用完" };
  const adDay = save.shop.adDay;
  rollShop(save);
  save.shop.adDay = { date: day, count: used + 1 };
  return { ok: true, left: 0, adDay };
}

export function shopAdRefreshLeft(save) {
  shopEnsure(save);
  const day = todayStr();
  return save.shop.adDay && save.shop.adDay.date === day ? Math.max(0, 1 - (save.shop.adDay.count || 0)) : 1;
}

/** 金币刷新货架：常驻金币消耗点，按 500 币/次，不限次数 */
export const COIN_REFRESH_PRICE = 500;
export function shopCoinRefresh(save) {
  shopEnsure(save);
  if ((save.coins || 0) < COIN_REFRESH_PRICE) {
    return { ok: false, error: `篮球币不足（需 ${COIN_REFRESH_PRICE}）` };
  }
  save.coins -= COIN_REFRESH_PRICE;
  rollShop(save);
  return { ok: true, price: COIN_REFRESH_PRICE, coins: save.coins };
}

/** 每日免费刷新（基础 1 次，7 徽章 +1 次） */
export function shopFreeRefresh(save) {
  shopEnsure(save);
  const day = todayStr();
  const cur = save.shop.freeDay || {};
  const used = cur.date === day ? (cur.count || 0) : 0;
  const allowance = 1 + (facilityState(save).free1 ? 1 : 0);
  if (used >= allowance) return { ok: false, error: "今日免费刷新已用完" };
  rollShop(save);
  save.shop.freeDay = { date: day, count: used + 1 };
  return { ok: true };
}

export function shopFreeRefreshLeft(save) {
  shopEnsure(save);
  const day = todayStr();
  const allowance = 1 + (facilityState(save).free1 ? 1 : 0);
  return save.shop.freeDay && save.shop.freeDay.date === day ? Math.max(0, allowance - (save.shop.freeDay.count || 0)) : allowance;
}

/** 货架视图：[{slot, type, dex, price, owned}]；已拥有的精灵不再展示 */
export function shopList(save) {
  shopEnsure(save);
  return save.shop.slots.flatMap((it, i) => {
    if (it.t === "mon" && hasDex(save, it.dex)) return [];
    const key = limitKeyOf(it);
    const limit = key ? SHOP_LIMITS[key] : 0;
    const bought = key ? (save.shop.bought?.[key] || 0) : 0;
    const buyKey = it.t === "egg" && it.tier === "premium" ? "egg_premium_buy" : null;
    const buyLimit = buyKey ? SHOP_LIMITS[buyKey] : 0;
    const buyBought = buyKey ? (save.shop.bought?.[buyKey] || 0) : 0;
    return [{
      slot: i,
      type: it.t,
      tier: it.tier || null,
      dex: it.dex ?? null,
      itemId: it.itemId ?? null,
      name: it.itemId ? EVO_ITEMS[it.itemId]?.name : null,
      desc: it.itemId ? EVO_ITEMS[it.itemId]?.desc : null,
      // 精灵价实时按 OVR 档位计算，避免旧货架沿用历史价格；新手之路走特惠价
      price: it.t === "mon" ? priceFor(save, it.dex) : it.price,
      ovr: it.t === "mon" ? getPokemon(it.dex).ovr : null,
      rarity: it.t === "mon" ? rarityOf(it.dex) : null,
      owned: it.t === "mon" ? hasDex(save, it.dex) : false,
      limit,
      bought,
      left: key ? Math.max(0, limit - bought) : null,
      soldOut: key ? bought >= limit : false,
      ad: isPremiumAd(it),
      buyLimit,
      buyBought,
      buyLeft: buyKey ? Math.max(0, buyLimit - buyBought) : null,
      buySoldOut: buyKey ? buyBought >= buyLimit : false,
    }];
  });
}

/** 当日精灵球购买情况（商店与路线结算共用） */
export function ballBuyInfo(save) {
  shopEnsure(save);
  const bought = Number(save.shop?.bought?.ball) || 0;
  const limit = SHOP_LIMITS.ball;
  return { limit, bought, left: Math.max(0, limit - bought) };
}

/** 购买单个精灵球（商店货架与捕捉结果页共用）；每日最多 10 个 */
export function buyPokeBall(save) {
  const info = ballBuyInfo(save);
  if (info.left <= 0) return { ok: false, error: `今日精灵球已买满 ${info.limit} 个` };
  if ((save.coins || 0) < PRICES.ball) return { ok: false, error: "篮球币不足" };
  save.coins -= PRICES.ball;
  save.bag ||= {};
  save.bag.pokeBall = (save.bag.pokeBall || 0) + 1;
  save.shop.bought.ball = info.bought + 1;
  return {
    ok: true, count: save.bag.pokeBall, price: PRICES.ball, coins: save.coins,
    left: Math.max(0, info.limit - info.bought - 1), limit: info.limit,
  };
}

/**
 * 购买：统一走 addMon（同种唯一/队满入仓/图鉴点亮都在里面）。
 * 返回 { ok, kind, ... } 或 { ok:false, error }
 */
export function shopBuy(save, slot) {
  shopEnsure(save);
  const it = save.shop.slots[slot];
  if (!it) return { ok: false, error: "no-slot" };

  if (it.t === "mon") {
    if (hasDex(save, it.dex)) return { ok: false, error: "已拥有同种精灵" };
    const price = priceFor(save, it.dex);
    if (save.coins < price) return { ok: false, error: "篮球币不足" };
    save.coins -= price;
    const r = addMon(save, it.dex, { from: "shop" });
    if (!r.ok) { save.coins += price; return { ok: false, error: r.error }; }
    return { ok: true, kind: "mon", dex: it.dex, placed: r.movedTo, first: r.isNewDex, mon: getPokemon(it.dex) };
  }

  if (it.t === "ball") {
    const r = buyPokeBall(save);
    return r.ok ? { ok: true, kind: "ball", ...r } : r;
  }

  if (it.t === "evo") {
    const def = EVO_ITEMS[it.itemId];
    if (!def) return { ok: false, error: "未知进化道具" };
    if (save.coins < it.price) return { ok: false, error: "篮球币不足" };
    save.coins -= it.price;
    save.bag.items ||= {};
    save.bag.items[it.itemId] = (save.bag.items[it.itemId] || 0) + 1;
    return { ok: true, kind: "evo", itemId: it.itemId, name: def.name, count: save.bag.items[it.itemId] };
  }

  if (it.t === "egg") {
    save.eggs.stock ||= [];
    const premiumEgg = it.tier === "premium";
    const key = premiumEgg ? "egg_premium_buy" : limitKeyOf(it);
    const bought = save.shop.bought?.[key] || 0;
    if (bought >= SHOP_LIMITS[key]) return { ok: false, error: `今日限购 ${SHOP_LIMITS[key]} 个，明天再来` };
    if (save.coins < it.price) return { ok: false, error: "篮球币不足" };
    const tier = premiumEgg ? "premium" : "normal";
    save.coins -= it.price;
    save.shop.bought[key] = bought + 1;
    // 首颗沿用货架预定 dex（S3 防改时间刷稀有）；待孵栏/孵化槽已有同种或已拥有时重抽
    save.eggs.stock.push({ eggTier: tier, dex: eggDexForStock(save, tier, it.dex) });
    return { ok: true, kind: "egg", tier, stock: save.eggs.stock.length, left: SHOP_LIMITS[key] - bought - 1 };
  }

  if (it.t === "berry") {
    const key = limitKeyOf(it);
    const bought = key ? (save.shop.bought?.[key] || 0) : 0;
    if (key && bought >= SHOP_LIMITS[key]) return { ok: false, error: `今日限购 ${SHOP_LIMITS[key]} 个，明天再来` };
    if (save.coins < it.price) return { ok: false, error: "篮球币不足" };
    save.coins -= it.price;
    if (key) save.shop.bought[key] = bought + 1;
    const premium = it.tier === "premium";
    const bagKey = premium ? "berryPremium" : "berryNormal";
    save.bag[bagKey] = (save.bag[bagKey] || 0) + 1;
    return { ok: true, kind: "berry", tier: premium ? "premium" : "normal", count: save.bag[bagKey], left: key ? SHOP_LIMITS[key] - bought - 1 : null };
  }
  return { ok: false, error: "bad-item" };
}

/**
 * 看广告领取高级蛋：不扣币，按每日限领计数。
 * 返回 { ok, kind, tier, stock, left } 或 { ok:false, error }
 */
export function shopAdClaim(save, slot) {
  shopEnsure(save);
  const it = save.shop.slots[slot];
  if (!it || !isPremiumAd(it)) return { ok: false, error: "该商品不支持广告领取" };
  const key = limitKeyOf(it);
  const limit = SHOP_LIMITS[key];
  const bought = save.shop.bought?.[key] || 0;
  if (bought >= limit) return { ok: false, error: `今日限领 ${limit} 个，明天再来` };
  save.shop.bought[key] = bought + 1;
  const tier = "premium";
  save.eggs.stock ||= [];
  save.eggs.stock.push({ eggTier: tier, dex: eggDexForStock(save, tier, it.dex) });
  return { ok: true, kind: "egg", tier, stock: save.eggs.stock.length, left: limit - bought - 1 };
}





