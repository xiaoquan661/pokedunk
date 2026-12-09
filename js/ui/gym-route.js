/**
 * ui/gym-route.js —— 道馆路线页（S86）
 * 沿用赛前对阵版式：双方战力、预计胜率、对手首发、系别克制、我方阵容。
 * 路线 5 关压成一条横向进度条，当前关对局放在首屏。
 */
import { routeState, routeForVenue } from "../journey/gym-route.js?v=814";
import { routePlanFor } from "../journey/route-plan.js?v=814";
import { regionOf } from "../journey/regions.js?v=814";
import { wildRoutePool } from "../journey/wild.js?v=814";
import { buildMyRoster } from "../journey/match-screen.js?v=814";
import { pickGymRoster } from "../journey/gyms.js?v=814";
import { starterPower, starterIds } from "../systems/build.js?v=814";
import { facilityState } from "../systems/badge-unlocks.js?v=814";
import { starItemForRegion } from "../systems/stars.js?v=814";
import { TYPE_CHART, TYPE_COLORS } from "../../engine/readable/play-core.js?v=814";
import { GYM_BADGES, badgesForRegion, badgeMedal } from "./badges.js?v=814";
import { ICON } from "./icons.js?v=814";
import { loadSave } from "../storage.js?v=814";

/* ---------------- 宝箱开箱动画 ---------------- */
const CHEST_FX_CSS = `
.chest-fx{position:fixed;inset:0;z-index:1300;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:26px;background:radial-gradient(circle at 50% 42%,rgba(26,20,9,.78),rgba(4,5,10,.94) 68%);backdrop-filter:blur(5px);opacity:0;transition:opacity .22s ease;overflow:hidden}
.chest-fx.in{opacity:1}
.chest-fx.out{opacity:0}
.chest-fx-flash{position:fixed;inset:0;z-index:4;background:#fff;opacity:0;pointer-events:none}
.chest-fx.opened .chest-fx-flash{animation:chestWhiteFlash .5s ease-out .02s both}
.chest-fx-white{position:absolute;left:50%;top:43%;z-index:3;width:180px;height:180px;border-radius:50%;background:radial-gradient(circle,#fff 0 42%,rgba(255,255,255,.96) 56%,rgba(255,255,255,.45) 68%,rgba(255,255,255,0) 76%);transform:translate(-50%,-50%) scale(.2);opacity:0;filter:blur(1px);pointer-events:none}
.chest-fx.opened .chest-fx-white{animation:chestWhiteBurst .64s cubic-bezier(.15,.7,.3,1) both}
.chest-fx-rays{position:absolute;left:50%;top:43%;width:300px;height:300px;transform:translate(-50%,-50%);background:conic-gradient(from 0deg,rgba(255,214,90,.28) 0 7deg,transparent 7deg 30deg,rgba(255,214,90,.2) 30deg 37deg,transparent 37deg 60deg,rgba(255,214,90,.24) 60deg 67deg,transparent 67deg 90deg,rgba(255,214,90,.18) 90deg 97deg,transparent 97deg 120deg,rgba(255,214,90,.24) 120deg 127deg,transparent 127deg 150deg,rgba(255,214,90,.2) 150deg 157deg,transparent 157deg 180deg,rgba(255,214,90,.24) 180deg 187deg,transparent 187deg 210deg,rgba(255,214,90,.18) 210deg 217deg,transparent 217deg 240deg,rgba(255,214,90,.24) 240deg 247deg,transparent 247deg 270deg,rgba(255,214,90,.2) 270deg 277deg,transparent 277deg 300deg,rgba(255,214,90,.24) 300deg 307deg,transparent 307deg 330deg,rgba(255,214,90,.18) 330deg 337deg,transparent 337deg 360deg);border-radius:50%;filter:blur(2px);opacity:0;transform:translate(-50%,-50%) scale(.45)}
.chest-fx.opened .chest-fx-rays{animation:chestRays 1.1s ease-out forwards,chestSpin 14s linear 1.1s infinite}
.chest-fx-glow{position:absolute;left:50%;top:44%;width:150px;height:150px;transform:translate(-50%,-50%) scale(.2);border-radius:50%;background:radial-gradient(circle,rgba(255,238,170,.95),rgba(255,197,66,.5) 35%,transparent 68%);opacity:0;filter:blur(2px)}
.chest-fx.opened .chest-fx-glow{animation:chestBloom .55s ease-out .05s forwards}
.chest-fx-stage{position:relative;width:150px;height:132px;display:grid;place-items:center;animation:chestDrop .5s cubic-bezier(.2,1.5,.4,1) both}
.chest-fx.opened .chest-fx-stage{animation:chestLand .5s ease both}
.chest-svg{width:150px;height:126px;overflow:visible;filter:drop-shadow(0 12px 18px rgba(0,0,0,.55))}
.chest-lid{transform-box:fill-box;transform-origin:50% 92%;transition:transform .48s cubic-bezier(.3,1.4,.5,1),opacity .2s ease .3s}
.chest-fx.opened .chest-lid{transform:rotate(-108deg);opacity:0}
.chest-body{transform-box:fill-box;transform-origin:50% 100%}
.chest-fx.opened .chest-body{animation:chestBody .5s ease both}
.chest-sparkles{position:absolute;left:50%;top:46%;width:1px;height:1px;pointer-events:none}
.chest-spark{position:absolute;left:0;top:0;width:6px;height:6px;border-radius:50%;background:#ffe98a;box-shadow:0 0 8px #ffd54a;opacity:0}
.chest-fx.opened .chest-spark{animation:chestSpark .9s ease-out var(--sd,0s) forwards}
.chest-fx-title{position:relative;font:700 18px var(--sport,sans-serif);letter-spacing:.12em;color:var(--gold,#f5c542);text-shadow:0 2px 12px rgba(245,197,66,.45);opacity:0;transform:translateY(6px)}
.chest-fx.opened .chest-fx-title{animation:chestIn .35s ease .48s forwards}
.chest-fx-rewards{position:relative;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:min(330px,100%);max-width:330px}
.chest-rw{display:flex;align-items:center;gap:10px;min-width:0;padding:12px;border:1px solid rgba(245,197,66,.3);border-radius:12px;background:linear-gradient(160deg,rgba(255,221,120,.13),rgba(0,0,0,.36));box-shadow:0 6px 18px rgba(0,0,0,.28);opacity:0;transform:translateY(10px) scale(.94)}
.chest-fx.opened .chest-rw{animation:chestIn .4s cubic-bezier(.2,1.3,.4,1) var(--rd,.6s) forwards}
.chest-rw i{width:40px;height:40px;flex:none;display:grid;place-items:center}
.chest-rw i svg{width:38px;height:38px}
.chest-rw b{display:block;font:700 16px var(--sport,sans-serif);color:#fff;line-height:1.15}
.chest-rw small{display:block;margin-top:2px;font-size:11.5px;color:rgba(255,255,255,.64);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.chest-fx-btn{position:relative;margin-top:2px;min-width:142px;padding:11px 20px;border:1px solid rgba(245,197,66,.55);border-radius:999px;background:linear-gradient(180deg,#ffd75e,#e4a51c);color:#1a1204;font:700 13px var(--sport,sans-serif);letter-spacing:.08em;box-shadow:0 8px 22px rgba(228,165,28,.3);opacity:0;pointer-events:none}
.chest-fx.found .chest-fx-btn{animation:chestIn .3s ease forwards;pointer-events:auto}
@keyframes chestDrop{0%{opacity:0;transform:translateY(-22px) scale(.82)}100%{opacity:1;transform:none}}
@keyframes chestLand{0%,100%{transform:none}35%{transform:translateY(-5px) scale(1.03)}70%{transform:translateY(1px) scale(.98)}}
@keyframes chestBody{0%,100%{transform:none}30%{transform:translateX(2px)}60%{transform:translateX(-1px)}}
@keyframes chestWhiteFlash{0%{opacity:0}16%{opacity:.94}42%{opacity:.3}100%{opacity:0}}
@keyframes chestWhiteBurst{0%{opacity:0;transform:translate(-50%,-50%) scale(.2)}14%{opacity:1;transform:translate(-50%,-50%) scale(1.02)}28%{opacity:1;transform:translate(-50%,-50%) scale(1.45)}100%{opacity:0;transform:translate(-50%,-50%) scale(7.2)}}
@keyframes chestRays{0%{opacity:0;transform:translate(-50%,-50%) scale(.4) rotate(0)}35%{opacity:.9}100%{opacity:.42;transform:translate(-50%,-50%) scale(1) rotate(26deg)}}
@keyframes chestSpin{to{transform:translate(-50%,-50%) scale(1) rotate(386deg)}}
@keyframes chestBloom{0%{opacity:0;transform:translate(-50%,-50%) scale(.2)}45%{opacity:1;transform:translate(-50%,-50%) scale(1.45)}100%{opacity:.62;transform:translate(-50%,-50%) scale(1.05)}}
@keyframes chestSpark{0%{opacity:0;transform:translate(0,0) scale(.4)}18%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.1)}}
@keyframes chestIn{to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.chest-fx,.chest-fx *{animation-duration:.01ms!important;animation-delay:0ms!important;transition-duration:.01ms!important}}
`;

