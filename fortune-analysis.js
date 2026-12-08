// 位相法・年運・月運/日運
// このファイルは app.js から分割。読み込み順序は index.html / sw.js / バッチスクリプトを参照。
// === 特殊位相法（大半会・律音・納音・天剋地冲）===
// 参考: https://sanmei-stock.com/category/basic/yin/topology/
const taishuPair = { 寅: "卯", 卯: "辰", 辰: "巳", 巳: "午", 午: "未", 未: "申", 申: "酉", 酉: "戌", 戌: "亥", 亥: "子", 子: "丑", 丑: "寅" };
const taichuPair = { 子: "午", 午: "子", 丑: "未", 未: "丑", 寅: "申", 申: "寅", 卯: "酉", 酉: "卯", 辰: "戌", 戌: "辰", 巳: "亥", 亥: "巳" };

function analyzeTokushuIso(pillars) {
  const results = [];
  const pairs = [
    { keys: ["year", "month"], label: "年柱×月柱" },
    { keys: ["year", "day"], label: "年柱×日柱" },
    { keys: ["month", "day"], label: "月柱×日柱" }
  ];
  pairs.forEach(pair => {
    const p1 = pillars[pair.keys[0]];
    const p2 = pillars[pair.keys[1]];
    const k1 = p1.stem + p1.branch;
    const k2 = p2.stem + p2.branch;
    if (k1 === k2) {
      results.push({ pair: pair.label, type: "律音", note: "上の文字も下の文字も全く同じ（同干支）。同じ性質が重なるため、結びつきが非常に強い関係です。" });
    }
    if (p1.stem === p2.stem && taichuPair[p1.branch] === p2.branch) {
      results.push({ pair: pair.label, type: "納音", note: "上の文字が同じで下の文字が正反対。「音が納まる」＝物事が一つにまとまる関係です。" });
    }
    if (p1.stem === p2.stem && taishuPair[p1.branch] === p2.branch) {
      results.push({ pair: pair.label, type: "大半会", note: "上の文字が同じで下の文字が隣り合う。隣り合うよりも強い結びつきがあります。" });
    }
    const s1El = elements[stems.indexOf(p1.stem)];
    const s2El = elements[stems.indexOf(p2.stem)];
    const stemRel = getGogyoRelation(s1El, s2El);
    const isYangSame = (stems.indexOf(p1.stem) % 2 === 0 && stems.indexOf(p2.stem) % 2 === 0) || (stems.indexOf(p1.stem) % 2 === 1 && stems.indexOf(p2.stem) % 2 === 1);
    if (isYangSame && (stemRel === "相剋(→)" || stemRel === "相剋(←)") && taichuPair[p1.branch] === p2.branch) {
      results.push({ pair: pair.label, type: "天剋地冲", note: "上の文字が同じタイプ同士でぶつかり合い、下の文字が正反対。信頼しづらい関係で、利害関係ベースの付き合いになりやすいです。" });
    }
  });
  return results;
}

function countElements(pillars) {
  const counts = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  pillars.forEach((p) => {
    counts[elements[stems.indexOf(p.stem)]] += 1;
    counts[branchElements[p.branch]] += 1;
  });
  return counts;
}

function getTenchusatsu(dayIndex) {
  return tenchusatsuMap[Math.floor(mod(dayIndex, 60) / 10)];
}

// === 位相法（地支同士の関係）===
// 参考: https://sanmei-stock.com/category/basic/yin/topology/
const sangoBureaus = [
  { branches: ["申", "子", "辰"], element: "水" },
  { branches: ["亥", "卯", "未"], element: "木" },
  { branches: ["寅", "午", "戌"], element: "火" },
  { branches: ["巳", "酉", "丑"], element: "金" }
];
const hougoGroups = [
  { branches: ["寅", "卯", "辰"], name: "東方（春）" },
  { branches: ["巳", "午", "未"], name: "南方（夏）" },
  { branches: ["申", "酉", "戌"], name: "西方（秋）" },
  { branches: ["亥", "子", "丑"], name: "北方（冬）" }
];
const shigouPair = { 子: "丑", 丑: "子", 寅: "亥", 亥: "寅", 卯: "戌", 戌: "卯", 辰: "酉", 酉: "辰", 巳: "申", 申: "巳", 午: "未", 未: "午" };
const chongPairMap = { 子: "午", 午: "子", 丑: "未", 未: "丑", 寅: "申", 申: "寅", 卯: "酉", 酉: "卯", 辰: "戌", 戌: "辰", 巳: "亥", 亥: "巳" };
const gaiPair = { 子: "未", 未: "子", 丑: "午", 午: "丑", 寅: "巳", 巳: "寅", 卯: "辰", 辰: "卯", 申: "亥", 亥: "申", 酉: "戌", 戌: "酉" };
const haPair = { 子: "酉", 酉: "子", 午: "卯", 卯: "午", 丑: "辰", 辰: "丑", 未: "戌", 戌: "未" };
const keiGroups = [
  { branches: ["子", "卯"], name: "旺気刑（東方刑）", note: "友人・兄弟・同僚と喧嘩になりやすい。仲直りしても同じ件でまた揉めるため、感情的になる前に一度距離を置くのが有効。" },
  { branches: ["寅", "巳", "申"], name: "生貴刑（南方刑）", note: "目下（子供・部下・後輩）と衝突しやすい。指導中や育成中に問題が起きやすいため、相手のペースを尊重しすぎない程度に介入する。" },
  { branches: ["丑", "戌", "未"], name: "庫気刑（北方刑）", note: "目上（親・上司・先輩）と対立しやすい。一度こじれると長引くため、早めに謝るか第三者に間に入ってもらうと解決が早い。" }
];
const jikeiBranches = ["辰", "午", "酉", "亥"];

function isSameParityOvercome(aStem, bStem) {
  const a = stems.indexOf(aStem);
  const b = stems.indexOf(bStem);
  if (a < 0 || b < 0) return false;
  if ((a % 2) !== (b % 2)) return false;
  const cycle = ["木", "火", "土", "金", "水"];
  const aE = cycle.indexOf(elements[a]);
  const bE = cycle.indexOf(elements[b]);
  return bE === (aE + 2) % 5;
}

function isHanKaiPair(aBranch, bBranch) {
  return sangoBureaus.some((bureau) => bureau.branches.includes(aBranch) && bureau.branches.includes(bBranch) && aBranch !== bBranch);
}

function analyzeTopology(pillars) {
  const pairDefs = [
    { a: "year", b: "month", label: "年支×月支" },
    { a: "month", b: "day", label: "月支×日支" },
    { a: "year", b: "day", label: "年支×日支" }
  ];
  const results = [];
  pairDefs.forEach(({ a, b, label }) => {
    const ba = pillars[a].branch;
    const bb = pillars[b].branch;
    const sa = pillars[a].stem;
    const sb = pillars[b].stem;
    if (shigouPair[ba] === bb) results.push({ label, name: "支合", group: "合法", note: "この二つの地支は引き合う関係。協力関係が生まれ、物事が順調に進みやすくなる。人付き合いや仕事の提携で良い結果が出やすい。" });
    if (sa === sb && isHanKaiPair(ba, bb)) {
      results.push({ label, name: "大半会", group: "合法", note: "大半会（だいはんかい）は、天干が同じで地支が半会している状態です。考え方に一貫性があり、果敢にチャレンジする冒険的な性質を強めます。シーソーのように「進みすぎる」か「物事を壊してしまう」かの2つの作用があり、家の恩恵と因縁を同時に引き受けやすい関係です。" });
    }
    if (chongPairMap[ba] === bb) results.push({ label, name: "対冲", group: "散法", note: "この二つの地支は正面衝突する関係。予期しない変化や急な方向転換が起きやすくなる。慌てて決断せず、一旦立ち止まって検証するのが安全。" });
    if (chongPairMap[ba] === bb && sa === sb) {
      let natchinNote = "納音（なっちん）とは天干が同じで地支が対冲している状態です。物事が一つにまとまり、一定の範囲内で行動するため用心深く手堅い性質を強めます。";
      if (a === "year" && b === "month") natchinNote += " 年干支と月干支が納音の場合は、頭で考えていることと行動が伴いにくく、職場では隠し事や秘め事が多くなりがちです。";
      if (a === "month" && b === "day") natchinNote += " 月干支と日干支が納音の場合は、考えと行動が一致しにくく家庭内に隠し事が多くなる傾向があります。";
      if (a === "year" && b === "day") natchinNote += " 年干支と日干支が納音の場合は、社会面とプライベート面を切り離し、外面と家での顔をうまく使い分けます。";
      results.push({ label, name: "納音", group: "合法", note: natchinNote });
    }
    if (chongPairMap[ba] === bb && (isSameParityOvercome(sa, sb) || isSameParityOvercome(sb, sa))) {
      results.push({ label, name: "天剋地冲", group: "散法", note: "天剋地冲（てんこくちちゅう）は、天干が陽同士・陰同士の相剋で地支が対冲する状態です。なんとか成功したい・勝ちたいという強い意志を持ち、負けない戦い方ができます。人生の曲がり角でびっくりするような変化が起きやすく、周囲への影響にも注意が必要です。" });
    }
    if (gaiPair[ba] === bb) results.push({ label, name: "害法", group: "散法", note: "この二つの地支は害し合う関係。ストレスが蓄積しやすく、体調不良や人間関係の裏切りに遭いやすくなる。無理をせず、信頼できる人に相談するのが有効。" });
    if (haPair[ba] === bb) results.push({ label, name: "破法", group: "散法", note: "この二つの地支は破壊し合う関係。単独では影響は軽いが、他の散法（対冲・害法・刑法）と同時に出ると影響が強まる。決断が揺れやすくなるため、重要な判断は人と相談してから出す。" });
    if (ba === bb && jikeiBranches.includes(ba)) results.push({ label, name: "自刑（西方刑）", group: "散法", note: "同じ地支が重なることで自分自身と矛盾する関係。身内やパートナーと価値観がぶつかりやすくなる。同居や密な関係では摩擦が増えるため、適度な距離を保つと上手くいく。" });
    if (ba === bb && sa === sb) {
      let ritsuNote = "同干支＝自分の分身ができる（いる）ということになり、変人気質で二面性があります。考えが変わりやすく裏表があると見られる一面もありますが、人には真似できないオリジナリティで勝負すれば活躍できます。一生のうちに二度、異なる人生を歩む意味もあります。";
      if (a === "year" && b === "month") ritsuNote += " 視野が狭くなる傾向はありますが、特定の技芸や才能に専念することで成功します。親が家系の名誉や伝統を重要視していても、本人はあまり興味がなく無頓着です。";
      if (a === "month" && b === "day") ritsuNote += " 無欲な性格で行動範囲は狭くなります。しかし、集中力がずば抜けているので一つのことに専念できれば才能を開花させます。家系との結びつきが強く、生家から離れにくい宿命です。";
      if (a === "year" && b === "day") ritsuNote += " 無欲な性格で親との絆が深くなります。跡取りに向いており、親元を離れにくい宿命です。視野は広くなく狭くなりがちですが、一つのことに集中すれば成功できます。";
      results.push({ label, name: "律音", group: "合法", note: ritsuNote });
    }
    keiGroups.forEach((g) => {
      if (g.branches.includes(ba) && g.branches.includes(bb) && ba !== bb) {
        results.push({ label, name: g.name, group: "散法", note: g.note });
      }
    });
  });
  const allBranches = [pillars.year.branch, pillars.month.branch, pillars.day.branch];
  sangoBureaus.forEach((bureau) => {
    const matchCount = bureau.branches.filter((b) => allBranches.includes(b)).length;
    if (matchCount === 3) {
      results.push({ label: "年月日", name: `三合会局（${bureau.element}局）`, group: "合法", note: "三つの地支が協力し合って強力なエネルギーを生む。自分とは異なる文化や環境に適応しやすくなり、異業種や海外との縁で大成しやすい。" });
    } else if (matchCount === 2) {
      results.push({ label: "宿命内", name: `半会（${bureau.element}局）`, group: "合法", note: "三合会局の2/3が揃った状態。スケールの大きな目標に向かって行動しやすくなるが、残り1/3が揃うまでは成果が安定しない。根気強く継続すると三合会局が完成する。" });
    }
  });
  hougoGroups.forEach((g) => {
    const matchCount = g.branches.filter((b) => allBranches.includes(b)).length;
    if (matchCount === 3) {
      results.push({ label: "年月日", name: `方三位（${g.name}）`, group: "合法", note: "同じ季節の三つの地支が揃い、一つの分野に集中しやすくなる。専門知識や技術で評価されやすくなるが、視野が狭くなり別分野への適応が苦手になりやすい。" });
    }
  });
  return results;
}

