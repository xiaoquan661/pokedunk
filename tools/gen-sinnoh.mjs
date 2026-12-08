// 生成神奥（387-493）缺失精灵数据：engine/data/sinnoh.js + dex 行
import fs from "node:fs";

const ROOT = "C:/11.4/pokedunk-v2";
const PK = "C:/pokecatch/pokecatch-recovered/data";
const pokedex = JSON.parse(fs.readFileSync(`${PK}/pokedex.json`, "utf8"));
const locales = JSON.parse(fs.readFileSync(`${PK}/locales.json`, "utf8")).I18N_DATA?.["zh-Hans"]?.pokemon || {};
const evoRaw = JSON.parse(fs.readFileSync(`${PK}/evolutions.json`, "utf8"));
const dexData = fs.readFileSync(`${ROOT}/js/dex-data.js`, "utf8");
const oldRows = [...dexData.matchAll(/\[(\d+),"([^"]+)","(控卫|分卫|小前|大前|中锋)","(\d+)"\]/g)]
  .map((m) => ({ dex: +m[1], name: m[2], pos: m[3], ovr: +m[4] }));

const POS_ZH = { PG: "控卫", SG: "分卫", SF: "小前", PF: "大前", C: "中锋" };
const W = {
  PG: { spd: .2, sht: .2, pas: .2, hnd: .2, def: .1, ins: .1 },
  SG: { sht: .3, spd: .15, hnd: .15, ins: .15, def: .15, pas: .1 },
  SF: { sht: .2, ins: .2, def: .2, spd: .15, reb: .1, blk: .1, pas: .05 },
  PF: { ins: .25, reb: .2, blk: .15, def: .15, sht: .1, spd: .1, pas: .05 },
  C: { ins: .2, reb: .25, blk: .25, def: .1, pas: .1, sht: .05, spd: .05 },
};
const calcOVR = (pos, s) => {
  let sum = 0;
  for (const [k, w] of Object.entries(W[pos])) sum += s[k] * w;
  return Math.max(25, Math.min(99, Math.round((sum - 60) * 1.25 + 58)));
};
const typeMap = { normal: "Normal", fire: "Fire", water: "Water", electric: "Electric", grass: "Grass", ice: "Ice", fighting: "Fighting", poison: "Poison", ground: "Ground", flying: "Flying", psychic: "Psychic", bug: "Bug", rock: "Rock", ghost: "Ghost", dragon: "Dragon", dark: "Dark", steel: "Steel", fairy: "Fairy" };
const clamp = (v) => Math.max(25, Math.min(99, Math.round(v)));

function attrs(b) {
  return {
    spd: clamp(27.05 + 0.552 * b.spe),
    sht: clamp(39.61 + 0.33 * b.spa + 0.06 * b.spe),
    ins: clamp(32.68 + 0.10 * b.hp + 0.38 * b.atk),
    pas: clamp(32.39 + 0.13 * b.spa + 0.22 * b.spd + 0.09 * b.spe),
    def: clamp(40.45 + 0.08 * b.atk + 0.19 * b.def + 0.15 * b.spe),
    blk: clamp(11.81 + 0.12 * b.hp + 0.04 * b.atk + 0.34 * b.def + 0.04 * b.spa + 0.10 * b.spd + 0.04 * b.spe),
    reb: clamp(22.33 + 0.33 * b.hp + 0.12 * b.atk + 0.13 * b.def),
    hnd: clamp(32.66 + 0.09 * b.spa + 0.09 * b.spd + 0.27 * b.spe),
  };
}

function pickPos(h, s) {
  const order = h >= 1.8 ? ["PF", "C", "SF"] : h <= 0.9 ? ["PG", "SG", "SF"] : ["SF", "SG", "PG", "PF", "C"];
  let best = order[0], bv = -1;
  for (const p of order) {
    const v = calcOVR(p, s);
    if (v > bv) { bv = v; best = p; }
  }
  return best;
}

const existing = new Map(oldRows.map((r) => [r.dex, r]));
const byDex = new Map(pokedex.map((p) => [p.id, p]));
const missing = [];
for (let dex = 387; dex <= 493; dex++) {
  if (existing.has(dex)) continue;
  const p = byDex.get(dex);
  if (!p) { console.error("missing pokedex", dex); continue; }
  const s = attrs(p.stats);
  const pos = pickPos(p.height, s);
  missing.push({
    dex,
    name: locales[String(dex)]?.[0] || p.name,
    types: p.types.map((t) => typeMap[t] || "Normal"),
    pos,
    st: [s.spd, s.sht, s.ins, s.pas, s.def, s.blk, s.reb, s.hnd],
    ovr: calcOVR(pos, s),
    h: p.height,
    w: p.weight,
  });
}

const baseLines = missing.map((m) =>
  `  [${m.dex}, ${JSON.stringify(m.name)}, ${JSON.stringify(m.types).replace(/","/g, '", "')}, "${m.pos}", ${m.st.join(", ")}],`
).join("\n");
const hwLines = missing.map((m) => `  ${m.dex}: [${m.h}, ${m.w}],`).join("\n");

// 进化边：387-493 全部边 + 旧世代指向神奥的跨世代边
const allDex = new Set([...oldRows.map((r) => r.dex), ...missing.map((m) => m.dex)]);
const evoLines = [];
for (let dex = 1; dex <= 493; dex++) {
  if (dex < 387 && !existing.has(dex)) continue;
  const list = evoRaw[String(dex)];
  if (!Array.isArray(list)) continue;
  const to = list.map((e) => Number(e.to)).filter((d) => allDex.has(d));
  if (!to.length) continue;
  if (dex >= 387) {
    evoLines.push(`  ${dex}: { level: 2, to: [${to.join(", ")}] },`);
    continue;
  }
  const cross = to.filter((d) => d >= 387 && d <= 493);
  if (cross.length) evoLines.push(`  ${dex}: { level: 2, to: [${cross.join(", ")}] },`);
}

const out = `/**
 * 神奥补充表（${new Date().toISOString().slice(0, 10)}）——387-493 中原本缺失的 ${missing.length} 只。
 * 八维由 pokecatch 基础种族值按现有 BASE_ROSTER 拟合公式生成；位置按身高+OVR 规则分配。
 * 已存在于旧表/明星表的 15 只不在此表。
 */
export const SINNOH_BASE = [
${baseLines}
];

export const SINNOH_HW = {
${hwLines}
};

export const SINNOH_EVOS = {
${evoLines.join("\n")}
};
`;
fs.writeFileSync(`${ROOT}/engine/data/sinnoh.js`, out);
fs.writeFileSync(`${ROOT}/_sinnoh_dex_rows.txt`, missing.map((m) => `[${m.dex},${JSON.stringify(`${m.name}#${m.dex}`)},${JSON.stringify(POS_ZH[m.pos])},"${m.ovr}"]`).join(","));

const dist = {};
for (const m of missing) dist[m.pos] = (dist[m.pos] || 0) + 1;
console.log(JSON.stringify({ count: missing.length, dist, evo: evoLines.length, ovr: [Math.min(...missing.map((m) => m.ovr)), Math.max(...missing.map((m) => m.ovr))] }));
console.log(missing.slice(0, 8).map((m) => `${m.dex} ${m.name} ${m.pos} ${m.ovr}`).join(" | "));
