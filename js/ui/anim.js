/**
 * ui/anim.js —— 进化/孵化动画层（pokedunk-v2，移植自旧 journey-ui.js 开蛋壳/进化动画层）
 * 模式：
 *  - hatch：蛋摇晃→裂纹→闪光→双壳飞出→精灵弹出→金环扩散（可跳过）
 *  - evolve：旧形态 3 次白光脉冲（ePulse）→ 白闪 → 新形态弹出（evoPop）+金环
 *  - levelup：升级结算卡（属性提升对比展示）
 * 三种模式共用 buildOverlay；onDone 在揭晓卡出现时回调（结算已先行落库）。
 */

const CSS =
  ".hatch-ov{position:fixed;inset:0;z-index:990;background:rgba(5,8,20,.92);display:none;place-items:center;text-align:center;color:#fff;font:400 12px/1.5 var(--sport, sans-serif)}" +
  ".hatch-ov.on{display:grid}" +
  ".hatch-flash{position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none}" +
  ".hatch-flash.on{animation:hFlash .35s ease-out}" +
  "@keyframes hFlash{0%{opacity:0}35%{opacity:1}100%{opacity:0}}" +
  ".hatch-inner{display:flex;flex-direction:column;align-items:center;width:min(340px,88vw)}" +
  ".hatch-stage{position:relative;width:240px;height:220px}" +
  ".hatch-egg{position:absolute;left:calc(50% - 48px);top:calc(50% - 57px);width:96px;height:114px;background:#e8dcc0;border-radius:50%/58% 58% 42% 42%;box-shadow:inset -6px -8px 0 rgba(0,0,0,.18)}" +
  ".hatch-egg.shake{animation:hWiggle 1.3s ease-in-out}" +
  ".hatch-egg.shakes{animation:hWiggle .6s ease-in-out}" +
  "@keyframes hWiggle{0%,26%,32%,58%,64%,90%,100%{transform:rotate(0)}8%{transform:rotate(-9deg)}16%{transform:rotate(8deg)}40%{transform:rotate(9deg)}48%{transform:rotate(-7deg)}72%{transform:rotate(-8deg)}80%{transform:rotate(7deg)}}" +
  ".hatch-crack{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .4s}" +
  ".hatch-crack.on{opacity:1}" +
  ".hshell{position:absolute;left:calc(50% - 48px);top:calc(50% - 57px);width:96px;height:114px;background:#e8dcc0;border-radius:50%/58% 58% 42% 42%;opacity:0;pointer-events:none;box-shadow:inset -6px -8px 0 rgba(0,0,0,.18)}" +
  ".hshell.top{clip-path:polygon(0 0,100% 0,100% 44%,82% 52%,64% 45%,46% 54%,28% 46%,10% 54%,0 47%)}" +
  ".hshell.bot{clip-path:polygon(0 47%,10% 54%,28% 46%,46% 54%,64% 45%,82% 52%,100% 44%,100% 100%,0 100%)}" +
  ".hshell.on.top{animation:hFlyL .55s ease-in forwards}" +
  ".hshell.on.bot{animation:hFlyR .55s ease-in forwards}" +
  "@keyframes hFlyL{0%{opacity:1}100%{opacity:0;transform:translate(-130px,-30px) rotate(-60deg)}}" +
  "@keyframes hFlyR{0%{opacity:1}100%{opacity:0;transform:translate(130px,-30px) rotate(60deg)}}" +
  ".hatch-mon{position:absolute;left:calc(50% - 72px);top:calc(50% - 76px);width:144px;height:144px;opacity:0;image-rendering:pixelated}" +
  ".hatch-mon.on{animation:hPop .5s cubic-bezier(.34,1.56,.64,1) forwards}" +
  "@keyframes hPop{0%{opacity:0;transform:scale(.3)}70%{opacity:1;transform:scale(1.12)}100%{opacity:1;transform:scale(1)}}" +
  ".hatch-ring{position:absolute;left:calc(50% - 85px);top:calc(50% - 85px);width:170px;height:170px;border:3px solid #f5c542;border-radius:50%;opacity:0}" +
  ".hatch-ring.on{animation:hRing .6s ease-out forwards}" +
  "@keyframes hRing{0%{opacity:.9;transform:scale(.4)}100%{opacity:0;transform:scale(1.9)}}" +
  ".hatch-card{width:100%;margin:14px auto 0;background:#101010;border:2px solid #f5c542;border-radius:6px;padding:16px 18px 14px;opacity:0;transform:translateY(14px);transition:.3s;pointer-events:none;box-shadow:7px 7px 0 rgba(0,0,0,.6);text-align:center}" +
  ".hatch-card.on{opacity:1;transform:none;pointer-events:auto}" +
  ".hc-kicker{display:block;font:700 9px var(--sport,sans-serif);letter-spacing:.24em;color:#f5c542;opacity:.85;margin-bottom:4px}" +
  ".hc-t{font:800 23px var(--sport,sans-serif);color:#f5c542;letter-spacing:.05em;text-shadow:none}" +
  ".hc-s{font-size:12px;color:#b9b9b9;margin-top:6px;line-height:1.6}" +
  ".hc-xp{margin-top:12px;text-align:left;background:#151515;border:1px solid #2c2c2c;border-radius:4px;padding:9px 12px}" +
  ".hc-xp .row{display:flex;justify-content:space-between;gap:12px;font-size:12.5px;color:#d8d8d8;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.06)}" +
  ".hc-xp .row:last-child{border-bottom:none}" +
  ".hc-xp .row b{color:#b8e63c;font-weight:700}" +
  ".hc-xp .up{color:#b8e63c;font-weight:700}" +
  ".hc-btn{display:block;width:100%;margin-top:12px;padding:11px 14px;border-radius:4px;border:2px solid #b8e63c;background:#b8e63c;color:#101010;font:700 13px var(--sport,sans-serif)}" +
  ".hc-btn:active{transform:translateY(1px)}" +
  'html[data-ui-theme="retro"] .hatch-ov:not(.legend) .hatch-card{background:#fff8e8;border:3px solid #1c241e;border-radius:4px;box-shadow:7px 7px 0 rgba(28,36,30,.28)}' +
  'html[data-ui-theme="retro"] .hatch-ov:not(.legend) .hc-kicker{color:#8a5200}' +
  'html[data-ui-theme="retro"] .hatch-ov:not(.legend) .hc-t{color:#1c241e}' +
  'html[data-ui-theme="retro"] .hatch-ov:not(.legend) .hc-s{color:#575245}' +
  'html[data-ui-theme="retro"] .hatch-ov:not(.legend) .hc-xp{background:#f4ead2;border-color:#b9ad92}' +
  'html[data-ui-theme="retro"] .hatch-ov:not(.legend) .hc-xp .row{color:#3a443c;border-bottom-color:rgba(28,36,30,.15)}' +
  'html[data-ui-theme="retro"] .hatch-ov:not(.legend) .hc-xp .row b{color:#1f5c3a}' +
  'html[data-ui-theme="retro"] .hatch-ov:not(.legend) .hc-btn{background:#1f5c3a;border-color:#1c241e;color:#f4ead2;box-shadow:3px 3px 0 rgba(28,36,30,.3)}' +
  ".hatch-skip{position:fixed;bottom:18px;left:0;right:0;text-align:center;color:rgba(255,255,255,.4);font-size:11px}" +
  ".hatch-skip-all{display:none;position:fixed;top:calc(env(safe-area-inset-top,0px) + 12px);right:12px;z-index:3;padding:8px 13px;border:1px solid rgba(255,255,255,.38);border-radius:999px;background:rgba(0,0,0,.62);color:#f2f2f2;font:700 11px var(--sport,sans-serif)}" +
  ".hatch-skip-all.on{display:block}" +
  ".hatch-ov.end .hatch-skip{display:none}" +
  ".hatch-ov .pulse{opacity:1 !important;animation:ePulse .5s ease-in-out 3}" +
  "@keyframes ePulse{0%,100%{filter:none;transform:scale(1)}50%{filter:brightness(2.2) drop-shadow(0 0 14px #fff);transform:scale(1.06)}}" +
  ".hatch-ov .evolve{opacity:1 !important;animation:evoPop .55s cubic-bezier(.34,1.56,.64,1) forwards}" +
  "@keyframes evoPop{0%{opacity:0;transform:scale(.4)}70%{opacity:1;transform:scale(1.15)}100%{opacity:1;transform:scale(1)}}" +
  /* 传说孵化：金色光柱、双重光环、星屑、金色蛋壳 */
  ".hatch-ov.legend{background:radial-gradient(ellipse at 50% 43%,#241a08 0%,#0b0906 55%,#03050c 100%)}" +
  ".legend-rays{position:absolute;left:50%;top:50%;width:380px;height:380px;margin:-190px 0 0 -190px;border-radius:50%;opacity:0;pointer-events:none;background:repeating-conic-gradient(from 0deg,rgba(255,224,138,0) 0deg 9deg,rgba(255,211,92,.34) 9deg 11deg,rgba(255,224,138,0) 11deg 24deg);filter:drop-shadow(0 0 10px rgba(245,197,66,.35))}" +
  ".hatch-ov.legend .legend-rays{animation:legendRays 2.6s ease-out forwards}" +
  "@keyframes legendRays{0%{opacity:0;transform:scale(.3) rotate(0)}16%{opacity:.95}55%{opacity:.55}100%{opacity:.22;transform:scale(1.25) rotate(18deg)}}" +
  ".legend-aura{position:absolute;left:calc(50% - 118px);top:calc(50% - 118px);width:236px;height:236px;border-radius:50%;opacity:0;pointer-events:none;background:radial-gradient(circle,rgba(255,234,170,.5),rgba(245,197,66,.16) 43%,transparent 70%)}" +
  ".hatch-ov.legend .legend-aura{animation:legendAura 2.8s ease-in-out infinite}" +
  "@keyframes legendAura{0%,100%{opacity:.25;transform:scale(.92)}50%{opacity:.85;transform:scale(1.12)}}" +
  ".legend-stars{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}" +
  ".legend-stars i{position:absolute;left:50%;top:50%;width:5px;height:5px;border-radius:50%;background:#fff3b0;box-shadow:0 0 9px 2px rgba(245,197,66,.85);opacity:0}" +
  ".hatch-ov.legend .legend-stars i{animation:legendSpark 1.7s ease-out infinite;animation-delay:var(--d,0s)}" +
  "@keyframes legendSpark{0%{opacity:0;transform:translate(0,0) scale(.25)}18%{opacity:1}100%{opacity:0;transform:translate(var(--dx,0),var(--dy,0)) scale(1.15)}}" +
  ".hatch-ov.legend .hatch-egg{background:linear-gradient(150deg,#fff8df,#f5c542 48%,#b8861c);box-shadow:inset -6px -8px 0 rgba(0,0,0,.18),0 0 28px rgba(245,197,66,.65)}" +
  ".hatch-ov.legend .hshell{background:linear-gradient(150deg,#fff8df,#f5c542 48%,#b8861c);box-shadow:inset -6px -8px 0 rgba(0,0,0,.18),0 0 18px rgba(245,197,66,.55)}" +
  ".hatch-ov.legend .hatch-ring{border-color:#fff1a8;box-shadow:0 0 30px #f5c542}" +
  ".hatch-ring.r2,.hatch-ring.r3{display:none}" +
  ".hatch-ov.legend .hatch-ring.r2,.hatch-ov.legend .hatch-ring.r3{display:block}" +
  ".hatch-ov.legend .hatch-ring.r2.on{animation-delay:.16s;border-color:#fff}" +
  ".hatch-ov.legend .hatch-ring.r3.on{animation-delay:.32s;border-color:#f5c542}" +
  ".hatch-ov.legend .hatch-mon{filter:drop-shadow(0 0 16px rgba(255,220,100,.95)) drop-shadow(0 0 34px rgba(245,197,66,.45))}" +
  ".hatch-ov.legend .hatch-card{border-color:#ffe08a;background:linear-gradient(180deg,#3a2a08,#1c1404);box-shadow:0 0 0 1px rgba(255,224,138,.35),0 0 36px rgba(245,197,66,.22)}" +
  ".hatch-ov.legend .hc-t{font-size:23px;color:#ffe08a;text-shadow:0 0 16px rgba(245,197,66,.5)}" +
  ".hc-badge{display:none;margin:0 auto 6px;width:max-content;padding:2px 10px;border-radius:999px;border:1px solid rgba(255,224,138,.6);background:rgba(245,197,66,.16);color:#ffe08a;font-size:10px;font-weight:700;letter-spacing:2px}" +
  ".hatch-ov.legend .hc-badge{display:block}" +
  ".hatch-flash.gold{background:#ffe9a8}" +
  ".hatch-ov.legend .legend-rays,.hatch-ov.legend .legend-aura,.hatch-ov.legend .legend-stars{display:block}" +
  ".hatch-ov:not(.legend) .legend-rays,.hatch-ov:not(.legend) .legend-aura,.hatch-ov:not(.legend) .legend-stars{display:none}" +
  ".hatch-ov.acquire{background:radial-gradient(ellipse at 50% 44%,#1c2438 0%,#0b0d16 58%,#03050c 100%)}" +
  ".hatch-ov.acquire .hatch-stage{width:min(270px,69vw);height:min(270px,69vw)}" +
  ".hatch-ov.acquire .hatch-mon{left:0;right:0;top:0;bottom:0;margin:auto;width:min(270px,69vw);height:min(270px,69vw);object-fit:contain;filter:drop-shadow(0 0 18px rgba(255,203,5,.7))}" +
  ".hatch-ov.acquire .hatch-mon.evolve{animation:hAcquirePop .55s cubic-bezier(.34,1.56,.64,1) forwards}" +
  "@keyframes hAcquirePop{0%{opacity:0;transform:scale(.4)}70%{opacity:1;transform:scale(1.28)}100%{opacity:1;transform:scale(1.18)}}" +
  ".hatch-ov.acquire .hatch-ring{left:0;right:0;top:0;bottom:0;margin:auto;width:min(278px,70.5vw);height:min(278px,70.5vw);border-color:#ffcb05;box-shadow:0 0 22px rgba(255,203,5,.55)}" +
  ".hatch-ov.acquire .hatch-card{border-color:#ffcb05}" +
  ".hatch-ov.acquire .hc-t{color:#ffd75e}" +
  ".hatch-ov.acquire .hc-kicker{color:#ffcb05}" +
  /* 升级/进化：立绘放大 100%，舞台与金环同步放大 */
  ".hatch-ov.evo-mode .hatch-stage{width:min(300px,82vw);height:min(300px,82vw);overflow:visible}" +
  ".hatch-ov.evo-mode .hatch-mon{left:0;right:0;top:0;bottom:0;margin:auto;width:min(288px,78vw);height:min(288px,78vw);object-fit:contain;transform-origin:50% 100%}" +
  ".hatch-ov.evo-mode .hatch-ring{left:0;right:0;top:0;bottom:0;margin:auto;width:min(320px,86vw);height:min(320px,86vw)}" +
  ".evo-cv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;image-rendering:pixelated;z-index:2}" +
  ".evo-caption{position:absolute;left:0;right:0;top:-26px;text-align:center;font:700 13px var(--sport);line-height:1.5;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 10px rgba(255,220,120,.5);opacity:0;z-index:3;pointer-events:none}" +
  ".evo-caption b{color:#ffe066}" +
  ".evo-pad{position:absolute;left:50%;bottom:6px;width:58%;height:14%;margin-left:-29%;border-radius:50%;background:radial-gradient(ellipse at 50% 40%,rgba(255,240,180,.55),rgba(255,200,80,.18) 55%,transparent 72%);opacity:0;z-index:0}" +
  ".hatch-ov.evo-mode .hatch-mon.evo-old{z-index:1}" +
  ".hatch-ov.evo-mode .hatch-mon.evo-new{z-index:2}" +
  ".hatch-ov.evo-mode .hatch-card{z-index:5}" +
  ".hatch-ov.evo-mode .hatch-ring{z-index:0}";

