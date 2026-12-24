# システム構成

## 1. 全体像

フロントエンド（Next.js）とバックエンド（Laravel REST API）を分離し、API を介してデータを取得する。両者は独立してビルド・デプロイできる。

```mermaid
flowchart LR
  subgraph Client
    Browser[ブラウザ]
  end
  subgraph Frontend["frontend（Next.js）"]
    RSC[Server Components]
    CC[Client Components]
  end
  subgraph Backend["backend（Laravel）"]
    API[REST API<br/>/api/*]
  end
  DB[(MySQL)]

  Browser --> RSC
  Browser --> CC
  RSC -->|API_INTERNAL_BASE_URL| API
  CC -->|NEXT_PUBLIC_API_BASE_URL<br/>CORS| API
  API --> DB
```

| コンポーネント | 責務 |
|---|---|
| frontend | 画面の描画（SSR / ストリーミング）、ルーティング、API の呼び出し。データを直接保持しない |
| backend | ビジネスロジック、データの永続化、認可。JSON の REST API を提供する |
| MySQL | データの永続化 |

## 2. ローカル開発環境（Docker Compose）

```mermaid
flowchart TB
  subgraph Host["ホスト（127.0.0.1 のみ公開）"]
    P3000[":3000"]
    P6006[":6006 Storybook"]
    P8000[":8000"]
    P3306[":3306"]
  end
  subgraph Compose["Docker Compose ネットワーク"]
    FE["frontend<br/>node:24 / next dev"]
    BE["backend<br/>php:8.4 / 組み込みサーバー"]
    MY[("mysql<br/>mysql:8.4")]
    E2E["e2e（profile）<br/>Playwright"]
  end
  P3000 --> FE
  P6006 --> FE
  P8000 --> BE
  P3306 --> MY
  FE -->|http://backend:8000| BE
  BE -->|mysql:3306| MY
  E2E -->|localhost 転送| FE
  E2E -->|localhost 転送| BE
```

- ソースコードをバインドマウントし、ホットリロードする
  - Next.js: `next dev`（Turbopack）の Fast Refresh
  - Laravel: PHP 組み込みサーバー（リクエストごとにコードを読み込む）
- `node_modules`・`.next` は匿名ボリュームとし、ホストの環境と混在させない
- 起動順序はヘルスチェックで制御する（mysql → backend → frontend）

> `php artisan serve` は子プロセスへ渡す環境変数を許可リストで絞るため、コンテナの環境変数（`DB_PASSWORD` 等）が Laravel に渡らない。そのため PHP 組み込みサーバーを Laravel のルータースクリプト付きで直接起動している。

## 3. API の呼び出し経路

| 呼び出し元 | 接続先の環境変数 | ローカルでの値 | 備考 |
|---|---|---|---|
| Server Components | `API_INTERNAL_BASE_URL` | `http://backend:8000` | 実行時に読み込む。ブラウザには公開されない |
| Server Components（Go 版 API） | `API_GO_INTERNAL_BASE_URL` | `http://backend-go:8000` | ローカル開発・CI 専用。設定した環境だけ、記事の画面に PHP / Go の切り替えボタンを表示する（[ADR 0007](../adr/0007-go-api-switching.md)）。本番では設定しない |
| Client Components | `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8000` | **ビルド時に埋め込まれる**。CORS の対象 |

- 存在しない記事などの 404 画面は、HTTP ステータス 200 と `noindex` で返る（Cache Components の仕様。[ADR 0003](../adr/0003-article-pages.md)）
- 本番ではロードバランサを使わず、Next.js のサーバー側から `API_INTERNAL_BASE_URL` の URL を呼び出す。API の実装（Laravel / Go 等）の切り替えもこの変数で行う（[ADR 0004](../adr/0004-api-switching-without-load-balancer.md)）
- 業務 API はブラウザから直接呼び出さない。`NEXT_PUBLIC_API_BASE_URL` は API 接続確認画面でのみ使う
- TODO: 本番で API 接続確認画面を無効にするか（残す場合は `NEXT_PUBLIC_*` がビルド時に固定されるため、環境ごとのビルドが必要）

## 4. 環境変数による環境差異の管理

| ファイル | 読み込み元 | Git 管理 |
|---|---|---|
| `.env.example` → `.env` | Docker Compose（ポート、MySQL の資格情報） | `.env.example` のみ |
| `backend/.env.example` → `backend/.env` | Laravel | `.env.example` のみ |
| `frontend/.env.example` | Docker を使わない場合の参考 | `.env.example` のみ |

- コンテナの環境変数は `backend/.env` より優先される（DB 接続情報は compose.yaml から渡す）
- 本番環境の秘密情報は Secret Manager で管理し、Cloud Run の環境変数・シークレットとして注入する（次フェーズ）

## 5. 認証と認可の分離（方針）

```mermaid
sequenceDiagram
  participant B as ブラウザ
  participant IdP as Identity Platform
  participant FE as frontend
  participant API as backend
  B->>IdP: ログイン（認証）
  IdP-->>B: ID トークン
  B->>FE: 画面遷移
  FE->>API: API 呼び出し（Authorization: Bearer）
  API->>API: トークン検証（認証）
  API->>API: ポリシーで権限判定（認可）
  API-->>FE: JSON
```

- **認証**（誰か）: Identity Platform に委譲する。backend はトークンの検証のみ行う
- **認可**（何ができるか）: backend の Laravel Policy / Gate で判定する。frontend の表示制御は利便性のためであり、セキュリティ境界にしない
- TODO: トークンの保持方式（Cookie / メモリ）、セッション管理、CSRF 対策を認証実装時に確定する

## 6. ディレクトリ構成

```text
/
├── frontend/          Next.js（src/app: ページ、src/components: UI、src/lib: API クライアント）
├── backend/           Laravel（app/Http/Controllers/Api: API、routes/api.php: ルーティング）
├── backend-go/        記事の参照用 API の Go 実装（ローカル開発・CI 専用。ADR 0007）
├── infrastructure/    Terraform（modules/、environments/{dev,prod}/）
├── tests/e2e/         Playwright
├── docs/              設計ドキュメント
├── scripts/           開発用スクリプト
└── compose.yaml       ローカル開発環境
```

## 7. 拡張の方針

- 機能追加は、まず API（backend）と画面（frontend）を素直に実装し、重複が明確になってから共通化する
- バックエンドは Laravel 標準の構成（Controller / FormRequest / Resource / Policy / Eloquent）を基本とし、Repository 層などの追加の抽象化は必要になるまで導入しない
- 記事の更新処理には軽量な DDD を適用し、業務ルールを `Post` と値オブジェクトに置く（[ADR 0006](../adr/0006-lightweight-ddd.md)）
- 非同期処理（画像変換、AI 処理等）が必要になった時点で、キュー（Cloud Tasks / Pub/Sub）を検討する（TODO）
