# ADR 0001: 技術スタックとバージョンの選定

- ステータス: 承認済み
- 日付: 2026-12-22

## コンテキスト

ブログシステムの基盤を構築するにあたり、フロントエンド・バックエンド・DB・テスト・開発環境の技術とバージョンを決める必要がある。学習目的も兼ねるため、モダンで長期的にサポートされる技術を選びつつ、**ライブラリ同士の互換性が確認できる安定版**を優先する。

バージョンは 2026-12-22 時点の npm / Packagist / Docker Hub の情報と、各パッケージの `peerDependencies`・`engines` を確認して選定した。

## 決定

### ランタイム

| 技術 | バージョン | 理由 |
|---|---|---|
| Node.js | 24 LTS（`node:24-bookworm-slim`、検証時 24.24.0） | LTS。Next.js 16（>=20.9）、Vitest 5（^22.12 / ^24）、jsdom 31 の要件を満たす。Next.js のドキュメントも Vitest 5 には Node.js 24.15 以降を推奨している。26 LTS は周辺ツールの対応実績を見て次回以降に検討する |
| PHP | 8.4（`php:8.4-cli-bookworm`、検証時 8.4.29） | Laravel 13（^8.3）・PHPUnit 12 の要件を満たす。8.5 も利用可能だが、拡張モジュールの対応状況を優先した。`composer.json` の `config.platform.php` で依存解決を 8.4 に固定している |
| MySQL | 8.4 LTS（検証時 8.4.10） | 長期サポート版。Cloud SQL への移行を想定し、Innovation リリース（9.x）は採用しない |

### フロントエンド

| 技術 | バージョン | 理由 |
|---|---|---|
| Next.js | 16.5.3 | App Router。`create-next-app@16` で生成。Cache Components（`cacheComponents`）が既定で有効 |
| React / React DOM | 19.3.1 | Next.js 16 の要件 |
| TypeScript | **6.0.3**（最新は 7.1） | `typescript-eslint` 8.77 と `eslint-config-next` 16.5 の対応範囲が `>=4.8.4 <6.1.0` のため、7.x では Lint が動作しない。`strict: true` |
| Tailwind CSS | 4.3.5 | Next.js 側は `@tailwindcss/turbopack`（create-next-app の既定）、Storybook（Vite）側は `@tailwindcss/vite` で処理する |
| react-markdown / remark-gfm | 10.1.0 / 4.0.1 | 記事本文（Markdown）の表示。[ADR 0003](0003-article-pages.md) |
| ESLint | **10.17.0** | 計画時は 9 系を予定していたが、ESLint 9 は npm 上でサポート終了（deprecated）と表示されていた。create-next-app 16.5 が ESLint 10 を標準採用しており、動作確認も成功したため 10 を採用した。ただし `eslint-config-next` が依存する `eslint-plugin-react` / `eslint-plugin-jsx-a11y` / `eslint-plugin-import` の `peerDependencies` は ESLint 9 までの宣言であり、**宣言上は対応範囲外**である。Lint の結果に異常があれば 9 系への切り戻しを検討する |
| eslint-config-next | 16.5.3 | Next.js と同じバージョン |
| Prettier | 3.10.3 | `eslint-config-prettier` 10 で ESLint との競合を無効化 |
| Storybook | 11.0.8（`@storybook/nextjs-vite`） | Next.js 15 / 16、TypeScript 5.9〜7、Vite 6〜8 に対応。機能は docs のみ有効化し、依存を最小限にした |
| Vite | 8.4.5 | Vitest と Storybook のビルドに使う。tsconfig の paths はネイティブ機能（`resolve.tsconfigPaths`）で解決し、`vite-tsconfig-paths` は使わない |

### バックエンド

