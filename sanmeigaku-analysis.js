// 六親法・四柱・陽占/数理・各種占技（流動/循環/気図/干合/八門/三分法/変剋律/混在）
// このファイルは app.js から分割。読み込み順序は index.html / sw.js / バッチスクリプトを参照。
// === 六親法 ===
// 干合のペア: 甲↔己, 乙↔庚, 丙↔辛, 丁↔壬, 戊↔癸
const kangouPairs = { 甲: "己", 己: "甲", 乙: "庚", 庚: "乙", 丙: "辛", 辛: "丙", 丁: "壬", 壬: "丁", 戊: "癸", 癸: "戊" };

// 相生: 生じる側 → 生じられる側
// 水生木, 木生火, 火生土, 土生金, 金生水
const seiseiMap = { 水: "木", 木: "火", 火: "土", 土: "金", 金: "水" };

function calcSixParents(dayStem, gender) {
  const dayIdx = stems.indexOf(dayStem);
  const dayEl = elements[dayIdx];
  const dayIsYang = dayIdx % 2 === 0;

  // 母親: 日干を生じる五行の干
  // 生じる五行を逆引き: dayEl を生じる五行
  const generateEl = Object.entries(seiseiMap).find(([, child]) => child === dayEl)[0];
  const generateStems = stems.filter((s) => elements[stems.indexOf(s)] === generateEl);
  // 正母: プラスマイナスが異なる干（玉堂星）
  const mother = generateStems.find((s) => (stems.indexOf(s) % 2 === 0) !== dayIsYang) || generateStems[0];
  // 偏母: プラスマイナスが同じ干（龍高星）
  const motherAlt = generateStems.find((s) => (stems.indexOf(s) % 2 === 0) === dayIsYang) || generateStems[0];

  // 父親: 母親の干合相手
  const father = kangouPairs[mother];
  // 恋人（母親の干合相手の陰陽逆）= 母親から見て車騎星 or 禄存星
  const fatherAlt = kangouPairs[mother] === stems.find((s) => elements[stems.indexOf(s)] === elements[stems.indexOf(kangouPairs[mother])] && (stems.indexOf(s) % 2 === 0) === dayIsYang)
    ? stems.find((s) => elements[stems.indexOf(s)] === elements[stems.indexOf(kangouPairs[mother])] && (stems.indexOf(s) % 2 === 0) !== dayIsYang)
    : stems.find((s) => elements[stems.indexOf(s)] === elements[stems.indexOf(kangouPairs[mother])] && (stems.indexOf(s) % 2 === 0) !== (stems.indexOf(mother) % 2 === 0));

  // 兄弟姉妹: 日干と同じ五行の干
  const siblingStems = stems.filter((s) => elements[stems.indexOf(s)] === dayEl);
  // 同性（兄弟）: 日干と同じ陰陽
  const brother = siblingStems.find((s) => (stems.indexOf(s) % 2 === 0) === dayIsYang && s !== dayStem) || siblingStems.find((s) => (stems.indexOf(s) % 2 === 0) === dayIsYang);
  // 異性（姉妹）: 日干と逆の陰陽
  const sister = siblingStems.find((s) => (stems.indexOf(s) % 2 === 0) !== dayIsYang);

  // 結婚相手: 日干の干合相手（牽牛星 or 司禄星）
  const spouse = kangouPairs[dayStem];
  // 恋人: 日干の干合相手の陰陽逆（車騎星 or 禄存星）
  const spouseEl = elements[stems.indexOf(spouse)];
  const spouseAlt = stems.find((s) => elements[stems.indexOf(s)] === spouseEl && (stems.indexOf(s) % 2 === 0) === dayIsYang && s !== spouse) || spouse;

  // 子供: 日干（または妻）が生じる干
  // 男性の場合は妻（干合相手）が生じる干、女性の場合は自分が生じる干
  const childGenSource = gender === "male" ? spouse : dayStem;
  const childEl = seiseiMap[elements[stems.indexOf(childGenSource)]];
  const childStems = stems.filter((s) => elements[stems.indexOf(s)] === childEl);
  const sourceIsYang = stems.indexOf(childGenSource) % 2 === 0;
  // 女児: 生じる側と同じ陰陽（鳳閣星）
  const daughter = childStems.find((s) => (stems.indexOf(s) % 2 === 0) === sourceIsYang);
  // 男児: 生じる側と逆の陰陽（調舒星）
  const son = childStems.find((s) => (stems.indexOf(s) % 2 === 0) !== sourceIsYang);

  return {
    mother, motherAlt, father, fatherAlt,
    brother, sister,
    spouse, spouseAlt,
    son, daughter,
    dayStem, dayEl, dayIsYang,
    motherStar: getMainStar(dayStem, mother),
    motherAltStar: getMainStar(dayStem, motherAlt),
    fatherStar: getMainStar(dayStem, father),
    brotherStar: getMainStar(dayStem, brother),
    sisterStar: getMainStar(dayStem, sister),
    spouseStar: getMainStar(dayStem, spouse),
    spouseAltStar: getMainStar(dayStem, spouseAlt),
    sonStar: getMainStar(dayStem, son),
    daughterStar: getMainStar(dayStem, daughter)
  };
}

function findStemInNatal(stem, pillars, zoukan) {
  const found = [];
  if (pillars.year.stem === stem) found.push("年干");
  if (pillars.month.stem === stem) found.push("月干");
  if (pillars.day.stem === stem) found.push("日干");
  if (zoukan.year === stem) found.push("年支蔵干");
  if (zoukan.month === stem) found.push("月支蔵干");
  if (zoukan.day === stem) found.push("日支蔵干");
  return found;
}

function getTenchusatsuPillars(tenchusatsu) {
  const map = { "戌亥": ["year"], "申酉": ["year"], "午未": ["year", "month"], "辰巳": ["month"], "寅卯": ["month", "day"], "子丑": ["day"] };
  return map[tenchusatsu] || [];
}

function getSixParentsRelation(parents, pillars, zoukan, tenchusatsu) {
  const tenchuPillars = getTenchusatsuPillars(tenchusatsu);
  const allHiddenStems = [pillars.year.stem, pillars.month.stem, pillars.day.stem, zoukan.year, zoukan.month, zoukan.day];
  const result = {};

  const checkRelation = (key, stem, label, defaultPosition) => {
    const positions = findStemInNatal(stem, pillars, zoukan);
    // 天中殺の柱にある干は無効
    const validPositions = positions.filter((p) => {
      if (p === "年干" && tenchuPillars.includes("year")) return false;
      if (p === "月干" && tenchuPillars.includes("month")) return false;
      if (p === "日干" && tenchuPillars.includes("day")) return false;
      return true;
    });
    const depth = validPositions.length === 0 ? "縁薄" : validPositions.length === 1 ? "縁あり" : validPositions.length >= 3 ? "縁濃（偏り注意）" : "縁濃";
    result[key] = { stem, label, star: getMainStar(parents.dayStem, stem), positions: validPositions, depth, defaultPosition };
  };

  checkRelation("mother", parents.mother, "正母（母親）", "月支蔵干");
  checkRelation("motherAlt", parents.motherAlt, "偏母（母親代行）", "月支蔵干");
  checkRelation("father", parents.father, "正父（父親）", "月干");
  checkRelation("fatherAlt", parents.fatherAlt, "偏父（父親代行）", "月干");
  checkRelation("brother", parents.brother, "兄弟", "なし");
  checkRelation("sister", parents.sister, "姉妹", "なし");
  checkRelation("spouse", parents.spouse, "正配偶（結婚相手）", "日支蔵干");
  checkRelation("spouseAlt", parents.spouseAlt, "偏配偶（恋人）", "日支蔵干");
  checkRelation("son", parents.son, "男児", "月干");
  checkRelation("daughter", parents.daughter, "女児", "月干");

  return result;
}