function analyzeBranchTopology(branch, natalPillars, movingStem = null) {
  const natalLabels = { year: "年支", month: "月支", day: "日支" };
  const results = [];
  ["year", "month", "day"].forEach((key) => {
    const nb = natalPillars[key].branch;
    const ns = natalPillars[key].stem;
    if (branch === nb && movingStem === ns && movingStem) {
      let ritsuNote = "律音になる年は道が２つに別れやすい分岐点です。物事をガラリと変えるチャンスの時期であり、その年の十二支が強調されます。";
      if (key === "year") ritsuNote += " 年干支と後天運が律音する場合は仕事に変化が起こりやすく、同じ志を持つ仲間やライバルが現れやすい時期です。現在の境遇から抜け出したくなり、新しい目標を掲げてスタートする時期です。";
      if (key === "month") ritsuNote += " 月干支と後天運が律音する場合は信念が強固になり自己確立し、出世しやすい時期です。家族と離れて暮らしたり引越しなど、置かれた状況から抜け出したい欲求が強まります。";
      if (key === "day") ritsuNote += " 日干支と後天運が律音する場合はパーソナルな部分が強化され、自分の時代が来るチャンスです。ただし反発や揉め事、離婚にも注意が必要です。固定観念を捨てて進化すれば大きく飛躍できます。";
      results.push({ label: natalLabels[key], name: "律音（後天運）", group: "合法", note: ritsuNote });
      return;
    }
    if (branch === nb) return;
    if (shigouPair[branch] === nb) results.push({ label: natalLabels[key], name: "支合", group: "合法", note: "この時期の地支と" + natalLabels[key] + "が引き合う関係。協力関係が生まれ、物事が順調に進みやすくなる。人付き合いや仕事の提携で良い結果が出やすい。" });
    if (movingStem && movingStem === ns && isHanKaiPair(branch, nb)) {
      let daikaiNote = "大半会（だいはんかい）の年。天干が同じで地支が半会し、考えが一貫して広がりのある展開を迎えやすい年です。謙虚に行動し、忌神や天中殺・対冲などのブレーキには注意しましょう。";
      if (key === "year") daikaiNote += " 年干支と大半会する場合は仕事面や社交で異業種の交流が広がり、事業規模が拡大しやすい大飛躍の年です。";
      if (key === "month") daikaiNote += " 月干支と大半会する場合は自信がつき気分がノリノリになり、新しい分野へのチャレンジや目標の規模が大きくなります。";
      if (key === "day") daikaiNote += " 日干支と大半会する場合はこれまでの努力が実を結び、実りある年になります。家庭も明るくなり、結婚に向いている時期でもあります。";
      results.push({ label: natalLabels[key], name: "大半会（後天運）", group: "合法", note: daikaiNote });
    }
    if (chongPairMap[branch] === nb) results.push({ label: natalLabels[key], name: "対冲", group: "散法", note: "この時期の地支と" + natalLabels[key] + "が正面衝突する関係。" + natalLabels[key] + "が示す領域（年支＝実家・先祖、月支＝親・仕事環境、日支＝配偶者・自分自身）で予期しない変化やトラブルが起きやすくなる。慌てて決断せず、一旦立ち止まって検証するのが安全。" });
    if (chongPairMap[branch] === nb && movingStem && movingStem === ns) {
      let natchinNote = "納音（なっちん）の年。天干が同じで地支が対冲し、物事が一つにまとまる性質を強めます。無茶をせず用心深く行動すると、流れを良い方向に切り替えられます。";
      if (key === "year") natchinNote += " 年干支と納音する場合は仕事面で八方塞がりになりやすく、表舞台よりも裏方で影で作戦を立てた方が得策です。";
      if (key === "month") natchinNote += " 月干支と納音する場合は今までの立場が変わったり、内面と向き合う生まれ変わるような変化が起こります。";
      if (key === "day") natchinNote += " 日干支と納音する場合は今までの人生に一区切りをつける急ブレーキ的な出来事が起きやすく、柔軟な対応がチャンスをつかむ鍵です。";
      results.push({ label: natalLabels[key], name: "納音（後天運）", group: "合法", note: natchinNote });
    }
    if (chongPairMap[branch] === nb && movingStem && (isSameParityOvercome(movingStem, ns) || isSameParityOvercome(ns, movingStem))) {
      let tenkokuNote = "天剋地冲（てんこくちちゅう）の年。天干が陽同士・陰同士の相剋で地支が対冲し、人生の曲がり角となる大きな変化が起きやすい年です。無理を避け、状況を見極めてから行動しましょう。";
      if (key === "year") tenkokuNote += " 年干支と天剋地冲する場合は職場や組織でメンバーが総入れ替えになったり、自分を取り巻く環境が大きく変化する時期です。";
      if (key === "month") tenkokuNote += " 月干支と天剋地冲する場合は今まで信じてきたことや常識が覆ることが起こりやすく、心が折れやすくなります。スルー力を大切にしましょう。";
      if (key === "day") tenkokuNote += " 日干支と天剋地冲する場合は身の回りの断捨離やリセットをしたくなり、今までのこだわりを捨てる時期です。";
      results.push({ label: natalLabels[key], name: "天剋地冲（後天運）", group: "散法", note: tenkokuNote });
    }
    if (gaiPair[branch] === nb) results.push({ label: natalLabels[key], name: "害法", group: "散法", note: "この時期の地支と" + natalLabels[key] + "が害し合う関係。ストレスが蓄積しやすく、体調不良や人間関係の裏切りに遭いやすくなる。無理をせず、信頼できる人に相談するのが有効。" });
    if (haPair[branch] === nb) results.push({ label: natalLabels[key], name: "破法", group: "散法", note: "この時期の地支と" + natalLabels[key] + "が破壊し合う関係。単独では影響は軽いが、他の散法と同時に出ると影響が強まる。決断が揺れやすくなるため、重要な判断は人と相談してから出す。" });
    keiGroups.forEach((g) => {
      if (g.branches.includes(branch) && g.branches.includes(nb) && branch !== nb) {
        results.push({ label: natalLabels[key], name: g.name, group: "散法", note: g.note });
      }
    });
    if (branch === nb && jikeiBranches.includes(branch)) {
      results.push({ label: natalLabels[key], name: "自刑（西方刑）", group: "散法", note: "この時期の地支と" + natalLabels[key] + "が同じ地支で重なる関係。自分自身と矛盾しやすくなり、身内やパートナーと価値観がぶつかりやすくなる。適度な距離を保つと摩擦が減る。" });
    }
  });
  const natalBranches = [natalPillars.year.branch, natalPillars.month.branch, natalPillars.day.branch];
  const allWithMoving = [...natalBranches, branch];
  sangoBureaus.forEach((bureau) => {
    const matchCount = bureau.branches.filter((b) => allWithMoving.includes(b)).length;
    if (matchCount === 4) {
      results.push({ label: "宿命全体", name: `三合会局（${bureau.element}局）完成`, group: "合法", note: "この時期に三合会局が完成する。三つの地支が協力し合って強力なエネルギーを生むため、異業種や海外との縁で大成するチャンスが広がる。" });
    } else if (matchCount === 3 && bureau.branches.includes(branch)) {
      const natalMatch = bureau.branches.filter((b) => natalBranches.includes(b)).length;
      if (natalMatch === 2) {
        results.push({ label: "宿命全体", name: `半会→三合会局（${bureau.element}局）完成`, group: "合法", note: "宿命にあった半会がこの時期に三合会局として完成する。これまでの努力が一気に実を結びやすくなり、大きな飛躍のチャンス。" });
      }
    }
  });
  hougoGroups.forEach((g) => {
    const matchCount = g.branches.filter((b) => allWithMoving.includes(b)).length;
    if (matchCount === 4) {
      results.push({ label: "宿命全体", name: `方三位（${g.name}）完成`, group: "合法", note: "この時期に方三位が完成する。同じ季節の地支が揃い一つの分野に集中しやすくなるため、専門知識や技術で高い評価を得るチャンス。ただし視野が狭くなりやすいため、他分野への目配りも忘れずに。" });
    }
  });
  return results;
}

function topologySummary(results) {
  if (results.length === 0) return null;
  const goResults = results.filter((r) => r.group === "合法");
  const sanResults = results.filter((r) => r.group === "散法");
  const goCount = goResults.length;
  const sanCount = sanResults.length;
  const goNames = goResults.map((r) => r.name);
  const sanNames = sanResults.map((r) => r.name);

  // 総合判定の構築
  const summary = { title: "", text: "", advice: "" };

  // 合法・散法のバランスで大枠を決める
  if (goCount >= 2 && sanCount === 0) {
    summary.title = "協力関係に恵まれた命式";
    summary.text = "地支同士が引き合う関係（合法）が複数あり、周囲からの支援や協力が自然に得られやすい環境が整っています。人との縁を活かした仕事や活動で成果を出しやすいタイプです。";
    if (goNames.some((n) => n.includes("三合会局"))) {
      summary.text += "特に三合会局が成立しており、自分とは異なる環境や分野でも適応力を発揮できる強力なパターンです。";
    }
    summary.advice = "周囲のサポートを当たり前と思わず、感謝と恩返しを忘れないことで関係が長期的に安定します。";
  } else if (goCount >= 1 && sanCount === 0) {
    summary.title = "安定した人間関係の基盤あり";
    summary.text = "合法が1つ成立しており、特定の相手や環境と協力関係を築きやすい傾向があります。程よい支援を受けながら物事を進められるバランスの良い命式です。";
    summary.advice = "この協力関係を軸に、新しい挑戦にも挑んでいくと良いでしょう。";
  } else if (sanCount >= 2 && goCount === 0) {
    summary.title = "変化と摩擦の多い命式";
    summary.text = "地支同士が衝突・反発する関係（散法）が複数あり、人生において予期しない変化や人間関係の摩擦が起きやすい傾向があります。ストレスや対立を経験しやすい分、逆境を乗り越える力が培われます。";
    if (sanNames.some((n) => n.includes("対冲"))) {
      summary.text += "対冲があるため、急な方向転換や環境の変化が特に起きやすくなっています。";
    }
    if (sanNames.some((n) => n.includes("害法"))) {
      summary.text += "害法があるため、信頼していた人からの裏切りや、ストレスによる体調不良に注意が必要です。";
    }
    if (sanNames.some((n) => n.includes("刑"))) {
      summary.text += "刑法があるため、特定の相手（目上・目下・同僚いずれか）とこじれると長引きやすい傾向があります。";
    }
    summary.advice = "変化を恐れず柔軟に対応する力を身につけることが重要です。感情的になる前に距離を置く、第三者に相談するなど、摩擦を最小限にする工夫をしましょう。";
  } else if (sanCount >= 1 && goCount === 0) {
    summary.title = "一部に摩擦要素あり";
    summary.text = "散法が1つあるため、特定の関係性や場面で摩擦やストレスを感じやすい面があります。ただし影響は限定的で、日々の工夫で対応可能なレベルです。";
    summary.advice = "摩擦の起きやすい相手や状況を把握し、無理に解決しようとせず適度な距離を保つのが有効です。";
  } else if (goCount > sanCount) {
    summary.title = "協力優位・一部摩擦あり";
    summary.text = `合法${goCount}つに対し散法${sanCount}つで、全体的には協力関係が強い命式です。基本的には周囲の支援を得やすいものの、一部に摩擦や変化の要素も混在しています。`;
    summary.advice = "協力関係を大切にしつつ、散法の部分だけ注意して立ち回ることで、全体として順調に進められます。";
  } else if (sanCount > goCount) {
    summary.title = "摩擦優位・一部協力あり";
    summary.text = `散法${sanCount}つに対し合法${goCount}つで、全体的には変化や摩擦の要素が強い命式です。ただし協力関係も一部あるため、味方を活かすことで逆境を乗り越えられます。`;
    summary.advice = "散法の影響が強い時期は無理をせず、合法で得られる協力関係に頼ることでバランスを取ることが大切です。";
  } else {
    summary.title = "協力と摩擦のバランス型";
    summary.text = `合法${goCount}つ・散法${sanCount}つで、協力関係と摩擦要素がほぼ同等に存在します。状況によって協力が得られたり摩擦が起きたりと、安定と変化が交互に訪れやすい命式です。`;
    summary.advice = "協力が得られている時に蓄積し、摩擦が起きる時に焦らず対処するというメリハリのある対応が効果的です。";
  }

  return summary;
}

function topologyBriefDescription(results) {
  if (!results || results.length === 0) return null;
  const goResults = results.filter((r) => r.group === "合法");
  const sanResults = results.filter((r) => r.group === "散法");
  const parts = [];
  goResults.forEach(r => {
    if (r.name.includes("律音")) parts.push("同じ干支が重なる分岐点");
    else if (r.name.includes("大半会")) parts.push("力が広がる飛躍のチャンス");
    else if (r.name.includes("納音")) parts.push("物事が一つにまとまる");
    else if (r.name.includes("三合会局")) parts.push("強力な協力関係が完成");
    else if (r.name.includes("方三位")) parts.push("一つの分野に集中し評価を得る");
    else if (r.name.includes("支合")) parts.push("協力関係が生まれ順調に進む");
  });
  sanResults.forEach(r => {
    if (r.name.includes("天剋地冲")) parts.push("人生の曲がり角・大きな変化");
    else if (r.name.includes("対冲")) parts.push("正面衝突・予期せぬ変化");
    else if (r.name.includes("害法")) parts.push("ストレス・裏切りに注意");
    else if (r.name.includes("破法")) parts.push("決断が揺れやすい");
    else if (r.name.includes("刑")) parts.push("人間関係のこじれ");
  });
  if (parts.length === 0) return null;
  const goCount = goResults.length;
  const sanCount = sanResults.length;
  let prefix = "";
  if (goCount > 0 && sanCount === 0) prefix = "協力関係に恵まれる時期。";
  else if (sanCount > 0 && goCount === 0) prefix = "摩擦や変化の多い時期。";
  else if (goCount > sanCount) prefix = "協力優位だが一部摩擦あり。";
  else if (sanCount > goCount) prefix = "摩擦優位だが一部協力あり。";
  else prefix = "協力と摩擦が混在する時期。";
  return prefix + parts.join("、") + "。";
}

function topologyToComment(results) {
  if (results.length === 0) return null;
  const goResults = results.filter((r) => r.group === "合法");
  const sanResults = results.filter((r) => r.group === "散法");
  const parts = [];
  if (goResults.length > 0) {
    parts.push("【合法】" + goResults.map((r) => `${r.label}に${r.name}（${r.note}）`).join("／"));
  }
  if (sanResults.length > 0) {
    parts.push("【散法】" + sanResults.map((r) => `${r.label}に${r.name}（${r.note}）`).join("／"));
  }
  return parts.join("　");
}

// === 今年の総合運勢（大運×年運 統合判定）===
// 十大主星ごとの金運・恋愛運・仕事運の基本傾向
const starFortuneMoney = {
  貫索星: { good: { balanced: "自分の専門性を磨く投資が実を結ぶ時期。内面のバランスが柔軟性を与え、市場変化にも対応できる。", moderate: "自分の専門性を磨く投資が実を結ぶ時期。独自の分野で収入が安定する。", imbalanced: "自分の専門性を磨く投資が実を結ぶ時期。内面の偏りが頑固さを強め、変化する市場に対応できず収入機会を逃す。" }, bad: { balanced: "頑固さが出るが内面のバランスが柔軟性を保ち、市場変化にも対応できる。", moderate: "頑固さが強まり、変化する市場に対応できず収入機会を逃す。", imbalanced: "内面の偏りが頑固さを極限化し、市場変化に対応できず収入機会を逃しやすくなる。" } },
  石門星: { good: { balanced: "人脈を通じた金運が活発。内面のバランスが交際費を適度に抑え、純粋な収入の道を開く。", moderate: "人脈を通じた金運が活発。紹介やネットワークから収入の道が開く。", imbalanced: "人脈を通じた金運が活発だが内面の偏りが交際費をエスカレートさせ、人付き合いで散財する。" }, bad: { balanced: "交際費がかさむが内面のバランスが支出を抑え、人脈を維持できる。", moderate: "交際費がかさみ、人付き合いで散財しやすい。", imbalanced: "内面の偏りが交際費を極限化し、人付き合いで散財しやすくなる。" } },
  鳳閣星: { good: { balanced: "趣味や表現力を活かした収入のチャンス。内面のバランスが遊びと仕事の境界を明確にする。", moderate: "趣味や表現力を活かした収入のチャンス。クリエイティブな仕事が報われやすい。", imbalanced: "趣味や表現力を活かした収入のチャンスだが内面の偏りが遊びと仕事の境界を曖昧にし、浪費が増える。" }, bad: { balanced: "遊びと仕事の境界が曖昧になりがちだが内面のバランスがメリハリを付ける。", moderate: "遊びと仕事の境界が曖昧になり、浪費が増える。", imbalanced: "内面の偏りが遊びと仕事の境界が曖昧になり、浪費が増えやすくなる。" } },
  調舒星: { good: { balanced: "感性を活かした作品や専門スキルで評価され収入が安定。内面のバランスが気分の波を安定させる。", moderate: "感性を活かした作品や専門的なスキルで評価され、収入が安定する。", imbalanced: "感性を活かした作品で評価されるが内面の偏りが気分の波を激化させ、収入が不安定になる。" }, bad: { balanced: "気分の波が出るが内面のバランスが継続力を保ち、仕事を継続できる。", moderate: "気分の波で仕事の継続性が崩れ、収入が不安定になる。", imbalanced: "内面の偏りが気分の波を極限化し、仕事の継続性が崩れて収入が不安定になりやすい。" } },
  禄存星: { good: { balanced: "人望が金運に直結する時期。内面のバランスが見返りを求めない純粋な奉仕を可能にする。", moderate: "人望が金運に直結する時期。奉仕した分が還ってきやすい。", imbalanced: "人望が金運に直結する時期だが内面の偏りが見返りへの期待を強め、投資や貸し付けで損をする。" }, bad: { balanced: "見返りを期待する傾向はあるが内面のバランスが損失を抑えられる。", moderate: "見返りを期待しすぎて投資や貸し付けで損をする。", imbalanced: "内面の偏りが見返りへの期待を極限化し、投資や貸し付けで大きな損をする。" } },
  司禄星: { good: { balanced: "堅実な蓄積が評価される時期。内面のバランスが安定と成長のバランスを取り、新しい収入源にも手が届く。", moderate: "堅実な蓄積が評価される時期。資格や実績が収入の安定に繋がる。", imbalanced: "堅実な蓄積が評価される時期だが内面の偏りが変化への恐怖を強め、新しい収入源に手を出せず停滞する。" }, bad: { balanced: "変化を恐れる傾向はあるが内面のバランスが適度な挑戦を可能にする。", moderate: "変化を恐れて新しい収入源に手を出せず、停滞する。", imbalanced: "内面の偏りが変化への恐怖を極限化し、新しい収入源に手を出せず停滞しやすい。" } },
  車騎星: { good: { balanced: "行動力で収入を叩き出す時期。内面のバランスが衝動を抑え、持続的な収入を作れる。", moderate: "行動力で収入を叩き出す時期。競争環境では報酬を勝ち取りやすい。", imbalanced: "行動力で収入を叩き出す時期だが内面の偏りが短期的利益に飛びつかせ、衝動的な出費や投資で失敗する。" }, bad: { balanced: "短期的利益に飛びつく傾向はあるが内面のバランスが冷静な判断を保つ。", moderate: "短期的な利益に飛びつき、衝動的な出費や投資で失敗する。", imbalanced: "内面の偏りが衝動性を極限化し、短期的利益に飛びついて衝動的な出費や投資で失敗しやすくなる。" } },
  牽牛星: { good: { balanced: "名誉や立場が金運に直結する時期。内面のバランスが面目と実質を両立させる。", moderate: "名誉や立場が金運に直結する時期。社会的評価が収入向上に繋がる。", imbalanced: "名誉や立場が金運に直結する時期だが内面の偏りが見栄を強め、プライドで無理な出費をして散財する。" }, bad: { balanced: "見栄やプライドで出費する傾向はあるが内面のバランスが身の丈を保たせる。", moderate: "見栄やプライドで無理な出費をし、面目を保つために散財する。", imbalanced: "内面の偏りが見栄を極限化し、面目を保つために無理な出費を繰り返して散財する。" } },
  龍高星: { good: { balanced: "新しい分野や未開拓の市場で収益を見出す時期。内面のバランスが変化を継続力に変える。", moderate: "新しい分野や未開拓の市場で収益を見出す時期。変化が金運の鍵。", imbalanced: "新しい分野で収益を見出す時期だが内面の偏りが飽きっぽさを極限化し、投資や仕事が中途半端になる。" }, bad: { balanced: "飽きっぽさはあるが内面のバランスが継続力を与え、投資や仕事を最後まで遂行できる。", moderate: "飽きっぽさで継続性がなくなり、投資や仕事が中途半端になる。", imbalanced: "内面の偏りが飽きっぽさを極限化し、何も継続できず投資や仕事が中途半端になりやすい。" } },
  玉堂星: { good: { balanced: "知識や学歴が金運に活きる時期。内面のバランスが知性を行動に結びつけ、チャンスを掴める。", moderate: "知識や学歴が金運に活きる時期。資格や専門性が収入の柱になる。", imbalanced: "知識や学歴が金運に活きる時期だが内面の偏りが理屈への依存を深め、行動が遅くチャンスを目の前で逃す。" }, bad: { balanced: "理屈で逃げる傾向はあるが内面のバランスが実行力を与え、チャンスを掴める。", moderate: "理屈ばかりで行動が遅く、チャンスを目の前で逃す。", imbalanced: "内面の偏りが理屈への逃避を極限化し、行動が遅くチャンスを逃しやすくなる。" } }
};

