# -*- coding: utf-8 -*-
"""
芸能人の「不幸になる時期」データ収集スクリプト
Wikipedia APIを使用して以下のイベントと発生年を収集する:
- affair   : 不倫・浮気報道
- scandal  : スキャンダル・不祥事・逮捕・契約解除等
- divorce  : 離婚
- suicide  : 自殺（没年月日も取得）
- control  : 上記イベントが検出されなかった芸能人（比較群）

出力: misfortune_dataset.json
  [{name, real_name, birth_date, gender,
    events: [{type, year, month?, day?, context}],
    is_control, source}]
"""

import json
import os
import re
import time
import urllib.request
import urllib.parse

OUTPUT_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data/misfortune_dataset.json")
PROGRESS_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data/misfortune_progress.json")
LOG_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data/misfortune_collect.log")
REQUEST_INTERVAL = 2.0
USER_AGENT = "SanmeigakuResearchBot/2.1 (academic research; contact: researcher@example.com)"
API_URL = "https://ja.wikipedia.org/w/api.php"
WIKIDATA_API_URL = "https://www.wikidata.org/w/api.php"
MAX_RETRIES = 5
INITIAL_BACKOFF = 5
TARGET_TOTAL = 500
SAVE_EVERY = 10

# === 検索キーワード ===
AFFAIR_KEYWORDS = [
    "不倫 俳優", "不倫 女優", "不倫 タレント", "不倫 歌手",
    "不倫 お笑い", "不倫 芸人", "不倫 アイドル", "不倫 ミュージシャン",
    "W不倫", "浮気 俳優", "浮気 女優", "浮気 タレント",
    "不倫 謝罪 会見", "不倫 報道 2024", "不倫 報道 2023", "不倫 報道 2022",
    "不倫 報道 2021", "不倫 報道 2020", "不倫 報道 2019", "不倫 報道 2018",
    "不倫 報道 2017", "不倫 報道 2016", "不倫 報道 2015", "不倫 報道 2014",
    "不倫 報道 2013", "不倫 報道 2012", "不倫 報道 2011", "不倫 報道 2010",
    "不倫 報道 2009", "不倫 報道 2008", "不倫 報道 2007", "不倫 報道 2006",
    "愛人 俳優", "密会 タレント", "不貞 芸能人", "不倫 声優",
]

SCANDAL_KEYWORDS = [
    "逮捕 俳優", "逮捕 女優", "逮捕 タレント", "逮捕 歌手",
    "逮捕 芸人", "逮捕 アイドル", "書類送検 タレント", "書類送検 俳優",
    "不祥事 タレント", "不祥事 俳優", "スキャンダル 女優", "スキャンダル 俳優",
    "謹慎 タレント", "謹慎 芸人", "契約解除 タレント", "契約解除 俳優",
    "除名 芸人", "活動自粛 不祥事", "活動休止 スキャンダル",
    "大麻 逮捕 俳優", "大麻 逮捕 ミュージシャン", "覚醒剤 逮捕 俳優",
    "覚醒剤 逮捕 歌手", "コカイン 逮捕", "薬物 逮捕 タレント",
    "暴行 逮捕 タレント", "傷害 逮捕 俳優", "飲酒運転 タレント",
    "脱税 タレント", "詐欺 逮捕 芸能人", "窃盗 逮捕 俳優",
    "パワハラ 騒動 タレント", "未成年 飲酒 スキャンダル", "淫行 スキャンダル",
]

