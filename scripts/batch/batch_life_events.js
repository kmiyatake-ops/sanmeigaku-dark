// ポジティブ・キャリアイベント年 × 算命学スコア分析
// life_events_dataset.json + couples_dataset.json + celebrity_illness_data_merged.json を分析
const fs = require("fs");
const { loadApp } = require("../../sandbox_env");
const e = loadApp(
  "stems", "elements", "yinYang",
  "getYearPillar", "getMonthPillar", "getDayPillar", "getZoukan", "getDaysSinceSetsuiri",
  "getTenchusatsu", "getTaiun", "getMainStar", "getEnergyStar", "countElements",
  "analyzeTopology", "analyzeBranchTopology", "isTenchusatsuYear", "gogyoRelation",
  "buildFortuneCurve", "getBalanceType", "analyzeHealthRisk",
  "calcCompatibility");

// buildFortuneCurve内部のscorePillarと同じロジックで大運期間スコアを算出
function taiunPeriodScore(per, day, pillars, dayEl, tc) {
  const star = e.getMainStar(day.stem, per.stem);
  const eStar = e.getEnergyStar(day.stem, per.branch);
  const rel = e.gogyoRelation[dayEl][e.elements[e.stems.indexOf(per.stem)]];
  const isTenchu = e.isTenchusatsuYear(per.branch, tc);
  const topo = e.analyzeBranchTopology(per.branch, pillars, per.stem);
  let s = 50;
  if (["貫索星", "石門星", "禄存星", "司禄星", "牽牛星", "玉堂星"].includes(star)) s += 10;
  if (["調舒星", "龍高星", "車騎星"].includes(star)) s -= 8;
  if (rel === "相生") s += 8; else if (rel === "比和") s += 3; else if (rel === "相剋") s -= 8; else if (rel === "反剋") s -= 5;
  if (["天貴星", "天南星", "天禄星", "天将星", "天堂星"].includes(eStar.name)) s += 5;
  if (["天報星", "天胡星", "天極星", "天馳星"].includes(eStar.name)) s -= 5;
  if (isTenchu) s -= 10;
  s += topo.filter(r => r.group === "合法").length * 4 - topo.filter(r => r.group === "散法").length * 4;
  return Math.max(10, Math.min(95, s));
}

const TYPE_JP = { breakthrough: "成功/ブレイク", marriage: "結婚", retire: "引退/独立/移籍", childbirth: "出産" };
const MIN_AGE = { breakthrough: 14, marriage: 16, retire: 15, childbirth: 15, illness: 0, death: 10 };

function computePillars(birthDate) {
  const [y, mo, d] = birthDate.split("-").map(Number);
  if (!y || !mo || !d) return null;
  const date = new Date(y, mo - 1, d);
  const year = e.getYearPillar(date);
  const month = e.getMonthPillar(date, e.stems.indexOf(year.stem));
  const day = e.getDayPillar(date);
  return { date, y, year, month, day, pillars: { year, month, day } };
}

function computeCurve(p, gender) {
  const tc = e.getTenchusatsu(p.day.index);
  const taiun = e.getTaiun(p.date, p.month, e.stems.indexOf(p.year.stem), gender || "male");
  const curve = e.buildFortuneCurve(p.day, p.pillars, taiun, tc, p.y, 0);
  const mean = curve.reduce((s, x) => s + x.score, 0) / curve.length;
  const taiunByAge = {};
  (taiun.periods || []).forEach((per) => { for (let a = per.age; a <= per.ageTo; a++) taiunByAge[a] = per; });
  return { tc, taiun, curve, mean, taiunByAge };
}

const avg = a => a.length ? (a.reduce((s, v) => s + v, 0) / a.length).toFixed(1) : "—";