const starFortuneLove = {
  貫索星: { good: { balanced: "一途な想いが通じる時期。内面のバランスが意地を緩め、素直なアプローチが相手の心を掴む。", moderate: "一途な想いが通じる時期。誠実なアプローチが相手の心を掴む。", imbalanced: "一途な想いが通じる時期だが内面の偏りが意地を強め、素直になれず大切な人との距離が開く。" }, bad: { balanced: "意地を張る傾向はあるが内面のバランスが素直さを取り戻させ、距離を縮められる。", moderate: "意地を張って素直になれず、大切な人との距離が開く。", imbalanced: "内面の偏りが意地を極限化し、素直になれず大切な人との距離が大きく開く。" } },
  石門星: { good: { balanced: "社交的な場で出会いが豊富。内面のバランスが距離感を保ち、パートナーに誤解されない。", moderate: "社交的な場で出会いが豊富。友人関係から恋愛に発展しやすい。", imbalanced: "社交的な場で出会いが豊富だが内面の偏りが八方美人をエスカレートさせ、パートナーに誤解や不信感を与える。" }, bad: { balanced: "誰にでも良い顔をする傾向はあるが内面のバランスが距離感を保てる。", moderate: "誰にでも良い顔をし、パートナーに誤解や不信感を与える。", imbalanced: "内面の偏りが八方美人を極限化し、パートナーに大きな誤解と不信感を与える。" } },
  鳳閣星: { good: { balanced: "明るさと魅力でモテ期。内面のバランスが軽さと誠実さのバランスを取り、真剣な関係も育める。", moderate: "明るさと魅力でモテ期。楽しいデートやイベントで関係が深まる。", imbalanced: "明るさと魅力でモテ期だが内面の偏りが軽さをエスカレートさせ、真剣な関係を遠ざけてしまう。" }, bad: { balanced: "軽い態度が出るが内面のバランスが真剣さも保ち、関係を深められる。", moderate: "軽い態度が目立ち、真剣な関係を遠ざけてしまう。", imbalanced: "内面の偏りが軽さを極限化し、真剣な関係が遠ざかりやすい。" } },
  調舒星: { good: { balanced: "感性が研ぎ澄まされ、芸術的・精神的なつながりで恋が深まる。内面のバランスが孤独感を健全な創造力に変える。", moderate: "感性が研ぎ澄まされ、芸術的・精神的なつながりで恋が深まる。", imbalanced: "感性が研ぎ澄まされるが内面の偏りが孤独感を極限化し、パートナーを試してしまう。" }, bad: { balanced: "孤独感が出るが内面のバランスが被害者意識を抑え、パートナーを試さずに済む。", moderate: "孤独感や被害者意識が強まり、パートナーを試してしまう。", imbalanced: "内面の偏りが孤独感を極限化し、被害者意識からパートナーを試しがちで関係が不安定になりやすい。" } },
  禄存星: { good: { balanced: "優しさと気配りで相手を安心させる。内面のバランスが依存を抑え、健全な愛情を注げる。", moderate: "優しさと気配りで相手を安心させる。尽くす愛情が報われやすい。", imbalanced: "優しさと気配りで相手を安心させるが内面の偏りが依存をエスカレートさせ、相手を重くして距離を置かれる。" }, bad: { balanced: "依存する傾向はあるが内面のバランスが自立を保ち、相手を重くさせない。", moderate: "依存しすぎて相手を重くさせ、距離を置かれる。", imbalanced: "内面の偏りが依存を極限化し、相手を強く圧迫して距離を置かれる。" } },
  司禄星: { good: { balanced: "安定した関係を築きやすい時期。内面のバランスが安定と変化のバランスを取り、マンネリを防ぐ。", moderate: "安定した関係を築きやすい時期。日常の積み重ねで信頼が深まる。", imbalanced: "安定した関係を築きやすい時期だが内面の偏りが変化への恐怖を強め、マンネリになって関係が停滞する。" }, bad: { balanced: "マンネリになりがちだが内面のバランスが適度な変化をもたらす。", moderate: "変化を恐れてマンネリになり、関係が停滞する。", imbalanced: "内面の偏りが変化への恐怖を極限化し、マンネリになりやすく関係が停滞しやすい。" } },
  車騎星: { good: { balanced: "情熱的なアプローチで恋が動く。内面のバランスが情熱に持続力を与え、ストレートな気持ちが相手を惹きつける。", moderate: "情熱的なアプローチで恋が動く。ストレートな気持ちが相手を惹きつける。", imbalanced: "情熱的なアプローチで恋が動くが内面の偏りが短気をエスカレートさせ、喧嘩になりやすく勢いで言葉を過ぎて関係を壊す。" }, bad: { balanced: "短気な傾向はあるが内面のバランスが感情を抑え、喧嘩にならずに済む。", moderate: "短気で喧嘩になりやすく、勢いで言葉を過ぎて関係を壊す。", imbalanced: "内面の偏りが短気を極限化し、些細なことで喧嘩になり勢いで関係が不安定になりやすい。" } },
  牽牛星: { good: { balanced: "品のある態度で信頼を勝ち取る。内面のバランスがプライドを適度に保ち、素直になれる瞬間も作れる。", moderate: "品のある態度で信頼を勝ち取る。大人の恋愛として関係が深まる。", imbalanced: "品のある態度で信頼を勝ち取るが内面の偏りがプライドを極限化し、素直になれずすれ違いが生じる。" }, bad: { balanced: "プライドが邪魔することはあるが内面のバランスが素直さを取り戻させ、すれ違いを解消できる。", moderate: "プライドが邪魔をして素直になれず、すれ違いが生じる。", imbalanced: "内面の偏りがプライドを極限化し、素直になれずすれ違いが深刻になる。" } },
  龍高星: { good: { balanced: "非日常の出会いや刺激的な恋愛のチャンス。内面のバランスが自由と安定を両立し、関係を深められる。", moderate: "非日常の出会いや刺激的な恋愛のチャンス。旅先での縁あり。", imbalanced: "非日常の出会いや刺激的な恋愛のチャンスだが内面の偏りが自由への執着を強め、関係を深める前に逃げてしまう。" }, bad: { balanced: "束縛を嫌う傾向はあるが内面のバランスが落としどころを見つけさせる。", moderate: "束縛を嫌って自由を優先し、関係を深める前に逃げてしまう。", imbalanced: "内面の偏りが自由への執着を極限化し、関係が落ち着くと即座に逃げ出す。" } },
  玉堂星: { good: { balanced: "知的な会話や精神的なつながりで恋が育つ。内面のバランスが考えすぎを抑え、適切なタイミングで行動できる。", moderate: "知的な会話や精神的なつながりで恋が育つ。ゆっくりとしたペースが良縁を呼ぶ。", imbalanced: "知的な会話や精神的なつながりで恋が育つが内面の偏りが考えすぎをエスカレートさせ、行動が遅くチャンスを逃して後悔する。" }, bad: { balanced: "考えすぎる傾向はあるが内面のバランスが行動力を与え、チャンスを掴める。", moderate: "考えすぎて行動が遅く、チャンスを逃して後悔する。", imbalanced: "内面の偏りが考えすぎを極限化し、行動が遅れがちでチャンスを逃しやすく後悔する。" } }
};

const starFortuneWork = {
  貫索星: { good: { balanced: "自分の専門分野で評価が高まる時期。内面のバランスが協調性も与え、独立と協調のバランスを取れる。", moderate: "自分の専門分野で評価が高まる時期。独立や専門性の深化に最適。", imbalanced: "自分の専門分野で評価が高まる時期だが内面の偏りが協調性を欠かせ、チームや組織と衝突して孤立する。" }, bad: { balanced: "協調性を欠く傾向はあるが内面のバランスが柔軟性を保ち、チームと協調できる。", moderate: "協調性を欠き、チームや組織と衝突して孤立する。", imbalanced: "内面の偏りが協調性の欠如を極限化し、チームや組織と衝突して孤立しやすくなる。" } },
  石門星: { good: { balanced: "チームや組織の中で力を発揮。内面のバランスが自分の意見も持ちつつ協調できる。", moderate: "チームや組織の中で力を発揮。人脈を活かした仕事の成果が出やすい。", imbalanced: "チームや組織の中で力を発揮するが内面の偏りが八方美人をエスカレートさせ、自分の意見がなく評価が曖昧になる。" }, bad: { balanced: "八方美人になる傾向はあるが内面のバランスが自分の意見を保たせる。", moderate: "八方美人になり、自分の意見がなく評価が曖昧になる。", imbalanced: "内面の偏りが八方美人を極限化し、自分の意見がなく評価が曖昧になりやすい。" } },
  鳳閣星: { good: { balanced: "表現力や企画力が光る時期。内面のバランスが危機感も適度に保ち、締め切りや責任を果たせる。", moderate: "表現力や企画力が光る時期。クリエイティブな仕事で評価される。", imbalanced: "表現力や企画力が光る時期だが内面の偏りが危機感を欠きがちで、締め切りや責任を軽視して信用を落としやすくなる。" }, bad: { balanced: "危機感が薄い傾向はあるが内面のバランスが責任感を保ち、信用を落とさない。", moderate: "危機感が薄く、締め切りや責任を軽視して信用を落とす。", imbalanced: "内面の偏りが危機感の欠如を極限化し、締め切りや責任を軽視して信用を落としやすくなる。" } },
  調舒星: { good: { balanced: "感性と審美眼が武器になる時期。内面のバランスが対人摩擦を抑え、チームワークも保てる。", moderate: "感性と審美眼が武器になる時期。専門的なスキルで独自のポジションを確保。", imbalanced: "感性と審美眼が武器になる時期だが内面の偏りが対人摩擦をエスカレートさせ、チームワークを欠いて孤立する。" }, bad: { balanced: "対人摩擦が起きやすいが内面のバランスが協調性を保ち、孤立を防げる。", moderate: "対人摩擦が起きやすく、チームワークを欠いて孤立する。", imbalanced: "内面の偏りが対人摩擦を極限化し、チームワークが崩れて孤立しやすくなる。" } },
  禄存星: { good: { balanced: "面倒見の良さが評価され、指導や教育の役割で信頼を集める。内面のバランスが自分の仕事とのバランスを取る。", moderate: "面倒見の良さが評価され、指導や教育の役割で信頼を集める。", imbalanced: "面倒見の良さが評価されるが内面の偏りが他人への時間投入をエスカレートさせ、自分の仕事が進まない。" }, bad: { balanced: "他人に時間を使いすぎる傾向はあるが内面のバランスが自分の仕事も進められる。", moderate: "他人に時間を使いすぎて自分の仕事が進まない。", imbalanced: "内面の偏りが他人への時間投入を極限化し、自分の仕事が進みにくくなる。" } },
  司禄星: { good: { balanced: "堅実な仕事ぶりが評価される時期。内面のバランスが変化への適応力も与え、新しいプロジェクトにも対応できる。", moderate: "堅実な仕事ぶりが評価される時期。実績の蓄積が成果に繋がる。", imbalanced: "堅実な仕事ぶりが評価される時期だが内面の偏りが変化に弱く、新しいプロジェクトや環境に対応できない。" }, bad: { balanced: "変化に弱い傾向はあるが内面のバランスが適応力を保ち、新しい環境にも対応できる。", moderate: "変化に弱く、新しいプロジェクトや環境に対応できない。", imbalanced: "内面の偏りが変化への不適応を極限化し、新しいプロジェクトや環境に対応が難しくなる。" } },
  車騎星: { good: { balanced: "行動力と競争力が光る時期。内面のバランスがチームの信頼も損なわず、単独と協調のバランスを取れる。", moderate: "行動力と競争力が光る時期。営業や新規開拓で成果を出しやすい。", imbalanced: "行動力と競争力が光る時期だが内面の偏りが独断専行をエスカレートさせ、チームの信頼を損なう。" }, bad: { balanced: "独断専行の傾向はあるが内面のバランスがチームの信頼を保ち、協調できる。", moderate: "独断専行が目立ち、チームの信頼を損なう。", imbalanced: "内面の偏りが独断専行を極限化し、チームの信頼を失いやすくなる。" } },
  牽牛星: { good: { balanced: "名誉と立場が向上する時期。内面のバランスが面子と実質を両立させ、真のリーダーとして機能する。", moderate: "名誉と立場が向上する時期。責任あるポジションで評価される。", imbalanced: "名誉と立場が向上する時期だが内面の偏りが面子へのこだわりを強め、実質を疎かして周囲の不信を買う。" }, bad: { balanced: "面子にこだわる傾向はあるが内面のバランスが実質も保ち、不信を買わない。", moderate: "面子にこだわって実質を疎かし、周囲の不信を買う。", imbalanced: "内面の偏りが面子へのこだわりを極限化し、実質を疎かにしがちで周囲の不信を買いやすくなる。" } },
  龍高星: { good: { balanced: "改革や新規事業で力を発揮。内面のバランスが型破りなアプローチに継続性を与え、成功の鍵を掴む。", moderate: "改革や新規事業で力を発揮。型破りなアプローチが成功の鍵。", imbalanced: "改革や新規事業で力を発揮するが内面の偏りが飽きっぽさをエスカレートさせ、プロジェクトを放り出し信用を失う。" }, bad: { balanced: "飽きっぽい傾向はあるが内面のバランスが継続力を与え、信用を失わない。", moderate: "飽きっぽさでプロジェクトを放り出し、信用を失う。", imbalanced: "内面の偏りが飽きっぽさを極限化し、プロジェクトを放り出しがちで信用を失いやすくなる。" } },
  玉堂星: { good: { balanced: "知識と学習力が評価される時期。内面のバランスが実行力も与え、現場から浮かずに成果を出せる。", moderate: "知識と学習力が評価される時期。研究や資格、教育関連で成果が出る。", imbalanced: "知識と学習力が評価される時期だが内面の偏りが理屈への依存を深め、実行力がなく現場から浮く。" }, bad: { balanced: "理屈で逃げる傾向はあるが内面のバランスが実行力を与え、現場から浮かない。", moderate: "理屈ばかりで実行力がなく、現場から浮く。", imbalanced: "内面の偏りが理屈への逃避を極限化し、実行力が乏しく現場から浮きやすくなる。" } }
};