function getYearPillar(date) {
  const y = date.getFullYear();
  // 算命学では立春（2月4日頃）が年の境界
  const lichun = new Date(y, 1, setsuiriDays[1]);
  const adjusted = date < lichun ? y - 1 : y;
  // 1984年 = 甲子年
  return pillarFromIndex(adjusted - 1984);
}

function getMonthPillar(date, yearStemIndex) {
  const m = date.getMonth(); // 0=Jan, 1=Feb, ...
  const d = date.getDate();
  // 節入り日以降なら当月、未満なら前月の太陽月
  let solarMonth;
  if (d >= setsuiriDays[m]) {
    solarMonth = m;
  } else {
    solarMonth = (m - 1 + 12) % 12;
  }
  // 地支: solarMonth 0(1月/丑)→1, 1(2月/寅)→2, ..., 11(12月/子)→0
  const branchIndex = (solarMonth + 1) % 12;
  // 天干: 年干から寅月の天干を決定し、月のオフセット分を加算
  // 甲己年→丙寅(2), 乙庚年→戊寅(4), 丙辛年→庚寅(6), 丁壬年→壬寅(8), 戊癸年→甲寅(0)
  const tigerStemStart = [2, 4, 6, 8, 0][yearStemIndex % 5];
  const monthsFromTiger = (branchIndex - 2 + 12) % 12;
  const stemIndex = (tigerStemStart + monthsFromTiger) % 10;
  return { stem: stems[stemIndex], branch: branches[branchIndex] };
}

function getDayPillar(date) {
  // 基準日: 2000年1月7日 = 甲子日（ユリウス日計算で確認済み）
  const base = new Date(2000, 0, 7);
  const days = Math.round((date - base) / 86400000);
  return pillarFromIndex(days);
}

function getMainStar(dayStem, targetStem) {
  const dayIndex = stems.indexOf(dayStem);
  const targetIndex = stems.indexOf(targetStem);
  const isDayYang = dayIndex % 2 === 0;
  if (isDayYang) {
    // 陽干: 日干からの十干の差をそのまま星indexとする
    return starNames[mod(targetIndex - dayIndex, 10)];
  } else {
    // 陰干: 陰陽ペア(甲乙・丙丁・戊己・庚辛・壬癸)ごとに
    // 陰を偶数index、陽を奇数indexとして割り当てる
    const dayPair = Math.floor(dayIndex / 2);
    const targetPair = Math.floor(targetIndex / 2);
    const pairDiff = mod(targetPair - dayPair, 5);
    const isTargetYang = targetIndex % 2 === 0;
    return starNames[pairDiff * 2 + (isTargetYang ? 1 : 0)];
  }
}

// 十二大従星の算出: 胎(天報星)の開始地支
// 四柱推命の十二運と同じ原理。陽干は順行、陰干は逆行。
// 甲→酉, 乙→申, 丙→子, 丁→亥, 戊→子, 己→亥, 庚→卯, 辛→寅, 壬→午, 癸→巳
const taiStartBranch = [9, 8, 0, 11, 0, 11, 3, 2, 6, 5];

function getEnergyStar(dayStem, branch) {
  const dayIndex = stems.indexOf(dayStem);
  const branchIndex = branches.indexOf(branch);
  const isYang = dayIndex % 2 === 0;
  let stage;
  if (isYang) {
    stage = mod(branchIndex - taiStartBranch[dayIndex], 12);
  } else {
    stage = mod(taiStartBranch[dayIndex] - branchIndex, 12);
  }
  return energyStars[stage];
}

function getShiGan(dayStem, targetStem) {
  const d = stems.indexOf(dayStem);
  const t = stems.indexOf(targetStem);
  const dayEl = elements[d];
  const targetEl = elements[t];
  const sameYin = (d % 2) === (t % 2);
  const cycle = ["木", "火", "土", "金", "水"];
  const dayIdx = cycle.indexOf(dayEl);
  const targetIdx = cycle.indexOf(targetEl);
  const next = (dayIdx + 1) % 5;
  const prev = (dayIdx + 5 - 1) % 5;
  const overcome = cycle[(dayIdx + 2) % 5];
  if (dayEl === targetEl) return sameYin ? "比肩" : "劫財";
  if (targetIdx === next) return sameYin ? "食神" : "傷官";
  if (targetIdx === prev) return sameYin ? "偏印" : "正印";
  if (targetEl === overcome) return sameYin ? "偏財" : "正財";
  return sameYin ? "偏官（七殺）" : "正官";
}

function buildFourPillarsComparison(pillars, zoukan, day) {
  const rows = ["year", "month", "day"].map((key) => {
    const p = pillars[key];
    const z = zoukan[key];
    const label = key === "year" ? "年柱" : key === "month" ? "月柱" : "日柱";
    const mainStar = getMainStar(day.stem, p.stem);
    const energy = getEnergyStar(day.stem, p.branch);
    const shiGan = getShiGan(day.stem, p.stem);
    const shiGanZoukan = getShiGan(day.stem, z);
    return `<tr>
      <th>${label}</th>
      <td>${p.stem}<br><small>十神：${shiGan}</small></td>
      <td>${p.branch}<br><small>蔵干：${z}（${shiGanZoukan}）</small></td>
      <td>${energy.name}</td>
      <td>${mainStar}<br><small>${energy.name}</small></td>
    </tr>`;
  }).join("");
  return `
    <div class="result-card expert-only">
      <h3>四柱推命（三柱）と算命学の比較</h3>
      <p class="note is-small mb-12">簡易表示のため出生時刻は使用せず、年月日の三柱で比較しています。</p>
      <div class="comparison-table-wrap">
        <table class="comparison-table">
          <thead>
            <tr>
              <th>柱</th>
              <th>四柱推命・天干（十神）</th>
              <th>四柱推命・地支（蔵干）</th>
              <th>十二運</th>
              <th>算命学・主星（従星）</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>
  `;
}

// === 陽占法・数理法 ===
// 十大主星の五行マッピング
const starElementMap = ["木", "木", "火", "火", "土", "土", "金", "金", "水", "水"];
function getStarElement(starName) { return starElementMap[starNames.indexOf(starName)]; }

// 五行相生相剋の方向判定
const gogyoCycle = ["木", "火", "土", "金", "水"];
const gogyoRelation = { 木: { 木: "比和", 火: "相生", 土: "相剋", 金: "反剋", 水: "相生" }, 火: { 木: "相生", 火: "比和", 土: "相生", 金: "相剋", 水: "反剋" }, 土: { 木: "反剋", 火: "相生", 土: "比和", 金: "相生", 水: "相剋" }, 金: { 木: "相剋", 火: "反剋", 金: "比和", 土: "相生", 水: "相生" }, 水: { 木: "相生", 火: "相剋", 土: "反剋", 金: "相生", 水: "比和" } };
function getGogyoRelation(a, b) {
  if (a === b) return "比和";
  const ai = gogyoCycle.indexOf(a);
  const bi = gogyoCycle.indexOf(b);
  if ((ai + 1) % 5 === bi) return "相生(→)"; // a生b
  if ((bi + 1) % 5 === ai) return "相生(←)"; // b生a
  if ((ai + 2) % 5 === bi) return "相剋(→)"; // a剋b
  return "相剋(←)"; // b剋a
}