| 技術 | バージョン | 理由 |
|---|---|---|
| Laravel | 13.48.0（スケルトン v13.11） | 最新の安定版メジャー。PHP ^8.3 |
| PHPUnit | 12.5.50 | Laravel スケルトンの指定（^12.5.12）に従う。13 系は Laravel 側の対応を待つ |
| Laravel Pint | 1.33.0 | Laravel 標準のコードフォーマッター |
| Laravel Sanctum | 採用しない | 認証は Identity Platform を予定しており、現時点では不要。`php artisan install:api` は使わず、API ルートを手動で登録した |
| Laravel Boost | 採用しない | Laravel スケルトン同梱の AI 向けファイルが導入を案内していたが、外部ライブラリを最小限にする方針のため見送った |

### テスト

| 技術 | バージョン | 用途 |
|---|---|---|
| Vitest | 5.1.2 | フロントエンドの単体テスト |
| React Testing Library | 16.3.3（+ `@testing-library/dom` 10、`@testing-library/jest-dom` 8） | コンポーネントのテスト |
| jsdom | 31.3.0 | Vitest のテスト環境 |
| PHPUnit | 12.5.50 | バックエンドの API テスト（SQLite インメモリ） |
| Playwright | 1.66.1（`mcr.microsoft.com/playwright:v1.66.1-noble`） | E2E テスト。ブラウザ同梱の公式イメージで実行し、ホストへのブラウザのインストールを不要にした |

### 開発環境・CI

| 技術 | バージョン | 理由 |
|---|---|---|
| Docker Compose | v2.24 以降（検証: v5.5.1） | `compose.yaml` 形式。ホストの Node.js / PHP に依存しない |
| npm | 11（Node.js 24 同梱） | パッケージマネージャを増やさないため pnpm / yarn は使わない |
| GitHub Actions | — | Lint → Unit Test → Build → E2E Test。ホストランナーに Docker / Compose が標準で入っているため、E2E を Docker-in-Docker なしで実行できる。Action は GitHub 公式のもののみ使い、コミット SHA で固定する（[ADR 0002](0002-github-actions.md)） |

## 補足の判断

### ローカルの backend サーバー

`php artisan serve` は、子プロセスに渡す環境変数を許可リスト（`APP_ENV`、`PATH` 等）で絞る。そのため、compose.yaml で渡す `DB_PASSWORD` などが Laravel に届かない。PHP 組み込みサーバーを Laravel のルータースクリプト（`vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php`）付きで直接起動する方式にした。本番用のサーバー構成は [ADR 0005](0005-production-images.md) を参照。

### フォント

create-next-app が生成した `next/font/google`（Geist）は、ビルド時に Google Fonts から取得するため CI・オフライン環境で失敗しうる。外部依存を減らすため、システムフォント（日本語フォールバック付き）に置き換えた。TODO: ブランドとしてのフォントを決める。

### E2E テストのネットワーク

ブラウザ → API（CORS）の経路をローカル開発環境と同じ条件で検証するため、Playwright コンテナ内でブラウザから見た `localhost:3000` / `localhost:8000` を frontend / backend に転送している（`tests/e2e/global-setup.ts`、Node.js 標準の `net` モジュールのみ使用）。

## 結果

- すべてのツールが互換性の範囲内で動作することを確認した（ESLint 10 と一部プラグインの宣言上の不一致を除く）
- TypeScript 7・ESLint のプラグインの対応状況は定期的に確認し、対応した時点でアップグレードする
- バージョンを変更する場合は本 ADR を更新するか、新しい ADR を追加する

## 将来採用予定の技術（今回は未導入）

| 区分 | 技術 |
|---|---|
| インフラ | Google Cloud（Cloud Run、Cloud SQL、Cloud Storage、Artifact Registry、Identity Platform、Secret Manager、Cloud Logging、Cloud Monitoring）、Terraform、Workload Identity Federation（GitHub Actions の OIDC）。Cloud Load Balancing と Cloud Armor は当面見送り（[ADR 0004](0004-api-switching-without-load-balancer.md)） |
| AI・データ分析 | Vertex AI、Gemini、BigQuery、Python、RAG |

TODO: Terraform と google プロバイダのバージョンは、インフラ構築フェーズで選定する。
