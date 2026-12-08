/**
 * shop-egg-ui.js —— 商店页 / 孵蛋页（pokedunk-v2 L1）
 * 布局移植旧 journey-ui 的 shopView/eggView 设计（卡片网格+价格胶囊+状态按钮），
 * 数据层走新 systems/shop.js 与 systems/egg.js。
 */
import { loadSave, writeSave } from "../storage.js?v=811";
import { shopList, shopBuy, shopAdClaim, PRICES, EGG_TIERS, BERRY_XP, shopAdRefresh, shopAdRefreshLeft, shopFreeRefresh, shopFreeRefreshLeft, shopCoinRefresh, COIN_REFRESH_PRICE } from "../systems/shop.js?v=811";
import { eggList, eggHatch, eggStart, eggSpeedUp, eggAdInstant, eggBuySlot, eggAdSlot, eggItemSpeedUp, HATCH_ITEM, EGG_SLOT_PRICE } from "../systems/egg.js?v=811";
import { rarityOf, RARITY_COLOR, ensureLineupSlots } from "../systems/build.js?v=811";
import { watchRewardedAd } from "../platform/ads.js?v=811";
import { adLeft, adUse } from "../platform/ad-caps.js?v=811";
import { playHatch, playAcquire } from "./anim.js?v=811";
import { minAcquireLevel, syncAcquireLevel } from "../systems/acquire.js?v=811";
import { ICON, coinInline } from "./icons.js?v=811";

const AD_EGG_INSTANT_MAX = 2;
const monName = (dex) => {
  const rows = window.__PJ_DEX_ROWS || [];
  const r = rows.find((x) => x[0] === dex);
  return r ? String(r[1]).replace(/#\d+$/, "") : "#" + dex;
};
const sprite = (dex) => `./sprites/${dex}.png`;
const SPARK_SVG = `<svg viewBox="0 0 24 24" width="50" height="50" aria-hidden="true"><path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" fill="#f5c542" stroke="#7a5200" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
const PLUS_SVG = `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
/** 孵蛋器/待孵栏用的大蛋插画 */
const EGG_ART = `<svg viewBox="0 0 64 80" aria-hidden="true"><ellipse cx="32" cy="44" rx="23" ry="31" fill="#f3ead2" stroke="#c9b27a" stroke-width="2"/><path d="M16 38c6 4 11 2 16-1s10-4 16 0M14 52c7 4 12 2 18-1s11-4 18 0" fill="none" stroke="#d8c89e" stroke-width="2.6" stroke-linecap="round"/><circle cx="27" cy="27" r="4" fill="#e8dfc6"/><circle cx="40" cy="63" r="3" fill="#e8dfc6"/><path d="M22 21c3-7 7-11 10-11s7 4 10 11" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/></svg>`;

/** 空孵蛋器插画 */
const EMPTY_EGG_SVG = `<svg viewBox="0 0 120 120" class="empty-svg" aria-hidden="true">
  <circle cx="60" cy="60" r="42" fill="rgba(122,92,240,.08)" stroke="rgba(160,140,255,.3)" stroke-width="1.5" stroke-dasharray="4 5"/>
  <ellipse cx="60" cy="64" rx="24" ry="31" fill="#f3ead2" stroke="#c9b27a" stroke-width="2"/>
  <path d="M40 58c6 5 12 3 18-1s12-5 20 0M44 72c7 4 12 2 17-1s10-4 17 0" fill="none" stroke="#d8c89e" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M92 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f5c542" opacity=".85"/>
  <path d="M28 40l1.4 3.6L33 45l-3.6 1.4L28 50l-1.4-3.6L23 45l3.6-1.4z" fill="#9db0d8" opacity=".7"/>
  <path d="M80 84l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" fill="#f5c542" opacity=".6"/>
</svg>`;
const fmtMs = (ms) => {
  const s = Math.ceil(ms / 1000);
  if (s >= 3600) {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
    return m ? `${h} 小时 ${m} 分` : `${h} 小时`;
  }
  if (s >= 60) {
    const m = Math.floor(s / 60), sec = s % 60;
    return sec ? `${m} 分 ${sec} 秒` : `${m} 分钟`;
  }
  return `${s} 秒`;
};
const tierName = (tier) => (EGG_TIERS[tier] || EGG_TIERS.normal).name;

let toastTimer = null;
function toast(msg, ms = 2200) {
  let t = document.getElementById("pk-toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "pk-toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), ms);
}