function relToText(rel) {
  if (rel === "比和") return "同じ性質";
  if (rel === "相生(→)") return "後押しする";
  if (rel === "相生(←)") return "後押しされる";
  if (rel === "相剋(→)") return "抑え込む";
  if (rel === "相剋(←)") return "抑え込まれる";
  return rel;
}

// === 流動法 ===
// 参考: https://sanmei-stock.com/basic/yang/flow-technique/
function analyzeRyudo(mainStars) {
  const centerEl = getStarElement(mainStars.center);
  const dirs = [
    { key: "north", label: "北（目上・親・上司）", naturalRels: ["相剋(→)", "相剋(←)", "比和"] },
    { key: "east", label: "東（社会・友人・兄弟）", naturalRels: ["相剋(→)", "相剋(←)", "比和"] },
    { key: "south", label: "南（目下・部下・子供）", naturalRels: ["相生(→)", "相生(←)"] },
    { key: "west", label: "西（配偶者・パートナー）", naturalRels: ["相生(→)", "相生(←)"] }
  ];
  return dirs.map(d => {
    const otherEl = getStarElement(mainStars[d.key]);
    const rel = getGogyoRelation(centerEl, otherEl);
    const isNatural = d.naturalRels.includes(rel);
    let advice;
    if (d.key === "north") {
      advice = isNatural
        ? "目上とぶつかりやすい、または似た性質の関係。摩擦はあるが、自分のやり方を磨くチャンスでもあります。"
        : "目上と相生の恵まれた関係。目上から応援されるか、自分が目上を支えることで信頼を得ます。依存せず自分の力も大切に。";
    } else if (d.key === "east") {
      advice = isNatural
        ? "社会と対立しやすい、または似た性質の関係。苦労はあるが、自力で成長できる環境です。"
        : "社会と相生の関係。社会に貢献して評価されるか、周りの支援を得て伸びていきます。甘えすぎず自力も意識すると良い。";
    } else if (d.key === "south") {
      advice = isNatural
        ? "目下を自然に導ける関係。部下や後輩、子供に恵まれやすいです。"
        : "目下とぶつかりやすい、または似た性質の関係。目下の運に注意が必要です。";
    } else {
      advice = isNatural
        ? "配偶者から支えられる、または自然に尽くせる関係。家庭が安定しやすいです。"
        : "配偶者とぶつかりやすい、または似た性質の関係。適度な距離感を保つことが大切です。";
    }
    return { dir: d.label, myStar: mainStars.center, myEl: centerEl, otherStar: mainStars[d.key], otherEl, rel, isNatural, advice };
  });
}

// === 循環法 ===
// 参考: https://sanmei-stock.com/basic/yang/circular-law/
function analyzeJunkan(mainStars) {
  const starKeys = ["center", "north", "south", "east", "west"];
  const stars = starKeys.map(k => mainStars[k]);
  const els = stars.map(s => getStarElement(s));

  let bestChain = [];
  let bestEnd = -1;

  for (let start = 0; start < 5; start++) {
    const chain = [start];
    let current = start;
    for (let step = 0; step < 5; step++) {
      let next = -1;
      for (let i = 0; i < 5; i++) {
        if (chain.includes(i)) continue;
        const rel = getGogyoRelation(els[current], els[i]);
        if (rel === "相生(→)") { next = i; break; }
      }
      if (next === -1) break;
      chain.push(next);
      current = next;
    }
    if (chain.length > bestChain.length) {
      bestChain = chain;
      bestEnd = current;
    }
  }

  if (bestChain.length <= 1) {
    return { poleStar: mainStars.center, chain: [], note: "性格を表す星のエネルギーの流れが見つからないため、中央の星を「ものの考え方の根幹」とします。" };
  }
  const chainStars = bestChain.map(idx => stars[idx]);
  const poleStar = stars[bestEnd];
  return {
    poleStar,
    chain: chainStars,
    note: `エネルギーの流れが「${chainStars.join(" → ")}」の順で進み、「${poleStar}」で止まります。この星が「ものの考え方の根幹」になり、人生の土台となる考え方を表します。`
  };
}

// === 東方星と南方星の関係 ===
// 参考: https://sanmei-stock.com/basic/yang/east-and-south/
function analyzeEastSouth(mainStars) {
  const eastEl = getStarElement(mainStars.east);
  const southEl = getStarElement(mainStars.south);
  const rel = getGogyoRelation(eastEl, southEl);
  let title, text;
  switch (rel) {
    case "相生(→)":
      title = "現実から理想へ（オーソドックス型）";
      text = "現実（収入・社会的地位）が理想（やりがい・夢）を後押しする関係。始めは現実やお金を大事にし、だんだん夢や理想を大切にするようになります。最終的には生きがいを大切にする人です。";
      break;
    case "相生(←)":
      title = "理想を現実化する型（起業家タイプ）";
      text = "理想（やりがい・夢）が現実（収入・社会的地位）を後押しする関係。自分の夢や理想を着々と実現の方向に持って行く人です。苦労しながら時間をかけて夢を実現する起業家タイプです。";
      break;
    case "相剋(→)":
      title = "現実優先型（サラリーマンタイプ）";
      text = "現実が理想を抑える関係。環境や現実を優先して自分の理想は妥協できる人です。組織のために理想を曲げられるサラリーマンタイプです。";
      break;
    case "相剋(←)":
      title = "理想押し込み型（デストロイヤータイプ）";
      text = "理想が現実を抑え込む関係。無理やり理想を実現させようとする気が短いタイプです。周りから迷惑がられやすいので、物の言い方に注意が必要です。";
      break;
    default:
      title = "バランスタイプ";
      text = "現実と理想が同じ性質の関係。現実と理想のバランスが取りやすいタイプですが、刺激に欠けることもあります。";
      break;
  }
  return { eastStar: mainStars.east, southStar: mainStars.south, eastEl, southEl, rel, title, text };
}

// === 気図法 ===
// 参考: https://sanmei-stock.com/basic/mathematical-technique/spirit/
function analyzeKizu(counts) {
  const vertical = (counts["水"] || 0) + (counts["火"] || 0);
  const horizontal = (counts["木"] || 0) + (counts["金"] || 0);
  const southeast = (counts["木"] || 0) + (counts["火"] || 0);
  const northwest = (counts["金"] || 0) + (counts["水"] || 0);

  let type, text;
  if (vertical > horizontal) {
    type = "学問優秀型";
    text = "縦線（北・水＋南・火）のエネルギーが横線（東・木＋西・金）を上回るため、学問に優れたタイプです。何事も積極的に学ぼうとし、研究没頭や創作活動などクリエイティブな領域で力を発揮します。";
  } else if (horizontal > vertical) {
    type = "現実社会型";
    text = "横線（東・木＋西・金）のエネルギーが縦線（北・水＋南・火）を上回るため、現実社会に強いタイプです。世渡り上手で人付き合いも卒なくこなせ、社会で生き残る術を追求し、お金儲けが得意な働き者です。";
  } else {
    type = "バランス型";
    text = "縦線と横線のエネルギーが均衡しており、学問と現実社会の両面でバランスよく活躍できるタイプです。";
  }

  let schoolAdvice;
  if (southeast > northwest) {
    schoolAdvice = "東南の合計値が高いため、私立校への進学が向いています。";
  } else if (northwest > southeast) {
    schoolAdvice = "西北の合計値が高いため、官公立校への進学が才能を伸ばす傾向が高いです。";
  } else {
    schoolAdvice = "東南と西北のバランスが取れているため、どちらの進学先でも才能を発揮できます。";
  }

  return { type, text, schoolAdvice, vertical, horizontal, southeast, northwest };
}