// 十二大従星ごとの金運・恋愛運・仕事運の補正
const energyFortuneMoney = {
  天報星: { balanced: "複数の収入源があるがまとまりに欠ける。内面のバランスが優先順位を明確にし、小刻みの短期決戦を効率的に回せる。", moderate: "複数の収入源があるがまとまりに欠ける。小刻みの短期決戦を繰り返すことで財をなす時期。長期展望より瞬間瞬間をうまく使うのが鍵。", imbalanced: "複数の収入源があるが内面の偏りが分散を極限化し、まとまりに欠け収入が安定しない。" },
  天印星: { balanced: "今を堅実に生きることで金運が回る。内面のバランスが着実な積み重ねに持続力を与える。", moderate: "長期展望を持たず今を堅実に生きることで金運が回る。一つ一つを着実に消化することが財を成す鍵。", imbalanced: "内面の偏りが堅実さを行き過ぎさせ、何も挑戦できず金運が停滞する。" },
  天貴星: { balanced: "品と向上心で金運上昇。内面のバランスがプライドを適度に保ち、実績を積んで安定する。", moderate: "品と向上心で金運上昇。積み重ね型の思考なので、コツコツ実績を積むことで安定する。プライドが高すぎると機会を逸する。", imbalanced: "内面の偏りがプライドを極限化し、高望みして機会を逸しがちになる。" },
  天恍星: { balanced: "移動や変化が金運の鍵。内面のバランスが刺激への衝動を抑え、新しい分野で確実に財を開ける。", moderate: "移動や変化が金運の鍵。現状打破のタイミングで新しい分野に飛び込むことで財が開ける。ただし刺激を求めて散財しやすい。", imbalanced: "内面の偏りが刺激への欲求を極限化し、散財が止まらなくなる。" },
  天南星: { balanced: "仕事と財力が一致しない特性がある。内面のバランスが強引さを抑え、前進力で安定的に収入増する。", moderate: "仕事と財力が一致しない特性がある。生き甲斐で動くタイプで、体制側からの恩恵に頼らず前進する。前進力で収入増だが、強引さが出ると取引先を失う。", imbalanced: "内面の偏りが強引さを極限化し、取引先を失いやすくなり収入が途絶えやすい。" },
  天禄星: { balanced: "堅実な蓄積で金運安定。内面のバランスが安全策と適度な挑戦のバランスを取り、成長も止まらない。", moderate: "堅実な蓄積で金運安定。健康と経済が生存の二大現実で、地味な積み重ねの努力が財を成す。安全策に逃げすぎると成長が止まる。", imbalanced: "内面の偏りが安全策への逃避を極限化し、成長が止まりやすくなる。" },
  天将星: { balanced: "強い権力と金運。内面のバランスが器を大きくし、波の頂点でも底辺でも人脈を失わない。", moderate: "強い権力と金運。上下動の大きい人生で、波の頂点と底辺で最大エネルギーが発揮される。器が小さいと独占的になり人脈を失う。", imbalanced: "内面の偏りが独占的になりやすく人脈を失って金運も停滞する。" },
  天堂星: { balanced: "観察力で堅実に稼ぐ。内面のバランスが諦念を健全な慎重さに変え、地に足の着いた収入を安定させる。", moderate: "観察力で堅実に稼ぐ。退気のエネルギーで派手なことを嫌い、地に足の着いた収入を好む。諦念が強すぎると機会を逃す。", imbalanced: "内面の偏りが諦念を極限化し、機会を逃しがちで収入が停滞する。" },
  天胡星: { balanced: "感性で稼ぐ時期。内面のバランスが感性と現実感覚のバランスを取り、発明発見で確実に財を成す。", moderate: "感性で稼ぐ時期。有から無を感知して無から新たな有を作る才能で、発明発見やアイデアの世界で才を発揮する。ただし現実逃避すると金運が流れる。", imbalanced: "内面の偏りが現実逃避を極限化し、金運が流れやすくなる。" },
  天極星: { balanced: "精神的な豊かさが先行するが、内面のバランスが現実的な金運にも目を向けさせ、環境に恵まれれば安定する。", moderate: "精神的な豊かさが先行し、現実的な金運は後回しになりやすい。自力で現実を作れず環境依存のため、環境に恵まれれば安定するが、自分から計画的に財を築くのは難しい。", imbalanced: "内面の偏りが精神への逃避を極限化し、現実的な金運が後回しになりやすい。" },
  天庫星: { balanced: "蓄積と探究のチャンス。内面のバランスが執着を健全な探究心に変え、社会的有用性を見失わずに財を成す。", moderate: "蓄積と探究のチャンス。単一志向で突き進む探究心が財を成すが、連結のない思考で社会的有用性を見失うと資金が固定化する。執着しすぎると縛られやすくなる。", imbalanced: "内面の偏りが執着を極限化し、資金が固定化され縛られやすく金運が動かなくなる。" },
  天馳星: { balanced: "点的今の連続で目の前のことに全力を注ぐ。内面のバランスが複数の収入源をうまく並行させ、持続力の限界も補う。", moderate: "点的今の連続で目の前のことに全力を注ぐ。分裂・分離の本性で複数の収入源を並行できるが、一つに集中すると持続力に限界がある。名誉や財にとらわれないさっぱりとした金運。", imbalanced: "内面の偏りが分裂を極限化し、複数の収入源がすべて中途半端になり金運が安定しない。" }
};
const energyFortuneLove = {
  天報星: { balanced: "恋愛の選択肢が広がる。内面のバランスがきまぐれを抑え、一つに絞る判断力を与える。", moderate: "恋愛の選択肢が広がるが、きまぐれで気持ちがふらふらしやすい。一つに絞るのが課題だが、本人に自覚がないため、相手が受け入れるかが鍵。", imbalanced: "内面の偏りがきまぐれを極限化し、気持ちが定まりにくく関係が不安定になりやすい。" },
  天印星: { balanced: "無自覚に相手の必要性を察知して惹きつける時期。内面のバランスが依存を抑え、今の縁を健全に育てる。", moderate: "無自覚に相手の必要性を察知して惹きつける時期。ただし依存しすぎると重く感じられる。今の縁を堅実に育てるのが鍵。", imbalanced: "内面の偏りが依存を極限化し、相手を重く感じさせて距離を置かれる。" },
  天貴星: { balanced: "品が魅力で好印象。内面のバランスが不安を乗り越えさせ、適度な高望みで良縁を引き寄せる。", moderate: "品が魅力で好印象だが、ピュアな自意識の裏側にある不安を見せられない。高望みしすぎると相手を遠ざける。", imbalanced: "内面の偏りが不安を極限化し、高望みして相手を遠ざけがちになる。" },
  天恍星: { balanced: "華やかさで注目を集める。内面のバランスが刺激への衝動を抑え、冒険しても関係を安定させる。", moderate: "華やかさで注目を集めるが、肉体の揺らぎが色事や冒険に向かいやすい。刺激を求めすぎると関係が不安定になる。", imbalanced: "内面の偏りが刺激への欲求を極限化し、色事や冒険に走り関係が不安定になりやすい。" },
  天南星: { balanced: "一本気で純粋なアプローチが実る時期。内面のバランスが強引さを抑え、一度交われば長く続く縁になる。", moderate: "一本気で純粋なアプローチが実る時期。ただし自分を曲げられない不器用さが摩擦を生み、強引さが出ると相手を引かせる。一度交われば長く続く縁になる。", imbalanced: "内面の偏りが強引さを極限化し、不器用さが摩擦を生み続けて相手を引かせる。" },
  天禄星: { balanced: "安定した関係を築きやすい。内面のバランスが安全策と適度な冒険のバランスを取り、マンネリを防ぐ。", moderate: "安定した関係を築きやすい。自己保身の中庸バランスで無難な相手選びをするが、冒険を避けて変化を恐れるとマンネリになる。", imbalanced: "内面の偏りが安全策への逃避を極限化し、マンネリになりやすく関係が停滞しやすい。" },
  天将星: { balanced: "主導権を握りやすい。内面のバランスが自我を健全なリーダーシップに変え、相手を尊重できる。", moderate: "主導権を握りやすい。自我が強く自分の意志を押し通すが、内実は子供のように無邪気で寂しがり屋な面がある。相手を従わせようとすると衝突する。", imbalanced: "内面の偏りが自我を極限化し、相手を従わせようとして衝突が絶えない。" },
  天堂星: { balanced: "落ち着いた観察で良い縁を引き寄せる。内面のバランスが自制心と適度な情熱のバランスを取り、相手を不安にさせない。", moderate: "落ち着いた観察で良い縁を引き寄せる。間断の気で年齢差のある関係で燃焼しやすい。自制心が強いが、冷めると相手を不安にする。", imbalanced: "内面の偏りが自制心を行き過ぎさせ、冷めると相手を不安にさせやすく関係が揺らぎやすくなる。" },
  天胡星: { balanced: "感受性が豊かでロマンチック。内面のバランスが現実感覚も保ち、誤解を招かずに関係を築ける。", moderate: "感受性が豊かでロマンチック。美意識が強く人を疑わないが、時系列的な秩序を欠く発想で誤解を招きやすい。現実を離れた発想ゆえに関係が崩れやすい。", imbalanced: "内面の偏りが現実逃避を極限化し、関係が崩れやすくなる。" },
  天極星: { balanced: "受け身だが、内面のバランスが環境に合わせつつ自分から動く意識も与え、縁を掴みやすくなる。", moderate: "受け身で縁を掴みにくいが、環境に合わせて心を作るため恵まれた環境では自然に縁が入る。自分から動く意識と、環境依存から抜け出す主体性が必要。", imbalanced: "内面の偏りが受身を極限化し、環境依存から抜け出せず縁を掴めない。" },
  天庫星: { balanced: "過去の縁を引きずりやすいが、内面のバランスが執着を健全な深掘りに変え、新たな縁も入れる。", moderate: "過去の縁を引きずりやすい。連結のない一筋の探究心で相手に固執するが、自分なりのバランス感覚で違和感を排除しようとする。執着を手放すと新たな縁が入る。", imbalanced: "内面の偏りが執着を極限化し、過去の縁に固執して新たな縁が入りにくくなる。" },
  天馳星: { balanced: "瞬発的な魅力で急接近する。内面のバランスが点的今の連続でも持続的な感情を作り、気分屋に映らない。", moderate: "瞬発的な魅力で急接近するが、点的今の連続で固定された持続的な感情を作らない。こだわりを持たないさっぱりとした精神が相手には気分屋に映る。", imbalanced: "内面の偏りが分裂を極限化し、持続的な感情を作りにくく相手に気分屋に映りやすくなる。" }
};
const energyFortuneWork = {
  天報星: { balanced: "複数の仕事が同時に回る。内面のバランスが優先順位を明確にし、前例のない分野で効率的に力を発揮する。", moderate: "複数の仕事が同時に回るが、まとまりに欠ける。前例のない新しい分野で力を発揮するが、優先順位の明確化と小刻みの連結が必要。", imbalanced: "内面の偏りが分散を極限化し、複数の仕事が中途半端になり成果が出にくい。" },
  天印星: { balanced: "裏方で力を発揮する時期。内面のバランスが着実な準備に持続力を与え、一つ一つを確実に成果に繋げる。", moderate: "人の目に触れないところで事の原因を作り出す時期。準備と観察の星なので、表舞台より裏方で力を発揮する。一つ一つを着実に消化することが成果に繋がる。", imbalanced: "内面の偏りが裏方への逃避を極限化し、表舞台に出にくく成果が見えにくい。" },
  天貴星: { balanced: "試練によって磨かれる時期。内面のバランスがプライドを適度に保ち、教える立場でチームからも信頼される。", moderate: "試練によって磨かれる時期。積み重ね型の学習力で綿密に準備し、教える立場で評価される。ただし飛躍した発想には限界があり、プライドが高すぎるとチームから浮く。", imbalanced: "内面の偏りがプライドを極限化し、チームから浮いて孤立しやすくなる。" },
  天恍星: { balanced: "現状打破のチャンス。内面のバランスが刺激への衝動を抑え、新しい分野で確実に成長を加速する。", moderate: "現状打破のチャンス。脱皮したくなる想念が新しい分野への転職や冒険を促す。分岐点を乗り越えると成長が加速するが、刺激を追いすぎると腰が落ち着かない。", imbalanced: "内面の偏りが刺激への欲求を極限化し、腰が落ち着かず転職を繰り返しやすい。" },
  天南星: { balanced: "新しい世界を切り開く時期。内面のバランスが批判力を建設的な改革に変え、協力者を失わない。", moderate: "内的世界への固執が前進力となり、新しい世界を切り開く時期。古いものを廃し独創的な思考力で改革を推し進める。ただし環境を無視した批判力で協力者を失うことも。", imbalanced: "内面の偏りが批判力を極限化し、協力者を失って孤立しやすくなる。" },
  天禄星: { balanced: "堅実に実績を積める時期。内面のバランスが用心深さと適度な挑戦のバランスを取り、発明発見にも繋げる。", moderate: "堅実に実績を積める時期。職人として積み重ねた経験が評価され、経験則に基づく未来予測力で安定した成果を出す。用心深さが発明や発見につながることも。変化に弱く新しい挑戦を避けがち。", imbalanced: "内面の偏りが用心深さを行き過ぎさせ、新しい挑戦を避けがちで成長が止まりやすい。" },
  天将星: { balanced: "強いリーダーシップで成果を出す。内面のバランスが周囲を押し付けず、創造と破壊のバランスを取って次元を上げる。", moderate: "強いリーダーシップで成果を出す。極まることで転換を作り出し、創造と破壊を繰り返しながら次元を上げる。ただし周囲を押し付けると反発を招き、強すぎる運勢が協力者に負担をかけることも。", imbalanced: "内面の偏りが押し付けを極限化し、反発を招いて協力者に負担をかける。" },
  天堂星: { balanced: "観察と分析で確実に成果を出す。内面のバランスが諦念を健全な慎重さに変え、単独行動でも伸びしろを活かせる。", moderate: "観察と分析で確実に成果を出す。自制心による出処進退のわきまえがあり、単独行動で力を発揮する。ただし諦念が強すぎると伸びしろを消す。", imbalanced: "内面の偏りが諦念を極限化し、伸びしろを消しがちで挑戦から遠ざかりやすい。" },
  天胡星: { balanced: "感性を活かした仕事で光る。内面のバランスが集中力と休憩のバランスを取り、先見性のある成果を安定して出す。", moderate: "感性を活かした仕事で光る。無から何かを作り出す能力と異常な集中力で先見性のある成果を出す。ただし精神が肉体を追い込みやすく、際限のない集中で体調を崩しやすい。", imbalanced: "内面の偏りが集中を極限化し、際限のない集中で体調を崩して仕事が続けにくくなる。" },
  天極星: { balanced: "精神性が深まり回帰作用で異次元への飛翔力が増す。内面のバランスが行動力も与え、計画的に動く主体性を発揮できる。", moderate: "精神性が深まり回帰作用で異次元への飛翔力が増すが、行動力が不足しがち。環境に合わせて力を発揮するが、自分から未来を志向して計画的に動く主体性が必要。", imbalanced: "内面の偏りが行動力の不足を極限化し、自分から動けず主体性が弱くなる。" },
  天庫星: { balanced: "蓄積と研究で成果が出る。内面のバランスが執着を健全な探究に変え、過去のやり方に固執せず変化にも対応する。", moderate: "蓄積と研究で成果が出る。連結のない一筋の探究心で深く掘り下げ、中庸力で本質を感知する。ただし過去のやり方に固執すると変化に遅れ、とらわれたものに縛られやすくなる。", imbalanced: "内面の偏りが固執を極限化し、過去のやり方に固執して縛られやすく変化に遅れやすくなる。" },
  天馳星: { balanced: "外動内静でよく働き動き回る。内面のバランスが異質な分野の作業を効率的に並行させ、持続力の限界も補う。", moderate: "外動内静でよく働き動き回る。分裂・分離の本性で異質な分野の作業を並行してこなす。点的今に全力を注ぐが、一つに集中すると持続力に限界がある。動けない環境だと体調を崩しやすい。", imbalanced: "内面の偏りが分裂を極限化し、一つに集中すると持続力が限界に達しやすく、動けない環境だと体調を崩しやすくなる。" }
};

// 五行関係による運勢の補正テキスト
function getGogyoRelationText(relA, relB) {
  const relations = [];
  const relNames = { 0: "比和", 1: "相生", 2: "相剋", 3: "反剋" };
  [relA, relB].forEach((r) => {
    if (r === "相生") relations.push("相生（生じられる・助けられる）関係で、運気が自然に伸びる");
    if (r === "比和") relations.push("比和（同質）関係で、力は増すが刺激に欠ける");
    if (r === "相剋") relations.push("相剋（剋される）関係で、摩擦や抵抗が出やすい");
    if (r === "反剋") relations.push("反剋（剋する）関係で、環境を変える力があるが消耗しやすい");
  });
  return relations.length > 0 ? relations.join("。") + "。" : "";
}

