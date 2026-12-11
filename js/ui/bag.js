/**
 * ui/bag.js —— 背包页（pokedunk-v2）：物品格子 + 物品详情页
 * 格子展示持有物品（树果/精灵蛋），点击格子 → 进入物品详情页（大图+描述+数量）。
 * 使用入口不在背包：树果投喂走精灵详情页（detail.js），孵蛋走孵蛋页。
 */
import { getPokemon, xpToNext } from "../../engine/readable/play-core.js?v=816";
import { FREE_POINTS_PER_LEVEL } from "../../engine/growth.js?v=816";
import { writeSave } from "../storage.js?v=816";
import { trainHeadroom } from "../systems/build.js?v=816";
import { ICON } from "./icons.js?v=816";
import { starCapOf } from "../systems/stars.js?v=816";
import { EVO_ITEMS } from "../systems/evo-items.js?v=816";

const BERRY_XP = 50;

/** 空背包插画 */
const EMPTY_BAG_SVG = `<svg viewBox="0 0 120 120" class="empty-svg" aria-hidden="true">
  <circle cx="60" cy="62" r="42" fill="rgba(245,197,66,.06)" stroke="rgba(245,197,66,.22)" stroke-width="1.5" stroke-dasharray="4 5"/>
  <path d="M38 48h44l7 40a8 8 0 0 1-8 9H39a8 8 0 0 1-8-9z" fill="#24447e" stroke="#6f8fc8" stroke-width="2"/>
  <path d="M46 48v-6a14 14 0 0 1 28 0v6" fill="none" stroke="#6f8fc8" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M47 68h26" stroke="#f5c542" stroke-width="3" stroke-linecap="round"/>
  <circle cx="60" cy="80" r="4" fill="#f5c542"/>
  <path d="M92 32l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f5c542" opacity=".8"/>
  <path d="M28 30l1.4 3.6L33 35l-3.6 1.4L28 40l-1.4-3.6L23 35l3.6-1.4z" fill="#9db0d8" opacity=".7"/>
</svg>`;

/** 投喂单个个体（与 settle.js grantXp 同款升级循环+进化判定） */
function grantXp(save, monId, mon, amount) {
  const events = [];
  const cap = starCapOf(mon);
  mon.xp += amount;
  while (mon.xp >= xpToNext(mon.level)) {
    if (mon.level >= cap) {
      mon.xp = Math.min(mon.xp, Math.max(0, xpToNext(mon.level) - 1));
      break;
    }
    mon.xp -= xpToNext(mon.level);
    mon.level++;
    mon.train ||= { points: 0, stats: {}, bank: 0, free: 0, freeEarned: 0, paid: 0, adEarned: 0 };
    const unspent = (mon.train.free || 0) + (mon.train.bank || 0);
    const award = Math.min(FREE_POINTS_PER_LEVEL, Math.max(0, trainHeadroom(mon) - unspent));
    mon.train.free = (mon.train.free || 0) + award;
    mon.train.freeEarned = (mon.train.freeEarned || 0) + award;
    events.push(award > 0
      ? `${getPokemon(mon.dex).name} 升到 Lv.${mon.level}（自由训练点 +${award}）`
      : `${getPokemon(mon.dex).name} 升到 Lv.${mon.level}（能力接近上限，未发自由点）`);
    // 进化改为玩家在详情页手动触发
  }
  return events;
}