/* ---------- 商店页 ---------- */
export function renderShop(root) {
  const save = loadSave();
  const items = shopList(save);

  root.innerHTML = `
    <div class="page-head">
      <button class="back" data-back>‹</button>
      <h2>每日商店</h2>
      <span class="count">${coinInline}${save.coins}</span>
    </div>
    <p class="page-sub">每日货架（跨天自动刷新）· 精灵 ${PRICES.mon}–${PRICES.monMax} 币（按 OVR）/ 精灵球 ${PRICES.ball} 币（每日 10 个）/ 普通蛋 ${EGG_TIERS.normal.price} / 普通树果 ${PRICES.berry} 币不限购 / 高级树果 ${PRICES.berryPremium} 币（每日 3 个） · 高级蛋 ${EGG_TIERS.premium.price} 币（每日 1 个）或看广告领取（每日 2 个）</p>
    <div class="shop-tools" style="gap:6px;flex-wrap:wrap"><button class="shop-ad${shopFreeRefreshLeft(save) > 0 ? " free" : ""}" id="shop-refresh"${shopFreeRefreshLeft(save) <= 0 && shopAdRefreshLeft(save) <= 0 ? " disabled" : ""}>${shopFreeRefreshLeft(save) > 0 ? "免费刷新货架（今日 1 次）" : shopAdRefreshLeft(save) > 0 ? "看广告刷新货架（今日剩 1 次）" : "今日刷新已用完"}</button><button class="shop-ad" id="shop-refresh-coin"${save.coins < COIN_REFRESH_PRICE ? " disabled" : ""}>${COIN_REFRESH_PRICE} 币刷新货架</button></div>
    <div class="shop-grid">
      ${items.map((it) => {
        const poor = save.coins < it.price;
        if (it.type === "mon")
          return `<div class="shop-card${it.owned ? " off" : ""}">
            <img src="${sprite(it.dex)}" alt="">
            <div class="nm">${monName(it.dex)}</div>
            <div class="info">${coinInline}${it.price} · OVR ${it.ovr} · <i data-rar="${it.rarity}" style="font-style:normal;color:${RARITY_COLOR[it.rarity]}">${it.rarity}</i></div>
            <button data-buy="${it.slot}"${it.owned || poor ? " disabled" : ""}>${it.owned ? "已结缘" : poor ? "金币不足" : "购买"}</button>
          </div>`;
        if (it.type === "ball") {
          const sold = !!it.soldOut;
          return `<div class="shop-card"><span class="emoji">${ICON.pokeball}</span>
            <div class="nm">精灵球</div><div class="info">${coinInline}${it.price} · 路线野生收服用 · 持有 ${save.bag?.pokeBall || 0} · 今日 ${it.bought}/${it.limit}</div>
            <button data-buy="${it.slot}"${poor || sold ? " disabled" : ""}>${poor ? "金币不足" : sold ? "今日已买满" : "购买"}</button></div>`;
        }
        if (it.type === "evo") {
          return `<div class="shop-card"><span class="emoji">${ICON[it.itemId] || ICON.stone}</span>
            <div class="nm">${it.name}</div><div class="info">${coinInline}${it.price} · ${it.desc || "进化道具"}</div>
            <button data-buy="${it.slot}"${poor ? " disabled" : ""}>${poor ? "金币不足" : "购买"}</button></div>`;
        }
        if (it.type === "egg") {
          const t = EGG_TIERS[it.tier] || EGG_TIERS.normal;
          const eggIcon = it.tier === "premium" ? ICON.eggPremium : ICON.egg;
          if (it.ad) {
            const bothDone = it.buySoldOut && it.soldOut;
            return `<div class="shop-card${bothDone ? " off" : ""}"><span class="emoji">${eggIcon}</span>
              <div class="nm">${t.name}</div>
              <div class="info" style="line-height:1.5">${coinInline}${it.price} · 孵化 ${fmtMs(t.hatchMs)}<br>购买 ${it.buyBought}/${it.buyLimit} · 广告 ${it.bought}/${it.limit}</div>
              <div style="display:flex;flex-direction:column;gap:5px;width:100%">
                <button data-buy="${it.slot}" style="width:100%"${it.buySoldOut || poor ? " disabled" : ""}>${it.buySoldOut ? "今日已购" : poor ? "金币不足" : `购买（${it.price} 币）`}</button>
                <button data-ad="${it.slot}" style="width:100%"${it.soldOut ? " disabled" : ""}>${it.soldOut ? "今日已领完" : "看广告领取"}</button>
              </div></div>`;
          }
          return `<div class="shop-card${it.soldOut ? " off" : ""}"><span class="emoji">${eggIcon}</span>
            <div class="nm">${t.name}</div><div class="info">${coinInline}${it.price} · 孵化 ${fmtMs(t.hatchMs)} · 限购${it.bought}/${it.limit}</div>
            <button data-buy="${it.slot}"${it.soldOut || poor ? " disabled" : ""}>${it.soldOut ? "今日已购完" : poor ? "金币不足" : `购买（剩 ${it.left}）`}</button></div>`;
        }
        const premium = it.tier === "premium";
        const limitTxt = premium ? `限购 ${it.bought}/${it.limit}` : "不限购";
        const berryOff = premium ? (it.soldOut || poor) : poor;
        return `<div class="shop-card${berryOff ? " off" : ""}"><span class="emoji">${premium ? ICON.berryPremium : ICON.berry}</span>
          <div class="nm">${premium ? "高级树果" : "普通树果"}</div><div class="info">${coinInline}${it.price} · +${premium ? BERRY_XP.premium : BERRY_XP.normal} XP · ${limitTxt}</div>
          <button data-buy="${it.slot}"${berryOff ? " disabled" : ""}>${premium && it.soldOut ? "今日已购完" : poor ? "金币不足" : premium ? `购买（剩 ${it.left}）` : "购买"}</button></div>`;
      }).join("")}
    </div>`;

  root.querySelectorAll("[data-buy]").forEach((b) =>
    b.addEventListener("click", () => {
      const r = shopBuy(save, Number(b.dataset.buy));
      if (!r.ok) return toast("购买失败：" + r.error);
      if (r.kind === "mon") {
        // 新手之路：购买精灵计入进度，并自动排进首发，避免流程卡在“队伍人数不够”
        if (save.newbie && !save.newbie.done) {
          save.newbie.shopBuys = (save.newbie.shopBuys || 0) + 1;
          ensureLineupSlots(save);
        }
        // 商店可能直接出售进化后的形态：等级抬到该形态的最低进化等级
        const mid = Object.keys(save.mons).find((id) => save.mons[id].dex === r.dex);
        if (save.newbie && !save.newbie.done && mid != null) save.newbie.lastBuyId = mid;
        const level = mid != null ? syncAcquireLevel(save, mid, r.dex) : minAcquireLevel(r.dex);
        writeSave(save);
        const name = monName(r.dex);
        const finishBuy = () => {
          renderShop(root);
          if (save.newbie && !save.newbie.done) {
            const buys = save.newbie.shopBuys || 0;
            if (buys >= 2 && !save.newbie.teamDone) {
              toast("两只新伙伴已入队，去队伍页把他们拖进首发", 2600);
              setTimeout(() => root.dispatchEvent(new CustomEvent("page-goto", { detail: "newbie" })), 800);
            } else if (buys === 1) {
              toast("第一只新伙伴已入队，再买一只补满首发", 2600);
            }
          }
        };
        playAcquire({
          dex: r.dex,
          kicker: "新伙伴",
          title: `获得 ${name}`,
          sub: `Lv.${level} · ${rarityOf(r.dex)} · ${r.placed === "box" ? "已放入仓库（队伍已满）" : "已加入队伍"}`,
        }, finishBuy);
        return;
      }
      if (r.kind === "ball") toast(`精灵球已放入背包（共 ${r.count} 个，今日还可买 ${r.left} 个）——路线野生胜利后使用`, 2600);
      else if (r.kind === "egg") toast(`神秘蛋已放入背包（待孵 ${r.stock} 颗，今日还可买 ${r.left} 颗）——去孵蛋页选择孵化`, 3000);
      else if (r.kind === "evo") toast(`${r.name}已放入背包（共 ${r.count} 个）——在精灵详情页进化时消耗`, 3000);
      else toast(`${r.tier === "premium" ? "高级树果" : "普通树果"}已入背包（共 ${r.count} 个${r.left != null ? `，今日还可买 ${r.left} 个` : ""}）`);
      writeSave(save);
      renderShop(root); // 重渲染刷新币数/置灰
    })
  );

  root.querySelectorAll("[data-ad]").forEach((b) =>
    b.addEventListener("click", async () => {
      if (b.disabled) return;
      const orig = b.textContent;
      b.disabled = true;
      b.textContent = "播放中…";
      const ad = await watchRewardedAd("shop_premium");
      if (!ad.ok) {
        b.disabled = false;
        b.textContent = orig;
        return toast(ad.message || "广告暂不可用");
      }
      const r = shopAdClaim(save, Number(b.dataset.ad));
      if (!r.ok) {
        toast(r.error);
        renderShop(root);
        return;
      }
      if (r.kind === "egg") toast(`高级蛋已放入背包（待孵 ${r.stock} 颗，今日还可领 ${r.left} 颗）——去孵蛋页选择孵化`, 3200);
      else toast(`高级蛋已放入背包（今日还可领 ${r.left} 颗）`);
      writeSave(save);
      renderShop(root);
    })
  );

  root.querySelector("#shop-refresh")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    // 每天先送 1 次免费刷新
    if (shopFreeRefreshLeft(save) > 0) {
      btn.disabled = true;
      const r = shopFreeRefresh(save);
      if (!r.ok) { btn.disabled = false; return toast(r.error); }
      writeSave(save);
      toast("货架已刷新（今日免费 1 次已用）");
      renderShop(root);
      return;
    }
    if (shopAdRefreshLeft(save) <= 0) return toast("今日刷新已用完");
    btn.disabled = true;
    btn.textContent = "播放中…";
    const ad = await watchRewardedAd("shop_refresh");
    if (!ad.ok) {
      btn.disabled = false;
      btn.textContent = "看广告刷新货架";
      return toast(ad.message || "广告暂不可用");
    }
    const r = shopAdRefresh(save);
    if (!r.ok) return toast(r.error);
    writeSave(save);
    toast("货架已刷新");
    renderShop(root);
  });

  root.querySelector("#shop-refresh-coin")?.addEventListener("click", () => {
    const r = shopCoinRefresh(save);
    if (!r.ok) return toast(r.error);
    writeSave(save);
    toast(`货架已刷新 · 消耗 ${r.price} 篮球币`);
    renderShop(root);
  });
}