function analyzeYearlyFortune(day, pillars, taiun, currentAge, thisYear, balanceType) {
  const currentTaiun = taiun.periods.find((p) => currentAge >= p.age && currentAge <= p.ageTo);
  const yp = getYearPillarForYear(thisYear);
  const yearStar = getMainStar(day.stem, yp.stem);
  const yearEnergy = getEnergyStar(day.stem, yp.branch);
  const taiunStar = currentTaiun ? getMainStar(day.stem, currentTaiun.stem) : null;
  const taiunEnergy = currentTaiun ? getEnergyStar(day.stem, currentTaiun.branch) : null;

  // 天中殺判定
  const tenchusatsu = getTenchusatsu(day.index);
  const isYearTenchu = isTenchusatsuYear(yp.branch, tenchusatsu);
  const isTaiunTenchu = currentTaiun ? isTenchusatsuYear(currentTaiun.branch, tenchusatsu) : false;

  // 位相法（年運の地支と宿命）
  const yearTopo = analyzeBranchTopology(yp.branch, pillars, yp.stem);
  const taiunTopo = currentTaiun ? analyzeBranchTopology(currentTaiun.branch, pillars, currentTaiun.stem) : [];

  // 五行関係（日干と年運・大運の天干）
  const dayEl = elements[stems.indexOf(day.stem)];
  const yearEl = elements[stems.indexOf(yp.stem)];
  const taiunEl = currentTaiun ? elements[stems.indexOf(currentTaiun.stem)] : null;
  const yearRel = gogyoRelation[dayEl][yearEl];
  const taiunRel = taiunEl ? gogyoRelation[dayEl][taiunEl] : null;

  // 金運・恋愛運・仕事運の構築
  const isGood = (star) => {
    const goodStars = ["禄存星", "司禄星", "石門星", "玉堂星", "牽牛星"];
    return goodStars.includes(star);
  };

  const moneyText = (() => {
    const yearPart = isGood(yearStar) || yearRel === "相生"
      ? pickByBalance(starFortuneMoney[yearStar].good, balanceType)
      : pickByBalance(starFortuneMoney[yearStar].bad, balanceType);
    const taiunPart = taiunStar ? (isGood(taiunStar) || taiunRel === "相生"
      ? pickByBalance(starFortuneMoney[taiunStar].good, balanceType)
      : pickByBalance(starFortuneMoney[taiunStar].bad, balanceType)) : "";
    const energyPart = pickByBalance(energyFortuneMoney[yearEnergy.name], balanceType);
    const tenchuPart = isYearTenchu ? "天中殺年中は金運が不安定。大きな投資や買い物は避け、現状維持と整理に徹するのが無難。" : "";
    const topoGo = yearTopo.filter((r) => r.group === "合法");
    const topoSan = yearTopo.filter((r) => r.group === "散法");
    const topoPart = [];
    if (topoGo.length > 0) topoPart.push("位相法の合法（" + topoGo.map((r) => r.name).join("・") + "）が金運の支えになる");
    if (topoSan.length > 0) topoPart.push("位相法の散法（" + topoSan.map((r) => r.name).join("・") + "）に注意。金銭トラブルや契約の崩れに気をつけろ");
    return [yearPart, taiunPart && `大運「${taiunStar}」: ${taiunPart}`, `年運十二大従星「${yearEnergy.name}」: ${energyPart}`, tenchuPart, topoPart.length > 0 ? topoPart.join("。") + "。" : ""].filter(Boolean).join(" ");
  })();

  const loveText = (() => {
    const yearPart = yearRel === "相生" || yearRel === "比和"
      ? pickByBalance(starFortuneLove[yearStar].good, balanceType)
      : pickByBalance(starFortuneLove[yearStar].bad, balanceType);
    const taiunPart = taiunStar ? (taiunRel === "相生" || taiunRel === "比和"
      ? pickByBalance(starFortuneLove[taiunStar].good, balanceType)
      : pickByBalance(starFortuneLove[taiunStar].bad, balanceType)) : "";
    const energyPart = pickByBalance(energyFortuneLove[yearEnergy.name], balanceType);
    const tenchuPart = isYearTenchu ? "天中殺年中の恋愛は縁が不安定。新たな関係のスタートは避け、既存の関係を見直す時期。" : "";
    const topoGo = yearTopo.filter((r) => r.group === "合法");
    const topoSan = yearTopo.filter((r) => r.group === "散法");
    const topoPart = [];
    if (topoGo.length > 0) topoPart.push("位相法の合法（" + topoGo.map((r) => r.name).join("・") + "）が恋愛運を後押しする");
    if (topoSan.length > 0) topoPart.push("位相法の散法（" + topoSan.map((r) => r.name).join("・") + "）で関係の摩擦や別れに注意");
    return [yearPart, taiunPart && `大運「${taiunStar}」: ${taiunPart}`, `年運十二大従星「${yearEnergy.name}」: ${energyPart}`, tenchuPart, topoPart.length > 0 ? topoPart.join("。") + "。" : ""].filter(Boolean).join(" ");
  })();

  const workText = (() => {
    const yearPart = isGood(yearStar) || yearRel === "相生"
      ? pickByBalance(starFortuneWork[yearStar].good, balanceType)
      : pickByBalance(starFortuneWork[yearStar].bad, balanceType);
    const taiunPart = taiunStar ? (isGood(taiunStar) || taiunRel === "相生"
      ? pickByBalance(starFortuneWork[taiunStar].good, balanceType)
      : pickByBalance(starFortuneWork[taiunStar].bad, balanceType)) : "";
    const energyPart = pickByBalance(energyFortuneWork[yearEnergy.name], balanceType);
    const tenchuPart = isYearTenchu ? "天中殺年中は仕事の変化や拡大より整理・準備向き。転職や独立は天中殺明けが無難。" : "";
    const topoGo = yearTopo.filter((r) => r.group === "合法");
    const topoSan = yearTopo.filter((r) => r.group === "散法");
    const topoPart = [];
    if (topoGo.length > 0) topoPart.push("位相法の合法（" + topoGo.map((r) => r.name).join("・") + "）が仕事運の追い風になる");
    if (topoSan.length > 0) topoPart.push("位相法の散法（" + topoSan.map((r) => r.name).join("・") + "）で職場的人間関係のトラブルに注意");
    return [yearPart, taiunPart && `大運「${taiunStar}」: ${taiunPart}`, `年運十二大従星「${yearEnergy.name}」: ${energyPart}`, tenchuPart, topoPart.length > 0 ? topoPart.join("。") + "。" : ""].filter(Boolean).join(" ");
  })();

  // 総合スコア（0-100）極端化・ドメイン別重み付け
  let moneyScore = 50, loveScore = 50, workScore = 50;

  // 星ごとのドメイン別重み（金運/恋愛/仕事）— 星によって得意不得意を分ける
  const starDomainWeights = {
    "貫索星": { money: 22, love: -8,  work: 18 },
    "石門星": { money: 12, love: 18,  work: 14 },
    "鳳閣星": { money: -6, love: 25,  work: -10 },
    "調舒星": { money: -12, love: 20, work: -14 },
    "禄存星": { money: 16, love: 22,  work: 8 },
    "司禄星": { money: 24, love: -4,  work: 20 },
    "車騎星": { money: 6,  love: 18,  work: 16 },
    "牽牛星": { money: 18, love: -10, work: 24 },
    "龍高星": { money: -14, love: 22, work: -16 },
    "玉堂星": { money: 14, love: 6,   work: 22 }
  };

  // 年運星の影響
  const yw = starDomainWeights[yearStar] || { money: 0, love: 0, work: 0 };
  moneyScore += yw.money; loveScore += yw.love; workScore += yw.work;

  // 大運星の影響（やや弱め）
  if (taiunStar) {
    const tw = starDomainWeights[taiunStar] || { money: 0, love: 0, work: 0 };
    moneyScore += Math.round(tw.money * 0.7); loveScore += Math.round(tw.love * 0.7); workScore += Math.round(tw.work * 0.7);
  }

  // 五行関係性のドメイン別影響
  if (yearRel === "相生") { moneyScore += 12; loveScore += 20; workScore += 14; }
  if (yearRel === "比和") { moneyScore += 6; loveScore += 4; workScore += 8; }
  if (yearRel === "相剋") { moneyScore -= 18; loveScore -= 14; workScore -= 12; }
  if (yearRel === "反剋") { moneyScore -= 8; loveScore -= 12; workScore -= 14; }
  if (taiunRel === "相生") { moneyScore += 8; loveScore += 14; workScore += 8; }
  if (taiunRel === "相剋") { moneyScore -= 12; loveScore -= 8; workScore -= 12; }

  // 十二大従星のドメイン別影響
  const energyDomainWeights = {
    "天貴星": { money: 12, love: 6,  work: 14 },
    "天南星": { money: 8,  love: 14, work: 10 },
    "天禄星": { money: 16, love: 8,  work: 12 },
    "天将星": { money: 14, love: 10, work: 16 },
    "天堂星": { money: 10, love: 16, work: 6 },
    "天印星": { money: 4,  love: 12, work: 6 },
    "天報星": { money: -12, love: -6, work: -10 },
    "天胡星": { money: -8, love: -14, work: -8 },
    "天極星": { money: -10, love: -8, work: -14 },
    "天馳星": { money: -6, love: -12, work: -10 },
    "天庫星": { money: 14, love: 4,  work: 12 },
    "天恍星": { money: -4, love: -8, work: -6 }
  };
  const ew = energyDomainWeights[yearEnergy.name] || { money: 0, love: 0, work: 0 };
  moneyScore += ew.money; loveScore += ew.love; workScore += ew.work;

  // 天中殺のドメイン別影響（恋愛への打撃が最大）
  if (isYearTenchu) { moneyScore -= 16; loveScore -= 28; workScore -= 14; }
  if (isTaiunTenchu) { moneyScore -= 8; loveScore -= 14; workScore -= 8; }

  // 位相法のドメイン別影響
  const topoGoCount = yearTopo.filter((r) => r.group === "合法").length;
  const topoSanCount = yearTopo.filter((r) => r.group === "散法").length;
  moneyScore += topoGoCount * 10 - topoSanCount * 6;
  loveScore += topoGoCount * 12 - topoSanCount * 10;
  workScore += topoGoCount * 8 - topoSanCount * 8;

  // 日干五行のドメイン別影響（命式の土・金は金運に強い、水は恋愛に強いなど）
  const gogyoDomainBonus = {
    "木": { money: -4, love: 8,  work: 6 },
    "火": { money: 4,  love: 10, work: -4 },
    "土": { money: 12, love: -6, work: 10 },
    "金": { money: 10, love: -8, work: 8 },
    "水": { money: -6, love: 14, work: 2 }
  };
  const gd = gogyoDomainBonus[dayEl] || { money: 0, love: 0, work: 0 };
  moneyScore += gd.money; loveScore += gd.love; workScore += gd.work;

  // 天中殺+相剋のダブルパンチ
  if (isYearTenchu && yearRel === "相剋") { moneyScore -= 8; loveScore -= 12; workScore -= 8; }
  // 良い星+相生のダブルボーナス
  const goodStars = ["禄存星", "司禄星", "石門星", "玉堂星", "牽牛星"];
  if (goodStars.includes(yearStar) && yearRel === "相生") { moneyScore += 6; loveScore += 6; workScore += 6; }

  moneyScore = Math.max(5, Math.min(98, moneyScore));
  loveScore = Math.max(5, Math.min(98, loveScore));
  workScore = Math.max(5, Math.min(98, workScore));

  return {
    thisYear,
    yp,
    yearStar,
    yearEnergy,
    taiunStar,
    taiunEnergy,
    currentTaiun,
    isYearTenchu,
    isTaiunTenchu,
    yearRel,
    taiunRel,
    yearTopo,
    taiunTopo,
    moneyText,
    loveText,
    workText,
    moneyScore,
    loveScore,
    workScore
  };
}

// === 今日の運勢・今月の運勢 ===
// 金運・恋愛運・仕事運ドメインの重み（日運・月運・月別カレンダー共通）
const starDomainWeights = {
  "貫索星": { money: 22, love: -8, work: 18 },
  "石門星": { money: 12, love: 18, work: 14 },
  "鳳閣星": { money: -6, love: 25, work: -10 },
  "調舒星": { money: -12, love: 20, work: -14 },
  "禄存星": { money: 16, love: 22, work: 8 },
  "司禄星": { money: 24, love: -4, work: 20 },
  "車騎星": { money: 6, love: 18, work: 16 },
  "牽牛星": { money: 18, love: -10, work: 24 },
  "龍高星": { money: -14, love: 22, work: -16 },
  "玉堂星": { money: 14, love: 6, work: 22 }
};
const energyDomainWeights = {
  "天貴星": { money: 12, love: 6, work: 14 },
  "天南星": { money: 8, love: 14, work: 10 },
  "天禄星": { money: 16, love: 8, work: 12 },
  "天将星": { money: 14, love: 10, work: 16 },
  "天堂星": { money: 10, love: 16, work: 6 },
  "天印星": { money: 4, love: 12, work: 6 },
  "天報星": { money: -12, love: -6, work: -10 },
  "天胡星": { money: -8, love: -14, work: -8 },
  "天極星": { money: -10, love: -8, work: -14 },
  "天馳星": { money: -6, love: -12, work: -10 },
  "天庫星": { money: 14, love: 4, work: 12 },
  "天恍星": { money: -4, love: -8, work: -6 }
};

// スコア計算（年運と同じロジックを縮小適用）
function calcScore(star, energyName, rel, isTenchu, topo) {
  let money = 50, love = 50, work = 50;
  const sw = starDomainWeights[star] || { money: 0, love: 0, work: 0 };
  money += sw.money; love += sw.love; work += sw.work;
  if (rel === "相生") { money += 12; love += 20; work += 14; }
  else if (rel === "比和") { money += 6; love += 4; work += 8; }
  else if (rel === "相剋") { money -= 18; love -= 14; work -= 12; }
  else if (rel === "反剋") { money -= 8; love -= 12; work -= 14; }
  const ew = energyDomainWeights[energyName] || { money: 0, love: 0, work: 0 };
  money += ew.money; love += ew.love; work += ew.work;
  if (isTenchu) { money -= 16; love -= 28; work -= 14; }
  const goCount = topo.filter(r => r.group === "合法").length;
  const sanCount = topo.filter(r => r.group === "散法").length;
  money += goCount * 10 - sanCount * 6;
  love += goCount * 12 - sanCount * 10;
  work += goCount * 8 - sanCount * 8;
  return {
    money: Math.max(5, Math.min(98, money)),
    love: Math.max(5, Math.min(98, love)),
    work: Math.max(5, Math.min(98, work))
  };
}

// 今年の月別運気カレンダー
function analyzeMonthCalendar(day, pillars, tenchusatsu, year) {
  const dayEl = elements[stems.indexOf(day.stem)];
  const months = [];
  for (let m = 1; m <= 12; m++) {
    const d = new Date(year, m - 1, 10);
    const yp = getYearPillar(d);
    const mp = getMonthPillar(d, stems.indexOf(yp.stem));
    const star = getMainStar(day.stem, mp.stem);
    const energyStar = getEnergyStar(day.stem, mp.branch);
    const rel = gogyoRelation[dayEl][elements[stems.indexOf(mp.stem)]];
    const isTenchu = isTenchusatsuYear(mp.branch, tenchusatsu);
    const topo = analyzeBranchTopology(mp.branch, pillars, mp.stem);
    const scores = calcScore(star, energyStar.name, rel, isTenchu, topo);
    const overall = Math.round((scores.money + scores.love + scores.work) / 3);
    const entries = [["money", "金運"], ["love", "恋愛運"], ["work", "仕事運"]];
    const best = entries.reduce((a, b) => scores[b[0]] > scores[a[0]] ? b : a);
    const worst = entries.reduce((a, b) => scores[b[0]] < scores[a[0]] ? b : a);
    months.push({
      month: m,
      pillar: mp,
      star,
      energy: energyStar.name,
      rel,
      isTenchu,
      scores,
      overall,
      best: best[1],
      bestScore: scores[best[0]],
      worst: worst[1],
      worstScore: scores[worst[0]]
    });
  }
  return months;
}

