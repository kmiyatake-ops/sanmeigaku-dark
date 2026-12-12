# デビン算命学

算命学（命式・相性・年運）の Web アプリ + 有名人データ統計分析プロジェクト。

## ディレクトリ構成

```
/
├── index.html / batch_calculate.html   # アプリ本体（単体/バッチ計算）
├── styles.css / app.js / compat.js      # アプリコア
├── sanmeigaku-data.js                   # 干支・蔵干・天中殺等の基礎データと計算関数
├── sanmeigaku-analysis.js               # 命式分析ロジック（従星・位相法等）
├── fortune-analysis.js / fortune-extra.js / fortune-texts.js
├── kanji-data.js                        # 姓名判断データ
├── qrcode.min.js / sw.js / manifest.json / icon.svg / netlify.toml
├── sandbox_env.js                       # Node からアプリ関数を使う共有ローダー（loadApp）
│
├── docs/        # 研究文書（理論深掘り・メンバー鑑定・調査レポート）
├── data/        # データセット・分析結果（JSON/TSV/TXT/ログ）
│   └── archive/ # バックアップ・旧版データ
├── scripts/
│   ├── collect/  # データ収集（Wikipedia取得・クリーニング・マージ）
│   ├── analyze/  # 統計分析（症例対照・ロジスティック回帰・婚姻分析等）
│   ├── batch/    # Node バッチ計算（sandbox_env経由でアプリ関数を使用）
│   └── dev/      # devserver.py — no-cache 開発サーバー
└── tools/        # ブラウザ手動テストページ（test-celebrities 等）
```

## 実行規約

- **スクリプトはプロジェクトルートから実行**：`node scripts/batch/xxx.js`、`python scripts/collect/xxx.py`
- データファイルは `data/` 配下を参照（スクリプト内はルート絶対パス解決済み）
- `scripts/batch/*.js` は `require("../../sandbox_env")` でアプリ関数を使う

## 開発サーバー

```
python scripts/dev/devserver.py [ポート]   # デフォルト 8000
```

## ドキュメント

- `docs/メンバー鑑定46期.md` — 46期健診メンバー79名の個人鑑定（`scripts/batch/calc_members46.js` → `../write_members_fortune.py` で生成）
- `docs/十二大従星深掘り.md` — 青龍塾ブログ67記事の統合分析
- `../干支深掘り60.md` `../異常干支深掘り.md` `../算命学理論の深層.md` — 親フォルダの理論文書3点

## 個人情報

名簿・患者データ（`data/members46.json` 等）は `.gitignore` でコミット対象外。