/* ---------- 孵蛋页 ---------- */
function eggSlotHtml(e, i, hatchCount = 0) {
  if (!e) {
    return `<div class="egg-slot empty">
      <div class="egg-orb empty">${PLUS_SVG}</div>
      <b class="egg-state">空槽</b>
      <small class="egg-slot-hint">从下方待孵栏放入一颗蛋</small>
      <span class="egg-slot-no">槽位 ${i + 1}</span>
    </div>`;
  }
  const ready = e.ready || e.leftMs <= 0;
  const total = EGG_TIERS[e.tier]?.hatchMs || EGG_TIERS.normal.hatchMs;
  return `<div class="egg-slot ${ready ? "ready" : "hatching"}" data-egg-index="${i}" data-egg-end="${Date.now() + e.leftMs}" data-egg-total="${total}">
    <div class="egg-orb">${EGG_ART}</div>
    <small class="egg-tier">${tierName(e.tier)}</small>
    <b class="egg-state">${ready ? "可以孵化！" : "孵化中…"}</b>
    ${ready
      ? `<span class="egg-ready-hint">蛋壳在轻轻晃动</span>
         <button class="pk-btn-gold egg-hatch" data-hatch="${i}">孵 化</button>`
      : `<span class="egg-left" data-egg-left>${fmtMs(e.leftMs)}</span>
         <div class="egg-bar"><i data-egg-bar style="width:${Math.round((e.progress || 0) * 100)}%"></i></div>
         ${hatchCount > 0 ? `<button class="egg-ad" data-hatchitem="${i}">用加速券 -50%（×${hatchCount}）</button>` : ""}
         <button class="egg-ad" data-adspeed="${i}">看广告 -4 小时</button>
         <button class="egg-ad" data-adinstant="${i}"${adLeft("egg_instant", AD_EGG_INSTANT_MAX) <= 0 ? " disabled" : ""}>看广告立即孵出（今日 ${adLeft("egg_instant", AD_EGG_INSTANT_MAX)}/${AD_EGG_INSTANT_MAX}）</button>`}
    <span class="egg-slot-no">槽位 ${i + 1}</span>
  </div>`;
}