DIVORCE_KEYWORDS = [
    "離婚 俳優", "離婚 女優", "離婚 タレント", "離婚 歌手",
    "離婚 お笑い", "離婚 芸人", "離婚 アイドル", "離婚 声優",
    "離婚 発表", "離婚 成立", "離婚 調停", "離婚 会見",
    "離婚 2024", "離婚 2023", "離婚 2022", "離婚 2021", "離婚 2020",
    "離婚 2019", "離婚 2018", "離婚 2017", "離婚 2016", "離婚 2015",
    "離婚 2014", "離婚 2013", "離婚 2012", "離婚 2011", "離婚 2010",
    "離婚 2009", "離婚 2008", "離婚 2007", "離婚 2006", "離婚 2005",
    "離婚 2004", "離婚 2003", "離婚 2002", "離婚 2001", "離婚 2000",
    "離婚 1999", "離婚 1998", "離婚 1997", "離婚 1996", "離婚 1995",
    "別居 芸能人", "離婚歴 俳優", "離婚歴 女優", "バツイチ タレント",
    "再婚 俳優", "再婚 女優", "三回目 結婚",
]

SUICIDE_KEYWORDS = [
    "自殺 俳優", "自殺 女優", "自殺 タレント", "自殺 歌手",
    "自殺 ミュージシャン", "自殺 アイドル", "自殺 声優", "自殺 芸人",
    "自殺 お笑い", "自死 俳優", "自死 ミュージシャン",
    "急逝 自殺 タレント", "自殺 日本 芸能",
]

CONTROL_KEYWORDS = [
    "日本の俳優", "日本の女優", "日本のタレント", "日本の歌手",
    "日本のお笑い", "日本の芸人", "日本のアイドル", "日本の声優",
    "日本のモデル", "日本のミュージシャン", "日本の司会者",
    "夫婦円満 俳優", "夫婦円満 女優", "結婚 長続き 芸能人",
]

SUICIDE_CATEGORY = "カテゴリ:自殺した日本の人物"

# イベント検出用パターン
EVENT_PATTERNS = {
    "affair": [r"不倫", r"浮気", r"W不倫", r"不貞", r"愛人", r"密会", r"肉体関係", r"枕営業"],
    "scandal": [
        r"逮捕", r"書類送検", r"送検", r"不祥事", r"スキャンダル", r"謹慎",
        r"契約解除", r"除名", r"活動自粛", r"無期限休止", r"大麻", r"覚醒剤",
        r"コカイン", r"薬物", r"脱税", r"暴行", r"傷害", r"飲酒運転", r"無免許",
        r"淫行", r"盗撮", r"痴漢", r"パワハラ", r"セクハラ", r"詐欺",
    ],
    "divorce": [r"離婚", r"別居"],
    "suicide": [r"自殺", r"自死", r"首をつ", r"投身", r"服毒", r"練炭"],
}

# 本文の他者イベント混入を避けるため除外するコンテキスト
NEGATIVE_CONTEXT = [r"元夫", r"元妻", r"父(?:親)?(?:が|は|の)?自殺", r"母(?:親)?(?:が|は|の)?自殺"]

SKIP_TITLE_WORDS = [
    "一覧", "事件", "映画", "テレビ", "アルバム", "シングル", "ドラマ",
    "アニメ", "漫画", "小説", "楽曲", "書籍", "雑誌", "番組", "シリーズ",
    "グループ", "バンド", "ユニット", "コンビ", "トリオ", "企業", "会社",
    "学校", "大学", "大会", "賞", "記録", "統計", "年表", "パレード",
    "レース", "競争", "制度", "法律", "条約", "条項", "地獄", "天国",
]

log_fp = open(LOG_PATH, "a", encoding="utf-8")


def log(msg):
    print(msg)
    log_fp.write(msg + "\n")
    log_fp.flush()


def wiki_api_request(params, retries=MAX_RETRIES):
    params["format"] = "json"
    params["formatversion"] = "2"
    url = API_URL + "?" + urllib.parse.urlencode(params)
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=30) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code == 429:
                backoff = INITIAL_BACKOFF * (2 ** attempt)
                log(f"    [429] レート制限。{backoff}秒待機...")
                time.sleep(backoff)
                continue
            raise
        except Exception as e:
            if attempt < retries - 1:
                backoff = INITIAL_BACKOFF * (2 ** attempt)
                log(f"    [エラー] {e}. {backoff}秒待機...")
                time.sleep(backoff)
                continue
            raise
    raise Exception(f"最大リトライ回数({MAX_RETRIES})に達しました")


