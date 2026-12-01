/**
 * ui/stamina.js —— 体力条 / 体力面板 / 开赛扣体力（S121）
 */
import { loadSave, writeSave } from "../storage.js?v=733";
import { staminaInfo, staminaCostOf, spendStamina, refillStamina } from "../systems/stamina.js?v=733";
import { watchRewardedAd } from "../platform/ads.js?v=733";
import { ICON } from "./icons.js?v=733";

const STYLE = `
.stamina-ov{position:fixed;inset:0;z-index:930;display:grid;place-items:center;padding:18px;background:rgba(4,6,10,.72)}
.stamina-card{width:min(332px,100%);box-sizing:border-box;padding:15px 16px 13px;border:1px solid rgba(245,197,66,.42);border-radius:12px;background:linear-gradient(180deg,#1a1c16,#0b0d09);color:var(--text,#f2f2f2);box-shadow:0 18px 50px rgba(0,0,0,.65)}
.stamina-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.stamina-head b{font:700 15px var(--sport,sans-serif);letter-spacing:.06em;color:var(--gold,#f5c542)}
.stamina-head button{border:0;background:none;color:var(--text-dim,#b9b0a0);font:700 10px var(--sport,sans-serif);padding:3px 0}
.stamina-top{display:flex;align-items:center;gap:7px;margin-bottom:8px}
.stamina-ico{width:27px;height:27px;flex:none;display:grid;place-items:center;filter:drop-shadow(0 2px 4px rgba(0,0,0,.45))}
.stamina-ico svg{width:24px;height:24px}
.stamina-top b{font:800 27px var(--sport,sans-serif);color:var(--gold,#f5c542);line-height:1}
.stamina-top span{font:700 13px var(--sport,sans-serif);color:var(--text-dim,#b9b0a0)}
.stamina-bar{height:8px;border-radius:999px;overflow:hidden;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.08)}
.stamina-bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#d9a000,#ffe27a);box-shadow:0 0 12px rgba(245,197,66,.35);transition:width .25s ease}
.stamina-hint{margin:8px 0 0;font-size:9.5px;line-height:1.55;color:var(--text-dim,#b9b0a0)}
.stamina-cost{margin:6px 0 11px;font:700 10px var(--sport,sans-serif);color:var(--text,#fff)}
.stamina-cost em{font-style:normal;color:var(--gold,#f5c542)}
.stamina-ad,.stamina-later{display:block;width:100%;border-radius:7px;font:700 12px var(--sport,sans-serif);padding:10px 8px;cursor:pointer}
.stamina-ad{border:1px solid #d8a900;background:linear-gradient(180deg,#ffe27a,#f0b400);color:#1b1500;box-shadow:0 3px 0 #8a6200}
.stamina-ad:disabled{opacity:.55;box-shadow:none;cursor:default}
.stamina-later{margin-top:7px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.04);color:var(--text-dim,#b9b0a0)}
`;

function fmtNext(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function staminaChipHtml(save) {
  const info = staminaInfo(save);
  return `<button class="coin-chip plain stamina-chip" data-stamina-chip type="button" title="体力 ${info.cur}/${info.max}">${ICON.bolt}<b>${info.cur}</b></button>`;
}

export function refreshStaminaChips(save) {
  const info = staminaInfo(save);
  document.querySelectorAll("[data-stamina-chip]").forEach((el) => {
    el.title = `体力 ${info.cur}/${info.max}`;
    const b = el.querySelector("b");
    if (b) b.textContent = String(info.cur);
  });
}

export function openStaminaPanel(save, { cost = 0, onRefill = null } = {}) {
  document.querySelectorAll(".stamina-ov").forEach((n) => {
    if (typeof n.__staminaClose === "function") n.__staminaClose();
    else n.remove();
  });
  const ov = document.createElement("div");
  ov.className = "stamina-ov";
  const card = document.createElement("div");
  card.className = "stamina-card";
  ov.appendChild(card);
  let timer = null;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    if (timer) clearInterval(timer);
    ov.remove();
  };
  ov.__staminaClose = close;
  const update = () => {
    if (closed) return;
    const s = loadSave() || save;
    const info = staminaInfo(s);
    const bar = card.querySelector("[data-st-bar]");
    if (bar) bar.style.width = `${info.pct}%`;
    const cur = card.querySelector("[data-st-cur]");
    if (cur) cur.textContent = String(info.cur);
    const max = card.querySelector("[data-st-max]");
    if (max) max.textContent = `/${info.max}`;
    const hint = card.querySelector("[data-st-hint]");
    if (hint) {
      hint.textContent = info.cur >= info.max
        ? "体力已满 · 教练升级还会提高上限"
        : `每 5 分钟恢复 1 点 · 下一点 ${fmtNext(info.nextIn)}`;
    }
    const adBtn = card.querySelector("[data-st-ad]");
    if (adBtn) {
      const full = info.cur >= info.max;
      if (full) {
        adBtn.disabled = true;
        adBtn.textContent = "体力已满";
      } else if (!adBtn.dataset.busy) {
        adBtn.disabled = false;
        adBtn.textContent = "看广告 · 体力回满";
      }
    }
    if (info.cur >= info.max && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
  card.innerHTML = `
    <div class="stamina-head"><b>体 力</b><button type="button" data-st-close>关闭</button></div>
    <div class="stamina-top"><span class="stamina-ico">${ICON.bolt}</span><b data-st-cur>0</b><span data-st-max>/0</span></div>
    <div class="stamina-bar"><i data-st-bar style="width:0%"></i></div>
    <p class="stamina-hint" data-st-hint></p>
    <p class="stamina-cost">${cost > 0 ? `本场需要 <em>${cost}</em> 体力` : "打比赛会消耗体力；升级可提高上限"}</p>
    <button class="stamina-ad" type="button" data-st-ad>看广告 · 体力回满</button>
    <button class="stamina-later" type="button" data-st-close>稍后再说</button>
  `;
  const adBtn = card.querySelector("[data-st-ad]");
  adBtn.addEventListener("click", async () => {
    if (adBtn.disabled) return;
    adBtn.dataset.busy = "1";
    adBtn.disabled = true;
    adBtn.textContent = "广告播放中…";
    const ad = await watchRewardedAd("stamina_refill");
    delete adBtn.dataset.busy;
    if (!ad.ok) {
      adBtn.disabled = false;
      adBtn.textContent = "广告暂不可用";
      return;
    }
    const fresh = loadSave() || save;
    refillStamina(fresh);
    writeSave(fresh);
    refreshStaminaChips(fresh);
    if (onRefill) {
      close();
      onRefill(fresh);
      return;
    }
    update();
  });
  ov.addEventListener("click", (e) => {
    if (e.target === ov || e.target.closest("[data-st-close]")) close();
  });
  const st = document.createElement("style");
  st.textContent = STYLE;
  ov.prepend(st);
  (document.getElementById("stage") || document.body).appendChild(ov);
  update();
  timer = setInterval(update, 1000);
  return close;
}

/**
 * 开赛统一扣体力。返回 true 表示已扣除、可继续开赛；
 * 返回 false 表示已弹出体力面板，广告回满后会自动重试 onReady。
 */
export function payStaminaOrPrompt(save, kind, onReady) {
  const f = loadSave() || save;
  const cost = staminaCostOf(kind);
  const r = spendStamina(f, cost);
  if (r.ok) {
    writeSave(f);
    refreshStaminaChips(f);
    return true;
  }
  openStaminaPanel(f, { cost, onRefill: () => onReady(loadSave() || f) });
  return false;
}
