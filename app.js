// render + DOMイベント配線（エントリポイント）
// このファイルは app.js から分割。読み込み順序は index.html / sw.js / バッチスクリプトを参照。
function render(event) {
  if (event) event.preventDefault();
  const result = document.querySelector("#result");
  const lastNameInput = document.querySelector("#lastName");
  const firstNameInput = document.querySelector("#firstName");
  const birthYearInput = document.querySelector("#birthYear");
  const birthMonthInput = document.querySelector("#birthMonth");
  const birthDayInput = document.querySelector("#birthDay");
  const genderSelect = document.querySelector("#gender");
  const birthYear = parseInt(birthYearInput.value, 10);
  const birthMonth = parseInt(birthMonthInput.value, 10);
  const birthDay = parseInt(birthDayInput.value, 10);
  if (!birthYear || !birthMonth || !birthDay) {
    alert("生年月日を正しく入力してください");
    return;
  }
  const date = new Date(birthYear, birthMonth - 1, birthDay);
  if (isNaN(date.getTime())) {
    alert("生年月日が不正です");
    return;
  }
  const birthdateDisplay = `${birthYear}-${String(birthMonth).padStart(2, "0")}-${String(birthDay).padStart(2, "0")}`;
  const lastName = lastNameInput.value.trim();
  const firstName = firstNameInput.value.trim();
  const name = (lastName || firstName) ? `${lastName} ${firstName}`.trim() : "あなた";
  const year = getYearPillar(date);
  const month = getMonthPillar(date, stems.indexOf(year.stem));
  const day = getDayPillar(date);
  const pillars = { year, month, day };
  const allPillars = [year, month, day];
  const counts = countElements(allPillars);
  const balanceType = getBalanceType(counts);
  const daysSinceSetsuiri = getDaysSinceSetsuiri(date);
  const zoukan = {
    year: getZoukan(year.branch, daysSinceSetsuiri),
    month: getZoukan(month.branch, daysSinceSetsuiri),
    day: getZoukan(day.branch, daysSinceSetsuiri)
  };
  const mainStars = {
    north: getMainStar(day.stem, year.stem),
    south: getMainStar(day.stem, month.stem),
    east: getMainStar(day.stem, zoukan.year),
    west: getMainStar(day.stem, zoukan.day),
    center: getMainStar(day.stem, zoukan.month),
    companion: getMainStar(day.stem, stems[mod(stems.indexOf(year.stem) + 5, 10)])
  };
  const energy = [getEnergyStar(day.stem, year.branch), getEnergyStar(day.stem, month.branch), getEnergyStar(day.stem, day.branch)];
  const energyYear = { pillar: "year", name: energy[0] };
  const energyMonth = { pillar: "month", name: energy[1] };
  const energyDay = { pillar: "day", name: energy[2] };
  const tenchusatsu = getTenchusatsu(day.index);
  const maxCount = Math.max(...Object.values(counts), 1);
  const gender = genderSelect.value;
  const taiun = getTaiun(date, month, stems.indexOf(year.stem), gender);
  const currentAge = Math.floor((new Date() - date) / (365.25 * 86400000));
  const seimeiResult = analyzeSeimei(lastName, firstName);
  const topologyResults = analyzeTopology(pillars);
  const fateTenchu = analyzeFateTenchusatsu(pillars);
  const guardian = getGuardianElements(counts);
  const thisYear = 2026;
  const yearlyFortune = analyzeYearlyFortune(day, pillars, taiun, currentAge, thisYear, balanceType);
  const dailyMonthlyFortune = analyzeDailyMonthlyFortune(day, pillars, tenchusatsu, balanceType);
  const healthRisk = analyzeHealthRisk(day, pillars, counts, taiun, tenchusatsu, currentAge, thisYear, mainStars);
  const mote = analyzeMote(mainStars, energy, counts, day, pillars);
  const turningPoints = analyzeTurningPoints(day, pillars, mainStars, taiun, tenchusatsu, birthYear, currentAge);
  const workEx = calcWorkExcellence(mainStars.center, mainStars.north, mainStars.south, energy, counts, pillars);
  const luckyAdvice = buildLuckyAdvice(counts, guardian, balanceType);
  const specificJobs = buildSpecificJobs(mainStars.center, workEx);
  const parentingAdvice = buildParentingAdvice(mainStars.center);
  const troublePrevention = buildTroublePrevention(mainStars.center, tenchusatsu, turningPoints);
  const ishiki = analyzeIshiki(pillars, day);
  const sanbun = analyzeSanbun(mainStars, [energyYear, energyMonth, energyDay]);

  // buildReading用のextraデータを準備
  const readingExtra = {
    ryudo: analyzeRyudo(mainStars),
    junkan: analyzeJunkan(mainStars),
    eastSouth: analyzeEastSouth(mainStars),
    joritsu: analyzeJoritsu(mainStars),
    starCombos: analyzeStarCombos(mainStars, [energyYear, energyMonth, energyDay]),
    tripleStars: analyzeTripleStar(mainStars),
    energyBias: analyzeEnergyBias([energyYear, energyMonth, energyDay]),
    kizu: analyzeKizu(counts),
    sekishoku: analyzeSekishoku(mainStars),
    sanbun: sanbun,
    topology: topologyResults
  };
  const reading = buildReading(name, pillars, mainStars, energy, counts, tenchusatsu, seimeiResult, readingExtra);

  // 浮気リスク・結婚適性度を事前計算（saveToHistoryで使用）
  const spouseEnergyForScore = getEnergyStar(day.stem, day.branch);
  const isDoubleEnForScore = mainStars.east === mainStars.west || yinYangPairStar[mainStars.east] === mainStars.west;
  const abnormalMatchesForScore = ["year", "month", "day"].map((key) => getAbnormalZodiac(pillars[key].stem, pillars[key].branch)).filter(Boolean);
  const hasAbnormalForScore = abnormalMatchesForScore.length > 0;
  const hasTopThreeAbnormalForScore = ["year", "month", "day"].some((key) => abnormalTopThree.includes(pillars[key].stem + pillars[key].branch));
  const gogyoValsForScore = Object.values(counts);
  const gogyoBalanceForScore = Math.max(...gogyoValsForScore) - Math.min(...gogyoValsForScore);
  const gogyoEntriesForScore = Object.entries(counts);
  const gogyoMaxForScore = Math.max(...gogyoValsForScore);
  const gogyoMinForScore = Math.min(...gogyoValsForScore);
  const weakestGogyoForScore = gogyoEntriesForScore.filter(([, v]) => v === gogyoMinForScore).map(([k]) => k);
  const topologyNamesForScore = topologyResults.map(r => r.name);
  const dayElementForScore = elements[stems.indexOf(day.stem)];
  const dayYinYangForScore = yinYang[stems.indexOf(day.stem)];
  const affairScore = getAffairRiskScore({
    westStar: mainStars.west,
    spouseEnergyName: spouseEnergyForScore.name,
    isDoubleEn: isDoubleEnForScore,
    hasAbnormal: hasAbnormalForScore,
    hasTopThreeAbnormal: hasTopThreeAbnormalForScore,
    centerStar: mainStars.center,
    northStar: mainStars.north,
    southStar: mainStars.south,
    eastStar: mainStars.east,
    dayStem: day.stem,
    gogyoBalance: gogyoBalanceForScore,
    dayElement: dayElementForScore,
    dayYinYang: dayYinYangForScore,
    tenchusatsu,
    topologyNames: topologyNamesForScore,
    weakestGogyo: weakestGogyoForScore,
    balanceType,
    gender
  });
  const marriageScore = getMarriageScore({
    centerStar: mainStars.center,
    westStar: mainStars.west,
    spouseEnergyName: spouseEnergyForScore.name,
    isDoubleEn: isDoubleEnForScore,
    hasAbnormal: hasAbnormalForScore,
    hasTopThreeAbnormal: hasTopThreeAbnormalForScore,
    affairScore,
    gogyoBalance: gogyoBalanceForScore,
    dayElement: dayElementForScore,
    dayYinYang: dayYinYangForScore,
    eastStar: mainStars.east,
    northStar: mainStars.north,
    tenchusatsu,
    topologyNames: topologyNamesForScore,
    weakestGogyo: weakestGogyoForScore,
    balanceType,
    gender
  });
  const lifeSummary = buildLifeSummary(mainStars, energy, counts, balanceType, tenchusatsu, ishiki, sanbun, mote, workEx, marriageScore, affairScore, turningPoints, healthRisk, gender, `${birthdateDisplay}|${name}`);
  const lifeChronology = buildLifeChronology(taiun, turningPoints, healthRisk, marriageScore, affairScore, workEx, seimeiResult, tenchusatsu, birthYear, gender, day, currentAge, mote, isDoubleEnForScore);
  const monthCalendar = analyzeMonthCalendar(day, pillars, tenchusatsu, thisYear);
  const fortuneCurve = buildFortuneCurve(day, pillars, taiun, tenchusatsu, birthYear, currentAge);
  const kyuseiResult = analyzeKyuseiDirections(date, new Date());

  result.classList.remove("hidden");
  console.log("[render] starting, simple-mode:", document.body.classList.contains("simple-mode"));
  result.innerHTML = `
    <div class="result-card result-header">
      <div>
        <h2>${name}さんの鑑定結果</h2>
        <div class="result-version">v2.0.1</div>
        <p class="expert-only">${birthdateDisplay} 生まれ / ${tenchusatsu}天中殺 / 日干 ${day.stem}（${elements[stems.indexOf(day.stem)]}・${yinYang[stems.indexOf(day.stem)]}）</p>
        <p class="simple-only">${birthdateDisplay} 生まれ / ${gender === "male" ? "男性" : "女性"} / ${(() => { const z = getZodiacSign(birthMonth, birthDay); return `${z.symbol} ${z.name}`; })()}</p>
      </div>
    </div>
    <div class="view-toggle-wrap">
      <label class="view-toggle">
        <input type="checkbox" id="viewModeToggle" />
        <span class="view-toggle-slider"></span>
        <span class="view-toggle-label-expert">専門用語あり</span>
        <span class="view-toggle-label-simple">専門用語なし</span>
      </label>
      <p class="view-toggle-hint expert-only">専門用語を含む詳細表示中。切り替えると分かりやすい表示になります。</p>
      <p class="view-toggle-hint simple-only">分かりやすい表示中。切り替えると専門的な詳細が見られます。</p>
    </div>
    <nav class="simple-only toc-nav">
      <a href="#sec-summary">ざっくり</a>
      <a href="#sec-love">恋愛・結婚</a>
      <a href="#sec-mote">人気度</a>
      <a href="#sec-graph">運気曲線</a>
      <a href="#sec-chronology">人生年表</a>
      <a href="#sec-fortune">今年の運勢</a>
      <a href="#sec-health">健康</a>
    </nav>
    ${(() => {
      const today = new Date();
      const dateKey = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
      const dirs = kyuseiResult.dayGoodDirections.map(g => g.direction);
      const dirActions = {
        "北": "北の方角へお出かけ。静かなカフェや水辺でゆっくりすると運気アップ",
        "北東": "北東の方角へのお出かけが吉。新しい場所の開拓に向いています",
        "東": "東の方角へ散歩やお買い物。朝の光を浴びると気分が上がります",
        "南東": "南東の方角のお店や公園へ。おしゃれな場所で気分転換を",
        "南": "南の方角にお出かけ。人に会う予定は南側の場所ですると◎",
        "南西": "南西の方角でゆったり過ごすと心が整います",
        "西": "西の方角にお出かけ。ご褒美スイーツや買い物にぴったり",
        "北西": "北西の方角への移動が吉。大切な話は北西側の場所で"
      };
      const luckyActions = [
        "いつもと違う道を歩いてみると、小さな発見がありそう",
        "大切な人に「ありがとう」と連絡してみると、関係が深まります",
        "身の回りをひとつ片付けると、心もすっきりします",
        "好きな飲み物でひと息つく時間を作ると、運が整います",
        "ゆっくりお風呂に入って疲れを流すと、明日が軽くなります",
        "気になっていたことを始めるのに良い日。小さな一歩でOK",
        "美味しいもので自分にご褒美。心が満たされる日です",
        "お気に入りの音楽をかけて、気分を上げましょう",
        "窓を開けて新しい空気を入れると、気の巡りが良くなります",
        "植物に水をあげたり緑に触れると、心が落ち着きます",
        "言いたかったことをやさしく伝えるのに良い日です",
        "いい香りのアロマやお香で、部屋を整えると吉"
      ];
      const action = pickSeeded(luckyActions, `${dateKey}|${name}`, "lucky");
      const mainDir = dirs[0] || "";
      const dirText = dirs.length > 0
        ? `今日の吉方位は「${dirs.join("・")}」。${dirActions[mainDir] || `${mainDir}の方角へ出かけると運気が上がります`}`
        : "今日は吉方位が少ない日。家でゆっくり過ごすのが吉です";
      return `<div class="result-card simple-only lucky-today-card">
        <h3>🌟 今日のラッキー</h3>
        <p class="lucky-today-dir">${dirText}</p>
        <p class="lucky-today-action">${action}</p>
      </div>`;
    })()}
    <div class="result-card life-summary-card" id="sec-summary">
      <h3 class="expert-only">総合人生鑑定</h3>
      <h3 class="simple-only">あなたの人生、ざっくりいうと</h3>
      <div class="info-box is-gold">
        <p class="info-text is-lead">${lifeSummary.personality}</p>
        <p class="info-text mt-6">${lifeSummary.lifeFlow}</p>
      </div>
      <div class="life-summary-grid">
        <div class="life-summary-item"><b>運の掴み方</b><span>${lifeSummary.effortType}</span></div>
        <div class="life-summary-item"><b>仕事の向き</b><span class="expert-only">${lifeSummary.work}</span><span class="simple-only">${lifeSummary.workSimple}</span></div>
        <div class="life-summary-item"><b>結婚の向き</b><span class="expert-only">${lifeSummary.marriage}</span><span class="simple-only">${lifeSummary.marriageSimple}</span></div>
        <div class="life-summary-item"><b class="expert-only">浮気の傾向</b><b class="simple-only">浮気の心配</b><span class="expert-only">${lifeSummary.affair}</span><span class="simple-only">${lifeSummary.affairSimple}</span></div>
        <div class="life-summary-item"><b>人気度</b><span class="expert-only">${lifeSummary.popularity}</span><span class="simple-only">${lifeSummary.popularitySimple}</span></div>
        <div class="life-summary-item"><b>健康</b><span>${lifeSummary.health}</span></div>
        <div class="life-summary-item"><b>人生の転機</b><span>${lifeSummary.turningPoints}</span></div>
        <div class="life-summary-item"><b>天中殺</b><span>${lifeSummary.tenchu}</span></div>
      </div>
      <div class="life-advice-box">
        <h4 class="expert-only">人生のワンポイントアドバイス</h4>
        <h4 class="simple-only">あなたへのメッセージ</h4>
        <div class="life-advice-text">${lifeSummary.onePointAdvice.split("\n\n").map(p => `<p>${p}</p>`).join("")}</div>
      </div>
    </div>
    <div class="result-card fortune-curve-card" id="sec-graph">
      <h3 class="expert-only">運気曲線（年運×大運 0〜90歳）</h3>
      <h3 class="simple-only">あなたの人生の運気曲線</h3>
      <p class="simple-only note mb-14">一生の運気の波をグラフにしました。山が高い時期は積極的に、低い時期は無理せず準備に回ると◎。金色の点は人生の転機、薄い赤の帯は天中殺の年です。</p>
      <div class="fortune-curve-wrap">${buildFortuneCurveSVG(fortuneCurve, currentAge, turningPoints)}</div>
      <div class="fortune-curve-legend">
        <span><i class="fc-lg-line"></i>運気</span>
        <span><i class="fc-lg-dot"></i>転機</span>
        <span><i class="fc-lg-band"></i>天中殺の年</span>
        <span><i class="fc-lg-now"></i>現在</span>
      </div>
    </div>
    <div class="result-card life-chronology-card" id="sec-chronology">
      <h3 class="expert-only">自分年表（姓名判断×算命学 総合人生予測）</h3>
      <h3 class="simple-only">あなたの人生年表</h3>
      <p class="expert-only note mb-14">大運（10年周期）の星・天中殺・ターニングポイント・健康リスク・姓名判断の各格の影響を統合し、年代別に具体的にどんなことが起きるかを表示します。</p>
      <p class="simple-only note mb-14">年代別に、仕事・結婚・転職・健康など、どんなことが起きやすいかをやさしくお伝えします。</p>
      <div class="life-chronology-timeline">
        ${lifeChronology.map((s) => `
          <div class="chronology-stage${s.isCurrent ? " current" : ""}${s.isTenchu ? " tenchu" : ""}">
            <div class="chronology-stage-header">
              <span class="chronology-age">${s.ageFrom}〜${s.ageTo}歳</span>
              <span class="chronology-year">（${s.yearFrom}〜${s.yearTo}年）</span>
              <span class="chronology-star">${s.star}</span>
              ${s.isTenchu ? '<span class="tenchu-badge">天中殺</span>' : ''}
              ${s.isCurrent ? '<span class="chronology-current-tag">現在</span>' : ''}
            </div>
            <div class="chronology-events">
              ${s.events.map((e) => `<div class="chronology-event chronology-icon-${e.icon}">${e.text}</div>`).join("")}
            </div>
          </div>
        `).join("")}
      </div>
    </div>
    <div class="result-card kyusei-card expert-only">
      <h3 class="expert-only">九星気学 方位判定（${kyuseiResult.adjustedYear}年 ${kyuseiResult.yearBranch}年）</h3>
      <h3 class="simple-only">九星気学で見る開運方位</h3>
      <p class="expert-only note mb-14">九星気学は算命学とは別の体系で、生年月日の九星と方位盤から吉凶方位を導きます。引越し・旅行・開運方位の参考にしてください。</p>
      <p class="simple-only note mb-14">引越しや旅行の方角選びに役立つ、九星気学の方位占いです。算命学とは違う視点から運勢を読み解きます。</p>
      <div class="kyusei-stars-info">
        <div class="kyusei-star-item">
          <span class="kyusei-star-label">本命星</span>
          <span class="kyusei-star-value">${kyuseiResult.honmeisei.name}（${kyuseiResult.honmeisei.element}）</span>
        </div>
        <div class="kyusei-star-item">
          <span class="kyusei-star-label">月命星</span>
          <span class="kyusei-star-value">${kyuseiResult.getsumeisei.name}（${kyuseiResult.getsumeisei.element}）</span>
        </div>
        <div class="kyusei-star-item">
          <span class="kyusei-star-label">日命星</span>
          <span class="kyusei-star-value">${kyuseiResult.nichimeisei.name}（${kyuseiResult.nichimeisei.element}）</span>
        </div>
      </div>
      ${(() => {
        const yearDirs = kyuseiResult.goodDirections.map(g => g.direction);
        const monthDirs = kyuseiResult.monthGoodDirections.map(g => g.direction);
        const dayDirs = kyuseiResult.dayGoodDirections.map(g => g.direction);
        const allDirs = [...new Set([...yearDirs, ...monthDirs, ...dayDirs])];
        const bestDirs = allDirs.filter(d => yearDirs.includes(d) && monthDirs.includes(d) && dayDirs.includes(d));
        const dirStars = {};
        [...kyuseiResult.goodDirections, ...kyuseiResult.monthGoodDirections, ...kyuseiResult.dayGoodDirections].forEach(g => {
          if (!dirStars[g.direction]) dirStars[g.direction] = g.star;
        });
        return `<div class="kyusei-combined-summary">
          <div class="kyusei-combined-title">本日の吉方位サマリー</div>
          ${bestDirs.length > 0
            ? `<div class="kyusei-combined-best"><span class="kyusei-combined-badge">★ 最強吉方位</span> ${bestDirs.map(d => `<span class="kyusei-good-tag kyusei-good-tag-best">${d}</span>`).join("\n")}</div>
               <p class="kyusei-combined-note">年盤・月盤・日盤のすべてで吉方位の方角です。この方角への移動・行動が最も運気を上げます。</p>`
            : ""
          }
          <div class="kyusei-combined-rows">
            <div class="kyusei-combined-row">
              <span class="kyusei-combined-row-label">年盤</span>
              ${yearDirs.length > 0 ? yearDirs.map(d => `<span class="kyusei-good-tag${bestDirs.includes(d) ? " kyusei-good-tag-best" : ""}">${d}</span>`).join("\n") : '<span class="kyusei-combined-none">吉方位なし</span>'}
            </div>
            <div class="kyusei-combined-row">
              <span class="kyusei-combined-row-label">月盤</span>
              ${monthDirs.length > 0 ? monthDirs.map(d => `<span class="kyusei-good-tag${bestDirs.includes(d) ? " kyusei-good-tag-best" : ""}">${d}</span>`).join("\n") : '<span class="kyusei-combined-none">吉方位なし</span>'}
            </div>
            <div class="kyusei-combined-row">
              <span class="kyusei-combined-row-label">日盤</span>
              ${dayDirs.length > 0 ? dayDirs.map(d => `<span class="kyusei-good-tag${bestDirs.includes(d) ? " kyusei-good-tag-best" : ""}">${d}</span>`).join("\n") : '<span class="kyusei-combined-none">吉方位なし</span>'}
            </div>
          </div>
        </div>`;
      })()}
      <div class="kyusei-board-wrap expert-only">
        <h4>${kyuseiResult.adjustedYear}年 年盤</h4>
        <div class="kyusei-board">
          ${[4, 9, 2, 3, 5, 7, 8, 1, 6].map(pos => {
            const star = kyuseiResult.yearBoard[pos];
            const starName = kyuseiStarNames[star - 1];
            const isGood = kyuseiResult.goodDirections.some(g => g.position === pos);
            const isBad = kyuseiResult.badPositions.includes(pos);
            const cls = pos === 5 ? "kyusei-cell center" : "kyusei-cell";
            const badge = isGood ? '<span class="kyusei-badge good">吉</span>' : isBad ? '<span class="kyusei-badge bad">凶</span>' : '';
            return `<div class="${cls}${isGood ? " is-good" : ""}${isBad ? " is-bad" : ""}">
              <span class="kyusei-pos">${kyuseiPositionNames[pos]}</span>
              <span class="kyusei-star">${starName}</span>
              ${badge}
            </div>`;
          }).join("")}
        </div>
      </div>
      <div class="kyusei-directions">
        <div class="kyusei-good-directions">
          <h4 class="expert-only">吉方位（開運方位）</h4>
          <h4 class="simple-only">運気が上がる方角</h4>
          ${kyuseiResult.goodDirections.length > 0
            ? `<div class="kyusei-good-summary"><span class="kyusei-good-label">吉方位</span> ${kyuseiResult.goodDirections.map(g => `<span class="kyusei-good-tag">${g.direction}</span>`).join("\n")}</div>
               <ul class="kyusei-dir-list">${kyuseiResult.goodDirections.map(g => `<li><b>${g.direction}</b>　${g.star}（${g.relationship}）</li>`).join("")}</ul>
               <p class="note-text-sm mt-6">引越し・旅行・開運アクションに良い方角です。吉方位への移動は運気上昇の手助けになります。</p>`
            : "<p class='note'>今年は吉方位が少ない年です。無理に移動せず、今の場所で地力を養うのも一手です。</p>"
          }
        </div>
        <div class="kyusei-bad-directions expert-only">
          <h4>凶方位（要注意方位）</h4>
          <div class="kyusei-bad-summary"><span class="kyusei-bad-label">要注意</span> ${kyuseiResult.badDirections.map(b => `<span class="kyusei-bad-tag">${b.direction}</span>`).join("\n")}</div>
          <ul class="kyusei-dir-list">
            ${kyuseiResult.badDirections.map(b => `<li><b>${b.direction}</b>　<span class="kyusei-bad-type">${b.type}</span> — ${b.note}</li>`).join("")}
          </ul>
          <p class="note-text-sm mt-6">これらの方角への引越し・長距離移動は避けるのが無難です。やむを得ない場合は、吉方位を経由するなど工夫を。</p>
        </div>
      </div>
      <div class="kyusei-sub-section">
        <div class="kyusei-board-wrap expert-only">
          <h4>${kyuseiResult.monthLabel}の月盤</h4>
          <div class="kyusei-board kyusei-board-sm">
            ${[4, 9, 2, 3, 5, 7, 8, 1, 6].map(pos => {
              const star = kyuseiResult.monthBoard[pos];
              const starName = kyuseiStarNames[star - 1];
              const isGood = kyuseiResult.monthGoodDirections.some(g => g.position === pos);
              const isBad = kyuseiResult.monthBadPositions.includes(pos);
              const cls = pos === 5 ? "kyusei-cell center" : "kyusei-cell";
              const badge = isGood ? '<span class="kyusei-badge good">吉</span>' : isBad ? '<span class="kyusei-badge bad">凶</span>' : '';
              return `<div class="${cls}${isGood ? " is-good" : ""}${isBad ? " is-bad" : ""}">
                <span class="kyusei-pos">${kyuseiPositionNames[pos]}</span>
                <span class="kyusei-star">${starName}</span>
                ${badge}
              </div>`;
            }).join("")}
          </div>
        </div>
        <div class="kyusei-directions kyusei-directions-sm">
          <div class="kyusei-good-directions">
            <h4 class="expert-only">今月の吉方位</h4>
            <h4 class="simple-only">今月運気が上がる方角</h4>
            ${kyuseiResult.monthGoodDirections.length > 0
              ? `<div class="kyusei-good-summary"><span class="kyusei-good-label">今月の吉方位</span> ${kyuseiResult.monthGoodDirections.map(g => `<span class="kyusei-good-tag">${g.direction}</span>`).join("\n")}</div>
                 <ul class="kyusei-dir-list">${kyuseiResult.monthGoodDirections.map(g => `<li><b>${g.direction}</b>　${g.star}（${g.relationship}）</li>`).join("")}</ul>`
              : "<p class='note'>今月は吉方位が少ない月です。</p>"
            }
          </div>
          <div class="kyusei-bad-directions expert-only">
            <h4>今月の凶方位</h4>
            <div class="kyusei-bad-summary"><span class="kyusei-bad-label">要注意</span> ${kyuseiResult.monthBadDirections.map(b => `<span class="kyusei-bad-tag">${b.direction}</span>`).join("\n")}</div>
            <ul class="kyusei-dir-list">
              ${kyuseiResult.monthBadDirections.map(b => `<li><b>${b.direction}</b>　<span class="kyusei-bad-type">${b.type}</span> — ${b.note}</li>`).join("")}
            </ul>
          </div>
        </div>
      </div>
      <div class="kyusei-sub-section">
        <div class="kyusei-board-wrap expert-only">
          <h4>${kyuseiResult.targetDate.getMonth()+1}月${kyuseiResult.targetDate.getDate()}日の日盤</h4>
          <div class="kyusei-board kyusei-board-sm">
            ${[4, 9, 2, 3, 5, 7, 8, 1, 6].map(pos => {
              const star = kyuseiResult.dayBoard[pos];
              const starName = kyuseiStarNames[star - 1];
              const isGood = kyuseiResult.dayGoodDirections.some(g => g.position === pos);
              const isBad = kyuseiResult.dayBadPositions.includes(pos);
              const cls = pos === 5 ? "kyusei-cell center" : "kyusei-cell";
              const badge = isGood ? '<span class="kyusei-badge good">吉</span>' : isBad ? '<span class="kyusei-badge bad">凶</span>' : '';
              return `<div class="${cls}${isGood ? " is-good" : ""}${isBad ? " is-bad" : ""}">
                <span class="kyusei-pos">${kyuseiPositionNames[pos]}</span>
                <span class="kyusei-star">${starName}</span>
                ${badge}
              </div>`;
            }).join("")}
          </div>
        </div>
        <div class="kyusei-directions kyusei-directions-sm">
          <div class="kyusei-good-directions">
            <h4 class="expert-only">今日の吉方位</h4>
            <h4 class="simple-only">今日運気が上がる方角</h4>
            ${kyuseiResult.dayGoodDirections.length > 0
              ? `<div class="kyusei-good-summary"><span class="kyusei-good-label">今日の吉方位</span> ${kyuseiResult.dayGoodDirections.map(g => `<span class="kyusei-good-tag">${g.direction}</span>`).join("\n")}</div>
                 <ul class="kyusei-dir-list">${kyuseiResult.dayGoodDirections.map(g => `<li><b>${g.direction}</b>　${g.star}（${g.relationship}）</li>`).join("")}</ul>`
              : "<p class='note'>今日は吉方位が少ない日です。</p>"
            }
          </div>
          <div class="kyusei-bad-directions expert-only">
            <h4>今日の凶方位</h4>
            <div class="kyusei-bad-summary"><span class="kyusei-bad-label">要注意</span> ${kyuseiResult.dayBadDirections.map(b => `<span class="kyusei-bad-tag">${b.direction}</span>`).join("\n")}</div>
            <ul class="kyusei-dir-list">
              ${kyuseiResult.dayBadDirections.map(b => `<li><b>${b.direction}</b>　<span class="kyusei-bad-type">${b.type}</span> — ${b.note}</li>`).join("")}
            </ul>
          </div>
        </div>
      </div>
    </div>
    <div class="section-group-header expert-only">運勢の全体像<span class="sg-sub">今年の運勢・開運アクション</span></div>
    <div class="section-group-header simple-only">今年の運勢<span class="sg-sub">何に気をつけて、何をすればいい？</span></div>
    <div class="result-card yearly-fortune-card" id="sec-fortune">
      <h3 class="expert-only">${yearlyFortune.thisYear}年の総合運勢（大運×年運 統合判定）</h3>
      <h3 class="simple-only">${yearlyFortune.thisYear}年、あなたの運勢</h3>
      <div class="yearly-summary expert-only info-box is-gold">${buildYearlySummary(yearlyFortune, false)}</div>
      <div class="yearly-summary simple-only info-box is-gold">${buildYearlySummary(yearlyFortune, true)}</div>
      <div class="yearly-fortune-overview expert-only">
        <div class="yearly-fortune-pillars">
          ${yearlyFortune.currentTaiun ? `<span class="yf-pillar"><b>現在の大運</b> ${yearlyFortune.currentTaiun.stem}${yearlyFortune.currentTaiun.branch}（${yearlyFortune.taiunStar}・${yearlyFortune.taiunEnergy.name}）${yearlyFortune.isTaiunTenchu ? ' <span class="tenchu-badge">天中殺</span>' : ''}</span>` : ''}
          <span class="yf-pillar"><b>年運</b> ${yearlyFortune.yp.stem}${yearlyFortune.yp.branch}（${yearlyFortune.yearStar}・${yearlyFortune.yearEnergy.name}）${yearlyFortune.isYearTenchu ? ' <span class="tenchu-badge">天中殺</span>' : ''}</span>
        </div>
        <div class="yearly-fortune-rel">
          <span><b>日干との相性関係</b> 年運: ${yearlyFortune.yearRel}${yearlyFortune.taiunRel ? ` / 大運: ${yearlyFortune.taiunRel}` : ''}</span>
        </div>
      </div>
      ${(() => {
        const taiunInfo = yearlyFortune.taiunStar ? starToPlainDesc(yearlyFortune.taiunStar, yearlyFortune.isTaiunTenchu, yearlyFortune.taiunRel, "大運") : null;
        const yearInfo = starToPlainDesc(yearlyFortune.yearStar, yearlyFortune.isYearTenchu, yearlyFortune.yearRel, "年運");
        const energyDescMap = {
          "天貴星": "品性と役割意識を磨く時期", "天南星": "内なる想いを形にする時期", "天禄星": "コツコツ積み重ねて安定を築く時期",
          "天将星": "大きな変化を生み出す時期", "天堂星": "一歩下がって協調する時期", "天恍星": "現状を打破し飛び込む時期",
          "天印星": "目の前の現実に集中する時期", "天報星": "前例のない道を切り開く時期", "天胡星": "感受性と集中力が高まる時期",
          "天極星": "環境に合わせて持続する時期", "天庫星": "一つのことに集中して探究する時期", "天馳星": "動きの中で変化を受け入れる時期"
        };
        const taiunEnergyTitle = taiunInfo && yearlyFortune.taiunEnergy ? energyDescMap[yearlyFortune.taiunEnergy.name] : "";
        const yearEnergyTitle = yearInfo && yearlyFortune.yearEnergy ? energyDescMap[yearlyFortune.yearEnergy.name] : "";
        let html = '<div class="taiun-year-friendly">';
        if (taiunInfo) {
          html += `<div class="tyf-block tyf-taiun${yearlyFortune.isTaiunTenchu ? " is-tenchu" : ""}>
            <div class="tyf-header"><span class="tyf-period">大運（10年周期）</span>${yearlyFortune.isTaiunTenchu ? '<span class="tenchu-badge">天中殺</span>' : ''}</div>
            <div class="tyf-title">${taiunInfo.title}</div>
            <div class="tyf-desc">${taiunInfo.desc}</div>
            ${taiunEnergyTitle ? `<div class="tyf-energy">ライフテーマ：${taiunEnergyTitle}</div>` : ''}
            <div class="tyf-rel">あなたとの相性：${taiunInfo.relText || "影響範囲外"}</div>
            ${yearlyFortune.isTaiunTenchu ? '<div class="tyf-tenchu-note">天中殺中：大きな決断は避け、整理と準備に徹するのが正解。転職や結婚は時期が明けてからにする</div>' : ''}
          </div>`;
        }
        if (yearInfo) {
          html += `<div class="tyf-block tyf-year${yearlyFortune.isYearTenchu ? " is-tenchu" : ""}>
            <div class="tyf-header"><span class="tyf-period">年運（今年1年）</span>${yearlyFortune.isYearTenchu ? '<span class="tenchu-badge">天中殺</span>' : ''}</div>
            <div class="tyf-title">${yearInfo.title}</div>
            <div class="tyf-desc">${yearInfo.desc}</div>
            ${yearEnergyTitle ? `<div class="tyf-energy">今年のテーマ：${yearEnergyTitle}</div>` : ''}
            <div class="tyf-rel">あなたとの相性：${yearInfo.relText || "影響範囲外"}</div>
            ${yearlyFortune.isYearTenchu ? '<div class="tyf-tenchu-note">天中殺の年：新しいスタートは来年に回し、準備と体力作りに専念する。新プロジェクトの立ち上げは避ける</div>' : ''}
          </div>`;
        }
        html += '</div>';
        return html;
      })()}
      <div class="yearly-fortune-scores">
        <div class="yf-score-item">
          <div class="yf-score-header"><b>金運</b></div>
          <div class="yf-score-bar"><i class="is-money" style="--yf-width:${yearlyFortune.moneyScore}%"></i></div>
          <div class="yf-score-num">${yearlyFortune.moneyScore}点</div>
        </div>
        <div class="yf-score-item">
          <div class="yf-score-header"><b>恋愛運</b></div>
          <div class="yf-score-bar"><i class="is-love" style="--yf-width:${yearlyFortune.loveScore}%"></i></div>
          <div class="yf-score-num">${yearlyFortune.loveScore}点</div>
        </div>
        <div class="yf-score-item">
          <div class="yf-score-header"><b>仕事運</b></div>
          <div class="yf-score-bar"><i class="is-work" style="--yf-width:${yearlyFortune.workScore}%"></i></div>
          <div class="yf-score-num">${yearlyFortune.workScore}点</div>
        </div>
      </div>
      <div class="yearly-concrete-desc">
        <h4 class="expert-only">今年はこんな年になります</h4>
        <h4 class="simple-only">今年はこんな年になりそう</h4>
        <p class="simple-only note mt-6">ポイントを押さえて、安心して一年を過ごしましょう。</p>
        ${(() => {
          const concreteParts = buildYearlyConcreteDescription(yearlyFortune, false);
          const concretePartsSimple = buildYearlyConcreteDescription(yearlyFortune, true);
          return `<div class="expert-only"><ul class="concrete-year-list">${concreteParts.map((p) => `<li>${p}</li>`).join("")}</ul></div>
                  <div class="simple-only"><ul class="concrete-year-list">${concretePartsSimple.map((p) => `<li>${p}</li>`).join("")}</ul></div>`;
        })()}
      </div>
      <div class="yearly-fortune-detail expert-only">
        <article>
          <h4>金運</h4>
          <div>${yearlyFortune.moneyText}</div>
        </article>
        <article>
          <h4>恋愛運</h4>
          <div>${yearlyFortune.loveText}</div>
        </article>
        <article>
          <h4>仕事運</h4>
          <div>${yearlyFortune.workText}</div>
        </article>
      </div>
      ${(() => {
        const allTopo = [...(yearlyFortune.taiunTopo || []).map((r) => ({ ...r, source: "大運" })), ...yearlyFortune.yearTopo.map((r) => ({ ...r, source: "年運" }))];
        if (allTopo.length === 0) return '';
        const topoSummary = topologySummary(allTopo);
        const topoBrief = topologyBriefDescription(allTopo);
        const goNames = allTopo.filter((r) => r.group === "合法").map((r) => r.name);
        const sanNames = allTopo.filter((r) => r.group === "散法").map((r) => r.name);
        const goNotes = allTopo.filter((r) => r.group === "合法").map((r) => `<div class="topo-note-row"><span class="topo-mini-tag tag-go">${r.name}</span><span class="topo-note-text">${r.note}</span></div>`);
        const sanNotes = allTopo.filter((r) => r.group === "散法").map((r) => `<div class="topo-note-row"><span class="topo-mini-tag tag-san">${r.name}</span><span class="topo-note-text">${r.note}</span></div>`);
        return `<div class="yearly-fortune-topo">
          <h4 class="expert-only">位相法による運勢の補足</h4>
          <h4 class="simple-only">今年の人との縁・出来事</h4>
          ${topoBrief ? `<div class="topo-brief-desc info-box is-blue">${topoBrief}</div>` : ''}
          <div class="expert-only">
            ${topoSummary ? `<div class="topology-summary">
              <div class="topology-summary-title">${topoSummary.title}</div>
              <div class="topology-summary-text">${topoSummary.text}</div>
              <div class="topology-summary-advice"><b>アドバイス：</b>${topoSummary.advice}</div>
            </div>` : ''}
            <div class="topology-tags">
              ${goNames.length ? `<div class="topo-tag-group"><span class="topo-tag-label">協力関係</span>${goNames.map((n) => `<span class="topo-mini-tag tag-go">${n}</span>`).join("")}</div>` : ''}
              ${sanNames.length ? `<div class="topo-tag-group"><span class="topo-tag-label">摩擦要素</span>${sanNames.map((n) => `<span class="topo-mini-tag tag-san">${n}</span>`).join("")}</div>` : ''}
            </div>
            ${goNotes.length ? `<div class="topo-notes"><b class="topo-notes-title">協力関係の詳細：</b>${goNotes.join("")}</div>` : ''}
            ${sanNotes.length ? `<div class="topo-notes"><b class="topo-notes-title">摩擦要素の詳細：</b>${sanNotes.join("")}</div>` : ''}
          </div>
        </div>`;
      })()}
    </div>
    <div class="result-card daily-monthly-fortune-card">
      <h3 class="expert-only">今月の運勢・今日の運勢</h3>
      <h3 class="simple-only">今月と今日の運勢</h3>
      ${(() => {
        const dm = dailyMonthlyFortune;
        const relTextMap = { "相生": "追い風", "比和": "同調", "相剋": "摩擦", "反剋": "逆風" };
        const m = dm.monthly, t = dm.today;
        const allScores = [
          { label: "金運", m: m.scores.money, t: t.scores.money, cls: "is-money" },
          { label: "恋愛運", m: m.scores.love, t: t.scores.love, cls: "is-love" },
          { label: "仕事運", m: m.scores.work, t: t.scores.work, cls: "is-work" },
        ];
        const bestMonth = allScores.reduce((a, b) => b.m > a.m ? b : a);
        const bestToday = allScores.reduce((a, b) => b.t > a.t ? b : a);
        const worstMonth = allScores.reduce((a, b) => b.m < a.m ? b : a);
        const worstToday = allScores.reduce((a, b) => b.t < a.t ? b : a);
        function compactRow(label, date, isTenchu, best, worst, pillar, star, energy, rel, advice) {
          return `<div class="dm-compact-row${isTenchu ? " is-tenchu" : ""}">
            <div class="dm-compact-head">
              <span class="dm-compact-label">${label}</span>
              <span class="dm-compact-date">${date}</span>
              ${isTenchu ? '<span class="tenchu-badge">天中殺</span>' : ''}
            </div>
            <div class="dm-compact-scores">
              <span class="dm-compact-score is-best">${best.label} ${best.val}点</span>
              <span class="dm-compact-score is-worst">${worst.label} ${worst.val}点</span>
            </div>
            <div class="dm-compact-meta expert-only">
              ${pillar.stem}${pillar.branch} · ${star} · ${energy.name} · ${rel}（${relTextMap[rel] || ""}）
            </div>
            <p class="dm-compact-advice">${advice}</p>
          </div>`;
        }
        return compactRow("今月", m.month, m.isTenchu, { label: bestMonth.label, val: bestMonth.m }, { label: worstMonth.label, val: worstMonth.m }, m.pillar, m.star, m.energy, m.rel, m.advice)
             + compactRow("今日", t.date, t.isTenchu, { label: bestToday.label, val: bestToday.t }, { label: worstToday.label, val: worstToday.t }, t.pillar, t.star, t.energy, t.rel, t.advice);
      })()}
    </div>
    <div class="result-card month-calendar-card">
      <h3 class="expert-only">${thisYear}年 月運カレンダー</h3>
      <h3 class="simple-only">${thisYear}年、月ごとの運気</h3>
      <p class="simple-only note mb-14">◎の月は積極的に動くのが吉、▲の月は無理せず準備に。いつ動くべきかの目安にしてください。</p>
      <div class="month-calendar-grid">
        ${(() => {
          const nowMonth = new Date().getMonth() + 1;
          const ratingOf = (o) => o >= 68 ? { mark: "◎", cls: "mc-best", label: "とても良い月" }
            : o >= 56 ? { mark: "○", cls: "mc-good", label: "良い月" }
            : o >= 44 ? { mark: "△", cls: "mc-normal", label: "ふつう" }
            : { mark: "▲", cls: "mc-caution", label: "注意の月" };
          return monthCalendar.map((mc) => {
            const r = ratingOf(mc.overall);
            const tip = mc.isTenchu
              ? "天中殺の月。大きな決断は待って、整理と準備に"
              : mc.overall >= 68 ? `${mc.best}が特に好調。攻めるならこの月`
              : mc.overall >= 56 ? `${mc.best}に追い風。前向きに動いてOK`
              : mc.overall >= 44 ? `波は穏やか。${mc.worst}は少し慎重に`
              : `${mc.worst}に注意。守りと準備の月`;
            return `<div class="mc-cell ${r.cls}${mc.month === nowMonth ? " is-current" : ""}${mc.isTenchu ? " is-tenchu" : ""}">
              <div class="mc-head"><span class="mc-month">${mc.month}月</span><span class="mc-mark">${r.mark}</span></div>
              <div class="mc-label simple-only">${mc.isTenchu ? "準備の月" : r.label}</div>
              <div class="mc-meta expert-only">${mc.pillar.stem}${mc.pillar.branch}・${mc.star}<br>${mc.overall}点${mc.isTenchu ? ' <span class="tenchu-badge">天中殺</span>' : ''}</div>
              <div class="mc-tip">${tip}</div>
            </div>`;
          }).join("");
        })()}
      </div>
      <p class="note mt-14 expert-only">月運は月の干支（節入りベース）の主星・従星・五行関係・位相法から金運・恋愛運・仕事運を推定した参考値です。</p>
    </div>
    <div class="result-card">
      <h3 class="expert-only">開運アクション・ラッキーアドバイス</h3>
      <h3 class="simple-only">今日からできる開運アクション</h3>
      ${(() => {
        const la = luckyAdvice;
        return `
          <div class="info-box is-green">
            <p class="info-text is-lead">${la.advice}</p>
            <div class="info-grid">
              <div class="info-item">
                <b class="info-label">ラッキーカラー</b>
                <p>${la.weakData.color}</p>
              </div>
              <div class="info-item">
                <b class="info-label">開運方角</b>
                <p>${la.weakData.direction}</p>
              </div>
              <div class="info-item">
                <b class="info-label">得意な時間帯</b>
                <p>${la.weakData.time}</p>
              </div>
              <div class="info-item">
                <b class="info-label">開運フード</b>
                <p>${la.weakData.food}</p>
              </div>
              <div class="info-item">
                <b class="info-label">開運アクション</b>
                <p>${la.weakData.action}</p>
              </div>
              <div class="info-item">
                <b class="info-label">守護神</b>
                <p>${la.guardians.join("・")}</p>
              </div>
            </div>
          </div>
        `;
      })()}
    </div>
    <div class="section-group-header expert-only">性格・才能・適職<span class="sg-sub">本質の分析と仕事の方向性</span></div>
    <div class="section-group-header simple-only">あなたの性格と才能<span class="sg-sub">本質を知って、もっと生きやすく</span></div>
    <div class="result-card reading">
      <h3>性格</h3>
      ${reading.map((item) => { const isDetailOnly = item.title.includes("詳細") || item.title.includes("タイミング") || item.title.includes("エネルギー傾向") || item.title.includes("バランスと課題") || item.title.includes("注意が必要な時期") || item.title.includes("長所") || item.title.includes("短所") || item.title.includes("内面の構造") || item.title.includes("仕事のバランス"); const cls = (item.title.includes("長所") ? "is-good" : item.title.includes("短所") ? "is-bad" : item.title.includes("優秀度") ? "is-work-ex" : item.title.includes("仕事") ? "is-work" : item.title.includes("恋愛") ? "is-love" : item.title.includes("金銭") ? "is-money" : item.title.includes("結婚") ? "is-marriage" : item.title.includes("社交") ? "is-social" : item.title.includes("×日干") ? "is-star-detail" : item.title.includes("裏の") ? "is-hidden" : "") + (isDetailOnly ? " expert-only" : ""); const isWorkEx = item.title.includes("優秀度"); const scoreMatch = item.text.match(/スコア：(\d+)点/); const scoreNum = scoreMatch ? parseInt(scoreMatch[1]) : 0; const rankMatch = item.text.match(/（(.+?)）/); const rankText = rankMatch ? rankMatch[1] : ""; const detailText = item.text.replace(/総合仕事優秀度スコア：\d+点（.+?）\n/, ""); return `<article class="${cls}"><h4>${item.title}</h4><div>${isWorkEx && scoreNum ? `<div class="work-ex-score-wrap"><div class="work-ex-score-num">${scoreNum}<span>点</span></div><div class="work-ex-rank-badge">${rankText}</div></div><div class="work-ex-bar"><div class="work-ex-bar-fill" style="--work-ex-width:${scoreNum}%"></div></div><div class="work-ex-detail">${detailText}</div>` : item.text}</div></article>`; }).join("")}
    </div>
    <div class="result-card">
      <h3 class="expert-only">適職の具体化（職業名・働き方）</h3>
      <h3 class="simple-only">向いている仕事・働き方</h3>
      ${(() => {
        const sj = specificJobs;
        if (!sj) return '<p class="note">データがありません。</p>';
        return `
          <div class="info-box is-blue">
            <div class="info-section">
              <b class="info-label">具体的な職業例</b>
              <div class="tag-list">
                ${sj.jobs.map(j => `<span class="tag-pill is-blue">${j}</span>`).join("")}
              </div>
            </div>
            <div class="info-section">
              <b class="info-label">向いている働き方</b>
              <p class="info-text">${sj.workStyle}</p>
            </div>
            <div class="info-section">
              <b class="info-label">強み・武器</b>
              <p class="info-text">${sj.strengths}</p>
            </div>
            <div class="info-item">
              <b class="info-label">仕事優秀度スコア</b>
              <span class="info-inline">${sj.score}点（${sj.rank}）</span>
              <span class="note-text-sm info-inline">適職傾向：${sj.jobTendency}</span>
            </div>
          </div>
        `;
      })()}
    </div>
    <div class="section-group-header expert-only">命式の基本情報<span class="sg-sub">姓名判断・陰占・特殊干支</span></div>
    <div class="section-group-header simple-only">名前の運勢<span class="sg-sub">姓名判断</span></div>
    ${(() => {
      if (seimeiResult.error) {
        return `<div class="result-card seimei-card expert-only">
          <h3>姓名判断</h3>
          <p class="note">${seimeiResult.error}</p>
        </div>
        <div class="result-card seimei-card simple-only">
          <h3>名前の運勢</h3>
          <p class="note">${seimeiResult.error}</p>
        </div>`;
      }
      const r = seimeiResult;
      const rankClass = { "大吉": "seimei-rank-dai-kichi", "吉": "seimei-rank-kichi", "半吉": "seimei-rank-han-kichi", "凶": "seimei-rank-kyo", "大凶": "seimei-rank-dai-kyo" };
      const rankScore = { "大吉": 90, "吉": 75, "半吉": 55, "凶": 35, "大凶": 20 };
      const overallClass = rankClass[r.overallRank] || "seimei-rank-han-kichi";
      const gokakuList = [
        { name: "天格", value: r.tenkaku, rank: r.tenRank, desc: "姓の合計画数。家系・祖先から受け継ぐ運勢。", period: "生涯を通じた基盤" },
        { name: "人格", value: r.jinkaku, rank: r.jinRank, desc: "姓の末字＋名の初字。性格の核心・人生の方向性。", period: "20代後半〜50代（最重要）" },
        { name: "地格", value: r.chikaku, rank: r.chiRank, desc: "名の合計画数。内面・感受性・恋愛傾向。", period: "0歳〜20代前半" },
        { name: "外格", value: r.gaikaku, rank: r.gaiRank, desc: "総格－人格。対人関係・社会での立ち位置。", period: "社会に出てから" },
        { name: "総格", value: r.soukaku, rank: r.souRank, desc: "姓名全画数合計。晩年の運勢・人生の到達点。", period: "50代以降" }
      ];
      // 専門用語なし用の簡易説明
      const gokakuSimple = [
        { name: "姓の運勢", value: r.tenkaku, rank: r.tenRank, text: "家系や祖先から受け継ぐ基盤の運勢を表します。", period: "生涯を通じて影響" },
        { name: "性格の核", value: r.jinkaku, rank: r.jinRank, text: "名前の中央部分で、あなたの性格の核心と人生の方向性を表します。最も重要な部分です。", period: "20代後半〜50代で最も影響" },
        { name: "感受性", value: r.chikaku, rank: r.chiRank, text: "名前の部分で、内面の感受性や恋愛の傾向を表します。", period: "0歳〜20代前半で影響" },
        { name: "対人関係", value: r.gaikaku, rank: r.gaiRank, text: "社会に出てからの対人関係や、他人からの見え方を表します。", period: "社会に出てから影響" },
        { name: "晩年の運勢", value: r.soukaku, rank: r.souRank, text: "名前全体の合計で、晩年の運勢と人生の到達点を表します。", period: "50代以降で影響" }
      ];
      const simpleBalance = r.tenJinRel === "相生" && r.jinChiRel === "相生"
        ? "名前の各部分のバランスが良く、環境に恵まれやすく内面と行動が一致しやすいタイプです。"
        : r.tenJinRel === "相剋" || r.jinChiRel === "相剋"
        ? "名前の各部分に少し摩擦があり、家庭環境と自分の方向性にズレを感じやすいタイプです。"
        : "名前の各部分が同じ傾向で、安定感がありますが、柔軟性に欠ける面があります。";
      // 姓名判断から見る性格概要
      const jinGogyoPersonalityText = {
        "木": "向上心があり自分を磨き続ける努力家。ただし頑固な面も。",
        "火": "情熱的で表現力があり人を惹きつける。感情の波には注意。",
        "土": "誠実で信頼され人を支える。心配性で干渉しすぎる面も。",
        "金": "意志が強く潔くルールを重んじる。冷たさが出ることも。",
        "水": "柔軟で適応力があり洞察力が鋭い。流されやすい面も。"
      };
      const jinRankPersonalityText = {
        "大吉": "芯が強く周囲から信頼される。自分を曲げない意志の強さが長所。",
        "吉": "基本的に安定した性格。努力を続ければ大成する素質がある。",
        "半吉": "普段は安定しているが、ストレスが溜まると性格の偏りが出やすい。",
        "凶": "自己肯定感が揺らぎやすい。自分を過小評価する癖がある。",
        "大凶": "内面に不安を抱えやすく、人間関係で摩擦が出やすい。"
      };
      const chiRankPersonalityText = {
        "大吉": "感受性が豊かで素直。感情表現が自然で人に好かれる。",
        "吉": "感情が安定しており素直な心持ち。",
        "半吉": "感受性はあるがムラが出やすい。",
        "凶": "感情の起伏が激しく傷つきやすい。",
        "大凶": "内面が不安定で感情的になりやすい。"
      };
      const gaiRankPersonalityText = {
        "大吉": "社交性が高く人付き合いが上手い。初対面でも打ち解けやすい。",
        "吉": "人当たりが良く基本的に対人関係はスムーズ。",
        "半吉": "親しい人には素直だが初対面では警戒する。",
        "凶": "人付き合いが苦手で壁を作りやすい。",
        "大凶": "対人関係で摩擦が起きやすく孤立しやすい。"
      };
      const seimeiPersonalitySummary = !seimeiResult.error ? [
        jinGogyoPersonalityText[r.jinGogyo] || "",
        jinRankPersonalityText[r.jinRank?.rank] || "",
        chiRankPersonalityText[r.chiRank?.rank] || "",
        gaiRankPersonalityText[r.gaiRank?.rank] || ""
      ].filter(Boolean).join(" ") : "";
      // 簡易版（専門用語なし）
      const seimeiPersonalitySimple = !seimeiResult.error ? [
        jinGogyoPersonalityText[r.jinGogyo] || "",
        jinRankPersonalityText[r.jinRank?.rank] || "",
        chiRankPersonalityText[r.chiRank?.rank] || "",
        gaiRankPersonalityText[r.gaiRank?.rank] || ""
      ].filter(Boolean).join(" ") : "";
      return `<div class="result-card seimei-card expert-only">
        <h3>姓名判断（${r.lastName} ${r.firstName}）</h3>
        <div class="seimei-overview">
          <div class="seimei-overall ${overallClass}">
            <span class="seimei-overall-label">総合判定</span>
            <span class="seimei-overall-rank">${r.overallRank}</span>
            <span class="seimei-overall-sub">${rankScore[r.overallRank] || 55}点 / 吉${r.goodCount} / 凶${r.badCount}</span>
          </div>
          <div class="seimei-stroke-info">
            <div class="seimei-stroke-row"><b>姓</b> ${r.lastChars.map((ch, i) => `${ch}(${r.lastStrokes[i]})`).join(" ＋ ")} = <strong>${r.tenkaku}画</strong></div>
            <div class="seimei-stroke-row"><b>名</b> ${r.firstChars.map((ch, i) => `${ch}(${r.firstStrokes[i]})`).join(" ＋ ")} = <strong>${r.chikaku}画</strong></div>
          </div>
        </div>
        <div class="info-box is-gold mt-10">
          <p class="info-text is-lead">${seimeiPersonalitySummary}</p>
        </div>
        <div class="seimei-gokaku">
          ${gokakuList.map((g) => `
            <div class="seimei-gokaku-item ${rankClass[g.rank.rank] || ''}">
              <div class="seimei-gokaku-head">
                <b>${g.name}</b>
                <span class="seimei-gokaku-value">${g.value}画</span>
                <span class="seimei-gokaku-rank">${g.rank.rank}</span>
                <span class="seimei-gokaku-score">${rankScore[g.rank.rank] || 50}点</span>
              </div>
              <div class="seimei-gokaku-keyword">${g.rank.keyword}</div>
              <div class="seimei-gokaku-desc">${g.desc}</div>
              <div class="seimei-gokaku-period">影響が強い時期: ${g.period}</div>
              <div class="seimei-gokaku-text">${g.rank.text}</div>
            </div>
          `).join("")}
        </div>
        <div class="seimei-sansai">
          <h4>三才配置（天格・人格・地格のバランス）</h4>
          <div class="seimei-sansai-flow">
            <span class="seimei-gogyo-tag">${r.sancai}</span>
            <span class="seimei-rel">天格→人格: ${r.tenJinRel}</span>
            <span class="seimei-rel">人格→地格: ${r.jinChiRel}</span>
          </div>
          <p class="note-text-sm mt-6">${r.tenJinRel === "相生" ? "天格から人格へは相生（支え合う）の流れがあり、環境から個人の運への援助が得やすい。" : r.tenJinRel === "相剋" ? "天格から人格へは相剋（ぶつかり合う）の流れがあり、家庭背景と個人の方向性に摩擦が生じやすい。" : "天格と人格は同じ性質（比和）で、安定感がある。"}${r.jinChiRel === "相生" ? "人格から地格へも相生で、内面と行動が一致しやすい。" : r.jinChiRel === "相剋" ? "人格から地格へは相剋で、思っていることと行動にズレが生じやすい。" : "人格と地格も同じ性質（比和）で、内面と外面の調和が取りやすい。"}</p>
        </div>
      </div>
      <div class="result-card seimei-card simple-only">
        <h3>名前の運勢（${r.lastName} ${r.firstName}）</h3>
        <div class="seimei-overview">
          <div class="seimei-overall ${overallClass}">
            <span class="seimei-overall-label">総合評価</span>
            <span class="seimei-overall-rank">${r.overallRank}</span>
            <span class="seimei-overall-sub">${rankScore[r.overallRank] || 55}点 / 良い${r.goodCount} / 悪い${r.badCount}</span>
          </div>
          <div class="seimei-stroke-info">
            <div class="seimei-stroke-row"><b>姓</b> ${r.lastChars.map((ch, i) => `${ch}(${r.lastStrokes[i]})`).join(" ＋ ")} = <strong>${r.tenkaku}画</strong></div>
            <div class="seimei-stroke-row"><b>名</b> ${r.firstChars.map((ch, i) => `${ch}(${r.firstStrokes[i]})`).join(" ＋ ")} = <strong>${r.chikaku}画</strong></div>
          </div>
        </div>
        <div class="info-box is-gold mt-10">
          <p class="info-text is-lead">${seimeiPersonalitySimple}</p>
        </div>
        <div class="seimei-gokaku">
          ${gokakuSimple.map((g) => `
            <div class="seimei-gokaku-item ${rankClass[g.rank.rank] || ''}">
              <div class="seimei-gokaku-head">
                <b>${g.name}</b>
                <span class="seimei-gokaku-value">${g.value}画</span>
                <span class="seimei-gokaku-rank">${g.rank.rank}</span>
                <span class="seimei-gokaku-score">${rankScore[g.rank.rank] || 50}点</span>
              </div>
              <div class="seimei-gokaku-keyword">${g.rank.keyword}</div>
              <div class="seimei-gokaku-desc">${g.text}</div>
              <div class="seimei-gokaku-period">影響が強い時期: ${g.period}</div>
              <div class="seimei-gokaku-text">${g.rank.text}</div>
            </div>
          `).join("")}
        </div>
        <div class="info-box is-gold mt-10">
          <p class="info-text"><b>名前の五行バランス（${r.sancai}）</b><br>${simpleBalance}</p>
        </div>
      </div>`;
    })()}
    <div class="section-group-header expert-only">命式の基本情報<span class="sg-sub">陰占・特殊干支</span></div>
    <div class="section-group-header simple-only">命式の基本情報</div>
    ${(() => {
      const yinYin = analyzeYinYang(pillars);
      return `<div class="result-card expert-only">
        <h3>陰陽配列（性格のベース）</h3>
        <p class="note mb-10">四柱（年・月・日・時）の陰陽バランスから基本的な性格の傾向を見ます。陽が多い＝積極的、陰が多い＝受動的、バランス型＝柔軟。</p>
        <div class="info-box is-steel">
          <div class="yin-yang-row"><b>年柱</b> ${pillars.year.stem}${pillars.year.branch}（${yinYang[stems.indexOf(pillars.year.stem)]}/${yinYang[branches.indexOf(pillars.year.branch)]}）</div>
          <div class="yin-yang-row"><b>月柱</b> ${pillars.month.stem}${pillars.month.branch}（${yinYang[stems.indexOf(pillars.month.stem)]}/${yinYang[branches.indexOf(pillars.month.branch)]}）</div>
          <div class="yin-yang-row"><b>日柱</b> ${pillars.day.stem}${pillars.day.branch}（${yinYang[stems.indexOf(pillars.day.stem)]}/${yinYang[branches.indexOf(pillars.day.branch)]}）</div>
          ${pillars.hour ? `<div class="yin-yang-row"><b>時柱</b> ${pillars.hour.stem}${pillars.hour.branch}（${yinYang[stems.indexOf(pillars.hour.stem)]}/${yinYang[branches.indexOf(pillars.hour.branch)]}）</div>` : '<div class="yin-yang-row"><b>時柱</b> 不明（出生時刻未入力）</div>'}
          <p class="info-text mt-6">${yinYin.summary}</p>
        </div>
      </div>`;
    })()}
    ${(() => {
      const specialRels = analyzeSpecialRelations(pillars);
      if (specialRels.length === 0) return '';
      return `<div class="result-card expert-only">
        <h3>特殊干支（生まれ持った特別な性質）</h3>
        <p class="note mb-10">四柱の干支の特定の組み合わせから、生まれ持った特別な性質や傾向を読み取ります。</p>
        <div class="special-rel-list">
          ${specialRels.map(rel => `
            <div class="special-rel-item">
              <div class="special-rel-head"><b>${rel.name}</b> <span class="special-rel-type">${rel.type}</span></div>
              <div class="special-rel-text">${rel.text}</div>
            </div>
          `).join("")}
        </div>
      </div>`;
    })()}
    ${(() => {
      const kizu = analyzeKizu(counts);
      if (!kizu) return '';
      return `<div class="result-card expert-only">
        <h3>木・火・土・金・水の位置バランス（木図）</h3>
        <p class="note mb-10">内面の5つのエネルギー（木・火・土・金・水）を自然界の定位置に配置し、縦線（精神性）と横線（行動力）のどちらが強いかを比較します。縦線が強い＝感受性豊か、横線が強い＝実行力があるタイプです。</p>
        <div class="info-box is-steel">
          <div class="kizu-type"><b>タイプ：</b>${kizu.type}</div>
          <div class="kizu-bars">
            <div class="kizu-bar-row"><span>縦線（北・水＋南・火）</span><div class="kizu-bar"><i style="--kizu-width:${Math.min(kizu.vertical / 6 * 100, 100)}%"></i></div><b>${kizu.vertical}</b></div>
            <div class="kizu-bar-row"><span>横線（東・木＋西・金）</span><div class="kizu-bar"><i class="is-horiz" style="--kizu-width:${Math.min(kizu.horizontal / 6 * 100, 100)}%"></i></div><b>${kizu.horizontal}</b></div>
          </div>
          <p class="info-text mt-6">${kizu.text}</p>
          <p class="note-text-sm mt-6">${kizu.schoolAdvice}</p>
        </div>
      </div>`;
    })()}
    ${(() => {
      const hachimon = analyzeHachimon(day.stem, counts);
      if (!hachimon) return '';
      const dirLabels = { north: "北", south: "南", east: "東", west: "西", center: "中央" };
      return `<div class="result-card expert-only">
        <h3>八門法（あなたの器の型）</h3>
        <p class="note mb-10">自分を中心にしたエネルギーの流れから、どんな「器」のタイプかを判定します。縦線が強い＝感受性・直感型、横線が強い＝論理・行動型で、合計8パターンの器の型があります。</p>
        <div class="info-box is-purple">
          <div class="hachimon-type"><b>器の型：</b><span class="hachimon-type-name">${hachimon.type.name}</span></div>
          <div class="hachimon-positions">
            ${Object.entries(hachimon.positions).map(([dir, val]) => `<span class="hachimon-pos${dir === hachimon.maxDir ? " is-max" : ""}">${dirLabels[dir]}：${val}</span>`).join("")}
          </div>
          <p class="info-text mt-6">${hachimon.type.text}</p>
          <div class="hachimon-sub">
            <div class="hachimon-sub-row"><b>陰陽分類：</b><span class="hachimon-sub-val">${hachimon.yinYang}</span> − ${hachimon.yinYangText}</div>
            <div class="hachimon-sub-row"><b>順逆分類：</b><span class="hachimon-sub-val">${hachimon.junGyo}</span> − ${hachimon.junGyoText}</div>
          </div>
        </div>
      </div>`;
    })()}
    ${(() => {
      const combos = analyzeStarCombos(mainStars, [energyYear, energyMonth, energyDay]);
      if (combos.length === 0) return '';
      return `<div class="result-card expert-only">
        <h3>星の組み合わせ（起こりやすい現象）</h3>
        <p class="note mb-10">性格を表す星と心の状態を表す星の特定の組み合わせから、その人に起こりやすい現象や傾向を読み取ります。</p>
        <div class="combo-list">
          ${combos.map(c => `
            <div class="combo-item">
              <div class="combo-head"><span class="combo-type">${c.type}</span><b>${c.name}</b></div>
              <div class="combo-note">${c.note}</div>
            </div>
          `).join("")}
        </div>
      </div>`;
    })()}
    ${(() => {
      const triples = analyzeTripleStar(mainStars);
      if (triples.length === 0) return '';
      return `<div class="result-card expert-only">
        <h3>同星3連変化（天才・変人タイプ）</h3>
        <p class="note mb-10">同じ性格の星が3つ以上ある場合、その性質が極端に強くなります。一般的な常識に当てはまらない、独特の個性を持つ天才型・変人型が多いと言われます。</p>
        <div class="triple-list">
          ${triples.map(t => `
            <div class="triple-item">
              <div class="triple-head"><b>${t.star}</b><span class="triple-count">${t.count}つ</span><span class="triple-dir">${t.dir}</span></div>
              <div class="triple-text">${t.text}</div>
            </div>
          `).join("")}
        </div>
      </div>`;
    })()}
    ${(() => {
      const biases = analyzeEnergyBias([energyYear, energyMonth, energyDay]);
      if (biases.length === 0) return '';
      return `<div class="result-card expert-only">
        <h3>十二大従星の偏り（強く現れる性質）</h3>
        <p class="note mb-10">十二大従星（月・日・年）の偏りから、性格的に強く現れる性質を読み取ります。</p>
        <div class="bias-list">
          ${biases.map(b => `
            <div class="bias-item">
              <div class="bias-head"><b>${b.star}</b> <span class="bias-count">${b.count}つ</span></div>
              <div class="bias-text">${b.text}</div>
            </div>
          `).join("")}
        </div>
      </div>`;
    })()}
    <div class="result-card expert-only">
      <h3>陰占（三柱）</h3>
      <div class="grid">
        <div class="kanshi"><strong>年柱 社会・家系</strong><span>${year.stem}${year.branch}</span></div>
        <div class="kanshi"><strong>月柱 仕事・中年期</strong><span>${month.stem}${month.branch}</span></div>
        <div class="kanshi"><strong>日柱 本質・配偶者</strong><span>${day.stem}${day.branch}</span></div>
      </div>
      <p class="note-text-sm mt-14 mb-8">陰占表（高尾式）</p>
      <table class="inyou-table">
        <thead>
          <tr><th></th><th>年柱</th><th>月柱</th><th>日柱</th></tr>
        </thead>
        <tbody>
          <tr><th>天干</th><td>${year.stem}</td><td>${month.stem}</td><td>${day.stem}</td></tr>
          <tr><th>地支</th><td>${year.branch}</td><td>${month.branch}</td><td>${day.branch}</td></tr>
          <tr><th>蔵干（二十八元）</th><td>${zoukan.year}</td><td>${zoukan.month}</td><td>${zoukan.day}</td></tr>
          <tr><th>十二大従星</th><td>${energy[0].name}</td><td>${energy[1].name}</td><td>${energy[2].name}</td></tr>
        </tbody>
      </table>
    </div>
    ${(() => {
      const dk = typeof DEEP_KANSHI !== "undefined" ? DEEP_KANSHI[day.index] : null;
      if (!dk) return '';
      const pillarLabels = ["年柱（本質・晩年）", "月柱（社会・中年期）", "日柱（家庭・私生活）"];
      const dayKan = `${day.stem}${day.branch}`;
      const isIjou = DEEP_IJOU.includes(dayKan);
      const isJunIjou = DEEP_JUN_IJOU.includes(dayKan);
      const missGogyo = Object.keys(counts).filter(k => counts[k] === 0);
      return `<div class="result-card expert-only">
        <h3>深掘り鑑定（干支・従星の設計図）</h3>
        <p class="note mb-10">星の「欠点」はすべて役割の説明 — 干支がその弱点を補うよう計算されている、という視点で読み解きます。</p>
        <div class="info-box is-steel">
          <p class="info-text"><b>日干支プロファイル：${dk.title}</b></p>
          <ul class="deep-list mt-6">
            ${dk.points.map(p => `<li>${p}</li>`).join("")}
          </ul>
        </div>
        <div class="info-box is-steel mt-14">
          <p class="info-text"><b>十二大従星の深層（あなたのエネルギーの質）</b></p>
          <ul class="deep-list mt-6">
            ${energy.map((e2, i) => `<li><b>${pillarLabels[i]}＝${e2.name}</b>：${DEEP_ENERGY[e2.name] || ""}</li>`).join("")}
          </ul>
        </div>
        <div class="info-box is-steel mt-14">
          <p class="info-text"><b>${tenchusatsu}天中殺グループ</b>：${DEEP_TENCHU[tenchusatsu] || ""}</p>
          ${isIjou ? `<p class="info-text mt-6"><b>異常干支</b>：${DEEP_IJOU_NOTE}</p>` : ""}
          ${isJunIjou ? `<p class="info-text mt-6"><b>準異常干支</b>：${DEEP_JUN_IJOU_NOTE}</p>` : ""}
          ${missGogyo.length ? `<p class="info-text mt-6"><b>五行欠損（${missGogyo.join("・")}）</b>：${missGogyo.map(k => DEEP_GOGYO_MISS[k]).join("。")}。ない五行は弱点でなく、別の星が輝くための設計です。</p>` : ""}
        </div>
      </div>`;
    })()}
    <div class="result-card expert-only">
      <h3>特殊な干支（感性が鋭いタイプ）</h3>
      ${(() => {
        const pillarLabels = { year: "年柱", month: "月柱", day: "日柱" };
        const matches = ["year", "month", "day"].map((key) => {
          const p = pillars[key];
          const info = getAbnormalZodiac(p.stem, p.branch);
          return info ? { key, stem: p.stem, branch: p.branch, info } : null;
        }).filter(Boolean);
        if (matches.length === 0) {
          return '<p class="note">この命式に特殊な干支はありません（通常の干支です）。</p>';
        }
        return `
          <p class="note mb-10">生まれ持った干支の組み合わせの中で、特に感性が鋭く・直感力が強いタイプを示す特殊なパターンです。直感やひらめきに優れ、周囲が気づかないことに先に気づく才能があります。一番影響が強いのは生まれた日の干支、次いで生まれた月・年です。</p>
          <div class="abnormal-list">
            ${matches.map((m) => {
              const isTop = abnormalTopThree.includes(m.stem + m.branch);
              return `<div class="abnormal-item">
                <div class="abnormal-head">
                  <span class="pillar-tag">${pillarLabels[m.key]}</span>
                  <b>${m.stem}${m.branch}</b>
                  <span class="abnormal-type">${m.info.type}タイプ</span>
                  ${isTop ? '<span class="tenchu-badge">強烈TOP3</span>' : ''}
                </div>
                <div class="abnormal-body">心の星：${m.info.star}${m.info.note ? ` ／ ${m.info.note}` : ''}</div>
              </div>`;
            }).join("")}
          </div>
        `;
      })()}
    </div>
    <div class="section-group-header expert-only">占技詳細分析<span class="sg-sub">意識・位相法・守護神・星の配置など</span></div>
    ${(() => {
      const ishiki = analyzeIshiki(pillars, day);
      return `<div class="result-card expert-only">
        <h3>意識と無意識（努力型か恵まれ型か）</h3>
        <p class="note mb-10">自分を中心に、周囲との関係性から「意識して努力するタイプ」か「自然に恵まれるタイプ」かを判定します。意識が多い＝自分で切り開く苦労人・早咲き、無意識が多い＝周囲に助けられる恩恵型・遅咲き。</p>
        <div class="info-box is-steel">
          <div class="ishiki-counts">
            <span class="ishiki-count is-conscious">意識（努力が必要）：<b>${ishiki.conscious}</b></span>
            <span class="ishiki-count is-unconscious">無意識（自然に恵まれる）：<b>${ishiki.unconscious}</b></span>
          </div>
          <div class="ishiki-list">
            ${ishiki.targets.map(t => `
              <div class="ishiki-item">
                <span class="ishiki-pillar">${t.pillar}</span>
                <span>${t.stem}（${t.stemEl}）→${relToText(t.stemRel)}</span>
                <span>${t.branch}（${t.branchEl}）→${relToText(t.branchRel)}</span>
              </div>
            `).join("")}
          </div>
          <p class="info-text mt-6">${ishiki.summary}</p>
          <p class="note-text-sm mt-6">自分と月の地支の関係：${relToText(ishiki.monthBranchRel)}（心の葛藤度合い：${ishiki.monthConflict}）。月は中年期の場所なので、中年期に大きく現れます。</p>
        </div>
      </div>`;
    })()}
    ${(() => {
      const niko = analyzeNiko(pillars);
      if (!niko) return '';
      return `<div class="result-card expert-only">
        <h3>二行干支</h3>
        <p class="note mb-10">生年月日の干支が2種類の要素だけで構成されている場合、直感と感情で行動するパワフルなタイプになります。フィーリングを大切にし、行動力が抜群ですが、結婚して子供を持つと落ち着く傾向があります。</p>
        <div class="info-box is-purple">
          <div class="niko-pattern">
            ${niko.isTwoElements ? `<span class="niko-tag">2種類の性質のみ：${niko.elements.join("・")}</span>` : ''}
            ${niko.isTwoKanshi ? `<span class="niko-tag">2種類の干支のみ：${niko.kanshi.join("・")}</span>` : ''}
          </div>
          <p class="info-text mt-6">${niko.note}</p>
        </div>
      </div>`;
    })()}
    ${(() => {
      const henkoku = analyzeHenkoku(pillars);
      if (!henkoku) return '';
      return `<div class="result-card expert-only">
        <h3>変剋律（人生の大転換期）</h3>
        <p class="note mb-10">生まれ持った特殊な干支が2つ以上連続して現れる時期は、人生の大きな転換期になります。環境が大きく変わり、精神的な試練を経て成長する時期です。最初の5年間は悩み抜くことが陽転の鍵になります。</p>
        <div class="info-box is-steel">
          <div class="henkoku-abnormal">生まれ持った特殊な干支：${henkoku.abnormalInMeimei.join("・")}</div>
          ${henkoku.matchedChains.length > 0 ? `
            <div class="henkoku-chains">
              ${henkoku.matchedChains.map(c => `
                <div class="henkoku-chain">
                  <span class="henkoku-chain-type">${c.type}</span>
                  <b>${c.matched.join("→")}</b>
                  <div class="henkoku-chain-note">${c.note}</div>
                </div>
              `).join("")}
            </div>
          ` : '<p class="note mt-6">生まれ持った特殊な干支の組み合わせでは連続パターンは成立しませんが、運気の周期で特殊な干支が連続した場合に転換期が発生します。</p>'}
          <p class="info-text mt-6">${henkoku.note}</p>
        </div>
      </div>`;
    })()}
    ${(() => {
      const konzai = analyzeKonzai(pillars);
      return `<div class="result-card expert-only">
        <h3>混在占技（壁にぶつかる時期）</h3>
        <p class="note mb-10">普段は安定している人でも、特定の時期に突然壁にぶつかったり、迷路に入り込むような時期があるかを判定します。生年月日と運気の周期の組み合わせから、注意が必要な時期を見つけます。</p>
        <div class="info-box is-purple">
          <p class="info-text">${konzai.note}</p>
          ${konzai.hasScrambleBranch && !konzai.hasAbnormal ? '<div class="konzai-warn mt-6">⚠ 運気の周期で壁にぶつかる時期が成立した場合、特に注意が必要な年と、助けが来る年があります。心のバランスを整える要素を意識すると良いでしょう。</div>' : ''}
        </div>
      </div>`;
    })()}
    ${(() => {
      const tokushu = analyzeTokushuIso(pillars);
      if (tokushu.length === 0) return '';
      return `<div class="result-card expert-only">
        <h3>特殊位相法（干支の珍しい組み合わせ）</h3>
        <p class="note mb-10">生年月日の干支の珍しい組み合わせから、特別な結びつきや関係性を判定します。同じ干支の重なり、天干と地支の特殊な組み合わせなど、4種類のレアな関係性があります。</p>
        <div class="tokushu-list">
          ${tokushu.map(t => `
            <div class="tokushu-item">
              <div class="tokushu-head"><span class="tokushu-type">${t.type}</span><b>${t.pair}</b></div>
              <div class="tokushu-note">${t.note}</div>
            </div>
          `).join("")}
        </div>
      </div>`;
    })()}
    <div class="result-card expert-only">
      <h3>内面のバランス</h3>
      <div class="bars">${Object.entries(counts).map(([key, value]) => `<div class="bar-row"><b>${key}</b><div class="bar"><i style="--bar-width:${(value / maxCount) * 100}%"></i></div><span>${value}</span></div>`).join("")}</div>
    </div>
    <div class="result-card expert-only">
      <h3>地支の関係性（結びつきとぶつかり合い）</h3>
      <p class="note mb-10">生まれた年・月・日の地支（動物）同士の関係性を8種類のパターンで判定します。結びつきを表す関係は協力・融合を、ぶつかり合う関係はストレス・変化を意味します。</p>
      ${(() => {
        if (topologyResults.length === 0) {
          return '<p class="note">生まれた年・月・日の間に特別な関係性は検出されませんでした。</p>';
        }
        const topoSummary = topologySummary(topologyResults);
        const goNames = topologyResults.filter((r) => r.group === "合法").map((r) => r.name);
        const sanNames = topologyResults.filter((r) => r.group === "散法").map((r) => r.name);
        return `${topoSummary ? `<div class="topology-summary">
          <div class="topology-summary-title">${topoSummary.title}</div>
          <div class="topology-summary-text">${topoSummary.text}</div>
          <div class="topology-summary-advice"><b>アドバイス：</b>${topoSummary.advice}</div>
        </div>` : ''}
        <div class="topology-tags">
          ${goNames.length ? `<div class="topo-tag-group"><span class="topo-tag-label">合法</span>${goNames.map((n) => `<span class="topo-mini-tag tag-go">${n}</span>`).join("")}</div>` : ''}
          ${sanNames.length ? `<div class="topo-tag-group"><span class="topo-tag-label">散法</span>${sanNames.map((n) => `<span class="topo-mini-tag tag-san">${n}</span>`).join("")}</div>` : ''}
        </div>`;
      })()}
    </div>
    ${(() => {
      const kangouResults = analyzeKangou(pillars);
      if (kangouResults.length === 0) return '';
      return `<div class="result-card expert-only">
        <h3>干合法・干合支合・干合支害</h3>
        <p class="note mb-10">天干（上の文字）同士の引き寄せ合う関係と、地支（下の文字）の結びつき・摩擦の組み合わせを判定します。両方が結びつく場合は非常に強い縁、引き寄せつつも摩擦がある場合は「惹かれるけど衝突する」複雑な関係です。</p>
        <div class="kangou-list">
          ${kangouResults.map(r => `
            <div class="kangou-item">
              <div class="kangou-head"><b>${r.type}</b><span class="kangou-label">${r.label}</span><span class="kangou-stars">${r.stars}</span></div>
              <div class="kangou-note">${r.note}</div>
            </div>
          `).join("")}
        </div>
      </div>`;
    })()}
    ${(() => {
      const eitenResults = analyzeEitenchishi(pillars);
      if (eitenResults.length === 0) return '';
      return `<div class="result-card expert-only">
        <h3>洩天地支（内面が自然に表れる干支）</h3>
        <p class="note mb-10">内面のエネルギーが自然に外面に表れやすい干支を判定します。自分の中にある才能や思いが、自然に周囲に伝わるタイプの干支です。</p>
        <div class="eiten-list">
          ${eitenResults.map(r => `
            <div class="eiten-item">
              <div class="eiten-head"><b>${r.stem}${r.branch}</b><span class="eiten-pillar">${r.pillar}</span></div>
              <div class="eiten-note">${r.note}</div>
            </div>
          `).join("")}
        </div>
      </div>`;
    })()}
    <div class="result-card expert-only">
      <h3>宿命天中殺（型破りな人生の判定）</h3>
      <p class="note mb-10">生まれ持った命式から、常識の枠に収まらない型破りな人生を歩むかを判定します。特定の干支の組み合わせがある場合、既存の枠組みにとらわれない独自の人生になりやすいです。</p>
      ${(() => {
        const items = [];
        if (fateTenchu.seinen) items.push({ name: "生年天中殺", note: "生まれた日の干支の範囲に年支が含まれる。常識の枠を持たず、型破りな人生になりやすい。" });
        if (fateTenchu.seigetsu) items.push({ name: "生月天中殺", note: "生まれた日の干支の範囲に月支が含まれる。家系を離れて他の家系に入る（養子・結婚など）と成功しやすい。" });
        if (fateTenchu.seinichi) items.push({ name: "生日天中殺", note: "生まれた年の干支の範囲に日支が含まれる。自己完結しやすく、独自の世界観を持つ。" });
        if (fateTenchu.kokan) items.push({ name: "互換中殺", note: "生年天中殺と生日天中殺が同時に成立。年と日が相互に影響し合う特殊な関係。" });
        if (fateTenchu.dayZa) items.push({ name: "日座天中殺", note: "生まれた日の干支が甲戌または乙亥。純粋な型破りタイプで、子供と夫婦間のバランスを取りにくいが、実家を出れば成功できる。" });
        if (fateTenchu.dayKyo) items.push({ name: "日居天中殺", note: "生まれた日の干支が甲辰または乙巳。現実と精神のギャップが激しく「異世界」がキーワード。" });
        if (fateTenchu.shukumei2) items.push({ name: "宿命二中殺", note: "生年天中殺と生月天中殺の両方を保持。自分以外頼れるものはない状態だが、それが強さの源泉にもなる。" });
        if (fateTenchu.zenTenchusatsu) items.push({ name: "全天中殺", note: "日座天中殺＋生月天中殺＋生年天中殺の全てが成立。「参禅の行とする」と言われる特別な宿命。" });
        if (items.length === 0) {
          return '<p class="note">この命式に型破りな人生を示すパターンは検出されませんでした（通常の命式です）。</p>';
        }
        return `<div class="fate-tenchu-list">
          ${items.map((it) => `
            <div class="fate-tenchu-item">
              <b>${it.name}</b>
              <div class="fate-tenchu-note">${it.note}</div>
            </div>
          `).join("")}
        </div>`;
      })()}
    </div>
    <div class="result-card expert-only">
      <h3>守護神（心のバランスを整える要素）</h3>
      <p class="note mb-10">内面の5つの要素（木・火・土・金・水）のバランスを整えるのが守護神です。強すぎる性質を抑え、足りない性質を補うものを日頃の生活に取り入れることで、心のバランスが保ちやすくなります。</p>
      ${(() => {
        if (guardian.isBalanced) {
          return '<p class="note">バランスが均等に配置されており、特定の補整要素は不要なバランスの良い命式です。</p>';
        }
        const guardianNames = guardian.guardians.map((g) => `${g}（${gogyoMeaning[g]}）`).join("・");
        const strongNames = guardian.strongest.join("・");
        const weakNames = guardian.weakest.join("・");
        return `
          <div class="guardian-section">
            <div class="guardian-row"><b>最も強い性質</b><span>${strongNames}</span></div>
            <div class="guardian-row"><b>最も弱い性質</b><span>${weakNames}</span></div>
            <div class="guardian-row guardian-highlight"><b>心のバランスを整える要素</b><span>${guardianNames}</span></div>
          </div>
          <div class="note-text-sm mt-10">心のバランスを整える要素を日頃の生活や行動に取り入れることで、心のバランスを保ちやすくなります。命式内に補整要素がなくても、意識的に取り入れることで効果が期待できます。</div>
        `;
      })()}
    </div>
    ${(() => {
      const choukou = analyzeChoukou(day.stem, birthMonth);
      if (!choukou) return '';
      return `<div class="result-card expert-only">
        <h3>調候守護神（季節と自分のバランス）</h3>
        <p class="note mb-10">生まれた季節と自分の性質のバランスを整える要素を判定します。季節によって強すぎる性質を抑え、足りない性質を補うことで、運勢が安定しやすくなります。</p>
        <div class="info-box is-green">
          <div class="choukou-info">
            <span><b>日干：</b>${choukou.dayStem}</span>
            <span><b>季節：</b>${choukou.season}</span>
            <span><b>調候守護神：</b><span class="choukou-element">${choukou.element}</span></span>
          </div>
          <p class="info-text mt-6">${choukou.reason}</p>
          <p class="note-text-sm mt-6">${choukou.element}の性質を日頃の生活に取り入れることで、季節に合った自然な運勢の流れを作ることができます。</p>
        </div>
      </div>`;
    })()}
    <div class="result-card expert-only">
      <h3>陽占（人体星図・簡易）</h3>
      <div class="star-grid">
        <div class="star"><small>北・頭</small><b>${mainStars.north}</b><span>${pickByBalance(starTexts[mainStars.north], balanceType)}</span></div>
        <div class="star"><small>南・腹</small><b>${mainStars.south}</b><span>${pickByBalance(starTexts[mainStars.south], balanceType)}</span></div>
        <div class="star"><small>東・左手</small><b>${mainStars.east}</b><span>${pickByBalance(starTexts[mainStars.east], balanceType)}</span></div>
        <div class="star"><small>西・右手</small><b>${mainStars.west}</b><span>${pickByBalance(starTexts[mainStars.west], balanceType)}</span></div>
        <div class="star"><small>中央・胸</small><b>${mainStars.center}</b><span>${pickByBalance(starTexts[mainStars.center], balanceType)}</span></div>
        <div class="star"><small>右肩・伴星</small><b>${mainStars.companion}</b><span>${pickByBalance(starTexts[mainStars.companion], balanceType)}</span></div>
      </div>
    </div>
    ${(() => {
      const ryudo = analyzeRyudo(mainStars);
      return `<div class="result-card expert-only">
        <h3>流動法（人間関係の相性）</h3>
        <p class="note mb-10">自分を中心に、各方位（目上・目下・友人・家族）との相性の良し悪しを判定します。相性が良い＝自然に恵まれやすい、相性が悪い＝工夫が必要ですが成長できる関係です。</p>
        <div class="ryudo-list">
          ${ryudo.map(r => `
            <div class="ryudo-item${r.isNatural ? " is-natural" : " is-unnatural"}">
              <div class="ryudo-dir">${r.dir}</div>
              <div class="ryudo-stars">${r.myStar}（${r.myEl}） vs ${r.otherStar}（${r.otherEl}）</div>
              <div class="ryudo-rel">${r.rel}</div>
              <div class="ryudo-badge ${r.isNatural ? "tag-go" : "tag-san"}">${r.isNatural ? "自然" : "不自然"}</div>
              <div class="ryudo-advice">${r.advice}</div>
            </div>
          `).join("")}
        </div>
      </div>`;
    })()}
    ${(() => {
      const junkan = analyzeJunkan(mainStars);
      return `<div class="result-card expert-only">
        <h3>循環法（ものの考え方の根幹）</h3>
        <p class="note mb-10">性格を表す5つの星のエネルギーの流れを辿り、循環が止まる星（精神の中心）を導き出します。この星が「ものの考え方の根幹」になり、人生の土台となる考え方を表します。</p>
        <div class="info-box is-blue">
          <div class="junkan-pole"><b>極（精神の中心）：</b><span class="junkan-pole-star">${junkan.poleStar}</span></div>
          ${junkan.chain.length > 0 ? `<div class="junkan-chain">エネルギーの流れ：${junkan.chain.join(" → ")} → <b>止</b></div>` : ""}
          <p class="info-text mt-6">${junkan.note}</p>
        </div>
      </div>`;
    })()}
    ${(() => {
      const es = analyzeEastSouth(mainStars);
      return `<div class="result-card expert-only">
        <h3>東方星と南方星の関係（現実と理想）</h3>
        <p class="note mb-10">東方の星は「現実・収入・社会的地位」を、南方の星は「理想・やりがい・夢」を表します。この2つの星の関係から、現実を優先するか理想を優先するかの人生の傾向が分かります。</p>
        <div class="info-box is-gold">
          <div class="es-relation-title">${es.title}</div>
          <div class="es-relation-stars">東方星：${es.eastStar}（${es.eastEl}） / 南方星：${es.southStar}（${es.southEl}） / 関係：${relToText(es.rel)}</div>
          <p class="info-text mt-6">${es.text}</p>
        </div>
      </div>`;
    })()}
    ${(() => {
      const kizu = analyzeKizu(counts);
      return `<div class="result-card expert-only">
        <h3>気図法（精神性と行動力のどちらが強いか）</h3>
        <p class="note mb-10">内面の5つのエネルギー（木・火・土・金・水）を自然界の定位置に配置し、縦線（精神性）と横線（行動力）のどちらが強いかを比較します。縦線が強い＝感受性豊か、横線が強い＝実行力があるタイプです。</p>
        <div class="info-box is-steel">
          <div class="kizu-type"><b>タイプ：</b>${kizu.type}</div>
          <div class="kizu-bars">
            <div class="kizu-bar-row"><span>縦線（北・水＋南・火）</span><div class="kizu-bar"><i style="--kizu-width:${Math.min(kizu.vertical / 6 * 100, 100)}%"></i></div><b>${kizu.vertical}</b></div>
            <div class="kizu-bar-row"><span>横線（東・木＋西・金）</span><div class="kizu-bar"><i class="is-horiz" style="--kizu-width:${Math.min(kizu.horizontal / 6 * 100, 100)}%"></i></div><b>${kizu.horizontal}</b></div>
          </div>
          <p class="info-text mt-6">${kizu.text}</p>
          <p class="note-text-sm mt-6">${kizu.schoolAdvice}</p>
        </div>
      </div>`;
    })()}
    ${(() => {
      const hachimon = analyzeHachimon(day.stem, counts);
      if (!hachimon) return '';
      const dirLabels = { north: "北", south: "南", east: "東", west: "西", center: "中央" };
      return `<div class="result-card expert-only">
        <h3>八門法（あなたの器の型）</h3>
        <p class="note mb-10">自分を中心にしたエネルギーの流れから、どんな「器」のタイプかを判定します。縦線が強い＝感受性・直感型、横線が強い＝論理・行動型で、合計8パターンの器の型があります。</p>
        <div class="info-box is-purple">
          <div class="hachimon-type"><b>器の型：</b><span class="hachimon-type-name">${hachimon.type.name}</span></div>
          <div class="hachimon-positions">
            ${Object.entries(hachimon.positions).map(([dir, val]) => `<span class="hachimon-pos${dir === hachimon.maxDir ? " is-max" : ""}">${dirLabels[dir]}：${val}</span>`).join("")}
          </div>
          <p class="info-text mt-6">${hachimon.type.text}</p>
          <div class="hachimon-sub">
            <div class="hachimon-sub-row"><b>陰陽分類：</b><span class="hachimon-sub-val">${hachimon.yinYang}</span> − ${hachimon.yinYangText}</div>
            <div class="hachimon-sub-row"><b>順逆分類：</b><span class="hachimon-sub-val">${hachimon.junGyo}</span> − ${hachimon.junGyoText}</div>
          </div>
        </div>
      </div>`;
    })()}
    ${(() => {
      const combos = analyzeStarCombos(mainStars, [energyYear, energyMonth, energyDay]);
      if (combos.length === 0) return '';
      return `<div class="result-card expert-only">
        <h3>星の組み合わせ（起こりやすい現象）</h3>
        <p class="note mb-10">性格を表す星と心の状態を表す星の特定の組み合わせから、その人に起こりやすい現象や傾向を読み取ります。</p>
        <div class="combo-list">
          ${combos.map(c => `
            <div class="combo-item">
              <div class="combo-head"><span class="combo-type">${c.type}</span><b>${c.name}</b></div>
              <div class="combo-note">${c.note}</div>
            </div>
          `).join("")}
        </div>
      </div>`;
    })()}
    ${(() => {
      const triples = analyzeTripleStar(mainStars);
      if (triples.length === 0) return '';
      return `<div class="result-card expert-only">
        <h3>同星3連変化（天才・変人タイプ）</h3>
        <p class="note mb-10">同じ性格の星が3つ以上ある場合、その性質が極端に強くなります。一般的な常識に当てはまらない、独特の個性を持つ天才型・変人型が多いと言われます。</p>
        <div class="triple-list">
          ${triples.map(t => `
            <div class="triple-item">
              <div class="triple-head"><b>${t.star}</b><span class="triple-count">${t.count}つ</span><span class="triple-dir">${t.dir}</span></div>
              <div class="triple-text">${t.text}</div>
            </div>
          `).join("")}
        </div>
      </div>`;
    })()}
    ${(() => {
      const biases = analyzeEnergyBias([energyYear, energyMonth, energyDay]);
      if (biases.length === 0) return '';
      return `<div class="result-card expert-only">
        <h3>十二大従星の偏り（強く現れる性質）</h3>
        <p class="note mb-10">心の状態を表す星が2つ以上重なると、その星の性質が人生において強く現れます。例えば、行動的な星が2つあれば常に動き回る人生になりやすいです。</p>
        <div class="bias-list">
          ${biases.map(b => `
            <div class="bias-item">
              <div class="bias-head"><b>${b.star}</b><span class="bias-count">${b.count}つ</span></div>
              <div class="bias-text">${b.text}</div>
            </div>
          `).join("")}
        </div>
      </div>`;
    })()}
    ${(() => {
      const sanbun = analyzeSanbun(mainStars, [energyYear, energyMonth, energyDay]);
      return `<div class="result-card expert-only">
        <h3>三分法（人生3分割の運気の流れ）</h3>
        <p class="note mb-10">一生を若年期・中年期・晩年期の3つに分け、それぞれの時期の「本能（性格）」と「心（世代）」の組み合わせから運気の流れを読み取ります。現実的な性質と精神的な性質のミスマッチ数から、人生の全体像が分かります。</p>
        <div class="info-box is-steel">
          <div class="sanbun-periods">
            ${sanbun.periods.map(p => `
              <div class="sanbun-period">
                <div class="sanbun-period-head"><b>${p.label}</b><span class="sanbun-age">${p.ageRange}</span></div>
                <div class="sanbun-stars">主星：${p.mainStar} ／ 従星：${p.energyName}</div>
                <div class="sanbun-match${p.isMismatch ? " is-mismatch" : " is-match"}">${p.isMismatch ? "✕ ミスマッチ" : "○ マッチ"}</div>
              </div>
            `).join("")}
          </div>
          <div class="sanbun-summary">
            <div class="sanbun-counts">ミスマッチ：<b>${sanbun.mismatchCount}</b> ／ マッチ：<b>${sanbun.matchCount}</b></div>
            <p class="info-text mt-6">${sanbun.mismatchText}</p>
          </div>
        </div>
      </div>`;
    })()}
    ${(() => {
      const sekishoku = analyzeSekishoku(mainStars);
      if (!sekishoku) return '';
      return `<div class="result-card expert-only">
        <h3>適職占技（あなたに向いている仕事）</h3>
        <p class="note mb-10">東方の星は「現実の収入・社会的地位」、南方の星は「やりがい・夢・生きがい」を表します。この2つの星の関係から、お金重視かやりがい重視か、仕事に対する姿勢の傾向が分かります。</p>
        <div class="info-box is-purple">
          <div class="sekishoku-relation"><b>東と南の関係：</b><span class="sekishoku-relation-val">${sekishoku.relation}</span></div>
          <p class="info-text mt-6">${sekishoku.relationText}</p>
          <div class="sekishoku-stars">
            <div class="sekishoku-star">
              <div class="sekishoku-star-head"><b>東方星（現実・収入）：${sekishoku.eastStar}</b></div>
              <div class="sekishoku-keywords">キーワード：${sekishoku.eastData.keywords}</div>
              <div class="sekishoku-text">${sekishoku.eastData.text}</div>
              ${sekishoku.eastData.celebs ? `<div class="sekishoku-celebs"><span class="sekishoku-celebs-label">同じ星を持つ有名人：</span>${sekishoku.eastData.celebs}</div>` : ''}
            </div>
            <div class="sekishoku-star">
              <div class="sekishoku-star-head"><b>南方星（精神・やりがい）：${sekishoku.southStar}</b></div>
              <div class="sekishoku-keywords">キーワード：${sekishoku.southData.keywords}</div>
              <div class="sekishoku-text">${sekishoku.southData.text}</div>
              ${sekishoku.southData.celebs ? `<div class="sekishoku-celebs"><span class="sekishoku-celebs-label">同じ星を持つ有名人：</span>${sekishoku.southData.celebs}</div>` : ''}
            </div>
          </div>
        </div>
      </div>`;
    })()}
    ${(() => {
      const joritsu = analyzeJoritsu(mainStars);
      return `<div class="result-card expert-only">
        <h3>情的か理性的か（感情豊かかクールか）</h3>
        <p class="note mb-10">性格を表す星の配置から、あなたが「情的（感情豊か）」か「理性的（クール）」かを判定します。親離れ・子離れの早さや、恋愛結婚に向いているかお見合い結婚に向いているかの傾向も分かります。</p>
        <div class="info-box is-steel">
          <div class="joritsu-type"><b>タイプ：</b><span class="joritsu-type-name">${joritsu.type}</span></div>
          <p class="info-text mt-6">${joritsu.text}</p>
        </div>
      </div>`;
    })()}
    <div class="section-group-header expert-only">恋愛・対人関係<span class="sg-sub">恋愛傾向・結婚適性度・モテ度分析</span></div>
    <div class="result-card reading love-relations-card" id="sec-love">
      <h3 class="expert-only">恋愛・結婚・離婚・浮気（不倫）傾向</h3>
      <h3 class="simple-only">恋愛・結婚の傾向</h3>
      ${(() => {
        const spouseEnergy = getEnergyStar(day.stem, day.branch);
        const isDoubleEn = mainStars.east === mainStars.west || yinYangPairStar[mainStars.east] === mainStars.west;
        const isInheritEn = mainStars.north === mainStars.south || yinYangPairStar[mainStars.north] === mainStars.south;
        const affairLevel = affairScore >= 80 ? "高危険" : affairScore >= 65 ? "要注意" : affairScore >= 45 ? "普通" : affairScore >= 25 ? "低め" : "安心";
        const simpleAffairLevel = affairScore >= 80 ? "要注意" : affairScore >= 65 ? "注意が必要" : affairScore >= 45 ? "普通" : affairScore >= 25 ? "低め" : "安心";
        const affairRankClass = affairScore >= 80 ? "danger" : affairScore >= 65 ? "warning" : affairScore >= 45 ? "normal" : affairScore >= 25 ? "low" : "safe";
        const affairScoreColor = affairScore >= 80 ? "#ff5050" : affairScore >= 65 ? "#f0a040" : affairScore >= 45 ? "#e0c060" : affairScore >= 25 ? "#80d080" : "#60c0e0";
        const marriageLevel = marriageScore >= 80 ? "非常に向いている" : marriageScore >= 65 ? "向いている" : marriageScore >= 45 ? "普通" : marriageScore >= 30 ? "やや向いていない" : "向いていない";
        const marriageSimpleLevel = marriageScore >= 80 ? "とても向いている" : marriageScore >= 65 ? "向いている" : marriageScore >= 45 ? "どちらともいえない" : marriageScore >= 30 ? "少し向いていないかも" : "向いていないかも";
        const marriageRankClass = marriageScore >= 80 ? "safe" : marriageScore >= 65 ? "low" : marriageScore >= 45 ? "normal" : marriageScore >= 30 ? "warning" : "danger";
        const marriageScoreColor = marriageScore >= 80 ? "#60c0e0" : marriageScore >= 65 ? "#80d080" : marriageScore >= 45 ? "#e0c060" : marriageScore >= 30 ? "#f0a040" : "#ff5050";
        const marriageAges = getMarriageAges(day, pillars, taiun, tenchusatsu, birthYear, currentAge, counts, mainStars, gender);
        const loveAges = getLoveAges(day, pillars, taiun, tenchusatsu, birthYear, currentAge, counts, mainStars, gender);
        const loveAgesHtml = loveAges.length > 0
          ? loveAges.map((y) => `<div class="mb-8"><b>${y.age}歳</b>（${y.year}年）${y.reasons.length > 0 ? "：" + y.reasons.join("、") : ""}</div>`).join("")
          : "恋愛に特に有利な時期は検出されませんでした。";
        const loveAgesHtmlSimple = loveAges.length > 0
          ? loveAges.map((y) => `<div class="mb-8"><b>${y.age}歳</b>（${y.year}年）</div>`).join("")
          : "恋愛に特に有利な時期は見つかりませんでした。";
        const marriageAgesHtml = marriageAges.length > 0
          ? marriageAges.map((y) => `<div class="mb-8"><b>${y.age}歳</b>（${y.year}年）${y.reasons.length > 0 ? "：" + y.reasons.join("、") : ""}</div>`).join("")
          : "結婚に特に有利な時期は検出されませんでした。";
        const marriageAgesHtmlSimple = marriageAges.length > 0
          ? marriageAges.map((y) => `<div class="mb-8"><b>${y.age}歳</b>（${y.year}年）</div>`).join("")
          : "結婚に特に有利な時期は見つかりませんでした。";
        return `
          <div class="expert-only">
          <article>
            <h4>結婚適性度</h4>
            <div class="affair-risk-score-wrap">
              <div class="affair-risk-score-num" style="--risk-color:${marriageScoreColor}">${marriageScore}<span>点</span></div>
              <div class="affair-risk-rank-badge affair-risk-rank-${marriageRankClass}">${marriageLevel}</div>
            </div>
            <div class="affair-risk-bar"><div class="affair-risk-bar-fill ${marriageRankClass}" style="--affair-width:${marriageScore}%"></div></div>
            <div class="note-text-sm mt-6">166名の芸能人データ（不倫・離婚・安定結婚）で有意性を示した因子（五行バランス・日干五行・位相法・各方位の主星・性別など）を主軸に、伝統的な鑑定要素を加味して算出した目安です。統計的な傾向の参考値であり（実データ検証AUC≈0.63）、個人の将来を断定するものではありません。</div>
          </article>
          <article>
            <h4>恋愛傾向</h4>
            <div>本質を表す中央（胸）の主星は「${mainStars.center}」。${pickByBalance(loveTendencyTexts[mainStars.center], balanceType)}</div>
            <ul class="love-behavior-list">
              <li><b>アプローチ・告白</b>：${loveBehaviorTexts[mainStars.center].approach}</li>
              <li><b>デートの傾向</b>：${loveBehaviorTexts[mainStars.center].date}</li>
              <li><b>連絡の取り方</b>：${loveBehaviorTexts[mainStars.center].contact}</li>
              <li><b>嫉妬・独占欲</b>：${loveBehaviorTexts[mainStars.center].jealousy}</li>
            </ul>
          </article>
          <article>
            <h4>どんな人を好きになりやすいか／どんな人は恋愛対象に入らないのか／結婚するならこんな人</h4>
            <ul class="love-behavior-list">
              <li><b>好きになりやすいタイプ</b>：${loveTypeTexts[mainStars.center].like}</li>
              <li><b>恋愛対象に入りにくいタイプ</b>：${loveTypeTexts[mainStars.center].dislike}</li>
              <li><b>結婚するならこんな人</b>：${loveTypeTexts[mainStars.center].marriage}</li>
            </ul>
          </article>
          <article>
            <h4>配偶者宮（日支）</h4>
            <div>日支は${day.branch}（蔵干${zoukan.day}）で、家庭運を象徴する十二大従星は「${spouseEnergy.name}」。${pickByBalance(spouseEnergyTexts[spouseEnergy.name], balanceType)}</div>
          </article>
          <article>
            <h4>二度の結婚運（二度縁）</h4>
            <div>${isDoubleEn ? `左手（東・${mainStars.east}）と右手（西・${mainStars.west}）が同じ、または陰陽ペアの関係にあり、二度の結婚運（二度縁）の傾向があります。伝統的には「離婚しても再び縁が巡る」とされます。` : "東西の主星に二度縁の型は出ていません。一度の結婚に集中しやすいタイプです。"}</div>
          </article>
          ${isInheritEn ? `<article><h4>参考：相続の型</h4><div>頭（北・${mainStars.north}）と腹（南・${mainStars.south}）が同じ、または陰陽ペアの関係にあり、これは相続運を示す型です。結婚とは直接関係しませんが、家系・財産の継承に縁が出やすいことを意味します。</div></article>` : ""}
          <article>
            <h4>浮気・不倫の傾向</h4>
            <div>配偶者との関係性が現れやすい右手（西）の主星は「${mainStars.west}」。${pickByBalance(affairTendencyTexts[mainStars.west], balanceType)}</div>
            <div class="affair-risk-score-wrap">
              <div class="affair-risk-score-num" style="--risk-color:${affairScoreColor}">${affairScore}<span>点</span></div>
              <div class="affair-risk-rank-badge affair-risk-rank-${affairRankClass}">${affairLevel}</div>
            </div>
            <div class="affair-risk-bar"><div class="affair-risk-bar-fill ${affairRankClass}" style="--affair-width:${affairScore}%"></div></div>
            <div class="note-text-sm mt-6">166名の芸能人データで有意性を示した因子（五行バランス・日干五行・位相法・各方位の主星・性別など）を主軸に、伝統的な鑑定要素を加味して算出した目安です。統計的な傾向の参考値であり（実データ検証AUC≈0.63）、断定ではなく傾向として参考にしてください。</div>
          </article>
          <article>
            <h4>天中殺と結婚・離婚</h4>
            <div>宿命は${tenchusatsu}天中殺。天中殺の期間中の結婚はご縁が不安定になりやすいため避けるのが無難です。反対に離婚は「二度と縁が繋がらない」ほど綺麗に切れるとされますが、天中殺中は慰謝料や財産分与などの金銭的要求が通りにくい点に注意してください。</div>
          </article>
          <article>
            <h4>結婚に適した時期（結婚年齢）</h4>
            <div>${marriageAgesHtml}</div>
            <div class="note-text-sm mt-6">大運・年運の支合（日支との引き合い）、三合会局の完成、結婚に良い星（禄存星・司禄星・石門星・玉堂星・牽牛星）の流れをもとに、天中殺期間を除外した時期を表示しています。断定ではなく目安として参考にしてください。なお芸能人826件の実際の結婚年は運気スコアほぼ平均値（51.4点）に分布しており、「この時期でなければ結婚できない」ものではありません。あくまでスムーズに進みやすい時期の目安です。</div>
          </article>
          <article>
            <h4>恋愛しやすい時期</h4>
            <div>${loveAgesHtml}</div>
            <div class="note-text-sm mt-6">大運・年運の支合、半会・三合会局の強まり、恋愛に良い星（鳳閣星・調舒星・禄存星・車騎星・龍高星・石門星）の流れをもとに、天中殺期間を除外した時期を表示しています。</div>
          </article>
          </div>
          <div class="simple-only">
          <article>
            <h4>結婚の向き不向き</h4>
            <div class="affair-risk-score-wrap">
              <div class="affair-risk-score-num affair-risk-score-text" style="--risk-color:${marriageScoreColor}">${marriageSimpleLevel}</div>
            </div>
            <div class="affair-risk-bar"><div class="affair-risk-bar-fill ${marriageRankClass}" style="--affair-width:${marriageScore}%"></div></div>
            <div class="note-text-sm mt-6">星の配置や性格のバランスからみた、結婚への向き不向きの目安です。点数ではなく傾向として読んでくださいね。</div>
          </article>
          <article>
            <h4>恋愛のしかた</h4>
            <div>${pickByBalance(loveTendencyTexts[mainStars.center], balanceType)}</div>
            <ul class="love-behavior-list">
              <li><b>アプローチ</b>：${loveBehaviorTexts[mainStars.center].approach}</li>
              <li><b>デート</b>：${loveBehaviorTexts[mainStars.center].date}</li>
              <li><b>連絡</b>：${loveBehaviorTexts[mainStars.center].contact}</li>
              <li><b>嫉妬しやすさ</b>：${loveBehaviorTexts[mainStars.center].jealousy}</li>
            </ul>
          </article>
          <article>
            <h4>どんな人を好きになりやすい？どんな人は恋愛対象に入らない？結婚するならこんな人</h4>
            <ul class="love-behavior-list">
              <li><b>好きになりやすいタイプ</b>：${loveTypeTexts[mainStars.center].like}</li>
              <li><b>恋愛対象に入りにくいタイプ</b>：${loveTypeTexts[mainStars.center].dislike}</li>
              <li><b>結婚するならこんな人</b>：${loveTypeTexts[mainStars.center].marriage}</li>
            </ul>
          </article>
          <article>
            <h4>家庭運の傾向</h4>
            <div>${pickByBalance(spouseEnergyTexts[spouseEnergy.name], balanceType)}</div>
          </article>
          <article>
            <h4>結婚は一度きり？それとも二度？</h4>
            <div>${isDoubleEn ? "再婚の縁が巡りやすいタイプです。離婚しても再び結婚のチャンスが訪れやすい傾向があります。" : "一度の結婚に集中しやすいタイプです。"}</div>
          </article>
          <article>
            <h4>浮気の心配</h4>
            <div>${pickByBalance(affairTendencyTexts[mainStars.west], balanceType)}</div>
            <div class="affair-risk-score-wrap">
              <div class="affair-risk-score-num affair-risk-score-text" style="--risk-color:${affairScoreColor}">${simpleAffairLevel}</div>
            </div>
            <div class="affair-risk-bar"><div class="affair-risk-bar-fill ${affairRankClass}" style="--affair-width:${affairScore}%"></div></div>
            <div class="note-text-sm mt-6">性格・家庭運・生まれ持った性質のバランスからみた傾向の目安です。決めつけではなく、関係を大切にするヒントとして読んでください。</div>
          </article>
          <article>
            <h4>結婚に適した時期</h4>
            <div>${marriageAgesHtmlSimple}</div>
          </article>
          <article>
            <h4>恋愛しやすい時期</h4>
            <div>${loveAgesHtmlSimple}</div>
          </article>
          </div>
        `;
      })()}
    </div>
    <div class="result-card mote-card" id="sec-mote">
      <h3 class="expert-only">モテ度分析（異性から・同性から）</h3>
      <h3 class="simple-only">人気度チェック（異性から・同性から）</h3>
      <p class="expert-only note mb-14">性格を表す星の魅力・内面のバランス・日干の陰陽・心の星のエネルギー・特殊な干支を総合して算出しています。あくまで宿命的な素質の目安です。</p>
      <p class="simple-only note mb-14">生まれ持った性格や魅力の傾向から、異性・同性それぞれからの人気度を計算しています。あくまで目安です。</p>
      <div class="mote-scores">
        <div class="mote-score-item mote-opposite">
          <div class="mote-score-header"><b>異性からのモテ度</b></div>
          <div class="mote-score-rank rank-${mote.oppositeRank.rank}">${mote.oppositeRank.rank}</div>
          <div class="mote-score-bar"><i style="--mote-width:${mote.oppositeScore}%"></i></div>
          <div class="mote-score-num">${mote.oppositeScore}点</div>
          <div class="mote-score-label">${mote.oppositeRank.label}</div>
        </div>
        <div class="mote-score-item mote-same">
          <div class="mote-score-header"><b>同性からのモテ度</b></div>
          <div class="mote-score-rank rank-${mote.sameRank.rank}">${mote.sameRank.rank}</div>
          <div class="mote-score-bar"><i style="--mote-width:${mote.sameScore}%"></i></div>
          <div class="mote-score-num">${mote.sameScore}点</div>
          <div class="mote-score-label">${mote.sameRank.label}</div>
        </div>
      </div>
      <div class="mote-charm">
        <h4 class="expert-only">主星別の魅力ポイント</h4>
        <h4 class="simple-only">性格別の魅力ポイント</h4>
        <div class="mote-charm-list">
          ${mote.starCharmPoints.map(c => `
            <div class="mote-charm-item">
              <b class="expert-only">${c.star}</b>
              <div class="mote-charm-opp"><span class="mote-tag">異性</span>${c.oppDesc}</div>
              <div class="mote-charm-same"><span class="mote-tag">同性</span>${c.sameDesc}</div>
            </div>
          `).join("")}
        </div>
      </div>
      <div class="mote-fans">
        <h4 class="expert-only">どんな人からモテるか（ファン層分析）</h4>
        <h4 class="simple-only">どんな人から好かれるか</h4>
        <div class="mote-fans-grid">
          <div class="mote-fans-col mote-fans-opp">
            <h5>異性から</h5>
            <div class="mote-fan-tags">
              ${mote.oppFans.slice(0, 3).map(t => `<span class="mote-fan-tag mote-fan-opp">${t}</span>`).join("")}
            </div>
            ${mote.gogyoFans.opp.length ? `<div class="mote-fans-gogyo"><b class="expert-only">内面の偏りが惹きつける異性</b><b class="simple-only">性格の偏りが惹きつける異性</b>${mote.gogyoFans.opp.map(t => `<p>${t}</p>`).join("")}</div>` : ''}
          </div>
          <div class="mote-fans-col mote-fans-same">
            <h5>同性から</h5>
            <div class="mote-fan-tags">
              ${mote.sameFans.slice(0, 3).map(t => `<span class="mote-fan-tag mote-fan-same">${t}</span>`).join("")}
            </div>
            ${mote.gogyoFans.same.length ? `<div class="mote-fans-gogyo"><b class="expert-only">内面の偏りが惹きつける同性</b><b class="simple-only">性格の偏りが惹きつける同性</b>${mote.gogyoFans.same.map(t => `<p>${t}</p>`).join("")}</div>` : ''}
          </div>
        </div>
      </div>
      <div class="mote-factors expert-only">
        <div class="mote-factors-col">
          <h4>異性から好かれる要因</h4>
          <ul>${mote.oppFactors.length ? mote.oppFactors.map(f => `<li>${f}</li>`).join("") : "<li>特に目立つ要因は見つかりませんでした</li>"}</ul>
        </div>
        <div class="mote-factors-col">
          <h4>同性から好かれる要因</h4>
          <ul>${mote.sameFactors.length ? mote.sameFactors.map(f => `<li>${f}</li>`).join("") : "<li>特に目立つ要因は見つかりませんでした</li>"}</ul>
        </div>
      </div>
    </div>
    <div class="section-group-header expert-only">運気の波と人生の流れ<span class="sg-sub">大運・年運・ターニングポイント・健康・注意点</span></div>
    <div class="result-card expert-only">
      <h3>大運（10年周期の運気）</h3>
      <p class="note mb-8">${taiun.forward ? "順行" : "逆行"} / 立運${taiun.startAge}歳</p>
      <div class="taiun-flow">
        ${taiun.periods.map((p) => {
          const isCurrent = currentAge >= p.age && currentAge <= p.ageTo;
          const mainStar = getMainStar(day.stem, p.stem);
          const topoResults = analyzeBranchTopology(p.branch, pillars, p.stem);
          const topoTags = topoResults.map((r) => `<span class="topo-mini-tag${r.group === '合法' ? ' tag-go' : ' tag-san'}">${r.name}</span>`).join("");
          const topoDesc = topologyBriefDescription(topoResults);
          const isTenchu = isTenchusatsuYear(p.branch, tenchusatsu);
          return `<div class="taiun-item${isCurrent ? " current" : ""}">
            <span class="age">${p.age}〜${p.ageTo}歳</span>
            <span class="pillar">${p.stem}${p.branch}</span>
            <span class="star-label">${mainStar}</span>
            ${isTenchu ? '<span class="tenchu-badge">天中殺</span>' : ''}
            ${topoTags ? `<div class="taiun-topo-tags">${topoTags}</div>` : ''}
            ${topoDesc ? `<div class="taiun-topo-desc">${topoDesc}</div>` : ''}
          </div>`;
        }).join("")}
      </div>
    </div>
    <div class="result-card expert-only">
      <h3>人体星図から見る人生の流れ</h3>
      ${(() => {
        const positions = [
          { label: "左肩［第三従星］", stage: "幼年期", energy: energy[0], key: "childhood" },
          { label: "左足［第二従星］", stage: "中年期", energy: energy[1], key: "middleAge" },
          { label: "右足［第一従星］", stage: "晩年期", energy: energy[2], key: "lateLife" }
        ];
        return positions.map((pos) => {
          const interp = energyLifeInterpretation[pos.energy.name];
          const text = interp ? interp[pos.key] : "";
          return `
            <div class="info-box is-blue">
              <div class="flex-row">
                <span class="note-text-sm">${pos.label}</span>
                <span class="energy-name">${pos.energy.name}</span>
                <span class="mini-badge is-blue">${pos.stage}</span>
              </div>
              <p class="info-text is-compact">${text}</p>
            </div>
          `;
        }).join("");
      })()}
    </div>
    <div class="result-card expert-only">
      <h3>人生のターニングポイント</h3>
      <p class="note mb-14">大運の切り替わり・天中殺・年運の位相法（律音・大半会・納音・天剋地冲・三合会局など）を総合し、人生の中で特に大きな変化が起こりやすい年をピンポイントで最大3つ表示します。具体的な例とともに解説します。</p>
      ${(() => {
        if (turningPoints.length === 0) {
          return '<p class="note">特筆すべきターニングポイントは検出されませんでした。</p>';
        }
        const typeLabel = (t) => {
          if (t === "大運切り替わり") return "運気の切り替わり";
          if (t === "天中殺開始") return "天中殺の開始";
          if (t === "天中殺終了") return "天中殺の終了（明け）";
          if (t === "運気の転換") return "運気の転換";
          if (t === "運気の好転") return "運気の好転";
          if (t === "60年周期の大転換") return "60年周期の大転換";
          if (t === "律音") return "律音（分岐点）";
          if (t === "大半会") return "大半会（飛躍）";
          if (t === "納音") return "納音（統合）";
          if (t === "天剋地冲") return "天剋地冲（大変化）";
          if (t === "三合会局") return "三合会局（大成）";
          if (t === "方三位") return "方三位（専門性）";
          return t;
        };
        const typeColor = (t) => {
          if (t === "天中殺開始") return "#c05050";
          if (t === "天中殺終了") return "#70d0a0";
          if (t === "運気の好転") return "#70d0a0";
          if (t === "運気の転換") return "#c0a050";
          if (t === "60年周期の大転換") return "#e06060";
          if (t === "天剋地冲") return "#e06060";
          if (t === "律音") return "#c0a050";
          if (t === "大半会") return "#70a0e0";
          if (t === "三合会局") return "#70a0e0";
          if (t === "納音") return "#a080d0";
          if (t === "方三位") return "#80c0a0";
          return "#d4a843";
        };
        return turningPoints.map((tp) => `
          <div class="turning-point${tp.isTenchu ? " tenchu" : ""}">
            <div class="flex-row mb-6">
              <b class="tp-age" style="color:${typeColor(tp.type)}">${tp.age}歳</b>
              <span class="note-text-sm">（${tp.year}年）</span>
              <span class="tp-type-tag" style="--tp-tag-bg:${typeColor(tp.type)}22;--tp-tag-color:${typeColor(tp.type)}">${typeLabel(tp.type)}</span>
              ${tp.star ? `<span class="tp-type-tag" style="--tp-tag-bg:#88888822;--tp-tag-color:#aaa">${tp.star}</span>` : ""}
              ${tp.isTenchu ? '<span class="tp-type-tag tenchu">天中殺</span>' : ""}
            </div>
            <ul class="tp-list">
              ${tp.events.map((e) => `<li>${e}</li>`).join("")}
            </ul>
          </div>
        `).join("");
      })()}
    </div>
    <div class="result-card expert-only">
      <h3>年運（1年毎の運勢）</h3>
      <div class="nenun-list">
        ${(() => {
          const thisYear = 2026;
          let html = '';
          for (let y = thisYear - 2; y <= thisYear + 8; y++) {
            const yp = getYearPillarForYear(y);
            const star = getMainStar(day.stem, yp.stem);
            const eStar = getEnergyStar(day.stem, yp.branch);
            const isTenchu = isTenchusatsuYear(yp.branch, tenchusatsu);
            const isCurrent = y === thisYear;
            const comment = nenunComments[star][isTenchu ? 1 : 0];
            const age = y - date.getFullYear();
            const topoResults = analyzeBranchTopology(yp.branch, pillars, yp.stem);
            const topoTags = topoResults.map((r) => `<span class="topo-mini-tag${r.group === '合法' ? ' tag-go' : ' tag-san'}">${r.name}</span>`).join("");
            html += `<div class="nenun-row${isCurrent ? ' current' : ''}${isTenchu ? ' tenchu' : ''}">
              <div class="nenun-year">
                <span class="yr">${y}年</span>
                <span class="yr-age">${age}歳</span>
              </div>
              <div class="nenun-pillar">${yp.stem}${yp.branch}</div>
              <div class="nenun-stars">
                <span class="star-label">${star}</span>
                <span class="energy-label">${eStar.name} ${eStar.score}点</span>
                ${isTenchu ? '<span class="tenchu-badge">天中殺</span>' : ''}
              </div>
              <div class="nenun-comment">${comment}</div>
              ${topoTags ? `<div class="nenun-topo-tags">${topoTags}</div>` : ''}
            </div>`;
          }
          return html;
        })()}
      </div>
    </div>
    <div class="result-card health-card" id="sec-health">
      <h3 class="expert-only">病気リスク分析</h3>
      <h3 class="simple-only">健康の傾向</h3>
      <div class="health-constitution">
        <h4 class="expert-only">日干${day.stem}（${healthRisk.dayElement}）の体質</h4>
        <h4 class="simple-only">あなたの体質</h4>
        <p>${healthRisk.constitution}</p>
      </div>
      <div class="health-natal">
        <h4 class="expert-only">宿命のバランスと体質的弱点</h4>
        <h4 class="simple-only">体質的な弱点</h4>
        ${(() => {
          if (guardian.isBalanced) {
            return '<p class="expert-only note">バランスが均等に配置されており、特定の臓器への偏りリスクは低いバランスの良い命式です。</p><p class="simple-only note">バランスが良く、特定の臓器への偏りリスクは低いタイプです。</p>';
          }
          let html = '';
          if (healthRisk.natalExcess.length > 0) {
            html += `<div class="health-excess"><b class="expert-only">過剰な性質</b><b class="simple-only">強すぎる傾向</b>${healthRisk.natalExcess.map(e => `<span class="health-el-tag health-el-excess">${e.element}：${e.organs} → ${e.risk}</span>`).join("")}</div>`;
          }
          if (healthRisk.natalWeakness.length > 0) {
            html += `<div class="health-deficiency"><b class="expert-only">不足な性質</b><b class="simple-only">弱い傾向</b>${healthRisk.natalWeakness.map(e => `<span class="health-el-tag health-el-deficiency">${e.element}：${e.organs} → ${e.risk}</span>`).join("")}</div>`;
          }
          return html;
        })()}
      </div>
      <div class="health-major-diseases">
        <h4 class="expert-only">大病リスクがある年と内容</h4>
        <h4 class="simple-only">特に気をつけたい年</h4>
        <p class="expert-only note-text-sm mb-12">高危険レベル（リスクスコア50点以上）の年について、命式のバランス偏りと年運・大運の相互作用から想定される重大な疾患リスクを表示します。該当年は必ず定期健康診断を受け、該当臓器の検査を早めに行ってください。</p>
        <p class="simple-only note mb-12">健康リスクが高まる年について表示します。該当年は必ず定期健康診断を受け、該当する検査を早めに行ってください。</p>
        ${(() => {
          const major = healthRisk.majorDiseaseRisks || [];
          if (major.length === 0) {
            return '<p class="expert-only note">現時点で大病リスクが高まる年は検出されませんでした。バランスと年運の関係から見て、比較的安定しています。ただし年齢とともに定期健診は必須です。</p><p class="simple-only note">今のところ、特に大きな健康リスクが高まる年は見つかりませんでした。比較的安定していますが、年齢とともに定期健診は必須です。</p>';
          }
          const levelClass = { "高危険": "health-risk-high" };
          const topRisk = major[0];
          const topDiseaseName = topRisk.majorDiseases.length > 0
            ? topRisk.majorDiseases[0].diseases.split("・")[0]
            : "特定の疾患";
          return `<div class="simple-only info-box is-red mb-12">
            <div class="alert-lead">
              <b class="text-red">最も注意が必要なのは${topRisk.year}年（${topRisk.age}歳）の「${topDiseaseName}」</b>です。
            </div>
            <div class="note-text mt-6">
              この年は健康リスクスコア${topRisk.riskScore}点で、特に${topDiseaseName}の検査・予防を早めに行うことをおすすめします。
            </div>
          </div>
          <div class="health-risk-list expert-only">
            ${major.map(r => `
              <div class="health-risk-item ${levelClass[r.level] || 'health-risk-high'}">
                <div class="health-risk-head">
                  <span class="health-risk-year">${r.year}年（${r.age}歳）</span>
                  <span class="health-risk-pillar expert-only">${r.pillar}</span>
                  <span class="health-risk-level expert-only">${r.level}</span>
                  <span class="health-risk-level simple-only">${r.level === "高危険" ? "要注意" : r.level === "軽度注意" ? "少し注意" : r.level}</span>
                  ${r.isTenchu ? '<span class="tenchu-badge expert-only">天中殺</span>' : ''}
                  <span class="health-risk-score">${r.riskScore}点</span>
                </div>
                <div class="health-risk-bar"><i style="--health-risk-width:${r.riskScore}%"></i></div>
                <div class="major-disease-list">
                  ${r.majorDiseases.map(d => `
                    <div class="major-disease-item">
                      <span class="major-disease-element expert-only">${d.element}</span>
                      <span class="major-disease-type">${d.type}</span>
                      <span class="major-disease-names">${d.diseases}</span>
                    </div>
                  `).join("")}
                </div>
                <ul class="health-risk-factors expert-only">
                  ${r.factors.map(f => `<li>${f}</li>`).join("")}
                </ul>
              </div>
            `).join("")}
          </div>`;
        })()}
      </div>
      ${(() => {
        const sp = healthRisk.statisticalProfile;
        if (!sp || (sp.riskFactors.length === 0 && sp.protectiveFactors.length === 0)) return '';
        let html = '<div class="info-box is-steel mt-16">';
        html += '<h4 class="expert-only fs-14 text-steel mb-8">統計的知見に基づく疾患リスクプロファイル</h4>';
        html += '<h4 class="simple-only fs-15 text-steel mb-8">データから見る健康リスク</h4>';
        html += `<p class="expert-only note-text-sm mb-10">${sp.studyNote}</p>`;
        if (sp.riskFactors.length > 0) {
          html += '<div class="info-section"><b class="expert-only info-label is-red-strong">リスク亢進因子</b><b class="simple-only info-label is-red-strong fs-14">⚠ 注意が必要な傾向</b>';
          html += sp.riskFactors.map(f => {
            const diseaseMatch = f.note.match(/(.+?)でOR=/);
            const diseaseName = diseaseMatch ? diseaseMatch[1] : f.note;
            return `<div class="expert-only note-text-sm risk-factor"><b>${f.star}</b>: ${f.note} <span class="text-muted">(OR=${f.OR}, p=${f.p})</span></div>`
              + `<div class="simple-only risk-factor-simple">🔴 <b>${f.star}</b>の人は<b class="text-red">${diseaseName}</b>のリスクが高くなりやすい傾向があります。定期的な健康診断と、該当する検査を早めに受けることをおすすめします。</div>`;
          }).join("");
          html += '</div>';
        }
        if (sp.protectiveFactors.length > 0) {
          html += '<div class="info-section"><b class="expert-only info-label is-seagreen">保護因子</b><b class="simple-only info-label is-seagreen fs-14">✓ 守られている傾向</b>';
          html += sp.protectiveFactors.map(f => {
            const diseaseMatch = f.note.match(/(.+?)でOR=/);
            const diseaseName = diseaseMatch ? diseaseMatch[1] : f.note;
            return `<div class="expert-only note-text-sm risk-factor is-protect"><b>${f.star}</b>: ${f.note} <span class="text-muted">(OR=${f.OR}, p=${f.p})</span></div>`
              + `<div class="simple-only risk-factor-simple is-protect">🟢 <b>${f.star}</b>の人は<b class="text-seagreen">${diseaseName}</b>のリスクが低い傾向があります。現在の生活リズムを維持することが大切です。</div>`;
          }).join("");
          html += '</div>';
        }
        if (sp.diseaseSpecificRisks.length > 0) {
          html += '<div class="info-section"><b class="expert-only info-label is-steel">病気カテゴリ別リスク</b><b class="simple-only info-label is-steel fs-14">🏥 特に注意したい病気</b>';
          html += '<div class="flex-wrap-gap">';
          html += sp.diseaseSpecificRisks.map(d => `<span class="expert-only tag-pill is-red is-sm">${d.disease} <span class="text-muted">OR=${d.OR}</span></span>`).join("");
          html += sp.diseaseSpecificRisks.map(d => `<span class="simple-only tag-pill is-red is-lg">${d.disease}</span>`).join("");
          html += '</div></div>';
        }
        html += `<p class="simple-only note-text mt-10">※これは統計データからの参考情報です。必ず定期健康診断を受けて、自分の健康状態を確認してくださいね。</p>`;
        html += '</div>';
        return html;
      })()}
    </div>
    <div class="result-card reading expert-only">
      <h3>六親法（家系図・縁の深さ）</h3>
      <p class="note is-small mb-14">六親法とは、日干（自分）を中心に家族の干を算出し、宿命の陰占内にその干が存在するかで縁の深さを判定する技法です。<br>縦線（親→子）は「相生」関係、横線（結婚）は「干合」関係で結びます。</p>
      ${(() => {
        const sp = calcSixParents(day.stem, gender);
        const rel = getSixParentsRelation(sp, pillars, zoukan, tenchusatsu);
        const depthColor = (d) => d === "縁薄" ? "#c05050" : d === "縁あり" ? "#a09060" : d.includes("偏り") ? "#e0a040" : "#70d0a0";
        const depthComment = (d) => d === "縁薄" ? "陰占内に見つからず、縁が薄いか関わりが少ない傾向" : d === "縁あり" ? "陰占内に1つ見つかり、一定の縁がある" : d.includes("偏り") ? "3つ以上あり、縁は深いが偏り注意" : "2つ以上あり、縁が深い";
        const renderRow = (key, comment) => {
          const r = rel[key];
          const posText = r.positions.length > 0 ? r.positions.join("・") : `定位置（${r.defaultPosition}）を参照`;
          return `
            <div class="six-parents-row">
              <div class="six-parents-label"><b>${r.label}</b><small class="six-parents-comment">${comment}</small></div>
              <div class="six-parents-stem">${r.stem}<small>${r.star}</small></div>
              <div class="six-parents-depth" style="color:${depthColor(r.depth)}">${r.depth}<small class="six-parents-depth-comment">${depthComment(r.depth)}</small></div>
              <div class="six-parents-positions">${posText}</div>
            </div>
          `;
        };
        return `
          <div class="six-parents-tree">
            <div class="six-parents-gen six-parents-gen-parents">
              <h4>先祖の代（親世代）</h4>
              <p class="six-parents-gen-desc">日干を生じる性質の干が母親。母親の干合相手が父親。</p>
              ${renderRow("mother", "日干を生じる干（相生関係）。陰陽が異なる干が正母（玉堂星）。")}
              ${renderRow("motherAlt", "日干を生じる干で陰陽が同じ干が偏母（龍高星）。正母不在時の代行。")}
              ${renderRow("father", "母親の干合相手（相剋＋異性）。正父（牽牛星 or 司禄星）。")}
              ${renderRow("fatherAlt", "母親の干合相手の陰陽逆。偏父・恋人（車騎星 or 禄存星）。")}
            </div>
            <div class="six-parents-gen six-parents-gen-self">
              <h4>自分の代（兄弟・自分・配偶者）</h4>
              <p class="six-parents-gen-desc">日干と同じ性質が兄弟姉妹。日干と干合する干が結婚相手。</p>
              ${renderRow("brother", "日干と同じ性質・同じ陰陽の干（比和関係）。同性の兄弟姉妹（貫索星）。")}
              ${renderRow("sister", "日干と同じ性質・逆の陰陽の干。異性の兄弟姉妹（石門星）。")}
              <div class="six-parents-row six-parents-self">
                <div class="six-parents-label"><b>自分（日干）</b><small class="six-parents-comment">家系図の中心。全ての関係がここから派生する。</small></div>
                <div class="six-parents-stem">${day.stem}<small>${sp.dayEl}・${sp.dayIsYang ? "陽" : "陰"}</small></div>
                <div class="six-parents-depth">―</div>
                <div class="six-parents-positions">日干（中心）</div>
              </div>
              ${renderRow("spouse", "日干と干合する干（相剋＋異性）。正配偶・結婚相手（牽牛星 or 司禄星）。")}
              ${renderRow("spouseAlt", "日干の干合相手の陰陽逆。偏配偶・恋人（車騎星 or 禄存星）。")}
            </div>
            <div class="six-parents-gen six-parents-gen-children">
              <h4>後世の代（子供世代）</h4>
              <p class="six-parents-gen-desc">日干（女性）または妻（男性）が生じる干が子供。同じ陰陽が女児、逆が男児。</p>
              ${renderRow("son", gender === "male" ? "妻（干合相手）が生じる干で、妻と逆の陰陽。男児（調舒星）。" : "自分が生じる干で、自分と逆の陰陽。男児（調舒星）。")}
              ${renderRow("daughter", gender === "male" ? "妻（干合相手）が生じる干で、妻と同じ陰陽。女児（鳳閣星）。" : "自分が生じる干で、自分と同じ陰陽。女児（鳳閣星）。")}
            </div>
          </div>
          <div class="six-parents-legend">
            <div class="six-parents-legend-item"><span class="six-parents-legend-color" style="background:#70d0a0"></span><b>縁濃</b>：陰占内に2つ以上あり、関係が深い</div>
            <div class="six-parents-legend-item"><span class="six-parents-legend-color" style="background:#e0a040"></span><b>縁濃（偏り注意）</b>：3つ以上で偏りあり、依存やトラブルに注意</div>
            <div class="six-parents-legend-item"><span class="six-parents-legend-color" style="background:#a09060"></span><b>縁あり</b>：1つ見つかり、一定の縁がある</div>
            <div class="six-parents-legend-item"><span class="six-parents-legend-color" style="background:#c05050"></span><b>縁薄</b>：陰占内に見つからず、縁が薄いか関わりが少ない</div>
          </div>
          <div class="six-parents-notes">
            <div class="six-parents-note-item"><b>天中殺の影響</b>：天中殺の柱にある干は「頼りにならない・距離を取った方が成長する」と解釈します。例えば生年天中殺なら年柱の干が無効、生月天中殺なら月柱の干が無効です。</div>
            <div class="six-parents-note-item"><b>定位置とは</b>：陰占内に理想の干が見つからない場合の最終参照位置。母親→月支蔵干、父親→月干、配偶者→日支蔵干、子供→月干。</div>
            <div class="six-parents-note-item"><b>干合とは</b>：五つのペア（甲↔己・乙↔庚・丙↔辛・丁↔壬・戊↔癸）で、異性の相剋関係。結婚や強い引き寄せを意味します。</div>
            <div class="six-parents-note-item"><b>相生とは</b>：親→子の関係（水生木・木生火・火生土・土生金・金生水）。母親と子供の縦線繋がりを表します。</div>
          </div>
        `;
      })()}
    </div>
  `;
  saveToHistory({
    name,
    lastName,
    firstName,
    birthdate: birthdateDisplay,
    birthYear,
    birthMonth,
    birthDay,
    gender,
    dayStem: day.stem,
    dayBranch: day.branch,
    centerStar: mainStars.center,
    northStar: mainStars.north,
    southStar: mainStars.south,
    eastStar: mainStars.east,
    westStar: mainStars.west,
    dayEnergy: energy[2] ? energy[2].name : "",
    affairScore,
    marriageScore,
    workScore: workEx.score,
    oppositeMoteScore: mote.oppositeScore,
    sameMoteScore: mote.sameScore
  });
  refreshHistoryUI();
  result.scrollIntoView({ behavior: "smooth", block: "start" });

  const viewToggle = document.querySelector("#viewModeToggle");
  if (viewToggle) {
    viewToggle.checked = !document.body.classList.contains("simple-mode");
    viewToggle.addEventListener("change", () => {
      if (viewToggle.checked) {
        document.body.classList.remove("simple-mode");
      } else {
        document.body.classList.add("simple-mode");
      }
    });
  }
  console.log("[render] completed. simple-mode:", document.body.classList.contains("simple-mode"), "toggle checked:", viewToggle ? viewToggle.checked : "no toggle");
}

