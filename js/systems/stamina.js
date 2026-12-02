/**
 * systems/stamina.js —— 体力系统（S121）
 *
 * 体力上限随教练等级成长；体力按真实时间恢复，打比赛消耗。
 * 不依赖 reputation.js，直接读 save.rep.level，避免模块循环。
 */
export const STAMINA_BASE_MAX = 60;
export const STAMINA_PER_LEVEL = 5;
export const STAMINA_REGEN_MS = 60 * 1000; // 每 1 分钟恢复 1 点（10 分钟 10 点）
export const STAMINA_AD_BONUS = 20;            // 满体力时看广告可存的溢出量

const COST = {
  league: 10,
  replay: 10,
  playoff: 10,
  final: 10,
  elite: 15,
  daily: 10,
  wild: 5,
  route_wild: 5,
  route_minor: 10,
  route_leader: 10,
};

export function maxStaminaForLevel(level) {
  return STAMINA_BASE_MAX + STAMINA_PER_LEVEL * (Math.max(1, Number(level) || 1) - 1);
}

export function staminaCostOf(kind) {
  return COST[kind] ?? 10;
}

function snapshot(save, now) {
  const st = save.stamina || {};
  const level = Math.max(1, Number(save.rep?.level) || 1);
  const max = maxStaminaForLevel(level);
  const hardMax = max + STAMINA_AD_BONUS;
  const cur = Math.max(0, Math.min(hardMax, Number(st.cur) || 0));
  const at = Number(st.at) || now;
  const nextIn = cur >= max ? 0 : Math.max(0, STAMINA_REGEN_MS - ((now - at) % STAMINA_REGEN_MS));
  return {
    cur,
    max,
    hardMax,
    level,
    nextIn,
    pct: max > 0 ? Math.min(100, Math.round((cur / max) * 100)) : 0,
  };
}

export function ensureStamina(save, now = Date.now()) {
  save.stamina ||= {};
  const st = save.stamina;
  const level = Math.max(1, Number(save.rep?.level) || 1);
  const max = maxStaminaForLevel(level);
  const hardMax = max + STAMINA_AD_BONUS;
  if (!Number.isFinite(Number(st.cur))) {
    st.cur = max;
    st.max = max;
    st.at = now;
  }
  let cur = Math.max(0, Math.min(hardMax, Number(st.cur) || 0));
  const oldMax = Math.max(0, Number(st.max) || 0);
  // 升级提高上限时，把新增上限同时补进当前体力
  if (max > oldMax) cur = Math.min(hardMax, cur + (max - oldMax));
  let at = Number(st.at) || now;
  if (cur < max) {
    const ticks = Math.floor(Math.max(0, now - at) / STAMINA_REGEN_MS);
    if (ticks > 0) {
      cur = Math.min(max, cur + ticks);
      at += ticks * STAMINA_REGEN_MS;
    }
  } else {
    at = now;
  }
  st.cur = cur;
  st.max = max;
  st.at = at;
  return snapshot(save, now);
}

export function staminaInfo(save, now = Date.now()) {
  return ensureStamina(save, now);
}

/** 扣除体力；返回 ok=false 时不扣 */
export function spendStamina(save, costOrKind, now = Date.now()) {
  const cost = typeof costOrKind === "string"
    ? staminaCostOf(costOrKind)
    : Math.max(0, Math.round(Number(costOrKind) || 0));
  const info = ensureStamina(save, now);
  if (info.cur < cost) return { ok: false, cost, info };
  const wasFull = info.cur >= info.max;
  save.stamina.cur = info.cur - cost;
  if (wasFull) save.stamina.at = now;
  return { ok: true, cost, info: snapshot(save, now) };
}

/** 广告回满 */
export function refillStamina(save, now = Date.now()) {
  const info = ensureStamina(save, now);
  save.stamina.cur = info.max;
  save.stamina.at = now;
  return snapshot(save, now);
}

/**
 * 广告增加体力：未满时回满；已满时额外存储 STAMINA_AD_BONUS 点溢出体力。
 * 溢出上限 hardMax = max + STAMINA_AD_BONUS，避免无限叠加。
 */
export function grantAdStamina(save, now = Date.now()) {
  const info = ensureStamina(save, now);
  const before = info.cur;
  const next = info.cur < info.max
    ? info.max
    : Math.min(info.hardMax, info.cur + STAMINA_AD_BONUS);
  save.stamina.cur = next;
  save.stamina.at = now;
  return { ...snapshot(save, now), gained: Math.max(0, next - before) };
}

/** 教练升级后同步上限（ensureStamina 会补上新增容量） */
export function syncStaminaMax(save) {
  return ensureStamina(save);
}
