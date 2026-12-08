// 鑑定記録(localStorage)・相性占い・人生年表
// このファイルは app.js から分割。読み込み順序は index.html / sw.js / バッチスクリプトを参照。
// === 記録 (localStorage) ===
const STORAGE_KEY = "sanmei_history";

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
}

function saveToHistory(entry) {
  const history = loadHistory();
  const exists = history.findIndex((h) => h.birthdate === entry.birthdate && h.name === entry.name);
  if (exists >= 0) history[exists] = entry; else history.push(entry);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}

function clearAllHistory() {
  localStorage.removeItem(STORAGE_KEY);
  refreshHistoryUI();
}

function refreshHistoryUI() {
  const history = loadHistory();
  const list = document.querySelector("#historyList");
  const personA = document.querySelector("#personA");
  const personB = document.querySelector("#personB");
  if (!list) return;
  if (history.length === 0) {
    list.innerHTML = '<p class="note">まだ鑑定記録がありません。</p>';
  } else {
    list.innerHTML = history.map((h, i) => {
      const affair = h.affairScore != null ? h.affairScore : null;
      const marriage = h.marriageScore != null ? h.marriageScore : null;
      const work = h.workScore != null ? h.workScore : null;
      const oppMote = h.oppositeMoteScore != null ? h.oppositeMoteScore : null;
      const sameMote = h.sameMoteScore != null ? h.sameMoteScore : null;
      const affairColor = affair != null ? (affair >= 80 ? "#ff5050" : affair >= 65 ? "#f0a040" : affair >= 45 ? "#e0c060" : affair >= 25 ? "#80d080" : "#60c0e0") : null;
      const marriageColor = marriage != null ? (marriage >= 80 ? "#60c0e0" : marriage >= 65 ? "#80d080" : marriage >= 45 ? "#e0c060" : marriage >= 30 ? "#f0a040" : "#ff5050") : null;
      const workColor = work != null ? (work >= 80 ? "#f0e080" : work >= 65 ? "#e0c060" : work >= 45 ? "#c0a050" : work >= 25 ? "#a09060" : "#c07060") : null;
      const moteColor = (s) => s != null ? (s >= 80 ? "#ff80c0" : s >= 65 ? "#e070a0" : s >= 45 ? "#c06080" : s >= 25 ? "#a05060" : "#804060") : null;
      const toBadge = (val, color, label) => val != null
        ? `<span class="score-badge" style="--badge-bg:${color}22;--badge-color:${color}">${label}${val}</span>`
        : "";
      const scoreTags = [
        toBadge(work, workColor, "仕事"),
        toBadge(oppMote, moteColor(oppMote), "異性モテ"),
        toBadge(sameMote, moteColor(sameMote), "同性モテ"),
        toBadge(affair, affairColor, "浮気"),
        toBadge(marriage, marriageColor, "結婚")
      ].filter(Boolean).join(" ");
      return `<div class="history-item" data-idx="${i}"><span class="history-name">${h.name}</span><span class="history-info">${h.birthdate} / ${h.dayStem}${h.dayBranch} / ${h.centerStar}</span>${scoreTags ? `<span class="history-tags">${scoreTags}</span>` : ""}<button class="history-del" data-idx="${i}">&times;</button></div>`;
    }).join("");
  }
  const opts = history.map((h, i) => `<option value="${i}">${h.name}（${h.birthdate}）</option>`).join("");
  personA.innerHTML = '<option value="">-- 記録から選択 --</option>' + opts;
  personB.innerHTML = '<option value="">-- 記録から選択 --</option>' + opts;
  const personADirect = document.querySelector("#personADirect");
  if (personADirect) personADirect.innerHTML = '<option value="">-- 記録から選択 --</option>' + opts;
  const rankingBase = document.querySelector("#rankingBase");
  if (rankingBase) rankingBase.innerHTML = '<option value="">-- あなたを選択 --</option>' + opts;
}

function deleteHistoryItem(idx) {
  const history = loadHistory();
  history.splice(idx, 1);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  refreshHistoryUI();
}

function replayHistory(idx) {
  const history = loadHistory();
  const h = history[idx];
  if (!h) return;
  const lastNameInput = document.querySelector("#lastName");
  const firstNameInput = document.querySelector("#firstName");
  const birthYearInput = document.querySelector("#birthYear");
  const birthMonthInput = document.querySelector("#birthMonth");
  const birthDayInput = document.querySelector("#birthDay");
  const genderSelect = document.querySelector("#gender");
  if (h.lastName) lastNameInput.value = h.lastName;
  if (h.firstName) firstNameInput.value = h.firstName;
  if (h.birthYear) {
    birthYearInput.value = h.birthYear;
    birthMonthInput.value = h.birthMonth;
    birthDayInput.value = h.birthDay;
  } else {
    const parts = h.birthdate.split("-");
    if (parts.length === 3) {
      birthYearInput.value = parts[0];
      birthMonthInput.value = parseInt(parts[1], 10);
      birthDayInput.value = parseInt(parts[2], 10);
    }
  }
  if (h.gender) genderSelect.value = h.gender;
  render();
}

// === 職場・親子の相性追加 ===

// 星ごとの職場での役割傾向
const starWorkRole = {
  "貫索星": "専門・独立系", "石門星": "調整・仲介系", "鳳閣星": "企画・ムード系",
  "調舒星": "感覚・専門系", "禄存星": "サポート・奉仕系", "司禄星": "管理・堅実系",
  "車騎星": "行動・開拓系", "牽牛星": "管理・名誉系", "龍高星": "企画・変革系", "玉堂星": "知識・教育系"
};

// 職場相性の星ペアボーナス
const workStarBonus = {
  "貫索星": { "石門星": 10, "玉堂星": 8, "禄存星": 6, "牽牛星": 7, "司禄星": 5, "貫索星": -5, "車騎星": 2, "鳳閣星": 3, "調舒星": 4, "龍高星": 0 },
  "石門星": { "貫索星": 10, "車騎星": 8, "鳳閣星": 7, "玉堂星": 6, "石門星": -3, "禄存星": 8, "司禄星": 7, "牽牛星": 8, "龍高星": 5, "調舒星": 4 },
  "鳳閣星": { "石門星": 7, "調舒星": 8, "龍高星": 7, "禄存星": 6, "鳳閣星": -4, "車騎星": 6, "玉堂星": 5, "貫索星": 3, "司禄星": 2, "牽牛星": 3 },
  "調舒星": { "鳳閣星": 8, "玉堂星": 7, "龍高星": 6, "貫索星": 4, "調舒星": -6, "石門星": 4, "禄存星": 5, "司禄星": 2, "車騎星": 2, "牽牛星": 3 },
  "禄存星": { "石門星": 8, "玉堂星": 7, "司禄星": 8, "牽牛星": 7, "禄存星": -2, "貫索星": 6, "鳳閣星": 6, "調舒星": 5, "車騎星": 4, "龍高星": 3 },
  "司禄星": { "禄存星": 8, "牽牛星": 8, "玉堂星": 6, "石門星": 7, "司禄星": -4, "貫索星": 5, "鳳閣星": 2, "調舒星": 2, "車騎星": 2, "龍高星": 0 },
  "車騎星": { "石門星": 8, "牽牛星": 8, "貫索星": 2, "鳳閣星": 6, "車騎星": -6, "禄存星": 4, "司禄星": 2, "玉堂星": 3, "龍高星": 5, "調舒星": 2 },
  "牽牛星": { "司禄星": 8, "禄存星": 7, "玉堂星": 7, "石門星": 8, "車騎星": 8, "牽牛星": -4, "貫索星": 6, "鳳閣星": 3, "調舒星": 3, "龍高星": 2 },
  "龍高星": { "鳳閣星": 7, "調舒星": 6, "玉堂星": 8, "石門星": 5, "車騎星": 5, "龍高星": -6, "貫索星": 0, "禄存星": 3, "司禄星": 0, "牽牛星": 2 },
  "玉堂星": { "龍高星": 8, "貫索星": 8, "禄存星": 7, "石門星": 6, "司禄星": 6, "牽牛星": 7, "調舒星": 7, "玉堂星": -4, "鳳閣星": 5, "車騎星": 3 }
};

const workRelationAdvice = {
  "相生": "上司と部下、または先輩と後輩として相性抜群。育てる・育てられる関係が自然に成立する。",
  "比和": "似た働き方をするため協力しやすいが、役割が被ると競争になる。担当を明確に分けること。",
  "相剋": "意見対立が起きやすい。ただし衝突から新しいアイデアが生まれることも。議論のルールを決めること。",
  "反剋": "一方がもう一方にストレスを与えやすい。物理的な距離を置くか、関わりを最小限にするのが無難。"
};

function calcWorkCompatibility(a, b) {
  const elA = elements[stems.indexOf(a.dayStem)];
  const elB = elements[stems.indexOf(b.dayStem)];
  const relation = gogyoRelation[elA][elB];
  const centerA = a.centerStar || "";
  const centerB = b.centerStar || "";

  let score = 50;
  const factors = [];

  if (relation === "相生") { score += 25; factors.push("五行相生+25"); }
  else if (relation === "比和") { score += 12; factors.push("五行比和+12"); }
  else if (relation === "相剋") { score -= 15; factors.push("五行相剋-15"); }
  else if (relation === "反剋") { score -= 20; factors.push("五行反剋-20"); }

  const starPt = workStarBonus[centerA] && workStarBonus[centerA][centerB] !== undefined ? workStarBonus[centerA][centerB] : 0;
  score += starPt;
  if (starPt) factors.push(`主星(${centerA}×${centerB})${starPt > 0 ? "+" : ""}${starPt}`);

  const yinYangA = stems.indexOf(a.dayStem) % 2 === 0 ? "陽" : "陰";
  const yinYangB = stems.indexOf(b.dayStem) % 2 === 0 ? "陽" : "陰";
  if (yinYangA !== yinYangB) { score += 8; factors.push("陰陽補完+8"); }
  else { score -= 4; factors.push("同陰陽-4"); }

  score = Math.max(5, Math.min(98, Math.round(score)));

  const roleA = starWorkRole[centerA] || "";
  const roleB = starWorkRole[centerB] || "";
  const advice = workRelationAdvice[relation] || "";

  return { score, relation, factors, roleA, roleB, centerA, centerB, advice };
}

// 親子相性の星ペアボーナス
const parentChildStarBonus = {
  "貫索星": { "石門星": 12, "禄存星": 10, "玉堂星": 8, "鳳閣星": 5, "貫索星": 3, "調舒星": 4, "司禄星": 7, "車騎星": 2, "牽牛星": 6, "龍高星": 1 },
  "石門星": { "貫索星": 10, "鳳閣星": 10, "禄存星": 8, "石門星": 5, "玉堂星": 7, "車騎星": 6, "牽牛星": 7, "龍高星": 6, "調舒星": 4, "司禄星": 6 },
  "鳳閣星": { "石門星": 10, "調舒星": 8, "龍高星": 7, "禄存星": 7, "鳳閣星": 4, "玉堂星": 5, "貫索星": 3, "司禄星": 3, "車騎星": 5, "牽牛星": 3 },
  "調舒星": { "鳳閣星": 8, "玉堂星": 7, "龍高星": 8, "貫索星": 4, "調舒星": 2, "石門星": 4, "禄存星": 6, "司禄星": 3, "車騎星": 2, "牽牛星": 3 },
  "禄存星": { "貫索星": 10, "石門星": 8, "司禄星": 8, "玉堂星": 7, "禄存星": 6, "鳳閣星": 7, "調舒星": 6, "牽牛星": 7, "車騎星": 4, "龍高星": 3 },
  "司禄星": { "禄存星": 8, "牽牛星": 8, "玉堂星": 6, "石門星": 6, "司禄星": 5, "貫索星": 7, "鳳閣星": 3, "調舒星": 3, "車騎星": 2, "龍高星": 1 },
  "車騎星": { "石門星": 6, "牽牛星": 7, "貫索星": 2, "鳳閣星": 5, "車騎星": 3, "禄存星": 4, "司禄星": 2, "玉堂星": 3, "龍高星": 5, "調舒星": 2 },
  "牽牛星": { "司禄星": 8, "禄存星": 7, "玉堂星": 7, "石門星": 7, "車騎星": 7, "牽牛星": 4, "貫索星": 6, "鳳閣星": 3, "調舒星": 3, "龍高星": 2 },
  "龍高星": { "鳳閣星": 7, "調舒星": 8, "玉堂星": 8, "石門星": 6, "車騎星": 5, "龍高星": 2, "貫索星": 1, "禄存星": 3, "司禄星": 1, "牽牛星": 2 },
  "玉堂星": { "龍高星": 8, "貫索星": 8, "禄存星": 7, "石門星": 7, "司禄星": 6, "牽牛星": 7, "調舒星": 7, "玉堂星": 4, "鳳閣星": 5, "車騎星": 3 }
};

