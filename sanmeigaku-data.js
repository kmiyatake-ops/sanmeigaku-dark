// 干支・蔵干・十大主星/十二大従星データ・恋愛結婚スコア・計算ユーティリティ
// このファイルは app.js から分割。読み込み順序は index.html / sw.js / バッチスクリプトを参照。
const stems = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const branches = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
const elements = ["木", "木", "火", "火", "土", "土", "金", "金", "水", "水"];
const yinYang = ["陽", "陰", "陽", "陰", "陽", "陰", "陽", "陰", "陽", "陰"];
const branchElements = { 子: "水", 丑: "土", 寅: "木", 卯: "木", 辰: "土", 巳: "火", 午: "火", 未: "土", 申: "金", 酉: "金", 戌: "土", 亥: "水" };
// 二十八元表（高尾式）: 各地支の蔵干を「前節入りからの日数」で判定（初元→中元→本元の順）
const zoukanTable = {
  子: [{ upTo: Infinity, stem: "癸" }],
  丑: [{ upTo: 9, stem: "癸" }, { upTo: 12, stem: "辛" }, { upTo: Infinity, stem: "己" }],
  寅: [{ upTo: 7, stem: "戊" }, { upTo: 14, stem: "丙" }, { upTo: Infinity, stem: "甲" }],
  卯: [{ upTo: Infinity, stem: "乙" }],
  辰: [{ upTo: 9, stem: "乙" }, { upTo: 12, stem: "癸" }, { upTo: Infinity, stem: "戊" }],
  巳: [{ upTo: 7, stem: "戊" }, { upTo: 14, stem: "庚" }, { upTo: Infinity, stem: "丙" }],
  午: [{ upTo: 19, stem: "己" }, { upTo: Infinity, stem: "丁" }],
  未: [{ upTo: 9, stem: "丁" }, { upTo: 12, stem: "乙" }, { upTo: Infinity, stem: "己" }],
  申: [{ upTo: 7, stem: "戊" }, { upTo: 14, stem: "壬" }, { upTo: Infinity, stem: "庚" }],
  酉: [{ upTo: Infinity, stem: "辛" }],
  戌: [{ upTo: 9, stem: "辛" }, { upTo: 12, stem: "丁" }, { upTo: Infinity, stem: "戊" }],
  亥: [{ upTo: 12, stem: "甲" }, { upTo: Infinity, stem: "壬" }]
};