document.body.classList.add("simple-mode");
console.log("[app.js v20261208a] loaded. simple-mode:", document.body.classList.contains("simple-mode"));
if (typeof navigator !== "undefined" && "serviceWorker" in navigator && typeof location !== "undefined" && location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
document.querySelector("#fortuneForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const y = document.querySelector("#birthYear").value;
  const mo = document.querySelector("#birthMonth").value;
  const d = document.querySelector("#birthDay").value;
  const overlay = document.querySelector("#loadingOverlay");
  if (!y || !mo || !d || !overlay) { render(e); return; }
  overlay.classList.remove("hidden");
  setTimeout(() => {
    try { render(e); } finally { overlay.classList.add("hidden"); }
  }, 1500);
});
document.querySelector("#compatForm").addEventListener("submit", renderCompat);
const compatDirectForm = document.querySelector("#compatDirectForm");
if (compatDirectForm) compatDirectForm.addEventListener("submit", renderCompatDirect);
const rankingBtn = document.querySelector("#rankingBtn");
if (rankingBtn) rankingBtn.addEventListener("click", renderRanking);
const compatTabHistory = document.querySelector("#compatTabHistory");
const compatTabDirect = document.querySelector("#compatTabDirect");
if (compatTabHistory && compatTabDirect) {
  compatTabHistory.addEventListener("click", () => {
    compatTabHistory.classList.add("is-active");
    compatTabDirect.classList.remove("is-active");
    document.querySelector("#compatForm").classList.remove("hidden");
    compatDirectForm.classList.add("hidden");
  });
  compatTabDirect.addEventListener("click", () => {
    compatTabDirect.classList.add("is-active");
    compatTabHistory.classList.remove("is-active");
    document.querySelector("#compatForm").classList.add("hidden");
    compatDirectForm.classList.remove("hidden");
  });
}
document.querySelector("#clearHistory").addEventListener("click", clearAllHistory);
const themeToggleBtn = document.querySelector("#themeToggle");
if (themeToggleBtn) {
  const applyThemeIcon = () => { themeToggleBtn.textContent = document.body.classList.contains("light-mode") ? "🌙" : "☀️"; };
  if (localStorage.getItem("theme") === "light") document.body.classList.add("light-mode");
  applyThemeIcon();
  themeToggleBtn.addEventListener("click", () => {
    document.body.classList.toggle("light-mode");
    localStorage.setItem("theme", document.body.classList.contains("light-mode") ? "light" : "dark");
    applyThemeIcon();
  });
}
const backToTopBtn = document.querySelector("#backToTop");
if (backToTopBtn) {
  window.addEventListener("scroll", () => {
    backToTopBtn.classList.toggle("hidden", window.scrollY < 600);
  });
  backToTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}
document.querySelector("#historyList").addEventListener("click", (e) => {
  if (e.target.classList.contains("history-del")) {
    e.stopPropagation();
    deleteHistoryItem(Number(e.target.dataset.idx));
    return;
  }
  const item = e.target.closest(".history-item");
  if (item) {
    const idx = Number(item.dataset.idx);
    replayHistory(idx);
  }
});
refreshHistoryUI();
