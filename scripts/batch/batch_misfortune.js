// 芸能人不幸時期データ × 算命学スコア分析
// misfortune_dataset.json を読み、各イベント発生年の運気スコアを算出
const fs = require("fs");
const { loadApp } = require("../../sandbox_env");
const e = loadApp(
  "stems", "elements", "yinYang",
  "getYearPillar", "getMonthPillar", "getDayPillar", "getZoukan", "getDaysSinceSetsuiri",
  "getTenchusatsu", "getTaiun", "getMainStar", "getEnergyStar", "countElements",
  "analyzeTopology", "buildFortuneCurve", "getBalanceType");

const dataset = JSON.parse(fs.readFileSync("data/misfortune_dataset.json", "utf-8"));
const TYPE_JP = { affair:"不倫", scandal:"スキャンダル", divorce:"離婚", suicide:"自殺" };
const SCANDAL_SUBTYPES = [
  ["drug",      /大麻|覚醒剤|覚せい剤|コカイン|MDMA|麻薬|薬物|向精神薬|危険ドラッグ|シンナー/, "薬物"],
  ["sexual",    /淫行|わいせつ|強姦|強制性交|性的暴行|セクハラ|不同意性交|未成年.{0,6}(飲酒|性)|買春/, "性犯罪・性不祥事"],
  ["traffic",   /ひき逃げ|飲酒運転|酒気帯び|無免許|当て逃げ|交通事故|道路交通法/, "交通違反"],
  ["economic",  /脱税|詐欺|横領|闇営業|背任|粉飾|インサイダー|反社|暴力団/, "経済・反社"],
  ["violence",  /暴行|傷害|痴漢|盗撮|脅迫|恐喝|パワハラ/, "暴力・ハラスメント"],
  ["other",     /./, "その他不祥事"],
];
function scandalSubtype(ev) {
  if (ev.subtype) return ev.subtype;
  const ctx = ev.context || "";
  for (const [key, re] of SCANDAL_SUBTYPES) if (re.test(ctx)) return key;
  return "other";
}
const SUB_JP = Object.assign(Object.fromEntries(SCANDAL_SUBTYPES.map(([k,,jp])=>[k,jp])), { minor_crime: "軽犯罪・未成年" });

const rows = [];
const stats = {}; // type -> {scores:[], tenchu:0, n:0, relDips:[]}
const ctrlScores = [];
let skipped = 0;

for (const r of dataset) {
  if (!r.birth_date) { skipped++; continue; }
  const [y, mo, d] = r.birth_date.split("-").map(Number);
  if (!y || !mo || !d) { skipped++; continue; }
  const date = new Date(y, mo - 1, d);
  const year = e.getYearPillar(date);
  const month = e.getMonthPillar(date, e.stems.indexOf(year.stem));
  const day = e.getDayPillar(date);
  const pillars = { year, month, day };
  const counts = e.countElements([year, month, day]);
  const tc = e.getTenchusatsu(day.index);
  const gender = r.gender || "male";
  const taiun = e.getTaiun(date, month, e.stems.indexOf(year.stem), gender);
  const curve = e.buildFortuneCurve(day, pillars, taiun, tc, y, 0);
  const meanScore = curve.reduce((s, p) => s + p.score, 0) / curve.length;

  // コントロール(イベントなし)は生涯分布の基準として別途カウント
  if (!r.events || r.events.length === 0) {
    for (let age = 15; age <= Math.min(60, curve.length - 1); age++) ctrlScores.push(curve[age].score);
    continue;
  }
  for (const ev of r.events || []) {
    if (!ev.year) continue;
    const age = ev.year - y;
    if (age < 0 || age >= curve.length) continue;
    // 家族イベント混入の除外（本人の年齢としてあり得ない範囲）
    const minAge = { affair: 15, divorce: 16, scandal: 12, suicide: 10 }[ev.type] ?? 10;
    if (age < minAge) continue;
    const pt = curve[age];
    const rel = pt.score - meanScore; // 生涯平均との差
    let t = ev.type;
    let label = TYPE_JP[t] || t;
    if (t === "scandal") {
      const sub = scandalSubtype(ev);
      t = "scandal:" + sub;
      label += "/" + SUB_JP[sub];
    }
    stats[t] = stats[t] || { scores: [], rels: [], tenchu: 0 };
    stats[t].scores.push(pt.score);
    stats[t].rels.push(rel);
    if (pt.isTenchu) stats[t].tenchu++;
    rows.push([r.name, r.birth_date, gender === "female" ? "女" : "男",
      label, ev.year, age + "歳",
      pt.score, pt.isTenchu ? "天中殺" : "", rel.toFixed(1),
      year.stem + year.branch, month.stem + month.branch, day.stem + day.branch, tc
    ].join("\t"));
  }
}

// イベント年齢帯だけのコントロール比較用：全員の同年代スコア
const allScores15_60 = [];
for (const r of dataset) {
  if (!r.birth_date) continue;
  const [y] = r.birth_date.split("-").map(Number);
  const date = new Date(y, 5, 1);
  const year = e.getYearPillar(date), month = e.getMonthPillar(date, e.stems.indexOf(year.stem)), day = e.getDayPillar(date);
  const taiun = e.getTaiun(date, month, e.stems.indexOf(year.stem), r.gender || "male");
  const curve = e.buildFortuneCurve(day, { year, month, day }, taiun, e.getTenchusatsu(day.index), y, 0);
  for (let a = 15; a <= 60 && a < curve.length; a++) allScores15_60.push(curve[a].score);
}

fs.writeFileSync("data/misfortune_events.tsv",
  "氏名\t生年月日\t性別\tイベント\t発生年\t年齢\t運気スコア\t天中殺\t生涯平均差\t年柱\t月柱\t日柱\t天中殺\n" + rows.join("\n"), "utf-8");

const avg = a => (a.reduce((s, v) => s + v, 0) / a.length).toFixed(1);
console.log(`skipped(no birth): ${skipped}`);
console.log(`\n=== イベント別 発生年運気スコア ===`);
console.log(`全体基準(15-60歳全期間): 平均${avg(allScores15_60)}点`);
for (const [t, s] of Object.entries(stats)) {
  const relAvg = avg(s.rels);
  const tenchuRate = (s.tenchu / s.scores.length * 100).toFixed(1);
  const name = t.startsWith("scandal:") ? "スキャンダル/" + SUB_JP[t.slice(8)] : (TYPE_JP[t] || t);
  console.log(`${name}: n=${s.scores.length}, 平均${avg(s.scores)}点, 生涯平均差${relAvg}, 天中殺年率${tenchuRate}%`);
}
console.log(`\n→ misfortune_events.tsv に詳細出力`);