def get_page_text(title):
    params = {
        "action": "query", "titles": title, "redirects": "1",
        "prop": "revisions", "rvprop": "content", "rvslots": "main",
    }
    data = wiki_api_request(params)
    if "query" in data and "pages" in data["query"]:
        pages = data["query"]["pages"]
        if pages and "revisions" in pages[0]:
            return pages[0]["revisions"][0]["slots"]["main"]["content"]
    return None


def search_wikipedia(query, limit=50):
    params = {
        "action": "query", "list": "search",
        "srsearch": query, "srlimit": str(limit), "srprop": "snippet",
    }
    data = wiki_api_request(params)
    if "query" in data and "search" in data["query"]:
        return [(r["title"], r.get("snippet", "")) for r in data["query"]["search"]]
    return []


def get_category_members(cat, limit=500):
    members, cont = [], {}
    while len(members) < limit:
        params = {
            "action": "query", "list": "categorymembers",
            "cmtitle": cat, "cmtype": "page", "cmlimit": "500",
        }
        params.update(cont)
        data = wiki_api_request(params)
        members += [m["title"] for m in data.get("query", {}).get("categorymembers", [])]
        if "continue" not in data:
            break
        cont = data["continue"]
    return members


def extract_birth_date(text):
    # 分割形式: | 生年 = 1984 | 生月 = 3 | 生日 = 6
    my = re.search(r"生年\s*=\s*(\d{4})", text)
    mm = re.search(r"生月\s*=\s*(\d{1,2})", text)
    md = re.search(r"生日\s*=\s*(\d{1,2})", text)
    if my and mm and md:
        return f"{my.group(1)}-{int(mm.group(1)):02d}-{int(md.group(1)):02d}"
    patterns = [
        r"生年月日\s*[\|：:=]\s*\{\{生年月日と年齢\|(\d{4})\|(\d{1,2})\|(\d{1,2})",
        r"生年月日\s*[\|：:=]\s*\{\{生年月日\|(\d{4})\|(\d{1,2})\|(\d{1,2})",
        r"生年月日\s*[\|：:=]\s*(\d{4})年(\d{1,2})月(\d{1,2})日",
        r"生年月日\s*[\|：:=]\s*\[\[(\d{4})年\]\]\[\[(\d{1,2})月(\d{1,2})日\]\]",
        r"生年月日と年齢\s*[\|：:]\s*(\d{4})\|(\d{1,2})\|(\d{1,2})",
        r"生年月日\s*[\|：:=]\s*(\d{4})-(\d{2})-(\d{2})",
        r"誕生日\s*[\|：:=]\s*(\d{4})年(\d{1,2})月(\d{1,2})日",
        r"生誕\s*[\|：:=]\s*(\d{4})年(\d{1,2})月(\d{1,2})日",
        r"\{\{生年月日と年齢\|(\d{4})\|(\d{1,2})\|(\d{1,2})",
        r"\{\{生年月日\|(\d{4})\|(\d{1,2})\|(\d{1,2})",
        r"出生日\s*[\|：:=]\s*(\d{4})-(\d{1,2})-(\d{1,2})",
    ]
    for p in patterns:
        m = re.search(p, text)
        if m:
            return f"{m.group(1)}-{int(m.group(2)):02d}-{int(m.group(3)):02d}"
    return None


