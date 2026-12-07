// 宿命天中殺・守護神・モテ度・九星気学・病気リスク・開運・適職・ターニングポイント
// このファイルは app.js から分割。読み込み順序は index.html / sw.js / バッチスクリプトを参照。
// === 宿命天中殺（詳細判定）===
// 参考: https://sanmei-stock.com/category/basic/tenchusatsu/fate/
function getTenchusatsuRangeByIndex(idx) {
  return tenchusatsuMap[Math.floor(mod(idx, 60) / 10)];
}

function analyzeFateTenchusatsu(pillars) {
  const dayRange = getTenchusatsuRangeByIndex(pillars.day.index);
  const yearRange = getTenchusatsuRangeByIndex(pillars.year.index);
  const seinen = dayRange.includes(pillars.year.branch);
  const seigetsu = dayRange.includes(pillars.month.branch);
  const seinichi = yearRange.includes(pillars.day.branch);
  const kokan = seinen && seinichi;
  const dayZa = ["甲戌", "乙亥"].includes(pillars.day.stem + pillars.day.branch);
  const dayKyo = ["甲辰", "乙巳"].includes(pillars.day.stem + pillars.day.branch);
  const shukumei2 = seinen && seigetsu;
  const zenTenchusatsu = dayZa && seigetsu && seinen;
  return { seinen, seigetsu, seinichi, kokan, dayZa, dayKyo, shukumei2, zenTenchusatsu };
}

// === 守護神 ===
// 参考: https://sanmei-stock.com/applied/guardian-deity/whole/ , https://sanmei-stock.com/category/applied/guardian-deity/head-oarsman/
const gogyoMeaning = { 木: "福（精神の充実）", 火: "寿（健康・生命力）", 土: "禄（経済・生活基盤）", 金: "官（名誉・社会的地位）", 水: "印（知恵・学び）" };
const controllerOf = { 土: "木", 水: "土", 火: "水", 金: "火", 木: "金" };

function getGuardianElements(counts) {
  const entries = Object.entries(counts);
  const maxVal = Math.max(...entries.map(([, v]) => v));
  const minVal = Math.min(...entries.map(([, v]) => v));
  const strongest = entries.filter(([, v]) => v === maxVal).map(([k]) => k);
  const weakest = entries.filter(([, v]) => v === minVal).map(([k]) => k);
  const controllers = strongest.map((e) => controllerOf[e]);
  const guardians = Array.from(new Set([...weakest, ...controllers]));
  return { strongest, weakest, guardians, isBalanced: maxVal === minVal };
}

function getNextSolarTerm(date, forward) {
  const m = date.getMonth();
  const d = date.getDate();
  if (forward) {
    let targetMonth = m;
    if (d >= setsuiriDays[m]) targetMonth += 1;
    if (targetMonth > 11) { targetMonth = 0; }
    const targetYear = targetMonth <= m && d >= setsuiriDays[m] ? date.getFullYear() + 1 : date.getFullYear();
    const targetDate = new Date(targetYear, targetMonth, setsuiriDays[targetMonth]);
    return Math.max(1, Math.ceil((targetDate - date) / 86400000));
  } else {
    let targetMonth = m;
    if (d < setsuiriDays[m]) targetMonth -= 1;
    if (targetMonth < 0) { targetMonth = 11; }
    const targetYear = targetMonth >= m && d < setsuiriDays[m] ? date.getFullYear() - 1 : date.getFullYear();
    const targetDate = new Date(targetYear, targetMonth, setsuiriDays[targetMonth]);
    return Math.max(1, Math.ceil((date - targetDate) / 86400000));
  }
}

// === モテ度分析 ===
// 十大主星ごとの異性・同性からの魅力ポイント
const starMotePoint = {
  "貫索星": { opposite: 2, same: 18, oppDesc: "ぶれない軸と自立心が頼もしい。束縛しすぎると逆効果", sameDesc: "自立していて一人で生きられる力がある。同性からは信頼されるタイプ" },
  "石門星": { opposite: 18, same: 35, oppDesc: "人当たりが良くサラッとした社交性。八方美人に見えないよう本命には差をつけて", sameDesc: "協調性が高くグループの中心。同性から最も好かれやすいタイプ" },
  "鳳閣星": { opposite: 30, same: 3, oppDesc: "一緒にいて楽しい明るさと自然体。ムードメーカー的存在", sameDesc: "明るく楽しいが、同性からは軽く見えやすい面もある" },
  "調舒星": { opposite: 30, same: 2, oppDesc: "ミステリアスな魅力が際立つ。年を重ねるほど魅力アップ", sameDesc: "繊細で独自の世界を持ち、同性からは理解しづらい面も" },
  "禄存星": { opposite: 35, same: 8, oppDesc: "誰からも愛される魅力がある。奉仕精神とホスピタリティで人を惹きつける", sameDesc: "面倒見が良く頼れるが、同性からは「全員に優しい」と不満も" },
  "司禄星": { opposite: 2, same: 18, oppDesc: "控えめで家庭的。派手さはないが長く付き合うほど安心感", sameDesc: "堅実でマメ。同性からは信頼できる良き理解者として好かれる" },
  "車騎星": { opposite: 8, same: 30, oppDesc: "さっぱりして裏表がない。情に厚いが張り合いすぎに注意", sameDesc: "竹を割ったような性格で同性から圧倒的人気。損得抜きで動く誠実さ" },
  "牽牛星": { opposite: 3, same: 25, oppDesc: "真面目で品がある。知的な会話を好む相手に響く", sameDesc: "信用が置けて頼りになる。同性からは尊敬を集めるタイプ" },
  "龍高星": { opposite: 25, same: 3, oppDesc: "予測不能な魅力がある。知的好奇心で惹きつける", sameDesc: "自由奔放で個性的。同性からは面白いが掴みどころないと映る" },
  "玉堂星": { opposite: 10, same: 18, oppDesc: "素直で可愛げがあり愛され力高い。受け取り上手ナンバーワン", sameDesc: "面倒見が良く包容力がある。同性からも異性からも安定して好かれる" }
};

// どんな人からモテるか（星ごとのファン層）
const starFanType = {
  "貫索星": {
    oppFans: ["自立心を尊重できる人", "依存しすぎない大人の相手", "芯のある人に惹かれる人", "束縛に縛られたくない自由人"],
    sameFans: ["一人で生きられる力に憧れる人", "精神的に自立した人を尊敬する人", "頼りになるリーダーを探す人"]
  },
  "石門星": {
    oppFans: ["穏やかで安定した関係を求める人", "コミュニケーションを大切にする人", "グループ交際が好きな人", "争いを嫌う平和主義者"],
    sameFans: ["グループの輪を広げたい人", "協調性を重視する人", "社交的な人と一緒にいたい人", "組織の中心にいる人を好む人"]
  },
  "鳳閣星": {
    oppFans: ["一緒にいて楽しい時間を過ごしたい人", "明るい雰囲気が好きな人", "食事やデートを楽しみたい人", "ユーモアを重視する人"],
    sameFans: ["場を盛り上げてくれる人を探す人", "楽しい付き合いを求める人"]
  },
  "調舒星": {
    oppFans: ["ミステリアスな魅力に惹かれる人", "芸術や文化を愛する人", "深い精神性を求める人", "年上や成熟した相手", "束縛を嫌う自由な相手"],
    sameFans: ["繊細な感性を理解できる人", "クリエイティブな人と付き合いたい人"]
  },
  "禄存星": {
    oppFans: ["包容力に包まれたい人", "尽くしてくれる相手を求める人", "安心感を重視する人", "誰にでも優しい人に惹かれる人", "面倒見の良さを評価する人"],
    sameFans: ["頼れる兄貴・姉御を探す人", "面倒見の良い人と付き合いたい人", "奉仕精神を持つ人を尊敬する人"]
  },
  "司禄星": {
    oppFans: ["家庭的で安定した関係を求める人", "結婚を意識した付き合いをする人", "コツコツ積み重ねる人を好む人", "派手さより中身を重視する人"],
    sameFans: ["堅実で信頼できる人を探す人", "マメで誠実な人を好む人", "家庭的な人と友人になりたい人"]
  },
  "車騎星": {
    oppFans: ["ストレートな愛情表現に惹かれる人", "行動力のある人に憧れる人", "情に厚い人を好む人", "さっぱりした関係を求める人"],
    sameFans: ["裏表のない人を探す人", "損得抜きで付き合える人を求める人", "スポーツやアクティブな人と付き合いたい人", "正義感のある人を尊敬する人"]
  },
  "牽牛星": {
    oppFans: ["品のある大人の付き合いを求める人", "知的な会話を楽しみたい人", "真面目で誠実な人を好む人", "プライドを尊重できる人"],
    sameFans: ["信用できる人を探す人", "責任感のある人を尊敬する人", "真面目で努力家な人と付き合いたい人"]
  },
  "龍高星": {
    oppFans: ["予測不能な刺激を求める人", "自由奔放な人に惹かれる人", "旅先や非日常で出会いたい人", "常識に縛られない人"],
    sameFans: ["個性的な人と付き合いたい人", "面白い経験を求める人"]
  },
  "玉堂星": {
    oppFans: ["知的なつながりを求める人", "本や映画を語り合える人", "精神的な深さを持つ相手", "ゆっくり信頼を育みたい人", "面倒見の良さに安心する人"],
    sameFans: ["面倒見の良い人を探す人", "知的で落ち着いた人と付き合いたい人", "母性・父性を感じる人を好む人"]
  }
};