const parentChildRelationAdvice = {
  "相生": "親が子を育てる自然な関係。親の愛情がスムーズに伝わり、子供は素直に伸びる。",
  "比和": "親子で似た気質。理解しやすいが、同じ欠点も共有する。親の課題が子にも受け継がれやすい。",
  "相剋": "親子の意見が対立しやすい。特に思春期に衝突が増える。相手を変えようとせず認めることが鍵。",
  "反剋": "親の期待が子にプレッシャーとしてのしかかる。放任気味に関わる方がかえって上手くいく関係。"
};

function calcParentChildCompatibility(parent, child) {
  const elP = elements[stems.indexOf(parent.dayStem)];
  const elC = elements[stems.indexOf(child.dayStem)];
  const relation = gogyoRelation[elP][elC];
  const centerP = parent.centerStar || "";
  const centerC = child.centerStar || "";

  let score = 50;
  const factors = [];

  if (relation === "相生") { score += 28; factors.push("五行相生+28"); }
  else if (relation === "比和") { score += 15; factors.push("五行比和+15"); }
  else if (relation === "相剋") { score -= 12; factors.push("五行相剋-12"); }
  else if (relation === "反剋") { score -= 18; factors.push("五行反剋-18"); }

  const starPt = parentChildStarBonus[centerP] && parentChildStarBonus[centerP][centerC] !== undefined ? parentChildStarBonus[centerP][centerC] : 0;
  score += starPt;
  if (starPt) factors.push(`主星(${centerP}×${centerC})${starPt > 0 ? "+" : ""}${starPt}`);

  const yinYangP = stems.indexOf(parent.dayStem) % 2 === 0 ? "陽" : "陰";
  const yinYangC = stems.indexOf(child.dayStem) % 2 === 0 ? "陽" : "陰";
  if (yinYangP !== yinYangC) { score += 10; factors.push("陰陽補完+10"); }
  else { score -= 5; factors.push("同陰陽-5"); }

  score = Math.max(5, Math.min(98, Math.round(score)));

  const advice = parentChildRelationAdvice[relation] || "";

  return { score, relation, factors, centerP, centerC, advice };
}

// === 相性占い ===

const compatTexts = {
  比和: { good: "似た者同士で居心地はいいが、成長は止まる。馴れ合いで互いに甘え合い、結局どちらも変わらないまま関係が停滞しやすいタイプ。", bad: "似た者同士は最初は安心するが、刺激がないと関係が停滞する。欠点まで似ているため、同じ壁にぶつかり二人して止まる。最悪の組み合わせではないが、最善でもない。" },
  相生: { good: "一方がもう一方を育てる関係。ただし与える側が一方的に尽くす構図になりやすく、疲弊して愛情が冷めるリスクがある。受け取る側の感謝がなければ崩壊する。", bad: "与える側が犠牲者意識を持ち始めると一気に崩壊する。『私ばかりやってる』という不満が爆発した時、受け取る側は何が起きたか理解できないほど温度差がある。" },
  相剋: { good: "衝突が絶えないが、その摩擦で互いに削られる。成長するかすれ違うかの選択になる。適度な距離感を保てないと共倒れ。", bad: "衝突が激しい組み合わせ。相手を変えようとすると泥沼。どちらかが折れるか、物理的に距離を置くかしないと破綻する。『愛があれば変われる』は幻想。" },
  反剋: { good: "一方的に鍛えられる関係。我慢が効く間は成長するが、限界を超えると感情が麻痺しやすくなる。", bad: "一方的に削られる関係。耐えているうちはいいが、限界を超えると感情が麻痺し、ある日突然冷める。撤退のタイミングを見極めないと深傷を負う。" }
};

// === 算命学：宿命レベルの縁分析 ===
// 日干支の組み合わせ（律音・天地徳合・干合・支合・対冲・害・刑・破・半会・納音・天剋地冲）と
// 天中殺の縁・配偶者星・配偶者の座を総合判定する
function analyzeFatedBond(a, b) {
  const sa = a.dayStem, ba = a.dayBranch;
  const sb = b.dayStem, bb = b.dayBranch;
  const sameStem = sa === sb;
  const sameBranch = ba === bb;
  const isKangou = kangouPairs[sa] === sb;
  const isShigou = shigouPair[ba] === bb;
  const isChong = chongPairMap[ba] === bb;
  const isGai = gaiPair[ba] === bb;
  const isHa = haPair[ba] === bb;
  const isKei = !sameBranch && keiGroups.some((g) => g.branches.includes(ba) && g.branches.includes(bb));
  const isJikei = sameBranch && jikeiBranches.includes(ba);
  const isHankai = !sameBranch && isHanKaiPair(ba, bb);
  const isChokuPair = isSameParityOvercome(sa, sb) || isSameParityOvercome(sb, sa);

  const bonds = [];
  let loveMod = 0, sexMod = 0, marriageMod = 0;
  let mainBond = null;

  const add = (type, cls, title, note, l, s, m) => {
    bonds.push({ type, cls, title, note });
    loveMod += l; sexMod += s; marriageMod += m;
    if (!mainBond) mainBond = { type, cls, title, note };
  };

  // 日干支の関係分類（強いもの優先）
  if (sameStem && sameBranch) {
    add("律音", "fate-strong", "律音（りっちん）— 一心同体の絆", "二人の日干支が全く同じ。同じ感覚・価値観を持つ「もう一人の自分」のような縁。深く理解し合える一方、似た者同士で欠点も増幅しやすい。", 15, 8, 15);
  } else if (isKangou && isShigou) {
    add("天地徳合", "fate-strong", "天地徳合（干合＋支合）— 宿命級の縁", "干（考え方）も支（行動）も互いに引き寄せ合う、算命学で最も縁が強い組み合わせの一つ。出会うべくして出会った相手。", 18, 10, 18);
  } else if (isChokuPair && isChong) {
    add("天剋地冲", "fate-hard", "天剋地冲（てんこくちちゅう）— 強い刺激と摩擦", "上の文字同士がぶつかり、下の文字も正面衝突。強く意識し合うが価値観の対立も激しい、波乱の多い縁。距離感とルール作りが鍵。", -14, 12, -16);
  } else if (sameStem && isChong) {
    add("納音", "fate-mid", "納音（なっちん）— 似た感性で正反対の行動", "考え方は似ているのに行動が真逆。意気投合しつつ「なぜそうするの？」とすれ違う面白い縁。役割を分けると上手くいく。", 5, 6, 4);
  } else if (isKangou) {
    add("干合", "fate-strong", "干合（かんごう）— 引き寄せ合う縁", "日の干同士が干合（甲↔己など五つの特別なペア）。出会った瞬間から「なぜか気になる」強い引き寄せの縁です。", 12, 8, 14);
  }
  if (!mainBond && isShigou) {
    add("支合", "fate-good", "支合（しごう）— 行動パターンがかみ合う", "生活リズムや行動が自然にかみ合う関係。一緒にいて居心地が良く、家庭を築く相性として優れています。", 8, 6, 10);
  } else if (!mainBond && isChong) {
    add("対冲", "fate-hard", "対冲（たいちゅう）— 正反対のエネルギー", "真逆の性質がぶつかる関係。刺激的で新しい発見もあるが、長く一緒にいるとすれ違いや衝突も起きやすい。", -8, 10, -10);
  } else if (!mainBond && isGai) {
    add("害", "fate-hard", "害（がい）— 見えない摩擦", "表立たないがジワジワ摩擦が起きやすい地支の関係。小さな不満を溜めず、早めに言葉にして共有するのが鍵。", -8, -4, -8);
  } else if (!mainBond && isKei) {
    add("刑", "fate-hard", "刑（けい）— こじれやすい関係", "一度こじれると長引きやすい組み合わせ。感情的になったら一度距離を置き、冷静になってから話し合うと吉。", -9, -4, -9);
  } else if (!mainBond && isHa) {
    add("破", "fate-mid", "破（は）— 小さなひずみ", "単独では影響は軽いが、他の摩擦要素と重なるとひずみが広がりやすい関係。思い込みで相手を決めつけないこと。", -4, -2, -4);
  } else if (!mainBond && isJikei) {
    add("自刑", "fate-mid", "自刑 — 同じ性質のぶつかり合い", "同じ地支同士（辰・午・酉・亥）で、似ているからこそ譲れない部分がぶつかる。適度な距離と個人時間を確保すると良い。", -5, 0, -5);
  } else if (!mainBond && isHankai) {
    add("半会", "fate-good", "半会（はんかい）— 協力し合える縁", "三合の2要素が揃う関係。お互いの足りない部分を補い合え、一緒にいると目標に向かって進みやすい。", 5, 4, 5);
  }

  // 天中殺の縁（tenchusatsuは "申酉" のような文字列または配列）
  const toTenArr = (t) => Array.isArray(t) ? t : String(t || "").split("");
  const aTen = toTenArr(a.tenchusatsu);
  const bTen = toTenArr(b.tenchusatsu);
  const bInATenchu = aTen.includes(b.dayBranch);
  const aInBTenchu = bTen.includes(a.dayBranch);
  if (bInATenchu && aInBTenchu) {
    add("相互天中殺", "fate-hard", "相互天中殺 — 深いが波乱のある縁", "お互いの天中殺の干支を持ち合う関係。強く惹かれ合うが、一緒にいるとお互いの運気が不安定になりやすい。良い時期に深め、無理な時期は距離を取るバランスが大切。", -8, 4, -10);
  } else {
    if (bInATenchu) {
      add("天中殺の縁", "fate-hard", `${b.name}は${a.name}の天中殺の干支`, `${b.name}の生まれ支（${b.dayBranch}）が${a.name}の天中殺（${aTen.join("・")}）に入っています。強く惹かれる反面、${a.name}側が振り回されたり運気が乱れやすい『天中殺の縁』。ゆっくり関係を深めるのが安全です。`, -6, 2, -6);
    }
    if (aInBTenchu) {
      add("天中殺の縁", "fate-hard", `${a.name}は${b.name}の天中殺の干支`, `${a.name}の生まれ支（${a.dayBranch}）が${b.name}の天中殺（${bTen.join("・")}）に入っています。${b.name}側にとって『天中殺の縁』。一緒にいると${b.name}の運気が揺れやすいので、関係のペースは相手に合わせるのが吉。`, -6, 2, -6);
    }
  }

  // 配偶者星（あなたにとって相手が「夫星・妻星」か）
  const starAtoB = getMainStar(a.dayStem, b.dayStem);
  const starBtoA = getMainStar(b.dayStem, a.dayStem);
  const isSpouseStar = (gender, star) =>
    gender === "male" ? ["司禄星", "禄存星"].includes(star) : ["牽牛星", "車騎星"].includes(star);
  const spouseNotes = [];
  if (a.gender && isSpouseStar(a.gender, starAtoB)) {
    spouseNotes.push(`${b.name}は${a.name}にとって「配偶者の星」（${starAtoB}）。運命の結婚相手として意識しやすい相手です`);
    loveMod += 6; marriageMod += 10;
  }
  if (b.gender && isSpouseStar(b.gender, starBtoA)) {
    spouseNotes.push(`${a.name}は${b.name}にとって「配偶者の星」（${starBtoA}）。${b.name}が運命の相手として意識しやすい関係です`);
    loveMod += 6; marriageMod += 10;
  }

  // 配偶者の座（日支蔵干に相手の日干が入るか）
  if (a.zoukan && a.zoukan.day === b.dayStem) {
    spouseNotes.push(`${b.name}は${a.name}の配偶者の座（日支蔵干）にいる人。${a.name}の人生に「本来いるべき人」として現れた縁`);
    loveMod += 4; marriageMod += 8;
  }
  if (b.zoukan && b.zoukan.day === a.dayStem) {
    spouseNotes.push(`${a.name}は${b.name}の配偶者の座（日支蔵干）にいる人。${b.name}の人生に「本来いるべき人」として現れた縁`);
    loveMod += 4; marriageMod += 8;
  }

  const starMeaning = {
    "貫索星": "あなたを守り、共に歩んでくれる存在",
    "石門星": "協力してくれる仲間・同志のような存在",
    "鳳閣星": "一緒にいると楽しい、癒やしの存在",
    "調舒星": "刺激的で憧れる存在。少し振り回されることも",
    "禄存星": "愛情を注いでくれる、大切にしたい存在",
    "司禄星": "安心感をくれる、堅実で頼れる存在",
    "車騎星": "背中を押してくれる、エネルギーのある存在",
    "牽牛星": "導いてくれる、尊敬できる存在",
    "龍高星": "あなたの世界を広げてくれる存在",
    "玉堂星": "知恵や学びをもたらしてくれる存在"
  };

  return {
    bonds, mainBond, loveMod, sexMod, marriageMod,
    starAtoB, starBtoA,
    starAtoBMeaning: starMeaning[starAtoB] || "",
    starBtoAMeaning: starMeaning[starBtoA] || "",
    spouseNotes,
    bInATenchu, aInBTenchu,
    pillarA: `${sa}${ba}`, pillarB: `${sb}${bb}`
  };
}