def extract_death_date(text):
    # 分割形式: | 没年 = 2020 | 没月 = 7 | 没日 = 18
    my = re.search(r"没年\s*=\s*(\d{4})", text)
    mm = re.search(r"没月\s*=\s*(\d{1,2})", text)
    md = re.search(r"没日\s*=\s*(\d{1,2})", text)
    if my and mm and md:
        return {"year": int(my.group(1)), "month": int(mm.group(1)), "day": int(md.group(1))}
    patterns = [
        r"没年月日\s*[\|：:=]\s*\{\{死亡年月日と没年齢\|\d{4}\|\d{1,2}\|\d{1,2}\|(\d{4})\|(\d{1,2})\|(\d{1,2})",
        r"死亡年月日と没年齢\|\d{4}\|\d{1,2}\|\d{1,2}\|(\d{4})\|(\d{1,2})\|(\d{1,2})",
        r"没年月日\s*[\|：:=]\s*(\d{4})年(\d{1,2})月(\d{1,2})日",
        r"死没日\s*[\|：:=]\s*(\d{4})年(\d{1,2})月(\d{1,2})日",
        r"死亡日\s*[\|：:=]\s*(\d{4})-(\d{1,2})-(\d{1,2})",
    ]
    for p in patterns:
        m = re.search(p, text)
        if m:
            return {"year": int(m.group(1)), "month": int(m.group(2)), "day": int(m.group(3))}
    return None


def extract_gender(text):
    if re.search(r"性別\s*[\|：:]\s*男性", text):
        return "male"
    if re.search(r"性別\s*[\|：:]\s*女性", text):
        return "female"
    head = text[:500]
    if re.search(r"女優|女性", head):
        return "female"
    if re.search(r"男優|俳優|男性", head):
        return "male"
    return None


def extract_real_name(text):
    for p in [r"本名\s*[\|：:]\s*([^\|\n\}]+)", r"別名義\s*[\|：:]\s*([^\|\n\}]+)"]:
        m = re.search(p, text)
        if m:
            name = m.group(1).strip().rstrip("}").strip()
            if name and len(name) < 30:
                return name
    return None


def is_entertainer(text):
    entertainer_words = [
        "俳優", "女優", "タレント", "歌手", "アイドル", "声優",
        "お笑い", "芸人", "モデル", "ミュージシャン", "バンド",
        "音楽家", "作曲家", "作詞家", "プロデューサー", "司会者",
        "ナレーター", "レポーター", "ダンサー", "落語家", "漫才",
        "コメディアン", "グラビア", "スタント", "放送作家",
    ]
    return any(w in text[:2000] for w in entertainer_words)


def strip_cite(text):
    """refタグ・テンプレの括弧を浅く除去（検出の誤爆を減らす）"""
    text = re.sub(r"<ref[^>]*>.*?</ref>", " ", text, flags=re.DOTALL)
    text = re.sub(r"<ref[^>]*/>", " ", text)
    return text


def extract_events(text):
    """本文からイベント種別と発生年（近傍の◯◯◯◯年）を抽出"""
    text = strip_cite(text)
    # カテゴリ行・ソートキー以降のノイズを除去
    cut_positions = [text.find(m) for m in
                     ["[[Category:", "{{DEFAULTSORT", "{{デフォルトソート", "{{Normdaten"]]
    cut_positions = [p for p in cut_positions if p >= 0]
    if cut_positions:
        text = text[:min(cut_positions)]
    events = []
    seen = set()
    for etype, pats in EVENT_PATTERNS.items():
        for pat in pats:
            for m in re.finditer(pat, text):
                start = max(0, m.start() - 120)
                window = text[start:m.end() + 60]
                if etype == "suicide" and any(re.search(n, window) for n in NEGATIVE_CONTEXT):
                    continue
                kw_pos = m.start() - start
                # キーワード直前の年(<=80字)を優先、なければ直後40字
                before = window[:kw_pos + len(m.group(0))]
                after = window[kw_pos:]
                cand = [(abs(before.rfind(f"{y}年") - kw_pos), int(y)) for y in
                        re.findall(r"((?:19|20)\d{2})\s*年", before[-90:])]
                if not cand:
                    cand = [(abs(after.find(f"{y}年")), int(y)) for y in
                            re.findall(r"((?:19|20)\d{2})\s*年", after[:40])]
                cand = [c for c in cand if 1950 <= c[1] <= 2026]
                if not cand:
                    continue
                best = min(cand)[1]
                context = re.sub(r"[\{\}\|\[\]\n]", " ", window).strip()
                context = re.sub(r"\s+", " ", context)[:120]
                if (etype, best) in seen:
                    continue
                seen.add((etype, best))
                events.append({"type": etype, "year": best, "context": context})
    return events


