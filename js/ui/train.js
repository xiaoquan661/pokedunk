/**
 * ui/train.js —— 精灵 Tab 的草地与培养强化（S16 / S112）
 *   草地：SVG 草坪场景，拥有的精灵可直接拖上草地挂机（2 经验/分钟，最多存 2 天）；拖出草地即收回
 *   培养强化：给精灵分配训练点（自由点 / 返还点 / 购买点）+ 一键推荐 + 广告 +10（单只上限 60）+ 重置
 * 两个功能已拆成精灵 Tab 下的独立二级页，不再共用页内分段 Tab。
 */
import { loadSave, writeSave } from "../storage.js?v=816";
import { gameAudio } from "../platform/audio.js?v=816";
import { watchRewardedAd } from "../platform/ads.js?v=816";
import { adLeft, adUse } from "../platform/ad-caps.js?v=816";
import { getPokemon, POSITION_WEIGHTS } from "../../engine/readable/play-core.js?v=816";
import {
  STAT_KEYS, STAT_ZH, growthStats, monPower, trainCaps, trainHeadroom, trainPrice, trainStat, resetTrain,
  ITEM_TYPES, itemCount, useItem, ownedMonIds,
} from "../systems/build.js?v=816";
import {
  grassState, grassCandidates, placeOnGrass, collectGrass, removeFromGrass, isStarter,
} from "../systems/grass.js?v=816";
import { openDetail } from "./detail.js?v=816";

const AD_TRAIN_MAX = 3;
const AD_TRAIN_POINTS = 10;
const AD_TRAIN_CAP = 60; // S134：单只精灵累计广告点上限
const POS_CN = { PG: "控卫", SG: "分卫", SF: "小前", PF: "大前", C: "中锋" };