function calcCompatibility(a, b) {
  a = enrichCompatPerson(a);
  b = enrichCompatPerson(b);
  const bond = analyzeFatedBond(a, b);
  const elA = elements[stems.indexOf(a.dayStem)];
  const elB = elements[stems.indexOf(b.dayStem)];
  const relation = gogyoRelation[elA][elB];
  const starAtoB = getMainStar(a.dayStem, b.dayStem);
  const starBtoA = getMainStar(b.dayStem, a.dayStem);
  const branchA = branches.indexOf(a.dayBranch);
  const branchB = branches.indexOf(b.dayBranch);
  const branchDiff = Math.abs(branchA - branchB);
  const branchHarmony = [0, 6].includes(branchDiff) ? "支合/冲" : [4, 8].includes(branchDiff) ? "三合候補" : "普通";
  const centerA = a.centerStar || "";
  const centerB = b.centerStar || "";
  const yinYangA = stems.indexOf(a.dayStem) % 2 === 0 ? "陽" : "陰";
  const yinYangB = stems.indexOf(b.dayStem) % 2 === 0 ? "陽" : "陰";
  const sameYinYang = yinYangA === yinYangB;

  // --- 恋愛の相性 ---
  let loveScore = 50;
  const loveFactors = [];
  if (relation === "相生") { loveScore += 30; loveFactors.push("相性関係+30"); }
  else if (relation === "比和") { loveScore += 18; loveFactors.push("同質関係+18"); }
  else if (relation === "相剋") { loveScore -= 15; loveFactors.push("ぶつかり関係-15"); }
  else if (relation === "反剋") { loveScore -= 25; loveFactors.push("逆風関係-25"); }
  if (!sameYinYang) { loveScore += 15; loveFactors.push("陰陽の補完+15"); }
  else { loveScore -= 8; loveFactors.push("同陰陽-8"); }
  if ([4, 8].includes(branchDiff)) { loveScore += 12; loveFactors.push("地支三合+12"); }
  if (branchDiff === 6) { loveScore -= 15; loveFactors.push("地支冲-15"); }
  // 星の相性（恋愛）
  const loveStarBonus = {
    "貫索星": { "石門星": 8, "鳳閣星": 3, "調舒星": 5, "禄存星": 6, "司禄星": 7, "車騎星": 4, "牽牛星": 6, "龍高星": 2, "玉堂星": 5, "貫索星": -3 },
    "石門星": { "貫索星": 8, "鳳閣星": 7, "調舒星": 4, "禄存星": 6, "司禄星": 6, "車騎星": 5, "牽牛星": 7, "龍高星": 6, "玉堂星": 5, "石門星": -2 },
    "鳳閣星": { "貫索星": 3, "石門星": 7, "調舒星": 8, "禄存星": 5, "司禄星": 4, "車騎星": 6, "牽牛星": 4, "龍高星": 7, "玉堂星": 5, "鳳閣星": -3 },
    "調舒星": { "貫索星": 5, "石門星": 4, "鳳閣星": 8, "禄存星": 6, "司禄星": 3, "車騎星": 3, "牽牛星": 4, "龍高星": 5, "玉堂星": 7, "調舒星": -4 },
    "禄存星": { "貫索星": 6, "石門星": 6, "鳳閣星": 5, "調舒星": 6, "司禄星": 8, "車騎星": 4, "牽牛星": 7, "龍高星": 3, "玉堂星": 6, "禄存星": -2 },
    "司禄星": { "貫索星": 7, "石門星": 6, "鳳閣星": 4, "調舒星": 3, "禄存星": 8, "車騎星": 3, "牽牛星": 8, "龍高星": 2, "玉堂星": 6, "司禄星": -3 },
    "車騎星": { "貫索星": 4, "石門星": 5, "鳳閣星": 6, "調舒星": 3, "禄存星": 4, "司禄星": 3, "牽牛星": 8, "龍高星": 5, "玉堂星": 3, "車騎星": -5 },
    "牽牛星": { "貫索星": 6, "石門星": 7, "鳳閣星": 4, "調舒星": 4, "禄存星": 7, "司禄星": 8, "車騎星": 8, "龍高星": 3, "玉堂星": 7, "牽牛星": -3 },
    "龍高星": { "貫索星": 2, "石門星": 6, "鳳閣星": 7, "調舒星": 5, "禄存星": 3, "司禄星": 2, "車騎星": 5, "牽牛星": 3, "玉堂星": 8, "龍高星": -4 },
    "玉堂星": { "貫索星": 5, "石門星": 5, "鳳閣星": 5, "調舒星": 7, "禄存星": 6, "司禄星": 6, "車騎星": 3, "牽牛星": 7, "龍高星": 8, "玉堂星": -3 }
  };
  const starLovePt = loveStarBonus[centerA] && loveStarBonus[centerA][centerB] !== undefined ? loveStarBonus[centerA][centerB] : 0;
  loveScore += starLovePt * 1.5;
  if (starLovePt) loveFactors.push(`主星(${centerA}×${centerB})${starLovePt > 0 ? "+" : ""}${Math.round(starLovePt * 1.5)}`);
  if (bond.loveMod) loveFactors.push(`宿命の縁(${bond.bonds.map((x) => x.type).join("/")})${bond.loveMod > 0 ? "+" : ""}${bond.loveMod}`);
  loveScore += bond.loveMod;
  loveScore = Math.max(5, Math.min(98, loveScore));

  // --- SEXの相性 ---
  let sexScore = 50;
  const sexFactors = [];
  // 陰陽の組み合わせ（異陰陽が高い）
  if (!sameYinYang) { sexScore += 25; sexFactors.push("陰陽異性+25"); }
  else { sexScore -= 12; sexFactors.push("同陰陽-12"); }
  // 五行関係
  if (relation === "相生") { sexScore += 22; sexFactors.push("相性関係+22"); }
  else if (relation === "相剋") { sexScore += 12; sexFactors.push("ぶつかり関係(刺激)+12"); }
  else if (relation === "比和") { sexScore += 8; sexFactors.push("同質関係+8"); }
  else if (relation === "反剋") { sexScore -= 18; sexFactors.push("逆風関係-18"); }
  // 地支の関係（冲は性的緊張感としてプラス、三合は安心感）
  if (branchDiff === 6) { sexScore += 15; sexFactors.push("地支冲(緊張感)+15"); }
  if ([4, 8].includes(branchDiff)) { sexScore += 8; sexFactors.push("地支三合+8"); }
  // 星の性的相性
  const sexStarBonus = {
    "車騎星": 10, "調舒星": 8, "龍高星": 8, "鳳閣星": 7, "禄存星": 6,
    "石門星": 5, "貫索星": 5, "牽牛星": 4, "玉堂星": 2, "司禄星": 2
  };
  const sexPtA = sexStarBonus[centerA] || 0;
  const sexPtB = sexStarBonus[centerB] || 0;
  const sexStarPt = Math.round((sexPtA + sexPtB) / 2);
  sexScore += sexStarPt;
  if (sexStarPt) sexFactors.push(`主星の情熱度+${sexStarPt}`);
  if (bond.sexMod) sexFactors.push(`宿命の縁${bond.sexMod > 0 ? "+" : ""}${bond.sexMod}`);
  sexScore += bond.sexMod;
  sexScore = Math.max(5, Math.min(98, sexScore));

  // --- 結婚後の相性 ---
  let marriageScore = 50;
  const marriageFactors = [];
  if (relation === "相生") { marriageScore += 32; marriageFactors.push("相性関係+32"); }
  else if (relation === "比和") { marriageScore += 22; marriageFactors.push("同質関係+22"); }
  else if (relation === "相剋") { marriageScore -= 18; marriageFactors.push("ぶつかり関係-18"); }
  else if (relation === "反剋") { marriageScore -= 28; marriageFactors.push("逆風関係-28"); }
  if ([4, 8].includes(branchDiff)) { marriageScore += 18; marriageFactors.push("地支三合+18"); }
  if (branchDiff === 6) { marriageScore -= 18; marriageFactors.push("地支冲-18"); }
  if (branchDiff === 0) { marriageScore += 12; marriageFactors.push("同地支+12"); }
  // 星の結婚適性
  const marriageStarBonus = {
    "司禄星": 10, "禄存星": 9, "牽牛星": 8, "玉堂星": 7, "石門星": 6,
    "貫索星": 5, "鳳閣星": 4, "調舒星": 3, "車騎星": 2, "龍高星": 1
  };
  const marPtA = marriageStarBonus[centerA] || 0;
  const marPtB = marriageStarBonus[centerB] || 0;
  const marStarPt = Math.round((marPtA + marPtB) / 2);
  marriageScore += marStarPt;
  if (marStarPt) marriageFactors.push(`主星の結婚適性+${marStarPt}`);
  // 同陰陽は安定感がある
  if (sameYinYang) { marriageScore += 8; marriageFactors.push("同陰陽(安定)+8"); }
  if (bond.marriageMod) marriageFactors.push(`宿命の縁${bond.marriageMod > 0 ? "+" : ""}${bond.marriageMod}`);
  marriageScore += bond.marriageMod;
  marriageScore = Math.max(5, Math.min(98, marriageScore));

  // 総合スコア
  let score = Math.round((loveScore + sexScore + marriageScore) / 3);

  // --- 不倫リスク ---
  const affairRiskA = getAffairRiskScore({
    westStar: a.westStar || a.centerStar || "",
    spouseEnergyName: a.dayEnergy || "",
    isDoubleEn: a.eastStar && a.westStar && (a.eastStar === a.westStar || yinYangPairStar[a.eastStar] === a.westStar),
    hasAbnormal: false,
    hasTopThreeAbnormal: false,
    centerStar: a.centerStar || "",
    northStar: a.northStar || "",
    southStar: a.southStar || "",
    eastStar: a.eastStar || "",
    dayStem: a.dayStem || "",
    dayElement: a.dayElement,
    tenchusatsu: a.tenchusatsu,
    topologyNames: a.topologyNames,
    weakestGogyo: a.weakestGogyo,
    balanceType: a.balanceType,
    gender: a.gender
  });
  const affairRiskB = getAffairRiskScore({
    westStar: b.westStar || b.centerStar || "",
    spouseEnergyName: b.dayEnergy || "",
    isDoubleEn: b.eastStar && b.westStar && (b.eastStar === b.westStar || yinYangPairStar[b.eastStar] === b.westStar),
    hasAbnormal: false,
    hasTopThreeAbnormal: false,
    centerStar: b.centerStar || "",
    northStar: b.northStar || "",
    southStar: b.southStar || "",
    eastStar: b.eastStar || "",
    dayStem: b.dayStem || "",
    dayElement: b.dayElement,
    tenchusatsu: b.tenchusatsu,
    topologyNames: b.topologyNames,
    weakestGogyo: b.weakestGogyo,
    balanceType: b.balanceType,
    gender: b.gender
  });
  // 相手の組み合わせによる不倫リスク調整
  let affairRisk = Math.round((affairRiskA + affairRiskB) / 2);
  const affairFactors = [];
  affairFactors.push(`${a.name}の不倫リスク${affairRiskA}点`);
  affairFactors.push(`${b.name}の不倫リスク${affairRiskB}点`);
  // 相剋関係は不倫リスクを高める
  if (relation === "相剋") { affairRisk += 12; affairFactors.push("ぶつかり関係(刺激)+12"); }
  else if (relation === "反剋") { affairRisk += 18; affairFactors.push("逆風関係+18"); }
  // 龍高星×龍高星は自由奔放
  if (centerA === "龍高星" && centerB === "龍高星") { affairRisk += 15; affairFactors.push("龍高星×龍高星(自由奔放)+15"); }
  // 鳳閣星がいるとモテやすく誘惑多い
  if (centerA === "鳳閣星" || centerB === "鳳閣星") { affairRisk += 8; affairFactors.push("鳳閣星の誘惑+8"); }
  // 司禄星がいると堅実
  if (centerA === "司禄星" || centerB === "司禄星") { affairRisk -= 8; affairFactors.push("司禄星の堅実-8"); }
  // 地支冲は不安定
  if (branchDiff === 6) { affairRisk += 10; affairFactors.push("地支冲(不安定)+10"); }
  affairRisk = Math.max(5, Math.min(98, affairRisk));

  // --- 離婚リスク ---
  let divorceRisk = 50;
  const divorceFactors = [];
  // 結婚スコアが低いほど離婚リスク高い
  divorceRisk += Math.round((50 - marriageScore) * 0.6);
  if (marriageScore < 40) { divorceRisk += 15; divorceFactors.push("結婚相性低+15"); }
  // 五行相剋・反剋は離婚リスク高い
  if (relation === "相剋") { divorceRisk += 12; divorceFactors.push("ぶつかり関係+12"); }
  else if (relation === "反剋") { divorceRisk += 22; divorceFactors.push("逆風関係+22"); }
  else if (relation === "比和") { divorceRisk -= 8; divorceFactors.push("同質関係(安定)-8"); }
  // 地支冲は離婚リスク高い
  if (branchDiff === 6) { divorceRisk += 18; divorceFactors.push("地支冲+18"); }
  // 二度縁の人は離婚しやすい
  const aDoubleEn = a.eastStar && a.westStar && (a.eastStar === a.westStar || yinYangPairStar[a.eastStar] === a.westStar);
  const bDoubleEn = b.eastStar && b.westStar && (b.eastStar === b.westStar || yinYangPairStar[b.eastStar] === b.westStar);
  if (aDoubleEn) { divorceRisk += 12; divorceFactors.push(`${a.name}の二度縁+12`); }
  if (bDoubleEn) { divorceRisk += 12; divorceFactors.push(`${b.name}の二度縁+12`); }
  // 不倫リスクが高いと離婚リスクも高い
  if (affairRisk >= 60) { divorceRisk += 15; divorceFactors.push("不倫リスク高+15"); }
  // 同陰陽は安定
  if (sameYinYang) { divorceRisk -= 8; divorceFactors.push("同陰陽(安定)-8"); }
  divorceRisk = Math.max(5, Math.min(98, divorceRisk));

  return { relation, starAtoB, starBtoA, branchHarmony, score, elA, elB, loveScore, sexScore, marriageScore, loveFactors, sexFactors, marriageFactors, centerA, centerB, affairRiskA, affairRiskB, affairRisk, affairFactors, divorceRisk, divorceFactors, bond };
}