let styleInjected = false;
function ensureCss() {
  if (styleInjected) return;
  const st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);
  styleInjected = true;
}

function buildOverlay(id) {
  const old = document.getElementById(id);
  if (old) old.remove();
  ensureCss();
  const ov = document.createElement("div");
  ov.className = "hatch-ov";
  ov.id = id;
  ov.innerHTML =
    '<div class="hatch-flash"></div>' +
    '<div class="hatch-inner"><div class="hatch-stage">' +
    '<div class="legend-rays"></div><div class="legend-aura"></div>' +
    '<div class="legend-stars">' +
    '<i style="--dx:-86px;--dy:-70px;--d:.05s"></i><i style="--dx:72px;--dy:-84px;--d:.2s"></i>' +
    '<i style="--dx:96px;--dy:34px;--d:.35s"></i><i style="--dx:46px;--dy:92px;--d:.5s"></i>' +
    '<i style="--dx:-52px;--dy:96px;--d:.65s"></i><i style="--dx:-98px;--dy:30px;--d:.8s"></i>' +
    '<i style="--dx:-24px;--dy:-104px;--d:.95s"></i><i style="--dx:112px;--dy:-18px;--d:1.1s"></i>' +
    '</div>' +
    '<div class="hatch-ring"></div><div class="hatch-ring r2"></div><div class="hatch-ring r3"></div>' +
    '<div class="hatch-egg"><svg class="hatch-crack" viewBox="0 0 96 114">' +
    '<polyline points="48,20 42,34 52,42 44,54 54,60 46,72" fill="none" stroke="#6b5a34" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<polyline points="30,44 36,56 28,64 38,74 32,86" fill="none" stroke="#6b5a34" stroke-width="2" stroke-linejoin="round"/>' +
    '<polyline points="66,38 60,50 70,58 62,68" fill="none" stroke="#6b5a34" stroke-width="2" stroke-linejoin="round"/>' +
    '</svg></div>' +
    '<div class="hshell top"></div><div class="hshell bot"></div>' +
    '<img class="hatch-mon" src="" alt="">' +
    "</div>" +
    '<div class="hatch-card"><div class="hc-badge">传说降临</div><span class="hc-kicker">LEVEL UP</span><div class="hc-t"></div><div class="hc-s"></div><div class="hc-xp" hidden></div><button class="hc-btn" type="button">确 认</button></div></div>' +
    '<button class="hatch-skip-all" type="button">跳过全部</button>' +
    '<p class="hatch-skip">点击任意处跳过</p>';
  (document.getElementById("stage")||document.body).appendChild(ov);
  return ov;
}