const CSS = `
/* —— 草坪场景 —— */
.gs-field{position:relative;height:210px;border-radius:10px;overflow:hidden;border:1px solid rgba(103,196,120,.4);background:#0d2418}
.gs-svg{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
.gs-cloud-g{animation:gsCloudMove 26s linear infinite}
.gs-cloud-g.c2{animation-duration:34s;animation-delay:-8s}
.gs-cloud-g.c3{animation-duration:46s;animation-delay:-18s}
.gs-blade{transform-box:fill-box;transform-origin:bottom center;animation:gsBladeSway 3.2s ease-in-out infinite alternate}
.gs-blade:nth-child(2n){animation-delay:.6s}
.gs-blade:nth-child(3n){animation-delay:1.2s}
.gs-blade:nth-child(5n){animation-delay:1.8s}
.gs-sun-glow{animation:gsSunPulse 5s ease-in-out infinite}
.gs-spot{position:absolute;bottom:14px;width:128px;margin-left:-64px;display:flex;flex-direction:column;align-items:center;gap:2px;
  touch-action:none;user-select:none;cursor:grab}
.gs-spot.dragging{opacity:.35}
.gs-field.drop{border-color:var(--gold);box-shadow:inset 0 0 0 2px rgba(245,197,66,.5)}
.gs-spot.s0{left:21%}
.gs-spot.s1{left:50%}
.gs-spot.s2{left:79%}
.gs-spot .gs-chip{font:700 10px var(--sport);color:#eaf7ee;background:rgba(6,20,12,.62);
  border:1px solid rgba(255,255,255,.16);border-radius:9px;padding:1px 6px;white-space:nowrap;
  max-width:124px;overflow:hidden;text-overflow:ellipsis}
.gs-spot .gs-chip em{font-style:normal;color:#9fe0b0;font-variant-numeric:tabular-nums}
.gs-spot .gs-chip.full em{color:var(--gold)}
.gs-spot .gs-shadow{position:absolute;bottom:0;left:50%;width:88px;height:12px;margin-left:-44px;border-radius:50%;
  background:rgba(0,0,0,.42);filter:blur(1.4px)}
.gs-mon{width:120px;height:120px;object-fit:contain;image-rendering:pixelated;cursor:pointer;
  filter:drop-shadow(0 3px 4px rgba(0,0,0,.6));
  animation:gsWalk 5.4s ease-in-out infinite alternate,gsBob 1.25s ease-in-out infinite}
.gs-spot.s1 .gs-mon{animation-duration:6.4s,1.45s;animation-delay:-1.4s}
.gs-spot.s2 .gs-mon{animation-duration:4.9s,1.1s;animation-delay:-2.6s}
.gs-spot.sel .gs-chip{border-color:var(--gold);color:var(--gold)}
.gs-spot.sel .gs-shadow{background:rgba(245,197,66,.5)}
.gs-empty-hint{position:absolute;left:0;right:0;bottom:26px;text-align:center;font-size:10px;
  color:rgba(255,255,255,.62);text-shadow:0 1px 2px rgba(0,0,0,.65);pointer-events:none}
.gs-actions{display:flex;align-items:center;gap:7px;margin-top:7px;padding:7px 9px;border-radius:8px;
  border:1px solid rgba(245,197,66,.35);background:rgba(245,197,66,.08)}
.gs-actions .ga-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.gs-actions .ga-txt b{font-size:11.5px}
.gs-actions .ga-txt small{font-size:9.5px;color:var(--text-dim)}
.gs-actions button{flex:none;padding:6px 10px;border-radius:12px;border:1px solid rgba(255,255,255,.2);
  background:rgba(0,0,0,.28);color:#dfe8ff;font:700 10px var(--sport)}
.gs-actions button.hot{border-color:var(--gold);color:var(--gold);background:rgba(245,197,66,.16)}
.gs-actions button:disabled{opacity:.45}
/* —— 拥有的精灵（拖入草地） —— */
.gs-pool-h{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:11px 0 6px}
.gs-pool-h b{font:800 12px var(--sport);color:var(--text)}
.gs-pool-h small{font-size:9.5px;color:var(--text-dim)}
.gs-pool{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.gs-pool button{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;padding:6px 2px 5px;border-radius:8px;
  border:1px solid var(--line,rgba(255,255,255,.12));background:rgba(0,0,0,.22);color:inherit;
  touch-action:none;user-select:none;cursor:grab}
.gs-pool button img{width:40px;height:40px;object-fit:contain;image-rendering:pixelated;pointer-events:none}
.gs-pool button b{font-size:9px;font-weight:700;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none}
.gs-pool button small{font-size:8.5px;color:var(--text-dim);pointer-events:none}
.gs-pool button .pool-tag{position:absolute;top:2px;right:3px;font:700 7.5px var(--sport);color:#0b1a10;
  background:#8fe0a4;border-radius:6px;padding:0 3px}
.gs-pool button:active{border-color:rgba(103,196,120,.75);background:rgba(52,132,74,.2)}
.gs-ghost{position:fixed;z-index:99995;width:64px;height:64px;object-fit:contain;image-rendering:pixelated;
  pointer-events:none;transform:translate(-50%,-60%);filter:drop-shadow(0 6px 8px rgba(0,0,0,.55))}
.gs-none{font-size:11px;color:var(--text-dim);padding:10px 2px}
/* —— 训练 tab —— */
.tn-pick-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 7px}
.tn-pick-row .tp-label{font:700 10.5px var(--sport);color:var(--text-dim)}
.tn-pick-row .tp-btn{padding:6px 12px;border-radius:14px;border:1px solid var(--line,rgba(255,255,255,.16));
  background:rgba(0,0,0,.22);color:var(--text);font:700 10.5px var(--sport)}
.tn-pick-row .tp-btn.on{border-color:var(--gold);color:var(--gold);background:rgba(245,197,66,.12)}
.tn-picker{display:flex;flex-direction:column;gap:5px;margin-bottom:9px;padding:8px;border-radius:8px;
  border:1px solid var(--line,rgba(255,255,255,.12));background:rgba(0,0,0,.18);max-height:300px;overflow-y:auto;overscroll-behavior:contain}
.tn-pk-grp{font:700 9.5px var(--sport);color:var(--text-dim);padding:2px 2px 1px}
.tn-pk-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.tn-pk{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 2px;border-radius:7px;
  border:1px solid var(--line,rgba(255,255,255,.12));background:rgba(0,0,0,.2);color:var(--text-dim)}
.tn-pk .pk-pts{position:absolute;top:2px;right:3px;font:700 8px var(--sport);font-style:normal;color:#111;
  background:var(--gold,#f5c542);border-radius:6px;padding:0 3px;line-height:1.35}
.tn-pk img{width:38px;height:38px;object-fit:contain;image-rendering:pixelated}
.tn-pk b{font-size:9.5px;color:var(--text);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tn-pk small{font-size:8px}
.tn-pk.on{border-color:var(--gold);background:rgba(245,197,66,.14)}
.tn-pk.on b{color:var(--gold)}
.tn-card{position:relative;display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:9px;
  border:1px solid rgba(245,197,66,.32);background:linear-gradient(160deg,rgba(245,197,66,.12),rgba(8,14,24,.6))}
.tn-card .tc-pts{position:absolute;top:6px;right:8px;font:700 9.5px var(--sport);color:#111;
  background:var(--gold,#f5c542);border-radius:8px;padding:2px 7px;font-style:normal}
.tn-card .tc-pts.none{background:rgba(255,255,255,.1);color:var(--text-dim)}
.tn-card img{width:62px;height:62px;object-fit:contain;image-rendering:pixelated}
.tn-card .tc-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.tn-card .tc-info b{font:800 15px var(--sport)}
.tn-card .tc-info small{font-size:10.5px;color:var(--text-dim)}
.tn-points{display:flex;gap:8px;margin:8px 0;font:700 10px var(--sport);color:var(--text-dim)}
.tn-points b{color:var(--gold)}
.tn-stats{display:flex;flex-direction:column;gap:5px}
.tn-stat-row{display:flex;align-items:center;gap:8px;padding:6px 9px;border-radius:7px;
  border:1px solid var(--line,rgba(255,255,255,.1));background:rgba(0,0,0,.18)}
.tn-stat-row .sr-name{flex:0 0 42px;font:700 11.5px var(--sport);color:var(--text)}
.tn-stat-row .sr-bar{flex:1;height:8px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden}
.tn-stat-row .sr-bar i{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#f5c542,#ffe9a8)}
.tn-stat-row .sr-val{flex:0 0 26px;text-align:right;font:700 11px var(--sport);font-variant-numeric:tabular-nums}
.tn-stat-row button{flex:0 0 auto;width:30px;height:26px;border-radius:13px;border:1px solid rgba(245,197,66,.55);
  background:rgba(245,197,66,.12);color:var(--gold);font:800 14px/1 var(--sport)}
.tn-stat-row button:disabled{opacity:.3;border-color:var(--line);color:var(--text-dim);background:transparent}
.tn-items{display:flex;flex-direction:column;gap:5px}
.tn-item-row{display:flex;align-items:center;gap:8px;padding:6px 9px;border-radius:7px;
  border:1px solid var(--line,rgba(255,255,255,.1));background:rgba(0,0,0,.18)}
.tn-item-row .ii-name{flex:1;min-width:0;font:700 11px var(--sport);color:var(--text)}
.tn-item-row .ii-name small{display:block;font-weight:400;font-size:9px;color:var(--text-dim)}
.tn-item-row .ii-cnt{flex:none;font:700 10.5px var(--sport);color:var(--gold)}
.tn-item-row button{flex:none;padding:5px 10px;border-radius:11px;border:1px solid rgba(245,197,66,.5);
  background:rgba(245,197,66,.12);color:var(--gold);font:700 10px var(--sport)}
.tn-item-row button:disabled{opacity:.35;border-color:var(--line);color:var(--text-dim);background:transparent}
.tn-acts{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:9px}
.tn-acts button{padding:9px 0;border-radius:8px;border:1px solid var(--line,rgba(255,255,255,.16));
  background:rgba(0,0,0,.22);color:var(--text);font:700 11px var(--sport)}
.tn-acts button.gold{border-color:var(--gold);color:var(--gold);background:rgba(245,197,66,.12)}
.tn-acts button:disabled{opacity:.4}
.tn-empty{padding:16px;text-align:center;color:var(--text-dim);font-size:11.5px}
@keyframes gsCloudMove{0%{transform:translateX(0)}100%{transform:translateX(150px)}}
@keyframes gsBladeSway{0%{transform:rotate(-6deg)}100%{transform:rotate(7deg)}}
@keyframes gsSunPulse{0%,100%{opacity:.8}50%{opacity:1}}
.gs-firefly{animation:gsFire 4.6s ease-in-out infinite}
.gs-firefly:nth-of-type(2){animation-delay:-1.2s}
.gs-firefly:nth-of-type(3){animation-delay:-2.4s}
.gs-firefly:nth-of-type(4){animation-delay:-3.1s}
.gs-firefly:nth-of-type(5){animation-delay:-.6s}
@keyframes gsFire{0%,100%{opacity:.2;transform:translateY(0)}50%{opacity:.95;transform:translateY(-3px)}}
.gs-wind{animation:gsWindSweep 9s linear infinite;pointer-events:none}
.gs-wind.w2{animation-duration:13s;animation-delay:-5.5s}
@keyframes gsWindSweep{0%{transform:translateX(0)}100%{transform:translateX(540px)}}
.gs-spore{animation:gsSporeFloat 7s ease-in-out infinite;transform-origin:center}
.gs-spore:nth-of-type(2){animation-delay:-1.6s}
.gs-spore:nth-of-type(3){animation-delay:-3.2s}
.gs-spore:nth-of-type(4){animation-delay:-4.5s}
.gs-spore:nth-of-type(5){animation-delay:-2.4s}
@keyframes gsSporeFloat{0%{opacity:0;transform:translate(0,4px)}25%{opacity:.85}
  60%{opacity:.7;transform:translate(7px,-10px)}100%{opacity:0;transform:translate(14px,-20px)}}
.gs-star{animation:gsTwinkle 3.6s ease-in-out infinite}
.gs-star:nth-of-type(3n){animation-delay:-1.2s}
.gs-star:nth-of-type(4n){animation-delay:-2.4s}
@keyframes gsTwinkle{0%,100%{opacity:.2}50%{opacity:.95}}
.gs-ray{animation:gsRayPulse 7s ease-in-out infinite alternate;transform-origin:top center}
@keyframes gsRayPulse{0%{opacity:.12}100%{opacity:.4}}
.gs-bird{animation:gsBirdDrift 18s linear infinite}
@keyframes gsBirdDrift{0%{transform:translate(0,0)}50%{transform:translate(24px,-6px)}100%{transform:translate(48px,0)}}
@keyframes gsWalk{0%{transform:translateX(-10px)}100%{transform:translateX(10px)}}
@keyframes gsBob{0%,100%{margin-bottom:0}50%{margin-bottom:3px}}
@media (prefers-reduced-motion:reduce){
  .gs-mon,.gs-cloud-g,.gs-blade,.gs-sun-glow,.gs-firefly,.gs-wind,.gs-spore,.gs-star,.gs-ray,.gs-bird{animation:none}
}
`;

function ensureCss() {
  if (document.getElementById("pj-train-style")) return;
  const st = document.createElement("style");
  st.id = "pj-train-style";
  st.textContent = CSS;
  document.head.appendChild(st);
}

const monName = (dex) => {
  const row = (window.__PJ_DEX_ROWS || []).find((x) => x[0] === dex);
  return row ? String(row[1]).replace(/#\d+$/, "") : getPokemon(dex).name;
};
const freePts = (m) => (m.train?.free || 0) + (m.train?.bank || 0);

let toastTimer = null;
function toast(msg, ms = 2200) {
  let t = document.getElementById("pk-toast");
  if (!t) { t = document.createElement("div"); t.id = "pk-toast"; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), ms);
}

