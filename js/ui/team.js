/**
 * ui/team.js —— 队伍页（pokedunk-v2，S6）：卡片布阵式 + 原版球星卡样式
 * 球星卡=引擎 .pcard 同款视觉语言：属性色边框+光晕、深色渐变卡底、能力条、位置徽章。
 * 固定 5 人首发 + 3 套阵容切换 → 一键布阵/仓库管理。
 * 调动规则走 storage.moveMon：每套阵容最多 5 人。
 */
import { getPokemon, POSITION_ORDER, TYPE_COLORS } from "../../engine/readable/play-core.js?v=816";
import { moveMon, writeSave, loadSave } from "../storage.js?v=816";
import { openDetail } from "./detail.js?v=816";
import { ICON } from "./icons.js?v=816";
import {
  autoLineup as buildAutoLineup, mainOVR, monPower, bondMultipliers,
  activeBonds, ensureLineupSlots, ensureSquads, recommendedPositions, rarityOf, RARITY_COLOR,
  assignStarterSlot, starterIds, syncActiveSquad, switchSquad, SQUAD_COUNT, isOnGrass, trainCaps,
} from "../systems/build.js?v=816";

const POS_CN = { PG: "控卫", SG: "分卫", SF: "小前", PF: "大前", C: "中锋" };
/** 中文名（引擎 getPokemon().name 可能仍是英文，页面其它地方依赖 zh 观察器） */
const monZh = (dex) => {
  const r = (window.__PJ_DEX_ROWS || []).find((x) => x[0] === dex);
  return r ? String(r[1]).replace(/#\d+$/, "") : getPokemon(dex).name;
};
const SLOT_ROWS = [["SF", "C", "PF"], ["SG", "PG"]]; // 参考图 3+2 阵型
const BOND_EFFECT = {
  fivePos: "全队有效属性 +3%",
  sameType: "该属性成员全属性 +5%",
  evoChain: "该进化链成员全属性 +4%",
  twinTowers: "全队盖帽、篮板 +5%",
  ironWall: "全队防守 +4%",
  runGun: "全队速度 +4%",
  starters: "比赛 XP +10%",
};

/** 队伍页小图标（SVG，替代 emoji） */
const PLUS_SVG = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const REFRESH_SVG = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const BOX_SVG = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 8l8-4 8 4v9l-8 4-8-4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 8l8 4 8-4M12 12v9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
const GRIP_SVG = `<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><circle cx="5" cy="4" r="1.25" fill="currentColor"/><circle cx="11" cy="4" r="1.25" fill="currentColor"/><circle cx="5" cy="8" r="1.25" fill="currentColor"/><circle cx="11" cy="8" r="1.25" fill="currentColor"/><circle cx="5" cy="12" r="1.25" fill="currentColor"/><circle cx="11" cy="12" r="1.25" fill="currentColor"/></svg>`;

/** 空仓库插画 */
const EMPTY_BOX_SVG = `<svg viewBox="0 0 120 120" class="empty-svg" aria-hidden="true">
  <circle cx="60" cy="62" r="42" fill="rgba(99,144,240,.08)" stroke="rgba(99,144,240,.28)" stroke-width="1.5" stroke-dasharray="4 5"/>
  <path d="M30 50l30-14 30 14-30 14z" fill="#2c4b86" stroke="#7fa3e0" stroke-width="2" stroke-linejoin="round"/>
  <path d="M30 50v26l30 14V64z" fill="#1c376e" stroke="#7fa3e0" stroke-width="2" stroke-linejoin="round"/>
  <path d="M90 50v26L60 90V64z" fill="#24447e" stroke="#7fa3e0" stroke-width="2" stroke-linejoin="round"/>
  <path d="M45 44l30-12" stroke="#f5c542" stroke-width="3" stroke-linecap="round" opacity=".75"/>
  <path d="M95 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f5c542" opacity=".75"/>
  <path d="M26 84l1.4 3.6L31 89l-3.6 1.4L26 94l-1.4-3.6L21 89l3.6-1.4z" fill="#9db0d8" opacity=".6"/>
</svg>`;

/** 队伍精灵主属性（types[0]） */
function typeOf(m) {
  const b = getPokemon(m.dex);
  return (b.types && b.types[0]) || "Normal";
}

/** 首发槽位卡：位置是槽，任何精灵都能放；卡片显示初始八维推荐位置 */
function slotCard(pos, id, per) {
  if (!id) {
    return `<div class="lineup-slot empty" data-slot="${pos}" data-empty>
      <div class="slot-empty">${PLUS_SVG}<small>空位</small></div>
      <span class="slot-label no-zh">${pos}</span>
    </div>`;
  }
  const m = saveOf(id);
  const b = getPokemon(m.dex);
  const color = TYPE_COLORS[typeOf(m)] || "#a8a77a";
  const rec = recommendedPositions(m).join("/");
  const ovr = Math.round(monPower(m, pos, per.get(m)));
  const rarity = rarityOf(m.dex);
  const usableTrain = trainCaps(m, _save).usableFree;
  return `<div class="lineup-slot" data-slot="${pos}">
    <button class="slot-card" data-open="${id}" data-drag="${id}" data-drag-from="start" style="--tc:${color}">
      <span class="slot-grip" data-drag-handle aria-hidden="true">${GRIP_SVG}</span>
      ${usableTrain > 0 ? `<span class="slot-train">训练 +${usableTrain}</span>` : ""}
      <span class="slot-img"><img src="./sprites/${m.dex}.png" alt="" draggable="false"></span>
      <span class="slot-name">${b.name}</span>
      <span class="slot-meta"><b>${ovr}</b><small>Lv.${m.level}</small><small>★${m.star || 1}</small><small class="slot-rar" style="--rc:${RARITY_COLOR[rarity]}">${rarity}</small></span>
      <span class="slot-rec no-zh">推荐 ${rec}</span>
    </button>
    <span class="slot-label no-zh">${pos}</span>
  </div>`;
}

/** 进化目标 dex 集（有进化前形态的即进化形态） */
const EVOS_TARGET = new Set();

function saveOf(id) { return _save.mons[id]; }
let _save = null;

export function renderTeam(page, save) {
  _save = save;
  page.__teamSave = save;
  page.__view = "team";
  // 收集进化目标集
  EVOS_TARGET.clear();
  for (const m of Object.values(save.mons)) EVOS_TARGET.add(m.dex);

  // 固定 5 人首发；其余全部在仓库。三套阵容可切换。
  ensureSquads(save);
  ensureLineupSlots(save);
  const lineupIds = starterIds(save);
  const byPos = {};
  for (const id of lineupIds) byPos[save.assign[id]] = id;
  const lineup = lineupIds.map((id) => ({ id, pos: save.assign[id] }));
  const squads = save.squads || [];
  const per = bondMultipliers(save);
  const startersOvr = lineup.length
    ? Math.round(lineup.reduce((a, e) => a + monPower(save.mons[e.id], e.pos, per.get(save.mons[e.id])), 0) / lineup.length)
    : 0;
  const active = activeBonds(save);
  const nbBuyId = save.newbie && !save.newbie.done && !save.newbie.teamDone && (save.newbie.shopBuys || 0) >= 1
    ? Number(save.newbie.lastBuyId) : null;

  page.innerHTML = `
    <div class="sub-inner">
      <style>
        .lineup-row{display:flex;justify-content:center;gap:9px;margin-bottom:8px}
        .lineup-slot{width:31.5%;max-width:118px;display:flex;flex-direction:column;align-items:center;gap:4px;transition:transform .12s}
        .lineup-slot.empty{opacity:.9}
        .slot-card{position:relative;width:100%;min-height:180px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:15px 5px 8px;background:linear-gradient(160deg,color-mix(in srgb,var(--tc,#888) 12%,var(--r-paper-3,#161616)) 0%,var(--r-paper,#060606) 78%);border:2px solid var(--tc,#2a3170);border-radius:14px;color:var(--r-ink,#fff);cursor:pointer;touch-action:pan-y;box-shadow:0 0 12px color-mix(in srgb,var(--tc) 40%,transparent),inset 0 0 18px rgba(0,0,0,.45);overflow:hidden}
        .slot-grip{position:absolute;top:4px;left:4px;width:24px;height:24px;display:grid;place-items:center;border-radius:7px;background:rgba(0,0,0,.3);color:rgba(255,255,255,.62);touch-action:none;z-index:2}
        .slot-grip:active{background:rgba(184,230,60,.22);color:#b8e63c}
        /* 精灵底不再有淡色光晕，立绘整体放大 50% */
        .slot-img{display:grid;place-items:center;width:96px;height:96px;background:none}
        .slot-img img{width:84px;height:84px;image-rendering:pixelated;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}
        .slot-name{font:700 12px var(--sport,sans-serif);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .slot-meta{display:flex;align-items:baseline;gap:4px;font-size:10px;color:var(--text-dim)}
        .slot-meta b{font:700 13px var(--sport,sans-serif);color:var(--tc)}
        .slot-rar{font-size:8.5px;font-weight:700;color:var(--rc);border:1px solid var(--rc);border-radius:4px;padding:0 3px;line-height:1.45;white-space:nowrap}
        .slot-rec{font-size:9px;color:rgba(255,255,255,.66);background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.1);border-radius:6px;padding:0 6px;line-height:1.5}
        .slot-label{font:700 13px var(--sport,sans-serif);color:var(--gold);letter-spacing:.1em}
        .slot-train{position:absolute;top:4px;right:4px;font:700 9px var(--sport);color:#0a1128;background:var(--gold);border-radius:8px;padding:1px 5px;letter-spacing:.02em}
        .bench-train{position:absolute;top:3px;right:3px;font:700 8.5px var(--sport);color:#0a1128;background:var(--gold);border-radius:7px;padding:0 4px}
        .slot-empty{width:100%;min-height:180px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;border:2px dashed rgba(255,255,255,.18);border-radius:14px;color:var(--text-dim);background:rgba(0,0,0,.14)}
        .slot-empty small{font-size:10px}
        .lineup-slot.drop-hot{transform:scale(1.04)}
        .lineup-slot.drop-hot .slot-card,.lineup-slot.drop-hot .slot-empty{outline:2px solid var(--gold);box-shadow:0 0 24px rgba(245,197,66,.35)}
        .bench-card{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:9px 5px 7px;background:linear-gradient(160deg,color-mix(in srgb,var(--tc,#888) 10%,var(--r-paper-3,#161616)),var(--r-paper,#060606) 78%);border:2px solid var(--tc,#2a3170);border-radius:10px;color:var(--r-ink,#fff);cursor:pointer;touch-action:pan-y;box-shadow:0 0 10px color-mix(in srgb,var(--tc) 35%,transparent)}
        .bench-card img{width:46px;height:46px;image-rendering:pixelated;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}
        .bench-card .sc-ovr{font:700 12px var(--sport,sans-serif);color:var(--tc)}
        .bench-card .bc-name{font-size:11px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .bench-card .bench-rar{font-size:8px;font-weight:700;color:var(--rc);border:1px solid var(--rc);border-radius:4px;padding:0 3px;line-height:1.4}
        .bench-card .bench-rec{font-size:9px;color:var(--text-dim)}
        .bench-card.dim{opacity:.5;color:var(--text-dim);justify-content:center;cursor:default;touch-action:auto}
        .bench-card.drop-hot{outline:2px solid var(--gold);box-shadow:0 0 18px rgba(245,197,66,.32)}
        .bench-grid.drop-hot{outline:2px dashed var(--gold);outline-offset:4px;border-radius:10px}
        .box-rar{font-style:normal;color:var(--rc);font-weight:700}
        .drag-ghost{position:fixed;z-index:1200;pointer-events:none;opacity:.9;transform:translate(-50%,-50%) scale(.86);filter:drop-shadow(0 12px 20px rgba(0,0,0,.65))}
        .team-drag-hint{margin:8px 0 0;text-align:center;font-size:10.5px;color:rgba(173,190,226,.65)}
        .nb-team-hint{margin:8px 0 0;padding:9px 10px;border:1px solid var(--gold,#f5c542);border-radius:4px;background:rgba(245,197,66,.12);color:var(--gold,#f5c542);font-size:11.5px;line-height:1.5;font-weight:700}
        .bench-card.nb-new{border-color:var(--gold,#f5c542);box-shadow:0 0 0 2px rgba(245,197,66,.45),0 0 18px rgba(245,197,66,.35)}
        .bench-card .bc-new{position:absolute;top:3px;left:3px;font:700 8.5px var(--sport);color:#101010;background:var(--gold,#f5c542);border-radius:7px;padding:0 4px}
        .bond-panel{display:flex;flex-direction:column;gap:6px;margin:0 0 4px}
        .bond-item{padding:8px 10px;border-radius:4px;background:var(--r-paper-3,rgba(0,0,0,.2));border:1px solid var(--r-line,rgba(255,255,255,.1));border-left:3px solid var(--r-green,#b8e63c)}
        .bi-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
        .bi-name{font-size:12px;font-weight:700;color:var(--r-ink,#f2f2f2)}
        .bi-eff{font-size:10.5px;color:var(--r-green,#b8e63c);flex-shrink:0}
        .bond-item small{display:block;margin-top:2px;font-size:9.5px;color:var(--r-muted,#9a9a9a);line-height:1.5}
        .bond-empty{margin:0;padding:10px;border:1px dashed var(--r-line,rgba(255,255,255,.15));border-radius:4px;font-size:10.5px;line-height:1.55;color:var(--r-muted,#9a9a9a)}
        .squad-tabs{display:flex;gap:6px;margin:4px 0 2px}
        .squad-tab{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.22);color:var(--text-dim);font:700 11px var(--sport,sans-serif)}
        .squad-tab small{font:400 9.5px var(--sport,sans-serif);color:var(--text-dim)}
        .squad-tab.on{border-color:var(--gold,#f5c542);background:rgba(245,197,66,.14);color:var(--gold,#f5c542)}
        .squad-tab.on small{color:var(--gold,#f5c542)}
      </style>
      <div class="page-head"><button class="back" data-back>‹</button><h2>我的球队</h2><span class="count">${save.team.length}/5</span></div>
      <p style="color:var(--text-dim);font-size:12px">独立存档 · 单机自动保存</p>
      ${nbBuyId != null ? `<div class="nb-team-hint">新手之路：把刚买的新伙伴拖进任意首发槽</div>` : ""}
      <div class="squad-tabs">
        ${Array.from({ length: SQUAD_COUNT }, (_, i) => {
          const sq = squads[i] || { ids: [] };
          return `<button type="button" class="squad-tab${i === save.squadIndex ? " on" : ""}" data-squad="${i}"><b>阵容 ${i + 1}</b><small>${sq.ids.length}/5</small></button>`;
        }).join("")}
      </div>
      <div style="display:flex;gap:10px;margin:10px 0">
        <div class="pk-panel" style="flex:1;padding:10px;text-align:center"><b style="font-size:22px;color:var(--gold)">${startersOvr}</b><small style="display:block;color:var(--text-dim);font-size:11px">阵容评分</small></div>
        <div class="pk-panel" style="flex:1;padding:10px;text-align:center"><b style="font-size:22px">${save.stats.w}胜${save.stats.l}负</b><small style="display:block;color:var(--text-dim);font-size:11px">战绩</small></div>
        <div class="pk-panel" style="flex:1;padding:10px;text-align:center"><b style="font-size:22px">${save.box.length}</b><small style="display:block;color:var(--text-dim);font-size:11px">仓库</small></div>
      </div>

      <div class="team-h" style="margin:8px 0;color:var(--gold);font-weight:700;border-left:3px solid var(--gold);padding-left:8px">首发阵容 <small style="color:var(--text-dim);font-weight:400;font-size:11px">STARTING FIVE · ${lineup.length} / 5 人</small></div>
      ${SLOT_ROWS.map((row) => `<div class="lineup-row">${row.map((pos) => slotCard(pos, byPos[pos], per)).join("")}</div>`).join("")}
      <div class="team-h" style="margin:12px 0 8px;color:var(--gold);font-weight:700;border-left:3px solid var(--gold);padding-left:8px">队伍羁绊 <small style="color:var(--text-dim);font-weight:400;font-size:11px">BONDS · ${active.length} 条生效</small></div>
      <div class="bond-panel">
        ${active.length
          ? active.map((b) => `<div class="bond-item"><div class="bi-top"><span class="bi-name">${b.name}</span><span class="bi-eff">${BOND_EFFECT[b.id] || ""}</span></div><small>${b.desc} · ${b.progress}</small></div>`).join("")
          : `<p class="bond-empty">当前没有羁绊生效。首发 5 人满足条件后会自动获得加成，条件可在「设置 → 说明 → 队伍羁绊」查看。</p>`}
      </div>
      <p class="team-drag-hint">拖动首发卡左上角把手可换位 · 点阵容标签切换三套配置 · 仓库换人请点下方按钮</p>

      <div style="display:flex;gap:10px;margin-top:14px">
        <button class="pk-btn-gold" data-auto style="flex:1;padding:12px">${REFRESH_SVG} 一键布阵</button>
        <button class="pk-btn-gold" data-box style="flex:1;padding:12px;background:none;border:1px solid var(--line);color:var(--text-dim);box-shadow:none">${BOX_SVG} 仓库管理（${save.box.length}）</button>
      </div>
      <div class="team-msg" style="margin-top:8px;color:var(--red);font-size:13px;min-height:18px"></div>
    </div>`;

  // 重渲染后 msg 节点会更新——缓存在 page 上，监听器始终写当前节点
  page.__teamMsg = page.querySelector(".team-msg");
  const say = (text, color) => { const m = page.__teamMsg; if (!m) return; m.style.color = color; m.textContent = text; };
  bindTeamDrag(page);
  // 只绑定一次：从详情/仓库返回会重渲染页面，重复绑定会让一次点击执行多次
  if (page.__teamBound) return;
  page.__teamBound = true;
  page.addEventListener("click", (e) => {
    // 只处理球队视图；仓库/换人视图有自己的委托，避免两个视图的监听器同时响应
    if (page.__view !== "team") return;
    // 刚拖拽过：抑制随后触发的 click，避免误开详情
    if (Date.now() - (page.__dragAt || 0) < 380) return;
    const current = () => page.__teamSave || save;
    if (e.target.closest("[data-back]")) { page.dispatchEvent(new CustomEvent("team-back")); return; }
    const squadBtn = e.target.closest("[data-squad]");
    if (squadBtn) {
      const s = loadSave() || current();
      const r = switchSquad(s, Number(squadBtn.dataset.squad));
      writeSave(s);
      renderTeam(page, s);
      if (r.missing > 0) say(`已切换到阵容 ${r.index + 1}，还缺 ${r.missing} 人`, "var(--text-dim)");
      else say(`已切换到阵容 ${r.index + 1}`, "var(--good)");
      return;
    }
    const op = e.target.closest("[data-open]");
    if (op && !e.target.closest("[data-drag-handle]")) {
      const id = Number(op.dataset.open);
      const s = current();
      // 详情页会自行读档写盘（训练/道具/位置）——返回时取最新档，避免旧对象覆盖
      openDetail(s.mons[id].dex, id, () => renderTeam(page, loadSave() || s));
      return;
    }
    const slot = e.target.closest("[data-empty]");
    if (slot) { say("空位排阵：队伍人数不足 5 人时开球会自动补学员，先去商店/孵蛋结缘新精灵吧", "var(--text-dim)"); return; }
    const auto = e.target.closest("[data-auto]");
    if (auto) {
      // 取最新存档（详情页可能刚改过训练/位置），再穷举 5 人 × 5 位置
      const s = loadSave() || current();
      const lineup = buildAutoLineup(s);
      const ids = lineup.map((x) => x.id);
      s.assign ||= {};
      lineup.forEach((x) => { s.assign[x.id] = x.pos; });
      s.team = [...ids, ...s.team.filter((id) => !ids.includes(id) && s.mons[id])].slice(0, 5);
      ensureLineupSlots(s);
      syncActiveSquad(s);
      writeSave(s);
      renderTeam(page, s);
      say("已按战力与位置自动布阵（含越位倍率）", "var(--good)");
      setTimeout(() => { const m = page.__teamMsg; if (m && m.isConnected) m.textContent = ""; }, 2000);
      return;
    }
    const box = e.target.closest("[data-box]");
    if (box) renderBoxMgr(page, loadSave() || current());
  });
}

/** 指针拖拽：首发卡互拖换位 */
function bindTeamDrag(page) {
  if (page.__dragBound) return;
  page.__dragBound = true;
  let drag = null, ghost = null, hot = null;

  const clearHot = () => { hot?.classList.remove("drop-hot"); hot = null; };
  const cleanup = () => { ghost?.remove(); ghost = null; clearHot(); };
  const targetAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    return el ? el.closest("[data-slot]") : null;
  };
  const flash = (msg, bad) => {
    const m = page.querySelector(".team-msg");
    if (!m) return;
    m.textContent = msg;
    m.style.color = bad ? "var(--red)" : "var(--good)";
    setTimeout(() => { if (m.isConnected) m.textContent = ""; }, 2200);
  };

  // 拖到屏幕上下边缘时自动滚动（替补席在小屏手机上需要滚动才看得到）
  let rafId = 0;
  const stopAutoScroll = () => { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } };
  const autoScroll = () => {
    rafId = 0;
    if (!drag || !drag.active) return;
    const r = page.getBoundingClientRect();
    const edge = Math.min(96, r.height * 0.18);
    let dy = 0;
    if (drag.y > r.bottom - edge) dy = Math.min(16, (drag.y - (r.bottom - edge)) * 0.4 + 3);
    else if (drag.y < r.top + edge) dy = -Math.min(16, ((r.top + edge) - drag.y) * 0.4 + 3);
    if (dy) {
      const before = page.scrollTop;
      page.scrollTop += dy;
      if (page.scrollTop !== before) {
        const t = targetAt(drag.x, drag.y);
        if (t !== hot) { clearHot(); hot = t; hot?.classList.add("drop-hot"); }
      }
    }
    rafId = requestAnimationFrame(autoScroll);
  };

  const onMove = (e) => {
    if (!drag) return;
    drag.x = e.clientX; drag.y = e.clientY;
    if (!drag.active) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 9) return;
      drag.active = true;
      const rect = drag.card.getBoundingClientRect();
      ghost = drag.card.cloneNode(true);
      ghost.classList.add("drag-ghost");
      ghost.style.width = `${rect.width}px`;
      ghost.style.height = `${rect.height}px`;
      document.body.appendChild(ghost);
      rafId = requestAnimationFrame(autoScroll);
    }
    e.preventDefault();
    if (ghost) { ghost.style.left = `${e.clientX}px`; ghost.style.top = `${e.clientY}px`; }
    const t = targetAt(e.clientX, e.clientY);
    if (t !== hot) { clearHot(); hot = t; hot?.classList.add("drop-hot"); }
  };

  // 新伙伴进入首发后，立即标记新手之路的队伍配置完成
  const markNewbieTeam = (s) => {
    const nb = s?.newbie;
    if (!nb || nb.done || nb.teamDone || !nb.lastBuyId) return;
    if (starterIds(s).includes(Number(nb.lastBuyId))) nb.teamDone = true;
  };

  const onUp = (e) => {
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    if (!drag) return;
    if (drag.active) {
      const target = targetAt(e.clientX, e.clientY);
      const s = page.__teamSave;
      let msg = "", bad = false;
      if (s && target) {
        const pos = target.dataset.slot;
        if (s.assign?.[drag.id] !== pos) {
          const r = assignStarterSlot(s, drag.id, pos);
          if (r.ok) { markNewbieTeam(s); writeSave(s); renderTeam(page, s); msg = r.swapped ? "已交换位置" : "位置已调整"; }
          else { msg = r.error || "换位失败"; bad = true; }
        }
      }
      if (msg) flash(msg, bad);
      page.__dragAt = Date.now();
    }
    stopAutoScroll();
    cleanup();
    drag = null;
  };

  page.addEventListener("pointerdown", (e) => {
    if (page.__view !== "team") return;
    const card = e.target.closest("[data-drag]");
    if (!card) return;
    // 触屏从左上角把手开始拖动；卡片其余区域保留纵向滚动
    if (e.pointerType !== "mouse" && !e.target.closest("[data-drag-handle]")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag = {
      id: Number(card.dataset.drag),
      from: card.dataset.dragFrom || "start",
      x0: e.clientX, y0: e.clientY,
      x: e.clientX, y: e.clientY,
      active: false, card,
    };
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  });
  page.addEventListener("pointermove", onMove, { passive: false });
}