// === 1) イベント年スコア ===
const lifeData = JSON.parse(fs.readFileSync("data/life_events_dataset.json", "utf-8"));
const stats = {};
const rows = [];
let baseSum = 0, baseN = 0, baseTenchu = 0;
for (const r of lifeData) {
  const p = computePillars(r.birth_date);
  if (!p || !r.gender) continue;
  const { curve, mean } = computeCurve(p, r.gender);
  for (let a = 15; a <= 60 && a < curve.length; a++) {
    baseSum += curve[a].score; baseN++;
    if (curve[a].isTenchu) baseTenchu++;
  }
  for (const ev of r.events || []) {
    if (!ev.year) continue;
    const age = ev.year - p.y;
    if (age < (MIN_AGE[ev.type] ?? 10) || age >= curve.length) continue;
    const pt = curve[age];
    const t = ev.type;
    stats[t] = stats[t] || { scores: [], rels: [], tenchu: 0 };
    stats[t].scores.push(pt.score);
    stats[t].rels.push(pt.score - mean);
    if (pt.isTenchu) stats[t].tenchu++;
    rows.push([r.name, TYPE_JP[t] || t, ev.year, age, pt.score, pt.isTenchu ? "天中殺" : "", (pt.score - mean).toFixed(1)].join("\t"));
  }
}
fs.writeFileSync("data/life_events_scores.tsv", "氏名\tイベント\t年\t年齢\tスコア\t天中殺\t生涯平均差\n" + rows.join("\n"), "utf-8");

const baseScore = baseN ? baseSum / baseN : 50;
const baseTenchuRate = baseN ? baseTenchu / baseN * 100 : 16.7;
console.log(`=== イベント年の運気スコア（基準: ${baseScore.toFixed(1)}点 / 天中殺年率${baseTenchuRate.toFixed(1)}%） ===`);
for (const [t, s] of Object.entries(stats)) {
  console.log(`${TYPE_JP[t]}: n=${s.scores.length}, 平均${avg(s.scores)}点, 生涯平均差${avg(s.rels)}, 天中殺年率${(s.tenchu / s.scores.length * 100).toFixed(1)}%`);
}

// === 2) 病気発症年 ===
try {
  const ill = JSON.parse(fs.readFileSync("data/celebrity_illness_data_merged.json", "utf-8"));
  const illStats = { scores: [], rels: [], tenchu: 0 };
  for (const r of ill) {
    if (!r.birth_date || !r.onset_year) continue;
    const p = computePillars(r.birth_date);
    if (!p) continue;
    const { curve, mean } = computeCurve(p, r.gender);
    const age = r.onset_year - p.y;
    if (age < 0 || age >= curve.length) continue;
    const pt = curve[age];
    illStats.scores.push(pt.score);
    illStats.rels.push(pt.score - mean);
    if (pt.isTenchu) illStats.tenchu++;
  }
  console.log(`病気発症: n=${illStats.scores.length}, 平均${avg(illStats.scores)}点, 生涯平均差${avg(illStats.rels)}, 天中殺年率${(illStats.tenchu / illStats.scores.length * 100).toFixed(1)}%`);
} catch (err) { console.log("illness skip:", err.message); }

// === 3) 死亡年 × 大運低迷期 ===
try {
  const mis = JSON.parse(fs.readFileSync("data/misfortune_dataset.json", "utf-8"));
  let n = 0, lowTaiun = 0, expSum = 0, scores = [];
  for (const r of mis) {
    const death = (r.events || []).find(ev => ev.type === "suicide" && ev.month);
    if (!death || !r.birth_date) continue;
    const p = computePillars(r.birth_date);
    if (!p) continue;
    const { curve } = computeCurve(p, r.gender);
    const age = death.year - p.y;
    if (age < 0 || age >= curve.length) continue;
    n++;
    scores.push(curve[age].score);
    // 大運期間を実スコアでランク付けし、下位30%期間に該当するか
    const dayEl = e.elements[e.stems.indexOf(p.day.stem)];
    const tc = e.getTenchusatsu(p.day.index);
    const taiun = e.getTaiun(p.date, p.month, e.stems.indexOf(p.year.stem), r.gender || "male");
    const perScores = (taiun.periods || []).map(per => ({ per, s: taiunPeriodScore(per, p.day, p.pillars, dayEl, tc) }));
    const sorted = [...perScores].sort((a, b) => a.s - b.s);
    const cutoff = Math.ceil(sorted.length * 0.3);
    const lowPeriods = new Set(sorted.slice(0, cutoff).map(x => x.per));
    const cur = (taiun.periods || []).find(per => age >= per.age && age <= per.ageTo);
    if (cur && lowPeriods.has(cur)) lowTaiun++;
    // 基準値: その人の15-70歳のうち下位30%期間が占める割合（一様分布ならこの率で起きるはず）
    let span = 0, lowSpan = 0;
    for (let a = 15; a <= 70; a++) {
      const per = (taiun.periods || []).find(pp => a >= pp.age && a <= pp.ageTo);
      if (per) { span++; if (lowPeriods.has(per)) lowSpan++; }
    }
    if (span) expSum += lowSpan / span;
  }
  console.log(`自殺年: n=${n}, 運気平均${avg(scores)}点, 大運下位30%期間の割合=${n ? (lowTaiun / n * 100).toFixed(1) : "—"}% (基準期待値${n ? (expSum / n * 100).toFixed(1) : "—"}%)`);
} catch (err) { console.log("death skip:", err.message); }