function renderCompat(event) {
  event.preventDefault();
  const history = loadHistory();
  const idxA = document.querySelector("#personA").value;
  const idxB = document.querySelector("#personB").value;
  if (idxA === "" || idxB === "") return alert("2人を選択してください");
  if (idxA === idxB) return alert("異なる人物を選択してください");
  const a = history[idxA];
  const b = history[idxB];
  showCompatResult(a, b);
}

function showCompatResult(a, b) {
  a = enrichCompatPerson(a);
  b = enrichCompatPerson(b);
  const c = calcCompatibility(a, b);
  const bond = c.bond;
  const wc = calcWorkCompatibility(a, b);
  const pc = calcParentChildCompatibility(a, b);
  const severity = c.score < 40 ? "bad" : "good";

  // スコア→ランク
  const scoreRank = (s) => s >= 85 ? "S" : s >= 72 ? "A" : s >= 58 ? "B" : s >= 42 ? "C" : s >= 28 ? "D" : "E";
  const scoreColor = (s) => s >= 85 ? "#f0e080" : s >= 72 ? "#e0c060" : s >= 58 ? "#c0a050" : s >= 42 ? "#a09060" : s >= 28 ? "#c07060" : "#c05050";

  // 恋愛の相性テキスト（辛口）
  const loveDesc = {
    S: "魂レベルで惹かれ合う稀有な関係。ただし、これほど合うと『他にいない』という依存が生まれやすく、別れが迫った時の影響は大きい。幸せな関係ほど、壊れた時の落差は大きい。",
    A: "良い恋愛関係だが、感情の波がないわけではない。『合う』ことに甘えて手抜きを始めると、あっさり冷める。良い関係は維持に努力がいる。",
    B: "そこそこ良い関係。すれ違うこともあるが、我慢の範囲内。ただし『まあいいか』で済ませ続けると、不満が静かに蓄積し数年後に爆発する。",
    C: "平凡な相性。最初のトキメキはあるが、半年もすれば新鮮味が消える。意識的に関係を育まないと、ただの同居人になる。",
    D: "すれ違いが目立つ。恋愛感情はあるが、タイミングや価値観のズレが常にストレスになる。『愛があれば』という根性論で乗り切れる範囲ではない。",
    E: "恋愛として成立するのが難しい。無理に続けると両者とも負担が大きい。『頑張ればなんとかなる』と思っているうちは痛手が大きくなるだけ。"
  };

  // SEXの相性テキスト（辛口）
  const sexDesc = {
    S: "身体的な相性は最高レベル。陰陽の補完が完璧で、自然な吸引力がある。ただし、これほど合うとセックスで関係を繋ぎ止めている面があり、心の問題を先送りにする危険がある。",
    A: "とても良い身体的相性。情熱と安心感のバランスも良い。ただし『体が合う＝心も合う』と勘違いすると、根本的な問題を見逃す。",
    B: "そこそこ良い相性。波はあるが概ね満足できる。ただし『まあいい』で放置すると、徐々に頻度が減り、最終的にセックスレスに陥る。",
    C: "普通の相性。最初は良くても数ヶ月で慣れが出る。工夫なしではマンネリ確実。『セックスは関係ない』と言い出したら終わりの始まり。",
    D: "身体的なミスマッチが生じやすい。頻度やタイミングのズレが不満になり、どちらかが我慢している構図になりがち。我慢は限界を超えると不倫につながりかねない。",
    E: "性的な相性に大きな課題がある。無理に合わせるとストレスが蓄積し、最終的に身体的な拒否反応が強くなる可能性がある。"
  };

  // 結婚後の相性テキスト（辛口）
  const marriageDesc = {
    S: "結婚後も安定と成長を続けられる稀有なパートナーシップ。ただし、これほど合うと『この人を失ったら終わり』という恐怖が生まれやすく、過度な依存で関係が重くなるリスクがある。",
    A: "安定した結婚関係。価値観の一致度も高い。ただし『合う』ことに甘えてすれ違いを放置すると、5年〜10年後に突然冷めるパターンに入る。",
    B: "そこそこ安定。日常の積み重ねで信頼は育つが、変化への対応力が試される。子育てや経済問題で初めて壁にぶつかった時、どちらが折れるかで今後が決まる。",
    C: "平凡な結婚相性。最初は安定していても、日常のストレスで摩擦が生じる。『結婚なんてこんなもの』と言い聞かせて我慢し続けると、ある日限界が来る。",
    D: "結婚後のすれ違いが多い。価値観や生活リズムの違いが表面化し、我慢の連続。『離婚したくないから耐える』と言っているうちは良いが、心が麻痺し始めたら危険。",
    E: "結婚関係の維持が困難。根本的な価値観の違いがあり、無理に続けると両者とも負担が大きい。子どもを理由に我慢を続けると、いずれ限界が来やすい。"
  };

  const loveR = scoreRank(c.loveScore);
  const sexR = scoreRank(c.sexScore);
  const marR = scoreRank(c.marriageScore);

  const compatResult = document.querySelector("#compatResult");
  compatResult.classList.remove("hidden");
  compatResult.innerHTML = `
    <div class="result-card">
      <h3>${a.name} × ${b.name} の相性</h3>
      <div class="compat-score">
        <div class="score-circle"><span>${c.score}</span><small>/100</small></div>
      </div>
      <div class="compat-detail">
        <div class="compat-row"><b>日干支</b><span>${a.name}：${bond.pillarA} × ${b.name}：${bond.pillarB}</span></div>
        <div class="compat-row"><b>相性の関係</b><span>${c.elA}（${a.name}）× ${c.elB}（${b.name}）= <strong>${c.relation}</strong></span></div>
        <div class="compat-row"><b>${a.name}→${b.name}</b><span>${c.starAtoB}（${a.name}から見た${b.name}の存在）</span></div>
        <div class="compat-row"><b>${b.name}→${a.name}</b><span>${c.starBtoA}（${b.name}から見た${a.name}の存在）</span></div>
        <div class="compat-row"><b>地支関係</b><span>${c.branchHarmony}</span></div>
      </div>
    </div>

    <div class="result-card fate-bond-card">
      <h3>二人のご縁（宿命レベル）</h3>
      ${bond.mainBond ? `
        <div class="fate-main ${bond.mainBond.cls ? "is-" + bond.mainBond.cls : ""}">
          <div class="fate-main-title">${bond.mainBond.title || bond.mainBond.type}</div>
          <p class="fate-main-note">${bond.mainBond.note}</p>
        </div>` : `
        <div class="fate-main is-fate-mid">
          <div class="fate-main-title">素直な縁</div>
          <p class="fate-main-note">干支に強い特徴はありませんが、それだけに日常的な関わり方次第で良くも悪くもなる関係。スコアの個別項目を参考に接し方を調整すると◎。</p>
        </div>`}
      ${bond.bonds.length > 1 ? `<div class="fate-bond-tags">${bond.bonds.map((x) => `<span class="fate-tag ${x.cls}">${x.type}</span>`).join("")}</div>` : ""}
      <div class="fate-stars">
        <div class="fate-star-row">
          <b>${a.name}にとっての${b.name}</b>
          <span>${bond.starAtoB} — ${bond.starAtoBMeaning}</span>
        </div>
        <div class="fate-star-row">
          <b>${b.name}にとっての${a.name}</b>
          <span>${bond.starBtoA} — ${bond.starBtoAMeaning}</span>
        </div>
      </div>
      ${bond.spouseNotes.length ? `<div class="fate-spouse">${bond.spouseNotes.map((n) => `<p>💍 ${n}</p>`).join("")}</div>` : ""}
      ${(bond.bInATenchu || bond.aInBTenchu) ? `<div class="fate-warn">⚠ 天中殺の縁が含まれています。縁は強い反面、波乱も起きやすい組み合わせ。ゆっくり時間をかけて関係を築くのがおすすめです。</div>` : ""}
    </div>

    <div class="result-card compat-cats">
      <h3>3つの相性</h3>

      <div class="compat-cat is-love">
        <div class="compat-cat-head">
          <h4>恋愛の相性</h4>
          <div class="compat-cat-score" style="--score-color:${scoreColor(c.loveScore)}">${c.loveScore}<small>点</small><span class="compat-cat-rank">${loveR}</span></div>
        </div>
        <div class="compat-cat-bar"><div class="compat-cat-bar-fill" style="--score:${c.loveScore}%;--score-color:${scoreColor(c.loveScore)}"></div></div>
        <p>${loveDesc[loveR]}</p>
        <div class="compat-cat-factors">${c.loveFactors.map(f => `<span class="factor-tag">${f}</span>`).join("")}</div>
        <div class="compat-cat-stars">
          <div><b>${a.name}</b>：${pickByBalance(loveTendencyTexts[c.centerA], "moderate") || ""}</div>
          <div><b>${b.name}</b>：${pickByBalance(loveTendencyTexts[c.centerB], "moderate") || ""}</div>
        </div>
      </div>

      <div class="compat-cat is-sex">
        <div class="compat-cat-head">
          <h4>SEXの相性</h4>
          <div class="compat-cat-score" style="--score-color:${scoreColor(c.sexScore)}">${c.sexScore}<small>点</small><span class="compat-cat-rank">${sexR}</span></div>
        </div>
        <div class="compat-cat-bar"><div class="compat-cat-bar-fill" style="--score:${c.sexScore}%;--score-color:${scoreColor(c.sexScore)}"></div></div>
        <p>${sexDesc[sexR]}</p>
        <div class="compat-cat-factors">${c.sexFactors.map(f => `<span class="factor-tag">${f}</span>`).join("")}</div>
        <div class="compat-cat-stars">
          ${(() => {
            const renderSex = (name, star) => {
              const s = sexTendencyTexts[star];
              if (!s || typeof s === 'string') return `<div><b>${name}の性癖（${star}）</b>：${typeof s === 'string' ? s : ''}</div>`;
              return `<div class="sex-tendency">
                <div class="sex-tendency-head"><b>${name}の性癖</b> <span class="sex-tendency-keyword">${star}・${s.keyword}</span></div>
                <div class="sex-tendency-summary">${s.summary}</div>
                <ul class="sex-tendency-traits">
                  ${s.traits.map(t => `<li>${t}</li>`).join("")}
                </ul>
                <div class="sex-tendency-caution">⚠ ${s.caution}</div>
              </div>`;
            };
            return renderSex(a.name, c.centerA) + renderSex(b.name, c.centerB);
          })()}
        </div>
      </div>

      <div class="compat-cat is-marriage">
        <div class="compat-cat-head">
          <h4>結婚後の相性</h4>
          <div class="compat-cat-score" style="--score-color:${scoreColor(c.marriageScore)}">${c.marriageScore}<small>点</small><span class="compat-cat-rank">${marR}</span></div>
        </div>
        <div class="compat-cat-bar"><div class="compat-cat-bar-fill" style="--score:${c.marriageScore}%;--score-color:${scoreColor(c.marriageScore)}"></div></div>
        <p>${marriageDesc[marR]}</p>
        <div class="compat-cat-factors">${c.marriageFactors.map(f => `<span class="factor-tag">${f}</span>`).join("")}</div>
        <div class="compat-cat-stars">
          <div><b>${a.name}の配偶者宮</b>：${pickByBalance(spouseEnergyTexts[a.dayEnergy], "moderate") || "データなし"}</div>
          <div><b>${b.name}の配偶者宮</b>：${pickByBalance(spouseEnergyTexts[b.dayEnergy], "moderate") || "データなし"}</div>
        </div>
      </div>
    </div>

    <div class="result-card compat-risks">
      <h3>リスク診断</h3>

      <div class="compat-cat is-affair">
        <div class="compat-cat-head">
          <h4>不倫確率</h4>
          <div class="compat-cat-score" style="--score-color:${scoreColor(100 - c.affairRisk)}">${c.affairRisk}<small>%</small><span class="compat-cat-rank">${c.affairRisk >= 65 ? "高" : c.affairRisk >= 40 ? "中" : "低"}</span></div>
        </div>
        <div class="compat-cat-bar"><div class="compat-cat-bar-fill" style="--score:${c.affairRisk}%;--score-color:${scoreColor(100 - c.affairRisk)}"></div></div>
        <p>${c.affairRisk >= 65 ? "不倫リスクが高い。刺激を求める性質と誘惑に弱い要素が重なっている。『うちは大丈夫』と思っているほど危ない。不倫は『する人』ではなく『できる状況』で起きる。この組み合わせはその状況ができやすい。" : c.affairRisk >= 40 ? "不倫リスクは中程度。油断はできない。マンネリやコミュニケーション不足がきっかけで浮気に走る可能性は十分ある。『まあうちは大丈夫』という根拠のない安心が一番危ない。" : "不倫リスクは低め。ただし『低い』は『ない』ではない。リスクが低いからこそ油断して、突発的な誘惑に弱くなるパターンもある。過信は禁物。"}</p>
        <div class="compat-cat-factors">${c.affairFactors.map(f => `<span class="factor-tag">${f}</span>`).join("")}</div>
        <div class="compat-cat-stars">
          <div><b>${a.name}の不倫傾向</b>：${pickByBalance(affairTendencyTexts[a.westStar || a.centerStar], "moderate") || "データなし"}</div>
          <div><b>${b.name}の不倫傾向</b>：${pickByBalance(affairTendencyTexts[b.westStar || b.centerStar], "moderate") || "データなし"}</div>
        </div>
      </div>

      <div class="compat-cat is-divorce">
        <div class="compat-cat-head">
          <h4>離婚確率</h4>
          <div class="compat-cat-score" style="--score-color:${scoreColor(100 - c.divorceRisk)}">${c.divorceRisk}<small>%</small><span class="compat-cat-rank">${c.divorceRisk >= 65 ? "高" : c.divorceRisk >= 40 ? "中" : "低"}</span></div>
        </div>
        <div class="compat-cat-bar"><div class="compat-cat-bar-fill" style="--score:${c.divorceRisk}%;--score-color:${scoreColor(100 - c.divorceRisk)}"></div></div>
        <p>${c.divorceRisk >= 65 ? "離婚リスクが高い。価値観の違いや衝突が蓄積しやすい要素が重なっている。結婚前のすり合わせを怠ると、結婚してから『こんなはずじゃなかった』になる。それでも結婚するなら、離婚時の取り決めを事前に話し合っておくのが現実的。" : c.divorceRisk >= 40 ? "離婚リスクは中程度。高いわけではないが、油断はできない。日常の小さなすれ違いを放置し続けると、ある日『もう無理』と一気に壊れる。離婚は『急に起きる』のではなく『積み重なって起きる』。" : "離婚リスクは低め。ただし『低い』は『ない』ではない。経済問題や健康問題などの外部要因で関係が揺らぐ可能性はある。困難時に互いに背中を預けられるかが、最終的な分かれ道。"}</p>
        <div class="compat-cat-factors">${c.divorceFactors.map(f => `<span class="factor-tag">${f}</span>`).join("")}</div>
      </div>
    </div>

    <div class="result-card">
      <h3>辛口総評</h3>
      <div class="reading mt-18">
        <article><h4>厳しい一言</h4><div>${(() => { const s = c.score; if (s >= 80) return `総合${s}点。数値上は良い相性だが、合うことの罠を忘れるな。『合う』ことに甘えて成長を止めると、良い関係ほど停滞しやすい。合うからこそ手抜きをせず、関係を磨き続けられるかが問われる。`; if (s >= 60) return `総合${s}点。悪くはないが、良いとも言い切れない。『まあまあ』で済ませ続けると、不満が静かに蓄積する。5年後に『いつの間にか気持ちが冷めていた』というパターンに入らないよう、今のうちから向き合うべき課題がある。`; if (s >= 40) return `総合${s}点。正直、厳しい。恋愛の最初の勢いで乗り切れても、日常に入るとズレが露骨になる。『愛があればなんとかなる』という根性論で突っ走ると、両者とも負担が大きくなる。冷静に現実を見るべき。`; return `総合${s}点。厳しい評価だが、数値は嘘をつかない。この関係を維持するには、通常以上の覚悟と労力が必要。『頑張れば変われる』という幻想を捨て、現実を受け入れるか、早めに見切りをつけるかの二択。引き延ばすほど負担が大きくなる。`; })()}</div></article>
        <article><h4>相性の本質</h4><div>${compatTexts[c.relation][severity]}</div></article>
        <article><h4>データからの正直な話</h4><div>結婚年が確認できた芸能人夫婦93組の統計では、むしろ離婚ペアの方が相性スコアは高い傾向だった（離婚ペア平均78点・継続ペア平均71点）。強く惹かれ合う相性は情熱的だが、激しさが摩擦を生み長続きしない例も珍しくない。つまりこのスコアは「別れるかどうか」を決めるものではなく、二人が『どう引き合い、どうぶつかるか』の傾向を示すもの。高得点でも放置すれば冷め、低得点でも向き合い続ければ続く。結果を決めるのは数値ではなく日々の行動だ。</div></article>
        <article><h4>${a.name}から見た${b.name}</h4><div>${starRelationTexts[c.starAtoB]?.[severity] || starRelationTexts[c.starAtoB]?.moderate || pickByBalance(starTexts[c.starAtoB], "moderate")}</div>
        <div class="note-text-sm mt-4">主星「${c.starAtoB}」が表す${b.name}の存在感</div></article>
        <article><h4>${b.name}から見た${a.name}</h4><div>${starRelationTexts[c.starBtoA]?.[severity] || starRelationTexts[c.starBtoA]?.moderate || pickByBalance(starTexts[c.starBtoA], "moderate")}</div>
        <div class="note-text-sm mt-4">主星「${c.starBtoA}」が表す${a.name}の存在感</div></article>
      </div>
    </div>

    <div class="result-card">
      <h3>職場・友人としての相性</h3>
      <p class="note mb-14">同僚・上司・友達としての付き合いやすさを見ています。恋愛とは別の関係性の相性です。</p>
      <div class="compat-cat">
        <div class="compat-cat-head">
          <h4>仕事・友人相性</h4>
          <div class="compat-cat-score" style="--score-color:${scoreColor(wc.score)}">${wc.score}<small>%</small><span class="compat-cat-rank">${scoreRank(wc.score)}</span></div>
        </div>
        <div class="compat-cat-bar"><div class="compat-cat-bar-fill" style="--score:${wc.score}%;--score-color:${scoreColor(wc.score)}"></div></div>
        <p>${wc.advice}</p>
        <div class="compat-cat-factors">${wc.factors.map(f => `<span class="factor-tag">${f}</span>`).join("")}</div>
        <p class="note-text-sm mt-10">役割傾向：${a.name}は「${wc.roleA}」、${b.name}は「${wc.roleB}」タイプ</p>
      </div>
    </div>

    <div class="result-card">
      <h3>親子・家族としての相性</h3>
      <p class="note mb-14">${a.name}を親・${b.name}を子として見た場合の関係性です。家族・目上と目下の付き合い方の参考になります。</p>
      <div class="compat-cat">
        <div class="compat-cat-head">
          <h4>親子相性</h4>
          <div class="compat-cat-score" style="--score-color:${scoreColor(pc.score)}">${pc.score}<small>%</small><span class="compat-cat-rank">${scoreRank(pc.score)}</span></div>
        </div>
        <div class="compat-cat-bar"><div class="compat-cat-bar-fill" style="--score:${pc.score}%;--score-color:${scoreColor(pc.score)}"></div></div>
        <p>${pc.advice}</p>
        <div class="compat-cat-factors">${pc.factors.map(f => `<span class="factor-tag">${f}</span>`).join("")}</div>
      </div>
    </div>
  `;
  compatResult.scrollIntoView({ behavior: "smooth", block: "start" });
}