// 内面の偏りが惹きつけるタイプ
const gogyoFanType = {
  "木過剰": { opp: "自分の意見を曲げない人に惹かれる人、または逆に従順な人", same: "芯の強い人を尊敬する人、または逆に自分に無い軸を求める人" },
  "木不足": { opp: "頼りがいのある人、決断力を持つ人を求める人", same: "リーダーシップのある人に憧れる人" },
  "火過剰": { opp: "明るく表現力のある人に惹かれる人、または逆に静かな人", same: "ムードメーカーを求める人、または逆に穏やかな人を好む人" },
  "火不足": { opp: "情熱的で温かい人を求める人", same: "明るく元気な人に引っ張ってほしい人" },
  "土過剰": { opp: "包容力のある人に安心する人、または逆に刺激を求める人", same: "面倒見の良い人を探す人、または逆に刺激的な人を求める人" },
  "土不足": { opp: "家庭的で安定した人を求める人", same: "堅実で頼れる人を探す人" },
  "金過剰": { opp: "さっぱりした関係を好む人、または逆で粘着質な人", same: "ルールや正義を重んじる人を尊敬する人" },
  "金不足": { opp: "正義感のある人、または品のある人を求める人", same: "誠実で信頼できる人を探す人" },
  "水過剰": { opp: "自由で束縛のない関係を求める人、または知的な人", same: "個性的で面白い人を探す人" },
  "水不足": { opp: "知的で落ち着いた人、または面倒見の良い人を求める人", same: "知識豊富な人に引っ張ってほしい人" }
};

function analyzeMote(mainStars, energy, counts, day, pillars) {
  const allStars = [mainStars.north, mainStars.south, mainStars.east, mainStars.west, mainStars.center, mainStars.companion];

  // 基本スコア: 全主星の魅力ポイントを合計
  let oppositeScore = 0;
  let sameScore = 0;
  const oppFactors = [];
  const sameFactors = [];

  allStars.forEach((star) => {
    const p = starMotePoint[star];
    if (p) {
      oppositeScore += p.opposite;
      sameScore += p.same;
    }
  });

  // 重複する星は加点（同じ星が複数ある＝その特性が強い）
  const starCount = {};
  allStars.forEach(s => { starCount[s] = (starCount[s] || 0) + 1; });
  Object.entries(starCount).forEach(([star, cnt]) => {
    if (cnt >= 2) {
      const p = starMotePoint[star];
      if (p && cnt >= 2) {
        oppositeScore += p.opposite * (cnt - 1) * 0.5;
        sameScore += p.same * (cnt - 1) * 0.5;
        if (cnt >= 2) {
          oppFactors.push(`${star}が${cnt}個あり「${p.oppDesc}」の特性が強く出る`);
          sameFactors.push(`${star}が${cnt}個あり「${p.sameDesc}」の特性が強く出る`);
        }
      }
    }
  });

  // 五行バランス補正
  const vals = Object.values(counts);
  const maxV = Math.max(...vals);
  const minV = Math.min(...vals);
  const balance = maxV - minV;
  if (balance <= 1) {
    oppositeScore += 20;
    sameScore += 20;
    oppFactors.push("バランスが良く、誰からも受け入れられやすい");
    sameFactors.push("バランスが良く、同性からも違和感なく受け入れられる");
  } else if (balance >= 3) {
    oppositeScore -= 15;
    sameScore -= 15;
    oppFactors.push("内面の偏りが大きく、好みが分かれやすい");
    sameFactors.push("内面の偏りが大きく、同性からも受け入れにくい面がある");
  }

  // 日干の陰陽による補正
  const dayYinYang = yinYang[stems.indexOf(day.stem)];
  if (dayYinYang === "陽") {
    oppositeScore += 12;
    sameScore += 6;
    oppFactors.push("陽干で積極性があり、異性から目立ちやすい");
    sameFactors.push("陽干の明るさが同性からも好まれる");
  } else {
    oppositeScore += 6;
    sameScore += 12;
    oppFactors.push("陰干で柔らかさがあり、異性に受けが良い");
    sameFactors.push("陰干の穏やかさが同性から親しみやすい");
  }

  // 十二大従星の補正
  const energyTotal = energy.reduce((sum, e) => sum + e.score, 0);
  if (energyTotal >= 30) {
    oppositeScore += 12;
    sameScore += 12;
    oppFactors.push("十二大従星のエネルギーが強く、存在感で人を惹きつける");
    sameFactors.push("エネルギーが強く、同性からも力強さを感じて惹かれる");
  } else if (energyTotal <= 20) {
    oppositeScore += 8;
    sameScore += 5;
    oppFactors.push("エネルギーが控えめで、繊細さが異性の保護欲を刺激する");
    sameFactors.push("控えめなエネルギーが同性からも安心感を与える");
  }

  // 特殊な干支の補正
  const hasAbnormal = ["year", "month", "day"].some(key => getAbnormalZodiac(pillars[key].stem, pillars[key].branch));
  if (hasAbnormal) {
    oppositeScore += 12;
    sameScore += 8;
    oppFactors.push("特殊な干支を持つ独特なオーラが、一部の異性を強烈に惹きつける");
    sameFactors.push("特殊な干支の個性が、同性からも「面白い人」として注目される");
  }

  // 正規化: 生スコアを0-100スケールに変換
  // 実用的な範囲は約15-220（星6個×最大35 + 補正類）
  const RAW_MIN = 5;
  const RAW_MAX = 250;
  oppositeScore = Math.max(5, Math.min(100, Math.round(((oppositeScore - RAW_MIN) / (RAW_MAX - RAW_MIN)) * 100)));
  sameScore = Math.max(5, Math.min(100, Math.round(((sameScore - RAW_MIN) / (RAW_MAX - RAW_MIN)) * 100)));

  // ランク判定: S約10%, A約20%, B約40%, C+D約30%の分布を目標
  const getRank = (score) => {
    if (score >= 80) return { rank: "S", label: "圧倒的モテ期常駐型" };
    if (score >= 65) return { rank: "A", label: "自然と人が集まる型" };
    if (score >= 45) return { rank: "B", label: "好かれる素質十分" };
    if (score >= 25) return { rank: "C", label: "普通・磨けば光る" };
    return { rank: "D", label: "自分から動く必要あり" };
  };

  // 各星の魅力コメントを収集（重複排除）
  const seenStars = new Set();
  const starCharmPoints = [];
  allStars.forEach(star => {
    if (!seenStars.has(star)) {
      seenStars.add(star);
      const p = starMotePoint[star];
      if (p) starCharmPoints.push({ star, oppDesc: p.oppDesc, sameDesc: p.sameDesc });
    }
  });

  // どんな人からモテるか（ファン層分析）
  // 中央（本質）→北→南→東→西→伴星の順で優先度をつけてファンを収集
  const fanPriority = [mainStars.center, mainStars.north, mainStars.south, mainStars.east, mainStars.west, mainStars.companion];
  const oppFanSet = new Set();
  const sameFanSet = new Set();
  fanPriority.forEach(star => {
    const f = starFanType[star];
    if (f) {
      f.oppFans.forEach(t => oppFanSet.add(t));
      f.sameFans.forEach(t => sameFanSet.add(t));
    }
  });

  // 五行の偏りによるファン層
  const gogyoFans = { opp: [], same: [] };
  const sortedGogyo = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const topGogyo = sortedGogyo[0];
  const bottomGogyo = sortedGogyo[sortedGogyo.length - 1];
  if (topGogyo[1] >= 2) {
    const key = topGogyo[0] + "過剰";
    const fan = gogyoFanType[key];
    if (fan) {
      gogyoFans.opp.push(fan.opp);
      gogyoFans.same.push(fan.same);
    }
  }
  if (bottomGogyo[1] === 0) {
    const key = bottomGogyo[0] + "不足";
    const fan = gogyoFanType[key];
    if (fan) {
      gogyoFans.opp.push(fan.opp);
      gogyoFans.same.push(fan.same);
    }
  }

  // 日干の陰陽によるファン層
  if (dayYinYang === "陽") {
    oppFanSet.add("明るく積極的な人に惹かれる人");
    sameFanSet.add("元気でリーダーシップのある人を好む人");
  } else {
    oppFanSet.add("柔らかく穏やかな人に癒やされたい人");
    sameFanSet.add("落ち着いた人と付き合いたい人");
  }

  // 特殊な干支持ちのファン層
  if (hasAbnormal) {
    oppFanSet.add("型破りな人に惹かれる人");
    sameFanSet.add("個性的で面白い人を探す人");
  }

  return {
    oppositeScore,
    sameScore,
    oppositeRank: getRank(oppositeScore),
    sameRank: getRank(sameScore),
    oppFactors,
    sameFactors,
    starCharmPoints,
    dayYinYang,
    oppFans: [...oppFanSet],
    sameFans: [...sameFanSet],
    gogyoFans
  };
}

// === 九星気学（方位判定）===
// 出典: 園田真次郎が1924年に体系化した日本の方位占術
const kyuseiStarNames = ["一白水星", "二黒土星", "三碧木星", "四緑木星", "五黄土星", "六白金星", "七赤金星", "八白土星", "九紫火星"];
const kyuseiStarElements = ["水", "土", "木", "木", "土", "金", "金", "土", "火"];

// 洛書の飛星順序: 中宮→NW→W→NE→S→N→SW→E→SE
const rakushoOrder = [5, 6, 7, 8, 9, 1, 2, 3, 4];

// 方位名（洛書番号→方位名）
const kyuseiPositionNames = {
  1: "北", 2: "南西", 3: "東", 4: "南東",
  5: "中央", 6: "北西", 7: "西", 8: "北東", 9: "南"
};

// 十二支→方位ポジション（8方位に圧縮）
const branchToKyuseiPosition = {
  "子": 1, "丑": 8, "寅": 8, "卯": 3, "辰": 4, "巳": 4,
  "午": 9, "未": 2, "申": 2, "酉": 7, "戌": 6, "亥": 6
};

// 方位の反対
const oppositePosition = { 1: 9, 9: 1, 2: 8, 8: 2, 3: 7, 7: 3, 4: 6, 6: 4 };

