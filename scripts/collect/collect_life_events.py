# -*- coding: utf-8 -*-
"""
芸能人の「ポジティブ・キャリアイベント」データ収集スクリプト
- breakthrough : ブレイク・初主演・初出場・大ヒット・受賞・デビュー
- marriage     : 結婚・入籍・挙式（発生年）
- retire       : 引退・活動休止・退所・独立・移籍
- childbirth   : 出産（第◯子）
- couples      : 配偶者フィールドから夫婦ペアを解決（相性検証用）

入力: misfortune_dataset.json の既存人物を種にし、検索で補強
出力: life_events_dataset.json
"""

import json
import os
import re
import time
import urllib.request
import urllib.parse
from collect_misfortune_data import (
    wiki_api_request, get_page_text, search_wikipedia, get_category_members,
    extract_birth_date, extract_death_date, extract_gender, extract_real_name,
    is_entertainer, strip_cite, fill_gender_from_wikidata,
    REQUEST_INTERVAL, TARGET_TOTAL, SKIP_TITLE_WORDS,
)

OUTPUT_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data/life_events_dataset.json")
COUPLES_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data/couples_dataset.json")
LOG_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data/life_events_collect.log")
SAVE_EVERY = 10

POSITIVE_PATTERNS = {
    "breakthrough": [
        r"初主演", r"ブレイク", r"初出場", r"紅白", r"大ヒット", r"ヒット曲",
        r"代表曲", r"代表作", r"受賞", r"優勝", r"デビュー", r"売上",
        r"オリコン.{0,10}1位", r"ミリオン", r"主演デビュー",
    ],
    "marriage": [r"結婚", r"入籍", r"挙式"],
    "retire": [r"引退", r"活動休止", r"無期限休止", r"退所", r"独立", r"移籍", r"脱退"],
    "childbirth": [r"出産", r"男児", r"女児", r"第\d子"],
}

MARRIAGE_KEYWORDS = [
    "結婚 俳優", "結婚 女優", "結婚 タレント", "結婚 歌手",
    "結婚 お笑い", "結婚 芸人", "結婚 アイドル",
    "入籍 タレント", "結婚発表 俳優", "結婚発表 女優",
]
BREAKTHROUGH_KEYWORDS = [
    "ブレイク 俳優", "ブレイク 女優", "ブレイク タレント", "ブレイク 芸人",
    "初主演 俳優", "初主演 女優", "紅白 初出場", "大ヒット 歌手",
    "ミリオン 歌手", "受賞 俳優", "新人賞 俳優", "新人賞 女優",
    "優勝 お笑い", "M-1 優勝", "R-1 優勝", "キングオブコント",
]
RETIRE_KEYWORDS = [
    "引退 タレント", "引退 歌手", "引退 芸人", "活動休止 歌手",
    "活動休止 アイドル", "退所 タレント", "独立 タレント", "独立 俳優",
    "移籍 俳優", "移籍 女優", "脱退 アイドル",
]

SPOUSE_FIELD = re.compile(r"(?:配偶者|夫|妻)\s*=\s*\[\[([^\]|]+)(?:\|[^\]]*)?\]\]")

log_fp = open(LOG_PATH, "a", encoding="utf-8")


def log(msg):
    print(msg)
    log_fp.write(msg + "\n")
    log_fp.flush()


def extract_positive_events(text):
    """本文からポジティブイベントと発生年を抽出"""
    text = strip_cite(text)
    cut_positions = [text.find(m) for m in
                     ["[[Category:", "{{DEFAULTSORT", "{{デフォルトソート", "{{Normdaten"]]
    cut_positions = [p for p in cut_positions if p >= 0]
    if cut_positions:
        text = text[:min(cut_positions)]
    events = []
    seen = set()
    for etype, pats in POSITIVE_PATTERNS.items():
        for pat in pats:
            for m in re.finditer(pat, text):
                start = max(0, m.start() - 120)
                window = text[start:m.end() + 60]
                kw_pos = m.start() - start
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
                # marriage型は「離婚」が直前にあると誤検出しやすい
                if etype == "marriage" and re.search(r"離婚", before[-30:]):
                    continue
                if (etype, best) in seen:
                    continue
                seen.add((etype, best))
                events.append({"type": etype, "year": best, "context": context})
    return events


def extract_spouse(text):
    m = SPOUSE_FIELD.search(text)
    if m:
        name = m.group(1).strip()
        if 1 < len(name) < 20 and not any(w in name for w in SKIP_TITLE_WORDS):
            return name
    return None