let timers = [];
function clearTimers() { timers.forEach(clearTimeout); timers = []; }

/**
 * 孵化动画。o = { dex, title, sub, dup }；onDone 在揭晓卡出现时回调。
 */
export function playHatch(o, onDone) {
  const ov = buildOverlay("pj-hatch-ov");
  const q = (sel) => ov.querySelector(sel);
  const egg = q(".hatch-egg"), crack = q(".hatch-crack"), flash = q(".hatch-flash"),
    st = q(".hshell.top"), sb = q(".hshell.bot"), mon = q(".hatch-mon"),
    rings = [...ov.querySelectorAll(".hatch-ring")],
    card = q(".hatch-card");
  let finished = false;

  function finish() {
    if (finished) return;
    finished = true;
    clearTimers();
    q(".hc-t").textContent = o.title;
    q(".hc-s").textContent = o.sub;
    card.classList.add("on");
    ov.classList.add("end");
    q(".hc-btn").onclick = (e) => { e.stopPropagation(); ov.remove(); onDone?.(); };
  }

  mon.src = `./sprites/${o.dex}.png`;
  ov.classList.add("on");
  const reveal = () => {
    flash.classList.add("on");
    if (o.legend) flash.classList.add("gold");
    egg.style.visibility = "hidden";
    st.classList.add("on"); sb.classList.add("on"); mon.classList.add("on");
    rings.forEach((r) => r.classList.add("on"));
  };

  if (o.legend) {
    // 传说：金卵长摇 → 裂纹发光 → 金色爆闪 → 三重光环 + 星屑
    ov.classList.add("legend");
    timers.push(setTimeout(() => egg.classList.add("shake"), 220));
    timers.push(setTimeout(() => crack.classList.add("on"), 1650));
    timers.push(setTimeout(reveal, 2350));
    timers.push(setTimeout(finish, 3350));
  } else if (o.dup) {
    timers.push(setTimeout(() => egg.classList.add("shakes"), 250));
    timers.push(setTimeout(reveal, 900));
    timers.push(setTimeout(finish, 1500));
  } else {
    timers.push(setTimeout(() => egg.classList.add("shake"), 300));
    timers.push(setTimeout(() => crack.classList.add("on"), 1700));
    timers.push(setTimeout(reveal, 2300));
    timers.push(setTimeout(finish, 2950));
  }
  ov.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    clearTimers();
    if (card.classList.contains("on")) { finished = true; return; }
    finished = false;
    egg.style.visibility = "hidden"; crack.classList.remove("on");
    st.classList.remove("on"); sb.classList.remove("on");
    mon.classList.remove("pulse", "evolve");
    mon.classList.add("on"); rings.forEach((r) => r.classList.add("on"));
    finish();
  });
}