function getZoukan(branch, daysSinceSetsuiri) {
  const segments = zoukanTable[branch];
  for (const seg of segments) {
    if (daysSinceSetsuiri <= seg.upTo) return seg.stem;
  }
  return segments[segments.length - 1].stem;
}
const starNames = ["貫索星", "石門星", "鳳閣星", "調舒星", "禄存星", "司禄星", "車騎星", "牽牛星", "龍高星", "玉堂星"];
const energyStars = [
  { name: "天報星", score: 3, text: "変化変容・気分屋・多芸多才の星。前世〜胎児期の無限の可能性を秘め、変化の多い運勢を持つ。一般的に大きな方向転換でも些細なことと受け入れ、刺激的なことが好きでちょっとやそっとのことでは動じない。同じ環境に長く留まれず、気持ちの変化が激しく周囲が根を上げるほどの気分屋。一般常識では理解できない不思議な感性を持ち、多方向に大きな可能性を秘める。器用貧乏と継続不能がネックだが、一つに絞れば大金を稼ぐ可能性も。無自覚・無反省な言動になりやすいので注意。" },
  { name: "天印星", score: 6, text: "かわいい・ユーモア・平穏・受け身の星。現世〜赤児期のエネルギーで、無邪気さとユーモアがありいるだけで人を明るくさせる。これほど人に好かれる星はなく、努力しなくても人の心を掴んで助けてもらえる。人との縁が常にあり、対人トラブルはほとんどない。過去や未来ではなく現在にフォーカスし、いま楽しいこと・やりたいことに忠実。あわてんぼうでミスは多いが憎めない愛されキャラ。援助運・引き立て運が強く、受け身でも人の力を借りて大成できる。「養子星」でもあり養子縁に縁がある。" },
  { name: "天貴星", score: 9, text: "学び・品位・お洒落の星。現世〜幼年期のエネルギーで、好奇心が旺盛で学ぶことに熱心。学んだことを人に伝えていく運勢を持つ。純粋に物事や人に向き合い、人を疑うことを知らない。自意識が高く人の目を気にするため、社会的に良くないことを徹底的に守り品位を保つ。徳の高さから常識人からの支持は高いが、反骨精神の強い人からは疎まれる。人には平等に接するべきという考えで人脈は広い。情深く現実味に欠け、考えが甘く打たれ弱い。人に騙されやすいので、信頼できる現実的な友人や家族に守ってもらうべき。向上心が強く古くからあるものや社会に浸透した概念を学ぶ保守派。美的感覚に優れファッションや芸術にも強い。金銭感覚は疎くどんぶり勘定。" },
  { name: "天恍星", score: 7, text: "奔放・タレント性・夢・恋愛の星。現世〜青少年期のエネルギーで、思春期の子どものように夢追い人で派手なものに関心がある。人との関わりの中で華々しく生きる運勢。自分に正直に生き、常に新しいものや人を求めて動く。自立心と反抗心があり一か所に縛られない。派手なもの好きで華やかな雰囲気と色気で人を魅了。夢を追うため現実味には欠け、理想と現実のギャップに悩み苦労する。キラキラしたものに憧れる感性はクリエイティブな世界や人の憧れの存在へ導く。「離郷の星」と呼ばれ遠くに羽ばたく人が多い。恋愛魅力度ナンバーワンでモテるが、束縛を嫌い移り気な面も。金運は強く一定水準以上の稼ぎに恵まれる。" },
  { name: "天南星", score: 10, text: "推進力・反骨精神・正義感の星。現世〜青年期のエネルギーで、成人したばかりのように自分と社会に夢を持って勢いのまま突き進む。恐れを知らず果敢に道を切り開き、反骨精神も旺盛なので難しそうなことにほど熱意がみなぎる。前人未到の地を開拓する才がある。正義感が強く年上や偉い人にも構わず白黒つけたがる。正義感が強すぎて批判的な態度やストレートすぎる言葉で周囲を傷つけることも。一本気で不器用、複数のことを同時にしたり複雑なことを落ち着いて考えたりするのは苦手。エネルギー消費も激しい。言語化が得意で雄弁、度胸と言葉を使う職に適性。恋愛は追うタイプで手に入らない人にほど闘志を燃やす。" },
  { name: "天禄星", score: 11, text: "堅実・安定的・冷静・理論的の星。現世〜壮年期のエネルギーで、年齢を重ねた人生経験豊富な人のように状況を冷静に見極めて安定的な生活を送る。落ち着いてどっしりとした風格を持ち、若くても大人びた重厚感がある。同年代とはしゃぐより年上や年配との交流が多い。平和で健康的、ミスや無理のない道筋を大事にし計画通りに事を運ぶ。論理的思考に基づいて意思決定し、トラブルに巻き込まれることが非常に少ない。鋭い観察眼を持ち相談事に乗ることも多く人から頼られる。責任感があり引き受けたことを投げ出さず、穏やかな性格で厚い信頼を受ける。慎重派でリスクのあるものには手を出さず、行動のテンポはゆっくりだが着実に成果を出す。サポート役やスペシャリストに向く。恋愛も慎重で友達付き合いから発展することが多い。金運は波が少なく積み上げで財を大きくする。" },
  { name: "天将星", score: 12, text: "王様的・精神力・創始者の星。現世〜頭領期のエネルギーで、経験を積んできた50代のように実力と自信、人を支える力を持ち上に立つ。十二大従星の中で一番強いエネルギーを持つ。人を率いて新しいことを始める能力があり、責任感のある立場につくことが多くリーダーや大黒柱として何かを背負える力強さがある。若いときの苦労が必要で、苦労・困難・人の痛み・悲しみ・喜びを知ることで優れたリーダーになる。甘やかされると有り余るエネルギーの使いどころが分からず不満と叱責で気苦労の多い人生に。人情に厚く表面上は穏やかだが、ワンマンにならなければ人から信頼され好かれる。「創始者の星」でゼロから作り上げることで大成できる大器晩成型。一つのことを極めるのが得意。恋愛では主導権を握りたがるタイプで、付き従う人には慈悲深い。面食いで釣り合いを気にする。" },
  { name: "天堂星", score: 8, text: "自制心・奥手・落ち着きの星。現世〜老人期のエネルギーで、60代のまだ若々しいが年を重ねた深みがある冷静さと安定感を持ち、縁の下の力持ち的存在に。温厚で常識人、目立つことを好まず堅実に力を磨く。自己表現が苦手でアピール下手。表面的なものより中身を重視し、地位や財にとらわれず精神的に充実した生活を送る。精神性の高さから年上と縁が深く、幅広い人と長期的で穏やかな関わりを保つ。経験値があっても人の上や前に立てる性分ではなく、補佐役で実力を発揮する。勤勉で真面目、規則が緩い環境は不向き。植物や動物、芸術を好みひとりの時間を大事にする。恋愛は引っ込み思案だが落ち着きと理解力で隠れファンがいる。愛情表現は苦手だが誠実で一途。金運は堅実にコツコツ貯めるタイプ。" },
  { name: "天胡星", score: 4, text: "ロマンチスト・音感・直感・感受性の星。現世〜病人期のエネルギーで、晩年の病床につく人が衰えない心と現実の狭間で揺れるように、自由な夢を抱くときと現実的な考えを抱くときの両極端な思考の間で揺れ動く。丈夫な体ではないが病気になりやすいわけではない。空想を抱いて夢に生きる人で、夢を現実化する才能がある。夢が叶って自分の利になるかは保証されないが、夢を与える人はどの世界でも必要なので居場所はある。純粋な心を持ち人と争うことを好まない。崇高な精神力で人を信じるが、感受性が強いので人の嘘には敏感。嘘をつく人からはすぐに離れる。切り替えが早くひとりの時間を大切にする。人の痛みや不調に敏感で親切、しっとりとした雰囲気でモテる。体が頑丈ではないので健康知識が高くなる傾向。感性が鋭く美意識があり、特に音に関する感性が優れ音感やリズム感に長ける。芸術の分野に縁がある。" },
  { name: "天極星", score: 2, text: "柔軟性・お人好し・解放・無欲の星。あの世〜死人期のエネルギーで、霊魂となった人のように自由かつ柔軟に飛び回る。現世から解放された自由人というポジティブな意味を持つ。欲望や喜怒哀楽、愛憎といった現世の欲から解き放たれた感覚の持ち主で、損得勘定を考えず水のように自然な流れに任せて柔軟に生きる。無欲な心はかえって強靭な精神を生み、どんな環境にも馴染む。人とも柔軟に関わり無理のない範囲で相手に合わせ、人に執着しないからこその立ち振る舞い。差別や区別もしない。鋭い感覚を持ち霊感を持つ人もおり、感性を磨いて特殊技能の世界で生きることも可能。環境を選ばずその場に馴染み、意固地な考えを持たず早い切り替えができるのでストレスをため込みづらい。第六感のような感覚に優れ、芸術や学術、哲学と相性が良い。手先が器用で創作や技術系にも向く。恋愛はフットワークが軽く流されやすい。しがらみを嫌い自分から結婚に動くことはない。" },
  { name: "天庫星", score: 5, text: "凝り性・頑固・歴史の星。あの世〜入墓期のエネルギーで、祖先との縁が強く墓守りとしての使命を持つ。祖先に守られて生き安定した環境に長く身を置く運勢。一つのことに深く熱中する凝り性で、正直さと頑固さのある性格。どっしりとして困難が立ちはだかってもしぶとく耐える。世渡り上手ではないが正直で純粋なので嫌われず孤立もしない。深く長く人付き合いをし、一度濃密な関りを持った人からの信頼は厚い。祖先との縁が強く供養をしっかりしていればピンチの時にサポートが入りどん底を経験することはない。物事をとことん詰める探求心があり関心あるものはすべて知り尽くすプロフェッショナル。特に古いものに関心があり歴史や古典の知識が深い。頑固で真面目で文化に強く文章や土地にも適性。社交性には欠けるが個性を磨き価値を高めることで周囲から求められる。恋愛は古風で浮ついていない人を好み、待ちの姿勢で付き合うと恋人一筋。金運は遺産や土地を引き継ぐタイプで時間をかけて確実に財を積み上げる。" },
  { name: "天馳星", score: 1, text: "活動家・ひらめき・救急・無欲の星。あの世〜彼岸期のエネルギーで、天の正解を馳ける存在のように俊敏で常に活動的。行動力と瞬発力のある活動的な人で、忙しくしていることが性に合っておりじっとはできない。土壇場に強くいざというときの底力は計り知れない。困難に立ち向かうことを楽しみの一つとして恐れずに向かっていく。地位や名誉、財産には無欲でお金が絡むからという理由では行動しない。お人好しで情に厚く人のために動き、報いを求めず優しさをふりまき感謝されるのもそこそこに次の目的地へ去っていく。爽やかさがあり好かれるが行動のテンポが早すぎて人はついてこれず一人行動が多くなり孤独を抱えやすい。スピードと量をまかなう活動的でスケジュールを詰め込み多忙な生活を好む。同時に複数の仕事を振られると燃え見事にこなす。追い込まれたときほど本領を発揮しタフで瞬発力がある。腰を据えて長期間同じことは向かず持続力には欠ける。恋愛はひらめきで始まり行動は早くせっかち。自由や行動を制限されるのが苦手。金運は無欲だが人のために動くことで稼げ、一発逆転的な稼ぎ方に適性。" }
];
const starTexts = {
  貫索星: {
    balanced: "自立心と頑固さ。内面のバランスが自立心を確固たるものにし、人の忠告も柔軟に取り入れられる。",
    moderate: "自立心と頑固さ。自分軸は強いが、人の忠告を聞かないと同じ失敗を繰り返す。",
    imbalanced: "自立心と頑固さ。内面の偏りが自我を硬化させ、孤立と独善が加速しやすい。"
  },
  石門星: {
    balanced: "協調と政治力。内面のバランスが社交性を円滑にし、本物の人脈を築ける。",
    moderate: "協調と政治力。人脈を作れるが、迎合しすぎると中身のない八方美人になる。",
    imbalanced: "協調と政治力。内面の偏りが対人関係のムラを生み、特定のタイプに依存した人脈しかできない。"
  },
  鳳閣星: {
    balanced: "自然体と表現。内面のバランスが表現力を豊かにし、場を自然に明るくする。",
    moderate: "自然体と表現。ゆるさは魅力だが、危機感が薄いと怠慢に見える。",
    imbalanced: "自然体と表現。内面の偏りが感情の波を激化させ、明るさと虚無感の落差が大きくなる。"
  },
  調舒星: {
    balanced: "感性と孤高。内面のバランスが感性を研ぎ澄まし、孤独を創造力に変える。",
    moderate: "感性と孤高。鋭い美意識は武器だが、被害者意識が強いと才能が刺々しさに変わる。",
    imbalanced: "感性と孤高。内面の偏りが感受性を過敏にし、世界全体が敵に見える孤独に沈みやすい。"
  },
  禄存星: {
    balanced: "包容と奉仕。内面のバランスが奉仕精神を純粋にし、見返りを求めない本物の優しさを発揮する。",
    moderate: "包容と奉仕。面倒見は良いが、承認欲求で尽くすと利用されやすい。",
    imbalanced: "包容と奉仕。内面の偏りが承認欲求を肥大化させ、尽くすことで自分を保つ依存状態に陥る。"
  },
  司禄星: {
    balanced: "堅実と蓄積。内面のバランスが堅実さを安定感に変え、長期的な信頼を築ける。",
    moderate: "堅実と蓄積。安定志向は強みだが、変化を拒むと機会を失う。",
    imbalanced: "堅実と蓄積。内面の偏りが変化への恐怖を極限化し、現状維持に執着して成長が止まる。"
  },
  車騎星: {
    balanced: "行動と競争。内面のバランスが行動力に持続力を与え、感情に流されない突破を実現する。",
    moderate: "行動と競争。突破力はあるが、短気だと人間関係を壊す。",
    imbalanced: "行動と競争。内面の偏りが短気と攻撃性を増幅し、周囲を巻き込む爆発を起こしやすい。"
  },
  牽牛星: {
    balanced: "責任と名誉。内面のバランスが品格を内面から支え、真の尊敬を集める。",
    moderate: "責任と名誉。品格を重んじるが、見栄で動くと本質を見失う。",
    imbalanced: "責任と名誉。内面の偏りが面目への執着を強め、見栄と実力の乖離が目立つようになる。"
  },
  龍高星: {
    balanced: "改革と冒険。内面のバランスが独創性を安定した変革力に変え、継続的な革新を実現する。",
    moderate: "改革と冒険。独創性は高いが、飽きて壊すだけなら信用されない。",
    imbalanced: "改革と冒険。内面の偏りが衝動性を極限化し、離脱を繰り返し落ち着きに欠ける傾向になる。"
  },
  玉堂星: {
    balanced: "知性と伝統。内面のバランスが知性を実践力に結びつけ、学んだことを現実で活かせる。",
    moderate: "知性と伝統。学習力は強いが、理屈で逃げると現場感覚が育たない。",
    imbalanced: "知性と伝統。内面の偏りが理屈への依存を深め、頭でっかちで行動できない評論家タイプになる。"
  }
};

