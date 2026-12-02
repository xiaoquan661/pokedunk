/**
 * ui/stamina.js —— 体力条 / 体力面板 / 开赛扣体力（S121）
 */
import { loadSave, writeSave } from "../storage.js?v=762";
import { staminaInfo, staminaCostOf, spendStamina, grantAdStamina, STAMINA_AD_BONUS } from "../systems/stamina.js?v=762";
import { watchRewardedAd } from "../platform/ads.js?v=762";
import { ICON } from "./icons.js?v=762";

const STYLE = `
.stamina-mini{width:min(322px,calc(100% - 26px))!important;height:auto!important;max-height:calc(100% - 26px)}
.stamina-mini .pj-page-body{padding:12px 14px 14px;overflow-y:auto;overscroll-behavior:contain}
.stamina-mini .page-head{margin-bottom:9px;padding-bottom:6px}
.stamina-mini .page-head h2{font-size:19px}
.stamina-body{display:flex;flex-direction:column}
.stamina-top{display:flex;align-items:flex-end;gap:6px;margin:1px 0 8px}
.stamina-ico{width:29px;height:29px;align-self:center;flex:none;display:grid;place-items:center;filter:drop-shadow(0 2px 4px rgba(0,0,0,.45))}
.stamina-ico svg{width:26px;height:26px}
.stamina-top b{font:800 30px var(--sport,sans-serif);color:var(--gold,#f5c542);line-height:1;font-variant-numeric:tabular-nums}
.stamina-top span{font:700 13px var(--sport,sans-serif);color:var(--text-dim,#b9b0a0);padding-bottom:3px}
.stamina-tag{margin-left:auto;align-self:center;font:700 9px var(--sport,sans-serif);font-style:normal;color:var(--r-green,#b8e63c);border:1px solid color-mix(in srgb,var(--r-green,#b8e63c) 55%,transparent);border-radius:999px;padding:2px 6px}
.stamina-tag[hidden]{display:none}
.stamina-bar{height:8px;border-radius:999px;overflow:hidden;background:var(--r-paper-2,#161616);border:1px solid rgba(255,255,255,.12)}
.stamina-bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,var(--r-green-2,#8fbf2a),var(--r-green,#b8e63c));box-shadow:0 0 12px color-mix(in srgb,var(--r-green,#b8e63c) 35%,transparent);transition:width .25s ease}
.stamina-hint{min-height:14px;margin:7px 0 0;font-size:9.5px;line-height:1.5;color:var(--text-dim,#b9b0a0)}
.stamina-cost{margin:4px 0 7px;font:700 10px var(--sport,sans-serif);color:var(--text,#fff)}
.stamina-cost em{font-style:normal;color:var(--gold,#f5c542)}
.stamina-rules{margin:0 0 10px;border:1px solid rgba(255,255,255,.12);border-radius:6px;overflow:hidden;background:rgba(255,255,255,.03)}
.stamina-rules-h{padding:5px 8px;border-bottom:1px solid rgba(255,255,255,.1);background:rgba(245,197,66,.07);font:700 9px var(--sport,sans-serif);letter-spacing:.08em;color:var(--gold,#f5c542)}
.stamina-rule{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 8px;font-size:9.5px;line-height:1.35;color:var(--text-dim,#b9b0a0)}
.stamina-rule+.stamina-rule{border-top:1px solid rgba(255,255,255,.06)}
.stamina-rule b{flex:none;font:700 10px var(--sport,sans-serif);color:var(--text,#fff);font-variant-numeric:tabular-nums}
.stamina-rule b.free{color:var(--r-green,#b8e63c)}
.stamina-ad,.stamina-later{display:block;width:100%;border-radius:3px;font:700 12px var(--sport,sans-serif);padding:10px 8px;cursor:pointer}
.stamina-ad{border:2px solid var(--r-ink,#f2f2f2);background:var(--gold,#f5c542);color:#1a0d00;box-shadow:3px 3px 0 rgba(255,255,255,.35)}
.stamina-ad:disabled{opacity:.55;box-shadow:none;cursor:default}
.stamina-later{margin-top:7px;border:2px solid var(--r-line,#3a3a3a);background:var(--r-paper-3,#121212);color:var(--text-dim,#b9b0a0)}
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
  ov.className = "stamina-ov pj-scrim page-modal";
  ov.style.cssText = "position:fixed;inset:0;z-index:930;background:rgba(5,8,16,.72);display:grid;place-items:center;padding:18px";
  const card = document.createElement("div");
  card.className = "pj-page-card pj-mini-card stamina-mini";
  const body = document.createElement("div");
  body.className = "sub-page pj-page-body stamina-body";
  card.appendChild(body);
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
    const count = body.querySelector("[data-st-count]");
    if (count) count.textContent = `${info.cur}/${info.max}`;
    const bar = body.querySelector("[data-st-bar]");
    if (bar) bar.style.width = `${info.pct}%`;
    const cur = body.querySelector("[data-st-cur]");
    if (cur) cur.textContent = String(info.cur);
    const max = body.querySelector("[data-st-max]");
    if (max) max.textContent = `/${info.max}`;
    const tag = body.querySelector("[data-st-tag]");
    if (tag) {
      const over = Math.max(0, info.cur - info.max);
      tag.hidden = over <= 0;
      tag.textContent = over > 0 ? `广告 +${over}` : "";
    }
    const hint = body.querySelector("[data-st-hint]");
    if (hint) {
      hint.textContent = info.cur >= info.hardMax
        ? "体力已满，广告存储也已达上限"
        : info.cur > info.max
          ? `广告体力 +${info.cur - info.max} · 降到上限以下后开始恢复`
          : info.cur >= info.max
            ? "体力已满 · 教练升级还会提高上限"
            : `每 1 分钟恢复 1 点（10 分钟 10 点） · 下一点 ${fmtNext(info.nextIn)}`;
    }
    const costEl = body.querySelector("[data-st-cost]");
    if (costEl) {
      costEl.innerHTML = cost > 0
        ? `本场需要 <em>${cost}</em> 体力`
        : "打比赛会消耗体力；升级可提高上限";
    }
    const adBtn = body.querySelector("[data-st-ad]");
    if (adBtn && !adBtn.dataset.busy) {
      const full = info.cur >= info.hardMax;
      adBtn.disabled = full;
      adBtn.textContent = full
        ? "体力已达上限"
        : info.cur >= info.max
          ? `看广告 · 体力 +${STAMINA_AD_BONUS}`
          : "看广告 · 体力回满";
    }
  };
  body.innerHTML = `
    <div class="page-head">
      <button class="back" type="button" data-st-close>‹</button>
      <h2>体力</h2>
      <span class="count" data-st-count>--/--</span>
    </div>
    <div class="stamina-top">
      <span class="stamina-ico">${ICON.bolt}</span><b data-st-cur>0</b><span data-st-max>/0</span>
      <em class="stamina-tag" data-st-tag hidden></em>
    </div>
    <div class="stamina-bar"><i data-st-bar style="width:0%"></i></div>
    <p class="stamina-hint" data-st-hint></p>
    <p class="stamina-cost" data-st-cost></p>
    <div class="stamina-rules">
      <div class="stamina-rules-h">体力消耗</div>
      <div class="stamina-rule"><span>5v5 比赛 / 每日挑战</span><b>10</b></div>
      <div class="stamina-rule"><span>联盟邀请赛</span><b>10</b></div>
      <div class="stamina-rule"><span>四天王</span><b>15</b></div>
      <div class="stamina-rule"><span>路线野生 1v1</span><b>5</b></div>
      <div class="stamina-rule"><span>路线训练家 / 馆主</span><b>10</b></div>
      <div class="stamina-rule"><span>快速比赛</span><b class="free">免费</b></div>
    </div>
    <button class="stamina-ad" type="button" data-st-ad>看广告 · 体力回满</button>
    <button class="stamina-later" type="button" data-st-close>稍后再说</button>
  `;
  const adBtn = body.querySelector("[data-st-ad]");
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
    grantAdStamina(fresh);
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
 * 返回 false 表示已弹出体力面板，广告补满后会自动重试 onReady。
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