/** 仓库管理视图：卡片可看详情；有空位直接调入，满员则选择一名队员换出 */
function renderBoxMgr(page, save) {
  _save = save;
  page.__boxSave = save;
  page.__view = "box";
  const full = save.team.length >= 5;
  const row = (id) => {
    const m = save.mons[id];
    const b = getPokemon(m.dex);
    const color = TYPE_COLORS[typeOf(m)] || "#a8a77a";
    const rarity = rarityOf(m.dex);
    const grass = isOnGrass(save, id);
    return `<div class="box-row">
      <button class="box-main" data-open="${id}" style="--tc:${color}">
        <img src="./sprites/${m.dex}.png" alt="" loading="lazy" decoding="async">
        <span class="box-meta">
          <b>${b.name}</b>
          <small>Lv.${m.level} · ★${m.star || 1} · OVR ${mainOVR(m)} · <i class="box-rar" style="--rc:${RARITY_COLOR[rarity]}">${rarity}</i> · ${grass ? "草地挂机中" : `推荐 ${recommendedPositions(m).join("/")}`}</small>
        </span>
      </button>
      <button class="box-in" data-in="${id}" ${grass ? "disabled" : ""}>${grass ? "草地挂机中" : full ? "换入队伍" : "调入队伍"}</button>
    </div>`;
  };
  page.innerHTML = `
    <div class="sub-inner">
      <div class="page-head"><button class="back" data-boxback>‹</button><h2>仓库</h2><span class="count">${save.box.length} 只</span></div>
      <p class="page-sub">点击卡片查看详情${full ? "；首发已满 5 人，换入时需选择一名首发放入仓库" : "；首发有空位时可直接调入"}</p>
      ${save.box.length ? `<div class="box-list">${save.box.map(row).join("")}</div>` : `<div class="empty-art">
        ${EMPTY_BOX_SVG}
        <b class="empty-title">仓库空着</b>
        <p class="empty-sub">首发满 5 人时，新结缘的精灵会自动进入仓库</p>
        <button class="pk-btn-gold empty-cta" data-boxback>返回球队</button>
      </div>`}
      <div class="team-msg box-msg"></div>
    </div>`;

  if (page.__boxBound) return;
  page.__boxBound = true;
  page.addEventListener("click", (e) => {
    if (page.__view !== "box" && page.__view !== "swap") return;
    const current = () => loadSave() || page.__boxSave || save;
    if (e.target.closest("[data-boxback]")) {
      const s = current();
      renderTeam(page, s);
      return;
    }
    if (e.target.closest("[data-swapback]")) {
      const s = current();
      renderBoxMgr(page, s);
      return;
    }
    const out = e.target.closest("[data-out]");
    if (out) {
      const s = current();
      const boxId = page.__swapBoxId;
      const inMon = s.mons[boxId];
      const outId = Number(out.dataset.out);
      const outMon = s.mons[outId];
      let r = moveMon(s, outId, "box");
      if (r.ok) r = moveMon(s, boxId, "team");
      if (!r.ok) {
        const msg = page.querySelector(".box-msg");
        if (msg) msg.textContent = "换入失败：" + r.error;
        return;
      }
      ensureLineupSlots(s);
      writeSave(s);
      renderBoxMgr(page, s);
      const msg = page.querySelector(".box-msg");
      if (msg) msg.textContent = `${getPokemon(outMon.dex).name} 已入仓库 · ${getPokemon(inMon.dex).name} 已加入队伍`;
      return;
    }
    const inn = e.target.closest("[data-in]");
    if (inn) {
      const s = current();
      const id = Number(inn.dataset.in);
      if (s.team.length >= 5) {
        page.__swapBoxId = id;
        renderBoxSwap(page, s, id);
        return;
      }
      const r = moveMon(s, id, "team");
      if (!r.ok) {
        const msg = page.querySelector(".box-msg");
        if (msg) msg.textContent = "调动失败：" + r.error;
        return;
      }
      ensureLineupSlots(s);
      writeSave(s);
      renderBoxMgr(page, s);
      const msg = page.querySelector(".box-msg");
      if (msg) msg.textContent = `${getPokemon(s.mons[id].dex).name} 已调入队伍`;
      return;
    }
    const op = e.target.closest("[data-open]");
    if (op) {
      const s = current();
      const id = Number(op.dataset.open);
      openDetail(s.mons[id].dex, id, () => renderBoxMgr(page, loadSave() || s));
    }
  });
}