// 相性鑑定用：Aから見たBの主星が表す「相手の存在感」
const starRelationTexts = {
  貫索星: {
    good: "自分の軸を曲げない人。頼りになるが、譲らない頑固さにイライラすることも。",
    moderate: "一人で生きられる強さがある。ただ、自分のやり方を押し通すので、歩み寄りが必要な場面で壁になる。",
    bad: "頑固で自分の世界に閉じこもる。話し合いが成立しないことが最大のストレス。"
  },
  石門星: {
    good: "誰とでも打ち解ける社交的な人。一緒にいて安心感がある。",
    moderate: "人当たりが良いが、誰にでも優しいので「自分だけ特別」感が出にくい。",
    bad: "八方美人で本音が見えない。自分の気持ちより空気を読むため、信頼しづらい。"
  },
  鳳閣星: {
    good: "一緒にいて楽しくリラックスできる。ムードメーカー的存在。",
    moderate: "明るくて楽しいが、危機感が薄く責任を先延ばしにする傾向がある。",
    bad: "ゆるすぎて頼りにならない。いざという時に逃げるのではないか不安になる。"
  },
  調舒星: {
    good: "ミステリアスで惹きつけられる。一緒に深い世界を味わえる特別な人。",
    moderate: "鋭い感性は魅力的だが、繊細すぎて気を使う。機嫌の波に振り回されやすい。",
    bad: "感情の波が激しく、何が気に入らないのか分からない。一緒にいて疲れる。"
  },
  禄存星: {
    good: "包容力があって安心する。尽くしてくれる優しさに癒やされる。",
    moderate: "面倒見は良いが、全員に優しいので独占感を持ちにくい。",
    bad: "見返りを求めて尽くす傾向がある。「やってあげた」が重荷になる。"
  },
  司禄星: {
    good: "堅実で信頼できる。地に足がついた生活感に安心感を覚える。",
    moderate: "安定志向は嬉しいが、変化を嫌うので新しいことを始めにくい。",
    bad: "保守的すぎて冒険がない。堅苦しさが息苦しく感じる。"
  },
  車騎星: {
    good: "さっぱりして裏表がない。情に厚く、損得抜きで付き合える。",
    moderate: "ストレートで分かりやすいが、短気な面に振り回される。",
    bad: "感情的で爆発しやすい。言い争いが多く、穏やかな時間が少ない。"
  },
  牽牛星: {
    good: "真面目で品がある。知的な会話ができ、尊敬できる相手。",
    moderate: "品格はあるが、見栄を気にするので素の自分を見せにくい。",
    bad: "プライドが高すぎて素直になれない。意地を張り合って溝が深まる。"
  },
  龍高星: {
    good: "予測不能で刺激的。一緒にいると日常が冒険になる。",
    moderate: "独創性は魅力的だが、飽きっぽくて継続力がない。",
    bad: "自由奔放すぎて信用できない。いつ離れていくか不安がつきまとう。"
  },
  玉堂星: {
    good: "知的で落ち着いている。話が通じ、精神的に深いつながりを感じる。",
    moderate: "学習力はあるが、理屈っぽくて感情のやり取りが希薄になりがち。",
    bad: "頭でっかちで現場感覚がない。理論ばかりで行動が伴わない。"
  }
};

// === 五行バランス判定ヘルパー ===
// countsから五行の偏りを判定し、テキスト選択に使用するタイプを返す
function getBalanceType(counts) {
  const vals = Object.values(counts);
  const balance = Math.max(...vals) - Math.min(...vals);
  if (balance <= 1) return "balanced";
  if (balance <= 3) return "moderate";
  return "imbalanced";
}
// テキストが文字列ならそのまま返し、オブジェクトならbalanceTypeに応じたテキストを返す
function pickByBalance(text, balanceType) {
  if (typeof text === "string") return text;
  if (text === null || text === undefined) return "";
  return text[balanceType] || text.moderate || text.balanced || "";
}

const tenchusatsuMap = ["戌亥", "申酉", "午未", "辰巳", "寅卯", "子丑"];

// === 結婚・離婚・浮気（不倫）鑑定用データ ===
// 陰陽ペア（同じ五行の陽干支×陰干支）: 二度縁（二度の結婚運）の判定に使用
const yinYangPairStar = {
  貫索星: "石門星", 石門星: "貫索星",
  鳳閣星: "調舒星", 調舒星: "鳳閣星",
  禄存星: "司禄星", 司禄星: "禄存星",
  車騎星: "牽牛星", 牽牛星: "車騎星",
  龍高星: "玉堂星", 玉堂星: "龍高星"
};

// 配偶者宮（日支）の十二大従星が示す家庭運の傾向
const spouseEnergyTexts = {
  天報星: { balanced: "家庭に落ち着きが出にくいが内面のバランスがきまぐれを抑え、パートナーを振り回さない。不安も軽度に抑えられる。", moderate: "家庭に落ち着きが出にくく、きまぐれで気分が変わりやすい。本人は無自覚だが、パートナーは振り回されやすい。不安に襲われた時は「大丈夫」と根拠を示して支えることが一番の良薬。", imbalanced: "内面の偏りがきまぐれを極限化し、家庭内で気分が変わりやすくパートナーを振り回しがち。" },
  天印星: { balanced: "配偶者や家庭環境に適応しやすい。内面のバランスが主体性も保ち、依存癖を抑えて家庭運を安定させる。", moderate: "配偶者や家庭環境に適応しやすいが、中身が環境で決まるため自分の意志が薄れやすい。依存癖が出ると関係が冷める。今を堅実に生きることで家庭運は安定する。", imbalanced: "内面の偏りが依存癖を極限化し、自分の意志が薄れやすく関係が冷めやすい。" },
  天貴星: { balanced: "配偶者にも品を求めやすいが内面のバランスがプライドを適度に保ち、気負いで隠さずに済む。", moderate: "配偶者にも品や見栄を求めやすい。プライドの裏側に弱さと不安があり、気負いで隠そうとする。従順さは自信のなさから来るもので、成長とともに変化する。", imbalanced: "内面の偏りがプライドを極限化し、気負いで弱さを隠し独善的になりやすい。" },
  天恍星: { balanced: "外の刺激に気持ちが向きやすいが内面のバランスが落ち着く力も与え、マンネリを適度に解消できる。", moderate: "家庭より外の刺激に気持ちが向きやすい。落ち着くと居心地の悪さを感じ、脱皮したくなる想念が湧く。マンネリを最も嫌い、冒険心が家庭を離れる方向に働く。", imbalanced: "内面の偏りが刺激への欲求を極限化し、冒険心が家庭を離れる方向に働きやすい。" },
  天南星: { balanced: "家庭内でも前進・変化を求める。内面のバランスが不器用さを柔軟性で補い、摩擦を減らして長く続く関係を作る。", moderate: "家庭内でも前進・変化を求める。自分を曲げられない不器用さが摩擦を生むが、一本気な性質は長く続く関係を作る。安定を窮屈に感じると外へ目が向く。", imbalanced: "内面の偏りが不器用さを極限化し、摩擦が増えやすく安定を窮屈に感じて外へ目が向きやすい。" },
  天禄星: { balanced: "家庭を守る堅実さと生存本能が基盤。内面のバランスが安全策と適度な刺激のバランスを取り、家庭運を安定して築く。", moderate: "家庭を守る堅実さと生存本能が基盤。健康と経済の安定を最優先し、地味な積み重ねで家庭運を築く。ただし安全策に逃げて刺激不足になりやすい。", imbalanced: "内面の偏りが安全策への逃避を極限化し、刺激不足で家庭運が停滞しやすい。" },
  天将星: { balanced: "家庭でも主導権を握りたがる。内面のバランスが自我を健全なリーダーシップに変え、家庭運や子供運にも良い影響を与える。", moderate: "家庭でも主導権を握りたがる。自我と頑固さが極めて強く、自分の意志を押し通す。強すぎるエネルギーが家庭運や子供運に影響することも。高い教養で自我に出処進退が加わると安定する。", imbalanced: "内面の偏りが自我を極限化し、強すぎるエネルギーが家庭運や子供運に影響を与えやすくなる。" },
  天堂星: { balanced: "家庭では落ち着いた観察者で自制心が強い。内面のバランスが適度な自己主張も可能にし、相手の寂しさを防ぐ。", moderate: "家庭では落ち着いた観察者で自制心が強い。一歩下がって相手を立てるが、底には単独行動を好む頑固さがある。同年代・同性の環境では居心地の悪さを感じ、冷めた態度が続くと相手が寂しさを覚える。", imbalanced: "内面の偏りが自制心を行き過ぎさせ、冷めた態度が続き相手が寂しさを覚えやすい。" },
  天胡星: { balanced: "家庭内でも繊細だが内面のバランスが現実感覚を保ち、周囲と足並みを揃えられる。希望を持ち続けられる。", moderate: "家庭内でも繊細で現実を居場所にできない。時間を超越した発想で周囲と足並みが揃わず孤独感を感じやすい。希望が燃料なので未来が閉ざされると外に慰めを求める危険がある。", imbalanced: "内面の偏りが現実逃避を極限化し、未来が閉ざされると外に慰めを求めて家庭が不安定になりやすい。" },
  天極星: { balanced: "環境に合わせて心を作るため家庭に適応する。内面のバランスが主体性も与え、環境が揺らぐ時にも立て直せる。", moderate: "環境に合わせて心を作るため、結婚相手や家庭環境に適応するが主体性が薄い。環境が持続すると出来上がった思考や行動パターンを繰り返し、発想の転換がきかない。環境が揺らぐと立て直す力が弱い。", imbalanced: "内面の偏りが環境依存を極限化し、環境が揺らぐと立て直す力が失われやすい。" },
  天庫星: { balanced: "家庭に執着し過去を引きずりやすい。内面のバランスが執着を健全な深掘りに変え、家族との協調も保つ。", moderate: "家庭に執着し過去を引きずりやすい。自分で決めた道を突き進む頑固さで、連結のない思考が家族との協調を難しくする。二度目の家庭を持つ宿命とも言われる。", imbalanced: "内面の偏りが執着を極限化し、連結のない思考で家族との協調が崩れやすい。" },
  天馳星: { balanced: "家庭内でも瞬発的だが内面のバランスが点的今の連続にまとまりを与え、継続的な関係設計を可能にする。", moderate: "家庭内でも瞬発的・気分屋で、点的今の連続でまとまりを作れない。動けない環境だと健康を損ないやすい。継続的な関係設計を怠ると家庭が不安定になりやすい。", imbalanced: "内面の偏りが分裂を極限化し、まとまりがなく継続的な関係設計ができず家庭が不安定になりやすい。" }
};