/** 草坪 SVG：黄昏天空 / 太阳 / 云 / 双层远山 / 树林 / 草甸 / 多层草叶 / 萤火 */
const gsBlade = (x, y, h, lean) =>
  `M${x} ${y} C${x + lean * 0.12} ${y - h * 0.45}, ${x + lean * 0.58} ${y - h * 0.84}, ${x + lean} ${y - h} ` +
  `C${x + lean * 0.52} ${y - h * 0.66}, ${x + lean * 0.26} ${y - h * 0.28}, ${x + 2.3} ${y} Z`;

const gsBladeLayer = (count, from, to, baseY, hMin, hMax, lean, fill, op) => {
  const step = (to - from) / count;
  return `<g fill="${fill}" opacity="${op}">${Array.from({ length: count }, (_, i) => {
    const x = from + step * i + ((i * 37) % 9) * 0.35;
    const h = hMin + (((i * 53) % 7) / 6) * (hMax - hMin);
    const l = ((i % 3) - 1) * lean + ((((i * 29) % 5) - 2) * 0.55);
    return `<path class="gs-blade" d="${gsBlade(x, baseY, h, l)}"/>`;
  }).join("")}</g>`;
};

const gsTree = (x, y, s, fill) => `<g fill="${fill}">
    <path d="M${x - 0.8 * s} ${y} L${x + 0.8 * s} ${y} L${x + 0.45 * s} ${y - 8 * s} L${x - 0.45 * s} ${y - 8 * s} Z" opacity=".92"/>
    <ellipse cx="${x}" cy="${y - 12 * s}" rx="${7 * s}" ry="${5.4 * s}"/>
    <ellipse cx="${x - 4.4 * s}" cy="${y - 9.4 * s}" rx="${4.6 * s}" ry="${3.9 * s}"/>
    <ellipse cx="${x + 4.2 * s}" cy="${y - 9.8 * s}" rx="${4.3 * s}" ry="${3.7 * s}"/>
    <ellipse cx="${x + 1 * s}" cy="${y - 15.6 * s}" rx="${4.5 * s}" ry="${3.6 * s}"/>
  </g>`;

const gsFir = (x, y, s, fill) => `<g fill="${fill}">
    <path d="M${x} ${y} l${-2.2 * s} 0 l${2.2 * s} ${-6 * s} l${2.2 * s} ${6 * s} Z"/>
    <path d="M${x} ${y - 4 * s} l${-2.8 * s} 0 l${2.8 * s} ${-7.4 * s} l${2.8 * s} ${7.4 * s} Z"/>
    <path d="M${x} ${y - 8.6 * s} l${-3.4 * s} 0 l${3.4 * s} ${-8.4 * s} l${3.4 * s} ${8.4 * s} Z"/>
    <rect x="${x - 0.6 * s}" y="${y - 1.2 * s}" width="${1.2 * s}" height="${3.4 * s}"/>
  </g>`;

const gsFlower = (x, y, c, s = 1) => {
  const r = 1.7 * s;
  const petals = [0, 72, 144, 216, 288].map((a) => {
    const rad = (a * Math.PI) / 180;
    return `<circle cx="${(x + Math.cos(rad) * r * 1.15).toFixed(1)}" cy="${(y - 4.8 * s + Math.sin(rad) * r * 1.15).toFixed(1)}" r="${(r * 0.8).toFixed(2)}" fill="${c}"/>`;
  }).join("");
  return `<g><path d="M${x} ${y} v${(-4.5 * s).toFixed(1)}" stroke="#4d9159" stroke-width="${(1 * s).toFixed(2)}"/>` +
    `${petals}<circle cx="${x}" cy="${(y - 4.8 * s).toFixed(1)}" r="${(r * 0.5).toFixed(2)}" fill="#fff6cf"/></g>`;
};

/* —— 随真实时间变化的天色 —— */
const rgb = (color) => {
  const m = String(color).match(/rgba?\(([^)]+)\)/);
  if (m) {
    const p = m[1].split(",").map((v) => parseFloat(v));
    return [p[0] || 0, p[1] || 0, p[2] || 0];
  }
  const h = String(color).replace("#", "");
  return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0];
};
const mixColor = (a, b, t) => {
  const A = rgb(a), B = rgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};
/** 关键帧：[小时, 颜色]，按当前小时插值 */
const colorAt = (stops, hour) => {
  for (let i = 0; i < stops.length - 1; i++) {
    const [h0, c0] = stops[i], [h1, c1] = stops[i + 1];
    if (hour >= h0 && hour <= h1) {
      return mixColor(c0, c1, h1 === h0 ? 0 : (hour - h0) / (h1 - h0));
    }
  }
  return stops[stops.length - 1][1];
};

// 0 点 / 黎明 / 上午 / 正午 / 下午 / 黄昏 / 入夜 / 深夜 / 24 点
const SKY_TOP = [[0,"#050a18"],[4.5,"#081528"],[6,"#243a5c"],[7.5,"#2f6d94"],[12,"#3b86b4"],[16.5,"#3f6f96"],[19,"#3c3a58"],[21,"#13223a"],[24,"#050a18"]];
const SKY_MID = [[0,"#0a1826"],[4.5,"#133044"],[6,"#6b4a5e"],[7.5,"#6aa7bd"],[12,"#83c2cf"],[16.5,"#7f9fb4"],[19,"#a46452"],[21,"#1b2c3c"],[24,"#0a1826"]];
const SKY_LOW = [[0,"#0d1f2e"],[4.5,"#1b3a48"],[6,"#d98756"],[7.5,"#94c7b8"],[12,"#b9dcc8"],[16.5,"#b6ad96"],[19,"#c07a50"],[21,"#26343e"],[24,"#0d1f2e"]];
const GROUND_TOP = [[0,"#143f2b"],[4.5,"#1a4f34"],[6,"#2c6b45"],[7.5,"#3f9058"],[12,"#4aa263"],[16.5,"#43955c"],[19,"#3a7a4e"],[21,"#22553a"],[24,"#143f2b"]];

/** 天象：白天太阳、夜里月亮，沿弧线移动 */
function skyBody(hour) {
  const day = hour >= 6 && hour < 19.5;
  const t = day ? (hour - 6) / 13.5 : ((hour < 6 ? hour + 24 : hour) - 19.5) / 10.5;
  const x = 40 + t * 310;
  const y = 96 - Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 62;
  return { day, x, y, t };
}