// 生年月日から相性占い用の人物データを生成（記録に残さない直接入力モード用）
function buildCompatPerson(name, birthYear, birthMonth, birthDay, gender) {
  const date = new Date(birthYear, birthMonth - 1, birthDay);
  const year = getYearPillar(date);
  const month = getMonthPillar(date, stems.indexOf(year.stem));
  const day = getDayPillar(date);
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
  return {
    name: name || "お相手",
    gender,
    pillars: { year, month, day },
    zoukan,
    yearStem: year.stem,
    yearBranch: year.branch,
    monthStem: month.stem,
    monthBranch: month.branch,
    dayStem: day.stem,
    dayBranch: day.branch,
    dayIndex: day.index,
    dayElement: elements[stems.indexOf(day.stem)],
    dayYinYang: yinYang[stems.indexOf(day.stem)],
    tenchusatsu: getTenchusatsu(day.index),
    centerStar: mainStars.center,
    northStar: mainStars.north,
    southStar: mainStars.south,
    eastStar: mainStars.east,
    westStar: mainStars.west,
    dayEnergy: energy[2] ? energy[2].name : "",
    energyNames: energy.map((e) => e ? e.name : "")
  };
}

// 履歴・入力どちらの形でも命式フル情報を持つ人物オブジェクトに正規化
function enrichCompatPerson(p) {
  if (!p) return p;
  if (p.tenchusatsu && p.zoukan && p.pillars) return p;
  let y = p.birthYear, m = p.birthMonth, d = p.birthDay;
  if (!y && p.birthdate) {
    const parts = p.birthdate.split("-");
    y = parseInt(parts[0], 10); m = parseInt(parts[1], 10); d = parseInt(parts[2], 10);
  }
  if (!y || !m || !d) return p;
  return Object.assign(buildCompatPerson(p.name, y, m, d, p.gender), p);
}

// 履歴エントリから相性計算用の人物オブジェクトを組み立て
function historyToPerson(h) {
  return enrichCompatPerson(h);
}

// 記録全員との相性ランキング
function renderRanking() {
  const history = loadHistory();
  const target = document.querySelector("#rankingResult");
  const idx = document.querySelector("#rankingBase").value;
  if (idx === "") return alert("あなたを記録から選択してください");
  if (history.length < 2) {
    target.innerHTML = '<p class="note">2人以上鑑定を記録するとランキングが作れます。</p>';
    return;
  }
  const me = historyToPerson(history[idx]);
  const rows = history
    .map((h, i) => ({ h, i }))
    .filter(({ i }) => i !== parseInt(idx, 10))
    .map(({ h }) => {
      const person = historyToPerson(h);
      const c = calcCompatibility(me, person);
      return { name: h.name, birthdate: h.birthdate, score: c.score, love: c.loveScore, marriage: c.marriageScore, work: calcWorkCompatibility(me, person).score };
    })
    .sort((a, b) => b.score - a.score);

  const medals = ["🥇", "🥈", "🥉"];
  const scoreColor = (s) => s >= 70 ? "#ff70a6" : s >= 55 ? "#e0c060" : s >= 40 ? "#80b0d0" : "#9090a0";
  const bar = (label, val) => `<div class="ranking-mini"><span>${label}</span><div class="ranking-mini-bar"><i style="width:${val}%"></i></div><b>${val}</b></div>`;
  target.innerHTML = `
    <div class="ranking-list">
      ${rows.map((r, i) => `
        <div class="ranking-item${i === 0 ? " is-top" : ""}">
          <span class="ranking-medal">${medals[i] || `${i + 1}位`}</span>
          <div class="ranking-info">
            <div class="ranking-name">${r.name}<span class="ranking-birth">${r.birthdate}</span></div>
            ${i === 0 ? '<div class="ranking-comment">今のあなたと一番相性が良い人です</div>' : ''}
            <div class="ranking-minis">${bar("恋愛", r.love)}${bar("結婚", r.marriage)}${bar("仕事", r.work)}</div>
          </div>
          <span class="ranking-score" style="color:${scoreColor(r.score)}">${r.score}<small>点</small></span>
        </div>
      `).join("")}
    </div>`;
}