function stockCardHtml(e, hasFree) {
  const t = EGG_TIERS[e.tier] || EGG_TIERS.normal;
  return `<div class="egg-stock-card">
    <span class="egg-mini">${EGG_ART}</span>
    <span class="es-txt"><b>${t.name}</b><small>孵化 ${fmtMs(t.hatchMs)} · ${hasFree ? "放入后开始计时" : "孵化器已满"}</small></span>
    <button class="pk-btn-gold es-btn" data-start="${e.index}" ${hasFree ? "" : "disabled"}>放入孵化器</button>
  </div>`;
}

export function renderEgg(root) {
  const save = loadSave();
  // 倒计时刷新：孵化中每秒重绘；页面销毁自动停表
  clearInterval(root.__eggTimer);
  root.__eggTimer = null;
  const data = eggList(save);
  const live = data.slots.filter(Boolean).length;
  const hasFree = data.free > 0;
  const nothing = live === 0 && data.stock.length === 0;
  const slotBtns = [];
  if (data.unlocked < 3 && !data.paidSlot) slotBtns.push(`<button class="pk-btn-gold" id="egg-buy-slot" style="padding:9px 16px">购买孵蛋槽位 · ${EGG_SLOT_PRICE} 币</button>`);
  if (data.unlocked < 3 && !data.adSlot) slotBtns.push(`<button class="pk-btn-gold" id="egg-ad-slot" style="padding:9px 16px">看广告送 1 个槽位</button>`);
  const slotUp = slotBtns.length
    ? `<div style="display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin:8px 0 10px">${slotBtns.join("")}</div>`
    : "";

  root.innerHTML = `
    <div class="page-head">
      <button class="back" data-back>‹</button>
      <h2>孵蛋</h2>
      <span class="count">${ICON.egg}${live}/${data.unlocked}</span>
    </div>
    <p class="page-sub">购买后进入待孵栏，由你决定何时放入孵化器 · 普通蛋 20 分钟 / 高级蛋 2 小时 · 普通蛋 1% / 高级蛋 6% 传说概率</p>
    ${slotUp ? `<div style="display:flex;justify-content:center;margin:8px 0 10px">${slotUp}</div>` : ""}
    <div class="egg-sec">孵化器 <small>${live}/${data.unlocked} 槽</small></div>
    <div class="egg-grid">${data.slots.map((e, i) => eggSlotHtml(e, i, save.bag?.items?.[HATCH_ITEM] || 0)).join("")}</div>
    ${data.stock.length ? `
      <div class="egg-sec">待孵化 <small>${data.stock.length} 颗 · 放入后开始计时</small></div>
      <div class="egg-stock">${data.stock.map((e) => stockCardHtml(e, hasFree)).join("")}</div>
    ` : nothing ? `<div class="empty-art">
      ${EMPTY_EGG_SVG}
      <b class="empty-title">还没有精灵蛋</b>
      <p class="empty-sub">去每日商店买一颗神秘蛋，放进上面的空槽后开始孵化</p>
      <button class="pk-btn-gold empty-cta" data-eggshop>去每日商店买蛋</button>
    </div>` : `
      <div class="egg-sec">待孵化 <small>0 颗 · 放入后开始计时</small></div>
      <p class="egg-stock-empty">待孵栏是空的，去每日商店买一颗蛋吧</p>
    `}`;

  // 商店跳转 + 放入孵化器（委托绑定一次：每秒重绘会替换节点）
  if (!root.__eggBound) {
    root.__eggBound = true;
    root.addEventListener("click", async (e) => {
      if (e.target.closest("[data-eggshop]")) { root.dispatchEvent(new CustomEvent("page-goto", { detail: "shop" })); return; }
      const buySlot = e.target.closest("#egg-buy-slot");
      if (buySlot) {
        const fresh = loadSave() || save;
        const r = eggBuySlot(fresh);
        if (!r.ok) return toast(r.error);
        toast(`已解锁第 ${r.unlocked} 个孵蛋槽位（-${r.price} 币）`);
        renderEgg(root);
        return;
      }
      const adSlot = e.target.closest("#egg-ad-slot");
      if (adSlot) {
        adSlot.disabled = true;
        adSlot.textContent = "播放中…";
        const ad = await watchRewardedAd("egg_slot");
        if (!ad.ok) {
          adSlot.disabled = false;
          adSlot.textContent = "看广告送 1 个槽位";
          return toast(ad.message || "广告暂不可用");
        }
        const fresh = loadSave() || save;
        const r = eggAdSlot(fresh);
        if (!r.ok) return toast(r.error);
        toast(`已解锁第 ${r.unlocked} 个孵蛋槽位`);
        renderEgg(root);
        return;
      }
      const st = e.target.closest("[data-start]");
      if (st && !st.disabled) {
        const fresh = loadSave() || save;
        const r = eggStart(fresh, Number(st.dataset.start));
        if (!r.ok) return toast(r.error);
        toast("已放入孵化器，开始计时");
        renderEgg(root);
        return;
      }
      const hatch = e.target.closest("[data-hatch]");
      if (hatch && !hatch.disabled) {
        const fresh = loadSave() || save;
        const r = eggHatch(fresh, Number(hatch.dataset.hatch));
        if (!r.ok) return toast(r.error === "还没孵好" ? `还没孵好（剩 ${fmtMs(r.leftMs)}）` : "无法开启：" + r.error);
        const legend = !!r.legend;
        const rarity = rarityOf(r.dex);
        const title = r.recruited
          ? legend ? `传说降临 · ${monName(r.dex)}` : `恭喜！${monName(r.dex)} 加入了${r.placed === "box" ? "仓库" : "队伍"}`
          : legend ? `传说再临 · ${monName(r.dex)}` : `撞车 · ${monName(r.dex)} 已折算`;
        const sub = r.recruited
          ? legend
            ? `传说精灵加入了${r.placed === "box" ? "仓库" : "队伍"} · 图鉴${r.first ? "首次点亮" : "记录 +1"}`
            : `Lv.${r.level} · ${rarity} · 图鉴` + (r.first ? " · 首次点亮" : " · 记录 +1")
          : `${rarity} · 已拥有该精灵 · 转化为篮球币 +${r.coin}`;
        playHatch({ dex: r.dex, title, sub, dup: !r.recruited, legend }, () => renderEgg(root));
        return;
      }
      const hi = e.target.closest("[data-hatchitem]");
      if (hi && !hi.disabled) {
        const fresh = loadSave() || save;
        const r = eggItemSpeedUp(fresh, Number(hi.dataset.hatchitem));
        if (!r.ok) return toast(r.error);
        toast(r.leftMs <= 0 ? "加速完成，可以孵化了！" : "已用加速券缩短一半时间");
        renderEgg(root);
        return;
      }
      const sp = e.target.closest("[data-adspeed]");
      if (sp && !sp.disabled) {
        sp.disabled = true;
        sp.textContent = "播放中…";
        const ad = await watchRewardedAd("egg_speed");
        if (!ad.ok) {
          sp.disabled = false;
          sp.textContent = "看广告 -4 小时";
          return toast(ad.message || "广告暂不可用");
        }
        const fresh = loadSave() || save;
        const r = eggSpeedUp(fresh, Number(sp.dataset.adspeed));
        if (!r.ok) return toast(r.error);
        toast(r.leftMs <= 0 ? "加速完成，可以孵化了！" : "已加速 4 小时");
        renderEgg(root);
        return;
      }
      const inst = e.target.closest("[data-adinstant]");
      if (inst && !inst.disabled) {
        inst.disabled = true;
        inst.textContent = "播放中…";
        const ad = await watchRewardedAd("egg_instant");
        if (!ad.ok) {
          inst.disabled = false;
          inst.textContent = "看广告立即孵出";
          return toast(ad.message || "广告暂不可用");
        }
        if (!adUse("egg_instant", AD_EGG_INSTANT_MAX)) return toast("今日立即孵化次数已用完");
        const fresh = loadSave() || save;
        const r = eggAdInstant(fresh, Number(inst.dataset.adinstant));
        if (!r.ok) return toast(r.error);
        toast("广告奖励：这颗蛋可以立即孵化了");
        renderEgg(root);
      }
    });
  }

  if (data.slots.some((e) => e && e.leftMs > 0)) {
    root.__eggTimer = setInterval(() => {
      if (!root.isConnected) { clearInterval(root.__eggTimer); root.__eggTimer = null; return; }
      const now = Date.now();
      let refresh = false;
      root.querySelectorAll("[data-egg-index]").forEach((node) => {
        const end = Number(node.dataset.eggEnd) || 0;
        const total = Number(node.dataset.eggTotal) || 1;
        const left = Math.max(0, end - now);
        if (left <= 0) { refresh = true; return; }
        const leftEl = node.querySelector("[data-egg-left]");
        if (leftEl) leftEl.textContent = fmtMs(left);
        const bar = node.querySelector("[data-egg-bar]");
        if (bar) bar.style.width = `${Math.max(0, Math.min(100, Math.round((1 - left / total) * 100)))}%`;
      });
      // 只在有蛋刚孵好时整页刷新一次；其余时间只改倒计时文本，避免每秒重建 DOM
      if (refresh) renderEgg(root);
    }, 1000);
  }
}