// === 4) 夫婦ペア相性スコア ===
// 共通結婚年が取れるペアのみ使用（片側年は誤抽出が多く離婚判定が不安定なため）
try {
  const couples = JSON.parse(fs.readFileSync("data/couples_dataset.json", "utf-8"));
  const memberInfo = JSON.parse(fs.readFileSync("data/member_info.json", "utf-8"));
  const comp = { divorced: [], married: [] };
  const compAll = { divorced: [], married: [] };
  const cRows = [];
  let reliable = 0;
  for (const c of couples) {
    if (!c.a_birth || !c.b_birth || !c.a_gender || !c.b_gender || typeof e.calcCompatibility !== "function") continue;
    const ia = memberInfo[c.a] || {}, ib = memberInfo[c.b] || {};
    const common = (ia.marriage_years || []).filter(y => (ib.marriage_years || []).includes(y));
    const isReliable = common.length > 0;
    const [ay, am, ad] = c.a_birth.split("-").map(Number);
    const [by, bm, bd] = c.b_birth.split("-").map(Number);
    try {
      const res = e.calcCompatibility(
        { name: c.a, birthYear: ay, birthMonth: am, birthDay: ad, gender: c.a_gender },
        { name: c.b, birthYear: by, birthMonth: bm, birthDay: bd, gender: c.b_gender });
      if (res && res.score == null) continue;
      (c.divorced ? compAll.divorced : compAll.married).push(res);
      if (isReliable) {
        reliable++;
        (c.divorced ? comp.divorced : comp.married).push(res);
        cRows.push([c.a, c.b, c.divorced ? "離婚" : "継続", c.marriage_year || "", res.score, res.loveScore, res.sexScore, res.marriageScore, res.affairRisk, res.divorceRisk].join("\t"));
      }
    } catch (_) {}
  }
  fs.writeFileSync("data/couples_scores.tsv", "A\tB\t結果\t結婚年\t総合\t恋愛\t性\t結婚\t不倫リスク\t離婚リスク\n" + cRows.join("\n"), "utf-8");
  console.log(`=== 夫婦相性スコア（信頼ペア: 離婚n=${comp.divorced.length} / 継続n=${comp.married.length}） ===`);
  for (const key of ["score", "loveScore", "sexScore", "marriageScore", "affairRisk", "divorceRisk"]) {
    const dv = comp.divorced.map(r => r[key]).filter(v => v != null);
    const mv = comp.married.map(r => r[key]).filter(v => v != null);
    const diff = dv.length && mv.length ? (parseFloat(avg(dv)) - parseFloat(avg(mv))).toFixed(1) : "—";
    console.log(`${key}: 離婚ペア平均${avg(dv)} / 継続ペア平均${avg(mv)} (差${diff})`);
  }
  console.log(`[参考・全ペア] 離婚n=${compAll.divorced.length} 平均${avg(compAll.divorced.map(r => r.score))} / 継続n=${compAll.married.length} 平均${avg(compAll.married.map(r => r.score))}`);
} catch (err) { console.log("couples skip:", err.message); }