// === 干合法 ===
// 参考: https://sanmei-stock.com/applied/resonance/
// kangouPairs は六親法セクションで既に定義済み（line 844）

function analyzeKangou(pillars) {
  const results = [];
  const pairDefs = [
    { a: "year", b: "month", label: "年柱と月柱" },
    { a: "year", b: "day", label: "年柱と日柱" },
    { a: "month", b: "day", label: "月柱と日柱" }
  ];
  pairDefs.forEach(({ a, b, label }) => {
    const sa = pillars[a].stem, sb = pillars[b].stem;
    const ba = pillars[a].branch, bb = pillars[b].branch;
    if (kangouPairs[sa] === sb) {
      results.push({ label, type: "干合", stars: `${sa}↔${sb}`, note: `${sa}と${sb}は引き寄せ合う関係です。上の文字同士が強く引き合い、特別な縁を表します。出会うべき人との縁を意味します。` });
    }
    if (kangouPairs[sa] === sb && shigouPair[ba] === bb) {
      results.push({ label, type: "干合支合", stars: `${sa}${ba}↔${sb}${bb}`, note: `${sa}${ba}と${sb}${bb}は上も下も引き寄せ合う関係です。非常に結びつきが強い組み合わせで、思考力があり、危険を避けながら周囲と上手くやっていける人です。` });
    }
    if (kangouPairs[sa] === sb && gaiPair[ba] === bb) {
      results.push({ label, type: "干合支害", stars: `${sa}${ba}↔${sb}${bb}`, note: `${sa}${ba}と${sb}${bb}は上は引き合うのに下はぶつかり合う、複雑な関係です。表面的には惹かれ合っても、内在する摩擦やストレスを抱えやすい組み合わせです。` });
    }
  });
  return results;
}

// === 洩天地支（えいてんちし）===
// 参考: https://sanmei-stock.com/applied/eten-chishi/
function analyzeEitenchishi(pillars) {
  const results = [];
  ["year", "month", "day"].forEach(key => {
    const p = pillars[key];
    const stemEl = elements[stems.indexOf(p.stem)];
    const branchEl = branchElements[p.branch];
    const rel = getGogyoRelation(stemEl, branchEl);
    if (rel === "相生(→)") {
      const label = key === "year" ? "年柱" : key === "month" ? "月柱" : "日柱";
      results.push({ pillar: label, stem: p.stem, branch: p.branch, note: `${p.stem}${p.branch}は内面のエネルギーが自然に外面に表れやすい干支です。上の文字が下の文字を後押しする関係にあり、才能が外に発揮されやすい傾向があります。` });
    }
  });
  return results;
}

// === 調候守護神 ===
// 参考: https://sanmei-stock.com/category/basic/guardian/
function getSeasonFromMonth(month) {
  if (month >= 2 && month <= 4) return "春";
  if (month >= 5 && month <= 7) return "夏";
  if (month >= 8 && month <= 10) return "秋";
  return "冬";
}

const choukouTable = {
  "甲": { 春: { el: "火", reason: "春の木は火で発散させると良い。" }, 夏: { el: "水", reason: "夏の木は水で潤すと良い。" }, 秋: { el: "水", reason: "秋の木は金剋を水で和らげると良い。" }, 冬: { el: "火", reason: "冬の木は火で温めると良い。" } },
  "乙": { 春: { el: "火", reason: "春の木は火で発散させると良い。" }, 夏: { el: "水", reason: "夏の木は水で潤すと良い。" }, 秋: { el: "水", reason: "秋の木は金剋を水で和らげると良い。" }, 冬: { el: "火", reason: "冬の木は火で温めると良い。" } },
  "丙": { 春: { el: "水", reason: "春の火は水で潤すと良い。" }, 夏: { el: "水", reason: "夏の火は水で冷やすと良い。" }, 秋: { el: "木", reason: "秋の火は木で助けると良い。" }, 冬: { el: "木", reason: "冬の火は木で助けると良い。" } },
  "丁": { 春: { el: "水", reason: "春の火は水で潤すと良い。" }, 夏: { el: "水", reason: "夏の火は水で冷やすと良い。" }, 秋: { el: "木", reason: "秋の火は木で助けると良い。" }, 冬: { el: "木", reason: "冬の火は木で助けると良い。" } },
  "戊": { 春: { el: "火", reason: "春の土は火で温めると良い。" }, 夏: { el: "水", reason: "夏の土は水で潤すと良い。" }, 秋: { el: "火", reason: "秋の土は火で温めると良い。" }, 冬: { el: "火", reason: "冬の土は火で温めると良い。" } },
  "己": { 春: { el: "火", reason: "春の土は火で温めると良い。" }, 夏: { el: "水", reason: "夏の土は水で潤すと良い。" }, 秋: { el: "火", reason: "秋の土は火で温めると良い。" }, 冬: { el: "火", reason: "冬の土は火で温めると良い。" } },
  "庚": { 春: { el: "土", reason: "春の金は土で保護すると良い。" }, 夏: { el: "水", reason: "夏の金は水で冷やすと良い。" }, 秋: { el: "火", reason: "秋の金は火で鍛えると良い。" }, 冬: { el: "土", reason: "冬の金は土で保護すると良い。" } },
  "辛": { 春: { el: "土", reason: "春の金は土で保護すると良い。" }, 夏: { el: "水", reason: "夏の金は水で冷やすと良い。" }, 秋: { el: "火", reason: "秋の金は火で鍛えると良い。" }, 冬: { el: "土", reason: "冬の金は土で保護すると良い。" } },
  "壬": { 春: { el: "金", reason: "春の水は金で生じると良い。" }, 夏: { el: "金", reason: "夏の水は金で生じると良い。" }, 秋: { el: "火", reason: "秋の水は火で温めると良い。" }, 冬: { el: "火", reason: "冬の水は火で温めると良い。" } },
  "癸": { 春: { el: "金", reason: "春の水は金で生じると良い。" }, 夏: { el: "金", reason: "夏の水は金で生じると良い。" }, 秋: { el: "火", reason: "秋の水は火で温めると良い。" }, 冬: { el: "火", reason: "冬の水は火で温めると良い。" } }
};

function analyzeChoukou(dayStem, birthMonth) {
  const season = getSeasonFromMonth(birthMonth);
  const entry = choukouTable[dayStem];
  if (!entry) return null;
  const s = entry[season];
  return { dayStem, season, element: s.el, reason: s.reason };
}

// === 八門法 ===
// 参考: https://sanmei-stock.com/basic/mathematical-technique/hachimon/
const hachimonLayout = {
  "木": { north: "水", south: "火", east: "土", west: "金", center: "木" },
  "火": { north: "木", south: "土", east: "金", west: "水", center: "火" },
  "土": { north: "火", south: "金", east: "水", west: "木", center: "土" },
  "金": { north: "土", south: "水", east: "木", west: "火", center: "金" },
  "水": { north: "金", south: "木", east: "火", west: "土", center: "水" }
};