/** 队伍满员时：选择要放入仓库的队员，与仓库精灵交换 */
function renderBoxSwap(page, save, boxId) {
  page.__boxSave = save;
  page.__view = "swap";
  const mon = save.mons[boxId];
  const b = getPokemon(mon.dex);
  const team = save.team.filter((id) => save.mons[id]);
  page.innerHTML = `
    <div class="sub-inner">
      <div class="page-head"><button class="back" data-swapback>‹</button><h2>换入首发</h2><span class="count">首发 ${team.length}/5</span></div>
      <p class="page-sub">首发已满 5 人。选择一名首发放入仓库，<b style="color:var(--gold)">${b.name}</b> 将加入首发。</p>
      <div class="box-swap-list">
        ${team.map((id) => {
          const m = save.mons[id];
          const p = getPokemon(m.dex);
          const starter = !!save.assign?.[id];
          const rarity = rarityOf(m.dex);
          return `<div class="box-row">
            <span class="box-meta">
              <b>${p.name}</b>
              <small>Lv.${m.level} · OVR ${mainOVR(m)} · <i class="box-rar" style="--rc:${RARITY_COLOR[rarity]}">${rarity}</i> · ${starter ? "首发" : "未上场"}</small>
            </span>
            <button class="box-in box-out" data-out="${id}">换出</button>
          </div>`;
        }).join("")}
      </div>
      <div class="team-msg box-msg"></div>
    </div>`;
}












