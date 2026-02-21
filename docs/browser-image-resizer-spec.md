## 1. 概要
- 目的
  - 画像ファイルをブラウザ上でドラッグ＆ドロップするだけで、指定の「長辺/短辺(px)」「解像度(dpi)」に一括変換し、個別/一括でダウンロードできるWebサービスを提供する。
- 成功条件（MVPの合格基準）
  - PCブラウザ（Chrome/Edge/Safari最新）で、複数画像をD&D投入 → 指定プリセット（または任意値）で変換 → 変換結果を個別DL/ZIP一括DLできる。
  - 変換後の画像のピクセル寸法が指定どおりになる。
  - PNG/JPEGは「dpi相当のメタデータ」を出力ファイルに埋め込む。
    - PNG：pHYs（pixels per meter）でdpi相当を表現する。([w3.org](https://www.w3.org/TR/2003/REC-PNG-20031110/?utm_source=chatgpt.com))
    - JPEG：JFIF APP0のdensity（Xdensity/Ydensity + units）でdpi相当を表現する。([ecma-international.org](https://www.ecma-international.org/wp-content/uploads/ECMA_TR-98_1st_edition_june_2009.pdf?utm_source=chatgpt.com))
  - 変換処理はサーバーに画像を送信せず、ブラウザ内で完結する（静的ホスティング）。

### 採用した前提（決定）
- 変換処理：完全クライアントサイド（Canvas/OffscreenCanvas + メタデータ書き込み）で実装し、画像はサーバーにアップロードしない。
- 対応入力：PNG / JPEG / WebP
- 出力形式：ユーザーが選択できる（Auto / PNG / JPEG / WebP）
- アスペクト比（重要な推奨）
  - MVP：デフォルトは「比率維持（Contain）」で余白を付ける（余白色＝白）。
  - Should：オプションで「Crop（Cover）」を追加する（中心トリミング）。
  - Stretch（比率無視の引き伸ばし）は非提供（品質劣化が明確で事故りやすい）。
- メタデータ
  - Canvas経由の再エンコードでは、元画像のEXIF等メタデータは基本的に保持されない前提で実装する。([lists.whatwg.org](https://lists.whatwg.org/pipermail/whatwg-whatwg.org/2013-June/081990.html?utm_source=chatgpt.com))
  - プライバシー観点から「位置情報などは保持しない」を明記する（MVP仕様）。
  - dpiは以下の方針で扱う（推奨）
    - PNG/JPEG：標準的に参照されやすい領域へ埋め込む（上記のpHYs/JFIF）。
    - WebP：フォーマット自体に「解像度（dpi）を直接格納する標準フィールド」はない扱いとし、MVPではdpiメタデータ埋め込み対象外にする（UIで明示）。([lemkesoft.info](https://www.lemkesoft.info/forum/viewtopic.php?t=6835&utm_source=chatgpt.com))

## 2. 対象ユーザーと利用環境
- 想定ユーザー
  - Web制作・DTP作業で定型サイズの画像を量産する人
- 対応デバイス/ブラウザ
  - デスクトップ優先（PC）
  - ブラウザ：Chrome / Edge / Safari 最新2メジャー
  - モバイル：UI崩れないこと（最適化はPC優先）

## 3. スコープ
- MVPでやること
  - D&Dで画像追加、ファイル選択でも追加
  - プリセット選択（複数用意）＋任意値入力（長辺/短辺/幅/高さ、dpi）
  - 変換結果のプレビュー（サムネ＋サイズ情報）
  - 個別ダウンロード / ZIP一括ダウンロード
  - 変換キュー（進捗、エラー表示、リトライ）
  - GitHub Actions でレンタルサーバーへ自動デプロイ（pushで反映）
- MVPではやらないこと（非スコープ）
  - ユーザー登録/ログイン、画像のサーバー保存、共有URL
  - 高度な編集（回転/フィルタ/透かし）
  - HEIC/RAW対応

## 4. 機能要件

### 機能一覧（優先度付き：Must/Should/Could）
- Must
  - 画像の追加（ドラッグ＆ドロップ / ファイル選択）
  - 出力形式の選択（Auto / PNG / JPEG / WebP）
  - プリセット適用（複数プリセットを事前定義）
  - 任意設定（px：長辺/短辺/幅/高さ、dpi：数値）
  - リサイズ変換（比率維持：Contain、余白白）
  - 変換結果一覧（元/先の情報、ステータス）
  - 個別ダウンロード
  - ZIP一括ダウンロード
  - 変換中の進捗表示（少なくとも「処理中/完了/失敗」）
  - デプロイ（GitHub Actions→サーバー転送）
- Should
  - Crop（Cover：中心トリミング）モードの追加
  - JPEG品質（0.6〜1.0、デフォルト0.9）
  - ファイル名ルール（suffix付与、衝突回避）
  - 追加した画像の削除、全削除
- Could
  - プリセットのローカル保存（localStorage）
  - 余白色の選択（Contain時）
  - 変換後の推定ファイルサイズ表示

### 入力/出力/例外（エラー時の挙動）
- 入力
  - File（PNG/JPEG/WebP）
  - 設定
    - モード：Preset / Custom
    - リサイズ指定：
      - 「長辺=xxx px（短辺は比率計算）」または「幅/高さ=xxx/yyy px」
    - dpi：整数（1〜1200、デフォルト72）
    - アスペクト：Contain（MVP固定）、Cover（Should）
    - 出力形式：Auto/PNG/JPEG/WebP
    - JPEG品質：0.9（ShouldでUI提供）
- 出力
  - 変換済み画像ファイル（Blob）
  - ZIP（JSZipで生成）
  - 画面上に情報表示
    - 元：ファイル名、形式、px（W×H）
    - 先：形式、px（W×H）、dpi、推定印刷サイズ（inch/mm換算）
    - dpi埋め込み可否
      - PNG/JPEG：適用
      - WebP：MVPでは未適用（「dpiは表示のみ」）
- 例外/エラー
  - 未対応形式：対象アイテムを「失敗」にし、理由を表示
  - 画像デコード失敗：失敗＋理由表示
  - サイズ/枚数が上限超過：追加時に拒否しトースト表示
  - ZIP生成失敗：失敗＋「個別DLは可能」と案内
  - メモリ不足の疑い：バッチ数を減らすガイダンス表示

## 5. 画面設計

### 画面一覧
- 1画面構成（/）
  - 上部：ヘッダー（サービス名、簡易説明、プライバシー短文）
  - 中央：D&Dドロップゾーン
  - 設定パネル（プリセット/任意値/出力形式/モード）
  - 下部：変換結果リスト（カード or テーブル）
  - フッター：詳細（「画像はアップロードされません」等）

### 画面ごとの要素・操作・遷移
- ドロップゾーン
  - 操作：ドラッグでハイライト、ドロップで追加
  - 代替：ファイル選択ボタン（キーボード操作対応）
- 設定パネル
  - プリセット選択（セレクト）
  - 出力形式（セレクト：Auto/PNG/JPEG/WebP）
  - リサイズ指定（ラジオ：長辺指定 / 幅高さ指定）
  - dpi（数値入力）
  - アスペクト（MVPは表示のみ：Contain固定、Phase2でCover追加）
  - 実行ボタン：変換開始
- 結果リスト
  - 各アイテム：サムネ、元情報、先情報、ステータス、個別DL、削除
  - 一括操作：全削除、ZIP一括DL

### 主要なユーザーフロー（番号付き手順）
1. 画像をドロップゾーンにD&Dする（複数可）
2. 一覧にサムネと元情報を表示
3. プリセットを選ぶ、または任意値を入力し、出力形式を選択
4. 「変換開始」を押す
5. 逐次変換してステータス更新
6. 完了分は個別DLが可能になる
7. 「ZIP一括ダウンロード」で完了分をZIP化してDL

## 6. データ設計

### エンティティ一覧
- Preset
  - id: string
  - name: string
  - mode: "longEdge" | "widthHeight"
  - longEdgePx?: number
  - widthPx?: number
  - heightPx?: number
  - dpi: number
  - outputFormat: "auto" | "png" | "jpeg" | "webp"
  - aspectMode: "contain" | "cover"（MVPはcontain固定で保存）
  - jpegQuality?: number
- JobItem（1画像）
  - id: string
  - file: File
  - input: { name, type, sizeBytes, width, height }
  - settingsApplied: 解決済み設定
  - output: { blob?, url?, name?, type?, sizeBytes?, width?, height?, dpi?, dpiEmbedded?: boolean }
  - status: "queued" | "processing" | "done" | "error"
  - errorMessage?: string

### JSON例
```json
{
  "preset": {
    "id": "ogp-1200x630-72",
    "name": "OGP 1200×630 (72dpi)",
    "mode": "widthHeight",
    "widthPx": 1200,
    "heightPx": 630,
    "dpi": 72,
    "outputFormat": "jpeg",
    "aspectMode": "contain",
    "jpegQuality": 0.9
  }
}
```

### バリデーション方針
- 数値入力
  - px：1〜20000
  - dpi：1〜1200
  - jpegQuality：0.6〜1.0
- 画像追加の上限（サーバー負荷ではなく「ブラウザ負荷」基準で制御）
  - 1ファイル最大：20MB（デフォルト）
  - 最大枚数：50枚（デフォルト）
  - 合計ピクセル上限：80メガピクセル（例：8000×5000=40MPなら2枚まで、など）
  - 上限超過は追加拒否＋通知
- 整合
  - widthHeightで片方未入力は禁止
  - longEdgeで未入力は禁止

### 永続化方針
- MVP：永続化なし（リロードで消える）
- Could：プリセットの追加/編集をlocalStorageに保存

## 7. 非機能要件
- パフォーマンス
  - 逐次処理（同時並列はデフォルトOFF）でメモリ圧迫を抑える
  - 可能ならOffscreenCanvas + WorkerでUIブロックを軽減（対応ブラウザのみ）
- セキュリティ/プライバシー
  - 画像はネットワーク送信しない（通信は静的ファイル配信のみ）
  - 位置情報などEXIFは保持しない（Canvas再エンコードで基本的に落ちる前提）。([lists.whatwg.org](https://lists.whatwg.org/pipermail/whatwg-whatwg.org/2013-June/081990.html?utm_source=chatgpt.com))
- アクセシビリティ
  - ドロップゾーンはファイル選択ボタンを必須（キーボード操作）
  - 進捗/エラーはaria-liveで通知
  - ライトUI + アクセント1色でコントラスト確保
- 運用
  - 静的配信のみ。サーバー負荷はほぼ発生しない（画像処理はブラウザ側）。

## 8. 技術構成
- フロントエンド
  - Vite + React + TypeScript
  - 画像処理：Canvas / OffscreenCanvas（可能ならWorker）
  - ZIP：JSZip
  - UI：CSS Modules もしくは Tailwind（どちらかに統一）
- バックエンド
  - 不要（静的配信）
- dpiメタデータ書き込み（方針）
  - PNG：pHYsチャンク（pixels per meter）を付与/更新。([w3.org](https://www.w3.org/TR/2003/REC-PNG-20031110/?utm_source=chatgpt.com))
  - JPEG：JFIF APP0 density（Xdensity/Ydensity + units）を付与/更新。([ecma-international.org](https://www.ecma-international.org/wp-content/uploads/ECMA_TR-98_1st_edition_june_2009.pdf?utm_source=chatgpt.com))
  - WebP：MVP対象外（dpiの標準格納がない扱い。必要になったらEXIF/XMP格納をPhase3で検討）。([lemkesoft.info](https://www.lemkesoft.info/forum/viewtopic.php?t=6835&utm_source=chatgpt.com))
- 選定理由（決定打）
  - 静的配信で完結し、Xserverの共用環境でも安定運用できる（サーバー側処理ゼロ）。
  - 画像が外部に出ないため、作業用ツールとして安心して使える。

## 9. ディレクトリ構成（ツリー）
```txt
/
  README.md
  package.json
  vite.config.ts
  tsconfig.json
  public/
    favicon.svg
  src/
    main.tsx
    app/
      App.tsx
      styles.css
    components/
      DropZone.tsx
      SettingsPanel.tsx
      PresetSelect.tsx
      JobList.tsx
      JobCard.tsx
      ProgressBadge.tsx
    core/
      image/
        decodeImage.ts
        resizeContain.ts
        resizeCoverCrop.ts      # Phase2で追加
        exportImage.ts
        dpi/
          writeJpegDpi.ts
          writePngDpi.ts
      jobs/
        jobTypes.ts
        jobRunner.ts
      presets/
        defaultPresets.ts
        presetTypes.ts
    utils/
      bytes.ts
      filename.ts
      id.ts
  .github/
    workflows/
      deploy.yml
```

## 10. デプロイ/公開手順
- 公開先
  - レンタルサーバー上のサブドメイン
- デプロイ方式（GitHub Actions）
  - mainブランチへのpushでビルド→成果物をサーバーへ転送
- 手順
  1. サーバー側に公開ディレクトリを作成（例：`/home/<user>/public_html/subdomain/`）
  2. SSH接続できるデプロイ用ユーザー/鍵を準備
  3. GitHub Secretsに登録
     - `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_PATH`
  4. Actionsで `npm ci` → `npm run build` → `dist/` を rsync/scp で `DEPLOY_PATH` に転送
  5. サブドメインで動作確認

## 11. 実装フェーズ分解
- Phase 0: セットアップ
  - Vite+React+TS雛形
  - ESLint/Prettier
  - GitHub Actions（ビルド→転送）導入
- Phase 1: MVP（最短で動く）
  - D&D追加、一覧表示
  - プリセット/任意入力（出力形式選択含む）
  - Canvasリサイズ（Contain+余白白）
  - 出力（PNG/JPEG/WebP）
  - dpi埋め込み（PNG/JPEGのみ）
  - 個別DL、ZIP一括DL
  - 本番デプロイまで通す
- Phase 2: 改善
  - Cover（Crop）モード追加（中心トリミング）
  - JPEG品質UI
  - 上限（枚数/容量/総MP）とエラーUXの洗練
  - OffscreenCanvas+Worker（可能なら）で体感改善
- Phase 3: 拡張
  - プリセット編集＋localStorage保存
  - 余白色の選択
  - WebPのdpi相当メタ（EXIF/XMP格納）を「必要なら」検討・実装（互換性注意）

---

## 設計判断の理由（今回の回答を反映）

### 1) 出力形式
- PNG/JPEG/WebPをUIで選択可能にする（MVPでMust）

### 2) アスペクト比が合わない場合のおすすめ
- デフォルトを「Contain（余白付け）」にするのがおすすめ（事故りにくい）
  - 理由：トリミングは重要部分（文字・顔・ロゴ）を欠損しやすく、ツール用途でクレーム/手戻りの主因になる
- ただし「SNS用サムネ」「OGP」などはCropが便利なので、Phase2で「Cover（中心トリミング）」を追加し、用途で選べる形が最適

### 3) dpiの最適な扱い（おすすめ）
- 結論：PNG/JPEGは埋め込む、WebPはMVPでは埋め込まない（表示のみ）
  - PNGはpHYs、JPEGはJFIF densityにdpi相当が載せられるため、DTP/印刷系で比較的扱われやすい。([w3.org](https://www.w3.org/TR/2003/REC-PNG-20031110/?utm_source=chatgpt.com))
  - WebPは解像度を直接持たず、EXIF/XMPに入れる運用になるが、参照互換性が読みにくいのでMVPは避ける。([lemkesoft.info](https://www.lemkesoft.info/forum/viewtopic.php?t=6835&utm_source=chatgpt.com))
  - Canvas再エンコードは元メタデータが落ちる前提なので、dpiだけ“必要な分だけ付け直す”方針が実装/運用的に安定する。([lists.whatwg.org](https://lists.whatwg.org/pipermail/whatwg-whatwg.org/2013-June/081990.html?utm_source=chatgpt.com))

### 4) 入力上限（共用Xserverで負荷をかけない）
- サーバー負荷は基本ゼロ（静的配信のみ、変換はクライアント）なので、制限は「利用者ブラウザのメモリ/CPU保護」目的で設定する
- 推奨デフォルト
  - 1ファイル最大：20MB
  - 最大枚数：50枚
  - 合計ピクセル上限：80MP
  - 逐次処理（並列OFF）