function analyzeHachimon(dayStem, counts) {
  const dayEl = elements[stems.indexOf(dayStem)];
  const layout = hachimonLayout[dayEl];
  if (!layout) return null;
  const positions = {
    north: counts[layout.north] || 0,
    south: counts[layout.south] || 0,
    east: counts[layout.east] || 0,
    west: counts[layout.west] || 0,
    center: counts[layout.center] || 0
  };
  const maxDir = Object.entries(positions).reduce((a, b) => b[1] > a[1] ? b : a)[0];
  const typeMap = {
    north: { name: "玄武型", text: "どんなに過保護にされても自分の本質を見失わない強さを持っています。学ぶ意欲が強く、生きていく上で必要な知識が十分にあります。人から頼りにされやすいでしょう。学者や芸術家に多いタイプです。" },
    east: { name: "青龍型", text: "攻撃精神が強く前進力があります。失敗してもへこたれない強さを持っています。後退することを知らないような性格です。サラリーマンやOLよりも商人的な世界が向いています。" },
    south: { name: "朱雀型", text: "「人を助けたい」という欲望が強くあります。誰かの役に立てるなら、環境に沿って自分を変化させることができます。必要とされることで生きがいを感じます。医者や人助けの世界に向いています。" },
    west: { name: "白虎型", text: "褒められるよりも厳しくされる方が伸びるタイプです。人から攻撃されることで成長していきます。自尊心が強く、プライドを傷つけられることで更に上へ上がろうと努力します。エンジニアや弁護士、会計士などが向いています。" },
    center: { name: "螣陀型", text: "自分自身が一番強いと感じており、何があっても動じない強さを持っています。自分自身の意思によってしか行動しません。ただし、助けられると助けられるままに流れていくため、助けられない状態に身を置くことが成功への近道です。政治家に向いています。" }
  };
  const yinYang = (positions.east + positions.south) > (positions.west + positions.north) ? "陽型" : "陰型";
  const yinYangText = yinYang === "陽型"
    ? "現実的な世界、生産的な世界で成功しやすいです。実利主義なので、実業家や起業家として大きな財を成す可能性が高いでしょう。"
    : "学者や芸術家、クリエイターなど、生産性に直結しない世界に向いています。自分の感性やインスピレーションを発信、表現することに重きをおきます。";
  const junGyo = (positions.north + positions.south) > (positions.east + positions.west) ? "順型" : "逆型";
  const junGyoText = junGyo === "順型"
    ? "前進力は弱めですが、理性が働く理論派です。"
    : "前進力が強い、行動派・攻撃派です。";
  return { layout, positions, maxDir, type: typeMap[maxDir], yinYang, yinYangText, junGyo, junGyoText };
}

// === 意識と無意識 ===
// 参考: https://sanmei-stock.com/applied/conscious-and-unconscious/
function analyzeIshiki(pillars, day) {
  const dayEl = elements[stems.indexOf(day.stem)];
  const targets = [];
  ["year", "month", "day"].forEach(key => {
    const p = pillars[key];
    if (key === "day") return; // 日干自身は除外
    const stemEl = elements[stems.indexOf(p.stem)];
    const branchEl = branchElements[p.branch];
    const stemRel = getGogyoRelation(dayEl, stemEl);
    const branchRel = getGogyoRelation(dayEl, branchEl);
    targets.push({ pillar: key === "year" ? "年柱" : "月柱", stem: p.stem, branch: p.branch, stemEl, branchEl, stemRel, branchRel });
  });
  let conscious = 0, unconscious = 0;
  targets.forEach(t => {
    if (t.stemRel === "相生(→)" || t.stemRel === "相生(←)") unconscious++;
    else conscious++;
    if (t.branchRel === "相生(→)" || t.branchRel === "相生(←)") unconscious++;
    else conscious++;
  });
  const monthBranchEl = branchElements[pillars.month.branch];
  const monthBranchRel = getGogyoRelation(dayEl, monthBranchEl);
  const monthConflict = (monthBranchRel === "相生(→)" || monthBranchRel === "相生(←)") ? "低い" : "高い";
  let summary;
  if (conscious > unconscious) {
    summary = "意識して努力することが多いため、葛藤が多い苦労人タイプです。常に何かを意識し、感じながら人生を歩むため心が休まりにくいですが、精神的な成長は早くなります。早咲きの傾向です。";
  } else if (unconscious > conscious) {
    summary = "自然に恵まれることが多いため、周りに助けられながら自然に発展するタイプです。物事を深く考える必要がなく、記憶力は抜群ですが、深みのない人間形成になりがちです。遅咲きの傾向です。";
  } else {
    summary = "意識と無意識のバランスが取れており、苦労と恩恵の両方を経験するタイプです。";
  }
  return { targets, conscious, unconscious, summary, monthBranchRel, monthConflict };
}

// === 二行干支 ===
// 参考: https://sanmei-stock.com/applied/applied-divination/two-lines-of-zodiac/
function analyzeNiko(pillars) {
  const elementSet = new Set();
  const kanshiSet = new Set();
  ["year", "month", "day"].forEach(key => {
    const p = pillars[key];
    elementSet.add(elements[stems.indexOf(p.stem)]);
    elementSet.add(branchElements[p.branch]);
    kanshiSet.add(p.stem + p.branch);
  });
  const isTwoElements = elementSet.size === 2;
  const isTwoKanshi = kanshiSet.size === 2;
  if (!isTwoElements && !isTwoKanshi) return null;
  return {
    isTwoElements,
    isTwoKanshi,
    elements: Array.from(elementSet),
    kanshi: Array.from(kanshiSet),
    note: "二行干支に該当します。直感と感情で行動するパワフルなタイプで、フィーリングを大切にします。周囲からは勘が鋭くて頭の回転が速く見えます。結婚して子供を持つと至って普通の人に戻ります。子供がいなければ、感情で動き、行動力抜群です。"
  };
}

// === 星の組み合わせ（十態）===
// 参考: https://sanmei-stock.com/basic/star-combinations-and-bias/
const juttaiConditions = [
  { name: "傷相", cond: (stars, energies) => stars.includes("龍高星") && stars.includes("鳳閣星") && energies.includes("天極星"), note: "成人するまで（20歳まで）は怪我をしやすいです。" },
  { name: "病相", cond: (stars, energies) => (stars.includes("龍高星") || stars.includes("玉堂星")) && stars.includes("調舒星") && energies.includes("天馳星"), note: "故障が多くなります。※大病ではありません。" },
  { name: "罪相", cond: (stars, energies) => stars.includes("龍高星") && stars.includes("石門星") && energies.includes("天堂星"), note: "騙したり騙されやすくなります。無実の罪を着せられる可能性があります。" },
  { name: "抗相", cond: (stars, energies) => stars.includes("車騎星") && stars.includes("調舒星") && (energies.includes("天極星") || energies.includes("天庫星")), note: "神経質になりやすく、ノイローゼ気味になります。周囲の人と争うと傷付きます。" },
  { name: "独相", cond: (stars, energies) => stars.filter(s => s === "貫索星").length >= 2 && energies.includes("天馳星"), note: "人を受け入れられない頑なな心を持ちやすくなります。実直で義理堅いですが、視野が狭くなりがちです。" },
  { name: "情相", cond: (stars, energies) => stars.includes("禄存星") && (stars.includes("調舒星") || stars.includes("龍高星")) && energies.includes("天恍星"), note: "異性の許容度が高くなり、結婚・恋愛の相手がよりどりみどりになります。" },
  { name: "色相", cond: (stars, energies) => (stars.includes("司禄星") && stars.includes("龍高星")) || (stars.includes("禄存星") && energies.includes("天恍星")), note: "歳を取っても若々しく見られます。恋愛対象となる相手が多すぎて、選り好みしているうちに結婚のタイミングを見極めにくくなることがあります。" },
  { name: "団相", cond: (stars, energies) => stars.includes("調舒星") && stars.includes("龍高星") && stars.includes("石門星") && energies.includes("天堂星"), note: "現存する団体や組織に反対するようになり、車騎星があるとリーダー的存在になります。" },
  { name: "破相", cond: (stars, energies) => stars.includes("禄存星") && stars.includes("司禄星") && energies.includes("天将星"), note: "結婚した場合に最初の10年間は幸せに過ごせても、それ以降は夫婦ともに相手の運を下げてしまう可能性があります。" },
  { name: "消相", cond: (stars, energies) => stars.includes("石門星") && stars.includes("司禄星") && energies.includes("天恍星"), note: "目上から譲り受けた財産を全て失う傾向があります。自分の力で稼いだ分の財産は残ります。" }
];

