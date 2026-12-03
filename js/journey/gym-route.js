/**
 * journey/gym-route.js —— 道馆路线（S69/S70/S72）
 * 参照口袋冒险：挑战馆主前先清一条 5 关路线——
 *   野生 1v1 → 路线训练家 5v5 → 宝箱 → 野生 1v1 → 馆主 5v5。
 * 前四关不推进主线，馆主战给徽章并解锁下一个道馆。
 * 存档：save.journey.route = { key, step }
 */
import { LEAGUE_GYMS } from "../../engine/readable/play-core.js?v=805";
import { buildMyRoster, buildWildMatch } from "./match-screen.js?v=805";
import { pickGymRoster } from "./gyms.js?v=805";
import { WILD_ROUTES, pickWildOpponent, recordWildResult } from "./wild.js?v=805";
import { leagueInfo, replayInfo } from "./season.js?v=805";
import { REGIONS, regionOf } from "./regions.js?v=805";
import { starterIds } from "../systems/build.js?v=805";
import { loadSet } from "../ui/settings.js?v=805";
import { grantXp } from "../systems/xp.js?v=805";
import { bumpDaily } from "../ui/earn.js?v=805";
import { ACHV } from "../systems/achv.js?v=805";
import { routePlanFor, routeWildBand } from "./route-plan.js?v=805";
import { facilityState } from "../systems/badge-unlocks.js?v=805";
import { grantStarItem } from "../systems/stars.js?v=805";
import { grantEvoItem } from "../systems/evo-items.js?v=805";

export const ROUTE_STEPS = [
  { id: "wild1", kind: "wild", name: "野生宝可梦", desc: "1v1 · 打赢可收服" },
  { id: "minor", kind: "minor", name: "路线训练家", desc: "5v5 · 小人物球队" },
  { id: "rest", kind: "rest", name: "宝箱", desc: "开启宝箱，可看广告领取双倍" },
  { id: "wild2", kind: "wild", name: "野生宝可梦", desc: "1v1 · 路线深处" },
  { id: "leader", kind: "leader", name: "馆主", desc: "5v5 · 胜利获得徽章" },
];

/** 每馆路线风味：路线名 / 训练家 / 宝箱地点 */
const ROUTE_META_BY_REGION = {
  kanto: [
    { route: "常磐森林", trainer: "短裤小子 阿明", rest: "尼比市补给", color: "#67a94a" },
    { route: "月见山", trainer: "捕虫少年 小武", rest: "华蓝市补给", color: "#3b8fd8" },
    { route: "地鼠洞", trainer: "水手 阿海", rest: "枯叶市补给", color: "#d8b23b" },
    { route: "岩山隧道", trainer: "园丁 小花", rest: "彩虹市补给", color: "#5aa86a" },
    { route: "宝可梦塔", trainer: "火箭队手下", rest: "浅红市补给", color: "#8a4a9c" },
    { route: "西尔佛公司", trainer: "超能少年 阿念", rest: "金黄市补给", color: "#b06ad8" },
    { route: "宝可梦屋", trainer: "登山男 阿岩", rest: "红莲岛补给", color: "#c8452f" },
    { route: "冠军之路", trainer: "火箭队干部", rest: "常磐市补给", color: "#a06a3a" },
  ],
  johto: [
    { route: "桔梗草原", trainer: "捕虫少年 阿守", rest: "桔梗市补给", color: "#8fb3d9" },
    { route: "桧皮森林", trainer: "捕虫少年 阿虫", rest: "桧皮镇补给", color: "#8fbf4a" },
    { route: "满金牧场", trainer: "短裤小子 阿金", rest: "满金市补给", color: "#c9b58a" },
    { route: "圆朱铃塔", trainer: "和尚 阿松", rest: "圆朱市补给", color: "#8a6ad8" },
    { route: "湛蓝海岬", trainer: "冲浪者 阿海", rest: "湛蓝市补给", color: "#d86a4a" },
    { route: "浅葱灯塔", trainer: "灯塔守卫 阿光", rest: "浅葱市补给", color: "#9aa8b3" },
    { route: "卡吉冰道", trainer: "登山男 阿冰", rest: "卡吉镇补给", color: "#6ac8d8" },
    { route: "烟墨龙穴", trainer: "龙之使者 阿龙", rest: "烟墨市补给", color: "#7a5ad8" },
  ],
};

function routeKey(save, info) {
  return `${save.journey?.regionNo || 1}-${save.journey?.season?.no || 1}-${info.venue}`;
}

