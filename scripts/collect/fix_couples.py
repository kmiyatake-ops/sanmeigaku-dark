# -*- coding: utf-8 -*-
"""
couples_dataset.json の修正
1. 逆順重複ペアを除去
2. 非人物レコード由来のペアを除去
3. 欠損性別をWikidataで補完（残りはパートナー性別から推定）
4. メンバー情報キャッシュ(member_info.json)を構築: ページから生年・性別・結婚年・離婚年
5. 離婚判定を正確化: 「ペア共通の結婚年より後の離婚」=離婚ペア
   （メンバー個人の過去の離婚歴では離婚ペアとしない）
出力: couples_dataset.json（元は .bak に保存）
"""
import json
import os
import time
import urllib.request
from collect_misfortune_data import (
    get_page_text, extract_events, extract_birth_date, extract_gender,
    fill_gender_from_wikidata, REQUEST_INTERVAL,
)
from collect_life_events import extract_positive_events

BASE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
COUPLES_PATH = os.path.join(BASE, "data/couples_dataset.json")
LIFE_PATH = os.path.join(BASE, "data/life_events_dataset.json")
MIS_PATH = os.path.join(BASE, "data/misfortune_dataset.json")
MEMBER_PATH = os.path.join(BASE, "data/member_info.json")


def load_member_cache():
    if os.path.exists(MEMBER_PATH):
        return json.load(open(MEMBER_PATH, encoding="utf-8"))
    return {}


def fetch_member(name, cache, life, mis):
    if name in cache and cache[name].get("done"):
        return cache[name]
    info = cache.get(name, {})
    # 既存データから取得できる情報
    lrec = life.get(name)
    mrec = mis.get(name)
    if lrec:
        info["birth"] = info.get("birth") or lrec.get("birth_date")
        info["gender"] = info.get("gender") or lrec.get("gender")
        info["marriage_years"] = sorted({e["year"] for e in lrec.get("events", [])
                                         if e["type"] == "marriage"})
    if mrec:
        info["birth"] = info.get("birth") or mrec.get("birth_date")
        info["gender"] = info.get("gender") or mrec.get("gender")
        info["divorce_years"] = sorted({e["year"] for e in mrec.get("events", [])
                                        if e["type"] == "divorce"})
        info.setdefault("marriage_years", [])
    # ページを取得して不足分を埋める（結婚年 or 離婚年が無い場合のみ）
    need_page = not info.get("marriage_years") or not info.get("divorce_years") \
        or not info.get("birth") or not info.get("gender")
    if need_page:
        time.sleep(REQUEST_INTERVAL)
        try:
            t = get_page_text(name)
        except Exception:
            t = None
        if t:
            info["birth"] = info.get("birth") or extract_birth_date(t)
            info["gender"] = info.get("gender") or extract_gender(t)
            if not info.get("marriage_years"):
                info["marriage_years"] = sorted(
                    {e["year"] for e in extract_positive_events(t) if e["type"] == "marriage"})
            if not info.get("divorce_years"):
                info["divorce_years"] = sorted(
                    {e["year"] for e in extract_events(t) if e["type"] == "divorce"})
    info.setdefault("marriage_years", [])
    info.setdefault("divorce_years", [])
    info["done"] = True
    cache[name] = info
    return info


def main():
    couples = json.load(open(COUPLES_PATH, encoding="utf-8"))
    life = {r["name"]: r for r in json.load(open(LIFE_PATH, encoding="utf-8"))}
    mis = {r["name"]: r for r in json.load(open(MIS_PATH, encoding="utf-8"))}
    cache = load_member_cache()

    # 1) 逆順重複・非人物ペア除去
    seen = set()
    out = []
    for c in couples:
        key = tuple(sorted([c["a"], c["b"]]))
        if key in seen or c["a"] not in life:
            continue
        seen.add(key)
        out.append(c)
    print(f"couples: {len(couples)} -> {len(out)}", flush=True)

    # 2) 全メンバーの情報をキャッシュ付きで収集
    members = sorted({x for c in out for x in (c["a"], c["b"])})
    to_fetch = [m for m in members if not (m in cache and cache[m].get("done"))]
    print(f"members={len(members)}, new fetch={len(to_fetch)}", flush=True)
    for i, name in enumerate(to_fetch):
        fetch_member(name, cache, life, mis)
        if i % 20 == 0:
            json.dump(cache, open(MEMBER_PATH, "w", encoding="utf-8"), ensure_ascii=False)
            print(f"  member fetch {i}/{len(to_fetch)}", flush=True)
    json.dump(cache, open(MEMBER_PATH, "w", encoding="utf-8"), ensure_ascii=False)

    # 3) 性別補完
    pseudo = [{"name": c["b"], "gender": c.get("b_gender") or (cache.get(c["b"]) or {}).get("gender")}
              for c in out]
    fill_gender_from_wikidata(pseudo)
    for c, p in zip(out, pseudo):
        c["a_gender"] = c.get("a_gender") or (cache.get(c["a"]) or {}).get("gender")
        c["b_gender"] = c.get("b_gender") or p.get("gender") or (cache.get(c["b"]) or {}).get("gender")
        c["b_birth"] = c.get("b_birth") or (cache.get(c["b"]) or {}).get("birth")
    for c in out:
        if not c.get("b_gender") and c.get("a_gender"):
            c["b_gender"] = "female" if c["a_gender"] == "male" else "male"
            c["b_gender_inferred"] = True
        if not c.get("a_gender") and c.get("b_gender"):
            c["a_gender"] = "female" if c["b_gender"] == "male" else "male"
            c["a_gender_inferred"] = True

    # 4) 結婚年（ペア共通年を優先）と離婚判定
    for c in out:
        ia = cache.get(c["a"], {})
        ib = cache.get(c["b"], {})
        ma, mb = set(ia.get("marriage_years", [])), set(ib.get("marriage_years", []))
        common = sorted(ma & mb)
        c["marriage_year"] = common[-1] if common else (max(ma) if ma else (max(mb) if mb else None))
        da, db = set(ia.get("divorce_years", [])), set(ib.get("divorce_years", []))
        all_div = sorted(da | db)
        if c["marriage_year"]:
            c["divorced"] = any(y > c["marriage_year"] for y in all_div)
            c["divorce_year"] = next((y for y in all_div if y > c["marriage_year"]), None)
        else:
            # 結婚年不明: 両方に離婚歴なし→継続扱い、離婚歴あり→不明確だが離婚扱い
            c["divorced"] = bool(all_div)
            c["divorce_year"] = all_div[-1] if all_div else None
    dv = sum(1 for c in out if c["divorced"])
    unknown_my = sum(1 for c in out if not c.get("marriage_year"))
    print(f"divorced={dv} / continuing={len(out) - dv} (marriage_year不明={unknown_my})", flush=True)

    import shutil
    if not os.path.exists(COUPLES_PATH + ".bak2"):
        shutil.copy(COUPLES_PATH, COUPLES_PATH + ".bak2")
    json.dump(out, open(COUPLES_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("saved", COUPLES_PATH, flush=True)


if __name__ == "__main__":
    main()