const sankishiCond = { cond: (stars, energies) => stars.includes("調舒星") && stars.includes("車騎星") && stars.includes("龍高星") && energies.includes("天堂星"), note: "三奇星：心の葛藤が多くなり奇人・変人（良ければ天才）になります。" };
const shichisatsuConds = [
  { cond: (stars) => stars.includes("龍高星") && stars.includes("鳳閣星"), note: "七殺（龍高＋鳳閣）：表面的には穏やかでも内面は葛藤が大きくなります。" },
  { cond: (stars) => stars.includes("車騎星") && stars.includes("調舒星"), note: "七殺（車騎＋調舒）：心の葛藤が顕著で、ある時期に病気を患う可能性が高いため注意が必要です。" }
];

function analyzeStarCombos(mainStars, energyStarsArr) {
  const allStars = Object.values(mainStars);
  const allEnergies = energyStarsArr.map(e => e.name);
  const results = [];
  juttaiConditions.forEach(j => {
    if (j.cond(allStars, allEnergies)) results.push({ type: "十態", name: j.name, note: j.note });
  });
  if (sankishiCond.cond(allStars, allEnergies)) results.push({ type: "特殊", name: "三奇星", note: sankishiCond.note });
  shichisatsuConds.forEach(s => {
    if (s.cond(allStars)) results.push({ type: "特殊", name: "七殺", note: s.note });
  });
  return results;
}

// === 同星3連変化 ===
// 参考: https://sanmei-stock.com/basic/ten-main-stars/triple-variation/
const tripleStarTexts = {
  "貫索星": { dir: "東方定位置", text3: "表面は穏やかですが、中身はとても激しい性格。いざという時の集中力と実行力は凄まじいです。感情の起伏が大きく、視野が狭くなりがちですが、一度恩義を感じた人には一生忠実です。", text4: "表面は柔らかく見えますが、意外とバランスを崩しやすい傾向があります。" },
  "石門星": { dir: "東方定位置", text3: "信念が強く考えを曲げない頑固さを持ちますが、表面には出しません。知らぬ間に周囲を巻き込み、自然にリーダーになるタイプです。", text4: "表面はソフトに見えても、人の話を受け入れることはありません。交渉ごとに強いタイプです。" },
  "鳳閣星": { dir: "南方定位置", text3: "明るく社交的で温かい人ですが、ふとした時に薄情な面を見せます。精神的に不安定になりやすく、人の好き嫌いが激しくなります。", text4: "表面は温かそうですが、実はかなりクールな面も持ちます。晩年も子に囚われず潔いタイプです。" },
  "調舒星": { dir: "南方定位置", text3: "理想を追い求める繊細な性格。感性が鋭くなり、あらゆることに敏感で傷つきやすいです。人からの期待で力を発揮するタイプです。", text4: "" },
  "禄存星": { dir: "中央定位置", text3: "自意識が強く、権力欲の強いタイプ。用心深く頑固で、目上の意見にも耳を貸しません。交渉が巧みで、慕ってくる人には強引なほど親切です。", text4: "" },
  "司禄星": { dir: "中央定位置", text3: "気が利いて要領の良いタイプ。頭の回転が速く、世渡りも上手です。堅実ですが行動力もあり、本心が見えにくい面もあります。", text4: "" },
  "車騎星": { dir: "西方定位置", text3: "闘争心が強く、攻撃的な性格。発想が動的で変化が激しく、周囲からは落ち着きがないように見えますが、本人は動きながら考えるのが自然です。", text4: "" },
  "牽牛星": { dir: "西方定位置", text3: "闘争心が強く、攻撃的な性格。発想が動的で変化が激しく、前に進むか引くかを常に頭の中で考えています。", text4: "" },
  "龍高星": { dir: "北方定位置", text3: "普段はクールですが、義理人情に厚いお人好し。放浪性が強く単独行動が目立ちます。孤独に強く、安住すると力が出ず、変化の時こそ実力を発揮します。", text4: "義理人情が厚くなり、お人好しさに磨きがかかります。情に流されやすいですが、人に助けてもらう機会も増えます。" },
  "玉堂星": { dir: "北方定位置", text3: "頑固ですが社交性があり、人脈を広げるのが上手。甘え上手でピンチの時に人から助けてもらえる運の良さがあります。考えすぎて行動に移せないことも多いです。", text4: "" }
};

function analyzeTripleStar(mainStars) {
  const allStars = Object.values(mainStars);
  const counts = {};
  allStars.forEach(s => { counts[s] = (counts[s] || 0) + 1; });
  const results = [];
  Object.entries(counts).forEach(([star, count]) => {
    if (count >= 3) {
      const info = tripleStarTexts[star];
      if (info) {
        results.push({
          star,
          count,
          dir: info.dir,
          text: count >= 4 && info.text4 ? info.text4 : info.text3
        });
      }
    }
  });
  return results;
}

// === 十二大従星の偏り ===
// 参考: https://sanmei-stock.com/basic/star-combinations-and-bias/
const energyBiasTexts = {
  "天将星": {
    count2: "天将星が2つある人は、一つだけの人よりも天将星の良さがとても発揮されます。きちんとした目的を持つことができれば、迷うことなく凄まじい前進力を発揮します。表面上が優しく見られがちですが、人生に一貫性があり、現実エネルギーが高くとても逞しい人です。",
    count3: "天将星が3つある場合は、弱さと脆さがありますが、一度最悪の時期を経験して乗り越えることができれば、天将星の良さが出てくるようになります。両極端な人で、落ちこぼれになる可能性も十分あります。天才か狂人のどちらかになれます。"
  },
  "天庫星": { count3: "天庫星が3つある人は、5歳を超えるまでは危険ですが、5歳を超えると長寿の人になれます。" },
  "天胡星": { count3: "天胡星が3つある人は、無欲になれますが、義理人情もなく、世の中の常識や習わしを軽視する傾向があります。弱々しく見えても短命ではありません。" },
  "天極星": { count3: "天極星が3つある人は、天将星が3つある人も敵わないほど変人・奇人です。この場合の変人・奇人度は「死を恐れない」ほどです。" },
  "天馳星": { count3: "天馳星が3つある人は、天将星一つと同じ強さになります。成功するしないに関わらず、常に忙しく動き回り、汗水流して働きまくります。この性質は天馳星が2つの場合も同じです。" }
};