function renderCompatDirect(event) {
  event.preventDefault();
  const history = loadHistory();
  const idxA = document.querySelector("#personADirect").value;
  if (idxA === "") return alert("あなたを記録から選択してください");
  const a = history[idxA];

  const name = document.querySelector("#directName").value.trim();
  const y = parseInt(document.querySelector("#directYear").value);
  const m = parseInt(document.querySelector("#directMonth").value);
  const d = parseInt(document.querySelector("#directDay").value);
  const g = document.querySelector("#directGender").value;
  if (!y || !m || !d || y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) {
    return alert("お相手の生年月日を正しく入力してください");
  }
  const b = buildCompatPerson(name || "お相手", y, m, d, g);
  showCompatResult(a, b);
}

// 西洋星座（太陽星座）
function getZodiacSign(m, d) {
  const table = [
    [1, 20, "みずがめ座", "♒"], [2, 19, "うお座", "♓"], [3, 21, "おひつじ座", "♈"],
    [4, 20, "おうし座", "♉"], [5, 21, "ふたご座", "♊"], [6, 22, "かに座", "♋"],
    [7, 23, "しし座", "♌"], [8, 23, "おとめ座", "♍"], [9, 23, "てんびん座", "♎"],
    [10, 24, "さそり座", "♏"], [11, 23, "いて座", "♐"], [12, 22, "やぎ座", "♑"]
  ];
  const key = m * 100 + d;
  let sign = { name: "やぎ座", symbol: "♑" };
  for (const [sm, sd, name, symbol] of table) {
    if (key >= sm * 100 + sd) sign = { name, symbol };
  }
  return sign;
}

function hashSeed(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) { h = (h * 31 + str.charCodeAt(i)) | 0; }
  return Math.abs(h);
}
function pickSeeded(arr, seed, salt) {
  if (!arr || arr.length === 0) return "";
  return arr[hashSeed(`${seed}|${salt}`) % arr.length];
}