// 十大主星別の恋愛傾向（本質・人生観を表す中央の主星を基準に判定）
const loveTendencyTexts = {
  貫索星: {
    balanced: "一途で情熱的。内面のバランスが束縛を適度に緩め、お互いの自立を尊重できるパートナーシップを築ける。",
    moderate: "一途で情熱的。好きになったら真っ直ぐに気持ちを伝えます。束縛を嫌う一方で、自分も相手を束縛しがち。お互いの自立を尊重できるパートナーとの相性が良いでしょう。",
    imbalanced: "一途だが内面の偏りが独占欲を極限化し、束縛がエスカレートして相手を圧迫しがち。"
  },
  石門星: {
    balanced: "穏やかで安定した関係を築くのが得意。内面のバランスが異性の友人が多くても誤解されない距離感を保てる。",
    moderate: "穏やかで安定した関係を築くのが得意。相手の気持ちに寄り添い、自然体で付き合えるタイプです。社交的なため異性の友人が多く、パートナーから誤解されることも。",
    imbalanced: "内面の偏りが社交性をエスカレートさせ、異性の友人との距離感が曖昧になってパートナーの誤解を招きやすい。"
  },
  鳳閣星: {
    balanced: "オープンで裏表のない性格が異性からの人気を集める。内面のバランスが軽さと誠実さのバランスを取り、本物の信頼を築ける。",
    moderate: "オープンで裏表のない性格が、異性からの人気を集めます。一緒にいると楽しいと感じさせるタイプで、笑顔とユーモアで相手の心を開かせます。",
    imbalanced: "内面の偏りが軽さをエスカレートさせ、楽しさだけで関係を作って深いつながりが育たない。"
  },
  調舒星: {
    balanced: "ロマンチストで理想が高い。内面のバランスが理想と現実のギャップを埋め、深いつながりを現実でも育める。",
    moderate: "ロマンチストで、理想のパートナー像を強く持っています。表面的な関係では満足できず、精神的な深いつながりを求めます。一度恋に落ちると、激しい情熱を注ぎます。",
    imbalanced: "内面の偏りが理想を極限化し、現実のパートナーに必ず失望し、激しい情熱が執着に変わる。"
  },
  禄存星: {
    balanced: "惜しみない愛情を注ぐタイプ。内面のバランスが見返りを求めない純粋な愛情を可能にし、相手に負担をかけない。",
    moderate: "惜しみない愛情を注ぐタイプです。プレゼントやサプライズで相手を喜ばせることが大好きで、愛情表現がとてもストレート。尽くしすぎて「重い」と感じられることもあります。",
    imbalanced: "内面の偏りが愛情の重さを極限化し、尽くしすぎて相手を圧迫し、見返りがないと不満が蓄積しやすい。"
  },
  司禄星: {
    balanced: "安定した家庭的な関係を求める。内面のバランスが安定と変化のバランスを取り、マンネリを防げる。",
    moderate: "安定した家庭的な関係を求めます。派手な恋より、日常の中で信頼を積み重ねていく穏やかな愛情を好みます。安定した関係を築くのを得意とする星です。",
    imbalanced: "内面の偏りが安定への執着を強め、変化を恐れて関係がマンネリ化しやすくなる。"
  },
  車騎星: {
    balanced: "ストレートに気持ちを伝える情熱家。内面のバランスが情熱に持続力を与え、忙しくてもパートナーとの時間を大切にできる。",
    moderate: "ストレートに気持ちを伝える情熱家です。好きになったら猪突猛進で、駆け引きは得意ではありません。忙しさに追われてパートナーとの時間を疎かにしがちな面も。",
    imbalanced: "内面の偏りが情熱を短絡化させ、勢いで突っ走ってすぐ冷め、パートナーとの時間を後回しにしがち。"
  },
  牽牛星: {
    balanced: "品のある大人の恋愛を好む。内面のバランスがプライドを適度に保ちつつ素直になれる瞬間も作れる。",
    moderate: "品のある大人の恋愛を好みます。教養があり、マナーを大切にする相手に惹かれます。自分も相手も高め合える関係を理想とします。",
    imbalanced: "内面の偏りがプライドを極限化し、素直になれずすれ違いが深刻化して関係が不安定になりやすい。"
  },
  龍高星: {
    balanced: "自由を大切にし、束縛を最も嫌う。内面のバランスが自由と安定を両立し、刺激的な関係でも落としどころを見つけられる。",
    moderate: "自由を大切にし、束縛を最も嫌う主星です。国際恋愛や遠距離恋愛にも抵抗がなく、むしろ刺激的な関係を楽しみます。旅先での出会いがきっかけで恋が始まることも多いでしょう。",
    imbalanced: "内面の偏りが自由への執着を極限化し、関係が落ち着くと即座に逃げ出し、束縛されると距離を置きたくなる。"
  },
  玉堂星: {
    balanced: "知的なつながりを重視する。内面のバランスが知性を行動に結びつけ、長い時間をかけて育む愛情を行動で示せる。",
    moderate: "知的なつながりを重視するタイプです。本や映画、芸術について語り合える相手、精神的な深さを持つ相手に強く惹かれます。急な展開は苦手で、長い時間をかけて育む穏やかな愛情を好みます。",
    imbalanced: "内面の偏りが知的な会話に逃避させ、考えすぎて行動が常に遅くチャンスを逃しがち。"
  }
};

// 十大主星別の恋愛対象タイプ（本質を表す中央の主星を基準に判定）
const loveTypeTexts = {
  貫索星: {
    like: "自立していて自分の意見をしっかり持つ、ぶれない強さのある人に惹かれやすい。",
    dislike: "自分の意見を言わず周囲に合わせるだけの人。何を聞いても『みんなに合わせる』で返してくる人は、会話が深まらないので恋愛対象に入りにくい。",
    marriage: "価値観の違いを尊重し合い、お互いの自立を認め合える人。束縛せず信頼で繋がれる相手が理想。"
  },
  石門星: {
    like: "誰とでも自然に打ち解けられる、社交的で明るい人に惹かれやすい。",
    dislike: "『友達は少ない方がいい』と豪語する人や、恋人の交友関係にいちいち口出しする人。人脈は命綱なので、それを制限しようとする人は即NG。",
    marriage: "友人や家族とも良い関係を築ける、社交性を認め合えるオープンな人。"
  },
  鳳閣星: {
    like: "一緒にいて楽しい、笑わせてくれる明るい人に惹かれやすい。",
    dislike: "デートのたびに『これ意味ある？』と効率を気にする人や、冗談を言っても真に受けて解説し始める人。楽しさを削ぐ相手は存在意義がない。",
    marriage: "一緒にいて笑いが多く、日常を楽しめる、明るく前向きな人。"
  },
  調舒星: {
    like: "独自の世界観を持つ、感性豊かでミステリアスな人に惹かれやすい。",
    dislike: "『趣味で食べていけるの？』と現実面でしか物事を測る人や、相手が泣いているのに『で、どうしたいの？』と解決案ばかり出す人。感性を理解しない人は心を開けない。",
    marriage: "精神的なつながりを大切にでき、感性を共有できる、深い理解者になれる人。"
  },
  禄存星: {
    like: "頼ってくれる、素直に感謝を伝えてくれる人に惹かれやすい。",
    dislike: "毎食『美味しいね』と言わない人や、プレゼントをもらっても『うん、ありがとう』だけで終わらせる人。感謝の言葉で動くタイプなので、それがないと何もしたくなくなる。",
    marriage: "尽くした分だけ愛情を返してくれる、思いやりのキャッチボールができる人。"
  },
  司禄星: {
    like: "誠実で堅実、地に足のついた生活を送る人に惹かれやすい。",
    dislike: "給料日前に『お金ない』と毎月言う人や、貯金ゼロでも『なんとかなる』と言う人。堅実さに安心感を覚えるため、金銭感覚の緩い人は最初から候補に入れない。",
    marriage: "家庭を大切にし、コツコツと将来を一緒に築いていける、経済観念の合う人。"
  },
  車騎星: {
    like: "ストレートで裏表がなく、行動力のある人に惹かれやすい。",
    dislike: "『今日は何食べたい？』→『なんでもいい』→『じゃあラーメン』→『ラーメンじゃなくてもいい』となる人。スピード感が命なので、決断しない相手には苛立ちしか感じない。",
    marriage: "お互いに正直で、困難があっても一緒に前へ進んでいける、まっすぐな人。"
  },
  牽牛星: {
    like: "教養があり、礼儀や品を大切にする人に惹かれやすい。",
    dislike: "初対面でタメ口を使う人や、高級店でスマホをいじる人。品とけじめで人を測るので、そういう細かい所作が崩れている人は最初から恋愛対象に入りにくい。",
    marriage: "お互いを高め合える、知性と気品を兼ね備えた、対等なパートナーになれる人。"
  },
  龍高星: {
    like: "個性的で自由な発想を持つ、束縛しない人に惹かれやすい。",
    dislike: "『今どこにいるの？』『誰といるの？』と毎時間連絡してくる人や、スマホの画面を覗き込む人。自由を制限されることは苦痛でしかない。",
    marriage: "お互いの自由を尊重し合い、それぞれのペースを認め合える、束縛しないパートナー。"
  },
  玉堂星: {
    like: "知的な会話ができる、学び続ける姿勢のある人に惹かれやすい。",
    dislike: "『本なんて読まなくても生きていける』と言う人や、ニュースを一切見ない人。知的好奇心が原動力なので、それを共有できない相手との会話は砂を噛むように退屈。",
    marriage: "知的好奇心を共有し、穏やかに長く一緒に成長していける、精神的に安定した人。"
  }
};