/** 由信息、地区与进度对象生成统一的 5 关路线状态 */
function routeStateFor(save, info, reg, route, replay) {
  route.step = Math.max(0, Math.min(ROUTE_STEPS.length - 1, Number(route.step) || 0));
  const venue = Number(info.venue) || 0;
  const base = LEAGUE_GYMS[venue] || LEAGUE_GYMS[0];
  const display = reg.gyms?.[venue] || {};
  const src = info.gym || {};
  const gym = {
    ...base,
    ...src,
    types: display.types || src.types || base.types,
    abbr: display.abbr || src.abbr || base.abbr,
    color: display.color || src.color || base.color,
    color2: display.color2 || src.color2 || base.color2,
    regionId: reg.id,
    name: display.name || src.name || base.name,
    leader: display.leader || src.leader || "",
    typeCn: display.type || src.typeCn || (src.types || base.types || []).join("/"),
  };
  const metaList = ROUTE_META_BY_REGION[reg.id] || ROUTE_META_BY_REGION.kanto;
  const meta = metaList[venue] || metaList[0];
  const chestTitle = /补给$/.test(meta.rest) ? meta.rest.replace(/补给$/, "宝箱") : `${meta.route} · 宝箱`;
  const titles = [
    `${meta.route} · 前段`, meta.trainer, chestTitle, `${meta.route} · 深处`, `馆主 ${gym.leader}`,
  ];
  const steps = ROUTE_STEPS.map((s, i) => ({
    ...s,
    index: i,
    done: i < route.step,
    current: i === route.step,
    locked: i > route.step,
    title: titles[i] || s.name,
  }));
  return { info, gym, route, steps, step: route.step, meta, reg, replay: !!replay };
}

/** 当前主线道馆路线；非道馆战（四天王/结束）返回 null */
function currentRouteState(save) {
  const info = leagueInfo(save);
  if (!info || info.kind !== "league") return null;
  const j = (save.journey ||= {});
  const key = routeKey(save, info);
  if (!j.route || j.route.key !== key) j.route = { key, step: 0 };
  return routeStateFor(save, info, regionOf(save), j.route, false);
}

/** 已通关道馆的整条再战路线：独立进度，不占用主线 route */
function replayRouteState(save, r) {
  const regNo = Math.max(1, Math.min(REGIONS.length, Number(r.regionNo) || save.journey?.regionNo || 1));
  const venue = Number(r.venue) || 0;
  const info = replayInfo(save, venue, regNo);
  if (!info || info.kind !== "replay") return null;
  const key = `replay-${regNo}-${venue}`;
  const j = (save.journey ||= {});
  if (!j.replayRoute || j.replayRoute.key !== key) j.replayRoute = { key, venue, regionNo: regNo, step: 0 };
  return routeStateFor(save, info, REGIONS[regNo - 1], j.replayRoute, true);
}

/** 路线状态：优先读取再战路线，否则走当前主线道馆 */
export function routeState(save) {
  if (save?.journey?.replayRoute) {
    const st = replayRouteState(save, save.journey.replayRoute);
    if (st) return st;
    try { delete save.journey.replayRoute; } catch {}
  }
  return currentRouteState(save);
}

export function routeForGym(gym) {
  const types = gym.types || [];
  if (types.some((t) => ["Water", "Electric", "Flying"].includes(t))) return WILD_ROUTES.find((r) => r.id === "water") || WILD_ROUTES[0];
  if (types.some((t) => ["Fire", "Rock", "Ground", "Psychic"].includes(t))) return WILD_ROUTES.find((r) => r.id === "cave") || WILD_ROUTES[0];
  return WILD_ROUTES.find((r) => r.id === "grass") || WILD_ROUTES[0];
}

/** 路线野生等级按馆序走，不再跟路线属性等级带走 */
export function routeForVenue(gym, venue, regionNo = 1) {
  const band = routeWildBand(venue, regionNo);
  return { ...routeForGym(gym), minLevel: band.min, maxLevel: band.max };
}

/** 路线第一步：野生宝可梦 1v1；monId 可指定首发，未传则用首发第一位 */
export function buildRouteWild(save, monId = null) {
  const st = routeState(save);
  if (!st || st.steps[st.step]?.kind !== "wild") return null;
  const ids = starterIds(save);
  if (!ids.length) return null;
  const cur = st.steps[st.step];
  const regionNo = st.info.regionNo || save.journey?.regionNo || 1;
  const route = { ...routeForVenue(st.gym, st.info.venue, regionNo), name: cur.title };
  const opp = pickWildOpponent(save, route);
  const leadId = ids.find((id) => String(id) === String(monId)) || ids[0];
  const cfg = buildWildMatch(save, route, leadId, opp);
  if (!cfg) return null;
  cfg.mode = "route";
  cfg.routeStage = { kind: "wild", step: st.step, opp, monId: leadId, replay: !!st.replay };
  return cfg;
}