def fill_gender_from_wikidata(records):
    """性別不明の人物をWikidataから一括補完"""
    unknown = [r["name"] for r in records if not r.get("gender")]
    if not unknown:
        return
    for i in range(0, len(unknown), 50):
        batch = unknown[i:i + 50]
        try:
            data = wiki_api_request({
                "action": "query", "titles": "|".join(batch),
                "prop": "pageprops", "redirects": "1"})
            pages = data.get("query", {}).get("pages", [])
            qids = {}
            norm = {}
            for n in data.get("query", {}).get("normalized", []) + data.get("query", {}).get("redirects", []):
                norm[n["to"]] = n["from"]
            for p in pages:
                qid = p.get("pageprops", {}).get("wikibase_item")
                if qid:
                    qids[p.get("title")] = qid
            if not qids:
                continue
            wparams = {"action": "wbgetentities", "ids": "|".join(qids.values()),
                       "props": "claims", "format": "json", "formatversion": "2"}
            wurl = WIKIDATA_API_URL + "?" + urllib.parse.urlencode(wparams)
            wreq = urllib.request.Request(wurl, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(wreq, timeout=30) as wresp:
                edata = json.loads(wresp.read().decode("utf-8"))
            ents = edata.get("entities", {})
            q2g = {}
            for qid, ent in ents.items():
                for cl in ent.get("claims", {}).get("P21", []):
                    val = cl.get("mainsnak", {}).get("datavalue", {}).get("value", {}).get("id")
                    if val == "Q6581097":
                        q2g[qid] = "male"
                    elif val == "Q6581072":
                        q2g[qid] = "female"
            for title, qid in qids.items():
                orig = norm.get(title, title)
                g = q2g.get(qid)
                for r in records:
                    if r["name"] in (title, orig) and not r.get("gender"):
                        r["gender"] = g
            time.sleep(REQUEST_INTERVAL)
        except Exception as e:
            log(f"  Wikidata性別補完エラー: {e}")


def load_existing_names():
    """過去データセットの人物はイベント抽出の種として使う"""
    names = []
    for path in ["data/marriage_dataset.json"]:
        p = os.path.join(os.path.dirname(__file__), path)
        if os.path.exists(p):
            try:
                with open(p, "r", encoding="utf-8") as f:
                    for d in json.load(f):
                        if d.get("name"):
                            names.append(d["name"])
            except Exception:
                pass
    return names


def save_output(records):
    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(records, f, ensure_ascii=False, indent=1)


def main():
    records = {}
    seen_titles = set()
    if os.path.exists(PROGRESS_PATH):
        with open(PROGRESS_PATH, "r", encoding="utf-8") as f:
            state = json.load(f)
        for r in state.get("records", []):
            records[r["name"]] = r
        seen_titles = set(state.get("seen_titles", []))
        log(f"再開: 既存{len(records)}件")

    def process_title(title, snippet, force_event_types=None):
        """タイトル→ページ取得→人物レコード化。収録ならTrue"""
        if title in seen_titles:
            return False
        if any(w in title for w in SKIP_TITLE_WORDS):
            seen_titles.add(title)
            return False
        if re.match(r"^(Category|カテゴリ|Template|Wikipedia|ファイル|プロジェクト|ノート|Portal|ヘルプ):", title):
            seen_titles.add(title)
            return False
        seen_titles.add(title)
        time.sleep(REQUEST_INTERVAL)
        try:
            text = get_page_text(title)
        except Exception as e:
            log(f"    ページ取得エラー ({title}): {e}")
            return False
        if not text or not is_entertainer(text):
            return False
        birth_date = extract_birth_date(text)
        if not birth_date:
            return False
        events = extract_events(text)
        if force_event_types:
            # カテゴリ由来(自殺)は没年月日で強制登録
            death = extract_death_date(text)
            for et in force_event_types:
                if et == "suicide":
                    ev = {"type": "suicide", "year": death["year"] if death else None,
                          "context": "自殺カテゴリ"}
                    if death:
                        ev["month"], ev["day"] = death["month"], death["day"]
                    if not any(e["type"] == "suicide" for e in events):
                        events.append(ev)
        if not events and force_event_types is None:
            # control候補：イベントなしでもbirthがあればコントロールとして残す
            pass
        name = title
        rec = records.get(name, {
            "name": name,
            "real_name": extract_real_name(text),
            "birth_date": birth_date,
            "gender": extract_gender(text),
            "events": [],
            "source": "wikipedia",
        })
        known = {(e["type"], e.get("year")) for e in rec["events"]}
        for e in events:
            if (e["type"], e.get("year")) not in known:
                rec["events"].append(e)
                known.add((e["type"], e.get("year")))
        rec["is_control"] = len(rec["events"]) == 0
        records[name] = rec
        return True

    # 1) 自殺カテゴリから収集（確実にイベントが取れる層）
    log("=== 自殺カテゴリ収集 ===")
    try:
        for title in get_category_members(SUICIDE_CATEGORY, 350):
            if len(records) >= TARGET_TOTAL:
                break
            process_title(title, "", force_event_types=["suicide"])
            if len(records) % SAVE_EVERY == 0:
                save_output(list(records.values()))
    except Exception as e:
        log(f"カテゴリ取得失敗: {e}")

    # 2) 過去データセット（不倫・離婚済判明166名）のイベント年を抽出
    log("=== 過去データセットからイベント年抽出 ===")
    for name in load_existing_names():
        if len(records) >= TARGET_TOTAL:
            break
        process_title(name, "")
        if len(records) % SAVE_EVERY == 0:
            save_output(list(records.values()))

    # 3) キーワード検索で各カテゴリを収集
    groups = [
        ("不倫", AFFAIR_KEYWORDS),
        ("スキャンダル", SCANDAL_KEYWORDS),
        ("離婚", DIVORCE_KEYWORDS),
        ("自殺", SUICIDE_KEYWORDS),
        ("コントロール", CONTROL_KEYWORDS),
    ]
    for label, keywords in groups:
        if len(records) >= TARGET_TOTAL:
            break
        log(f"=== {label} 検索 ===")
        for kw in keywords:
            if len(records) >= TARGET_TOTAL:
                break
            log(f"  検索: {kw} (現在{len(records)}件)")
            try:
                results = search_wikipedia(kw, limit=50)
            except Exception as e:
                log(f"    検索エラー: {e}")
                continue
            for title, snippet in results:
                if len(records) >= TARGET_TOTAL:
                    break
                process_title(title, snippet)
            if len(records) % SAVE_EVERY == 0:
                save_output(list(records.values()))

    # 性別不明分をWikidataで補完
    log("=== Wikidata性別補完 ===")
    fill_gender_from_wikidata(list(records.values()))

    save_output(list(records.values()))
    with open(PROGRESS_PATH, "w", encoding="utf-8") as f:
        json.dump({"records": list(records.values()), "seen_titles": list(seen_titles)}, f, ensure_ascii=False)

    # 集計
    n_events = sum(len(r["events"]) for r in records.values())
    n_ctrl = sum(1 for r in records.values() if r["is_control"])
    by_type = {}
    for r in records.values():
        for e in r["events"]:
            by_type[e["type"]] = by_type.get(e["type"], 0) + 1
    log(f"完了: {len(records)}人 / イベント{n_events}件 / コントロール{n_ctrl}人")
    log(f"内訳: {by_type}")
    log_fp.close()


if __name__ == "__main__":
    main()