// 本命星を計算（立春区切り、1984年=下元甲子・中宮七赤）
function getKyuseiHonmeisei(date) {
  const y = date.getFullYear();
  const lichun = new Date(y, 1, setsuiriDays[1]);
  const adjustedYear = (date >= lichun) ? y : y - 1;
  const diff = adjustedYear - 1984;
  return ((7 - diff - 1) % 9 + 9) % 9 + 1;
}

// 月命星を計算
function getKyuseiGetsumeisei(date) {
  const honmeisei = getKyuseiHonmeisei(date);
  let monthStartStar;
  if ([1, 4, 7].includes(honmeisei)) monthStartStar = 8;
  else if ([2, 5, 8].includes(honmeisei)) monthStartStar = 5;
  else monthStartStar = 2;
  const m = date.getMonth();
  const d = date.getDate();
  let solarMonth = m;
  if (d < setsuiriDays[m]) solarMonth = mod(m - 1, 12);
  return ((monthStartStar - solarMonth - 1) % 9 + 9) % 9 + 1;
}

// 飛星盤を生成（陰遁・減少順）
function generateKyuseiBoard(centerStar) {
  const board = {};
  rakushoOrder.forEach((pos, i) => {
    board[pos] = ((centerStar - i - 1) % 9 + 9) % 9 + 1;
  });
  return board;
}

// 指定年の年盤を取得
function getKyuseiYearBoard(adjustedYear) {
  const diff = adjustedYear - 1984;
  const centerStar = ((7 - diff - 1) % 9 + 9) % 9 + 1;
  return generateKyuseiBoard(centerStar);
}

// 指定月の月盤を取得
function getKyuseiMonthBoard(date) {
  const centerStar = getKyuseiGetsumeisei(date);
  return generateKyuseiBoard(centerStar);
}

// 日命星を計算（1900年1月1日=中宮一白を基準に日ごとに減少）
function getKyuseiNichimeisei(date) {
  const epoch = new Date(1900, 0, 1);
  const diffDays = Math.floor((date - epoch) / (1000 * 60 * 60 * 24));
  return ((1 - diffDays - 1) % 9 + 9) % 9 + 1;
}

// 指定日の日盤を取得
function getKyuseiDayBoard(date) {
  const centerStar = getKyuseiNichimeisei(date);
  return generateKyuseiBoard(centerStar);
}

// 方位判定メイン関数
function analyzeKyuseiDirections(birthDate, targetDate) {
  const honmeisei = getKyuseiHonmeisei(birthDate);
  const getsumeisei = getKyuseiGetsumeisei(birthDate);
  const honmeiElement = kyuseiStarElements[honmeisei - 1];

  const ty = targetDate.getFullYear();
  const lichun = new Date(ty, 1, setsuiriDays[1]);
  const adjustedYear = (targetDate >= lichun) ? ty : ty - 1;
  const yearBoard = getKyuseiYearBoard(adjustedYear);

  // 五黄の位置を探す
  let goouPosition = null;
  for (const [pos, star] of Object.entries(yearBoard)) {
    if (star === 5) goouPosition = parseInt(pos);
  }

  // 暗剣殺（五黄の位置、中央以外）
  const ankenSatsu = (goouPosition && goouPosition !== 5) ? goouPosition : null;

  // 歳破（年の十二支の反対方位）
  const yearBranchIdx = mod(adjustedYear - 1984, 12);
  const yearBranchName = branches[yearBranchIdx];
  const oppositeBranchName = branches[mod(yearBranchIdx + 6, 12)];
  const saihaiPosition = branchToKyuseiPosition[oppositeBranchName];

  // 本命殺（本命星の位置、中央以外）
  let honmeiSatsu = null;
  for (const [pos, star] of Object.entries(yearBoard)) {
    if (star === honmeisei && parseInt(pos) !== 5) honmeiSatsu = parseInt(pos);
  }
  // 本命的殺（本命殺の反対方位）
  const honmeiTekiSatsu = honmeiSatsu ? oppositePosition[honmeiSatsu] : null;

  // 月盤の凶方位
  const monthBoard = getKyuseiMonthBoard(targetDate);
  let getsumeiSatsu = null;
  for (const [pos, star] of Object.entries(monthBoard)) {
    if (star === getsumeisei && parseInt(pos) !== 5) getsumeiSatsu = parseInt(pos);
  }
  const getsumeiTekiSatsu = getsumeiSatsu ? oppositePosition[getsumeiSatsu] : null;

  // 日盤の計算
  const nichimeisei = getKyuseiNichimeisei(targetDate);
  const dayBoard = getKyuseiDayBoard(targetDate);

  // 日盤の凶方位（日命殺・日命的殺）
  let nichimeiSatsu = null;
  for (const [pos, star] of Object.entries(dayBoard)) {
    if (star === nichimeisei && parseInt(pos) !== 5) nichimeiSatsu = parseInt(pos);
  }
  const nichimeiTekiSatsu = nichimeiSatsu ? oppositePosition[nichimeiSatsu] : null;

  // 月盤の五黄の位置（暗剣殺・月破判定用）
  let monthGoouPosition = null;
  for (const [pos, star] of Object.entries(monthBoard)) {
    if (star === 5) monthGoouPosition = parseInt(pos);
  }
  const monthAnkenSatsu = (monthGoouPosition && monthGoouPosition !== 5) ? monthGoouPosition : null;

  // 月破（月の十二支の反対方位）
  const m = targetDate.getMonth();
  const d = targetDate.getDate();
  const solarMonth = (d < setsuiriDays[m]) ? mod(m - 1, 12) : m;
  const monthBranchIdx = mod(solarMonth + 2, 12); // 寅月=2→branches[2]=寅
  const monthBranchName = branches[monthBranchIdx];
  const monthOppositeBranchName = branches[mod(monthBranchIdx + 6, 12)];
  const monthSaihaiPosition = branchToKyuseiPosition[monthOppositeBranchName];

  // 日盤の五黄の位置（暗剣殺判定用）
  let dayGoouPosition = null;
  for (const [pos, star] of Object.entries(dayBoard)) {
    if (star === 5) dayGoouPosition = parseInt(pos);
  }
  const dayAnkenSatsu = (dayGoouPosition && dayGoouPosition !== 5) ? dayGoouPosition : null;

  // 年盤の凶方位のセット
  const badPositions = new Set();
  if (ankenSatsu) badPositions.add(ankenSatsu);
  badPositions.add(saihaiPosition);
  if (honmeiSatsu) badPositions.add(honmeiSatsu);
  if (honmeiTekiSatsu) badPositions.add(honmeiTekiSatsu);
  if (getsumeiSatsu) badPositions.add(getsumeiSatsu);
  if (getsumeiTekiSatsu) badPositions.add(getsumeiTekiSatsu);

  // 月盤の凶方位のセット
  const monthBadPositions = new Set();
  if (monthAnkenSatsu) monthBadPositions.add(monthAnkenSatsu);
  monthBadPositions.add(monthSaihaiPosition);
  if (honmeiSatsu) monthBadPositions.add(honmeiSatsu);
  if (honmeiTekiSatsu) monthBadPositions.add(honmeiTekiSatsu);
  if (getsumeiSatsu) monthBadPositions.add(getsumeiSatsu);
  if (getsumeiTekiSatsu) monthBadPositions.add(getsumeiTekiSatsu);

  // 日盤の凶方位のセット
  const dayBadPositions = new Set();
  if (dayAnkenSatsu) dayBadPositions.add(dayAnkenSatsu);
  if (honmeiSatsu) dayBadPositions.add(honmeiSatsu);
  if (honmeiTekiSatsu) dayBadPositions.add(honmeiTekiSatsu);
  if (nichimeiSatsu) dayBadPositions.add(nichimeiSatsu);
  if (nichimeiTekiSatsu) dayBadPositions.add(nichimeiTekiSatsu);

  // 吉方位の判定（相生・比和で凶方位以外）
  function calcGoodDirs(board, badSet) {
    const dirs = [];
    for (const [posStr, star] of Object.entries(board)) {
      const pos = parseInt(posStr);
      if (pos === 5 || badSet.has(pos)) continue;
      const starElement = kyuseiStarElements[star - 1];
      const rel = gogyoRelation[honmeiElement]?.[starElement];
      if (rel === "相生" || rel === "比和") {
        dirs.push({
          position: pos,
          direction: kyuseiPositionNames[pos],
          star: kyuseiStarNames[star - 1],
          relationship: rel
        });
      }
    }
    return dirs;
  }

  const goodDirections = calcGoodDirs(yearBoard, badPositions);
  const monthGoodDirections = calcGoodDirs(monthBoard, monthBadPositions);
  const dayGoodDirections = calcGoodDirs(dayBoard, dayBadPositions);

  // 凶方位の詳細リスト
  const badDirections = [];
  if (ankenSatsu) badDirections.push({ direction: kyuseiPositionNames[ankenSatsu], type: "暗剣殺", note: "全員に凶。最も注意が必要な方位" });
  badDirections.push({ direction: kyuseiPositionNames[saihaiPosition], type: "歳破", note: `${yearBranchName}年の反対方位。全員に凶` });
  if (honmeiSatsu) badDirections.push({ direction: kyuseiPositionNames[honmeiSatsu], type: "本命殺", note: "あなたの本命星の方位。特に凶" });
  if (honmeiTekiSatsu) badDirections.push({ direction: kyuseiPositionNames[honmeiTekiSatsu], type: "本命的殺", note: "本命殺の反対方位" });
  if (getsumeiSatsu) badDirections.push({ direction: kyuseiPositionNames[getsumeiSatsu], type: "月命殺", note: "今月の月命星の方位" });
  if (getsumeiTekiSatsu) badDirections.push({ direction: kyuseiPositionNames[getsumeiTekiSatsu], type: "月命的殺", note: "月命殺の反対方位" });

  // 月盤の凶方位リスト
  const monthBadDirections = [];
  if (monthAnkenSatsu) monthBadDirections.push({ direction: kyuseiPositionNames[monthAnkenSatsu], type: "月暗剣殺", note: "今月の暗剣殺。全員に凶" });
  monthBadDirections.push({ direction: kyuseiPositionNames[monthSaihaiPosition], type: "月破", note: `${monthBranchName}月の反対方位。全員に凶` });
  if (honmeiSatsu) monthBadDirections.push({ direction: kyuseiPositionNames[honmeiSatsu], type: "本命殺", note: "あなたの本命星の方位" });
  if (honmeiTekiSatsu) monthBadDirections.push({ direction: kyuseiPositionNames[honmeiTekiSatsu], type: "本命的殺", note: "本命殺の反対方位" });
  if (getsumeiSatsu) monthBadDirections.push({ direction: kyuseiPositionNames[getsumeiSatsu], type: "月命殺", note: "月命星の方位" });
  if (getsumeiTekiSatsu) monthBadDirections.push({ direction: kyuseiPositionNames[getsumeiTekiSatsu], type: "月命的殺", note: "月命殺の反対方位" });

  // 日盤の凶方位リスト
  const dayBadDirections = [];
  if (dayAnkenSatsu) dayBadDirections.push({ direction: kyuseiPositionNames[dayAnkenSatsu], type: "日暗剣殺", note: "本日の暗剣殺。全員に凶" });
  if (honmeiSatsu) dayBadDirections.push({ direction: kyuseiPositionNames[honmeiSatsu], type: "本命殺", note: "あなたの本命星の方位" });
  if (honmeiTekiSatsu) dayBadDirections.push({ direction: kyuseiPositionNames[honmeiTekiSatsu], type: "本命的殺", note: "本命殺の反対方位" });
  if (nichimeiSatsu) dayBadDirections.push({ direction: kyuseiPositionNames[nichimeiSatsu], type: "日命殺", note: "本日の日命星の方位" });
  if (nichimeiTekiSatsu) dayBadDirections.push({ direction: kyuseiPositionNames[nichimeiTekiSatsu], type: "日命的殺", note: "日命殺の反対方位" });

  // 月名（太陽月）
  const solarMonthNames = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
  const monthLabel = solarMonthNames[solarMonth];

  return {
    honmeisei: { number: honmeisei, name: kyuseiStarNames[honmeisei - 1], element: honmeiElement },
    getsumeisei: { number: getsumeisei, name: kyuseiStarNames[getsumeisei - 1], element: kyuseiStarElements[getsumeisei - 1] },
    nichimeisei: { number: nichimeisei, name: kyuseiStarNames[nichimeisei - 1], element: kyuseiStarElements[nichimeisei - 1] },
    yearBoard,
    monthBoard,
    dayBoard,
    adjustedYear,
    yearBranch: yearBranchName,
    monthBranch: monthBranchName,
    monthLabel,
    targetDate,
    goodDirections,
    badDirections,
    badPositions: [...badPositions],
    monthGoodDirections,
    monthBadDirections,
    monthBadPositions: [...monthBadPositions],
    dayGoodDirections,
    dayBadDirections,
    dayBadPositions: [...dayBadPositions]
  };
}