/** 播放开箱动画；奖励入账后调用，返回关闭 Promise */
export function playChestOpen(reward = {}) {
  if (typeof document === "undefined") return Promise.resolve();
  if (!document.getElementById("chest-fx-style")) {
    const style = document.createElement("style");
    style.id = "chest-fx-style";
    style.textContent = CHEST_FX_CSS;
    document.head.appendChild(style);
  }
  const r = reward || {};
  const cards = [];
  if (r.berry) cards.push({ icon: ICON.berry, name: "普通树果", val: `×${r.berry}` });
  if (r.coins) cards.push({ icon: ICON.coin, name: "篮球币", val: `+${r.coins}` });
  if (r.star) cards.push({ icon: ICON.star, name: r.star.name, val: `×${r.double ? 2 : 1}` });
  if (r.evo) cards.push({ icon: ICON[r.evo.id] || ICON.chest, name: r.evo.name, val: `×${r.evo.n}` });

  const ov = document.createElement("div");
  ov.className = "chest-fx";
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-label", "宝箱开启");
  const sparks = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2 + 0.3;
    const dist = 52 + (i % 4) * 13;
    return `<span class="chest-spark" style="--dx:${(Math.cos(a) * dist).toFixed(1)}px;--dy:${(Math.sin(a) * dist - 14).toFixed(1)}px;--sd:${(i % 5) * 0.04}s"></span>`;
  }).join("");
  ov.innerHTML = `
    <div class="chest-fx-flash"></div>
    <div class="chest-fx-rays"></div>
    <div class="chest-fx-glow"></div>
    <div class="chest-fx-white"></div>
    <div class="chest-fx-stage">
      <svg class="chest-svg" viewBox="0 0 120 100" aria-hidden="true">
        <g class="chest-lid">
          <path d="M16 46V34c0-10 8-18 18-18h52c10 0 18 8 18 18v12z" fill="#c98b23" stroke="#5a3510" stroke-width="4" stroke-linejoin="round"/>
          <path d="M22 40V34c0-8 6-14 14-14h48c8 0 14 6 14 14v6z" fill="#ffe08a"/>
          <path d="M24 32h20" stroke="#fff8d8" stroke-width="3" stroke-linecap="round" opacity=".7"/>
          <rect x="52" y="37" width="16" height="13" rx="2" fill="#ffefb5" stroke="#5a3510" stroke-width="3"/>
        </g>
        <g class="chest-body">
          <path d="M14 44h92v35c0 6-5 11-11 11H25c-6 0-11-5-11-11z" fill="#b8781c" stroke="#5a3510" stroke-width="4"/>
          <path d="M14 56h92M34 44v46M86 44v46" stroke="#6b4212" stroke-width="3"/>
          <rect x="50" y="53" width="20" height="24" rx="3" fill="#ffeeba" stroke="#5a3510" stroke-width="3"/>
          <circle cx="60" cy="63" r="2.6" fill="#5a3510"/>
          <path d="M60 66v6" stroke="#5a3510" stroke-width="2.4" stroke-linecap="round"/>
        </g>
      </svg>
      <div class="chest-sparkles">${sparks}</div>
    </div>
    <div class="chest-fx-title">宝箱开启</div>
    <div class="chest-fx-rewards">${cards.map((c, i) => `
      <div class="chest-rw" style="--rd:${0.68 + i * 0.12}s">
        <i>${c.icon || ICON.chest}</i>
        <span><b>${esc(c.val)}</b><small>${esc(c.name)}</small></span>
      </div>`).join("")}
    </div>
    <button type="button" class="chest-fx-btn">继续路线</button>`;

  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("in"));
  const reduced = !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const started = Date.now();
  const timers = [];
  const showNow = () => {
    timers.forEach(clearTimeout);
    ov.classList.add("opened", "found");
  };
  if (reduced) {
    showNow();
  } else {
    timers.push(setTimeout(() => {
      ov.classList.add("opened");
      timers.push(setTimeout(() => ov.classList.add("found"), 1000));
    }, 380));
  }

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      ov.classList.add("out");
      ov.classList.remove("in");
      setTimeout(() => { ov.remove(); resolve(); }, 230);
    };
    ov.addEventListener("click", () => {
      if (ov.classList.contains("found")) { finish(); return; }
      // 动画播放中允许点击快进，避免过长的遮罩无响应窗口
      if (Date.now() - started > 300) showNow();
    });
  });
}