// 十大主星別の浮気・不倫傾向（西＝配偶者との関係性が現れる場所の主星を基準に判定）
const affairTendencyTexts = {
  貫索星: {
    balanced: "一度好きになった相手への忠誠心は強い。内面のバランスが執着を緩め、不倫状態に陥っても早く決断できる。",
    moderate: "一度好きになった相手への忠誠心は強いが、意地とプライドで別れられず不倫状態が長引きやすい。",
    imbalanced: "内面の偏りが執着を極限化し、意地とプライドで別れられず不倫状態が非常に長引きやすい。"
  },
  石門星: {
    balanced: "社交性は高いが、内面のバランスが距離感を保ち、誤解や火遊びに巻き込まれにくい。",
    moderate: "誰にでも良い顔をする社交性が裏目に出て、誤解や火遊びに巻き込まれやすい。",
    imbalanced: "内面の偏りが八方美人を極限化し、誰にでも良い顔して誤解や火遊びに常態的に巻き込まれる。"
  },
  鳳閣星: {
    balanced: "モテやすいが、内面のバランスが罪悪感を適度に保ち、複数の関係を並行させない。",
    moderate: "楽天的でモテやすく、罪悪感が薄いまま複数の関係を並行させやすい。",
    imbalanced: "内面の偏りが罪悪感を感じにくくさせ、複数の関係を平気で並行させる。"
  },
  調舒星: {
    balanced: "一途で情熱的。内面のバランスが孤独感を健全な創造力に変え、刺激的な恋に逃げない。",
    moderate: "一途で情熱的だが、孤独感や被害者意識から刺激的な恋に逃げやすい。",
    imbalanced: "内面の偏りが孤独感を極限化し、被害者意識から刺激的な恋に常に逃げ込む。"
  },
  禄存星: {
    balanced: "頼られると尽くす性質があるが、内面のバランスが同情と愛情の境界を保てる。",
    moderate: "頼られると尽くしてしまう性質から、同情がいつの間にか愛情に変わりやすい。",
    imbalanced: "内面の偏りが同情を愛情に変える傾向を極限化し、頼られると常に尽くして不倫に陥る。"
  },
  司禄星: {
    balanced: "堅実だが、内面のバランスがマンネリを防ぎ、外の刺激に流されない。",
    moderate: "堅実な反面、家庭が安定しすぎるとマンネリを感じ、外の刺激に流されることがある。",
    imbalanced: "内面の偏りがマンネリへの不満を極限化し、外の刺激に簡単に流される。"
  },
  車騎星: {
    balanced: "情熱的で行動が早い。内面のバランスが衝動を抑え、不倫関係に走らない判断力を保てる。",
    moderate: "情熱的で行動が早く、勢いと直感で不倫関係を始めてしまいやすい。",
    imbalanced: "内面の偏りが衝動性を極限化し、勢いと直感で不倫関係を頻繁に始めてしまう。"
  },
  牽牛星: {
    balanced: "プライドは高いが、内面のバランスが隠れ事をせず、問題が起きても正直に対処できる。",
    moderate: "プライドが高く隠れて動くため、発覚すると徹底的に隠そうとして事態を悪化させる。",
    imbalanced: "内面の偏りがプライドを極限化し、発覚すると徹底的に隠そうとして事態を最悪に悪化させる。"
  },
  龍高星: {
    balanced: "束縛を嫌うが、内面のバランスが自由と責任のバランスを取り、複数愛に走らない。",
    moderate: "束縛を最も嫌う星で、自由度の高い関係に惹かれやすい。海外・遠距離の恋にも抵抗がない。",
    imbalanced: "内面の偏りが自由への執着を極限化し、複数の関係を許容しがちで、束縛を苦手とする。"
  },
  玉堂星: {
    balanced: "理性的だが、内面のバランスが孤独に強く、精神的な繋がりを外に求めない。",
    moderate: "理性的だが孤独に弱く、精神的な繋がりを外に求めやすい。",
    imbalanced: "内面の偏りが孤独への脆弱さを極限化し、精神的な繋がりを常に外に求めて不倫に走る。"
  }
};

// 十大主星別の恋愛時の具体的な行動パターン
const loveBehaviorTexts = {
  貫索星: {
    approach: "駆け引きをせず正面から直球で気持ちを伝える。相手の反応が薄いと、意地で引いてしまうこともある。",
    date: "初対面の場所より、行きつけの落ち着いた店を好む。サプライズより誠実な行動の積み重ねで信頼を築く。",
    contact: "会った時の充実度を重視し、連絡はマメでなくても平気。用件がなければ連絡しないタイプ。",
    jealousy: "相手を束縛しないが、自分が束縛されるのは嫌う。信じた相手には深く尽くし、浮気の心配は少ない。"
  },
  石門星: {
    approach: "自然な流れで距離を詰めるのが得意。複数人から誘われることも多く、告白よりも空気で進む。",
    date: "みんなで集まる場からカップルに発展しやすい。人が多い場所でも自然体で楽しめる。",
    contact: "マメで気軽な連絡を好む。社交的なネットワークをそのまま恋愛にも活かす。",
    jealousy: "誤解されやすい行動が多いが本人に浮気心は薄い。説明不足だと相手に疑われやすいので注意。"
  },
  鳳閣星: {
    approach: "明るく誘って自然に仲良くなる。告白よりムードで関係が進むことが多い。",
    date: "食事・旅行など楽しいイベントを重視。デートの計画に力を入れる。",
    contact: "気分次第で連絡量が変わる。忙しいと連絡が滞りやすいが悪気はない。",
    jealousy: "あっさりしていて根に持たないが、飽きるとフェードアウトしがちな面も。"
  },
  調舒星: {
    approach: "なかなか自分から動かず、じっくり距離を詰めてから重みのある告白をする。",
    date: "二人だけの空間や芸術的な場所を好む。人混みより静かな時間を重視。",
    contact: "既読・返信の速さに敏感で、連絡の温度差に一喜一憂しやすい。",
    jealousy: "独占欲が強く、被害者意識が出ると疑心暗鬼になりやすい。放っておかれると特に不安定になる。"
  },
  禄存星: {
    approach: "世話を焼きながら距離を詰める。プレゼントや気配りで相手の心を掴む。",
    date: "記念日やサプライズを大事にする。贅沢な演出で愛情を表現したがる。",
    contact: "マメに気遣いの連絡をする。既読無視や返信の遅さに傷つきやすい。",
    jealousy: "尽くしすぎて依存されるのを恐れる反面、自分も相手に依存しがち。"
  },
  司禄星: {
    approach: "急がずゆっくり関係を育てるタイプ。告白は控えめで様子を見ながら進める。",
    date: "自宅デートや日常的な時間の共有を重視。派手なイベントより積み重ねを好む。",
    contact: "決まったリズムで安定した連絡をする。連絡が突然乱れると不安になる。",
    jealousy: "変化を怖がるため、関係が停滞したり相手の態度が変わると強い不安を感じる。"
  },
  車騎星: {
    approach: "好きになったら即行動。駆け引きなしの猪突猛進な告白をする。",
    date: "アクティブなデートを好み、スポーツや外出など体を動かす予定を入れたがる。",
    contact: "連絡は用件のみで簡潔。忙しいと後回しになりがちで、マメさは苦手。",
    jealousy: "短気で嫉妬もすぐ言葉に出すが、後には引かずさっぱりしている。"
  },
  牽牛星: {
    approach: "品を保ちながら段階を踏んで進める。軽い誘いや投げやりなアプローチは避ける。",
    date: "高級感や特別感のある場所を好む。TPOに合わせた振る舞いを大切にする。",
    contact: "マナーを守った丁寧な連絡を好み、乱れた言葉遣いや軽い連絡は嫌う。",
    jealousy: "プライドが高く嫉妬を表に出しにくいが、面子を潰されると激しく怒る。"
  },
  龍高星: {
    approach: "刺激的な出会いから一気に距離を詰める。旅先や非日常のシチュエーションで告白することが多い。",
    date: "遠出・海外・非日常体験を好む。マンネリを避け、常に新しい刺激を求める。",
    contact: "連絡は不規則。束縛されると感じると既読を返さなくなることがある。",
    jealousy: "束縛を最も嫌う星。疑われたり詰められたりすると、すぐに距離を置く傾向がある。"
  },
  玉堂星: {
    approach: "知的な会話を重ねてゆっくり関係を深める。焦らず時間をかけて心を開く。",
    date: "図書館・美術館・映画など知的な時間を共有できるデートを好む。",
    contact: "丁寧で穏やかな連絡を好み、短くても言葉を選んで気持ちを伝える。",
    jealousy: "表には出しにくいが内心は繊細。孤独を感じると寂しさを一人で溜め込みやすい。"
  }
};

