# -*- coding: utf-8 -*-
"""
life_events_dataset.json のクリーニング
- 非人物レコード（コンビ・グループ・レーベル等）を除去
- 性別不明の実在人物3名に性別を設定
- 年齢異常値・回顧パターン・作品タイトル内キーワードの誤検出イベントを除去
- 死亡後のイベントを除去（misfortune_dataset の自殺イベント年を利用）
出力: life_events_dataset.json（元は .bak に保存）
"""
import json
import os
import re
import shutil

BASE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IN_PATH = os.path.join(BASE, "data/life_events_dataset.json")
MIS_PATH = os.path.join(BASE, "data/misfortune_dataset.json")

# 性別不明だが実在する個人（残す）
REAL_PERSONS = {
    "大本萌景": "female",
    "鷹野日南": "female",
    "りんごちゃん (ものまねタレント)": "female",
}
# 性別ありだがグループ（除去）
GROUP_WITH_GENDER = {"ブッチャーブラザーズ"}

MIN_AGE = {"breakthrough": 10, "marriage": 16, "retire": 15, "childbirth": 14}
MAX_AGE = {"breakthrough": 90, "marriage": 90, "retire": 95, "childbirth": 60}

# 回顧・参照パターン（イベントそのものではなく過去の出来事への言及）
# 「結婚して」「出産して」はイベント記述にも使われるため除外（「〜してから」「〜後」のみ回顧と断定）
RETRO = re.compile(
    r"引退後|引退から|引退してから|引退して\d|引退\d+年|引退直後|引退記念|復帰後|結婚後|結婚してから|結婚生活|結婚していた|結婚\d+年|結婚直後|出産直後|"
    r"出産後|出産してから|出産した後|出産\d+年|独立後|移籍後|脱退後|活動休止後|デビュー後|"
    r"結婚相談|婚活|結婚式場|結婚指輪|結婚情報|離婚後|孫|祖母|祖父|Otheruses|既に.{0,10}引退")
# 作品タイトル・固有名詞内のキーワード（「」「『』内のみにキーワードが出現する場合は誤検出）
KEYWORDS_BY_TYPE = {
    "marriage": r"結婚|入籍|挙式",
    "childbirth": r"出産|男児|女児|第\d子",
    "retire": r"引退|活動休止|無期限休止|退所|独立|移籍|脱退",
    "breakthrough": r"初主演|ブレイク|初出場|紅白|大ヒット|ヒット曲|代表曲|代表作|受賞|優勝|デビュー|売上|オリコン|ミリオン|主演デビュー",
}
QUOTE_SPAN = re.compile(r"[「『][^」』]{0,40}[」』]|「[^」』]*$")


def only_quoted(ctx, etype):
    """コンテキスト内のキーワード出現がすべて引用符内ならTrue"""
    stripped = QUOTE_SPAN.sub(" ", ctx)
    return not re.search(KEYWORDS_BY_TYPE[etype], stripped)


def main():
    records = json.load(open(IN_PATH, encoding="utf-8"))
    mis = json.load(open(MIS_PATH, encoding="utf-8")) if os.path.exists(MIS_PATH) else []
    death_year = {}
    for r in mis:
        for e in r.get("events", []):
            if e.get("type") == "suicide" and e.get("year"):
                death_year[r["name"]] = e["year"]

    dropped_records = 0
    kept = []
    for r in records:
        name = r["name"]
        if name in GROUP_WITH_GENDER:
            dropped_records += 1
            continue
        if not r.get("gender"):
            if name in REAL_PERSONS:
                r["gender"] = REAL_PERSONS[name]
            else:
                dropped_records += 1
                continue
        kept.append(r)

    dropped_ev = {"age": 0, "retro": 0, "quoted": 0, "death": 0}
    for r in kept:
        by = int(r["birth_date"][:4])
        dy = death_year.get(r["name"])
        out = []
        for e in r.get("events", []):
            age = e["year"] - by
            t = e["type"]
            if age < MIN_AGE.get(t, 10) or age > MAX_AGE.get(t, 90):
                dropped_ev["age"] += 1
                continue
            if dy and e["year"] > dy:
                dropped_ev["death"] += 1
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
    print(f"records: {len(records)} -> {len(kept)} (removed {dropped_records})")
    print(f"events removed: {dropped_ev}")
    print(f"events: {n_ev} / by_type: {dict(by_type)}")


if __name__ == "__main__":
    main()