// === 病気リスク分析 ===
const gogyoHealth = {
  "木": { organs: "肝臓・神経系・目・胆嚢", excess: "肝機能過剰、自律神経失調、不眠、ストレス性疾患、怒りっぽさ", deficiency: "肝機能低下、筋力低下、判断力の衰え、慢性疲労" },
  "火": { organs: "心臓・循環器系・血液・小腸", excess: "心臓病、高血圧、動脈硬化、炎症性疾患、興奮状態", deficiency: "血行不良、体温調節機能の低下、活力減退、低血圧" },
  "土": { organs: "胃・脾臓・消化器系・口腔", excess: "消化器系の問題、肥満、生活習慣病、糖尿病、腫瘍", deficiency: "消化吸収力の低下、栄養不足、免疫力低下、胃腸虚弱" },
  "金": { organs: "肺・呼吸器系・皮膚・大腸・骨", excess: "呼吸器系の問題、喘息、皮膚疾患、過剰な防御反応", deficiency: "呼吸機能の低下、肺活量減少、皮膚の弾力性低下、アレルギー" },
  "水": { organs: "腎臓・泌尿器系・生殖器・耳・骨髄", excess: "腎臓・泌尿器系の問題、むくみ、冷え性、生殖機能の乱れ", deficiency: "腎機能低下、骨の弱化、生殖機能の低下、脱水、耳の疾患" }
};

const dayStemConstitution = {
  "甲": "疲労やストレスで頭痛が起きやすく、体調がメンタルに現れやすい。無理をせず限界前に休養を。",
  "乙": "不調が咽喉や首に現れやすい。扁桃腺炎などは甘くみず早めに対処を。",
  "丙": "胃腸が弱く、ストレスから過敏性胃腸炎になりやすい。眼の疲れから肩凝りも慢性化しやすい。",
  "丁": "狭心症など心臓の病気に注意。無理をしすぎないことが大切。定期健康診断を推奨。",
  "戊": "ストレスや疲れが胃に来るタイプ。暴飲暴食に注意。気になる症状は早めに受診。",
  "己": "腸が弱く、腸内環境の乱れから様々な病気になりやすい。体を冷やさないよう注意。",
  "庚": "酸性に偏る体質。生活習慣病や高血圧に注意。食事バランスと定期健診を。",
  "辛": "皮膚が繊細で乾燥・アレルギーに注意。喘息など呼吸器や神経の病気にも注意。",
  "壬": "血液に関する病気に注意。糖尿病、膝や腰の痛みも。下半身を冷やさない工夫を。",
  "癸": "冷え症になりやすく、膀胱炎・腎臓の病気に注意。疲れを溜め込まない工夫を。"
};