export function grassSvg(now = Date.now()) {
  const d = new Date(now);
  const hour = d.getHours() + d.getMinutes() / 60;
  const body = skyBody(hour);
  const night = hour < 5.6 || hour > 20.2;
  const dusk = (hour >= 5 && hour < 7.4) || (hour >= 17.6 && hour <= 20.2);
  const top = colorAt(SKY_TOP, hour);
  const mid = colorAt(SKY_MID, hour);
  const low = colorAt(SKY_LOW, hour);
  const groundTop = colorAt(GROUND_TOP, hour);
  const groundMid = mixColor(groundTop, "#123a26", night ? .5 : .16);
  const groundDeep = mixColor(groundTop, "#143a26", .55);
  const groundDeepest = mixColor(groundTop, "#0a2116", .78);
  const starOp = night ? .9 : dusk ? .18 : 0;
  const fireOp = night ? 1 : dusk ? .5 : 0;
  const sunColor = body.day ? "#fff4c9" : "#e8eeff";
  const glowColor = body.day ? "#ffe9a0" : "#c8d8ff";
  const lightColor = body.day ? "#e9ffd8" : "#b6f0ad";
  const birdOp = body.day ? .55 : dusk ? .28 : 0;

  const stars = Array.from({ length: 42 }, (_, i) => {
    const sx = 4 + ((i * 73) % 382);
    const sy = 4 + ((i * 41) % 92);
    const sr = 0.4 + ((i * 13) % 6) * 0.16;
    const op = (0.25 + ((i * 19) % 7) * 0.1).toFixed(2);
    return `<circle class="gs-star" cx="${sx}" cy="${sy}" r="${sr.toFixed(2)}" opacity="${op}"/>`;
  }).join("");

  const clouds = (x, y, s, op, cls = "") => `<g class="gs-cloud-g ${cls}" fill="url(#gsCloud)" opacity="${op}">
    <ellipse cx="${x}" cy="${y}" rx="${30 * s}" ry="${8 * s}"/>
    <ellipse cx="${x + 18 * s}" cy="${y - 5 * s}" rx="${18 * s}" ry="${7 * s}"/>
    <ellipse cx="${x - 20 * s}" cy="${y - 3 * s}" rx="${15 * s}" ry="${6.2 * s}"/>
    <ellipse cx="${x + 4 * s}" cy="${y - 8 * s}" rx="${12 * s}" ry="${6 * s}"/>
    <ellipse cx="${x - 4 * s}" cy="${y - 2.5 * s}" rx="${20 * s}" ry="${4 * s}" fill="#ffffff" opacity=".18"/>
  </g>`;

  return `<svg class="gs-svg" viewBox="0 0 390 210" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="gsSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${top}"/><stop offset=".42" stop-color="${mid}"/>
      <stop offset=".72" stop-color="${low}"/><stop offset=".9" stop-color="${groundTop}"/><stop offset="1" stop-color="${groundTop}"/>
    </linearGradient>
    <linearGradient id="gsHaze" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${low}" stop-opacity="0"/><stop offset=".65" stop-color="${low}" stop-opacity=".5"/><stop offset="1" stop-color="${low}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="gsHillFar" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${night ? "#1d3c3a" : "#46907a"}"/><stop offset="1" stop-color="${night ? "#132b2b" : "#2b6656"}"/>
    </linearGradient>
    <linearGradient id="gsHillMid" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${night ? "#17392c" : "#357a5e"}"/><stop offset="1" stop-color="${night ? "#0f2a22" : "#1e4f3d"}"/>
    </linearGradient>
    <linearGradient id="gsGround" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${groundTop}"/><stop offset=".3" stop-color="${groundMid}"/>
      <stop offset=".7" stop-color="${groundDeep}"/><stop offset="1" stop-color="${groundDeepest}"/>
    </linearGradient>
    <linearGradient id="gsLight" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${lightColor}" stop-opacity=".5"/><stop offset="1" stop-color="${lightColor}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="gsRay" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${lightColor}" stop-opacity=".5"/><stop offset=".7" stop-color="${lightColor}" stop-opacity=".08"/><stop offset="1" stop-color="${lightColor}" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="gsSunG" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="${body.day ? "#fff7d6" : "#eef4ff"}" stop-opacity=".95"/>
      <stop offset=".4" stop-color="${glowColor}" stop-opacity=".45"/>
      <stop offset="1" stop-color="${glowColor}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gsCloud" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="${night ? ".14" : ".34"}"/>
      <stop offset="1" stop-color="${night ? "#5d6f96" : "#cfe6ff"}" stop-opacity=".07"/>
    </linearGradient>
    <radialGradient id="gsVig" cx=".5" cy=".44" r=".76">
      <stop offset=".5" stop-color="#000000" stop-opacity="0"/><stop offset="1" stop-color="#03120c" stop-opacity=".55"/>
    </radialGradient>
    <linearGradient id="gsWind" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#d6ffc8" stop-opacity="0"/>
      <stop offset=".5" stop-color="#d6ffc8" stop-opacity=".15"/>
      <stop offset="1" stop-color="#d6ffc8" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="gsGlow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#ffe9a0" stop-opacity=".85"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect width="390" height="210" fill="url(#gsSky)"/>
  <rect y="70" width="390" height="90" fill="url(#gsHaze)"/>
  ${starOp > 0 ? `<g fill="#eef4ff" opacity="${starOp}">${stars}</g>` : ""}

  <g opacity="${birdOp}" fill="none" stroke="#edf4ff" stroke-width="1.1" stroke-linecap="round">
    <path class="gs-bird" d="M74 44 q3 -3 6 0 q3 -3 6 0"/>
    <path class="gs-bird" d="M96 36 q2.4 -2.4 4.8 0 q2.4 -2.4 4.8 0" opacity=".7"/>
  </g>

  <g class="gs-sun-glow">
    <circle cx="${body.x.toFixed(1)}" cy="${body.y.toFixed(1)}" r="58" fill="url(#gsSunG)"/>
    <circle cx="${body.x.toFixed(1)}" cy="${body.y.toFixed(1)}" r="30" fill="url(#gsSunG)" opacity=".85"/>
  </g>
  <circle cx="${body.x.toFixed(1)}" cy="${body.y.toFixed(1)}" r="10.5" fill="${sunColor}"/>
  <circle cx="${(body.x - 2.8).toFixed(1)}" cy="${(body.y - 2.8).toFixed(1)}" r="7.6" fill="#ffffff" opacity=".55"/>
  ${body.day ? "" : `<circle cx="${(body.x + 4.2).toFixed(1)}" cy="${(body.y - 1.8).toFixed(1)}" r="9.4" fill="${top}" opacity=".55"/>`}

  ${body.day ? `<g fill="url(#gsRay)" class="gs-ray">
    <path d="M${body.x.toFixed(1)} ${body.y.toFixed(1)} L${(body.x - 46).toFixed(1)} 210 L${(body.x - 12).toFixed(1)} 210 Z" opacity=".5"/>
    <path d="M${body.x.toFixed(1)} ${body.y.toFixed(1)} L${(body.x + 34).toFixed(1)} 210 L${(body.x + 66).toFixed(1)} 210 Z" opacity=".36"/>
  </g>` : ""}

  ${clouds(52, 42, 1, .9)}
  ${clouds(206, 66, .78, .72, "c2")}
  ${clouds(312, 92, .6, .5, "c3")}

  <path d="M0 122 Q30 96 68 106 T142 100 Q188 84 236 102 T330 94 Q362 90 390 104 L390 210 L0 210 Z" fill="url(#gsHillFar)" opacity="${night ? ".7" : ".62"}"/>
  <path d="M0 122 Q30 96 68 106 T142 100 Q188 84 236 102 T330 94 Q362 90 390 104" fill="none" stroke="${night ? "#5f9c8c" : "#a9e2c4"}" stroke-width="1" opacity=".28"/>
  <path d="M0 134 Q54 110 112 122 T218 116 Q276 102 330 120 T390 116 L390 210 L0 210 Z" fill="url(#gsHillMid)" opacity=".9"/>
  <path d="M0 134 Q54 110 112 122 T218 116 Q276 102 330 120 T390 116" fill="none" stroke="#9adfb8" stroke-width=".9" opacity=".18"/>

  <g opacity=".95">
    ${gsFir(8, 136, .9, night ? "#0d241d" : "#164534")}
    ${gsFir(22, 137, 1.2, night ? "#0b201a" : "#123c2c")}
    ${gsTree(44, 138, .95, night ? "#102a21" : "#174734")}
    ${gsTree(62, 137, .72, night ? "#0e261e" : "#1b513c")}
    ${gsFir(78, 138, .8, night ? "#0b201a" : "#144230")}
    ${gsTree(182, 139, .7, night ? "#0e261e" : "#1a4d39")}
    ${gsFir(198, 138, .9, night ? "#0b201a" : "#123c2c")}
    ${gsTree(220, 139, .78, night ? "#102a21" : "#174734")}
    ${gsFir(238, 138, .66, night ? "#0d241d" : "#1b513c")}
    ${gsTree(296, 138, .8, night ? "#0e261e" : "#154634")}
    ${gsFir(314, 137, 1.05, night ? "#0b201a" : "#123c2c")}
    ${gsTree(338, 138, .72, night ? "#102a21" : "#1a4d39")}
    ${gsFir(360, 139, .85, night ? "#0d241d" : "#164534")}
    ${gsTree(380, 138, .9, night ? "#0e261e" : "#123c2c")}
  </g>

  <g fill="none" stroke="#cfe8d2" stroke-width="1.1" stroke-linecap="round" opacity=".38">
    <path d="M120 52 q3 -3 6 0 q3 -3 6 0"/>
    <path d="M144 40 q2.4 -2.4 4.8 0 q2.4 -2.4 4.8 0"/>
    <path d="M262 34 q2 -2 4 0 q2 -2 4 0"/>
    <path d="M284 48 q2 -2 4 0 q2 -2 4 0" opacity=".7"/>
  </g>

  <path d="M0 148 Q86 136 174 144 T334 140 Q364 138 390 142 L390 210 L0 210 Z" fill="url(#gsGround)"/>
  <path d="M0 148 Q86 136 174 144 T334 140 Q364 138 390 142 L390 162 Q300 154 210 158 T0 154 Z" fill="url(#gsLight)" opacity=".3"/>
  <ellipse cx="196" cy="166" rx="164" ry="28" fill="#d9ffd2" opacity=".06"/>

  <g fill="${lightColor}" opacity="${night ? ".04" : ".08"}">
    <ellipse cx="52" cy="172" rx="34" ry="7"/>
    <ellipse cx="148" cy="184" rx="42" ry="8"/>
    <ellipse cx="262" cy="176" rx="38" ry="7"/>
    <ellipse cx="348" cy="190" rx="30" ry="6"/>
  </g>

  <g fill="none" stroke="rgba(210,255,205,.08)" stroke-width="5" stroke-linecap="round">
    <path d="M8 164 Q100 156 190 163 T378 159"/>
    <path d="M-6 178 Q90 170 186 177 T392 172"/>
    <path d="M14 193 Q110 186 204 192 T386 188"/>
  </g>
  <g fill="none" stroke="rgba(6,28,18,.25)" stroke-width="4" stroke-linecap="round">
    <path d="M-4 171 Q92 164 188 170 T390 166"/>
    <path d="M8 186 Q104 179 200 185 T388 181"/>
  </g>

  <g>
    <ellipse cx="16" cy="170" rx="22" ry="10" fill="${night ? "#163b2a" : "#2c7448"}"/>
    <ellipse cx="32" cy="166" rx="15" ry="8.5" fill="${night ? "#1b4632" : "#358652"}"/>
    <ellipse cx="4" cy="166" rx="12" ry="7" fill="${night ? "#143626" : "#2a6c44"}"/>
    <ellipse cx="376" cy="172" rx="20" ry="9" fill="${night ? "#163b2a" : "#2c7448"}"/>
    <ellipse cx="360" cy="168" rx="13" ry="7.5" fill="${night ? "#1b4632" : "#348252"}"/>
    <ellipse cx="388" cy="168" rx="10" ry="6" fill="${night ? "#143626" : "#2a6c44"}"/>
  </g>

  <g opacity="${night ? ".55" : ".8"}">
    <ellipse cx="86" cy="199" rx="10" ry="3.6" fill="#4a7a55"/>
    <ellipse cx="84" cy="197.4" rx="6.6" ry="2.3" fill="#6d9a74" opacity=".7"/>
    <ellipse cx="304" cy="204" rx="8" ry="3" fill="#477652" opacity=".85"/>
    <path d="M120 188 h7 v4 h-7 Z" fill="#7b8a6b" opacity=".6"/>
    <path d="M122 186 h3 v2 h-3 Z" fill="#93a184" opacity=".6"/>
  </g>

  <g>
    <path d="M252 196 q-2 -7 4 -7 q6 0 4 7 Z" fill="#c98a6a" opacity=".85"/>
    <ellipse cx="256" cy="196" rx="3.4" ry="1.4" fill="#e6b596" opacity=".7"/>
    <path d="M206 190 q3 -5 7 -1 q2 4 -3 4 Z" fill="#6c9a72" opacity=".8"/>
  </g>

  ${gsFlower(46, 180, "#f3a7c0", 1.1)}${gsFlower(74, 190, "#ffe08a", 1)}${gsFlower(112, 182, "#f4f4ff", .9)}
  ${gsFlower(168, 196, "#ffd0e0", 1.05)}${gsFlower(236, 184, "#ffe08a", .95)}${gsFlower(278, 195, "#f3a7c0", 1)}
  ${gsFlower(334, 181, "#f4f4ff", 1.05)}${gsFlower(362, 192, "#ffe08a", .9)}
  ${gsFlower(20, 196, "#f4f4ff", .8)}${gsFlower(140, 202, "#f3a7c0", .85)}

  ${gsBladeLayer(46, -6, 396, 208, 22, 36, 3.8, night ? "#1f5a3a" : "#3d8c58", .85)}
  ${gsBladeLayer(40, -10, 400, 210, 16, 27, 3.2, night ? "#2a6b46" : "#54a56a", .9)}
  ${gsBladeLayer(32, -4, 394, 212, 10, 19, 2.6, night ? "#357a51" : "#74c681", .92)}
  ${gsBladeLayer(20, -8, 398, 214, 26, 40, 4.2, night ? "#3f8a5c" : "#8ad690", .5)}

  <g fill="#ffe9a0" opacity="${fireOp}">
    <circle cx="64" cy="160" r="7" fill="url(#gsGlow)" opacity=".5"/>
    <circle class="gs-firefly" cx="64" cy="160" r="1.7"/>
    <circle cx="142" cy="176" r="9" fill="url(#gsGlow)" opacity=".45"/>
    <circle class="gs-firefly" cx="142" cy="176" r="2"/>
    <circle cx="226" cy="164" r="6" fill="url(#gsGlow)" opacity=".4"/>
    <circle class="gs-firefly" cx="226" cy="164" r="1.4"/>
    <circle cx="306" cy="180" r="7" fill="url(#gsGlow)" opacity=".45"/>
    <circle class="gs-firefly" cx="306" cy="180" r="1.8"/>
    <circle cx="368" cy="162" r="6" fill="url(#gsGlow)" opacity=".4"/>
    <circle class="gs-firefly" cx="368" cy="162" r="1.3"/>
  </g>
  <g>
    <rect class="gs-wind" x="-110" y="150" width="90" height="60" fill="url(#gsWind)"/>
    <rect class="gs-wind w2" x="-110" y="150" width="90" height="60" fill="url(#gsWind)"/>
  </g>
  <g fill="#eaffd8" opacity="${night ? ".9" : ".55"}">
    <circle class="gs-spore" cx="118" cy="176" r="1.1"/>
    <circle class="gs-spore" cx="196" cy="182" r=".9"/>
    <circle class="gs-spore" cx="264" cy="172" r="1.2"/>
    <circle class="gs-spore" cx="330" cy="184" r=".8"/>
    <circle class="gs-spore" cx="52" cy="186" r="1"/>
  </g>

  ${night ? `<rect width="390" height="210" fill="#04101f" opacity=".24" pointer-events="none"/>` : ""}
  <rect width="390" height="210" fill="url(#gsVig)" pointer-events="none"/>
</svg>`;
}