/* —— 物品定义 —— */
const trainCount = (save, id) => save.bag?.items?.[id] || 0;
const EVO_BAG_ITEMS = Object.fromEntries(Object.entries(EVO_ITEMS).map(([id, it]) => [id, {
  icon: ICON[id] || ICON.stone,
  name: it.name,
  desc: `${it.desc} 在精灵详情页点击对应进化按钮时自动消耗。`,
  count: (save) => trainCount(save, id),
}]));
const ITEMS = {
  power: {
    icon: ICON.potionPower,
    name: "力量药剂",
    desc: "投喂给一只精灵，终结 +1（单只最多 4 次，道具加成共 20 点）。使用入口：精灵详情页的「道具」栏。战斗胜利掉落。",
    count: (save) => trainCount(save, "power"),
  },
  speed: {
    icon: ICON.potionSpeed,
    name: "速度药剂",
    desc: "投喂给一只精灵，速度 +1（单只最多 4 次）。使用入口：精灵详情页的「道具」栏。战斗胜利掉落。",
    count: (save) => trainCount(save, "speed"),
  },
  skill: {
    icon: ICON.potionSkill,
    name: "技巧药剂",
    desc: "投喂给一只精灵，投篮 +1（单只最多 4 次）。使用入口：精灵详情页的「道具」栏。战斗胜利掉落。",
    count: (save) => trainCount(save, "skill"),
  },
  guard: {
    icon: ICON.potionGuard,
    name: "防守药剂",
    desc: "投喂给一只精灵，防守 +1（单只最多 4 次）。使用入口：精灵详情页的「道具」栏。战斗胜利掉落。",
    count: (save) => trainCount(save, "guard"),
  },
  board: {
    icon: ICON.potionBoard,
    name: "篮板药剂",
    desc: "投喂给一只精灵，篮板 +1（单只最多 4 次）。使用入口：精灵详情页的「道具」栏。战斗胜利掉落。",
    count: (save) => trainCount(save, "board"),
  },
  hatch: {
    icon: ICON.ticket,
    name: "孵蛋加速券",
    desc: "在孵蛋页对一颗孵化中的蛋使用，立刻减少剩余时间的一半（至少 1 分钟）。战斗胜利掉落。",
    count: (save) => trainCount(save, "hatch"),
  },
  star_kanto: {
    icon: ICON.star, name: "关都星屑",
    desc: "关都地区路线宝箱与冠军掉落，用于 1★→2★；在精灵详情页点击升星时消耗。",
    count: (save) => trainCount(save, "star_kanto"),
  },
  star_johto: {
    icon: ICON.star, name: "城都星辉",
    desc: "城都地区路线宝箱与冠军掉落，用于 2★→3★；在精灵详情页点击升星时消耗。",
    count: (save) => trainCount(save, "star_johto"),
  },
  star_hoenn: {
    icon: ICON.star, name: "丰缘星钻",
    desc: "丰缘地区掉落，用于 3★→4★。",
    count: (save) => trainCount(save, "star_hoenn"),
  },
  star_sinnoh: {
    icon: ICON.star, name: "神奥星核",
    desc: "神奥地区掉落，用于 4★→5★。",
    count: (save) => trainCount(save, "star_sinnoh"),
  },
  star_unova: {
    icon: ICON.star, name: "合众星耀",
    desc: "合众地区掉落，用于 5★→6★。",
    count: (save) => trainCount(save, "star_unova"),
  },
  pokeBall: {
    icon: ICON.pokeball,
    name: "精灵球",
    desc: "在道馆路线野生战胜利后使用，收服该野生宝可梦。商店可购买；新手赠送 5 个。",
    count: (save) => save.bag?.pokeBall || 0,
  },
  berry: {
    icon: ICON.berry,
    name: "普通树果",
    desc: "投喂给一只精灵，立刻获得 50 XP。使用入口：精灵详情页的「投喂」按钮。",
    count: (save) => save.bag.berryNormal || 0,
  },
  berryPremium: {
    icon: ICON.berryPremium,
    name: "高级树果",
    desc: "投喂给一只精灵，立刻获得 800 XP。使用入口：精灵详情页的「投喂」按钮。",
    count: (save) => save.bag.berryPremium || 0,
  },
  egg: {
    icon: ICON.egg,
    name: "精灵蛋",
    desc: "购买后进入待孵栏，由你在孵蛋页放入孵化器；倒计时结束后孵出随机精灵（同种唯一与撞车折币同商店）。",
    count: (save) => (save.eggs.stock || []).length,
  },
  ...EVO_BAG_ITEMS,
};

export function renderBag(page, save) {
  // 只展示背包里实际持有的物品
  const owned = Object.entries(ITEMS).filter(([, it]) => it.count(save) > 0);
  const total = owned.reduce((a, [, it]) => a + it.count(save), 0);
  page.innerHTML = `
    <div class="page-head"><button class="back" data-back>‹</button><h2>背包</h2></div>
    <p class="page-sub">结缘获得的消耗品 · 点击物品查看详情（投喂入口在精灵详情页）</p>
    ${total ? `<div class="bag-grid">
      ${owned.map(([key, it]) => {
        const n = it.count(save);
        return `<button class="bag-item pk-panel" data-item="${key}">
          <span class="bi-icon">${it.icon}</span>
          <b class="bi-name">${it.name}</b>
          <small class="bi-note">点击查看</small>
          <span class="bi-count">×${n}</span>
        </button>`;
      }).join("")}
    </div>` : `<div class="empty-art">
      ${EMPTY_BAG_SVG}
      <b class="empty-title">背包空空如也</b>
      <p class="empty-sub">去商店买颗树果，或孵一颗蛋迎接新伙伴</p>
      <button class="pk-btn-gold empty-cta" data-go-shop>去每日商店</button>
    </div>`}`;

  // 只绑定一次：物品详情返回会重渲染背包，重复绑定会让一次点击执行多次
  if (!page.__bagBound) {
    page.__bagBound = true;
    page.addEventListener("click", (e) => {
      if (e.target.closest("[data-back]")) { page.dispatchEvent(new CustomEvent("bag-back")); return; }
      if (e.target.closest("[data-go-shop]")) { page.dispatchEvent(new CustomEvent("page-goto", { detail: "shop" })); return; }
      if (e.target.closest("[data-itemback]")) { renderBag(page, save); return; }
      const item = e.target.closest("[data-item]");
      if (item) renderItemDetail(page, save, item.dataset.item);
    });
  }
}

/** 物品详情页（替换 sub-page 内容，返回回背包格） */
function renderItemDetail(page, save, key) {
  const it = ITEMS[key];
  if (!it) return;
  const n = it.count(save);
  page.innerHTML = `
    <div class="page-head"><button class="back" data-itemback>‹</button><h2>${it.name}</h2><span class="count">×${n}</span></div>
    <p class="page-sub">物品详情</p>
    <div class="item-detail pk-panel">
      <span class="id-icon">${it.icon}</span>
      <b class="id-count">持有数量：×${n}</b>
      <p class="id-desc">${it.desc}</p>
    </div>`;
}