/**
 * 获得精灵弹窗：所有获得渠道共用。
 * o = { dex, title, sub, kicker, z }；点击任意处直接揭晓，确认后回调。
 * 多个奖励同时发放时排队播放，避免后一个动画把前一个顶掉。
 */
let acquireBusy = false;
const acquireQueue = [];
export function playAcquire(o, onDone) {
  acquireQueue.push({ o, onDone });
  if (!acquireBusy) runAcquireQueue();
}
function runAcquireQueue() {
  const job = acquireQueue.shift();
  if (!job) { acquireBusy = false; return; }
  acquireBusy = true;
  playAcquireNow(job.o, () => {
    acquireBusy = false;
    try { job.onDone?.(); } finally { runAcquireQueue(); }
  });
}
function playAcquireNow(o, onDone) {
  const ov = buildOverlay("pj-acquire-ov");
  // 获得动画必须盖住商店/图鉴/主线等弹窗（最高 1100），统一放到 1200
  ov.style.zIndex = String(o.z ?? 1200);
  const q = (sel) => ov.querySelector(sel);
  const mon = q(".hatch-mon"), ring = q(".hatch-ring"), card = q(".hatch-card");
  const egg = q(".hatch-egg"), crack = q(".hatch-crack"),
    st = q(".hshell.top"), sb = q(".hshell.bot");
  let finished = false;

  function finish() {
    if (finished) return;
    finished = true;
    clearTimers();
    q(".hc-kicker").textContent = o.kicker || "NEW PARTNER";
    q(".hc-t").textContent = o.title;
    q(".hc-s").textContent = o.sub;
    card.classList.add("on");
    ov.classList.add("end");
    q(".hc-btn").onclick = (e) => { e.stopPropagation(); ov.remove(); onDone?.(); };
  }

  egg.style.display = "none"; crack.style.display = "none";
  st.style.display = "none"; sb.style.display = "none";
  mon.src = `./sprites/${o.dex}.png`;
  ov.classList.add("on", "acquire");
  mon.style.opacity = "1";
  mon.classList.add("evolve");
  timers.push(setTimeout(() => { ring.classList.add("on"); }, 120));
  timers.push(setTimeout(finish, 620));

  ov.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    clearTimers();
    if (card.classList.contains("on")) { finished = true; return; }
    finished = false;
    ring.classList.add("on");
    finish();
  });
}