function analyzeEnergyBias(energyStarsArr) {
  const counts = {};
  energyStarsArr.forEach(e => { counts[e.name] = (counts[e.name] || 0) + 1; });
  const results = [];
  Object.entries(counts).forEach(([star, count]) => {
    if (count >= 2) {
      const info = energyBiasTexts[star];
      if (info) {
        let text = "";
        if (count >= 3 && info.count3) text = info.count3;
        else if (count === 2 && info.count2) text = info.count2;
        else if (count >= 3 && info.count3) text = info.count3;
        if (text) results.push({ star, count, text });
      }
    }
  });
  return results;
}

// === 三分法 ===
// 参考: https://sanmei-stock.com/basic/yang/trichotomy/
const sanbunPeriodMap = {
  year: { label: "初年期（若年期）", ageRange: "生誕〜成人", starKey: "north" },
  month: { label: "中年期（壮年期）", ageRange: "成人〜引退", starKey: "south" },
  day: { label: "晩年期", ageRange: "引退〜死", starKey: "west" }
};

const realityStars = ["貫索星", "石門星", "禄存星", "司禄星", "車騎星", "牽牛星"];
const spiritStars = ["鳳閣星", "調舒星", "龍高星", "玉堂星"];
const realityEnergies = ["天貴星", "天恍星", "天南星", "天禄星", "天将星", "天堂星", "天胡星"];
const spiritEnergies = ["天極星", "天庫星", "天馳星", "天報星", "天印星"];

const mismatchTexts = {
  5: "現実と精神が大きく逆回転する型。会社員よりフリーランス、芸術・企画・研究など型破りな道で才能が爆発する。常識に従うと息苦しくなるので、自分の世界を貫くのが開運の鍵。周りと違うことを恐れず、想像力を武器に生きる人。",
  4: "現実と精神が大きくズレる型。真面目にやろうとするほど空回りし、周囲の期待に応えられない苦しみがある。人を当てにせず、自分のペースでコツコツ積み上げると運が開く。信仰や哲学など精神の拠り所を持つと心が安定する。",
  3: "現実と精神が半々の型。サラリーマンにも独立にも適応できる柔軟さがあるが、どちらつかずで迷いやすい。30代までに「安定か挑戦か」を決めると良い。変化の激しい業界（IT・メディア・外食等）に入ると本来の力が出る。",
  2: "現実寄りの型。ルールを守り、信用第一で着実に歩む人生。公務員・大企業・士業など安定した職場で力を発揮する。派手な成功より、確実な実績を積むことで40代以降に安定した地位と収入が築ける。",
  1: "精神寄りの型。自分からガンガン攻めるより、信頼できる人についていくことで運が開く。優秀な上司やパートナーに恵まれると伸びるが、自分一人で全部やろうとすると空回りする。組織の中でNo.2として力を発揮するタイプ。",
  0: "現実と精神が一致する型。守りを徹底することが最も運を呼ぶ。引越しや転職は最小限にし、年中行事や地域の行事を大切にすると運が安定する。地元で地道に信頼を積み上げるのが最良の生き方。変化より継続が運を開く。"
};

function analyzeSanbun(mainStars, energyStarsArr) {
  const periods = ["year", "month", "day"];
  const results = periods.map(key => {
    const periodInfo = sanbunPeriodMap[key];
    const mainStar = mainStars[periodInfo.starKey];
    const energyStar = energyStarsArr.find(e => e.pillar === key);
    const energyName = energyStar ? energyStar.name : "";
    const isRealityMain = realityStars.includes(mainStar);
    const isSpiritMain = spiritStars.includes(mainStar);
    const isRealityEnergy = realityEnergies.includes(energyName);
    const isSpiritEnergy = spiritEnergies.includes(energyName);
    const isMismatch = (isRealityMain && isSpiritEnergy) || (isSpiritMain && isRealityEnergy);
    return {
      key,
      label: sanbunPeriodMap[key].label,
      ageRange: sanbunPeriodMap[key].ageRange,
      mainStar,
      energyName,
      isRealityMain,
      isSpiritMain,
      isRealityEnergy,
      isSpiritEnergy,
      isMismatch
    };
  });
  const mismatchCount = results.filter(r => r.isMismatch).length;
  const matchCount = 3 - mismatchCount;
  const mismatchText = mismatchTexts[mismatchCount] || "";
  return { periods: results, mismatchCount, matchCount, mismatchText };
}

// === 適職占技 ===
// 参考: https://sanmei-stock.com/applied/applied-divination/suitable-occupation-reading/
const sekishokuData = {
  "貫索星": { keywords: "維持、保守、管理、自立", text: "変えない、変化させない事を目的とする仕事が適職です。守ることが得意なので、美術品を守る博物館の仕事や警備員なども向いています。人間の命を守ろうとする臨床医、他人のものを保管してあげるような仕事も向いています。単独行動、独立業や自営業が向いています。", celebs: "堀江貴文（起業家）、赤川次郎（作家）、伊東四朗（俳優）" },
  "石門星": { keywords: "人脈を広げる、リーダーシップ、人を束ねる", text: "和合を重視する仕事が向いています。人を集めたり、大勢を束ねたり、グループ形成が得意です。交渉力や説得力が抜群なので、そういった局面が多い職業はいいでしょう。フランチャイズや営業など、人を使って広げていく仕事が向いています。", celebs: "安倍晋三（政治家・首相）、松下幸之助（実業家・パナソニック創業者）、三木谷浩史（実業家・楽天社長）" },
  "鳳閣星": { keywords: "客観的、分かりやすさ、バランス感", text: "伝達に関わる仕事（客観的）に向いています。自然に向き合う仕事も向いていますので農業や酪農なども向いています。人を楽しませる職業も向いていますので、レジャー系の仕事や飲食の仕事、芸能関係の仕事も向いています。報道系でアナウンサーやリポーターなどの職業も向いています。", celebs: "小泉純一郎（政治家・首相）、中曽根康弘（政治家・首相）" },
  "調舒星": { keywords: "きめ細やかさ、センス", text: "自分のこだわりを貫ける、特殊技術を扱う仕事や専門家が向いています。繊細で神経を使うような仕事や、代わりの効かない仕事がいいです。基本的には個人プレイで完結できる仕事で、自分個人の考えや主張を伝える仕事はほぼ含まれます。", celebs: "井ノ原快彦（タレント・キャスター・V6）" },
  "禄存星": { keywords: "信用、奉仕", text: "奉仕的な仕事全般が向いています。人を惹きつける根本には深い愛情があります。また、財を回す仕事も向いています。ボランティア関連、医療全般、証券会社、銀行員など人の財産を扱う仕事も適職です。", celebs: "明石家さんま（タレント）、北野武（タレント・映画監督）、天海祐希（女優）、浜崎あゆみ（歌手）、吉永小百合（女優）" },
  "司禄星": { keywords: "家庭的、コツコツ努力", text: "生活関連、真面目さ、誠実さ、まとめる力を試される仕事が向いています。コツコツ努力することが得意なので、どんな仕事でも地味だけど着実に前進します。集めたり、蓄積と準備が得意です。情報収集、金融系、保険系の仕事も向いています。", celebs: "大谷翔平（野球選手・二刀流）、三浦知良（サッカー選手・J最年長）" },
  "車騎星": { keywords: "役に立つ、負けない、頑張る、営業現場力", text: "行動的な仕事で、現場でやる仕事が得意です。スピードを求められる仕事も向いています。スポーツ選手として好まれる星です。金星は攻撃本能なので、ルールに則った勝負事を得意としますので法律関係の仕事も向いています。「武官」と称します。", celebs: "木村拓哉（俳優・SMAP）、加藤茶（タレント・ザ・ドリフターズ）" },
  "牽牛星": { keywords: "組織大切、既存の組織を作る", text: "プライドが高い星なので、国家資格など誰もが知っているような資格を取得して、みんなから認められるような仕事が向いています。公務員や役員や政治家、大企業への就職などを求めます。補佐的な仕事（No.2的立ち位置、秘書など）も向いています。「文官」と称します。", celebs: "石原慎太郎（政治家・東京都知事）、田原総一朗（ジャーナリスト）、森田正光（気象キャスター・実業家）" },
  "龍高星": { keywords: "企画、臨機応変さ", text: "外国や異文化に関わる仕事に向いています。マンネリを一番嫌うので、常に変化がある仕事を好みます。独創的で常に新しいものに触れていられる仕事が向いています。立体思考の持ち主なので、もともとあるものを応用して変化させることを得意とします。デザイン関係の仕事も向いています。", celebs: "大村智（ノーベル生理学・医学賞受賞者）、澤穂希（サッカー選手・元日本代表）、森英惠（ファッションデザイナー）" },
  "玉堂星": { keywords: "企画、教育", text: "企画・設計・計画する仕事が向いています。教養を活かした仕事や、教育に関わる仕事も適職です。準備や蓄積が得意なので、研究職や開発職にも向いています。", celebs: "タモリ（タレント）、イチロー（野球選手）、藤井聡太（将棋棋士・最年少名人）、鳥山明（漫画家・ドラゴンボール）、田中角栄（政治家・首相）" }
};