function analyzeHealthRisk(day, pillars, counts, taiun, tenchusatsu, currentAge, thisYear, mainStars) {
  const dayElement = elements[stems.indexOf(day.stem)];
  const entries = Object.entries(counts);
  const maxVal = Math.max(...entries.map(([, v]) => v));
  const minVal = Math.min(...entries.map(([, v]) => v));
  const strongest = entries.filter(([, v]) => v === maxVal).map(([k]) => k);
  const weakest = entries.filter(([, v]) => v === minVal).map(([k]) => k);

  // === 統計的知見に基づく宿命リスクプロファイル ===
  // 481名のケース・コントロール研究（ロジスティック回帰、交絡因子調整済み）より
  // ※補正後は有意でない要素も含むため、参考情報として扱う
  const statisticalRiskFactors = [];
  const statisticalProtectiveFactors = [];
  let statisticalRiskScore = 0;

  // リスク亢進因子（OR > 1）
  if (mainStars) {
    if (mainStars.west === "禄存星") {
      statisticalRiskScore += 15;
      statisticalRiskFactors.push({ star: "west_禄存星", OR: 2.27, p: 0.007, note: "全疾患リスクが約2.3倍（統計的有意）" });
    }
    if (mainStars.center === "玉堂星") {
      statisticalRiskScore += 12;
      statisticalRiskFactors.push({ star: "center_玉堂星", OR: 2.29, p: 0.011, note: "全疾患リスクが約2.3倍（統計的有意）" });
    }
    if (mainStars.north === "車騎星") {
      statisticalRiskScore += 12;
      statisticalRiskFactors.push({ star: "north_車騎星", OR: 2.18, p: 0.013, note: "全疾患リスクが約2.2倍、神経疾患でOR=8.8" });
    }
    if (mainStars.south === "玉堂星") {
      statisticalRiskScore += 12;
      statisticalRiskFactors.push({ star: "south_玉堂星", OR: 2.46, p: 0.015, note: "全疾患リスクが約2.5倍（統計的有意）" });
    }
    if (mainStars.east === "禄存星") {
      statisticalRiskFactors.push({ star: "east_禄存星", OR: 6.19, p: 0.002, note: "循環器疾患でOR=6.2（病気カテゴリ別）" });
    }
    if (mainStars.south === "調舒星") {
      statisticalRiskFactors.push({ star: "south_調舒星", OR: 6.25, p: 0.004, note: "パニック障害でOR=6.3（病気カテゴリ別）" });
    }
    if (mainStars.east === "車騎星") {
      statisticalRiskFactors.push({ star: "east_車騎星", OR: 5.21, p: 0.008, note: "パニック障害でOR=5.2（病気カテゴリ別）" });
    }

    // 保護因子（OR < 1）
    if (mainStars.west === "鳳閣星") {
      statisticalRiskScore -= 10;
      statisticalProtectiveFactors.push({ star: "west_鳳閣星", OR: 0.45, p: 0.024, note: "全疾患リスクが約半減（統計的有意・保護的）" });
    }
  }

  // 五行「土」が最強 = 全疾患リスク OR=1.48
  if (strongest.includes("土")) {
    statisticalRiskScore += 5;
    statisticalRiskFactors.push({ star: "strongest_土", OR: 1.48, p: 0.046, note: "土が最強五行で全疾患リスクが約1.5倍" });
  }

  // 宿命天中殺「申酉」= うつ・抑うつ OR=5.57
  if (tenchusatsu === "申酉") {
    statisticalRiskScore += 10;
    statisticalRiskFactors.push({ star: "tenchu_申酉", OR: 5.57, p: 0.0004, note: "うつ・抑うつ疾患でOR=5.6（最も強い関連）" });
  }

  // 病気カテゴリ別リスクプロファイル
  const diseaseSpecificRisks = [];
  if (mainStars) {
    if (mainStars.west === "禄存星") diseaseSpecificRisks.push({ disease: "うつ・抑うつ", OR: 3.94, p: 0.007 });
    if (mainStars.north === "車騎星") diseaseSpecificRisks.push({ disease: "神経疾患", OR: 8.76, p: 0.006 });
    if (mainStars.east === "禄存星") diseaseSpecificRisks.push({ disease: "循環器疾患", OR: 6.19, p: 0.002 });
    if (mainStars.south === "玉堂星") diseaseSpecificRisks.push({ disease: "循環器疾患", OR: 7.56, p: 0.004 });
    if (mainStars.south === "調舒星") diseaseSpecificRisks.push({ disease: "パニック障害", OR: 6.25, p: 0.004 });
    if (mainStars.east === "車騎星") diseaseSpecificRisks.push({ disease: "パニック障害", OR: 5.21, p: 0.008 });
    if (mainStars.west === "石門星") diseaseSpecificRisks.push({ disease: "脳血管・脳腫瘍", OR: 3.65, p: 0.013 });
    if (mainStars.center === "玉堂星") diseaseSpecificRisks.push({ disease: "脳血管・脳腫瘍", OR: 3.66, p: 0.014 });
  }
  if (tenchusatsu === "申酉") diseaseSpecificRisks.push({ disease: "うつ・抑うつ", OR: 5.57, p: 0.0004 });

  // 宿命の体質的弱点
  const natalWeakness = weakest.map(e => ({
    element: e,
    organs: gogyoHealth[e].organs,
    risk: gogyoHealth[e].deficiency
  }));
  const natalExcess = strongest.map(e => ({
    element: e,
    organs: gogyoHealth[e].organs,
    risk: gogyoHealth[e].excess
  }));

  // 五行相剋関係: 剋す五行 → 剋される五行
  const sokoku = { "木": "土", "土": "水", "水": "火", "火": "金", "金": "木" };
  // 相生: 生む五行 → 生まれる五行
  const seisei = { "木": "火", "火": "土", "土": "金", "金": "水", "水": "木" };

  // 大病リスクの具体的病名マッピング
  const majorDiseaseMap = {
    "木": { excess: "肝硬変・肝癌・自律神経失調症・緑内障", deficiency: "慢性肝炎・筋ジストロフィ・視神経萎縮" },
    "火": { excess: "心筋梗塞・脳出血・高血圧性心疾患", deficiency: "心不全・低血圧性ショック・循環不全" },
    "土": { excess: "糖尿病・胃がん・膵臓癌・肝硬化", deficiency: "栄養失調・免疫不全・慢性胃腸炎" },
    "金": { excess: "肺がん・気管支喘息・肺線維症・皮膚癌", deficiency: "肺気腫・慢性呼吸不全・アトピー性皮膚炎" },
    "水": { excess: "腎不全・尿毒症・前立腺癌・子宮筋腫", deficiency: "慢性腎炎・骨粗鬆症・不妊症・難聴" }
  };

  // 大病リスク判定: リスク要因から該当五行を特定し、具体的病名を生成
  function getMajorDiseases(factors, score) {
    const diseases = [];
    const checked = new Set();
    for (const f of factors) {
      for (const el of ["木", "火", "土", "金", "水"]) {
        if (f.includes(el) && !checked.has(el)) {
          checked.add(el);
          const isExcess = f.includes("過剰") || f.includes("強ま");
          const isDeficiency = f.includes("不足") || f.includes("低下") || f.includes("剋さ");
          if (isExcess) diseases.push({ element: el, type: "過剰", diseases: majorDiseaseMap[el].excess });
          if (isDeficiency) diseases.push({ element: el, type: "不足", diseases: majorDiseaseMap[el].deficiency });
        }
      }
    }
    // 天中殺・対冲・60年周期の追加リスク
    if (factors.some(f => f.includes("60年周期"))) diseases.push({ element: "全身", type: "転換点", diseases: "生死に関わる重大な健康危機・突然の発症" });
    if (factors.some(f => f.includes("天中殺")) && diseases.length === 0) diseases.push({ element: "全身", type: "抵抗力低下", diseases: "既存疾患の悪化・感染症への抵抗力低下" });
    return diseases;
  }

  // 各年の健康リスクを計算（全生涯：大運の最後まで）
  const lastTaiunAge = taiun.periods.length > 0 ? taiun.periods[taiun.periods.length - 1].ageTo : currentAge + 50;
  const endYear = thisYear + (lastTaiunAge - currentAge);
  const yearRisks = [];
  for (let y = thisYear - 1; y <= endYear; y++) {
    const yp = getYearPillarForYear(y);
    const yearEl = elements[stems.indexOf(yp.stem)];
    const yearBranchEl = branchElements[yp.branch];
    const isTenchu = isTenchusatsuYear(yp.branch, tenchusatsu);
    const age = y - (thisYear - currentAge);

    let riskScore = 0;
    const riskFactors = [];

    // 1. 命式で過剰な五行が年運でさらに強まる
    if (strongest.includes(yearEl)) {
      riskScore += 20;
      riskFactors.push(`${yearEl}（過剰な性質）が年運でさらに強まり、${gogyoHealth[yearEl].organs}に負担がかかる`);
    }
    if (strongest.includes(yearBranchEl)) {
      riskScore += 12;
      riskFactors.push(`${yearBranchEl}（過剰な性質・地支）が年運の地支で強まり、${gogyoHealth[yearBranchEl].organs}に負担`);
    }

    // 2. 命式で不足な五行が年運で剋される
    if (weakest.includes(yearEl)) {
      // その五行を剋する五行が年運にあるか
      for (const [atk, def] of Object.entries(sokoku)) {
        if (def === yearEl && strongest.includes(atk)) {
          riskScore += 15;
          riskFactors.push(`${yearEl}（不足な性質）が命式の過剰な${atk}に剋され、${gogyoHealth[yearEl].organs}の機能低下リスク`);
        }
      }
    }

    // 3. 不足五行が年運でさらに弱る（剋される五行が年運に来る）
    const attacksWeakest = weakest.some(w => sokoku[yearEl] === w);
    if (attacksWeakest) {
      riskScore += 18;
      const target = sokoku[yearEl];
      riskFactors.push(`年運の${yearEl}が命式の不足な性質${target}を剋し、${gogyoHealth[target].organs}の疾患リスク`);
    }

    // 4. 天中殺年
    if (isTenchu) {
      riskScore += 15;
      riskFactors.push(`${tenchusatsu}天中殺年。心身ともに不安定になりやすく、既存の不調が悪化しやすい`);
    }

    // 5. 対冲（日支との衝突）
    const chongBranch = getChongBranch(day.branch);
    if (yp.branch === chongBranch) {
      riskScore += 12;
      riskFactors.push(`日支${day.branch}と対冲（${yp.branch}）。体調を崩しやすい衝突の年`);
    }
    // 年支・月支との対冲も確認
    const yearChong = getChongBranch(pillars.year.branch);
    const monthChong = getChongBranch(pillars.month.branch);
    if (yp.branch === yearChong) {
      riskScore += 8;
      riskFactors.push(`年支${pillars.year.branch}と対冲。家系・基盤に関わる健康負担`);
    }
    if (yp.branch === monthChong) {
      riskScore += 8;
      riskFactors.push(`月支${pillars.month.branch}と対冲。仕事・日常のストレスが健康に影響`);
    }

    // 6. 大運の五行との関係
    const currentTaiun = taiun.periods.find(p => age >= p.age && age <= p.ageTo);
    if (currentTaiun) {
      const taiunEl = elements[stems.indexOf(currentTaiun.stem)];
      const taiunBranchEl = branchElements[currentTaiun.branch];
      if (strongest.includes(taiunEl) || strongest.includes(taiunBranchEl)) {
        riskScore += 10;
        riskFactors.push(`大運${currentTaiun.stem}${currentTaiun.branch}が命式の過剰な性質をさらに強め、慢性的な負担が継続`);
      }
      if (weakest.some(w => sokoku[taiunEl] === w)) {
        riskScore += 10;
        riskFactors.push(`大運の${taiunEl}が命式の不足な性質を剋し、基礎体力の低下`);
      }
      // 大運天中殺の判定（簡易: 異常干支の連続等は省略し、天中殺範囲との照合）
      const taiunTenchu = isTenchusatsuYear(currentTaiun.branch, tenchusatsu);
      if (taiunTenchu) {
        riskScore += 8;
        riskFactors.push(`大運${currentTaiun.stem}${currentTaiun.branch}が天中殺範囲にあり、10年間の健康基盤が脆弱`);
      }
    }

    // 7. 日干と同じ干支の年（60年に一度の要注意年）
    if (yp.stem === day.stem && yp.branch === day.branch) {
      riskScore += 25;
      riskFactors.push(`日干支と同じ${yp.stem}${yp.branch}が年運に巡る（60年周期の要注意年）。生死に関わる重大な転換点`);
    }

    // 統計的知見に基づく宿命リスクの加算（各年に共通する基礎リスク）
    if (statisticalRiskScore > 0) {
      riskScore += Math.round(statisticalRiskScore * 0.3); // 宿命リスクは30%のみ各年に反映
      if (statisticalRiskFactors.length > 0) {
        const topStat = statisticalRiskFactors.slice(0, 2);
        for (const sf of topStat) {
          riskFactors.push(`【統計的知見】${sf.star}: ${sf.note} (OR=${sf.OR}, p=${sf.p})`);
        }
      }
    }

    riskScore = Math.min(100, riskScore);
    const level = riskScore >= 50 ? "高危険" : riskScore >= 15 ? "軽度注意" : "通常";

    if (riskScore >= 15 && age >= 30 && age <= 90) {
      yearRisks.push({
        year: y,
        age,
        pillar: `${yp.stem}${yp.branch}`,
        riskScore,
        level,
        factors: riskFactors,
        isTenchu,
        majorDiseases: riskScore >= 40 ? getMajorDiseases(riskFactors, riskScore) : []
      });
    }
  }

  // 宿命の体質診断
  const constitution = dayStemConstitution[day.stem];

  return {
    dayElement,
    natalWeakness,
    natalExcess,
    constitution,
    yearRisks: yearRisks.sort((a, b) => b.riskScore - a.riskScore),
    majorDiseaseRisks: yearRisks.filter(r => r.majorDiseases.length > 0 && r.level === "高危険").sort((a, b) => b.riskScore - a.riskScore),
    statisticalProfile: {
      riskFactors: statisticalRiskFactors,
      protectiveFactors: statisticalProtectiveFactors,
      diseaseSpecificRisks: diseaseSpecificRisks,
      baseRiskScore: statisticalRiskScore,
      studyNote: "481名のケース・コントロール研究（ロジスティック回帰、性別・出生年代調整済み）に基づく。AUC=0.66（中程度の判別力）。補正後は個別要素が有意でないため参考情報として扱う。"
    }
  };
}