function buildLifeSummary(mainStars, energy, counts, balanceType, tenchusatsu, ishiki, sanbun, mote, workEx, marriageScore, affairScore, turningPoints, healthRisk, gender, seed) {
  const gKey = gender === "male" ? "male" : "female";
  const center = mainStars.center;
  seed = seed || "";

  const starKeywords = {
    貫索星: ["自分の軸をしっかり持って、ぶれない人", "一本筋の通った、折れない意志の人", "周りに流されない、確かな信念の持ち主"],
    石門星: ["人と人をつなぐ、ムードメーカー", "輪の中心でみんなをまとめる、結び役の人", "協調性に長けた、場を温める人"],
    鳳閣星: ["一緒にいるとホッとする、自然体の人", "ゆるやかな空気を作る、癒やし系の人", "飾らない素直さで人を引き寄せる人"],
    調舒星: ["繊細な感性で世界を捉える、アーティスト型", "感受性が鋭い、美意識の人", "細やかに感じ取る、センスの人"],
    禄存星: ["周りを温かく支える、安心感のある人", "愛情たっぷりに人を包む、世話好きな人", "そばにいると心が安らぐ、温かい人"],
    司禄星: ["コツコツ積み重ねて、着実に歩む人", "地道な努力を続けられる、堅実な人", "一歩ずつ確実に前に進む、誠実な人"],
    車騎星: ["思い立ったら動く、行動力の人", "まず体を動かす、スピード感の人", "決断が速い、フットワーク軽めの人"],
    牽牛星: ["責任を背負える、頼りがいのある人", "役割をまっとうする、信頼感の人", "引き受けたことはやり切る、責任感の人"],
    龍高星: ["常識にとらわれない、自由な発想の人", "枠を外して考える、クリエイター気質の人", "常に新しい道を探す、開拓者タイプの人"],
    玉堂星: ["知るのが好き、学び続ける知性派", "知識欲が旺盛な、探究心の人", "深く考えて理解する、学者肌の人"]
  };
  const kw = pickSeeded(starKeywords[center] || [""], seed, "kw");

  const balanceDescs = {
    balanced: ["心が安定しやすく、どんな状況でもフットワークが軽いタイプ", "内面のバランスが整い、環境が変わっても崩れにくい安定感", "心の軸が安定していて、多少のことでは揺るがない強さ"],
    moderate: ["少し偏りはあるけれど、意識すればすぐ整うバランス", "やや偏りはあるものの、自分でコントロールできる範囲", "多少のアンバランスは、個性として武器にできるレベル"],
    imbalanced: ["心の波は大きい分、自分を知ることで一番伸びるタイプ", "内面の偏りが強い分、そのギャップが爆発力になる人", "波は激しいけれど、自分を理解するほど強くなる人"]
  };
  const bd = pickSeeded(balanceDescs[balanceType] || [""], seed, "bd");

  const personalityPatterns = [
    (k, b) => `${k}タイプ。${b}。`,
    (k, b) => `一言でいうと、${k}タイプ。${b}。`,
    (k, b) => `${k}タイプの人です。${b}。`,
    (k, b) => `あなたは${k}タイプ。${b}。`
  ];
  const personality = pickSeeded(personalityPatterns, seed, "ppat")(kw, bd);

  const lifeFlowVariants = {
    5: [
      "現実と精神が大きく逆回転する型。会社員よりフリーランス、芸術・企画・研究など型破りな道で才能が爆発する。常識に従うと息苦しくなるので、自分の世界を貫くのが開運の鍵。周りと違うことを恐れず、想像力を武器に生きる人。",
      "現実と精神が大きく逆回転する型。常識の逆を行くほど才能が開く人です。フリーランスや創造的な道で、独自の世界観を貫くと大きく伸びます。",
      "現実と精神が逆回転する稀有な型。普通の枠には収まらず、違和感こそが才能のサイン。型破りな道を恐れず進むと、大きな可能性が開きます。"
    ],
    4: [
      "現実と精神が大きくズレる型。真面目にやろうとするほど空回りし、周囲の期待に応えられない苦しみがある。人を当てにせず、自分のペースでコツコツ積み上げると運が開く。信仰や哲学など精神の拠り所を持つと心が安定する。",
      "現実と精神が大きくズレる型。型にはめられない発想の持ち主で、枠組みの外でこそ輝きます。真面目に合わせようとするほど苦しくなるので、自分のやり方を貫くのが正解です。",
      "内面と現実のギャップが大きい型。空回りしがちなのは「合わせすぎ」が原因。人に頼らず自分の感覚を信じて進むと、型破りな才能が爆発します。"
    ],
    3: [
      "現実と精神が半々の型。サラリーマンにも独立にも適応できる柔軟さがあるが、どちらつかずで迷いやすい。30代までに「安定か挑戦か」を決めると良い。変化の激しい業界（IT・メディア・外食等）に入ると本来の力が出る。",
      "現実と精神が半々の型。どちらの世界にも適応できる器用さがありますが、迷いやすいのが難点。早めに「安定か挑戦か」を決めると迷いが消えます。",
      "現実と精神のバランスが半々。安定も挑戦も両方こなせますが、中途半端になりがち。変化の多い環境に身を置くと、本来の柔軟さが武器になります。"
    ],
    2: [
      "現実寄りの型。ルールを守り、信用第一で着実に歩む人生。公務員・大企業・士業など安定した職場で力を発揮する。派手な成功より、確実な実績を積むことで40代以降に安定した地位と収入が築ける。",
      "現実感覚が少し強い型。ルールと信用を大切にする生き方で、安定した環境で力を発揮します。急な変化よりも、着実な実績作りが人生を開きます。",
      "現実寄りのバランス型。堅実に積み上げる姿勢が強みで、安定した職場・組織で結果を出しやすい人。40代以降に地位が固まる晩成型です。"
    ],
    1: [
      "精神寄りの型。自分からガンガン攻めるより、信頼できる人についていくことで運が開く。優秀な上司やパートナーに恵まれると伸びるが、自分一人で全部やろうとすると空回りする。組織の中でNo.2として力を発揮するタイプ。",
      "精神が少し優位な型。自分から前に出すぎず、頼れる人のそばで力を発揮するタイプ。信頼できる人に出会うほど才能が開花するので、人選びが運の分かれ目です。",
      "少し精神寄りのバランス。ガツガツ攻めるより、支える役・補佐役で実力を出す人。良きリーダーやパートナーにつくと、想像以上の力が出ます。"
    ],
    0: [
      "現実と精神が一致する型。守りを徹底することが最も運を呼ぶ。引越しや転職は最小限にし、年中行事や地域の行事を大切にすると運が安定する。地元で地道に信頼を積み上げるのが最良の生き方。変化より継続が運を開く。",
      "現実と精神がきれいに一致する型。コツコツ守り続ける生き方が一番運を呼びます。環境を変えずに、今ある場所で信頼を積み上げるのが最善の道。変化より継続があなたの武器。",
      "現実と精神のズレがない堅実型。冒険より継続、派手さより地道さが合う人。地元や長く続いた環境で着実に信用を築くと、運が安定して開いていきます。"
    ]
  };
  const lifeFlow = pickSeeded(lifeFlowVariants[sanbun.mismatchCount] || [sanbun.mismatchText], seed, "lf");

  const effortTypeSelf = [
    "自分で道を切り開くタイプ。若い頃は苦労する分、後半に花が開く",
    "自分の力で切り拓くタイプ。早く咲かなくても、晩年に実りが来る",
    "自力勝負型。若い頃の苦労が、そのまま財産になる人"
  ];
  const effortTypeFate = [
    "人との縁に恵まれ、周りに引いてもらえるタイプ",
    "人の縁が運を運んでくるタイプ。素直に受け取るほど開ける",
    "周りに支えられて伸びるタイプ。出会いを大切にするほど運が上がる"
  ];
  const effortTypeBoth = [
    "努力と運のバランス型。自分で動くことも、人に頼ることも上手",
    "自力と他力のちょうどいいバランス型。どちらの力も使える人",
    "頑張るのも任せるのもできる、バランス感覚の人"
  ];
  const effortType = ishiki.conscious > ishiki.unconscious
    ? pickSeeded(effortTypeSelf, seed, "eff")
    : ishiki.unconscious > ishiki.conscious
    ? pickSeeded(effortTypeFate, seed, "eff")
    : pickSeeded(effortTypeBoth, seed, "eff");

  const workRank = workEx.rank || "";
  const workScore = workEx.score || 0;

  const marriageLevel = marriageScore >= 80 ? "とても向いている" : marriageScore >= 65 ? "向いている" : marriageScore >= 45 ? "普通" : marriageScore >= 30 ? "少し工夫がいる" : "向いていない";
  const affairLevel = affairScore >= 80 ? "高危険" : affairScore >= 65 ? "要注意" : affairScore >= 45 ? "普通" : affairScore >= 25 ? "低め" : "安心";
  const marriageSoft = marriageScore >= 80 ? "とても向いています" : marriageScore >= 65 ? "向いています" : marriageScore >= 45 ? "ふつう" : marriageScore >= 30 ? "少し工夫で◎" : "ゆっくり育てるタイプ";
  const affairSoft = affairScore >= 80 ? "誘惑に注意を" : affairScore >= 65 ? "少し注意" : affairScore >= 45 ? "ふつう" : affairScore >= 25 ? "低めで安心" : "安心です";
  const workSoft = (workRank || "").replace(/^[A-E]級（(.+)）$/, "$1") || "自分のペースで";

  const major = healthRisk.majorDiseaseRisks || [];
  const healthSummary = major.length > 0
    ? pickSeeded([
        (y, a, d) => `${y}年（${a}歳）頃に${d}に気をつけて`,
        (y, a, d) => `${a}歳頃（${y}年）は${d}に注意`,
        (y, a, d) => `${y}年前後は${d}のリスクに気を配って`
      ], seed, "hlth")(major[0].year, major[0].age, major[0].majorDiseases[0] ? major[0].majorDiseases[0].diseases.split("・")[0] : "健康面")
    : pickSeeded([
        "現時点で大病のサインは出ていません。今のペースで大丈夫",
        "大きな病気のサインは見当たりません。今の生活を継続してOK",
        "目立った大病の兆しはなし。現状維持で安心です"
      ], seed, "hlth");

  const tpSummary = turningPoints.length > 0
    ? turningPoints.slice(0, 3).map(tp => `${tp.age}歳（${tp.year}年）${tp.type}`).join("、")
    : pickSeeded([
        "特別大きな転換期は出ていません。日々の積み重ねが花を開かせます",
        "劇的な転機は少ない人生。淡々と積み上げるほど幸せに",
        "大きな波は少なめ。安定した歩みがそのまま強みになります"
      ], seed, "tp");

  const tenchu = pickSeeded([
    (t) => `${t}天中殺`,
    (t) => `天中殺は${t}`,
    (t) => `${t}（天中殺）`
  ], seed, "tc")(tenchusatsu);

  // ワンポイントアドバイス生成
  const adviceParts = [];

  // 性格の強みと注意点
  const starAdvice = {
    貫索星: [
      "ぶれない軸はあなたの魅力。ただ、たまには人に頼ってもいい。周りの声に耳を傾けるだけで、もっと世界が広がります。",
      "一本筋の強さが武器。でも意地を張らず、弱さを見せると人がもっと近づいてきます。",
      "自分を持っているのが強み。ただ時々「他の人はどう思う？」と聞いてみるだけで、判断の精度が上がります。"
    ],
    石門星: [
      "人と人をつなぐ力は宝物。ただ、全員にいい顔をしなくていい。本当に大切にしたい関係を見極めると、もっと心地よくなります。",
      "みんなをまとめる力は才能。でも、あなた自身の本音も置き去りにしないで。自分を大切にするほど、人付き合いが楽になります。",
      "つなぐ役が似合う人。ただし誰かのために動きすぎると消耗します。「自分のための時間」を週に一度作ると長続きします。"
    ],
    鳳閣星: [
      "一緒にいるとホッとする空気感は本物。ただ、いざという時に少し引き締めるだけで、チャンスを逃さずつかめます。",
      "ゆるやかさはあなたの武器。でも「今だけは本気」というスイッチを持つと、周りの見方が変わります。",
      "自然体でいられること自体が才能。楽しさを追いかけるだけでなく、少しの「ピリッ」を加えるとさらに信頼されます。"
    ],
    調舒星: [
      "繊細な感性は才能。ただ、感情の波が来たら一歩引いて深呼吸。客観的に見る癖をつけると、感性がもっと生きます。",
      "感じる力が強いあなた。だからこそ疲れたら休んでいい。感情を切り替える練習をすると、感性が武器として使えます。",
      "細やかなセンスは宝物。ただ、思い込みが激しい時ほど「事実は何？」と自問してみて。それだけで波が穏やかになります。"
    ],
    禄存星: [
      "人を支える温かさは宝。ただ、見返りを求めず、自分も大切にする境界線を引くと、優しさがもっと長続きします。",
      "尽くす力は本物の愛情。でも全部を背負わなくていい。「これは私の領分？」と線引きをすると、心が軽くなります。",
      "温かさが魅力の人。ただ、尽くしすぎは相手の成長を奪うことも。見守るだけの愛情も練習してみてください。"
    ],
    司禄星: [
      "コツコツ積み重ねる力は確か。ただ、たまには冒険してもいい。小さなリスクが、思いがけない成長を連れてきます。",
      "堅実さはあなたの土台。でも「絶対安全」ばかり追うと視野が狭くなります。月に一度、小さな「初めて」を試してみて。",
      "積み上げる力はあなたの強み。ただ、守りに入りすぎるとチャンスを逃します。7割の確信で動く練習をすると良いです。"
    ],
    車騎星: [
      "思い立ったら動く行動力は武器。ただ、一呼吸置いて周りを巻き込むと、成果が倍になります。一人で頑張りすぎないで。",
      "スピード感が強み。でも走る前に「誰と行く？」と考えるだけで、摩擦が減って成果が増えます。",
      "行動が速いのは素晴らしい。ただ、勢いだけで決めると後始末に苦労します。24時間寝かせてから決断する習慣を。"
    ],
    牽牛星: [
      "責任を背負える姿は信頼の源。ただ、たまには素の自分を見せていい。完璧じゃないあなたに、人はもっと惹かれます。",
      "引き受ける力が強み。でも全部一人で抱え込むと潰れます。「手伝って」と言うのも責任感の一つです。",
      "信頼される人であることは価値。ただ、期待に応え続けると心が擦り減ります。たまには「できません」と言う練習を。"
    ],
    龍高星: [
      "常識にとらわれない発想は才能。ただ、自由と約束のバランスを意識すると、信用を失わずに革新できます。",
      "枠を外す発想が武器。ただ、壊すだけだと人はついてきません。「なぜ変えるのか」を言葉にすると理解者が増えます。",
      "自由な感性があなたの強み。でも飽きっぽさには注意。続ける工夫をするだけで、才能が実を結びます。"
    ],
    玉堂星: [
      "知るのが好き、学ぶ力は武器。ただ、理屈より相手の気持ちに寄り添うと、人間関係がぐっと深まります。",
      "探究心は宝物。でも正しさだけを追うと孤独になります。「正しいか」より「相手は何を求めてる？」を一度考えてみて。",
      "学び続ける姿勢があなたの強み。ただ、知識は使ってこそ価値になります。学んだら人に伝える練習を。"
    ]
  };
  if (starAdvice[center]) adviceParts.push(pickSeeded(starAdvice[center], seed, "sa"));

  // バランス
  if (balanceType === "imbalanced") adviceParts.push(pickSeeded([
    "心の波は大きい分、自分を知ることが開運の鍵。不足している性質を日常にちょっと取り入れるだけで、心が軽くなります。",
    "内面の偏りは弱点ではなく個性。足りない要素を意識して補うと、ギャップが魅力に変わります。",
    "気持ちの振れ幅が大きいのは才能の裏返し。自分のパターンを知って対策を立てると、波が穏やかになります。"
  ], seed, "bal"));

  // 努力タイプ
  if (ishiki.conscious > ishiki.unconscious) adviceParts.push(pickSeeded([
    "自分で道を切り開くタイプ。若い頃の苦労は、将来の財産になります。諦めずに経験を積み重ねていってください。",
    "自力で勝負する人生。苦しい時期こそ成長の証拠。乗り越えた先に、誰にも奪えない実力が残ります。",
    "あなたの運は「自分で作る」タイプ。早い成功を求めず、じっくり基盤を作ると後半で一気に花開きます。"
  ], seed, "ish"));
  else if (ishiki.unconscious > ishiki.conscious) adviceParts.push(pickSeeded([
    "人との縁に恵まれるタイプ。周りに助けてもらった恩を忘れず、お返ししていくことで、運がさらに開いていきます。",
    "誰かが運を運んでくれる人生。素直に「ありがとう」と受け取り、恩返しの循環を回すと運気がどんどん上がります。",
    "あなたは「引いてもらう」運の持ち主。出会いを大切に、人の紹介や誘いを断らずに受け入れると道が開きます。"
  ], seed, "ish"));

  // 結婚・浮気
  if (marriageScore < 45) adviceParts.push(pickSeeded([
    "結婚には少し工夫がいる傾向。でも、焦らなくて大丈夫。自分を高めながら、本当に合う人をゆっくり見極めていってください。",
    "結婚は「合う人」を見つけるのに時間がかかるタイプ。急がずじっくり関係を育てるのが近道です。",
    "結婚運はおだやか。だからこそ人柄を見て選ぶと、時間をかけた分だけ深い絆ができます。"
  ], seed, "mar"));
  if (marriageScore >= 65) adviceParts.push(pickSeeded([
    "結婚に向いている時期がしっかりあります。タイミングを逃さず、安心できるパートナーシップを築いてください。",
    "結婚運は良好。良い縁に恵まれやすい時期が来るので、覚悟を決めたら勢いで進んで大丈夫です。",
    "パートナー運は上々。支え合える関係を築きやすい運なので、良い人に出会ったら大切に育ててください。"
  ], seed, "mar"));
  if (affairScore >= 65) adviceParts.push(pickSeeded([
    "浮気リスクが高め。誘惑に気をつけ、パートナーとの信頼関係を意識的に育てることが大切です。",
    "誘惑に流されやすい傾向あり。だからこそ「一線は越えない」と自分ルールを決めておくと安心です。",
    "モテゆえに誘惑も多い運。楽しい気持ちは大切にしつつ、家庭との境界線を意識すると関係が長続きします。"
  ], seed, "aff"));

  // 健康
  if (major.length > 0) adviceParts.push(pickSeeded([
    (y, a) => `${y}年（${a}歳）頃は健康面に気をつけて。早めに定期健診を受けて、生活習慣を少し整えるだけで、不安が安心に変わります。`,
    (y, a) => `${a}歳前後は体に無理をかけないで。今のうちに睡眠と食事を整えておくと、その先がずっと楽になります。`,
    (y, a) => `${y}年頃は体調の変化に注意を。早期発見が最大の武器なので、検診だけは欠かさないでください。`
  ], seed, "hadv")(major[0].year, major[0].age));
  else adviceParts.push(pickSeeded([
    "今のところ大きな健康リスクは出ていませんが、日々の小さなケアが未来の健康を守ります。",
    "大きな病気の兆しは見えません。でも「健康な今」こそ予防する絶好の時期です。",
    "健康面は安心できる傾向。ただ、今の状態を維持するには規則正しい生活が欠かせません。"
  ], seed, "hadv"));

  // 仕事・収入
  if (workScore >= 70) adviceParts.push(pickSeeded([
    "仕事運は良好。今の調子でスキルを積み上げれば、さらに可能性が広がります。",
    "仕事面は順調な傾向。得意を伸ばしつつ、人に頼る勇気を持つとさらに上にいけます。",
    "仕事はあなたの強みが出やすい分野。継続して力を磨くと、やがて大きな評価につながります。"
  ], seed, "wk"));
  else if (workScore < 45) adviceParts.push(pickSeeded([
    "仕事面では少し工夫がいる時期。焦らず、自分のペースで確実に力をつけていきましょう。",
    "仕事は得意分野を見極める時期。合わないと思ったら環境を変えるのも立派な戦略です。",
    "仕事運はこれから育てていくタイプ。今の努力は無駄にならないので、コツコツ続けてください。"
  ], seed, "wk"));

  // ターニングポイント
  if (turningPoints.length > 0) {
    const firstTP = turningPoints[0];
    adviceParts.push(pickSeeded([
      (a, y, t) => `${a}歳（${y}年）の「${t}」が最初の大きな転機。この時期は準備と勇気を持って変化を受け入れることで、次のステージへ進めます。`,
      (a, y, t) => `${a}歳頃は人生の分かれ道。「${t}」のタイミングに流されず、自分の意思で選ぶと後悔が減ります。`,
      (a, y, t) => `最初の大きな転機は${a}歳（${y}年）の「${t}」。その時に向けて今から準備を進めると、動きが格段に軽くなります。`
    ], seed, "tpadv")(firstTP.age, firstTP.year, firstTP.type));
  }

  // 天中殺
  adviceParts.push(pickSeeded([
    (t) => `${t}天中殺の期間は、大きな決断は少し待って。整理と準備に徹する時間と思えば、無駄にならない静かな充電期間になります。`,
    (t) => `${t}天中殺の時期は「動くな」ではなく「整えろ」のサイン。部屋と心を片付ける時間が、次の跳躍を支えます。`,
    (t) => `天中殺（${t}）の期間は決断より見直しを。棚卸ししておくと、運が戻った時にスッと動き出せます。`
  ], seed, "tcadv")(tenchusatsu));

  const onePointAdvice = adviceParts.join("\n\n");

  return {
    personality,
    lifeFlow,
    effortType,
    work: `${workRank}（${workScore}点）`,
    workSimple: workSoft,
    marriage: `${marriageLevel}（${marriageScore}点）`,
    marriageSimple: marriageSoft,
    affair: `${affairLevel}（${affairScore}点）`,
    affairSimple: affairSoft,
    popularity: `異性から${mote.oppositeRank.rank}・同性から${mote.sameRank.rank}（異性${mote.oppositeScore}点・同性${mote.sameScore}点）`,
    popularitySimple: `異性からは${mote.oppositeRank.rank}、同性からは${mote.sameRank.rank}くらいの印象`,
    health: healthSummary,
    turningPoints: tpSummary,
    tenchu,
    onePointAdvice
  };
}