/**
 * 进化/升级中心弹窗。o = { oldDex, newDex, title, sub, changes:[{k,v}] }。
 * 序列：旧形态三次白光脉冲（ePulse）→ 白闪 → 新形态 evoPop 弹出 + 金环 → 属性提升卡。
 * 无 newDex（纯升级）时直接弹属性提升卡。
 */
/* ---------------- 进化动画：移植自 pokecatch LinkFx.evolve ---------------- */

const EVO_GOLD = ["#ffffff", "#fff6c2", "#ffe066", "#ffb02e", "#d9701c", "#7a3416"];
const EVO_WHITE = ["#ffffff", "#ffffff", "#fff6d8", "#ffe9b8", "#e8d6a8", "#b8a888"];

/** 像素粒子引擎：emit / burst / ring / halo */
function makeEvoFx(stage) {
  const cv = document.createElement("canvas");
  cv.className = "evo-cv";
  stage.appendChild(cv);
  const ctx = cv.getContext("2d");
  const W = 300, H = 300;
  let scale = 1, raf = 0, last = performance.now(), alive = true;
  let parts = [], rings = [], halos = [];
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  const fit = () => {
    const r = stage.getBoundingClientRect();
    scale = r.width > 0 ? W / r.width : 1;
    const d = dpr();
    cv.width = Math.round(W * d);
    cv.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  fit();

  const dot = (x, y, color, a = 1) => {
    if (a <= 0) return;
    ctx.globalAlpha = Math.min(1, a);
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  };
  const disc = (x, y, r, color, a = 1) => {
    if (r < 0.5 || a <= 0) return;
    ctx.globalAlpha = Math.min(1, a);
    ctx.fillStyle = color;
    const R = Math.ceil(r);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      if (dx * dx + dy * dy <= r * r) ctx.fillRect(Math.round(x + dx), Math.round(y + dy), 1, 1);
    }
  };
  const star = (x, y, r, color, a = 1) => {
    if (a <= 0) return;
    ctx.globalAlpha = Math.min(1, a);
    ctx.fillStyle = color;
    const R = Math.max(1, Math.round(r));
    for (let k = -R; k <= R; k++) {
      ctx.fillRect(Math.round(x + k), Math.round(y), 1, 1);
      ctx.fillRect(Math.round(x), Math.round(y + k), 1, 1);
    }
  };

  const emit = (x, y, o = {}) => {
    parts.push({
      x: x * scale, y: y * scale, vx: 0, vy: 0, life: 0, max: 700, size: 1,
      heat: 0, grav: 0.02, drag: 0.96, pal: EVO_GOLD, ...o,
    });
  };
  const burst = (x, y, n, speed, o = {}) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * 1.5 * (0.4 + Math.random() * 0.8);
      emit(x, y, {
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        max: 300 + Math.random() * 300, size: 1 + ((Math.random() * 2) | 0), ...o,
      });
    }
  };
  const ring = (x, y, r, dur, flat = 1, pal = EVO_GOLD) =>
    rings.push({ x: x * scale, y: y * scale, r: r * scale, dur, flat, pal, t0: performance.now() });
  const halo = (x, y0, y1, rx, dur = 700, pal = EVO_GOLD) =>
    halos.push({ x: x * scale, y0: y0 * scale, y1: y1 * scale, rx: rx * scale, dur, pal, t0: performance.now() });

  const frame = (now) => {
    if (!alive) return;
    const dt = Math.min(50, now - last);
    last = now;
    ctx.clearRect(0, 0, W, H);

    rings = rings.filter((r) => {
      const p = (now - r.t0) / r.dur;
      if (p >= 1) return false;
      const e = 1 - Math.pow(1 - p, 3);
      const rx = Math.max(1, r.r * e), ry = Math.max(1, rx * r.flat);
      const fade = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
      const n = Math.max(24, Math.ceil(rx * 3));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const front = Math.sin(a) > 0;
        dot(r.x + Math.cos(a) * rx, r.y + Math.sin(a) * ry, front ? r.pal[1] : r.pal[3], fade * (front ? 1 : 0.5));
      }
      return true;
    });

    halos = halos.filter((h) => {
      const p = (now - h.t0) / h.dur;
      if (p >= 1) return false;
      const e = 1 - Math.pow(1 - p, 3);
      const y = h.y0 + (h.y1 - h.y0) * e;
      const rx = h.rx * (1 - 0.45 * e);
      const ry = Math.max(1.5, rx * 0.22);
      const fade = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
      const n = Math.ceil(rx * 4);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        dot(h.x + Math.cos(a) * rx, y + Math.sin(a) * ry, Math.sin(a) > 0 ? h.pal[1] : h.pal[3], fade * 0.8);
      }
      return true;
    });

    parts = parts.filter((p) => {
      p.life += dt;
      if (p.life > p.max) return false;
      const f = dt / 16;
      if (p.to) {
        p.vx += (p.to.x - p.x) * 0.03 * f;
        p.vy += (p.to.y - p.y) * 0.03 * f;
      }
      p.vx *= Math.pow(p.drag, f);
      p.vy = p.vy * Math.pow(p.drag, f) + p.grav * f;
      p.x += p.vx * f;
      p.y += p.vy * f;
      const k = p.life / p.max;
      const ci = Math.min(5, Math.floor(p.heat * 2 + k * 4.4));
      const alpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
      if (p.star) star(p.x, p.y, Math.max(1, Math.round(p.size * (1 - k))), p.pal[Math.min(3, ci)], alpha);
      else if (p.round) {
        const r = p.size * (0.6 + k * 0.6);
        disc(p.x, p.y, r, p.pal[Math.min(5, ci + 1)], alpha);
        if (ci < 3) disc(p.x - r * 0.2, p.y - r * 0.2, r * 0.5, p.pal[ci], alpha);
      } else {
        const s = Math.max(1, Math.round(p.size * (1 - k * 0.5)));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.pal[ci];
        ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
      }
      return true;
    });

    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return {
    cv, emit, burst, ring, halo,
    stop() {
      alive = false;
      cancelAnimationFrame(raf);
      cv.remove();
    },
  };
}