function getTaiun(date, monthPillar, yearStemIndex, gender) {
  const isYangYear = yearStemIndex % 2 === 0;
  const isMale = gender === "male";
  const forward = (isMale && isYangYear) || (!isMale && !isYangYear);
  const daysToTerm = getNextSolarTerm(date, forward);
  const startAge = Math.round(daysToTerm / 3);
  const monthStemIdx = stems.indexOf(monthPillar.stem);
  const monthBranchIdx = branches.indexOf(monthPillar.branch);
  const periods = [];
  for (let i = 1; i <= 12; i++) {
    const offset = forward ? i : -i;
    const stemIdx = mod(monthStemIdx + offset, 10);
    const branchIdx = mod(monthBranchIdx + offset, 12);
    const age = startAge + (i - 1) * 10;
    periods.push({
      age,
      ageTo: age + 9,
      stem: stems[stemIdx],
      branch: branches[branchIdx]
    });
  }
  return { startAge, forward, periods };
}

const nenunComments = {
  貫索星: ["自分の軸を試される年。孤立しやすいが、それが正しい場合もある。", "周囲と合わないなら無理に合わせるな。ただし独善に注意。"],
  石門星: ["人間関係が動く年。新しい繋がりが生まれるが、質を見極めろ。", "八方美人で終わると何も残らない。誰と深く付き合うか選べ。"],
  鳳閣星: ["楽しみや表現が広がる年。油断すると遊びで終わる。", "余裕があるからこそ怠惰になりやすい。創造に転化しろ。"],
  調舒星: ["感性が研ぎ澄まされる年。孤独感が増すが、作品や成果に昇華できる。", "傷つきやすい時期。被害者意識に浸ると周囲が離れる。"],
  禄存星: ["人望や金運が動く年。与えすぎて消耗しないよう注意。", "見返りを期待する奉仕は取引。純粋に出せないなら引け。"],
  司禄星: ["堅実に蓄える年。地味だが着実に積める時期。", "安定に甘えると停滞。守りながらも小さな挑戦を入れろ。"],
  車騎星: ["行動力が高まる年。攻めの一年だが暴走すると大怪我。", "短気が出やすい。一呼吸おいてから動け。"],
  牽牛星: ["責任や立場が重くなる年。名誉と引き換えにプレッシャー増。", "体面を気にしすぎると本音が死ぬ。格好つけるな。"],
  龍高星: ["変化と改革の年。新しい世界に飛び込める。ただし壊すだけなら無責任。", "刺激を求めて散財・転職を繰り返すと信用が消える。"],
  玉堂星: ["学びと知識が広がる年。資格取得や研究に向く。", "頭でっかちになりやすい。実践なき学問は趣味。"]
};

function getYearPillarForYear(y) {
  return pillarFromIndex(y - 1984);
}

function isTenchusatsuYear(yearBranch, tenchusatsu) {
  return tenchusatsu.includes(yearBranch);
}

// === 開運アクション・ラッキーアドバイス ===
const gogyoLuckyData = {
  "木": { color: "グリーン・青系", direction: "東", season: "春", time: "早朝（5時〜7時）", food: "野菜・豆類・酸味", action: "自然に触れる・植物を育てる・読書・学び直し" },
  "火": { color: "レッド・オレンジ系", direction: "南", season: "夏", time: "昼（11時〜13時）", food: "果物・辛味・赤身肉", action: "人と交流する・表現活動・運動・陽の光を浴びる" },
  "土": { color: "イエロー・ベージュ系", direction: "中央・南西", season: "土用（季節の変わり目）", time: "昼過ぎ（13時〜15時）", food: "穀物・いも類・甘味", action: "整理整頓・記録をつける・家族と過ごす・基盤を固める" },
  "金": { color: "ホワイト・シルバー・ゴールド系", direction: "西", season: "秋", time: "夕方（15時〜17時）", food: "白い食材・辛味・豆類", action: "身だしなみを整える・ルールを見直す・断捨離・決断する" },
  "水": { color: "ブラック・ネイビー・ブルー系", direction: "北", season: "冬", time: "夜（21時〜23時）", food: "黒い食材・塩味・海藻類", action: "静かに内省する・計画を立てる・湯船にゆっくり浸かる・情報を集める" }
};

function buildLuckyAdvice(counts, guardian, balanceType) {
  const weakest = Object.entries(counts).sort((a, b) => a[1] - b[1])[0][0];
  const strongest = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  const weakData = gogyoLuckyData[weakest];
  const strongData = gogyoLuckyData[strongest];
  const guardianData = guardian.guardians.map(g => gogyoLuckyData[g]);

  return {
    weakest,
    strongest,
    weakData,
    strongData,
    guardianData,
    guardians: guardian.guardians,
    advice: `不足している「${weakest}」の性質を補うことが開運の鍵です。ラッキーカラーは${weakData.color}、開運方角は${weakData.direction}、得意な時間帯は${weakData.time}です。食事では${weakData.food}を意識的に取り入れましょう。日常では${weakData.action}を取り入れると運気が安定します。守護神（${guardian.guardians.join("・")}）の性質も意識すると、さらに効果的です。`
  };
}

// === 適職の具体化 ===
const starSpecificJobs = {
  "貫索星": { jobs: ["研究員", "エンジニア", "職人", "フリーランスコンサルタント", "専門技術職"], workStyle: "独立向き・自分のペースを保てる環境がベスト", strengths: "専門性を深めることで評価される" },
  "石門星": { jobs: ["営業マネージャー", "人事担当", "政治家の秘書", "コミュニティマネージャー", "広報"], workStyle: "組織向き・人と人を繋ぐポジションで活きる", strengths: "人脈構築力と調整力が最大の武器" },
  "鳳閣星": { jobs: ["クリエイティブディレクター", "企画プランナー", "イベントプロデューサー", "タレント・インフルエンサー", "ブランド戦略"], workStyle: "自由度の高い環境向き・クリエイティブな裁量があると伸びる", strengths: "表現力と場を盛り上げる力で差別化" },
  "調舒星": { jobs: ["デザイナー", "アーティスト", "写真家", "専門技術コンサルタント", "心理カウンセラー"], workStyle: "一人で深掘りできる時間が必要・感覚を活かす仕事向き", strengths: "独自の感性と審美眼が収入に直結" },
  "禄存星": { jobs: ["教師", "看護師", "カウンセラー", "接客・サービス業", "福祉・介護コンサルタント"], workStyle: "組織向き・人を支えるポジションで信頼を蓄積", strengths: "奉仕精神と気配りでファンを作る力" },
  "司禄星": { jobs: ["経理担当", "公務員", "管理部門", "不動産管理", "品質管理"], workStyle: "組織向き・コツコツ積み上げる安定型がベスト", strengths: "正確さと継続力で欠かせない存在に" },
  "車騎星": { jobs: ["新規事業開発", "営業・開拓職", "起業家", "外回り営業", "スポーツ関連"], workStyle: "独立向き・スピード感を活かせる環境が最適", strengths: "行動力と決断の速さで先行者利益を取る" },
  "牽牛星": { jobs: ["経営者", "管理職", "名誉職・顧問", "コンサルタント", "官僚"], workStyle: "組織のトップ向き・責任ある立場で本領発揮", strengths: "品格と教養で信頼を集め、上のポジションへ" },
  "龍高星": { jobs: ["ベンチャー起業家", "企画開発", "発明家", "戦略コンサルタント", "投資家"], workStyle: "独立向き・常識に縛られない環境で才能が爆発", strengths: "型破りな発想と自由な視点で新しい市場を作る" },
  "玉堂星": { jobs: ["研究者", "コンサルタント", "大学教授", "教育コンサルタント", "ライター・評論家"], workStyle: "組織・独立どちらも可・知的好奇心を満たせる環境が鍵", strengths: "知識の深さと教える力で権威になる" }
};

function buildSpecificJobs(centerStar, workEx) {
  const data = starSpecificJobs[centerStar];
  if (!data) return null;
  return {
    jobs: data.jobs,
    workStyle: data.workStyle,
    strengths: data.strengths,
    score: workEx.score,
    rank: workEx.rank,
    jobTendency: workEx.jobTendency
  };
}