function analyzeSekishoku(mainStars) {
  const eastStar = mainStars.east;
  const southStar = mainStars.south;
  const eastData = sekishokuData[eastStar];
  const southData = sekishokuData[southStar];
  if (!eastData || !southData) return null;
  const eastElVal = getStarElement(eastStar);
  const southElVal = getStarElement(southStar);
  let relation = "バランス";
  let relationText = "報酬もやりがいも重視し、理想と現実が一致します。そのため、適職を見極めるのに迷いはありません。しかし、その仕事ができない時の苦しみは人一倍あります。";
  if (eastElVal && southElVal) {
    const rel = getGogyoRelation(eastElVal, southElVal);
    if (rel === "相生(→)" || rel === "相生(←)") {
      relation = "うまくまとまる";
      relationText = "うまくまとまるので仕事に対する矛盾や悩みは少なくなります。現実重視から自然にやりがいなどの精神的満足を重視するようになります。または、仕事内容を重視しながら報酬も重視する傾向があります。";
    } else if (rel === "相剋(→)" || rel === "相剋(←)") {
      relation = "現実と理想がぶつかる";
      relationText = "理想と現実が繋がらないため、仕事に迷いが生じやすいです。ただ、苦しむことで得られる成長があります。現実を優先する場合は報酬を重視し、やりがいは二の次になります。理想を優先する場合はやりがいを重視し、報酬は気にならなくなります。";
    }
  }
  return { eastStar, southStar, eastData, southData, relation, relationText };
}

// === 情的か理性的か ===
// 参考: https://sanmei-stock.com/mind-skill/yang-hao/myself/emotional_or_rational/
function analyzeJoritsu(mainStars) {
  const horizontalStars = [mainStars.east, mainStars.west, mainStars.center];
  const southNorthStars = ["玉堂星", "龍高星", "鳳閣星", "調舒星"];
  const hasSouthNorth = horizontalStars.some(s => southNorthStars.includes(s));
  if (hasSouthNorth) {
    return {
      type: "理性的",
      text: "情の立ち切りが早い人です。親離れ・子離れも早いでしょう。理性度が高すぎると、恋愛にのめり込めず結婚のタイミングを見極めにくくなる傾向があります。理性的な人は、恋愛結婚よりもお見合い結婚の方が向いています。",
      horizontalStars
    };
  } else {
    return {
      type: "情的",
      text: "情的なのでお人好しの傾向があります。親離れ・子離れも遅くなりがちです。ただ、横線に南・北定位置星がないのに情の立ち切り方が早い人もいますが、その人は薄情だと思われがちです。",
      horizontalStars
    };
  }
}

// === 変剋律 ===
// 参考: https://sanmei-stock.com/applied/applied-divination/henkokuritsu/
const abnormalZodiacList = ["甲戌", "乙亥", "丙戌", "丁巳", "丁亥", "戊戌", "戊子", "己亥", "庚子", "辛巳", "辛亥", "壬午", "癸巳"];

const henkokuChains = [
  { stars: ["丙戌", "丁亥", "戊子"], type: "3つ連続", note: "丙戌→丁亥→戊子の3つ連続変剋律。大運天中殺の代わりとなる運気（準大運天中殺）です。" },
  { stars: ["戊戌", "己亥", "庚子"], type: "3つ連続", note: "戊戌→己亥→庚子の3つ連続変剋律。大運天中殺の代わりとなる運気（準大運天中殺）です。" },
  { stars: ["甲戌", "乙亥"], type: "2つ連続", note: "甲戌→乙亥の2つ連続変剋律。大運天中殺を優先してください。" },
  { stars: ["辛巳", "壬午"], type: "2つ連続", note: "辛巳→壬午の2つ連続変剋律。" }
];

function analyzeHenkoku(pillars) {
  const pillarKanshi = ["year", "month", "day"].map(k => pillars[k].stem + pillars[k].branch);
  const abnormalInMeimei = pillarKanshi.filter(k => abnormalZodiacList.includes(k));
  if (abnormalInMeimei.length === 0) return null;
  const matchedChains = [];
  henkokuChains.forEach(chain => {
    const matched = chain.stars.filter(s => abnormalInMeimei.includes(s));
    if (matched.length >= 2) {
      matchedChains.push({ ...chain, matched });
    }
  });
  return {
    abnormalInMeimei,
    matchedChains,
    note: "生まれ持った特殊な干支があります。運気の周期で特殊な干支が2つ以上連続して現れる時期は、人生の大きな転換期になります。その時期を乗り越えるには、突入して最初の5年間の悩み抜くことが成長の鍵になります。"
  };
}

// === 混在占技 ===
// 参考: https://sanmei-stock.com/applied/applied-divination/mixture/
function analyzeKonzai(pillars) {
  const pillarKanshi = ["year", "month", "day"].map(k => pillars[k].stem + pillars[k].branch);
  const abnormalInMeimei = pillarKanshi.filter(k => abnormalZodiacList.includes(k));
  const scrambleBranches = ["子", "巳", "午", "戌", "亥"];
  const hasScrambleBranch = ["year", "month", "day"].some(k => scrambleBranches.includes(pillars[k].branch));
  if (abnormalInMeimei.length > 0) {
    return {
      hasAbnormal: true,
      hasScrambleBranch,
      note: "生まれ持った命式に特殊な干支があるため、混在占技の作用は弱めです。生まれ持った命式に特殊な干支がない人の方が、混在占技の作用が大きくなります。"
    };
  }
  if (!hasScrambleBranch) {
    return {
      hasAbnormal: false,
      hasScrambleBranch: false,
      note: "生まれ持った命式に「子・巳・午・戌・亥」いずれもないため、混在占技の対象外です。"
    };
  }
  return {
    hasAbnormal: false,
    hasScrambleBranch: true,
    note: "生まれ持った命式に特殊な干支はありませんが、「子・巳・午・戌・亥」があるため、運気の周期との組み合わせで突然壁にぶつかる時期ができる可能性があります。その時期は、特に注意が必要な年と、助けが来る年があります。"
  };
}