// 人生の運気曲線（年運55%×大運45%のブレンド）
function buildFortuneCurve(day, pillars, taiun, tenchusatsu, birthYear, currentAge) {
  const dayEl = elements[stems.indexOf(day.stem)];
  const goodStars = ["貫索星", "石門星", "禄存星", "司禄星", "牽牛星", "玉堂星"];
  const badStars = ["調舒星", "龍高星", "車騎星"];
  const goodEnergy = ["天貴星", "天南星", "天禄星", "天将星", "天堂星"];
  const badEnergy = ["天報星", "天胡星", "天極星", "天馳星"];

  function scorePillar(stem, branch) {
    const star = getMainStar(day.stem, stem);
    const eStar = getEnergyStar(day.stem, branch);
    const rel = gogyoRelation[dayEl][elements[stems.indexOf(stem)]];
    const isTenchu = isTenchusatsuYear(branch, tenchusatsu);
    const topo = analyzeBranchTopology(branch, pillars, stem);
    let s = 50;
    if (goodStars.includes(star)) s += 10;
    if (badStars.includes(star)) s -= 8;
    if (rel === "相生") s += 8;
    else if (rel === "比和") s += 3;
    else if (rel === "相剋") s -= 8;
    else if (rel === "反剋") s -= 5;
    if (goodEnergy.includes(eStar.name)) s += 5;
    if (badEnergy.includes(eStar.name)) s -= 5;
    if (isTenchu) s -= 10;
    s += topo.filter(r => r.group === "合法").length * 4 - topo.filter(r => r.group === "散法").length * 4;
    return Math.max(10, Math.min(95, s));
  }

  const taiunScoreByAge = {};
  (taiun.periods || []).forEach((p) => {
    const s = scorePillar(p.stem, p.branch);
    for (let a = p.age; a <= p.ageTo; a++) taiunScoreByAge[a] = s;
  });

  const maxAge = 90;
  const points = [];
  for (let age = 0; age <= maxAge; age++) {
    const yp = getYearPillarForYear(birthYear + age);
    const ys = scorePillar(yp.stem, yp.branch);
    const ts = taiunScoreByAge[age] !== undefined ? taiunScoreByAge[age] : 50;
    points.push({
      age,
      year: birthYear + age,
      score: Math.round(ys * 0.55 + ts * 0.45),
      isTenchu: isTenchusatsuYear(yp.branch, tenchusatsu)
    });
  }
  return points;
}