def main():
    records = {}
    couples = []
    seen_titles = set()

    seeds = []
    base = os.path.dirname(__file__)
    for f_ in ["data/misfortune_dataset.json"]:
        p = os.path.join(base, f_)
        if os.path.exists(p):
            for r in json.load(open(p, encoding="utf-8")):
                if r.get("birth_date") and r.get("name"):
                    seeds.append((r["name"], r))

    def process_title(title, snippet="", seed_rec=None):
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
        if not text:
            return False
        if not seed_rec and not is_entertainer(text):
            return False
        birth_date = seed_rec["birth_date"] if seed_rec else extract_birth_date(text)
        if not birth_date:
            return False
        events = extract_positive_events(text)
        rec = records.get(title, {
            "name": title,
            "real_name": extract_real_name(text),
            "birth_date": birth_date,
            "gender": (seed_rec or {}).get("gender") or extract_gender(text),
            "events": [],
            "source": "wikipedia",
        })
        known = {(e["type"], e.get("year")) for e in rec["events"]}
        for e in events:
            if (e["type"], e.get("year")) not in known:
                rec["events"].append(e)
                known.add((e["type"], e.get("year")))
        records[title] = rec

        # 配偶者解決（本人のみ1段）
        sp = extract_spouse(text)
        if sp and sp != title:
            couples.append({"a": title, "a_birth": birth_date,
                            "a_gender": rec.get("gender"), "b": sp})
        return True

    # 1) 既存528名を走査
    log("=== 既存データセット走査 ===")
    for i, (name, rec) in enumerate(seeds):
        process_title(name, "", seed_rec=rec)
        if i % 25 == 0:
            log(f"  進捗 {i}/{len(seeds)} (records={len(records)})")
        if len(records) % SAVE_EVERY == 0:
            json.dump(list(records.values()), open(OUTPUT_PATH, "w", encoding="utf-8"), ensure_ascii=False)

    # 2) 検索で補強
    for label, kws in [("結婚", MARRIAGE_KEYWORDS), ("ブレイク", BREAKTHROUGH_KEYWORDS), ("引退/独立", RETIRE_KEYWORDS)]:
        log(f"=== {label} 検索 ===")
        for kw in kws:
            log(f"  検索: {kw} (現在{len(records)}件)")
            try:
                results = search_wikipedia(kw, limit=50)
            except Exception as e:
                log(f"    検索エラー: {e}")
                continue
            for title, snippet in results:
                process_title(title, snippet)
            if len(records) % SAVE_EVERY == 0:
                json.dump(list(records.values()), open(OUTPUT_PATH, "w", encoding="utf-8"), ensure_ascii=False)

    # 3) 配偶者の生年月日解決（本人がcouplesにいる場合のみ・上位250件まで）
    log("=== 配偶者解決 ===")
    uniq_sp = []
    sp_seen = set()
    for c in couples:
        if c["b"] not in sp_seen:
            sp_seen.add(c["b"])
            uniq_sp.append(c["b"])
    sp_info = {}
    for name in uniq_sp[:250]:
        time.sleep(REQUEST_INTERVAL)
        try:
            t = get_page_text(name)
        except Exception:
            continue
        if not t:
            continue
        bd = extract_birth_date(t)
        if bd:
            sp_info[name] = {"birth": bd, "gender": extract_gender(t)}
    # 離婚ペア判定: misfortuneデータでAまたはBに離婚イベントがあればdivorced
    divorce_names = set()
    for name, rec in seeds:
        if any(e.get("type") == "divorce" for e in rec.get("events", [])):
            divorce_names.add(name)
    for c in couples:
        info = sp_info.get(c["b"])
        if info:
            c["b_birth"] = info["birth"]
            c["b_gender"] = info["gender"]
            c["divorced"] = c["a"] in divorce_names or c["b"] in divorce_names
    couples_out = [c for c in couples if c.get("b_birth")]

    # 性別補完
    fill_gender_from_wikidata(list(records.values()))

    json.dump(list(records.values()), open(OUTPUT_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(couples_out, open(COUPLES_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    n_ev = sum(len(r["events"]) for r in records.values())
    by_type = {}
    for r in records.values():
        for e in r["events"]:
            by_type[e["type"]] = by_type.get(e["type"], 0) + 1
    log(f"完了: {len(records)}人 / イベント{n_ev}件 / 夫婦ペア{len(couples_out)}組")
    log(f"内訳: {by_type}")
    log_fp.close()


if __name__ == "__main__":
    main()
