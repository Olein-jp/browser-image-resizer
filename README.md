# Browser Image Resizer

このプロジェクトは、**画像をブラウザ上でまとめてリサイズ**できるWebアプリです。  
画像はサーバーへ送られず、手元のブラウザ内だけで処理されます。

## これは何ができる？
- 複数画像をドラッグ＆ドロップして一括変換
- サイズ指定（長辺・短辺、または幅・高さ）
- dpi指定（印刷向け設定）
- 出力形式の選択（Auto / PNG / JPEG / WebP）
- 変換後の画像を1枚ずつ、またはZIPでまとめてダウンロード

## 主な特長
- 対応入力形式: PNG / JPEG / WebP
- リサイズ方法:  
  - `Contain`（比率を保って余白を追加）  
  - `Cover`（中央を基準にトリミング）
- PNG/JPEGはdpi情報を出力ファイルへ埋め込み
- 処理状況を一覧で確認可能（待機・処理中・完了・エラー）

## 使い方（利用者向け）
1. 画像をドロップゾーンに追加します。
2. プリセットを選ぶか、サイズ・dpiを手入力します。
3. 出力形式を選んで変換を実行します。
4. 完了した画像を個別またはZIPでダウンロードします。

## 制限（デフォルト）
- 1ファイル最大: 20MB
- 最大枚数: 50枚
- 合計ピクセル上限: 80MP

## 開発者向け
### セットアップ
```bash
npm install
npm run dev
```

### ビルド
```bash
npm run build
npm run preview
```

## デプロイ（GitHub Actions）
`main` へ push すると `.github/workflows/deploy.yml` が実行されます。

必要な Secrets:
- `DEPLOY_HOST`
- `DEPLOY_USER`
- `DEPLOY_SSH_KEY`
- `DEPLOY_PATH`