// 十大主星別の性癖・性的傾向（構造化データ）
const sexTendencyTexts = {
  貫索星: {
    keyword: "一途・独占欲",
    summary: "信頼した相手には深く没頭するが、裏切りは許さない",
    traits: ["肉体関係でも自分のペースを守りたがる", "相手を自分のものにしたい欲求が強い", "ベッドでも主導権を握りたがる"],
    caution: "裏切りに対して厳しすぎる面がある"
  },
  石門星: {
    keyword: "柔軟・ムード重視",
    summary: "ムードや雰囲気を重視し、スキンシップで安心感を求める",
    traits: ["相手に合わせる型で柔軟", "スキンシップを通じて安心感を求める", "本命には従順"],
    caution: "複数の関係に巻き込まれやすい面がある"
  },
  鳳閣星: {
    keyword: "楽しさ・オープン",
    summary: "心地よさを重視し、新しいことにも興味がある",
    traits: ["楽しさと心地よさを最優先", "新しいプレイやシチュエーションに興味がある", "性的なことにもオープン"],
    caution: "飽きっぽく、マンネリになると外に刺激を求めやすい"
  },
  調舒星: {
    keyword: "精神重視・繊細",
    summary: "精神的な繋がりが性的満足度に直結する",
    traits: ["雰囲気や演出にこだわる", "独占欲が強い", "信頼関係が前提"],
    caution: "相手が自分だけを見ていないと冷める。傷つきやすいため配慮が必要"
  },
  禄存星: {
    keyword: "奉仕・尽くす",
    summary: "相手の喜びが自分の喜び。スキンシップで愛情を表現",
    traits: ["相手に尽くすことで満足を感じる", "スキンシップを愛情表現の最優先手段とする", "相手の喜びを自分の喜びとして受け取る"],
    caution: "尽くしすぎて相手を甘やかし、依存関係になりやすい"
  },
  司禄星: {
    keyword: "控えめ・安定",
    summary: "日常の中でのスキンシップを重視。派手さより安心感",
    traits: ["控えめで安定を好む", "日常の中での触れ合いを重視", "パートナーが固定されれば安定"],
    caution: "変化を嫌うため、新しさを求める相手とはミスマッチ"
  },
  車騎星: {
    keyword: "情熱・ストレート",
    summary: "肉体的な魅力を率直に大切にする",
    traits: ["情熱的で性的欲求が強い", "勢いで関係を進める", "駆け引きなしのストレートさ"],
    caution: "すぐ燃え上がるが冷めるのも早い。忙しさでパートナーを放置しがち"
  },
  牽牛星: {
    keyword: "品・TPO重視",
    summary: "マナーとTPOを大切にし、相手の気持ちを尊重する",
    traits: ["品と格式を重んじる", "相手の気持ちを尊重する", "性的にもマナーを大切にする"],
    caution: "プライドが高く、軽薄な振る舞いやプライドを傷つけられると冷める"
  },
  龍高星: {
    keyword: "自由・非日常",
    summary: "型にはまらず、非日常的なシチュエーションに興味がある",
    traits: ["自由と刺激を求める", "非日常的なシチュエーションに興味がある", "束縛を嫌いオープンな関係を好む"],
    caution: "好奇心が新しい関係に向きやすい面がある"
  },
  玉堂星: {
    keyword: "知的・精神重視",
    summary: "会話や精神的な交流があってこそ肉体関係が深まる",
    traits: ["知的な繋がりが性的魅力に直結する", "相手の内面を理解してから一歩踏み出す", "理性的で焦らない"],
    caution: "理屈で感情を抑えがち。相手にとって物足りなさを感じさせる可能性"
  }
};

// 浮気・不倫リスク指数の計算用ベーススコア（西＝配偶者との関係性が現れる場所の主星）
const affairBaseScore = {
  貫索星: 28, 石門星: 62, 鳳閣星: 72, 調舒星: 58, 禄存星: 25,
  司禄星: 12, 車騎星: 65, 牽牛星: 18, 龍高星: 78, 玉堂星: 10
};

// 配偶者宮（日支）の十二大従星による加減点
const affairEnergyAdjust = {
  天報星: 8, 天印星: -8, 天貴星: 0, 天恍星: 20, 天南星: 15,
  天禄星: -15, 天将星: 15, 天堂星: -15, 天胡星: 15, 天極星: -8,
  天庫星: -15, 天馳星: 20
};

// 他の主星による浮気・不倫への影響度
const affairStarInfluence = {
  貫索星: -8, 石門星: 8, 鳳閣星: 15, 調舒星: 8, 禄存星: 0,
  司禄星: -8, 車騎星: 15, 牽牛星: -8, 龍高星: 18, 玉堂星: -12
};

// 日干の陰陽による浮気傾向（陽干は外向的で行動力が高い）
const affairYinYangAdjust = {
  "甲": 8, "丙": 12, "戊": 5, "庚": 8, "壬": 10,
  "乙": -5, "丁": 3, "己": -8, "辛": -5, "癸": -3
};

function getAffairRiskScore({ westStar, spouseEnergyName, isDoubleEn, hasAbnormal, hasTopThreeAbnormal, centerStar, northStar, southStar, eastStar, dayStem, gogyoBalance, dayElement, tenchusatsu, topologyNames, weakestGogyo, balanceType, gender, dayYinYang }) {
  // ベース50点 + 実データ（芸能人166名）で有意性を示した因子を主軸に算出。
  // 重みは各因子のオッズ比（ln(OR)比例）に基づく。交差検証AUC≈0.63。
  let score = 50;
  const topo = topologyNames || [];
  const weak = weakestGogyo || [];
  // --- 統計実績因子（不倫+離婚ケース75名 vs 対照91名）---
  if (balanceType === "moderate") score += 7;                 // OR=2.28
  if (dayElement === "水") score -= 9;                         // OR=0.33（保護）
  if (topo.some((n) => n.includes("生貴刑"))) score -= 10;      // OR=0.29（保護）
  if (eastStar === "車騎星") score -= 5;                       // OR=0.28（保護）
  if (gender === "male") score -= 7;                           // OR=0.40（保護）
  if (eastStar === "貫索星") score += 6;                       // OR=2.05
  if (eastStar === "玉堂星") score += 5;                       // OR=2.43
  if (northStar === "貫索星") score += 5;                      // OR=2.52
  if (topo.some((n) => n.includes("半会"))) score += 5;         // OR=1.80
  if (dayYinYang === "陽") score += 4;                         // OR=1.69
  if (topo.includes("支合")) score += 3;                        // OR=1.56
  if (weak.includes("水")) score += 3;                          // OR=1.50
  if (isDoubleEn) score -= 2;                                   // OR=0.79（弱保護）
  if (hasAbnormal) score += 2;                                  // OR=1.19（弱）
  // --- 伝統的鑑定要素（小係数・傾向の個性付け）---
  score += Math.round(((affairBaseScore[westStar] ?? 45) - 45) * 0.12);
  score += Math.round((affairEnergyAdjust[spouseEnergyName] ?? 0) * 0.25);
  score += Math.round((affairStarInfluence[centerStar] ?? 0) * 0.25);
  score += Math.round((affairStarInfluence[southStar] ?? 0) * 0.15);
  if (hasTopThreeAbnormal) score += 5;
  return Math.max(5, Math.min(98, Math.round(score)));
}

// 結婚適性度のベーススコア（中央＝本質の主星）
const marriageBaseScore = {
  貫索星: 65, 石門星: 70, 鳳閣星: 45, 調舒星: 40, 禄存星: 80,
  司禄星: 85, 車騎星: 42, 牽牛星: 72, 龍高星: 38, 玉堂星: 75
};
// 配偶者宮（日支）の十二大従星による結婚適性への加減点
const marriageEnergyAdjust = {
  天報星: -10, 天印星: 12, 天貴星: 10, 天恍星: -12, 天南星: -8,
  天禄星: 12, 天将星: -5, 天堂星: 12, 天胡星: 5, 天極星: 8,
  天庫星: 10, 天馳星: -12
};
// 西（右手・配偶者との関係）の主星による加減点
const marriageWestAdjust = {
  貫索星: 8, 石門星: 6, 鳳閣星: -8, 調舒星: -6, 禄存星: 10,
  司禄星: 12, 車騎星: -8, 牽牛星: 8, 龍高星: -10, 玉堂星: 8
};