function analyzeYinYang(pillars) {
  const allPillars = ["year", "month", "day", "hour"].filter(k => pillars[k]);
  let yangCount = 0, yinCount = 0;
  allPillars.forEach(k => {
    const p = pillars[k];
    if (stems.indexOf(p.stem) % 2 === 0) yangCount++; else yinCount++;
    if (branches.indexOf(p.branch) % 2 === 0) yangCount++; else yinCount++;
  });
  const total = yangCount + yinCount;
  let summary;
  if (yangCount >= total * 0.7) summary = "陽が非常に多く、積極的で行動力のある性格。ただし強気すぎる面が出ることも。";
  else if (yangCount >= total * 0.55) summary = "陽がやや多く、基本的には積極的。状況に応じて受動的にもなれる柔軟さがある。";
  else if (yinCount >= total * 0.7) summary = "陰が非常に多く、受動的で慎重な性格。しかし内面に強い情熱を秘めている。";
  else if (yinCount >= total * 0.55) summary = "陰がやや多く、慎重で思慮深い。行動する前に熟考するタイプ。";
  else summary = "陰陽のバランスが良く、状況に応じて積極的にも受動的にもなれる柔軟な性格。";
  return { yangCount, yinCount, summary };
}

function analyzeSpecialRelations(pillars) {
  const results = [];
  const allPillars = ["year", "month", "day", "hour"].filter(k => pillars[k]).map(k => ({ key: k, ...pillars[k] }));
  for (let i = 0; i < allPillars.length; i++) {
    for (let j = i + 1; j < allPillars.length; j++) {
      const a = allPillars[i];
      const b = allPillars[j];
      const branchDiff = (branches.indexOf(b.branch) - branches.indexOf(a.branch) + 12) % 12;
      if (branchDiff === 6) {
        results.push({ name: `${a.key}柱×${b.key}柱 対冲`, type: "冲", text: "正面衝突の関係。予期しない変化や摩擦が起きやすい組み合わせ。" });
      }
      if (branchDiff === 0) {
        results.push({ name: `${a.key}柱×${b.key}柱 自刑`, type: "刑", text: "同じ地支が重なり、自分自身との葛藤が生じやすい組み合わせ。" });
      }
      if ([4, 8].includes(branchDiff)) {
        results.push({ name: `${a.key}柱×${b.key}柱 三合候補`, type: "合", text: "協力関係の候補。三つ揃うと強力な協力関係が生まれる。" });
      }
    }
  }
  return results;
}

function buildLifeChronology(taiun, turningPoints, healthRisk, marriageScore, affairScore, workEx, seimeiResult, tenchusatsu, birthYear, gender, day, currentAge, mote, isDoubleEn) {
  const stages = [];

  // 健康リスクTOP3（高危険の上位3件のみ）
  const top3HealthRisks = (healthRisk.yearRisks || [])
    .filter(r => r.level === "高危険" && r.majorDiseases && r.majorDiseases.length > 0)
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 3);

  let hardMarryShown = false;
  taiun.periods.forEach((p, idx) => {
    if (p.age >= 90) return;
    const ageFrom = p.age;
    const ageTo = p.ageTo;
    const yearFrom = birthYear + ageFrom;
    const yearTo = birthYear + ageTo;
    const star = getMainStar(day.stem, p.stem);
    const isTenchu = isTenchusatsuYear(p.branch, tenchusatsu);

    const events = [];

    if (idx === 0 && ageFrom <= 20) {
      events.push({ icon: "school", text: "学生時代・人格形成期" });
    }

    // 星ごとの運勢と具体的な出来事
    const starEvents = {
      "禄存星": { text: "家庭運・パートナーシップ運が上昇。結婚や家庭を築くのに良い時期", marriage: true },
      "司禄星": { text: "コツコツ積み重ねる時期。地道な努力が財産になる", save: true },
      "石門星": { text: "人脈が広がる時期。新しいコミュニティで活躍", network: true },
      "玉堂星": { text: "学習・資格運が好調。専門性を深めて評価アップ", study: true },
      "牽牛星": { text: "社会的責任・名誉運が上昇。地位が上がる", promotion: true },
      "貫索星": { text: "独立・自立運。自分の道を切り開く", independence: true },
      "調舒星": { text: "感受性が鋭くなる一方、人間関係で孤立しやすい", caution: true },
      "龍高星": { text: "現状を壊して新しい道を切り開く変革期。転職や独立のチャンス", jobChange: true },
      "車騎星": { text: "行動力が高まるが、摩擦や衝突に注意", action: true }
    };
    const starInfo = starEvents[star];
    if (starInfo) {
      events.push({ icon: "star", text: starInfo.text });
    }

    if (isTenchu) {
      events.push({ icon: "warning", text: "天中殺期間。大きな決断（結婚・転職・起業）は少し待って、整理と準備の時間に" });
    }

    // 結婚の時期（20〜50歳の範囲で判定）
    const moteScore = mote ? mote.oppositeScore : 50;
    const canMarry = moteScore >= 35 && marriageScore >= 35;
    const easyMarry = moteScore >= 60 && marriageScore >= 55;
    const inMarriageRange = ageTo >= 20 && ageFrom <= 50;

    if (inMarriageRange) {
      if (canMarry) {
        if (isDoubleEn) {
          if (easyMarry) {
            // 二度縁＋モテ度高：1回目も2回目も結婚する
            if (starInfo && starInfo.marriage && !isTenchu) {
              events.push({ icon: "heart", text: "【1回目の結婚】のベストタイミング。若い頃の縁を大切に" });
            }
            if (ageFrom <= 29 && !isTenchu) {
              events.push({ icon: "heart", text: "【1回目の結婚】早めの結婚適齢期。出会いのチャンスが多い" });
            }
            if (ageFrom >= 30 && ageFrom <= 45 && !isTenchu) {
              events.push({ icon: "heart", text: "【2回目の結婚】のチャンス。一度目の経験を活かし、価値観の合う相手と再婚しやすい時期" });
            }
          } else {
            // 二度縁＋モテ度普通：1回目は実現せず、2回目のみ結婚
            if (ageFrom >= 30 && ageFrom <= 45 && !isTenchu) {
              events.push({ icon: "heart", text: "【2回目の結婚】のチャンス。若い頃の縁は実らなかったが、30代以降に価値観の合う相手と結婚しやすい時期" });
            }
          }
        } else {
          // 通常：1回の結婚時期
          if (easyMarry) {
            if (starInfo && starInfo.marriage && !isTenchu) {
              events.push({ icon: "heart", text: "結婚のベストタイミング。良縁に恵まれやすく、家庭を築くのに最適な時期" });
            }
            if (ageFrom <= 29 && !isTenchu) {
              events.push({ icon: "heart", text: "早めの結婚適齢期。出会いのチャンスが多く、若くして結婚に至りやすい" });
            }
            if (ageFrom >= 28 && ageFrom <= 35 && !isTenchu) {
              events.push({ icon: "heart", text: "結婚のチャンス続行。理想の相手に出会いやすい時期" });
            }
          } else {
            if (starInfo && starInfo.marriage && !isTenchu) {
              events.push({ icon: "heart", text: "結婚のチャンス。縁を大切にすれば家庭を築ける時期" });
            }
            if (ageFrom >= 25 && ageFrom <= 35 && !isTenchu) {
              events.push({ icon: "heart", text: "結婚を意識する時期。自分から積極的に出会いの場に出ることで縁が結ばれる" });
            }
            if (ageFrom >= 35 && ageFrom <= 45 && !isTenchu) {
              events.push({ icon: "heart", text: "遅めの結婚のチャンス。焦らず、価値観の合う相手を見つける時期" });
            }
          }
        }
      } else {
        const hardMarry = marriageScore < 30 || (moteScore < 25 && marriageScore < 40);
        if (hardMarry) {
          if (!hardMarryShown) {
            events.push({ icon: "alert", text: "結婚はかなり難しい運。無理に縁を追うより、結婚しない生き方も選択肢に入れて、自分らしい幸せを設計するのが吉" });
            hardMarryShown = true;
          } else {
            events.push({ icon: "heart", text: "結婚より自分の道を優先する時期。仲間や趣味との絆を深めると心が満たされる" });
          }
        } else {
          events.push({ icon: "heart", text: "結婚は縁遠い時期。趣味や仕事に打ち込み、自分の時間を大切にするのが吉" });
        }
      }
    }

    // 浮気の時期（より具体的）
    if (starInfo && (star === "鳳閣星" || star === "車騎星") && !isTenchu) {
      if (affairScore >= 45) {
        events.push({ icon: "alert", text: "異性からのアプローチが増え、浮気の誘惑が生じやすい時期" });
      }
    }
    if (ageFrom >= 25 && ageTo <= 45 && affairScore >= 80) {
      events.push({ icon: "alert", text: "浮気リスクが非常に高い時期。誘惑を避け、パートナーとの時間を大切に" });
    }
    if (ageFrom >= 25 && ageTo <= 45 && affairScore >= 65 && affairScore < 80) {
      events.push({ icon: "alert", text: "浮気リスクが高まりやすい時期。異性との距離感に注意" });
    }
    if (ageFrom >= 30 && ageTo <= 50 && affairScore >= 45 && affairScore < 65) {
      events.push({ icon: "alert", text: "浮気の誘惑がちらつく時期。自制心を保ち、家庭を守る意識が大切" });
    }

    // 転職・仕事の時期（より具体的）
    if (starInfo && starInfo.jobChange && !isTenchu) {
      events.push({ icon: "work", text: "転職や独立に最適な時期。現状を変える決断が良い結果を生みやすい" });
    }
    if (starInfo && starInfo.independence && !isTenchu) {
      events.push({ icon: "work", text: "独立・起業のチャンス。自分の力で道を切り開く決断の時期" });
    }
    if (starInfo && starInfo.promotion && !isTenchu) {
      events.push({ icon: "work", text: "昇進・昇格のチャンス。管理職やリーダー役を任されやすい" });
    }
    if (starInfo && starInfo.study && !isTenchu) {
      events.push({ icon: "work", text: "資格取得やスキルアップに最適。専門性を高めて転職や昇進につなげる" });
    }
    if (ageFrom >= 25 && ageTo <= 45 && !isTenchu) {
      events.push({ icon: "work", text: `仕事運：${workEx.rank}（${workEx.score}点）` });
    }
    if (ageFrom >= 28 && ageTo <= 50 && !isTenchu) {
      events.push({ icon: "work", text: "転職を検討するなら天中殺明け後が有利。準備期間として資格取得を進めるのが吉" });
    }
    if (isTenchu && ageFrom >= 25 && ageTo <= 55) {
      events.push({ icon: "work", text: "転職・独立は避けるべき時期。今の職場で実力を蓄えることに専念" });
    }

    // ターニングポイント
    turningPoints.filter(tp => tp.age >= ageFrom && tp.age <= ageTo).forEach(tp => {
      const labelMap = {
        "大運切り替わり": "運気の切り替わり",
        "天中殺開始": "天中殺の開始",
        "天中殺終了": "天中殺の明け（チャンスが動き出す）",
        "運気の好転": "運気の好転",
        "運気の転換": "運気の転換",
        "60年周期の大転換": "60年周期の大転換",
        "律音": "人生の分岐点（律音）",
        "大半会": "飛躍の年（大半会）",
        "納音": "統合の年（納音）",
        "天剋地冲": "大変化の年（天剋地冲）",
        "三合会局": "大成のチャンス（三合会局）",
        "方三位": "専門性が評価される年（方三位）"
      };
      const label = labelMap[tp.type] || tp.type;
      const evText = tp.events ? tp.events[0] : "";
      events.push({ icon: "turning", text: `${tp.age}歳（${tp.year}年）${label}${evText ? "：" + evText : ""}` });
    });

    // 健康リスク（TOP3のみ）
    top3HealthRisks.filter(hy => hy.year >= yearFrom && hy.year <= yearTo).forEach(hy => {
      const disease = hy.majorDiseases && hy.majorDiseases[0] ? hy.majorDiseases[0].diseases.split("・")[0] : "健康リスク";
      events.push({ icon: "health", text: `${hy.year}年（${hy.age}歳）頃に健康リスク上昇：${disease}に注意` });
    });

    stages.push({
      ageFrom, ageTo, yearFrom, yearTo, star, isTenchu, events,
      isCurrent: currentAge >= ageFrom && currentAge <= ageTo
    });
  });

  return stages;
}