/**
 * 进化/升级中心弹窗。o = { oldDex, newDex, title, sub, changes:[{k,v}] }。
 * 进化序列移植自 pokecatch LinkFx.evolve：
 * 旧形态跳入 → 落地冲击 + 白光 → 打字机 → 白热化 + 粒子环绕
 * → 15 段新旧交叉形变 → 新形态落地 → 闪光/震屏/金环/爆发 → 属性卡。
 */
export function playEvolve(o, onDone) {
  const ov = buildOverlay("pj-evo-ov");
  const q = (sel) => ov.querySelector(sel);
  const flash = q(".hatch-flash"), oldImg = q(".hatch-mon"),
    card = q(".hatch-card"), egg = q(".hatch-egg"), crack = q(".hatch-crack"),
    st = q(".hshell.top"), sb = q(".hshell.bot");
  const stage = q(".hatch-stage");
  const rings = [...ov.querySelectorAll(".hatch-ring")];
  const morph = !!(o.newDex && o.newDex !== o.oldDex);
  const names = String(o.title || "").replace(/^进化！/, "").split(" → ");
  const oldName = names[0] || "精灵";
  const newName = names[1] || oldName;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  egg.style.display = "none";
  crack.style.display = "none";
  st.style.display = "none";
  sb.style.display = "none";
  oldImg.classList.add("evo-old");
  const newImg = document.createElement("img");
  newImg.className = "hatch-mon evo-new";
  newImg.alt = "";
  newImg.src = `./sprites/${o.newDex || o.oldDex}.png`;
  newImg.style.opacity = "0";
  stage.appendChild(newImg);
  const pad = document.createElement("div");
  pad.className = "evo-pad";
  stage.insertBefore(pad, oldImg);
  const cap = document.createElement("div");
  cap.className = "evo-caption";
  stage.appendChild(cap);
  const fx = makeEvoFx(stage);

  oldImg.src = `./sprites/${o.oldDex}.png`;
  oldImg.style.opacity = "1";
  ov.classList.add("on", "evo-mode");

  let finished = false, cancelled = false;
  const timers = [], anims = [];

  function stopAll() {
    cancelled = true;
    while (timers.length) clearTimeout(timers.pop());
    anims.forEach((a) => { try { a.cancel(); } catch {} });
    anims.length = 0;
    fx.stop();
  }

  const wait = (ms) => new Promise((res) => {
    const t = setTimeout(res, cancelled ? 0 : ms);
    if (!cancelled) timers.push(t);
  });
  const run = (el, frames, opts) => {
    const a = el.animate(frames, opts);
    anims.push(a);
    return a.finished.catch(() => {});
  };
  const type = async (text, html) => {
    cap.style.opacity = "1";
    cap.textContent = "";
    if (cancelled) return;
    const plain = String(text);
    for (let i = 1; i <= plain.length && !cancelled; i++) {
      cap.textContent = plain.slice(0, i);
      if (plain[i - 1] !== " ") await wait(22);
    }
    if (!cancelled && html) cap.innerHTML = html;
  };
  const hot = (p) =>
    `brightness(0) invert(1) drop-shadow(0 0 ${(2 + p * 0.6).toFixed(1)}px rgba(255,255,255,.9)) drop-shadow(0 0 ${(6 + p * 1.4).toFixed(1)}px rgba(255,220,120,.5))`;

  function revealFinal(withCard = true) {
    if (finished) return;
    finished = true;
    stopAll();
    oldImg.style.opacity = "0";
    newImg.style.opacity = "1";
    newImg.style.filter = "";
    rings.forEach((r) => r.classList.add("on"));
    if (withCard) finishCard();
  }

  function finishCard() {
    q(".hc-t").textContent = o.title;
    q(".hc-s").textContent = o.sub;
    if (o.changes?.length) {
      const xp = q(".hc-xp");
      xp.hidden = false;
      xp.innerHTML = o.changes.map((c) => `<div class="row"><span>${c.k}</span><b class="up">${c.v}</b></div>`).join("");
    }
    card.classList.add("on");
    ov.classList.add("end");
    q(".hc-btn").onclick = (e) => { e.stopPropagation(); ov.remove(); onDone?.(); };
  }

  // 连续升级/进化时，一键跳过当前动画和剩余队列
  const skipAll = q(".hatch-skip-all");
  if (o.onSkipAll) {
    skipAll.classList.add("on");
    skipAll.onclick = (e) => {
      e.stopPropagation();
      stopAll();
      ov.remove();
      o.onSkipAll();
    };
  }

  // 点击任意处跳过：直接揭晓新形态与结果卡
  ov.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    if (card.classList.contains("on")) return;
    revealFinal();
  });

  if (!morph || reduce) {
    // 纯升级或减弱动态：直接展示结果卡
    oldImg.style.display = "none";
    newImg.style.opacity = "1";
    newImg.style.filter = "";
    cap.style.opacity = "1";
    cap.innerHTML = morph ? `恭喜！<b>${oldName}</b> 进化成了 <b>${newName}</b>！` : "";
    if (!reduce) run(rings[0], [{ opacity: 0.9 }, { opacity: 0 }], { duration: 500 }).then(() => {});
    wait(reduce ? 0 : 650).then(() => {
      if (!finished) { finished = true; stopAll(); finishCard(); }
    });
    return;
  }

  (async () => {
    // 入场：标题/舞台淡入，旧形态跳入
    await run(ov, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, fill: "both" });
    await run(oldImg, [
      { transform: "translateY(-80px) scale(.8,1.25)", opacity: 0 },
      { transform: "translateY(0) scale(1.3,.72)", opacity: 1, offset: 0.55 },
      { transform: "translateY(-12px) scale(.94,1.08)", offset: 0.78 },
      { transform: "none", opacity: 1 },
    ], { duration: 520, easing: "ease-in", fill: "both" });
    if (cancelled) return;

    // 落地冲击
    pad.style.opacity = "1";
    run(pad, [{ transform: "scale(.4)", opacity: 0 }, { transform: "scale(1.25,.7)", opacity: 1, offset: 0.6 }, { transform: "none", opacity: 1 }], { duration: 480, easing: "ease-out", fill: "both" });
    const pr = stage.getBoundingClientRect();
    fx.ring(pr.width / 2, pr.height * 0.78, 90, 460, 0.3);
    fx.burst(pr.width / 2, pr.height * 0.78, 10, 1.6, { grav: 0.06, heat: 0.2 });
    run(flash, [{ opacity: 0.6 }, { opacity: 0 }], { duration: 380, easing: "ease-out", fill: "both" });

    await type(`咦？${oldName} 开始进化了！`, `咦？<b>${oldName}</b> 开始进化了！`);
    await wait(300);
    run(flash, [{ opacity: 0.3 }, { opacity: 0 }], { duration: 300, easing: "ease-out", fill: "both" });
    oldImg.style.filter = hot(0);
    newImg.style.filter = hot(0);

    // 粒子：持续上浮 + 环绕汇聚 + 光环
    const loopStart = performance.now();
    let loop = true;
    const pLoop = (async () => {
      while (loop && !cancelled) {
        const w = pr.width, h = pr.height;
        fx.emit(w / 2 + (Math.random() - 0.5) * 180, h * 0.8, {
          n: 1, colors: ["#fff", "#fff6d8"], size: 6, spread: 6, up: 120,
          vx: (Math.random() - 0.5) * 0.6, vy: -0.8 - Math.random() * 0.6,
          max: 900, grav: -0.04, pal: EVO_WHITE,
        });
        await wait(70);
      }
    })();
    const oLoop = (async () => {
      let tick = 0;
      while (loop && !cancelled) {
        const w = pr.width, h = pr.height;
        const p = Math.min(1, (performance.now() - loopStart) / 2600);
        const cx = w / 2, cy = h * 0.55;
        const n = 1 + Math.round(p * 2);
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2;
          const rad = 110 + Math.random() * 60;
          fx.emit(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.8, {
            to: { x: cx, y: cy }, vx: -Math.sin(a) * 1.2, vy: Math.cos(a) * 1.2,
            drag: 0.9, grav: 0, round: Math.random() < 0.6, size: 1.5 + Math.random(),
            pal: EVO_GOLD, heat: 0.1, max: 900,
          });
        }
        if (tick % Math.max(2, 7 - Math.round(p * 5)) === 0) {
          fx.halo(cx, h, h * 0.05, w * 0.28, 650 - p * 250, Math.random() < 0.5 ? EVO_GOLD : EVO_WHITE);
        }
        if (Math.random() < 0.3 + p * 0.4) {
          fx.emit(Math.random() * w, Math.random() * h, {
            star: true, size: 2 + (Math.random() < 0.3), pal: EVO_WHITE, grav: 0, drag: 1, max: 380,
          });
        }
        tick++;
        await wait(60);
      }
    })();

    // 15 段新旧交替形变，单段时长从 460ms 递减到约 70ms
    const steps = 15;
    let dur = 460;
    for (let i = 0; i < steps && !cancelled; i++) {
      const oldIsOut = i % 2 === 0;
      const out = oldIsOut ? oldImg : newImg;
      const inn = oldIsOut ? newImg : oldImg;
      inn.style.filter = hot(i);
      run(out, [
        { transform: "none", opacity: 1 },
        { transform: "scale(1.25,.55)", opacity: 0 },
      ], { duration: dur, easing: "ease-in", fill: "forwards" });
      await run(inn, [
        { transform: "scale(.55,1.45)", opacity: 0 },
        { transform: "scale(.9,1.15)", opacity: 1, offset: 0.55 },
        { transform: "scale(1.06,.95)", opacity: 1, offset: 0.85 },
        { transform: "none", opacity: 1 },
      ], { duration: dur, easing: "ease-out", fill: "forwards" });
      dur *= Math.pow(70 / 460, 1 / (steps - 1));
    }
    loop = false;
    if (cancelled) return;
    oldImg.getAnimations().forEach((a) => a.cancel());
    oldImg.style.opacity = "0";

    // 新形态落地弹跳
    await run(newImg, [
      { transform: "none" },
      { transform: "scale(1.3,.72)", offset: 0.45, easing: "ease-in" },
      { transform: "scale(.85,1.35)", offset: 0.8 },
      { transform: "scale(1.25)" },
    ], { duration: 520, fill: "forwards" });
    if (cancelled) return;

    // 最终揭晓：闪光、震屏、三重金环、爆发
    run(flash, [{ opacity: 0.8 }, { opacity: 0 }], { duration: 520, easing: "ease-out", fill: "both" });
    run(stage, [
      { transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" },
      { transform: "translateX(-4px)" }, { transform: "translateX(3px)" }, { transform: "translateX(0)" },
    ], { duration: 300 });
    const fr = stage.getBoundingClientRect();
    const cx = fr.width / 2, cy = fr.height * 0.55;
    fx.ring(cx, cy, 170, 620, 1);
    fx.ring(cx, cy, 110, 500, 1);
    setTimeout(() => { if (!cancelled) fx.ring(cx, cy, 230, 800, 1); }, 120);
    fx.burst(cx, cy, 34, 3, { pal: EVO_GOLD, round: true, grav: 0.04, heat: 0.1 });
    fx.burst(cx, cy, 12, 2.2, { pal: EVO_GOLD, star: true, size: 3, grav: 0, drag: 0.93, max: 700 });
    rings.forEach((r) => r.classList.add("on"));
    newImg.style.filter = "";
    newImg.style.opacity = "1";
    newImg.getAnimations().forEach((a) => a.cancel());
    await run(newImg, [
      { transform: "scale(1.25)", easing: "ease-in" },
      { transform: "translateY(-30px) scale(.9,1.12)", offset: 0.25, easing: "ease-in" },
      { transform: "translateY(0) scale(1.4,.62)", offset: 0.5, easing: "ease-out" },
      { transform: "translateY(-24px) scale(.9,1.14)", offset: 0.7, easing: "ease-in" },
      { transform: "translateY(0) scale(1.15,.86)", offset: 0.86 },
      { transform: "none" },
    ], { duration: 900, fill: "both" });
    await wait(450);
    fx.ring(cx, cy, 120, 420, 1);
    run(pad, [{ transform: "none" }, { transform: "scale(1.15,.85)" }, { transform: "none" }], { duration: 320, easing: "ease-out" });
    await wait(450);
    if (cancelled) return;
    await type(`恭喜！${oldName} 进化成了 ${newName}！`, `恭喜！<b>${oldName}</b> 进化成了 <b>${newName}</b>！`);
    await wait(650);
    if (!cancelled) { finished = true; stopAll(); finishCard(); }
  })();
}