/** 路线第二步：小人物球队 5v5 */
export function buildRouteMinor(save) {
  const st = routeState(save);
  if (!st || st.step !== 1) return null;
  const gym = st.gym;
  const set = loadSet();
  const roster = pickGymRoster(gym.gym, gym.types, -12, gym.regionId);
  const home = {
    name: (save.coach?.name || "ME") + "队",
    abbr: (save.coach?.name || "ME").slice(0, 3).toUpperCase(),
    title: save.coach?.title || "",
    color: "#3b6fd8", color2: "#16224a",
    roster: buildMyRoster(save, 1), bench: [], human: true, boost: 0,
  };
  const away = {
    name: st.meta.trainer,
    abbr: "TRN",
    color: st.meta.color,
    color2: "#2a1a10",
    roster, bench: [], human: false, boost: 0,
  };
  return {
    home, away, difficulty: "rookie", quarterLen: 120, quarters: 2,
    autoSwitch: set.autoSwitch !== false,
    userAutoSubs: set.autoSubs !== false,
    specialFx: set.specialFx !== false,
    seed: (Date.now() ^ ((st.info.venue + 1) * 2654435761)) >>> 0,
    mode: "route",
    stamina: true,
    gym: { name: away.name, abbr: "TRN", color: away.color, color2: away.color2, elite: false },
    routeStage: { kind: "minor", step: st.step, replay: !!st.replay },
  };
}

function advance(save, expected) {
  const st = routeState(save);
  if (!st || st.step !== expected) return;
  const route = st.replay ? save.journey.replayRoute : save.journey.route;
  if (route) route.step = Math.min(ROUTE_STEPS.length - 1, st.step + 1);
}

/** 结算路线野生战：复用野球场收服/经验逻辑，但不消耗每日次数 */
export function recordRouteWild(save, engine, stage, quit = false) {
  const won = !quit && !!engine && engine.score[0] > engine.score[1];
  const opp = stage?.opp;
  const monId = stage?.monId;
  const st = routeState(save);
  const replay = !!st?.replay;
  const regionNo = st?.info?.regionNo || save.journey?.regionNo || 1;
  const plan = st ? routePlanFor(st.info.venue, regionNo) : null;
  const xp = quit ? 0 : (plan ? (won ? plan.wildXp : Math.round(plan.wildXp * 0.25)) : undefined);
  // 路线野生：打赢后由结算页选择是否用精灵球收服；再战也允许收服补齐图鉴
  const r = recordWildResult(save, { won, opp, monId, engine, xp, replay, autoCapture: false, captureOnReplay: true, countMatch: !quit });
  if (won) advance(save, stage?.step ?? 0);
  return { ...r, won, replay };
}

/** 结算路线小人物球队：金币 + 首发 XP，不推进主线 */
export function recordRouteMinor(save, engine, stage, quit = false) {
  const won = !quit && !!engine && engine.score[0] > engine.score[1];
  const myScore = Number(engine?.score?.[0]) || 0;
  const oppScore = Number(engine?.score?.[1]) || 0;
  const rawMargin = Math.abs(myScore - oppScore);
  const margin = Math.min(10, rawMargin);
  const st = routeState(save);
  const replay = !!st?.replay;
  const regionNo = st?.info?.regionNo || save.journey?.regionNo || 1;
  const normalCoins = won ? 35 + margin * 2 : 5;
  const coins = quit ? 0 : replay ? Math.max(1, Math.round(normalCoins * 0.1)) : normalCoins;
  save.coins = (save.coins || 0) + coins;
  const plan = st ? routePlanFor(st.info.venue, regionNo) : null;
  const xp = quit ? 0 : (plan ? (won ? plan.trainerXp : Math.round(plan.trainerXp * 0.25)) : (won ? 18 + margin * 3 : 6));
  const events = [];
  const anims = [];
  for (const id of starterIds(save)) {
    const mon = save.mons?.[id];
    if (mon) events.push(...grantXp(save, id, mon, xp, anims));
  }
  if (!quit) {
    bumpDaily("match");
    try { ACHV.evaluateMatch(save, { won, margin: rawMargin, myScore }); } catch {}
  }
  if (won) advance(save, stage?.step ?? 1);
  return { won, coins, xp, events, anims, replay };
}

/** 宝箱关：普通开启 1 个树果 + 20 币；看广告可双倍，随后推进路线 */
export function claimRouteRest(save, { double = false } = {}) {
  const st = routeState(save);
  if (!st || st.steps[st.step]?.kind !== "rest") return null;
  const mult = double ? 2 : 1;
  const baseCoins = 20 + (facilityState(save).wildBonus ? 10 : 0);
  save.bag ||= {};
  save.bag.berryNormal = (save.bag.berryNormal || 0) + mult;
  save.coins = (save.coins || 0) + baseCoins * mult;
  const starDrop = grantStarItem(save, st.info.regionNo || st.reg?.no || save.journey?.regionNo || 1, mult);
  // 35% 掉进化道具；看广告双倍时同掉 2 个
  const evoDrop = Math.random() < 0.35 ? grantEvoItem(save, mult) : null;
  advance(save, st.step);
  return {
    berry: mult,
    coins: baseCoins * mult,
    star: starDrop,
    evo: evoDrop,
    step: st.step,
    replay: !!st.replay,
    double: !!double,
  };
}

/** 馆主战前把路线标记为已清（馆主胜负由主线结算处理） */
export function markRouteLeader(save) {
  const st = routeState(save);
  if (st) st.route.step = ROUTE_STEPS.length - 1;
}