const TYPE_ZH = { Normal: "一般", Fire: "火", Water: "水", Electric: "电", Grass: "草", Ice: "冰", Fighting: "格斗", Poison: "毒", Ground: "地面", Flying: "飞行", Psychic: "超能力", Bug: "虫", Rock: "岩石", Ghost: "幽灵", Dragon: "龙", Dark: "恶", Steel: "钢", Fairy: "妖精" };
const POS_ZH = { PG: "控卫", SG: "分卫", SF: "小前", PF: "大前", C: "C" };

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const monName = (dex) => String((window.__PJ_DEX_ROWS || []).find((r) => r[0] === dex)?.[1] || `No.${dex}`).replace(/#\d+$/, "");
const avgOvr = (list) => {
  const arr = (list || []).filter((p) => p && Number.isFinite(Number(p.ovr)));
  return arr.length ? Math.round(arr.reduce((n, p) => n + Number(p.ovr), 0) / arr.length) : 0;
};
const winPct = (my, opp) => Math.round(Math.max(0.05, Math.min(0.95, 0.5 + (my - opp) * 0.03)) * 100);

function bestTypeMult(atkTypes, defTypes) {
  let best = { mult: 0, atkType: null, defType: null };
  for (const a of atkTypes || []) {
    let m = 1, hit = null;
    const [strong, weak, immune] = TYPE_CHART[a] || [[], [], []];
    for (const d of defTypes || []) {
      if (immune.includes(d)) { m = 0; hit = d; break; }
      if (strong.includes(d)) { m *= 2; hit = d; }
      else if (weak.includes(d)) { m *= 0.5; hit = hit || d; }
    }
    if (m > best.mult) best = { mult: m, atkType: a, defType: hit || (defTypes || [])[0] || null };
  }
  return best;
}

const typeHintLine = (rows, cls, label) => rows.length
  ? `<p class="pth ${cls}"><span>${label}</span>${rows.map((x) => `<b>${TYPE_ZH[x.atkType] || x.atkType}</b><i>→</i>${TYPE_ZH[x.defType] || x.defType}<em>×${x.mult}</em>`).join(" · ")}</p>`
  : "";

function vsTypeHints(myRoster, oppRoster) {
  const mine = [], theirs = [];
  const homeByPos = new Map((myRoster || []).map((p) => [p.pos, p]));
  const awayByPos = new Map((oppRoster || []).map((p) => [p.pos, p]));
  for (const pos of ["PG", "SG", "SF", "PF", "C"]) {
    const h = homeByPos.get(pos), a = awayByPos.get(pos);
    if (!h || !a) continue;
    const hm = bestTypeMult(h.types, a.types);
    const am = bestTypeMult(a.types, h.types);
    if (hm.mult > 1) mine.push(hm);
    if (am.mult > 1) theirs.push(am);
  }
  return { mine, theirs };
}

const monCardHtml = (p, clickable = false, smallText = "") => {
  if (!p?.dex) return "";
  const nm = monName(p.dex);
  const tc = TYPE_COLORS[p.types?.[0]] || "#5a6a92";
  const tag = clickable ? "button" : "div";
  const attrs = clickable ? ` type="button" data-dex="${p.dex}" aria-label="查看 ${esc(nm)} 详情"` : "";
  return `<${tag} class="pms-mon${clickable ? " pms-opp-card" : ""}"${attrs} style="--tc:${tc}">
    <span class="pms-ovr">${p.ovr ?? ""}</span>
    <img src="./sprites/${p.dex}.png" alt=""><b>${esc(nm)}</b><small>${esc(smallText || POS_ZH[p.pos] || p.pos || "")}</small>
  </${tag}>`;
};

const leadCardHtml = (p, selected, save) => {
  if (!p?.dex) return "";
  const nm = monName(p.dex);
  const tc = TYPE_COLORS[p.types?.[0]] || "#5a6a92";
  const mon = p.saveId ? save.mons?.[p.saveId] : null;
  return `<button type="button" class="pms-mon pms-lead-card${selected ? " on" : ""}" data-lead="${p.saveId}" style="--tc:${tc}" aria-pressed="${selected ? "true" : "false"}">
    <span class="pms-ovr">${p.ovr ?? ""}</span>
    <img src="./sprites/${p.dex}.png" alt=""><b>${esc(nm)}</b><small>Lv.${mon?.level || "?"}</small>
  </button>`;
};

/** 当前关卡：沿用赛前对阵结构 */
const STEP_ZH = { wild: "野生", minor: "训练家", rest: "宝箱", leader: "馆主" };

/** 宏大地图：8 馆轴 + 四天王/冠军/联盟 + 当前路线 5 关 */
function routeMapHtml(save, st) {
  const reg = st.reg || regionOf(save);
  const gyms = reg.gyms || [];
  const season = save?.journey?.season || {};
  const badgeSet = new Set((season.badges || []).filter((b) => b !== "champion"));
  const badgeCount = badgeSet.size;
  const venue = Number(st.info?.venue) || 0;
  const fkDone = !!season.fourKings?.cleared;
  const fkOpen = badgeCount >= 8;
  const champ = !!season.champion;

  const nodes = gyms.map((g, i) => {
    const done = badgeSet.has(g.badge);
    const cur = i === venue;
    const state = done ? "done" : cur ? "cur" : "lock";
    return `<div class="rm-gym ${state}">
      <span class="rm-no">${i + 1}</span>
      ${badgeMedal(g.badge, 20, { earned: done })}
      <small>${esc(g.name.replace(/道馆$/, "").slice(0, 2))}</small>
    </div>`;
  }).join("");

  const steps = st.steps.map((s) => {
    const state = s.done ? "done" : s.current ? "cur" : "lock";
    return `<div class="rm-step ${state}"><i>${s.done ? "✓" : s.index + 1}</i><small>${STEP_ZH[s.kind] || s.name}</small></div>`;
  }).join("");

  return `<section class="route-map">
    <div class="rm-head">
      <b>冒险地图</b>
      <span>${esc(reg.name)} · ${badgeCount}/8 徽章 · 路线 ${st.step + 1}/5</span>
      <button type="button" class="rm-more" data-progress>完整进度 ›</button>
    </div>
    <div class="rm-gyms">${nodes}</div>
    <div class="rm-goals">
      <div class="rm-goal ${fkDone ? "done" : fkOpen ? "cur" : "lock"}"><b>四天王</b><small>${fkDone ? "已通关" : fkOpen ? "可挑战" : `${badgeCount}/8 徽章`}</small></div>
      <div class="rm-goal ${champ ? "done" : "lock"}"><b>冠军</b><small>${champ ? "已达成" : "击败四天王"}</small></div>
      <div class="rm-goal ${fkOpen ? "cur" : "lock"}"><b>联盟邀请赛</b><small>${fkOpen ? "已开放" : "需 8 枚徽章"}</small></div>
    </div>
    <div class="rm-route">${steps}</div>
  </section>`;
}

function matchupHtml(save, st, leadId = null) {
  const cur = st.steps[st.step];
  const reg = st.reg || regionOf(save);
  const regionNo = st.info.regionNo || save.journey?.regionNo || 1;
  const gb = badgesForRegion(reg.id)[Number(st.info.venue)] || GYM_BADGES[0];
  const myRoster = buildMyRoster(save, 1);
  const coach = save.coach?.name || "我";

  if (cur.kind === "rest") {
    const chestCoins = 20 + (facilityState(save).wildBonus ? 10 : 0);
    const star = starItemForRegion(regionNo);
    return `<section class="route-chest">
      <div class="route-chest-ico">${ICON.chest}</div>
      <b class="route-chest-title">${esc(cur.title)}</b>
      <span class="route-chest-sub">开启获得基础奖励 · 看广告可领取双倍</span>
      <div class="route-chest-rewards">
        <div class="route-rest-item"><i>${ICON.berry}</i><b>普通树果 ×1</b></div>
        <div class="route-rest-item"><i>${ICON.coin}</i><b>篮球币 +${chestCoins}</b></div>
        ${star ? `<div class="route-rest-item"><i>★</i><b>${star.name} ×1</b></div>` : ""}
      </div>
    </section>`;
  }

  let oppRoster = [];
  let oppName = "";
  let oppSub = "";
  let oppTitle = "对手首发";
  let myTitle = "我方阵容";
  let myCards = "";
  let oppCards = "";
  let myPowerText = "";
  let winBase = 0;
  let winOpp = 0;
  let typeHtml = "";

  if (cur.kind === "wild") {
    const route = routeForVenue(st.gym, st.info.venue, regionNo);
    const lead = myRoster.find((p) => String(p.saveId) === String(leadId)) || myRoster[0];
    const pool = wildRoutePool(route, save).slice();
    const target = 45 + ((route.minLevel + route.maxLevel) / 2) * 1.2;
    pool.sort((a, b) => Math.abs((a.ovr || 60) - target) - Math.abs((b.ovr || 60) - target));
    const possible = pool.slice(0, 5);
    oppName = "野生宝可梦";
    oppSub = `Lv.${route.minLevel}–${route.maxLevel}`;
    oppTitle = "可能遇到";
    myTitle = "我方首发 · 点击选择";
    myCards = myRoster.length
      ? `<div class="pms-start route-lead-pick">${myRoster.map((p) => leadCardHtml(p, String(p.saveId) === String(lead?.saveId), save)).join("")}</div>`
      : `<div class="route-one"><span class="route-empty">首发为空</span></div>`;
    oppCards = possible.map((p) => monCardHtml({ ...p, ovr: p.ovr || 60 }, true, TYPE_ZH[p.types?.[0]] || "")).join("");
    myPowerText = `战力 ${lead?.ovr ?? 0}`;
    winBase = lead?.ovr || 60;
    winOpp = target;
    typeHtml = `<div class="pms-type-hint">
      <div class="pth-head"><b>系别克制</b><small>路线属性</small></div>
      <p class="pth neutral">野生属性：${route.types.map((t) => TYPE_ZH[t] || t).join(" / ")} · 以实际遭遇为准</p>
    </div>`;
  } else {
    if (cur.kind === "minor") {
      oppRoster = pickGymRoster(st.gym.gym, st.gym.types, -12, st.gym.regionId);
      oppName = st.meta.trainer;
      oppSub = `路线训练家 · 战力 ${avgOvr(oppRoster)}`;
    } else {
      oppRoster = st.info.leaderRoster || [];
      oppName = st.gym.leader;
      oppSub = `${st.gym.name} · 战力 ${st.info.targetPower || avgOvr(oppRoster)}`;
    }
    const myPower = starterPower(save);
    const oppPower = avgOvr(oppRoster);
    oppCards = oppRoster.slice(0, 5).map((p) => monCardHtml(p, true)).join("");
    myCards = myRoster.slice(0, 5).map((p) => monCardHtml(p, false)).join("");
    myPowerText = `战力 ${myPower}`;
    winBase = myPower;
    winOpp = st.info.targetPower || oppPower;
    const hints = vsTypeHints(myRoster, oppRoster);
    typeHtml = `<div class="pms-type-hint">
      <div class="pth-head"><b>系别克制</b><small>仅列出发动 ×2 的属性优势</small></div>
      ${typeHintLine(hints.mine, "good", "我方")}
      ${typeHintLine(hints.theirs, "bad", "敌方")}
      ${!hints.mine.length && !hints.theirs.length ? '<p class="pth neutral">双方首发暂无 ×2 属性优势</p>' : ""}
    </div>`;
  }

  const winP = winPct(winBase, winOpp);
  const plan = routePlanFor(st.info.venue, regionNo);
  const winXp = cur.kind === "wild" ? plan.wildXp : cur.kind === "minor" ? plan.trainerXp : cur.kind === "leader" ? plan.leaderXp : 0;
  const staminaCost = cur.kind === "wild" ? 5 : cur.kind === "minor" || cur.kind === "leader" ? 10 : 0;
  return `<section class="route-pms" style="--tc:${gb.color}">
    <span class="brief-stage">当前 · ${STEP_ZH[cur.kind] || "关卡"}</span>
    <h2>${esc(cur.title)}</h2>
    <div class="brief-vs">
      <div class="brief-side"><b>${esc(coach)}</b><small>${esc(myPowerText)}</small></div>
      <span class="brief-vs-txt">对阵</span>
      <div class="brief-side away" style="--tc:${gb.color}"><b>${esc(oppName)}</b><small>${esc(oppSub)}</small></div>
    </div>
    <div class="brief-winrow"><span>预计胜率</span><div class="brief-winbar"><i style="width:${winP}%"></i></div><b style="color:${winP >= 50 ? "#57c785" : "#ff8f7c"}">${winP}%</b></div>
    ${winXp || staminaCost ? `<p class="route-xp">${winXp ? `胜利奖励 · 每名首发经验 <b>+${winXp}</b>` : ""}${staminaCost ? `${winXp ? " · " : ""}体力 -${staminaCost}` : ""}${cur.kind === "wild" ? ` · 精灵球 ${save.bag?.pokeBall || 0}` : ""}</p>` : ""}
    <div class="pms-sec"><b>${oppTitle}</b><div class="pms-opp">${oppCards}</div></div>
    ${typeHtml}
    <div class="pms-head"><b>${myTitle}</b></div>
    ${cur.kind === "wild" ? myCards : `<div class="pms-start">${myCards}</div>`}
  </section>`;
}

export function openGymRoute(save, opts = {}) {
  const embed = !!opts.host;
  const wrap = embed ? opts.host : document.createElement("div");
  if (!embed) {
    wrap.className = "pj-scrim page-modal route-modal";
    wrap.style.cssText = "position:fixed;inset:0;z-index:900;background:rgba(5,8,16,.72);display:grid;place-items:center;padding:10px";
  }
  wrap.innerHTML = embed
    ? `<div class="route-shell route-embed-shell">
        <div class="sub-page route-body"></div>
        <div class="route-foot"></div>
      </div>`
    : `<div class="pj-page-card"><div class="route-shell">
        <div class="sub-page pj-page-body route-body"></div>
        <div class="route-foot"></div>
      </div></div>`;
  const shell = wrap.querySelector(".route-shell");
  const body = wrap.querySelector(".route-body");
  const foot = wrap.querySelector(".route-foot");
  if (!embed) (document.getElementById("stage") || document.body).appendChild(wrap);

  let state = { notice: opts.notice || "", flash: "" };
  let leadId = null;
  const close = () => { if (!embed) wrap.remove(); opts.onBack?.(); };

  const render = () => {
    const f = loadSave() || save;
    const st = routeState(f);
    if (!st) {
      body.innerHTML = `<div class="page-head"><button class="back" data-back>‹</button><h2>道馆路线</h2></div>
        <p class="page-sub">当前没有可挑战的道馆。</p>
        <div class="route-acts"><button class="pk-btn-gold" data-back>返 回</button></div>`;
      return;
    }
    const cur = st.steps[st.step];
    const reg = st.reg || regionOf(f);
    const gb = badgesForRegion(reg.id)[Number(st.info.venue)] || GYM_BADGES[0];
    const starterList = starterIds(f);
    if (!leadId || !starterList.some((id) => String(id) === String(leadId))) leadId = starterList[0] || null;
    const badgeCount = (f.journey?.season?.badges || []).filter((b) => b !== "champion").length;
    const doneCount = st.steps.filter((s) => s.done).length;
    const gymTotal = reg.gyms?.length || 8;
    const venueNo = Number(st.info.venue) + 1;
    const hasArt = reg.id === "kanto" || reg.id === "johto" || reg.id === "hoenn" || reg.id === "sinnoh" || reg.id === "unova";
    const gymArt = hasArt ? {
      gym: `./assets/adventure/gym-${reg.id}-${venueNo}.webp`,
      leader: `./assets/adventure/leader-${reg.id}-${venueNo}.png`,
      badges: reg.id === "kanto" ? "./assets/adventure/badge-kanto-1.png" : reg.id === "johto" ? "./assets/adventure/badge-johto-1.svg" : reg.id === "sinnoh" ? "./assets/adventure/badge-sinnoh-1.png" : reg.id === "unova" ? "./assets/adventure/badge-unova-1.png" : "",
    } : null;

    body.innerHTML = `
      <style>
        .route-modal{padding:12px!important}
        .route-modal .pj-page-card{width:min(390px,calc(100% - 24px));height:min(84%,720px);max-height:none;border-radius:10px}
        .route-shell{display:flex;flex-direction:column;flex:1;min-height:0}
        .route-embed-shell{height:100%}
        .route-embed .route-body{flex:1;min-height:0;overflow-y:auto;padding:4px 12px 10px!important;background:transparent}
        .route-body{flex:1;min-height:0;overflow-y:auto;padding:4px 12px 10px!important}
        .route-foot{flex:none;display:flex;gap:7px;padding:8px 12px calc(8px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line,rgba(255,255,255,.12));background:var(--panel,#12224a);box-shadow:0 -8px 20px rgba(0,0,0,.18)}
        .route-foot .pk-btn-gold{flex:1;min-width:0;padding:10px 6px}
        .route-foot .pk-btn-gold.pm-ghost{background:var(--panel-2,#12224a)!important;color:var(--text,#fff)!important;border:1px solid var(--line,rgba(255,255,255,.18))!important;box-shadow:none!important}
        .route-foot .pm-ghost[data-spectate]{flex:1;border-color:color-mix(in srgb,var(--r-green,#b8e63c) 42%,var(--line,rgba(255,255,255,.18)))!important}
        .route-foot .pm-ghost[data-back]{flex:0 0 88px}
        .route-body .page-sub{margin-bottom:8px}
        .route-head-right{margin-left:auto;display:flex;align-items:center;gap:8px;flex:none}
        .route-head-right .count{margin-left:0;color:var(--r-green,#b8e63c)}
        .route-map{margin:0 0 8px;padding:9px 10px 8px;border:1px solid rgba(184,230,60,.24);border-radius:10px;background:linear-gradient(180deg,rgba(184,230,60,.06),rgba(0,0,0,.18))}
        .rm-head{display:flex;align-items:center;gap:7px;margin-bottom:7px;min-width:0}
        .rm-head b{font:700 12px var(--sport,sans-serif);color:var(--r-green,#b8e63c);flex:none}
        .rm-head span{font-size:8.5px;color:var(--text-dim,#b9b0a0);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .rm-more{margin-left:auto;flex:none;padding:3px 7px;border-radius:999px;border:1px solid rgba(184,230,60,.4);background:rgba(184,230,60,.08);color:var(--r-green,#b8e63c);font:700 8.5px var(--sport,sans-serif);white-space:nowrap}
        .rm-gyms{position:relative;display:grid;grid-template-columns:repeat(8,1fr);gap:2px;padding-top:1px}
        .rm-gyms::before{content:"";position:absolute;left:6%;right:6%;top:15px;height:2px;background:rgba(255,255,255,.12);z-index:0}
        .rm-gym{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:1px;padding:1px 0 2px;border-radius:5px;border:1px solid transparent;opacity:.42}
        .rm-gym.done{opacity:1}
        .rm-gym.cur{opacity:1;border-color:rgba(184,230,60,.75);background:rgba(184,230,60,.1)}
        .rm-gym .rm-no{font:700 7px var(--sport,sans-serif);color:var(--text-dim,#b9b0a0);line-height:1}
        .rm-gym .badge-medal{filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
        .rm-gym small{font:700 7.5px var(--sport,sans-serif);color:var(--text-dim,#b9b0a0);white-space:nowrap}
        .rm-gym.cur small{color:var(--r-green,#b8e63c)}
        .rm-goals{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:6px}
        .rm-goal{display:flex;flex-direction:column;gap:1px;padding:4px 5px;border-radius:5px;border:1px solid var(--line,rgba(255,255,255,.1));background:rgba(0,0,0,.14);min-width:0}
        .rm-goal b{font:700 8.5px var(--sport,sans-serif);color:var(--text,#fff);white-space:nowrap}
        .rm-goal small{font-size:7.5px;color:var(--text-dim,#b9b0a0);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .rm-goal.cur{border-color:rgba(184,230,60,.5);background:rgba(184,230,60,.08)}
        .rm-goal.done{opacity:.72}
        .rm-goal.lock{opacity:.4}
        .rm-route{display:grid;grid-template-columns:repeat(5,1fr);gap:3px;margin-top:6px}
        .rm-step{display:flex;flex-direction:column;align-items:center;gap:1px;padding:3px 1px;border-radius:5px;border:1px solid var(--line,rgba(255,255,255,.1));background:rgba(0,0,0,.12)}
        .rm-step i{font:700 8px var(--sport,sans-serif);font-style:normal;color:var(--text-dim,#b9b0a0)}
        .rm-step small{font:700 7.5px var(--sport,sans-serif);color:var(--text-dim,#b9b0a0)}
        .rm-step.done{opacity:.62}
        .rm-step.cur{border-color:rgba(184,230,60,.65);background:rgba(184,230,60,.12)}
        .rm-step.cur i,.rm-step.cur small{color:var(--r-green,#b8e63c)}
        .rm-step.lock{opacity:.38}
        .route-progress{margin:0 0 8px;padding:8px 10px 9px;border:1px solid rgba(184,230,60,.22);border-radius:9px;background:linear-gradient(180deg,rgba(184,230,60,.05),rgba(0,0,0,.16))}
        .rp-top{display:flex;align-items:baseline;gap:7px;margin-bottom:9px;min-width:0}
        .rp-top b{flex:none;font:700 11px var(--sport,sans-serif);color:var(--r-green,#b8e63c)}
        .rp-count{flex:none;font:700 12px var(--sport,sans-serif);color:var(--text,#fff);font-variant-numeric:tabular-nums}
        .rp-top em{margin-left:auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-style:normal;font-size:8.5px;color:var(--text-dim,#b9b0a0)}
        .rp-steps{position:relative;display:grid;grid-template-columns:repeat(5,1fr);gap:2px}
        .rp-steps::before{content:"";position:absolute;left:9%;right:9%;top:9px;height:2px;border-radius:2px;background:rgba(255,255,255,.1)}
        .rp-step{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:4px;opacity:.42}
        .rp-step.done{opacity:.86}
        .rp-step.cur{opacity:1}
        .rp-dot{width:18px;height:18px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.22);border-radius:50%;background:#0b0c11;color:rgba(255,255,255,.6);font:700 8px var(--sport,sans-serif);font-variant-numeric:tabular-nums}
        .rp-step.done .rp-dot{border-color:#57c785;background:rgba(87,199,133,.14);color:#57c785}
        .rp-step.cur .rp-dot{border-color:var(--r-green,#b8e63c);background:var(--r-green,#b8e63c);color:#0b0c11;box-shadow:0 0 10px color-mix(in srgb,var(--r-green,#b8e63c) 55%,transparent)}
        .rp-step small{font:700 8.5px var(--sport,sans-serif);color:var(--text-dim,#b9b0a0);white-space:nowrap}
        .rp-step.done small{color:rgba(255,255,255,.66)}
        .rp-step.cur small{color:var(--r-green,#b8e63c)}
        .route-head-card{display:flex;align-items:center;gap:9px;margin:0 0 7px;padding:9px 11px;border:1px solid color-mix(in srgb,var(--r-green,#b8e63c) 45%,transparent);border-radius:9px;background:
          radial-gradient(100% 100% at 100% 0%,color-mix(in srgb,var(--r-green,#b8e63c) 11%,transparent),transparent 70%),
          linear-gradient(135deg,color-mix(in srgb,var(--r-green,#b8e63c) 7%,var(--panel-2,#12224a)),var(--panel-2,#12224a) 76%)}
        .route-head-card .badge-medal{flex:none;filter:drop-shadow(0 3px 6px rgba(0,0,0,.28))}
        .route-gym-art{position:relative;width:70px;height:50px;flex:none;border:1px solid color-mix(in srgb,var(--r-green,#b8e63c) 45%,rgba(255,255,255,.16));border-radius:6px;overflow:hidden;background-size:cover;background-position:center;box-shadow:inset 0 0 12px rgba(0,0,0,.4)}
        .route-gym-leader{position:absolute;right:-2px;bottom:-5px;width:34px;height:34px;object-fit:contain;image-rendering:pixelated;filter:drop-shadow(0 2px 2px rgba(0,0,0,.85))}
        .route-gym-badge{position:absolute;left:3px;top:3px;width:21px;height:21px;border-radius:3px;background-repeat:no-repeat;background-size:800% 100%;background-position:calc(var(--bi,0) * 14.2857%) 0;image-rendering:pixelated;filter:drop-shadow(0 1px 2px rgba(0,0,0,.7))}
        .route-head-txt{flex:1;min-width:0}
        .route-head-txt b{display:block;font:700 16px var(--sport,sans-serif);color:var(--text,#fff);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .route-head-txt small{display:block;margin-top:1px;font-size:9.5px;color:var(--text-dim,#b9b0a0);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .route-pms{position:relative;margin:0 0 8px;padding:1px 0 0;text-align:center}
        .route-pms h2{margin:6px 0 9px;font:700 18px var(--sport,sans-serif);color:var(--text,#fff);letter-spacing:.02em}
        .route-pms .brief-stage{color:var(--r-green,#b8e63c);background:rgba(184,230,60,.12);border-color:rgba(184,230,60,.38)}
        .route-pms .brief-vs-txt{color:var(--r-green,#b8e63c)}
        .route-pms .pth-head b{color:var(--r-green,#b8e63c)}
        .route-xp{margin:-3px 0 9px;font-size:9px;color:var(--text-dim,#b9b0a0);text-align:center}
        .route-xp b{color:var(--r-green,#b8e63c);font:700 10px var(--sport,sans-serif)}
        .route-pms .pms-mon,.route-pms .pms-opp-card{border-color:transparent;background:none}
        .route-pms .pms-opp-card{transition:transform .12s ease,background .12s ease}
        .route-pms .pms-opp-card:active{background:rgba(255,255,255,.06);transform:translateY(-1px)}
        .route-pms .pms-lead-card{cursor:pointer;border:1px solid transparent;border-radius:8px;transition:background .12s,border-color .12s}
        .route-pms .pms-lead-card.on{border-color:var(--r-green,#b8e63c);background:color-mix(in srgb,var(--r-green,#b8e63c) 10%,transparent)}
        .route-pms .pms-lead-card:active{background:rgba(255,255,255,.06)}
        .route-one{display:flex;justify-content:center;padding:0 2px}
        .route-one .pms-mon{width:78px;flex:none}
        .route-empty{font-size:10px;color:var(--text-dim,#b9b0a0);padding:14px 2px}
        .route-rest-card{text-align:left}
        .route-chest{display:flex;flex-direction:column;align-items:center;gap:6px;margin:2px 0 8px;padding:13px 10px 11px;border:1px solid rgba(245,197,66,.34);border-radius:10px;background:radial-gradient(90% 90% at 50% 0%,rgba(245,197,66,.17),rgba(0,0,0,.2))}
        .route-chest-ico{width:76px;height:76px;filter:drop-shadow(0 6px 14px rgba(0,0,0,.5))}
        .route-chest-ico svg{width:100%;height:100%}
        .route-chest-title{font:700 16px var(--sport,sans-serif);color:var(--gold,#f5c542);letter-spacing:.03em}
        .route-chest-sub{font-size:9.5px;color:var(--text-dim,#b9b0a0);text-align:center}
        .route-chest-rewards{display:grid;grid-template-columns:1fr 1fr;gap:6px;width:100%;margin-top:4px}
        .route-rest{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:2px 0 8px}
        .route-rest-item{display:flex;align-items:center;gap:6px;padding:9px 8px;border:1px solid var(--line,rgba(255,255,255,.14));border-radius:7px;background:rgba(0,0,0,.14)}
        .route-rest-item i{width:22px;height:22px;flex:none;display:grid;place-items:center}
        .route-rest-item i svg{width:20px;height:20px}
        .route-rest-item b{font:700 10px var(--sport,sans-serif);color:var(--text,#fff);white-space:nowrap}
        .route-acts{display:flex;flex-direction:column;gap:7px;margin-top:2px}
        .route-note{margin:0 0 8px;padding:7px 9px;border:1px solid rgba(184,230,60,.5);border-radius:5px;background:rgba(184,230,60,.1);color:var(--r-green,#b8e63c);font-size:11px;line-height:1.5}
        @media (max-width:360px){
          .route-pms .pms-mon{height:88px}
          .route-pms .pms-mon img{width:36px;height:36px}
          .route-pms h2{font-size:16px}
        }
      </style>
      <div class="page-head"><button class="back" data-back>‹</button><h2>${st.replay ? "道馆再战" : "道馆路线"}</h2>
        <span class="route-head-right"><span class="count">${st.replay ? "整条路线重打" : `徽章 ${badgeCount}/8`}</span></span>
      </div>
      ${state.notice ? `<p class="route-note">${esc(state.notice)}</p>` : ""}
      ${state.flash ? `<p class="route-note">${esc(state.flash)}</p>` : ""}
      ${opts.compact ? "" : routeMapHtml(f, st)}
      <div class="route-head-card" style="--gc:${gb.color};--gc2:${gb.color2}">
        ${gymArt ? `<span class="route-gym-art" style="background-image:linear-gradient(180deg,rgba(8,6,2,.12),rgba(8,6,2,.55)),url('${gymArt.gym}')"><img class="route-gym-leader" src="${gymArt.leader}" alt="" draggable="false">${gymArt.badges ? `<span class="route-gym-badge" style="--bi:${venueNo - 1};background-image:url('${gymArt.badges}')"></span>` : ""}</span>` : badgeMedal(gb.badge, 42)}
        <div class="route-head-txt"><b>${esc(st.gym.name)}</b><small>${esc(reg.name)} · 第 ${venueNo}/${gymTotal} 馆 · 馆主 ${esc(st.gym.leader || "")} · ${esc(st.gym.typeCn || "")}属性</small></div>
      </div>
      <section class="route-progress" aria-label="路线进度：第 ${st.step + 1} 关，共 ${st.steps.length} 关">
        <div class="rp-top"><b>路线进度</b><span class="rp-count">第 ${st.step + 1} / ${st.steps.length} 关</span><em>已完成 ${doneCount} 关</em></div>
        <div class="rp-steps">
          ${st.steps.map((s) => `<div class="rp-step ${s.done ? "done" : s.current ? "cur" : "lock"}"><span class="rp-dot">${s.done ? "✓" : s.index + 1}</span><small>${STEP_ZH[s.kind] || s.name}</small></div>`).join("")}
        </div>
      </section>
      ${matchupHtml(f, st, leadId)}`;
    foot.innerHTML = (cur.kind === "wild" || cur.kind === "minor")
      ? `<button class="pk-btn-gold" data-stage>手动挑战</button>
         <button class="pk-btn-gold pm-ghost" data-spectate>自动观战</button>`
      : cur.kind === "leader"
        ? `<button class="pk-btn-gold" data-leader>手动挑战</button>
           <button class="pk-btn-gold pm-ghost" data-leader-spectate>自动观战</button>`
        : `<button class="pk-btn-gold" data-rest-ad>看广告 · 双倍</button>
           <button class="pk-btn-gold pm-ghost" data-rest>直接开启</button>`;
  };

  wrap.addEventListener("click", (e) => {
    if (e.target.closest("[data-back]")) { close(); return; }
    if (!embed && e.target === wrap) { close(); return; }
    if (e.target.closest("[data-progress]")) {
      if (!embed) wrap.remove();
      opts.onProgress?.();
      return;
    }
    const leadBtn = e.target.closest("[data-lead]");
    if (leadBtn) {
      leadId = leadBtn.dataset.lead;
      const top = body.scrollTop;
      render();
      body.scrollTop = top;
      return;
    }
    const dexBtn = e.target.closest("[data-dex]");
    if (dexBtn) {
      const dex = Number(dexBtn.dataset.dex);
      if (!embed) wrap.remove();
      opts.onDex?.(dex);
      return;
    }
    const f = loadSave() || save;
    const needWildLead = (st) => {
      if (st.steps[st.step]?.kind !== "wild" || leadId) return true;
      state.notice = "首发为空，请先在球队页配置出战精灵";
      render();
      return false;
    };
    if (e.target.closest("[data-stage]")) {
      const st = routeState(f);
      if (!st || !needWildLead(st)) return;
      if (!embed) wrap.remove();
      opts.onStage?.(st.steps[st.step], { monId: leadId, spectate: false });
      return;
    }
    if (e.target.closest("[data-spectate]")) {
      const st = routeState(f);
      if (!st || !needWildLead(st)) return;
      if (!embed) wrap.remove();
      opts.onStage?.(st.steps[st.step], { monId: leadId, spectate: true });
      return;
    }
    if (e.target.closest("[data-rest-ad]")) {
      if (!embed) wrap.remove();
      opts.onRest?.({ double: true });
      return;
    }
    if (e.target.closest("[data-rest]")) {
      if (!embed) wrap.remove();
      opts.onRest?.({ double: false });
      return;
    }
    if (e.target.closest("[data-leader-spectate]")) {
      if (!embed) wrap.remove();
      opts.onLeader?.({ spectate: true });
      return;
    }
    if (e.target.closest("[data-leader]")) {
      if (!embed) wrap.remove();
      opts.onLeader?.({ spectate: false });
    }
  });

  render();
  return close;
}