/**
 * 渲染培养页（openPageModal / showSub 挂载）。
 */
let pendingFocus = null;
/** 从精灵详情页「去升级」进入：下一次渲染直接定位到培养强化 + 对应精灵 */
export function focusTrainMon(monId) { pendingFocus = monId; }

export function renderTrain(page, save, mode = "grass") {
  ensureCss();
  save = loadSave() || save;
  const ui = page.__trainUI ||= {
    tab: "grass", selGrass: null, selMon: null, pickOpen: false, noClick: 0,
  };
  ui.selMon ??= null;
  ui.tab = mode === "train" ? "train" : "grass";
  if (pendingFocus != null && save.mons?.[pendingFocus]) {
    ui.tab = "train";
    ui.selMon = pendingFocus;
    ui.pickOpen = false;
    pendingFocus = null;
  }

  const team = (save.team || []).filter((id) => save.mons[id]);

  function drawGrass() {
    const slots = grassState(save);
    const sel = ui.selGrass != null ? slots[ui.selGrass] : null;
    const filled = slots.filter((s) => !s.empty).length;
    const pool = grassCandidates(save);
    return `
      <div class="dsec">训练草地 <small>2 经验/分钟 · 最多存 2 天</small></div>
      <div class="gs-field">
        ${grassSvg()}
        ${slots.map((g) => {
          if (g.empty) return "";
          return `<div class="gs-spot s${g.index} ${ui.selGrass === g.index ? "sel" : ""}" data-gsel="${g.index}">
            <span class="gs-chip">${monName(g.mon.dex)} <em>+${g.xp}</em></span>
            <span class="gs-shadow"></span>
            <img class="gs-mon" src="./sprites/${g.mon.dex}.png" alt="" draggable="false">
          </div>`;
        }).join("")}
        ${filled === 0 ? `<span class="gs-empty-hint">把下方精灵拖到草地上开始挂机</span>` : ""}
      </div>
      ${sel && !sel.empty ? `<div class="gs-actions">
        <span class="ga-txt"><b>${monName(sel.mon.dex)} · Lv.${sel.mon.level}</b>
          <small>+${sel.xp} XP · 挂机中 · 拖出草地可收回</small></span>
        <button data-gcollect="${sel.index}" class="hot">领取</button>
        <button data-gremove="${sel.index}">收回</button>
      </div>` : ""}
      <div class="gs-pool-h"><b>拥有的精灵</b><small>${filled >= 3 ? "草地已满（3/3）" : `拖到草地上挂机 · ${filled}/3 · 首发会先确认`}</small></div>
      ${pool.length ? `<div class="gs-pool">${pool.map((id) => {
        const m = save.mons[id];
        return `<button data-poolmon="${id}" title="拖到草地上升级">
          <img src="./sprites/${m.dex}.png" alt="" draggable="false">
          <b>${monName(m.dex)}</b><small>Lv.${m.level}</small>
          ${isStarter(save, id) ? `<span class="pool-tag">首发</span>` : ""}
        </button>`;
      }).join("")}</div>` : `<p class="gs-none">所有精灵都在草地上了。</p>`}`;
  }

  /* —— 草地拖拽：下方精灵拖进草地；草地精灵拖出收回；轻点也能操作 —— */
  const fieldRect = () => page.querySelector(".gs-field")?.getBoundingClientRect();

  function doPlace(monId, target, autoBench) {
    const fresh = loadSave() || save;
    const r = placeOnGrass(fresh, target, monId, { autoBench });
    if (!r.ok) return toast(r.error);
    writeSave(fresh);
    save = fresh;
    gameAudio.play("coin");
    ui.selGrass = target;
    draw();
    if (r.benched) toast(`已从首发换下，${monName(fresh.mons[monId].dex)} 开始挂机`);
  }

  /** 首发上草地前的确认弹窗 */
  function confirmBenchThenGrass(monId, target) {
    const fresh = loadSave() || save;
    const mon = fresh.mons?.[monId];
    if (!mon) return toast("找不到这只精灵");
    const name = monName(mon.dex);
    const layer = document.createElement("div");
    layer.className = "pj-scrim page-modal";
    layer.style.cssText = "position:fixed;inset:0;z-index:99995;background:rgba(5,8,16,.78);display:grid;place-items:center;padding:14px";
    layer.innerHTML = `<div class="pj-page-card" style="width:100%;max-width:330px"><div class="sub-page pj-page-body" style="padding:16px">
      <div style="font:700 17px var(--sport);color:var(--gold);letter-spacing:.04em">放上草地</div>
      <p style="margin:9px 0 0;font-size:12px;line-height:1.65;color:var(--text-dim)">${name} 目前在首发阵容。放上草地会自动退出首发，并可能留下空位。是否继续？</p>
      <div style="display:flex;gap:8px;margin-top:16px">
        <button type="button" data-gcancel style="flex:1;padding:11px 0;border:2px solid var(--line,#3a3a3a);border-radius:6px;background:transparent;color:var(--text-dim);font:700 12px var(--sport)">取消</button>
        <button type="button" data-gok style="flex:1;padding:11px 0;border:2px solid #8a6a00;border-radius:6px;background:linear-gradient(180deg,#ffd75e,#f5c542);color:#2a1b52;font:700 12px var(--sport)">放上草地</button>
      </div>
    </div></div>`;
    const close = () => layer.remove();
    layer.addEventListener("click", (e) => {
      if (e.target === layer || e.target.closest("[data-gcancel]")) { close(); return; }
      if (e.target.closest("[data-gok]")) { close(); doPlace(monId, target, true); }
    });
    (document.getElementById("stage") || document.body).appendChild(layer);
  }

  function placeMon(monId, slot = null) {
    const fresh = loadSave() || save;
    const free = grassState(fresh).filter((s) => s.empty);
    if (!free.length) return toast("草地已满（3/3）");
    const target = slot == null ? free[0].index : slot;
    if (isStarter(fresh, monId)) return confirmBenchThenGrass(monId, target);
    doPlace(monId, target, false);
  }

  function recallMon(slot) {
    const fresh = loadSave() || save;
    const r = removeFromGrass(fresh, slot);
    if (!r.ok) return toast(r.error);
    writeSave(fresh);
    save = fresh;
    ui.selGrass = null;
    toast(r.gain > 0 ? `已收回，结算 ${r.gain} 经验` : "已收回");
    draw();
  }

  function nearestFreeSlot(x) {
    const rect = fieldRect();
    if (!rect) return null;
    const free = grassState(loadSave() || save).filter((s) => s.empty);
    if (!free.length) return null;
    const spots = [0.21, 0.5, 0.79];
    let best = free[0].index, bestD = Infinity;
    for (const s of free) {
      const d = Math.abs(x - (rect.left + rect.width * spots[s.index]));
      if (d < bestD) { bestD = d; best = s.index; }
    }
    return best;
  }

  let drag = null;

  function inField(x, y) {
    const r = fieldRect();
    return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  function endDrag(x, y, cancelled) {
    if (!drag) return;
    const d = drag;
    drag = null;
    window.removeEventListener("pointermove", onDragMove);
    window.removeEventListener("pointerup", onDragUp);
    window.removeEventListener("pointercancel", onDragCancel);
    d.ghost.remove();
    d.el?.classList.remove("dragging");
    page.querySelector(".gs-field")?.classList.remove("drop");
    if (!d.moved) {
      if (d.fromSlot != null) {
        ui.selGrass = ui.selGrass === d.fromSlot ? null : d.fromSlot;
        draw();
      } else placeMon(d.monId);
      return;
    }
    ui.noClick = Date.now() + 400;
    if (cancelled) { draw(); return; }
    const hit = inField(x, y);
    if (d.fromSlot != null) {
      if (hit) { ui.selGrass = d.fromSlot; draw(); }
      else recallMon(d.fromSlot);
    } else if (hit) {
      const target = nearestFreeSlot(x);
      if (target == null) return toast("草地已满（3/3）");
      placeMon(d.monId, target);
    } else {
      toast("拖到草地上才能挂机");
    }
  }

  function moveGhost(x, y) {
    if (!drag) return;
    drag.ghost.style.left = x + "px";
    drag.ghost.style.top = y + "px";
  }

  function onDragMove(e) {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 7) {
      drag.moved = true;
      drag.el?.classList.add("dragging");
    }
    if (!drag.moved) return;
    if (e.cancelable) e.preventDefault();
    moveGhost(e.clientX, e.clientY);
    page.querySelector(".gs-field")?.classList.toggle("drop", inField(e.clientX, e.clientY));
  }
  function onDragUp(e) { endDrag(e.clientX, e.clientY, false); }
  function onDragCancel() { endDrag(0, 0, true); }

  function beginDrag(e, monId, fromSlot, el, dex) {
    if ((e.button != null && e.button !== 0) || drag) return;
    const ghost = document.createElement("img");
    ghost.className = "gs-ghost";
    ghost.src = `./sprites/${dex}.png`;
    ghost.alt = "";
    ghost.style.left = e.clientX + "px";
    ghost.style.top = e.clientY + "px";
    document.body.appendChild(ghost);
    drag = { monId, fromSlot, el, ghost, x0: e.clientX, y0: e.clientY, moved: false };
    window.addEventListener("pointermove", onDragMove, { passive: false });
    window.addEventListener("pointerup", onDragUp);
    window.addEventListener("pointercancel", onDragCancel);
  }

  if (!page.__trainDragBound) {
    page.__trainDragBound = true;
    page.addEventListener("pointerdown", (e) => {
      const poolBtn = e.target.closest("[data-poolmon]");
      if (poolBtn) {
        const fresh = loadSave() || save;
        const monId = Number(poolBtn.dataset.poolmon);
        const mon = fresh.mons?.[monId];
        if (mon) beginDrag(e, monId, null, poolBtn, mon.dex);
        return;
      }
      const spot = e.target.closest("[data-gsel]");
      if (spot) {
        const fresh = loadSave() || save;
        const st = grassState(fresh)[Number(spot.dataset.gsel)];
        if (st && !st.empty) beginDrag(e, st.monId, st.index, spot, st.mon.dex);
      }
    });
  }

  function drawTrain() {
    const mons = ownedMonIds(save);
    if (!mons.length) return `<div class="tn-empty">还没有精灵可以训练。</div>`;
    if (ui.selMon == null || !save.mons[ui.selMon]) ui.selMon = mons[0];
    const m = save.mons[ui.selMon];
    const teamIds = (save.team || []).filter((id) => save.mons[id]);
    const teamSet = new Set(teamIds);
    const boxIds = mons.filter((id) => !teamSet.has(id));
    const ptsOf = (mm) => (mm.train?.free || 0) + (mm.train?.bank || 0);
    const pickBtn = (id) => {
      const mm = save.mons[id];
      const pts = ptsOf(mm);
      return `<button class="tn-pk ${ui.selMon === id ? "on" : ""}" data-pick="${id}">
        <img src="./sprites/${mm.dex}.png" alt=""><b>${monName(mm.dex)}</b><small>Lv.${mm.level}</small>
        ${pts > 0 ? `<i class="pk-pts">+${pts}</i>` : ""}
      </button>`;
    };
    const picker = !ui.pickOpen ? "" : `<div class="tn-picker">
      ${teamIds.length ? `<div class="tn-pk-grp">队伍 · ${teamIds.length}</div><div class="tn-pk-grid">${teamIds.map(pickBtn).join("")}</div>` : ""}
      ${boxIds.length ? `<div class="tn-pk-grp">仓库 / 其他阵容 · ${boxIds.length}</div><div class="tn-pk-grid">${boxIds.map(pickBtn).join("")}</div>` : ""}
    </div>`;
    const b = getPokemon(m.dex);
    const caps = trainCaps(m, save);
    const tr = m.train || {};
    // 八项全满时多余的返还/自由点暂时加不上去，不能显示成“可加点”
    const freeLeft = caps.usableFree;
    const stuckFree = Math.max(0, (tr.bank || 0) + (tr.free || 0) - freeLeft);
    const blocked = caps.headroom <= 0 || caps.points >= caps.totalCap || (freeLeft <= 0 && (tr.paid || 0) >= caps.paidCap);
    const assigned = save.assign?.[ui.selMon] || b.pos;
    const vals = growthStats(m);
    const ovr = monPower(m, assigned);
    const adEarned = tr.adEarned || 0;
    const adRemain = Math.max(0, AD_TRAIN_CAP - adEarned);
    const adToday = adLeft("train_point", AD_TRAIN_MAX);
    const adFull = adRemain < AD_TRAIN_POINTS;
    const adBlocked = adToday <= 0 || adFull || caps.headroom <= 0;
    const rec = Object.entries(POSITION_WEIGHTS[assigned] || POSITION_WEIGHTS.PG)
      .sort((a, b2) => b2[1] - a[1]).slice(0, 3).map(([k]) => STAT_ZH[k]).join(" · ");
    return `
      <div class="tn-pick-row">
        <span class="tp-label">培养对象 · ${mons.length} 只</span>
        <button class="tp-btn ${ui.pickOpen ? "on" : ""}" data-open-picker>${ui.pickOpen ? "收起列表" : "更换精灵"}</button>
      </div>
      ${picker}
      <div class="tn-card">
        <i class="tc-pts${freeLeft > 0 ? "" : " none"}">可加点 ${freeLeft}${stuckFree > 0 ? `（另有 ${stuckFree} 点待腾位）` : ""}</i>
        <img src="./sprites/${m.dex}.png" alt="">
        <span class="tc-info">
          <b>${monName(m.dex)}</b>
          <small>OVR ${ovr} · Lv.${m.level} · ${POS_CN[assigned] || assigned} · ${tr.points || 0}/${caps.totalCap} 点</small>
          <small>推荐：${rec}</small>
        </span>
      </div>
      <div class="tn-points">
        <span>自由 <b>${tr.free || 0}</b></span><span>返还 <b>${tr.bank || 0}</b></span>
        <span>购买 <b>${tr.paid || 0}/${caps.paidCap}</b></span><span>下一点 <b>${trainPrice(m)}</b> 币</span>
      </div>
      ${stuckFree > 0 ? `<p class="page-sub">八项能力已满 99，还剩 ${stuckFree} 点暂时加不上；重置训练腾出空间后即可继续使用。</p>` : ""}
      ${(tr.ovfComp || 0) > 0 ? `<p class="page-sub">溢出的 ${tr.ovfComp} 点已按每点 100 篮球币折算到账。</p>` : ""}
      <div class="tn-stats">
        ${STAT_KEYS.map((k) => {
          const v = vals[k] || 0;
          return `<div class="tn-stat-row">
            <span class="sr-name">${STAT_ZH[k]}</span>
            <span class="sr-bar"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></span>
            <span class="sr-val">${v}</span>
            <button data-add="${k}" ${blocked || v >= 99 ? "disabled" : ""}>+</button>
          </div>`;
        }).join("")}
      </div>
      <div class="dsec">药剂 <small>该只道具 ${m.item?.points || 0}/20 · 每种最多 4 次</small></div>
      <div class="tn-items">
        ${Object.entries(ITEM_TYPES).map(([id, it]) => {
          const n = itemCount(save, id);
          const used = m.item?.used?.[id] || 0;
          return `<div class="tn-item-row">
            <span class="ii-name">${it.name}<small>${STAT_ZH[it.stat]} +1 · 该只 ${used}/4</small></span>
            <span class="ii-cnt">×${n}</span>
            <button data-useitem="${id}" ${n <= 0 || used >= 4 || (m.item?.points || 0) >= 20 ? "disabled" : ""}>使用</button>
          </div>`;
        }).join("")}
      </div>
      <div class="tn-acts">
        <button class="gold" data-recommend ${blocked ? "disabled" : ""}>按推荐分配（${freeLeft} 点可用）</button>
        <button data-ad ${adBlocked ? "disabled" : ""}>看广告 +${AD_TRAIN_POINTS} 点（今日 ${adToday}/${AD_TRAIN_MAX} · 该只 ${adEarned}/${AD_TRAIN_CAP}）</button>
        <button data-reset ${tr.points ? "" : "disabled"}>重置训练（返还 80%）</button>
        <button data-open-detail>打开完整详情</button>
      </div>`;
  }

  function draw() {
    save = loadSave() || save;
    const grass = ui.tab === "grass";
    page.innerHTML = `
      <div class="page-head"><h2>${grass ? "草地" : "培养强化"}</h2><span class="count">${ownedMonIds(save).length} 只</span></div>
      <p class="page-sub">${grass ? "把精灵放上草地挂机升级 · 2 经验/分钟 · 最多存 2 天" : "训练加点与药剂强化"}</p>
      ${grass ? drawGrass() : drawTrain()}
    `;
  }

  if (!page.__trainBound) {
    page.__trainBound = true;
    page.addEventListener("click", (e) => {
      if (e.target.closest("[data-back]")) { page.dispatchEvent(new CustomEvent("page-back")); return; }

      // —— 草地 ——
      if (Date.now() < (ui.noClick || 0)) return;
      const gcol = e.target.closest("[data-gcollect]");
      if (gcol) {
        const fresh = loadSave() || save;
        const r = collectGrass(fresh, Number(gcol.dataset.gcollect));
        if (!r.ok) return toast(r.error);
        writeSave(fresh);
        gameAudio.play("coin");
        const lv = r.after > r.before ? ` · 升到 Lv.${r.after}` : "";
        toast(`领取 ${r.gain} 经验${lv}`);
        draw();
        return;
      }
      const grem = e.target.closest("[data-gremove]");
      if (grem) {
        const fresh = loadSave() || save;
        const r = removeFromGrass(fresh, Number(grem.dataset.gremove));
        if (!r.ok) return toast(r.error);
        writeSave(fresh);
        ui.selGrass = null;
        toast(r.gain > 0 ? `已放回，结算 ${r.gain} 经验` : "已放回");
        draw();
        return;
      }

      // —— 训练 ——
      if (e.target.closest("[data-open-picker]")) { ui.pickOpen = !ui.pickOpen; draw(); return; }
      const pick = e.target.closest("[data-pick]");
      if (pick) {
        ui.selMon = Number(pick.dataset.pick);
        ui.pickOpen = false;
        draw();
        return;
      }
      const add = e.target.closest("[data-add]");
      if (add && ui.selMon != null) {
        const fresh = loadSave() || save;
        const mon = fresh.mons[ui.selMon];
        if (!mon) return;
        const before = growthStats(mon)[add.dataset.add] || 0;
        const r = trainStat(fresh, mon, add.dataset.add);
        if (!r.ok) return toast(r.error);
        writeSave(fresh);
        gameAudio.play("coin");
        const after = growthStats(mon)[add.dataset.add] || 0;
        toast(`${STAT_ZH[add.dataset.add]} ${before} → ${after}${r.free ? " · 使用自由点" : ` · -${r.price} 币`}`);
        draw();
        return;
      }
      const useBtn = e.target.closest("[data-useitem]");
      if (useBtn && ui.selMon != null) {
        const fresh = loadSave() || save;
        const mon = fresh.mons[ui.selMon];
        if (!mon) return;
        const id = useBtn.dataset.useitem;
        const stat = ITEM_TYPES[id].stat;
        const before = growthStats(mon)[stat] || 0;
        const r = useItem(fresh, mon, id);
        if (!r.ok) return toast(r.error);
        writeSave(fresh);
        gameAudio.play("coin");
        const after = growthStats(mon)[stat] || 0;
        toast(`${ITEM_TYPES[id].name}：${STAT_ZH[stat]} ${before} → ${after}`);
        draw();
        return;
      }
      const recBtn = e.target.closest("[data-recommend]");
      if (recBtn && ui.selMon != null) {
        const fresh = loadSave() || save;
        const mon = fresh.mons[ui.selMon];
        if (!mon) return;
        const assigned = fresh.assign?.[ui.selMon] || getPokemon(mon.dex).pos;
        const order = Object.entries(POSITION_WEIGHTS[assigned] || POSITION_WEIGHTS.PG)
          .sort((a, b2) => b2[1] - a[1]).map(([k]) => k);
        let used = 0;
        const freeLeft = () => (mon.train?.free || 0) + (mon.train?.bank || 0);
        if (trainHeadroom(mon) <= 0) return toast("八项能力已满 99，先重置训练腾出空间");
        for (const k of order) {
          while (freeLeft() > 0 && growthStats(mon)[k] < 99) {
            // 只用自由/返还点，绝不触发扣币
            const r = trainStat(fresh, mon, k);
            if (!r.ok || !r.free) break;
            used++;
          }
          if (freeLeft() <= 0) break;
        }
        if (!used) return toast("没有可用的自由/返还点");
        writeSave(fresh);
        gameAudio.play("coin");
        toast(`已按${POS_CN[assigned] || assigned}推荐分配 ${used} 点`);
        draw();
        return;
      }
      const resetBtn = e.target.closest("[data-reset]");
      if (resetBtn && ui.selMon != null) {
        const fresh = loadSave() || save;
        const mon = fresh.mons[ui.selMon];
        if (!mon) return;
        const r = resetTrain(mon);
        if (!r.ok) return toast(r.error);
        writeSave(fresh);
        toast(`已重置训练，返还 ${r.refund} 点`);
        draw();
        return;
      }
      const adBtn = e.target.closest("[data-ad]");
      if (adBtn && ui.selMon != null) {
        const pre = (loadSave() || save).mons?.[ui.selMon];
        if (!pre) return;
        const preUnspent = (pre.train?.free || 0) + (pre.train?.bank || 0);
        if (trainHeadroom(pre) - preUnspent < AD_TRAIN_POINTS) {
          return toast("剩余可加空间不足，先重置训练腾出空间再看广告");
        }
        if ((pre.train?.adEarned || 0) + AD_TRAIN_POINTS > AD_TRAIN_CAP) {
          return toast(`该精灵广告训练点已达上限（${AD_TRAIN_CAP}）`);
        }
        adBtn.disabled = true;
        adBtn.textContent = "广告中…";
        watchRewardedAd("train_point").then((ad) => {
          if (!ad.ok) return toast(ad.message || "广告暂不可用");
          const fresh = loadSave() || save;
          const mon = fresh.mons[ui.selMon];
          if (!mon) return;
          const earned = mon.train?.adEarned || 0;
          if (earned + AD_TRAIN_POINTS > AD_TRAIN_CAP) {
            draw();
            return toast(`该精灵广告训练点已达上限（${AD_TRAIN_CAP}）`);
          }
          const postUnspent = (mon.train?.free || 0) + (mon.train?.bank || 0);
          if (trainHeadroom(mon) - postUnspent < AD_TRAIN_POINTS) {
            draw();
            return toast("剩余可加空间不足，本次广告奖励未发放");
          }
          if (!adUse("train_point", AD_TRAIN_MAX)) return toast("今日广告训练点已用完");
          mon.train ||= { points: 0, stats: {}, bank: 0, free: 0, freeEarned: 0, paid: 0, adEarned: 0 };
          mon.train.adEarned = earned + AD_TRAIN_POINTS;
          mon.train.free = (mon.train.free || 0) + AD_TRAIN_POINTS;
          mon.train.freeEarned = (mon.train.freeEarned || 0) + AD_TRAIN_POINTS;
          writeSave(fresh);
          gameAudio.play("coin");
          toast(`广告奖励：自由训练点 +${AD_TRAIN_POINTS}（该只 ${mon.train.adEarned}/${AD_TRAIN_CAP}）`);
          draw();
        });
        return;
      }
      const openDetailBtn = e.target.closest("[data-open-detail]");
      if (openDetailBtn && ui.selMon != null) {
        const fresh = loadSave() || save;
        const mon = fresh.mons[ui.selMon];
        if (!mon) return;
        openDetail(mon.dex, ui.selMon, () => renderTrain(page, loadSave() || fresh, "train"));
        return;
      }
    });
  }

  draw();

  clearInterval(page.__trainTimer);
  page.__trainTimer = setInterval(() => {
    if (!page.isConnected) { clearInterval(page.__trainTimer); return; }
    if (ui.tab === "grass") draw();
  }, 15000);
}
