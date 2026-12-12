# -*- coding: utf-8 -*-
"""
misfortune_dataset.json のクリーニング
- 年齢異常値・回顧パターン・作品タイトル内キーワードの誤検出イベントを除去
- 性別不明の非人物レコードを除去
出力: misfortune_dataset.json（元は .bak に保存）
"""
import json
import os
import re
import shutil

BASE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IN_PATH = os.path.join(BASE, "data/misfortune_dataset.json")

MIN_AGE = {"affair": 16, "divorce": 18, "scandal": 14, "suicide": 10}
MAX_AGE = {"affair": 90, "divorce": 90, "scandal": 90, "suicide": 99}

RETRO = re.compile(
    r"離婚後|離婚してから|離婚\d+年|離婚直後|不倫後|不倫してから|逮捕後|釈放後|"
    r"不祥事後|スキャンダル後|事件後|騒動後|孫|祖母|祖父|Otheruses")
KEYWORDS_BY_TYPE = {
    "affair": r"不倫|浮気|愛人|密会|二股",
    "divorce": r"離婚|離縁|別居",
    "scandal": r"逮捕|起訴|書類送検|処分|謹慎|降板|契約解除|脱税|薬物|大麻|覚醒剤|覚せい剤|MDMA|コカイン|飲酒運転|ひき逃げ|暴行|傷害|わいせつ|セクハラ|パワハラ|不祥事|スキャンダル|炎上",
    "suicide": r"自殺|自死|死去|急死|病死|事故死",
}
QUOTE_SPAN = re.compile(r"[「『][^」』]{0,40}[」』]|「[^」』]*$")


def only_quoted(ctx, etype):
    stripped = QUOTE_SPAN.sub(" ", ctx)
    return not re.search(KEYWORDS_BY_TYPE[etype], stripped)


def main():
    records = json.load(open(IN_PATH, encoding="utf-8"))
    # 性別不明だが実在する個人（保持して性別を補完）
    REAL_PERSONS = {"大本萌景": "female", "鷹野日南": "female", "りんごちゃん (ものまねタレント)": "female"}
    dropped_records = []
    kept = []
    for r in records:
        if not r.get("gender"):
            if r["name"] in REAL_PERSONS:
                r["gender"] = REAL_PERSONS[r["name"]]
            else:
                dropped_records.append(r["name"])
                continue
        kept.append(r)

    dropped_ev = {"age": 0, "retro": 0, "quoted": 0}
    for r in kept:
        by = int(r["birth_date"][:4]) if r.get("birth_date") else 0
        out = []
        for e in r.get("events", []):
            t = e["type"]
            age = e["year"] - by if by else 99
            if age < MIN_AGE.get(t, 10) or age > MAX_AGE.get(t, 95):
                dropped_ev["age"] += 1
                continue
            ctx = e.get("context", "")
            if RETRO.search(ctx):
                dropped_ev["retro"] += 1
                continue
            if only_quoted(ctx, t):
                dropped_ev["quoted"] += 1
                continue
            out.append(e)
        r["events"] = out

    shutil.copy(IN_PATH, IN_PATH + ".bak")
    json.dump(kept, open(IN_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    n_ev = sum(len(r["events"]) for r in kept)
    from collections import Counter
    by_type = Counter(e["type"] for r in kept for e in r["events"])
    print(f"records: {len(records)} -> {len(kept)} (removed {len(dropped_records)}: {dropped_records[:8]})")
    print(f"events removed: {dropped_ev}")
    print(f"events: {n_ev} / by_type: {dict(by_type)}")


if __name__ == "__main__":
    main()