// === 子育て・育児アドバイス ===
const starParentingAdvice = {
  "貫索星": { strength: "自立心を教えるのが上手。子供に「自分で考えさせる」姿勢が身につく。", caution: "厳しすぎると子供が心を閉ざす。たまには甘えさせて安心感を。", tip: "子供の意見を否定せず、まず聞いてからアドバイスする習慣を。" },
  "石門星": { strength: "人との関わり方を自然に教えられる。社交性が子供にも引き継がれる。", caution: "外ばかり気にして家庭内が疎かになりやすい。家での対話時間を意識して。", tip: "家族だけの時間を週に1回は確保し、家族の絆を深めて。" },
  "鳳閣星": { strength: "楽しい家庭を作るのが得意。子供が伸び伸び育つ環境を作れる。", caution: "ルーズさが子供の生活リズムを崩す。基本のけじめは親が示して。", tip: "楽しさとメリハリのバランスを意識。遊び時間と学習時間の切り替えを明確に。" },
  "調舒星": { strength: "子供の感性を尊重できる。個性を伸ばす感覚的な親になれる。", caution: "感情の波が子供に伝染する。親のメンタル安定が子供の安心感に直結。", tip: "子供の感情に寄り添いすぎず、少し引いた視点で見守る練習を。" },
  "禄存星": { strength: "奉仕精神で子供を大切に育てる。感謝の心を自然に教えられる。", caution: "過保護になりやすい。子供の自立を妨げないよう手出しを控える勇気を。", tip: "「やってあげる」より「一緒にやる」を意識。子供の自己肯定感を育てて。" },
  "司禄星": { strength: "堅実さで安定した家庭を作る。規律正しい生活習慣が子供に身につく。", caution: "堅苦しさが子供の自由な発想を縛る。たまにはルールを緩めて。", tip: "基本の生活リズムを守りつつ、週末は少しゆるく過ごすメリハリを。" },
  "車騎星": { strength: "行動力で子供に「やってみる勇気」を教えられる。", caution: "スピードが早すぎて子供がついていけない。子供のペースに合わせる忍耐を。", tip: "子供が失敗してもすぐ介入せず、自分でやり切る経験をさせよう。" },
  "牽牛星": { strength: "品格と礼儀を教えられる。社会性の高い子供に育ちやすい。", caution: "期待が高すぎると子供がプレッシャーを感じる。完璧を求めすぎないで。", tip: "子供の個性を尊重し、親の理想を押し付けないバランスを大切に。" },
  "龍高星": { strength: "自由な発想を尊重できる。子供の個性を最大限に伸ばす親になれる。", caution: "自由すぎて子供が不安になることも。最低限のルールは設定して。", tip: "「自由と責任はセット」と教え、選択の結果を自分で受け止めさせる。" },
  "玉堂星": { strength: "知的好奇心を共有できる。学ぶ楽しさを子供に伝えられる。", caution: "理屈っぽすぎると子供が反発する。感情でも繋がる時間を作って。", tip: "一緒に本を読んだり博物館に行くなど、知的好奇心を共有する時間を。" }
};

function buildParentingAdvice(centerStar) {
  return starParentingAdvice[centerStar] || null;
}

// === トラブル予防ガイド ===
const starTroublePattern = {
  "貫索星": "自分の考えに固執して人と衝突しやすい。意地を張って関係を壊すリスク。",
  "石門星": "誰にでも良い顔をして信頼を失う。八方美人が裏目に出るリスク。",
  "鳳閣星": "危機感が薄くて大事な時期に準備不足になる。怠慢が致命傷になるリスク。",
  "調舒星": "感情の波で周囲を振り回す。感覚的判断で現実を見落とすリスク。",
  "禄存星": "尽くしすぎて自分をすり減らす。依存される関係に巻き込まれるリスク。",
  "司禄星": "堅実さが行き過ぎてチャンスを逃す。変化への抵抗が孤立を招くリスク。",
  "車騎星": "スピード重視で周囲を置き去りにする。決断が早すぎて失敗するリスク。",
  "牽牛星": "プライドが高すぎて人を遠ざける。面子にこだわって実質を損するリスク。",
  "龍高星": "自由を求めて約束を破る。突発的な行動で周囲を混乱させるリスク。",
  "玉堂星": "理屈で人を傷つける。知的な優越感が人間関係を壊すリスク。"
};

function buildTroublePrevention(centerStar, tenchusatsu, turningPoints) {
  const pattern = starTroublePattern[centerStar] || "";
  const tenchuPeriods = tenchusatsu || "";

  const turningPointRisks = (turningPoints || []).map(tp => {
    return `${tp.age}歳前後（${tp.type}）：${tp.description || ""}`;
  });

  return {
    pattern,
    tenchuPeriods,
    turningPointRisks,
    advice: `通常時でも「${pattern}」という傾向があります。特に${tenchuPeriods}の期間中は、この傾向が強まりやすいため、大きな決断や人間関係の変更は避け、整理・準備に徹してください。${turningPointRisks.length > 0 ? "また、以下の時期は特に注意が必要です：\n" + turningPointRisks.join("\n") : ""}`
  };
}