// 運気曲線をSVGグラフに描画
function buildFortuneCurveSVG(points, currentAge, turningPoints) {
  const W = 760, H = 230, PL = 38, PR = 14, PT = 18, PB = 30;
  const iw = W - PL - PR, ih = H - PT - PB;
  const maxAge = points[points.length - 1].age || 90;
  const x = (age) => PL + (age / maxAge) * iw;
  const y = (score) => PT + (1 - score / 100) * ih;

  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.age).toFixed(1)},${y(p.score).toFixed(1)}`).join(" ");
  const area = `${path} L${x(maxAge).toFixed(1)},${(PT + ih).toFixed(1)} L${PL},${(PT + ih).toFixed(1)} Z`;

  const grid = [25, 50, 75].map((v) =>
    `<line x1="${PL}" y1="${y(v)}" x2="${W - PR}" y2="${y(v)}" class="fc-grid"/><text x="${PL - 6}" y="${y(v) + 4}" class="fc-ytext" text-anchor="end">${v}</text>`
  ).join("");
  const xlabels = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90].filter(a => a <= maxAge).map((a) =>
    `<text x="${x(a)}" y="${H - 8}" class="fc-xtext" text-anchor="middle">${a}歳</text>`
  ).join("");

  // 天中殺の年を帯で表示
  let tenchuBands = "";
  let bandStart = null;
  points.forEach((p, i) => {
    if (p.isTenchu && bandStart === null) bandStart = p.age;
    const isLast = i === points.length - 1;
    if (bandStart !== null && (!p.isTenchu || isLast)) {
      const endAge = p.isTenchu ? p.age + 1 : p.age;
      tenchuBands += `<rect x="${x(bandStart)}" y="${PT}" width="${x(endAge) - x(bandStart)}" height="${ih}" class="fc-tenchu-band"/>`;
      bandStart = null;
    }
  });

  // 現在位置・最高・最低・転機
  const cur = points[Math.min(currentAge, maxAge)];
  const best = points.reduce((a, b) => b.score > a.score ? b : a);
  const worst = points.reduce((a, b) => b.score < a.score ? b : a);
  const markers = (turningPoints || []).filter(tp => tp.age >= 0 && tp.age <= maxAge).map((tp) => {
    const p = points[tp.age];
    return `<circle cx="${x(tp.age)}" cy="${y(p.score)}" r="4" class="fc-tp-dot"><title>${tp.age}歳（${tp.year}年）${tp.type}</title></circle>`;
  }).join("");

  return `<svg viewBox="0 0 ${W} ${H}" class="fortune-curve-svg" role="img" aria-label="人生の運気曲線">
    <defs>
      <linearGradient id="fcArea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ff70a6" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#ff70a6" stop-opacity="0.02"/>
      </linearGradient>
    </defs>
    ${tenchuBands}
    ${grid}
    <path d="${area}" fill="url(#fcArea)"/>
    <path d="${path}" class="fc-line"/>
    ${markers}
    <line x1="${x(cur.age)}" y1="${PT}" x2="${x(cur.age)}" y2="${PT + ih}" class="fc-current-line"/>
    <circle cx="${x(cur.age)}" cy="${y(cur.score)}" r="5" class="fc-current-dot"/>
    <text x="${x(cur.age)}" y="${y(cur.score) - 10}" class="fc-label" text-anchor="middle">現在（${cur.age}歳）</text>
    <circle cx="${x(best.age)}" cy="${y(best.score)}" r="4" class="fc-best-dot"/>
    <text x="${Math.max(PL + 20, Math.min(W - PR - 40, x(best.age)))}" y="${Math.max(PT + 4, y(best.score) - 10)}" class="fc-label fc-best" text-anchor="middle">◎ ${best.age}歳</text>
    <circle cx="${x(worst.age)}" cy="${y(worst.score)}" r="4" class="fc-worst-dot"/>
    <text x="${Math.max(PL + 20, Math.min(W - PR - 40, x(worst.age)))}" y="${Math.min(PT + ih - 2, y(worst.score) + 16)}" class="fc-label fc-worst" text-anchor="middle">▲ ${worst.age}歳</text>
    ${xlabels}
  </svg>`;
}

function analyzeDailyMonthlyFortune(day, pillars, tenchusatsu, balanceType) {
  const now = new Date();
  const todayPillar = getDayPillar(now);
  const yearPillar = getYearPillar(now);
  const monthPillar = getMonthPillar(now, stems.indexOf(yearPillar.stem));

  // 日運・月運の主星と従星
  const dayStar = getMainStar(day.stem, todayPillar.stem);
  const dayEnergy = getEnergyStar(day.stem, todayPillar.branch);
  const monthStar = getMainStar(day.stem, monthPillar.stem);
  const monthEnergy = getEnergyStar(day.stem, monthPillar.branch);

  // 五行関係
  const dayEl = elements[stems.indexOf(day.stem)];
  const todayEl = elements[stems.indexOf(todayPillar.stem)];
  const monthEl_el = elements[stems.indexOf(monthPillar.stem)];
  const dayRel = gogyoRelation[dayEl][todayEl];
  const monthRel = gogyoRelation[dayEl][monthEl_el];

  // 天中殺判定
  const isDayTenchu = isTenchusatsuYear(todayPillar.branch, tenchusatsu);
  const isMonthTenchu = isTenchusatsuYear(monthPillar.branch, tenchusatsu);

  // 位相法
  const dayTopo = analyzeBranchTopology(todayPillar.branch, pillars, todayPillar.stem);
  const monthTopo = analyzeBranchTopology(monthPillar.branch, pillars, monthPillar.stem);

  const dayScores = calcScore(dayStar, dayEnergy.name, dayRel, isDayTenchu, dayTopo);
  const monthScores = calcScore(monthStar, monthEnergy.name, monthRel, isMonthTenchu, monthTopo);

  // アドバイス生成
  function buildAdvice(star, energyName, rel, isTenchu, scores, period) {
    const parts = [];
    const goodStars = ["禄存星", "司禄星", "石門星", "玉堂星", "牽牛星"];

    if (isTenchu) {
      parts.push(`${period}は天中殺中。大きな決断や新しいことを始めるのは避け、整理と準備に徹するのが無難です。`);
    } else if (rel === "相生" || rel === "比和") {
      parts.push(`${period}は運気の追い風がある時期。積極的に動くことで良い結果が期待できます。`);
    } else if (rel === "相剋" || rel === "反剋") {
      parts.push(`${period}は摩擦や抵抗が出やすい時期。無理をせず、慎重に行動するのが安全です。`);
    } else {
      parts.push(`${period}は平凡な運気。日常を着実に過ごし、コンディションを整えるのに適しています。`);
    }

    // 星別の具体的アドバイス
    const starAdvice = {
      "貫索星": "自分のペースを守り、一つのことに集中するのが吉。",
      "石門星": "人との交流を大切にすると運が開ける。",
      "鳳閣星": "楽しさや表現力を活かすと良い流れが来る。",
      "調舒星": "感性を大切にしつつ、感情の波に注意。",
      "禄存星": "人に親切にすると自分にも良いことが返ってくる。",
      "司禄星": "コツコツ積み重ねることが成果につながる。",
      "車騎星": "行動力が鍵。思い切って動くのが吉。",
      "牽牛星": "品位と責任を大切にすると評価が上がる。",
      "龍高星": "変化を受け入れ、柔軟に対応するのが吉。",
      "玉堂星": "学びや知識を活かすと良い結果が出る。"
    };
    if (starAdvice[star]) parts.push(starAdvice[star]);

    // スコア別のドメインアドバイス
    const domains = [
      { name: "金運", score: scores.money },
      { name: "恋愛運", score: scores.love },
      { name: "仕事運", score: scores.work }
    ];
    const best = domains.reduce((a, b) => a.score > b.score ? a : b);
    const worst = domains.reduce((a, b) => a.score < b.score ? a : b);

    if (best.score >= 65) {
      parts.push(`${best.name}が特に好調（${best.score}点）。この分野で積極的に動くのが効果的です。`);
    }
    if (worst.score <= 35) {
      parts.push(`${worst.name}には注意（${worst.score}点）。無理をせず、守りに入るのが賢明です。`);
    }

    return parts.join(" ");
  }

  const dayAdvice = buildAdvice(dayStar, dayEnergy.name, dayRel, isDayTenchu, dayScores, "今日");
  const monthAdvice = buildAdvice(monthStar, monthEnergy.name, monthRel, isMonthTenchu, monthScores, "今月");

  // 日付フォーマット
  const todayStr = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
  const monthStr = `${now.getFullYear()}年${now.getMonth() + 1}月`;

  return {
    today: {
      date: todayStr,
      pillar: todayPillar,
      star: dayStar,
      energy: dayEnergy,
      rel: dayRel,
      isTenchu: isDayTenchu,
      scores: dayScores,
      advice: dayAdvice
    },
    monthly: {
      month: monthStr,
      pillar: monthPillar,
      star: monthStar,
      energy: monthEnergy,
      rel: monthRel,
      isTenchu: isMonthTenchu,
      scores: monthScores,
      advice: monthAdvice
    }
  };
}

// 大運・年運の星を分かりやすく解説する関数
function starToPlainDesc(starName, isTenchu, rel, period) {
  const starDesc = {
    "貫索星": {
      title: "自分の道を貫く時期",
      desc: "自分の信念を大切にして、周りに流されずに進む時期。一人で始めたことが評価されやすいです。",
      good: "自分のやりたい仕事を貫いて認められる、一人で始めたことが評価される",
      bad: "頑固になりすぎて周りと対立する、人のアドバイスを聞かずに失敗する",
      neutral: "今の仕事や関係を深めつつ、自分のペースを守るのが正解"
    },
    "石門星": {
      title: "人とのつながりが鍵の時期",
      desc: "協力やチームワークが成果を生む時期。人との出会いが運を呼び込みます。",
      good: "新しいコミュニティで大切な人脈ができる、チームで大きなプロジェクトを成功させる",
      bad: "人間関係のトラブルに巻き込まれる、グループ内の対立で板挟みになる",
      neutral: "交流会に参加して来年に向けた人脈を育む、今の仲間との関係を深める"
    },
    "鳳閣星": {
      title: "楽しさと表現力が広がる時期",
      desc: "明るさや表現力が運を呼び込む時期。自分を楽しませることが、結果的に運を開きます。",
      good: "SNSの発信が評価されて仕事につながる、趣味が収入になる",
      bad: "遊びすぎて健康やお金を損なう、だらけすぎて仕事に支障が出る",
      neutral: "週末は趣味を楽しみつつ平日はしっかり働くバランスが取れる"
    },
    "調舒星": {
      title: "感受性が鋭くなる時期",
      desc: "感性や直感が冴える一方、感情の波にも注意が必要。クリエイティブな作業に向いています。",
      good: "ひらめいたアイデアが評価される、クリエイティブな仕事で成果を出す",
      bad: "些細なことで怒って人間関係を悪化させる、感情の波で仕事が手につかない",
      neutral: "日記や一人の時間で自分の感情を整理する内省の期間"
    },
    "禄存星": {
      title: "愛情と奉仕が運を呼ぶ時期",
      desc: "人に親切にすることで自分にも良いことが巡ってくる時期。優しさが運を連れてきます。",
      good: "後輩を指導して自分の評価も上がる、人に尽くしたことが形になって返ってくる",
      bad: "人に尽くしすぎて自分が疲弊する、いい人になりすぎて利用される",
      neutral: "お世話になった人に挨拶回りをして関係を深める"
    },
    "司禄星": {
      title: "蓄積と堅実さが報われる時期",
      desc: "コツコツ積み重ねたことが評価される時期。地道な努力が花を開かせます。",
      good: "長年続けた勉強が資格試験合格につながる、地道な努力が昇進に結びつく",
      bad: "変化を恐れてチャンスを逃す、安全策ばかり取って成長がない",
      neutral: "貯金や基盤作りを着実に進め、来年の飛躍に備える"
    },
    "車騎星": {
      title: "行動力が試される時期",
      desc: "動いて結果を出すことが求められる時期。思い切って動く人が報われます。",
      good: "営業成績でトップを取る、コンテストに応募して入賞する",
      bad: "焦って失敗する、勢いで契約して後で条件が悪いことに気づく",
      neutral: "体力作りから始め、来年の勝負に備える"
    },
    "牽牛星": {
      title: "名誉と責任が訪れる時期",
      desc: "評価される一方で、責任も重くなる時期。やりがいとプレッシャーが表裏一体です。",
      good: "昇進して役職がつき、やりがいと充実感を感じる、表彰される",
      bad: "責任が重すぎて潰されそうになる、スケジュール管理ができずチームが混乱する",
      neutral: "地道に実績を積み上げて「次は任せよう」と言われる"
    },
    "龍高星": {
      title: "変革と冒険の時期",
      desc: "環境が大きく変わる可能性がある時期。変化を恐れず飛び込む人が成果をつかみます。",
      good: "未経験の業界に転職して活躍し始める、新しい分野に挑戦して成功する",
      bad: "引っ越し・転職・別れが同時に起きて心の余裕がない、変化が多すぎて疲弊する",
      neutral: "趣味を一つ変えてみるなど、小さな冒険から始める"
    },
    "玉堂星": {
      title: "学びと知恵が評価される時期",
      desc: "知識や学習が成果につながる時期。学んだことが自信になり、自信が運を呼びます。",
      good: "取得した資格が活きる部署に異動する、専門知識が評価されて仕事が増える",
      bad: "理屈ばかりで行動が遅れる、考えすぎてチャンスを逃す",
      neutral: "オンライン講座を受講し、来年に向けたスキルを身につける"
    }
  };

  // 従星（十二大従星）の分かりやすい解説
  const energyDesc = {
    "天貴星": { title: "品性と役割意識を磨く時期", desc: "自分の役割を見つけ、品と向上心を大切にする時期です。" },
    "天南星": { title: "内なる想いを形にする時期", desc: "自分の主張を行動に変え、新しい道を開く時期です。" },
    "天禄星": { title: "コツコツ積み重ねて安定を築く時期", desc: "堅実な積み重ねで将来の安定を作る時期です。" },
    "天将星": { title: "大きな変化を生み出す時期", desc: "創造と破壊の波が訪れ、新しいものを生み出す時期です。" },
    "天堂星": { title: "一歩下がって協調する時期", desc: "自制心を持ち、周囲と協調することで道が開ける時期です。" },
    "天恍星": { title: "現状を打破し飛び込む時期", desc: "新しい環境に飛び込み、自分を変える時期です。" },
    "天印星": { title: "目の前の現実に集中する時期", desc: "今の環境に適応し、準備を整える時期です。" },
    "天報星": { title: "前例のない道を切り開く時期", desc: "変化と直感力で新しい道を作る時期です。" },
    "天胡星": { title: "感受性と集中力が高まる時期", desc: "鋭い感性で無から有を生み出す時期です。" },
    "天極星": { title: "環境に合わせて持続する時期", desc: "柔軟に環境に適応し、心を整える時期です。" },
    "天庫星": { title: "一つのことに集中して探究する時期", desc: "一つの分野を深く掘り下げ、専門性を高める時期です。" },
    "天馳星": { title: "動きの中で変化を受け入れる時期", desc: "変化の多い中で静けさを保ち、柔軟に生きる時期です。" }
  };

  const relText = {
    "相生": "あなたを後押しする関係",
    "比和": "同じ性質が重なり勢いが増す関係",
    "相剋": "ぶつかり合い摩擦を生む関係",
    "反剋": "予期せぬ逆風が吹く関係"
  };

  const info = starDesc[starName];
  if (!info) return null;

  let tone = "neutral";
  if (isTenchu) {
    tone = "bad";
  } else if (rel === "相生" || rel === "比和") {
    tone = "good";
  } else if (rel === "相剋" || rel === "反剋") {
    tone = "bad";
  }

  return {
    title: info.title,
    desc: info.desc,
    example: info[tone],
    relText: rel ? relText[rel] || rel : "",
    isTenchu
  };
}

function buildYearlyConcreteDescription(yf, simple) {
  const parts = [];
  const yearStarName = yf.yearStar;
  const taiunStarName = yf.taiunStar || "";

  // 大運×年運の星の組み合わせで「今年はこんな年」を生成
  const starComboMeaning = {
    "貫索星": {
      good: "自分の信念を貫いて新しい道を切り開く年。独立や転職を決断し、周囲の反対を押し切って自分の方向性を貫く。",
      bad: "頑固さが裏目に出て孤立しがちな年。周囲のアドバイスを聞かず自分のやり方に固執して人間関係が悪化する。",
      neutral: "自分のペースでコツコツ進めるのが正解の年。大きな変化を求めず、今の仕事や関係を深めることに集中する。"
    },
    "石門星": {
      good: "人とのつながりが拡がり、協力して大きな成果を出せる年。新しいコミュニティに参加し、そこで出会った人と共同プロジェクトを立ち上げる。",
      bad: "人間関係のトラブルに巻き込まれやすい年。友人の喧嘩に巻き込まれたり、グループ内の対立で板挟みになる。",
      neutral: "人脈を広める基礎作りの年。業界の交流会に参加し、名刺交換を重ねて来年に向けた人脈を蓄える。"
    },
    "鳳閣星": {
      good: "表現力が光り、楽しさが運を呼ぶ年。SNSで発信した内容がバズったり、趣味が仕事につながる。",
      bad: "遊びすぎて生活が乱れる年。毎週飲み会で健康を損ねたり、交際費がかさんで貯金が減る。",
      neutral: "バランス良く楽しみながら成果も出せる年。週末は趣味を楽しみつつ、平日はしっかり仕事をこなす。"
    },
    "調舒星": {
      good: "感受性が鋭くなり、クリエイティブな成果が出せる年。ひらめきで新しいアイデアを提案し、評価される。",
      bad: "感情の波が激しく、人と衝突しやすい年。些細なことで怒って上司に反発し、評価を下げる。",
      neutral: "自分の感情と向き合う内省の年。日記をつけたり、カウンセリングを受けて自分を見つめ直す。"
    },
    "禄存星": {
      good: "愛情と奉仕が好循環を生む年。後輩を親身に指導し、その後輩が成果を出して自分の評価も上がる。",
      bad: "人に尽くしすぎて自分が疲弊する年。同僚の仕事を手伝いすぎて自分の仕事が回らなくなる。",
      neutral: "人への感謝を形にする年。お世話になった人に挨拶回りをし、関係を深める。"
    },
    "司禄星": {
      good: "蓄積した努力が実を結ぶ年。何年も続けた勉強が認められ、資格試験に一発で合格する。",
      bad: "変化を恐れてチャンスを逃す年。転職の誘いがあるのに「今の職場が安心」と断り、後で後悔する。",
      neutral: "堅実に基盤を固める年。貯金を着実に増やし、保険を見直して万全の体制を作る。"
    },
    "車騎星": {
      good: "行動力が爆発し、勝負に出るのに最適な年。コンテストに応募して入賞、または営業成績でトップを取る。",
      bad: "焦って失敗しやすい年。勢いで契約して後で条件が悪いことに気づく、スピード違反で捕まる。",
      neutral: "体力作りから始める年。ジムに通い始め、体力をつけてから来年の勝負に備える。"
    },
    "牽牛星": {
      good: "名誉と責任が同時に訪れ、ステップアップの年。昇進して役職がつき、やりがいとプレッシャーを同時に感じる。",
      bad: "責任が重すぎて潰されそうになる年。プロジェクトリーダーに任命されるが、スケジュール管理ができずチームが混乱する。",
      neutral: "実績を積み上げて評価を得る年。地道に成果を出し続け、上司から「次は任せよう」と言われる。"
    },
    "龍高星": {
      good: "変革のチャンスが訪れ、冒険が成功する年。未経験の業界に転職し、新しいスキルを覚えて活躍し始める。",
      bad: "変化が多すぎて落ち着かない年。引っ越し、転職、別れが同時に起きて心の余裕がなくなる。",
      neutral: "小さな変化から始める年。趣味を一つ変えてみる、通勤ルートを変えてみるなど、小さな冒険を楽しむ。"
    },
    "玉堂星": {
      good: "学びが評価につながり、知恵を活かせる年。取得した資格が活きる部署に異動し、専門性を発揮する。",
      bad: "理屈ばかりで行動が遅れる年。あれこれ考えすぎてチャンスを逃し、結局何も始められない。",
      neutral: "知識を蓄える勉強の年。オンライン講座を受講し、来年に向けたスキルを身につける。"
    }
  };

  // 年運星と相性関係からgood/bad/neutralを判定
  const yearRel = yf.yearRel;
  const taiunRel = yf.taiunRel;
  const isTenchu = yf.isYearTenchu || yf.isTaiunTenchu;
  let tone = "neutral";
  if (isTenchu) {
    tone = "bad";
  } else if ((yearRel === "相生" || yearRel === "比和") && (taiunRel === "相生" || taiunRel === "比和" || !taiunRel)) {
    tone = "good";
  } else if (yearRel === "相剋" || yearRel === "反剋" || taiunRel === "相剋" || taiunRel === "反剋") {
    tone = "bad";
  }

  const starInfo = starComboMeaning[yearStarName];
  if (starInfo) {
    const desc = starInfo[tone];
    if (desc) parts.push(desc);
  }

  // 位相法から具体的な出来事を追加
  const allTopo = [...(yf.taiunTopo || []).map((r) => ({ ...r, source: "大運" })), ...yf.yearTopo.map((r) => ({ ...r, source: "年運" }))];
  const goResults = allTopo.filter((r) => r.group === "合法");
  const sanResults = allTopo.filter((r) => r.group === "散法");

  if (goResults.length > 0) {
    const goNames = goResults.map((r) => r.name);
    const topoExamples = [];
    if (goNames.includes("支合")) topoExamples.push("特定の人と強い縁で結ばれる（仕事で意気投合するパートナーに出会う）");
    if (goNames.includes("三合会局")) topoExamples.push("三方から協力が集まり大きなことが成就する（複数の支援者に後押しされて独立する）");
    if (goNames.includes("大半会")) topoExamples.push("グループや組織の力で飛躍する（チーム全体が表彰され、自分も評価される）");
    if (goNames.includes("納音")) topoExamples.push("異なる要素が融合して新しい形になる（別々の趣味を組み合わせて新しい仕事を生み出す）");
    if (goNames.includes("律音")) topoExamples.push("過去と同じパターンが再び巡り、今度はうまくいく（以前失敗した企画を改良して成功させる）");
    if (goNames.includes("方三位")) topoExamples.push("専門性が認められる（特定分野の知識が求められ、コンサル依頼が来る）");
    if (topoExamples.length) {
      parts.push(simple ? `人との縁：${topoExamples.slice(0, 2).join("／")}` : `位相法の協力関係から：${topoExamples.join("／")}`);
    }
  }

  if (sanResults.length > 0) {
    const sanNames = sanResults.map((r) => r.name);
    const sanExamples = [];
    if (sanNames.includes("対冲")) sanExamples.push("予期しない変化や対立が起きる（突然の人事異動、あるいは親しい人と意見が対立する）");
    if (sanNames.includes("天剋地冲")) sanExamples.push("天と地の両方で変化が起きる大転換（仕事と家庭が同時に大きく変わる）");
    if (sanNames.includes("害法")) sanExamples.push("誤解や損失に注意（言葉の行き違いで取引先を怒らせる）");
    if (sanNames.includes("破法")) sanExamples.push("関係の亀裂や約束の破れ（契約寸前で相手が白紙にする）");
    if (sanNames.includes("自刑")) sanExamples.push("自分自身との葛藤（やりたいことが複数あって決断できない）");
    if (sanExamples.length) {
      parts.push(simple ? `注意ポイント：${sanExamples.slice(0, 2).join("／")}` : `位相法の摩擦要素から：${sanExamples.join("／")}`);
    }
  }

  // 天中殺の具体的な内容
  if (isTenchu) {
    const tenchuParts = [];
    if (yf.isTaiunTenchu && yf.isYearTenchu) {
      tenchuParts.push(simple
        ? "大運も年運も天中殺なので、特に何も始めない年。転職や結婚などの大きな決断は避け、整理と準備に徹する。"
        : "大運・年運ともに天中殺で、運気の空白期間。転職・結婚・独立などの大きな決断は避け、身辺整理と準備に徹する。過去の未整理事項（契約の見直し、人間関係の断捨離）を片付けるのに適した時期。");
    } else if (yf.isYearTenchu) {
      tenchuParts.push(simple
        ? "今年は年運が天中殺なので、新しいことを始めるには不向きな年。新しいプロジェクトの立ち上げは来年に回し、今は準備と体力作りに専念する。"
        : "年運が天中殺で、ご縁が不安定になりやすい年。新しいプロジェクトの立ち上げは来年に回し、今は準備と体力作りに専念する。既存の関係を見直し、本当に信頼できる人を再確認する時期。");
    } else if (yf.isTaiunTenchu) {
      tenchuParts.push(simple
        ? "大運が天中殺の時期なので、大きな変化は避ける年。独立や転職は時期が明けてからにし、今は基礎固めに集中する。"
        : "大運が天中殺の時期で、10年周期の運気が空白状態。独立や転職は時期が明けてからにし、今は基礎固めに集中する。この時期に蓄えた力が、天中殺明けと同時に一気に花開く。");
    }
    if (tenchuParts.length) parts.push(tenchuParts.join(""));
  }

  // 大運と年運の星の組み合わせによる相乗効果
  if (taiunStarName && taiunStarName !== yearStarName && !isTenchu) {
    const comboAdvice = {
      "貫索星|石門星": "自立心と協調性のバランスが問われる年。自分の意見を持ちつつ、人の意見も取り入れることで成果が出る。",
      "石門星|貫索星": "人脈を活かしつつ自分の軸を保つ年。周囲に流されず、自分の信念に合う人だけと深く関わるのが成功の鍵。",
      "鳳閣星|玉堂星": "楽しさと学びが両立する年。趣味から学びにつながるような展開が期待できる。",
      "玉堂星|鳳閣星": "知識を楽しく活かせる年。学んだことを発表したり教えたりすることで評価が高まる。",
      "禄存星|司禄星": "奉仕と蓄積がセットで報われる年。人に親切にしながら、自分の資産も着実に増える。",
      "司禄星|禄存星": "堅実な蓄積の上に愛情が乗る年。貯金や基盤作りをしつつ、周囲に感謝を伝えることで運が上がる。",
      "車騎星|牽牛星": "行動力が名誉につながる年。動いて成果を出すことで、周囲から評価される。",
      "牽牛星|車騎星": "責任ある立場で行動力を発揮する年。リーダーとして先頭に立つことで結果を出せる。",
      "龍高星|調舒星": "変革と感受性が組み合わさる年。環境の変化を感性で乗り越え、新しい自分を発見する。",
      "調舒星|龍高星": "感性の変化が行動変化を生む年。今まで感じなかったことに興味を持ち、新しい世界に踏み出す。"
    };
    const key1 = `${taiunStarName}|${yearStarName}`;
    const key2 = `${yearStarName}|${taiunStarName}`;
    if (comboAdvice[key1]) parts.push(comboAdvice[key1]);
    else if (comboAdvice[key2]) parts.push(comboAdvice[key2]);
  }

  return parts;
}

function buildYearlySummary(yf, simple) {
  const parts = [];

  // 大運と年運の星
  const taiunStarName = yf.taiunStar || "不明";
  const yearStarName = yf.yearStar;
  const taiunEnergyName = yf.taiunEnergy ? yf.taiunEnergy.name : "";
  const yearEnergyName = yf.yearEnergy.name;

  // 天中殺
  const tenchuStatus = [];
  if (yf.isTaiunTenchu) tenchuStatus.push("大運が天中殺");
  if (yf.isYearTenchu) tenchuStatus.push("年運が天中殺");

  // 五行関係
  const relText = {
    "相生": "順調に流れる追い風の関係",
    "比和": "同質の力が重なり、勢いが増す関係",
    "相剋": "ぶつかり合い、摩擦や変化を生む関係",
    "反剋": "予期せぬ抵抗や逆風が吹く関係"
  };

  // 星の性格傾向
  const starTendency = {
    "貫索星": "自立と信念が前面に出る時期",
    "石門星": "協調と人脈が鍵を握る時期",
    "鳳閣星": "表現と楽しさが広がる時期",
    "調舒星": "感受性と反抗心が強まる時期",
    "禄存星": "愛情と奉仕が運を呼ぶ時期",
    "司禄星": "蓄積と堅実さが報われる時期",
    "車騎星": "行動力と勝負が求められる時期",
    "牽牛星": "名誉と責任が重くのしかかる時期",
    "龍高星": "変革と冒険のチャンスが来る時期",
    "玉堂星": "学びと知恵が評価される時期"
  };

  // 従星の傾向
  const energyTendency = {
    "天貴星": "自意識が試練で磨かれ役割意識へ変わる時期（品と向上心）",
    "天南星": "内的世界の主張が前進力となり新しい世界を作る時期（不屈の改革エネルギー）",
    "天禄星": "自己保身の中庸バランスで安定を築く時期（堅実な積み重ねと未来予測）",
    "天将星": "気が極まり転換を作り出す時期（創造と破壊の波動）",
    "天堂星": "退気の自制心で一歩下がり道を譲る時期（間断の気と単独行動）",
    "天恍星": "現状打破と脱皮の時期（離郷と冒険の衝動）",
    "天印星": "目の前の現実に適応し準備する時期（無自覚な察知力）",
    "天報星": "前例のない新しい道を作る時期（変化と直観力）",
    "天胡星": "時間と場所を超越した発想で無から有を作る時期（感受性と集中力）",
    "天極星": "現実の無・気の有で環境に心を作られ持続する時期（格差なき一次元思考と回帰作用）",
    "天庫星": "異次元の世界を進み連結のない探究心で突き進む時期（中庸力と単一志向）",
    "天馳星": "霊魂が宇宙空間に帰り点的今の連続で生きる時期（外動内静と分裂・分離）"
  };
  const energyTendencySimple = {
    "天貴星": "自分の役割を見つけ、品性を磨く時期",
    "天南星": "内なる想いを行動に変え、新しい道を開く時期",
    "天禄星": "コツコツ積み重ねて安定を築く時期",
    "天将星": "大きな変化が起き、新しいものを生み出す時期",
    "天堂星": "一歩下がって周囲と協調する時期",
    "天恍星": "現状を打破し、新しい環境に飛び込む時期",
    "天印星": "目の前の現実に集中し、準備を整える時期",
    "天報星": "前例のない道を切り開く時期",
    "天胡星": "感受性が鋭くなり、集中力で成果を出す時期",
    "天極星": "環境に合わせて心を整え、持続力を高める時期",
    "天庫星": "一つのことに集中して探究する時期",
    "天馳星": "動きの中で静けさを保ち、変化を受け入れる時期"
  };

  // 総合スコア
  const avgScore = Math.round((yf.moneyScore + yf.loveScore + yf.workScore) / 3);

  const energyTendencyMap = simple ? energyTendencySimple : energyTendency;
  let overallTone = "";
  if (simple) {
    if (avgScore >= 70) overallTone = "全体的に運気が良く、積極的に動くといい時期です";
    else if (avgScore >= 55) overallTone = "だいたい順調です。油断せずコツコツ進めるのがちょうどいい時期です";
    else if (avgScore >= 40) overallTone = "良いことと悪いことが混ざる時期。メリハリをつけて動くのがコツです";
    else overallTone = "運気が低迷しやすい時期です。無理をせず、自分を労わりながら守りを固めましょう";
    const taiunTendencyText = starTendency[taiunStarName] || (taiunStarName === "不明" ? "大運の影響がまだ始まっていない、または終わった時期" : "");
    parts.push(`今は10年周期の流れとして「${taiunTendencyText}」、今年1年の流れとして「${starTendency[yearStarName] || ""}」が来ています。${overallTone}。`);
    // === 運気の相性（シンプル） ===
    const taiunRelText = yf.taiunRel ? relText[yf.taiunRel] : "大運の影響が外れた時期";
    const yearRelText = relText[yf.yearRel] || "";
    parts.push(`自分との相性は、10年周期が「${taiunRelText}」、今年は「${yearRelText}」。${yf.taiunRel === "相生" && yf.yearRel === "相生" ? "どちらも追い風で、流れに乗りやすい絶好のタイミングです。" : yf.taiunRel === "相剋" || yf.yearRel === "相剋" ? "摩擦が含まれるため、順調に見えても突然の壁や方向転換がありえます。" : yf.taiunRel === "比和" || yf.yearRel === "比和" ? "勢いは増しますが、偏りが強くなりすぎないよう注意が必要です。" : "標準的な流れで、星の性質を総合的に判断する時期です。"}`);
  } else {
    if (avgScore >= 70) overallTone = "総じて運勢が良好で、積極的に動くべき時期です";
    else if (avgScore >= 55) overallTone = "概ね順調ですが、油断せず地道に積み重ねるのが良い時期です";
    else if (avgScore >= 40) overallTone = "一長一短の時期で、メリハリをつけて立ち回る必要があります";
    else overallTone = "厳しい運勢の時期で、守りを固め、無理を避けるのが賢明です";
    const taiunTendencyText = starTendency[taiunStarName] || (taiunStarName === "不明" ? "大運の影響がまだ始まっていない、または終わった時期" : "");
    parts.push(`今は10年周期の運気として「${taiunTendencyText}」、今年1年の運気として「${starTendency[yearStarName] || ""}」が流れています。${overallTone}。`);
    // === 運気の相性 ===
    const taiunRelText = yf.taiunRel ? relText[yf.taiunRel] : "大運の影響が外れた時期";
    const yearRelText = relText[yf.yearRel] || "";
    parts.push(`自分との相性は、10年周期が「${taiunRelText}」、今年は「${yearRelText}」。${yf.taiunRel === "相生" && yf.yearRel === "相生" ? "どちらも追い風で、流れに乗りやすい絶好のタイミングです。" : yf.taiunRel === "相剋" || yf.yearRel === "相剋" ? "摩擦が含まれるため、順調に見えても突然の壁や方向転換がありえます。" : yf.taiunRel === "比和" || yf.yearRel === "比和" ? "勢いは増しますが、偏りが強くなりすぎないよう注意が必要です。" : "標準的な流れで、星の性質を総合的に判断する時期です。"}`);
  }

  // === ライフステージの傾向 ===
  const energyDesc = [];
  if (taiunEnergyName && energyTendencyMap[taiunEnergyName]) energyDesc.push(`10年周期のテーマは「${energyTendencyMap[taiunEnergyName]}」`);
  if (energyTendencyMap[yearEnergyName]) energyDesc.push(`今年のテーマは「${energyTendencyMap[yearEnergyName]}」`);
  if (energyDesc.length) parts.push(energyDesc.join("、") + "です。");

  // === 注意が必要な時期 ===
  if (tenchuStatus.length > 0) {
    if (simple) {
      parts.push(`今は注意が必要な時期です。新しいことを始めるより、整理や準備、見直しに適したタイミングです。無理に勝負すると苦しくなりやすいです。いらないものを手放すのに適した時期です。`);
    } else {
      parts.push(`現在は注意が必要な時期です。新しく何かを始めるより、整理・準備・見直しに適したタイミング。無理に勝負すると手に入れたものの維持で苦しくなりやすいです。不要なものを手放すのに適した時期です。`);
    }
  }

  // === 金運・恋愛運・仕事運の総合 ===
  const fortuneDesc = [];
  if (simple) {
    if (yf.moneyScore >= 80) fortuneDesc.push("お金の運気はかなり良く、大きな買い物や投資に踏み切っても良いタイミングです。臨時収入やボーナスにも恵まれやすい時期です");
    else if (yf.moneyScore >= 65) fortuneDesc.push("お金の運気は良く、欲しかったものを買ったり、少額から投資を始めたりするのに向いています");
    else if (yf.moneyScore >= 55) fortuneDesc.push("お金の運気はやや良めで、無駄遣いに気をつければ着実に貯蓄が増えていく時期です");
    else if (yf.moneyScore >= 45) fortuneDesc.push("お金の運気は普通です。急な出費に備えて生活費の3〜6か月分は手をつけずに残し、大きな買い物は先送りするのが無難です");
    else if (yf.moneyScore >= 30) fortuneDesc.push("お金の運気は低めです。ローンや高額な契約、人への貸し借りは避け、固定費の見直しなど節約を意識しましょう");
    else fortuneDesc.push("お金の運気はかなり低いです。大きな出費・投資・保証人になることは避け、今ある資産を守ることを最優先にしましょう");

    if (yf.loveScore >= 80) fortuneDesc.push("恋愛・人間関係の運気は絶好調で、出会いが結婚や大きな進展につながりやすい時期です");
    else if (yf.loveScore >= 65) fortuneDesc.push("恋愛や人間関係の運気は好調で、気になる人に自分から声をかけたり、飲み会や紹介の誘いに乗ると良い縁につながりやすいです");
    else if (yf.loveScore >= 55) fortuneDesc.push("恋愛・人間関係の運気はやや良く、今の関係を一歩進める（告白・同棲・プロポーズなど）のに向いた時期です");
    else if (yf.loveScore >= 45) fortuneDesc.push("恋愛や人間関係の運気は平坦です。新しい出会いを無理に探すより、今のパートナーや家族・友人に感謝を言葉で伝えると関係が長持ちします");
    else if (yf.loveScore >= 30) fortuneDesc.push("恋愛・人間関係で誤解やすれ違いが起きやすい時期です。LINEやメールだけで済ませず、直接会って話す機会を増やすと衝突を避けやすいです");
    else fortuneDesc.push("恋愛・人間関係でトラブルが起きやすい時期です。結婚や別居など大きな決断は先延ばしにし、感情的な言い合いを避けましょう");

    if (yf.workScore >= 80) fortuneDesc.push("仕事運は絶好調です。昇進や独立、新規プロジェクトの立ち上げなど大きな勝負に出るのに最適な時期です");
    else if (yf.workScore >= 65) fortuneDesc.push("仕事運は追い風です。自分から手を挙げて新しい仕事や役割に挑戦すると、実力以上の評価を得やすいでしょう");
    else if (yf.workScore >= 55) fortuneDesc.push("仕事運はやや良く、これまで積み重ねてきたことが少しずつ評価され始める時期です");
    else if (yf.workScore >= 45) fortuneDesc.push("仕事の運気は安定しています。大きな挑戦より、今の仕事を一つずつ丁寧に仕上げることが評価につながる時期です");
    else if (yf.workScore >= 30) fortuneDesc.push("仕事で足踏み感を感じやすい時期です。無理に結果を急がず、スキルアップや基礎固めに時間を使うのがおすすめです");
    else fortuneDesc.push("仕事運は厳しい時期です。転職や独立などの大きな決断は避け、今の環境で信頼関係を保つことを優先しましょう");
  } else {
    if (yf.moneyScore >= 80) fortuneDesc.push("金運はかなり良好で、大きな買い物や投資に踏み切っても良い時期です。臨時収入にも恵まれやすいでしょう");
    else if (yf.moneyScore >= 65) fortuneDesc.push("金運は良好で、欲しかったものの購入や少額投資のスタートに向いています");
    else if (yf.moneyScore >= 55) fortuneDesc.push("金運はやや良好で、無駄遣いを避ければ着実に資産が積み上がる時期です");
    else if (yf.moneyScore >= 45) fortuneDesc.push("金運は標準的です。生活費の3〜6か月分の予備資金を確保し、大きな買い物は先送りするのが無難です");
    else if (yf.moneyScore >= 30) fortuneDesc.push("金運は低調です。ローンや高額契約、貸し借りは避け、固定費の見直しを優先しましょう");
    else fortuneDesc.push("金運はかなり低調です。大きな出費・投資・保証は避け、資産保全を最優先にすべき時期です");

    if (yf.loveScore >= 80) fortuneDesc.push("恋愛・対人運は絶好調で、出会いが結婚など大きな進展につながりやすい時期です");
    else if (yf.loveScore >= 65) fortuneDesc.push("恋愛・対人運は好調で、自分から動くことで良縁を引き寄せやすい時期です");
    else if (yf.loveScore >= 55) fortuneDesc.push("恋愛・対人運はやや良好で、今の関係を一歩進めるのに向いた時期です");
    else if (yf.loveScore >= 45) fortuneDesc.push("恋愛・対人運は平坦です。新規開拓より既存の関係を大切にし、感謝を言葉にすることを意識しましょう");
    else if (yf.loveScore >= 30) fortuneDesc.push("恋愛・対人運は摩擦が起きやすく、対面での対話を増やすことで衝突を避けやすくなります");
    else fortuneDesc.push("恋愛・対人運はトラブルが起きやすく、大きな決断は先延ばしにし感情的な対立を避けるべきです");

    if (yf.workScore >= 80) fortuneDesc.push("仕事運は絶好調で、昇進・独立・新規プロジェクトなど大きな勝負に最適な時期です");
    else if (yf.workScore >= 65) fortuneDesc.push("仕事運は追い風で、新しい役割への挑戦が実力以上の評価につながりやすいでしょう");
    else if (yf.workScore >= 55) fortuneDesc.push("仕事運はやや良好で、これまでの積み重ねが評価され始める時期です");
    else if (yf.workScore >= 45) fortuneDesc.push("仕事運は安定しており、大きな挑戦より着実な仕事の積み重ねが評価につながる時期です");
    else if (yf.workScore >= 30) fortuneDesc.push("仕事運は足踏みしやすく、結果を急がずスキルアップや基礎固めに時間を使うのが得策です");
    else fortuneDesc.push("仕事運は厳しく、転職・独立などの大きな決断は避け、信頼関係の維持を優先すべき時期です");
  }
  parts.push(fortuneDesc.join("。") + "。");

  // === 人との縁の影響 ===
  if (!simple) {
    const allTopo = [...(yf.taiunTopo || []).map((r) => ({ ...r, source: "大運" })), ...yf.yearTopo.map((r) => ({ ...r, source: "年運" }))];
    const goNames = allTopo.filter((r) => r.group === "合法").map((r) => r.name);
    const sanNames = allTopo.filter((r) => r.group === "散法").map((r) => r.name);
    if (goNames.length || sanNames.length) {
      const topoParts = [];
      if (goNames.length) topoParts.push(`人との協力関係による追い風`);
      if (sanNames.length) topoParts.push(`摩擦やストレスのもとになる要素`);
      parts.push(`${topoParts.join("と")}が同時に働いています。${goNames.length > sanNames.length ? "協力関係の方が強いため、人との縁を活かせば乗り越えられます。" : sanNames.length > goNames.length ? "摩擦要素が強いため、無理をせず信頼できる人に相談するのが有効です。" : "協力と摩擦が半々なため、状況に応じて柔軟に立ち回る必要があります。"}`);
    }
  }

  // === 実績統計に基づく注意点（芸能人1,000名超のイベント時期データ分析） ===
  const statCautions = [];
  if (avgScore >= 65 && !tenchuStatus.length) {
    statCautions.push(simple
      ? "データ上、薬物・交通違反・性不祥事などのスキャンダルは運気の良い年に起きやすい傾向があります。調子が良い時ほど生まれる気の緩み・慢心が最大のリスクなので、羽目を外しすぎない意識を保ちましょう。"
      : "【統計的な傾向】芸能人500名のスキャンダル分析では、薬物・交通違反・性不祥事系のトラブルは運気低迷期ではなく「運気の良い年」に多く発生しています（発生年の平均スコアが全期間平均を上回る）。調子が良い時期ほど生まれる慢心・気の緩みこそ最大のリスク。羽目を外しすぎず、節度を保つことがこの好調期を長続きさせる鍵です。");
  } else if (avgScore < 45 && !tenchuStatus.length) {
    statCautions.push(simple
      ? "データ上、暴力・ハラスメント系のトラブルは運気の低迷期に起きやすい傾向があります。イライラや焦りからの衝動的な言動に注意してください。"
      : "【統計的な傾向】芸能人500名のスキャンダル分析では、暴力・ハラスメント系のトラブルは運気低迷期に起きやすい傾向があります。イライラや焦りからの衝動的な言動・散財が失敗の引き金になりやすいので、感情的な判断は避け、冷却期間を置いてください。");
  }
  if (tenchuStatus.length) {
    statCautions.push(simple
      ? "データ上、男女関係のトラブル（不倫問題など）は天中殺年にやや多い傾向があります。一方、出産や病気発症などの大きなイベントは天中殺年に少なく、『新しい人生イベントを避ける時期』という古典的な教えは統計とも一致しています。"
      : "また統計上、男女関係のトラブル（不倫問題など）は天中殺年にやや多く見られます（17.7% vs 基準16.7%）。一方、出産（13.7%）や病気発症（11.3%）などの大きなイベントは天中殺年に明確に少なく、『新しい人生イベントを避ける時期』という古典的な教えは1,000名超のデータとも一致しています。ご縁の空白期は関係の曖昧さが波乱を生みやすいので、誠実さを保つ意識を持ってください。");
  }
  if (avgScore < 45 && !tenchuStatus.length) {
    statCautions.push(simple
      ? "ただし低迷期は『何も起きない時期』ではありません。データ上、成功やブレイクは運気低迷期にも起きています。力を蓄えながら、動けるところは動いて大丈夫です。"
      : "一方で統計上、成功・ブレイク・結婚といったポジティブなイベントは運気低迷期にも普通に起きています（成功年のスコアはほぼ全期間平均と同じ）。低迷期は『成果が出ない時期』ではなく『仕込みの時期』と捉え、動ける領域では堅実に動くのが得策です。");
  }
  if (statCautions.length) parts.push(statCautions.join("\n"));

  // === 総合アドバイス ===
  let advice = "";
  if (simple) {
    if (avgScore >= 65 && !tenchuStatus.length) {
      advice = "この時期は積極的に動いていいタイミングです。今年の追い風に乗って、新しいことに挑戦してみましょう。";
    } else if (avgScore >= 45 && !tenchuStatus.length) {
      advice = "基本は守りながら、チャンスを見極めて動く時期です。今年の運気に合った行動をとりましょう。";
    } else if (tenchuStatus.length) {
      advice = "今は少し注意が必要な時期です。「動かないこと」が一番の戦略。整理や準備に微せて、時期が明けたらスタートダッシュに備えましょう。";
    } else {
      advice = "少し厳しい時期ですが、無理をしなければ乗り越えられます。健康と人間関係を大切にしながら、次のチャンスに備えて力を蓄えましょう。";
    }
  } else {
    if (avgScore >= 65 && !tenchuStatus.length) {
      advice = "この時期は積極的に動いて良いタイミングです。10年周期の運気の方向性を活かし、今年の追い風に乗って新しいことに挑戦しましょう。";
    } else if (avgScore >= 45 && !tenchuStatus.length) {
      advice = "基本は守りながら、チャンスを見極めて動く時期です。10年周期のテーマを意識しつつ、今年の運気に合った行動をとりましょう。";
    } else if (tenchuStatus.length) {
      advice = "注意が必要な時期は「動かないこと」が最大の戦略です。整理・準備・見直しに徹し、時期が明けた後のスタートダッシュに備えましょう。";
    } else {
      advice = "厳しい時期ですが、無理をしなければ底上げできます。健康と人間関係を最優先し、次の好機に備えて力を蓄えましょう。";
    }
  }
  parts.push(advice);

  return parts.join("\n");
}