function getMarriageScore({ centerStar, westStar, spouseEnergyName, isDoubleEn, hasAbnormal, hasTopThreeAbnormal, affairScore, gogyoBalance, dayElement, tenchusatsu, topologyNames, weakestGogyo, balanceType, gender, dayYinYang, eastStar, northStar }) {
  // ベース55点 + 不倫・離婚の実データ因子を反転適用（保護因子=加点、リスク因子=減点）。
  let score = 55;
  const topo = topologyNames || [];
  const weak = weakestGogyo || [];
  // --- 統計実績因子（不倫+離婚ケース75名 vs 対照91名の逆適用）---
  if (balanceType === "moderate") score -= 7;                  // OR=2.28 → リスク減点
  if (dayElement === "水") score += 9;                          // OR=0.33 → 保護加点
  if (topo.some((n) => n.includes("生貴刑"))) score += 10;      // OR=0.29 → 保護加点
  if (eastStar === "車騎星") score += 5;                        // OR=0.28 → 保護加点
  if (gender === "male") score += 7;                            // OR=0.40 → 保護加点
  if (eastStar === "貫索星") score -= 6;                        // OR=2.05 → リスク減点
  if (eastStar === "玉堂星") score -= 5;                        // OR=2.43 → リスク減点
  if (northStar === "貫索星") score -= 5;                       // OR=2.52 → リスク減点
  if (topo.some((n) => n.includes("半会"))) score -= 5;          // OR=1.80 → リスク減点
  if (dayYinYang === "陽") score -= 4;                          // OR=1.69 → リスク減点
  if (topo.includes("支合")) score -= 3;                         // OR=1.56 → リスク減点
  if (weak.includes("水")) score -= 3;                           // OR=1.50 → リスク減点
  if (isDoubleEn) score += 2;                                    // OR=0.79 → 弱保護
  if (hasAbnormal) score -= 2;                                   // OR=1.19 → 弱リスク
  // --- 伝統的鑑定要素（小係数・傾向の個性付け）---
  score += Math.round(((marriageBaseScore[centerStar] ?? 55) - 55) * 0.15);
  score += Math.round((marriageEnergyAdjust[spouseEnergyName] ?? 0) * 0.25);
  score += Math.round((marriageWestAdjust[westStar] ?? 0) * 0.25);
  if (hasTopThreeAbnormal) score -= 5;
  // 浮気リスクとの弱い連動
  score += Math.round((50 - affairScore) * 0.10);
  return Math.max(5, Math.min(98, Math.round(score)));
}

function getChongBranch(branch) {
  return branches[mod(branches.indexOf(branch) + 6, 12)];
}

// 結婚に適した時期を算出（15〜50歳、スコア順で上位2件）
function getMarriageAges(day, pillars, taiun, tenchusatsu, birthYear, currentAge, counts, mainStars, gender) {
  const dayBranch = day.branch;
  const natalBranches = [pillars.year.branch, pillars.month.branch, pillars.day.branch];
  const goodMarriageStars = ["禄存星", "司禄星", "石門星", "玉堂星", "牽牛星"];
  const allYears = [];

  // 統計知見に基づく追加判定要素
  const dayElement = elements[stems.indexOf(day.stem)];
  const gogyoValues = Object.values(counts);
  const gogyoBalance = Math.max(...gogyoValues) - Math.min(...gogyoValues);
  const balanceModerate = gogyoBalance >= 2 && gogyoBalance <= 3;
  const balanceHigh = gogyoBalance <= 1;
  const weakestGogyo = Object.entries(counts).sort((a, b) => a[1] - b[1])[0][0];
  const isDoubleEn = mainStars.east && mainStars.west && (mainStars.east === mainStars.west || yinYangPairStar[mainStars.east] === mainStars.west);

  taiun.periods.forEach((p) => {
    const taiunStar = getMainStar(day.stem, p.stem);
    const taiunBranch = p.branch;
    const isTenchu = isTenchusatsuYear(taiunBranch, tenchusatsu);
    if (isTenchu) return;

    const taiunReasons = [];
    let taiunBonus = 0;
    if (shigouPair[taiunBranch] === dayBranch) { taiunBonus += 30; taiunReasons.push("大運支が日支と支合"); }
    if (goodMarriageStars.includes(taiunStar)) { taiunBonus += 20; taiunReasons.push(`大運星「${taiunStar}」が結婚に良い星`); }

    // 統計知見: topo_支合は結婚保護因子 (OR=2.06, p=0.030)
    if (shigouPair[taiunBranch] === dayBranch) { taiunBonus += 8; taiunReasons.push("統計: 支合は結婚安定性に寄与(OR=2.06)"); }

    const allWithTaiun = [...natalBranches, taiunBranch];
    sangoBureaus.forEach((bureau) => {
      const matchCount = bureau.branches.filter((b) => allWithTaiun.includes(b)).length;
      const natalMatch = bureau.branches.filter((b) => natalBranches.includes(b)).length;
      if (matchCount === 4) { taiunBonus += 25; taiunReasons.push(`三合会局（${bureau.element}局）が完成`); }
      else if (matchCount === 3 && natalMatch === 2 && bureau.branches.includes(taiunBranch)) {
        taiunBonus += 25; taiunReasons.push(`三合会局（${bureau.element}局）が完成`);
      }
    });

    for (let age = p.age; age <= p.ageTo; age++) {
      if (age < 15 || age > 50) continue;
      const year = birthYear + age;
      const yp = getYearPillarForYear(year);
      const isYearTenchu = isTenchusatsuYear(yp.branch, tenchusatsu);
      if (isYearTenchu) continue;
      const yearStar = getMainStar(day.stem, yp.stem);
      const reasons = [...taiunReasons];
      let score = taiunBonus;
      if (shigouPair[yp.branch] === dayBranch) { score += 15; reasons.push("年支が日支と支合"); }
      if (goodMarriageStars.includes(yearStar)) { score += 10; reasons.push(`年運星「${yearStar}」が結婚に良い星`); }
      const allWithYear = [...natalBranches, yp.branch];
      sangoBureaus.forEach((bureau) => {
        const mc = bureau.branches.filter((b) => allWithYear.includes(b)).length;
        const nm = bureau.branches.filter((b) => natalBranches.includes(b)).length;
        if (mc === 4) { score += 20; reasons.push(`三合会局（${bureau.element}局）が完成`); }
        else if (mc === 3 && nm === 2 && bureau.branches.includes(yp.branch)) {
          score += 20; reasons.push(`三合会局（${bureau.element}局）が完成`);
        }
      });

      // === 統計知見に基づく調整（166名芸能人データ、ロジスティック回帰 AUC=0.79）===
      // day_element_水 は結婚保護因子 (OR=0.28, p=0.004)
      if (dayElement === "水") { score += 12; reasons.push("統計: 日干五行が水・結婚保護因子(OR=0.28)"); }
      // balance_high は保護因子 (OR=0.49, p=0.003)
      if (balanceHigh) { score += 8; reasons.push("統計: 五行バランス良好・保護因子(OR=0.49)"); }
      // is_double_en は保護因子 (OR=0.45, p=0.037)
      if (isDoubleEn) { score += 6; reasons.push("統計: 二度縁の型・結婚保護因子(OR=0.45)"); }
      // balance_moderate はリスク因子 (OR=5.19, p<0.001) → 結婚タイミングとしては減点
      if (balanceModerate) { score -= 10; reasons.push("統計: 五行バランス中程度・リスク因子(OR=5.19)"); }
      // weakest_水 はリスク因子 (OR=2.84, p<0.001)
      if (weakestGogyo === "水") { score -= 6; reasons.push("統計: 水不足・リスク因子(OR=2.84)"); }
      // male は保護因子 (OR=0.26, p<0.001) → 男性は結婚安定性高い
      if (gender === "male") { score += 5; reasons.push("統計: 男性・結婚保護因子(OR=0.26)"); }
      // tenchu_寅卯 はリスク因子 (OR=2.44, p=0.032)
      if (tenchusatsu === "寅" || tenchusatsu === "卯") { score -= 5; reasons.push("統計: 寅卯天中殺・リスク因子(OR=2.44)"); }

      if (score > taiunBonus || taiunBonus > 0) {
        allYears.push({ age, year, star: yearStar, branch: yp.branch, taiunStar, reasons, score });
      }
    }
  });

  allYears.sort((a, b) => b.score - a.score);
  return allYears.slice(0, 2);
}