// === 人生のターニングポイント算出 ===
function analyzeTurningPoints(day, pillars, mainStars, taiun, tenchusatsu, birthYear, currentAge) {
  const points = [];
  const dayEl = elements[stems.indexOf(day.stem)];
  const goodStars = ["禄存星", "司禄星", "石門星", "玉堂星", "牽牛星", "貫索星"];
  const badStars = ["調舒星", "龍高星", "車騎星"];
  const yangStars = [mainStars.center, mainStars.north, mainStars.south, mainStars.east, mainStars.west];

  // 位相法の専門用語を分かりやすく変換
  const topoExplain = (results) => {
    return results.map((r) => {
      const labelMap = { "年支": "実家・先祖", "月支": "親・仕事環境", "日支": "配偶者・自分自身", "宿命全体": "人生全体" };
      const area = labelMap[r.label] || r.label;
      if (r.name === "支合") return `「${area}」と協力関係になり、物事が順調に進みやすい`;
      if (r.name === "対冲") return `「${area}」と正面衝突し、予期しない変化やトラブルが起きやすい`;
      if (r.name === "害法") return `「${area}」との間でストレスが蓄積し、体調不良や人間関係の裏切りに遭いやすい`;
      if (r.name === "破法") return `「${area}」との関係で決断が揺れやすく、重要な判断は人と相談すべき`;
      if (r.name.includes("刑")) return `「${area}」との間で摩擦や葛藤が生じやすく、身内とぶつかりやすい`;
      if (r.name.includes("三合会局")) return `三つの地支が協力して強力なエネルギーを生み、異業種や海外との縁で大成するチャンス`;
      if (r.name.includes("方三位")) return `同じ分野に集中しやすく、専門知識や技術で高い評価を得るチャンス`;
      if (r.name.includes("律音")) return `同じ干支が重なる分岐点。道が2つに別れやすい重要な岐道`;
      if (r.name.includes("大半会")) return `天干が同じで地支が半会し、広がりのある展開を迎える飛躍の年`;
      if (r.name.includes("納音")) return `物事が一つにまとまる性質が強まり、用心深く行動すると流れを良い方向に変えられる`;
      if (r.name.includes("天剋地冲")) return `人生の曲がり角となる大きな変化が起きやすい年`;
      return r.note || r.name;
    });
  };

  // === 大運レベルの判定 ===
  taiun.periods.forEach((p, idx) => {
    const star = getMainStar(day.stem, p.stem);
    const isTenchu = isTenchusatsuYear(p.branch, tenchusatsu);
    const prevP = idx > 0 ? taiun.periods[idx - 1] : null;
    const prevStar = prevP ? getMainStar(day.stem, prevP.stem) : null;
    const prevTenchu = prevP ? isTenchusatsuYear(prevP.branch, tenchusatsu) : false;
    const yearStart = birthYear + p.age;
    const topoResults = analyzeBranchTopology(p.branch, pillars, p.stem);
    const topoGo = topoResults.filter((r) => r.group === "合法");
    const topoSan = topoResults.filter((r) => r.group === "散法");
    const starInYang = yangStars.includes(star);

    // 1. 大運の切り替わり（星が変わった時）
    if (prevStar && prevStar !== star) {
      const events = [];
      if (goodStars.includes(star)) {
        if (star === "禄存星" || star === "司禄星") events.push("家庭運・パートナーシップ運が上昇。結婚・出産・マイホーム購入のタイミング。長年付き合っていた人との結婚が決まる、待望の子どもに恵まれる、住宅購入のチャンスが訪れる");
        if (star === "石門星") events.push("人脈運が急拡大。新しいコミュニティや組織での活躍が期待できる。新しい職場で重要プロジェクトの中心メンバーに抜擢される、業界団体でリーダー役を任される");
        if (star === "玉堂星") events.push("学習運・資格運が好調。専門性を深めることで評価が高まる。難関資格を取得して収入アップにつながる、大学院や留学で専門性を高める");
        if (star === "牽牛星") events.push("社会的責任・名誉運が上昇。地位が上がり名誉ある立場を任される。管理職に昇進する、業界賞や社内表彰を受ける");
        if (star === "貫索星") events.push("独立・自立運が旺盛。自分の道を切り開く決断の時期。独立してフリーランスや起業する、新規事業の責任者になる");
      }
      if (badStars.includes(star)) {
        if (star === "調舒星") events.push("感受性が鋭くなり芸術や精神面で深まる一方、人間関係で孤立しやすい。創作活動に没頭するが周囲と意見が合わず疎外感を感じる、職場で自分の意見が通らずストレスが溜まる");
        if (star === "龍高星") events.push("現状を壊して新しい道を切り開く変革期。思い切って転職や独立を決意する、住み慣れた街を離れて新しい土地に引っ越す");
        if (star === "車騎星") events.push("行動力と競争心が高まるが、摩擦や衝突に注意。営業成績でトップを争うなど競争が激化する、職場で意見対立が起きやすい");
      }
      if (events.length > 0) {
        let score = 50;
        if (starInYang) score += 15;
        if (topoGo.length > 0) { score += 10; topoExplain(topoGo).forEach((t) => events.push(t)); }
        if (topoSan.length > 0) { score += 8; topoExplain(topoSan).forEach((t) => events.push(t)); }
        if (isTenchu) score += 10;
        points.push({ age: p.age, year: yearStart, type: "大運切り替わり", star, events, isTenchu, score });
      }
    }

    // 2. 天中殺の開始・終了（大運レベル）
    if (isTenchu && !prevTenchu) {
      const events = [
        "ご縁が不安定になりやすく、大きな決断や新規スタートは避けるべき時期の始まり。結婚・離婚・起業・転職などの重要な決断はこの時期を避けるのが無難",
        "これまでの成果を見直し、整理・準備に使うことで次の飛躍の土台を作る時期。スキルアップの勉強に集中する、人脈の整理と健康管理に時間を使う"
      ];
      let score = 60;
      if (topoSan.length > 0) { score += 12; topoExplain(topoSan).forEach((t) => events.push(t)); }
      if (starInYang) score += 8;
      points.push({ age: p.age, year: yearStart, type: "天中殺開始", star, events, isTenchu: true, score });
    }
    if (!isTenchu && prevTenchu) {
      const events = [
        "天中殺が明け、新しいご縁やチャンスが動き出す時期。突然良いオファーが舞い込む、新しい人脈から仕事の話が進む、恋人やパートナーとのご縁ができやすい",
        "準備してきたことが一気に花開きやすい時期。天中殺中に勉強していた資格が役に立って仕事が決まる、温めていた企画が承認される"
      ];
      let score = 55;
      if (topoGo.length > 0) { score += 12; topoExplain(topoGo).forEach((t) => events.push(t)); }
      points.push({ age: p.age, year: yearStart, type: "天中殺終了", star, events, isTenchu: false, score });
    }
  });

  // === 年運レベルの判定（ピンポイント） ===
  for (let age = 20; age <= 60; age++) {
    const year = birthYear + age;
    const yp = getYearPillarForYear(year);
    const yearStar = getMainStar(day.stem, yp.stem);
    const yearEl = elements[stems.indexOf(yp.stem)];
    const yearRel = gogyoRelation[dayEl][yearEl];
    const isYearTenchu = isTenchusatsuYear(yp.branch, tenchusatsu);

    // その年の大運を取得
    const currentTaiunP = taiun.periods.find((p) => age >= p.age && age <= p.ageTo);
    const taiunStar = currentTaiunP ? getMainStar(day.stem, currentTaiunP.stem) : null;

    // 年運の位相法
    const yearTopo = analyzeBranchTopology(yp.branch, pillars, yp.stem);
    const yearTopoGo = yearTopo.filter((r) => r.group === "合法");
    const yearTopoSan = yearTopo.filter((r) => r.group === "散法");

    // 特殊な位相法（律音・大半会・納音・天剋地冲・三合会局完成）を検出
    const specialTopo = yearTopo.filter((r) =>
      r.name.includes("律音") || r.name.includes("大半会") || r.name.includes("納音") ||
      r.name.includes("天剋地冲") || r.name.includes("三合会局") || r.name.includes("方三位")
    );

    // 3. 特殊な位相法が成立する年（ピンポイント）
    if (specialTopo.length > 0) {
      const events = [];
      let score = 45;
      specialTopo.forEach((r) => {
        const labelMap = { "年支": "実家・先祖", "月支": "親・仕事環境", "日支": "配偶者・自分自身", "宿命全体": "人生全体" };
        const area = labelMap[r.label] || r.label;
        if (r.name.includes("律音")) {
          events.push(`「${area}」と同じ干支が重なる分岐点（${r.name}）。道が2つに別れる重要な岐道。仕事の方向転換を迫られる、人生の大きな選択を迫られる`);
          score += 20;
        }
        if (r.name.includes("大半会")) {
          events.push(`「${area}」と大半会する飛躍の年。天干が同じで地支が半会し、広がりのある展開が期待できる。事業規模が拡大する、異業種交流で大きなチャンスを掴む`);
          score += 18;
        }
        if (r.name.includes("納音")) {
          events.push(`「${area}」と納音する年。物事が一つにまとまる性質が強まる。用心深く行動すると流れを良い方向に変えられる。それまでの経験を一つに統合して新しいステージに進む`);
          score += 15;
        }
        if (r.name.includes("天剋地冲")) {
          events.push(`「${area}」と天剋地冲する年。人生の曲がり角となる大きな変化が起きやすい。職場環境が総入れ替えになる、信じてきた常識が覆る、身の回りの断捨離を迫られる`);
          score += 22;
        }
        if (r.name.includes("三合会局")) {
          events.push(`三つの地支が協力して強力なエネルギーを生む年（${r.name}）。異業種や海外との縁で大成するチャンス。海外事業を立ち上げる、異分野のコラボで大成功する`);
          score += 20;
        }
        if (r.name.includes("方三位")) {
          events.push(`同じ季節の地支が揃い一つの分野に集中する年（${r.name}）。専門知識や技術で高い評価を得るチャンス。専門性が認められて業界の権威になる、研究が成果として認められる`);
          score += 16;
        }
      });
      if (isYearTenchu) { score += 10; events.push("この年は天中殺でもあるため、変化がより劇的になりやすい。無理を避け、状況を見極めてから行動するのが安全"); }
      if (events.length > 0) {
        points.push({ age, year, type: specialTopo[0].name.includes("天剋地冲") ? "天剋地冲" : specialTopo[0].name.includes("律音") ? "律音" : specialTopo[0].name.includes("大半会") ? "大半会" : specialTopo[0].name.includes("納音") ? "納音" : specialTopo[0].name.includes("三合会局") ? "三合会局" : "方三位", star: yearStar, events, isTenchu: isYearTenchu, score });
      }
    }

    // 4. 天中殺の開始・終了（年運レベル：天中殺範囲の境界年）
    const prevYp = getYearPillarForYear(year - 1);
    const prevYearTenchu = isTenchusatsuYear(prevYp.branch, tenchusatsu);
    if (isYearTenchu && !prevYearTenchu && !points.some(pt => pt.age === age && pt.type === "天中殺開始")) {
      const events = [
        `${year}年（${age}歳）から天中殺に入る。ご縁が不安定になりやすく、大きな決断は避けるべき時期の始まり。結婚・離婚・起業・転職などの重要な決断はこの年を避ける`,
        "この年から約5年間は整理・準備に使うことで次の飛躍の土台を作る時期。スキルアップの勉強に集中する、健康管理や人脈の整理に時間を使う"
      ];
      let score = 55;
      if (yearTopoSan.length > 0) { score += 10; topoExplain(yearTopoSan).forEach((t) => events.push(t)); }
      points.push({ age, year, type: "天中殺開始", star: yearStar, events, isTenchu: true, score });
    }
    if (!isYearTenchu && prevYearTenchu && !points.some(pt => pt.age === age && pt.type === "天中殺終了")) {
      const events = [
        `${year}年（${age}歳）で天中殺が明ける。新しいご縁やチャンスが動き出す時期。突然良いオファーが舞い込む、新しい人脈から仕事の話が進む、恋人とのご縁ができやすい`,
        "準備してきたことが一気に花開きやすい時期。天中殺中に勉強していた資格が役に立って仕事が決まる、温めていた企画が承認される"
      ];
      let score = 50;
      if (yearTopoGo.length > 0) { score += 10; topoExplain(yearTopoGo).forEach((t) => events.push(t)); }
      points.push({ age, year, type: "天中殺終了", star: yearStar, events, isTenchu: false, score });
    }

    // 5. 日干支と同じ年（60年周期の大転換点）
    if (yp.stem === day.stem && yp.branch === day.branch) {
      const events = [
        `${year}年（${age}歳）は日干支と同じ干支が巡る60年周期の大転換点。人生の大きな区切りとなる年。これまでの人生を総括し、次のステージの方向性が決まる`,
        "生死に関わるような重大な転換点になりやすく、健康面でも要注意。大病を機に生活習慣を変える、人生観が大きく変わる出来事が起きる"
      ];
      let score = 65;
      if (yearTopoGo.length > 0) { score += 8; topoExplain(yearTopoGo).forEach((t) => events.push(t)); }
      if (yearTopoSan.length > 0) { score += 8; topoExplain(yearTopoSan).forEach((t) => events.push(t)); }
      points.push({ age, year, type: "60年周期の大転換", star: yearStar, events, isTenchu: isYearTenchu, score });
    }

    // 6. 年運星が陽占の主星と一致＋位相法の強力な関係
    const starInYang = yangStars.includes(yearStar);
    if (starInYang && (yearTopoGo.length >= 2 || yearTopoSan.length >= 2)) {
      const events = [];
      let score = 42;
      if (yearTopoGo.length >= 2) {
        events.push(`この年は「${yearStar}」があなたの命式の星と一致し、複数の協力関係が同時に成立する強運の年。複数の人からの支援が同時に届き、大きなプロジェクトが実現する`);
        score += 15;
        topoExplain(yearTopoGo).forEach((t) => events.push(t));
      }
      if (yearTopoSan.length >= 2) {
        events.push(`この年は「${yearStar}」があなたの命式の星と一致するが、複数の摩擦要素も同時に出る変化の年。チャンスと壁が同時に訪れ、乗り越えれば大きく成長する`);
        score += 12;
        topoExplain(yearTopoSan).forEach((t) => events.push(t));
      }
      if (events.length > 0) {
        points.push({ age, year, type: yearTopoGo.length >= 2 ? "運気の好転" : "運気の転換", star: yearStar, events, isTenchu: isYearTenchu, score });
      }
    }
  }

  // 重複する年をマージ（同じ年齢のポイントを統合）
  const merged = {};
  points.forEach((p) => {
    if (!merged[p.age]) {
      merged[p.age] = p;
    } else {
      // よりスコアの高い方をベースにしつつ、イベントを統合
      const existing = merged[p.age];
      if (p.score > existing.score) {
        merged[p.age] = { ...p, events: [...new Set([...existing.events, ...p.events])] };
      } else {
        existing.events = [...new Set([...existing.events, ...p.events])];
        existing.score = Math.max(existing.score, p.score);
      }
    }
  });

  const mergedPoints = Object.values(merged);
  // 20歳〜60歳の範囲に絞る
  const filtered = mergedPoints.filter((p) => p.age >= 20 && p.age <= 60);
  // スコア順にソートして上位3件のみ残す
  filtered.sort((a, b) => b.score - a.score);
  const top = filtered.slice(0, 3);
  // 年齢順に並び直す
  top.sort((a, b) => a.age - b.age);
  return top;
}