// 恋愛しやすい時期を算出（15〜50歳、スコア順で上位2件）
function getLoveAges(day, pillars, taiun, tenchusatsu, birthYear, currentAge, counts, mainStars, gender) {
  const dayBranch = day.branch;
  const natalBranches = [pillars.year.branch, pillars.month.branch, pillars.day.branch];
  const goodLoveStars = ["鳳閣星", "調舒星", "禄存星", "車騎星", "龍高星", "石門星"];
  const allYears = [];

  // 統計知見に基づく追加判定要素
  const dayElement = elements[stems.indexOf(day.stem)];
  const gogyoValues = Object.values(counts);
  const gogyoBalance = Math.max(...gogyoValues) - Math.min(...gogyoValues);
  const balanceModerate = gogyoBalance >= 2 && gogyoBalance <= 3;
  const balanceHigh = gogyoBalance <= 1;
  const weakestGogyo = Object.entries(counts).sort((a, b) => a[1] - b[1])[0][0];
  const isDoubleEn = mainStars.east && mainStars.west && (mainStars.east === mainStars.west || yinYangPairStar[mainStars.east] === mainStars.west);

  taiun.periods.forEach((p) => {
    const taiunStar = getMainStar(day.stem, p.stem);
    const taiunBranch = p.branch;
    const isTenchu = isTenchusatsuYear(taiunBranch, tenchusatsu);
    if (isTenchu) return;

    const taiunReasons = [];
    let taiunBonus = 0;
    if (shigouPair[taiunBranch] === dayBranch) { taiunBonus += 25; taiunReasons.push("大運支が日支と支合"); }
    if (goodLoveStars.includes(taiunStar)) { taiunBonus += 15; taiunReasons.push(`大運星「${taiunStar}」が恋愛に良い星`); }

    const allWithTaiun = [...natalBranches, taiunBranch];
    sangoBureaus.forEach((bureau) => {
      const matchCount = bureau.branches.filter((b) => allWithTaiun.includes(b)).length;
      const natalMatch = bureau.branches.filter((b) => natalBranches.includes(b)).length;
      if (matchCount === 4) { taiunBonus += 20; taiunReasons.push(`三合会局（${bureau.element}局）が完成`); }
      else if (matchCount === 3 && natalMatch === 2 && bureau.branches.includes(taiunBranch)) {
        taiunBonus += 20; taiunReasons.push(`三合会局（${bureau.element}局）が完成`);
      } else if (matchCount === 3 && natalMatch === 1 && bureau.branches.includes(taiunBranch)) {
        taiunBonus += 10; taiunReasons.push(`半会（${bureau.element}局）が強まる`);
      }
    });

    for (let age = p.age; age <= p.ageTo; age++) {
      if (age < 15 || age > 50) continue;
      const year = birthYear + age;
      const yp = getYearPillarForYear(year);
      const isYearTenchu = isTenchusatsuYear(yp.branch, tenchusatsu);
      if (isYearTenchu) continue;
      const yearStar = getMainStar(day.stem, yp.stem);
      const reasons = [...taiunReasons];
      let score = taiunBonus;
      if (shigouPair[yp.branch] === dayBranch) { score += 12; reasons.push("年支が日支と支合"); }
      if (goodLoveStars.includes(yearStar)) { score += 8; reasons.push(`年運星「${yearStar}」が恋愛に良い星`); }
      const allWithYear = [...natalBranches, yp.branch];
      sangoBureaus.forEach((bureau) => {
        const mc = bureau.branches.filter((b) => allWithYear.includes(b)).length;
        const nm = bureau.branches.filter((b) => natalBranches.includes(b)).length;
        if (mc === 4) { score += 15; reasons.push(`三合会局（${bureau.element}局）が完成`); }
        else if (mc === 3 && nm === 2 && bureau.branches.includes(yp.branch)) {
          score += 15; reasons.push(`三合会局（${bureau.element}局）が完成`);
        }
      });

      // === 統計知見に基づく調整（166名芸能人データ、ロジスティック回帰 AUC=0.79）===
      // 恋愛タイミングには不倫リスク因子を考慮（リスク高い年は恋愛発生しやすいが結婚には注意）
      // balance_moderate はリスク因子 (OR=5.19) → 恋愛は発生しやすいが結婚リスク
      if (balanceModerate) { score += 5; reasons.push("統計: 五行バランス中程度・恋愛発生しやすい(OR=5.19)"); }
      // weakest_水 はリスク因子 (OR=2.84) → 恋愛発生しやすい
      if (weakestGogyo === "水") { score += 4; reasons.push("統計: 水不足・恋愛発生しやすい(OR=2.84)"); }
      // tenchu_寅卯 はリスク因子 (OR=2.44) → 恋愛発生しやすい
      if (tenchusatsu === "寅" || tenchusatsu === "卯") { score += 3; reasons.push("統計: 寅卯天中殺・恋愛発生しやすい(OR=2.44)"); }
      // day_element_水 は保護因子 → 恋愛は安定傾向
      if (dayElement === "水") { score += 6; reasons.push("統計: 日干五行が水・恋愛安定(OR=0.28)"); }
      // balance_high は保護因子
      if (balanceHigh) { score += 4; reasons.push("統計: 五行バランス良好・恋愛安定(OR=0.49)"); }
      // is_double_en は保護因子
      if (isDoubleEn) { score += 3; reasons.push("統計: 二度縁の型・恋愛安定(OR=0.45)"); }

      if (score > taiunBonus || taiunBonus > 0) {
        allYears.push({ age, year, star: yearStar, branch: yp.branch, taiunStar, reasons, score });
      }
    }
  });

  allYears.sort((a, b) => b.score - a.score);
  return allYears.slice(0, 2);
}

// 異常干支（13個）: 通常異常干支（6個）＋暗合異常干支（7個）
// 参考: https://sanmei-stock.com/applied/unique-zodiac/
const abnormalZodiacData = {
  甲戌: { type: "通常", star: "天印星", note: "" },
  乙亥: { type: "通常", star: "天極星", note: "" },
  戊戌: { type: "通常", star: "天庫星", note: "教養が高いほど個性が強まりやすい。配偶者が最身強（天将星2つ以上）だと個性は抑えられる。" },
  庚子: { type: "通常", star: "天極星", note: "" },
  辛亥: { type: "通常", star: "天恍星", note: "" },
  丁巳: { type: "通常", star: "天将星", note: "" },
  辛巳: { type: "暗合", star: "天極星", note: "直感力が強い干支の第3位。内面が外に変化しやすい特別なパターン。" },
  壬午: { type: "暗合", star: "天報星", note: "直感力が強い干支の第2位。内面が外に変化しやすい特別なパターン。視力の異常性が出やすい。配偶者は天将星の人だと良い。" },
  丙戌: { type: "暗合", star: "天庫星", note: "内面が外に変化しやすい特別なパターン。教養が高いほど個性が強まりやすい。配偶者が最身強だと個性は抑えられる。" },
  丁亥: { type: "暗合", star: "天報星", note: "直感力が最も強い干支。内面が外に変化しやすい特別なパターン。" },
  戊子: { type: "暗合", star: "天報星", note: "内面が外に変化しやすい特別なパターン。" },
  癸巳: { type: "暗合", star: "天報星", note: "内面が外に変化しやすい特別なパターン。配偶者は天将星の人だと良い。" },
  己亥: { type: "暗合", star: "天報星", note: "内面が外に変化しやすい特別なパターン。視力の異常性が出やすい。配偶者は天将星の人だと良い。" }
};
const abnormalTopThree = ["丁亥", "壬午", "辛巳"];

function getAbnormalZodiac(stem, branch) {
  return abnormalZodiacData[stem + branch] || null;
}

function mod(n, m) {
  return ((n % m) + m) % m;
}

function parseLocalDate(value) {
  const digits = value.trim().replace(/[^0-9]/g, "");
  if (digits.length < 8) return new Date(NaN);
  const year = Number(digits.slice(0, 4));
  const month = Number(digits.slice(4, 6));
  const day = Number(digits.slice(6, 8));
  return new Date(year, month - 1, day);
}

function normalizeBirthdate(value) {
  const digits = value.trim().replace(/[^0-9]/g, "");
  if (digits.length < 8) return value;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
}

function pillarFromIndex(index) {
  return { stem: stems[mod(index, 10)], branch: branches[mod(index, 12)], index: mod(index, 60) };
}

// 節入り日（各月の太陽黄経に基づく月の切り替わり日）
// 0=1月(小寒≈6日), 1=2月(立春≈4日), 2=3月(啓蟄≈6日), 3=4月(清明≈5日),
// 4=5月(立夏≈6日), 5=6月(芒種≈6日), 6=7月(小暑≈7日), 7=8月(立秋≈8日),
// 8=9月(白露≈8日), 9=10月(寒露≈8日), 10=11月(立冬≈7日), 11=12月(大雪≈7日)
const setsuiriDays = [6, 4, 6, 5, 6, 6, 7, 8, 8, 8, 7, 7];

// 前節入りからの日数（高尾式：節入り日当日を1日目として数える）
function getDaysSinceSetsuiri(date) {
  const m = date.getMonth();
  const d = date.getDate();
  let setsuiriMonth = m;
  let setsuiriYear = date.getFullYear();
  if (d < setsuiriDays[m]) {
    setsuiriMonth = mod(m - 1, 12);
    if (m === 0) setsuiriYear -= 1;
  }
  const setsuiriDate = new Date(setsuiriYear, setsuiriMonth, setsuiriDays[setsuiriMonth]);
  const diffDays = Math.round((date - setsuiriDate) / 86400000);
  return diffDays + 1;
}
