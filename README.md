# Tech Blog

Google Cloud 上で稼働させることを目標としたブログシステムです。モダンな Web アプリケーション設計、Docker、Terraform、CI/CD、セキュリティ、自動テストを実践的に学ぶことも目的としています。

> 現在のフェーズ: **記事機能の実装**。記事の一覧・詳細表示まで実装済みです。記事の作成・編集・ログイン・AI 機能・GCP へのデプロイは未実装です。

## 構成

| ディレクトリ | 内容 |
|---|---|
| [frontend/](frontend/) | Next.js 16（App Router）+ TypeScript + Tailwind CSS |
| [backend/](backend/) | Laravel 13 の REST API |
| [infrastructure/](infrastructure/) | Terraform（構成のみ。リソース定義は次フェーズ） |
| [tests/e2e/](tests/e2e/) | Playwright による E2E テスト |
| [docs/](docs/) | 設計ドキュメント・ADR |
| [scripts/](scripts/) | 開発用スクリプト |

```mermaid
flowchart LR
  Browser[ブラウザ] -->|:3000| FE[frontend<br/>Next.js]
  Browser -->|:8000 CORS| BE[backend<br/>Laravel]
  FE -->|サーバーサイド<br/>http://backend:8000| BE
  BE --> DB[(mysql<br/>MySQL 8.4)]
```

詳細は [docs/architecture/overview.md](docs/architecture/overview.md) を参照してください。

## 必要なもの

- Docker Desktop（Docker Engine 29 以降、Docker Compose v2.24 以降を推奨）
- Git
- bash（セットアップスクリプトで使用）

Node.js・PHP・Composer をホストにインストールする必要はありません。すべてコンテナ内で実行します。

## セットアップ

```bash
git clone <このリポジトリ>
cd techblog
./scripts/setup.sh
```

`scripts/setup.sh` は次の処理を行います（何度実行しても既存の `.env` は上書きしません）。

1. `.env.example` → `.env`、`backend/.env.example` → `backend/.env` をコピー
2. コンテナイメージをビルドし、Composer の依存をインストール
3. ローカル用の `APP_KEY` を生成（`backend/.env` にのみ書き込み）
4. コンテナを起動し、マイグレーションを実行
5. サンプル記事を投入（既存の記事は変更しない）

完了後、以下にアクセスできます。

| URL | 内容 |
|---|---|
| http://localhost:3000 | トップページ |
| http://localhost:3000/articles | 記事一覧 |
| http://localhost:3000/api-check | API 接続確認（サーバーサイド・ブラウザの両方から確認） |
| http://localhost:8000/api/health | ヘルスチェック API |
| http://localhost:8002/api/health | Go 版 API のヘルスチェック（ローカル開発・CI 専用） |
| http://localhost:8000/api/db-check | DB 接続確認 API（ローカル環境のみ） |

本番用イメージの動作を確認する場合は、開発環境を起動した状態で次を実行します（http://localhost:3001/articles）。DB は開発環境と共用します。

```bash
docker compose --profile production up -d --build --wait prod-frontend   # 起動
docker compose --profile production rm -sf prod-frontend prod-backend     # 停止・削除
```

ポートを変更する場合はルートの `.env` の `FRONTEND_PORT` / `BACKEND_PORT` / `BACKEND_GO_PORT` / `STORYBOOK_PORT` / `MYSQL_PORT` を編集してください。

## 日常の操作

```bash
docker compose up -d --wait        # 起動（ヘルスチェック完了まで待機）
docker compose logs -f backend     # ログの確認
docker compose stop                # 停止
docker compose down                # コンテナを削除（DB データは残る）
```

ソースコードはバインドマウントしているため、変更は自動的に反映されます（Next.js は Fast Refresh、Laravel はリクエストごとに再読み込み）。Go（`backend-go/`）のみ、`docker compose restart backend-go` で反映します。

`package.json` を変更した場合は、コンテナ内の `node_modules` を作り直すため次を実行します。

```bash
docker compose up -d --build --wait -V frontend
```

> **注意**: `docker compose down -v` は MySQL のデータ（名前付きボリューム）も削除します。

## テスト・Lint

```bash
# フロントエンド
docker compose exec frontend npm run lint
docker compose exec frontend npm run typecheck
docker compose exec frontend npm run format:check
docker compose exec frontend npm test

# バックエンド
docker compose exec backend php artisan test
docker compose exec backend ./vendor/bin/pint --test

# Go 版 API
docker compose exec backend-go go test ./...
docker compose exec backend-go go vet ./...
docker compose exec backend-go gofmt -l .

# E2E（アプリケーションが起動している状態で実行）
docker compose --profile e2e run --rm e2e

# PHP と Go の API の一致の確認のみ
docker compose --profile e2e run --rm e2e sh -c 'npm ci && npx playwright test specs/api-contract.spec.ts'

# Storybook（http://localhost:6006）
docker compose exec frontend npm run storybook -- --host 0.0.0.0
```

## CI/CD

GitHub Actions（[.github/workflows/ci.yml](.github/workflows/ci.yml)）で、Pull Request と `main` への push のたびに Lint → Unit Test → Build → E2E Test を実行します。GCP へのデプロイは次フェーズで追加します。

## ドキュメント

| ドキュメント | 内容 |
|---|---|
| [CLAUDE.md](CLAUDE.md) | AI 開発ルール・ガードレール |
| [docs/requirements/overview.md](docs/requirements/overview.md) | 要件定義 |
| [docs/architecture/overview.md](docs/architecture/overview.md) | システム構成 |
| [docs/architecture/infrastructure.md](docs/architecture/infrastructure.md) | 将来の GCP 構成 |
| [docs/api/overview.md](docs/api/overview.md) | API 設計方針 |
| [docs/database/overview.md](docs/database/overview.md) | DB 設計方針 |
| [docs/security/overview.md](docs/security/overview.md) | セキュリティ設計方針 |
| [docs/adr/0001-technology-stack.md](docs/adr/0001-technology-stack.md) | 技術選定理由 |
| [docs/adr/0002-github-actions.md](docs/adr/0002-github-actions.md) | CI/CD を GitHub Actions に変更した理由 |
| [docs/adr/0003-article-pages.md](docs/adr/0003-article-pages.md) | 記事の一覧・詳細表示の設計 |
| [docs/adr/0004-api-switching-without-load-balancer.md](docs/adr/0004-api-switching-without-load-balancer.md) | ロードバランサを使わない API の切り替え方法 |
| [docs/adr/0005-production-images.md](docs/adr/0005-production-images.md) | 本番用コンテナイメージの構成 |
| [docs/adr/0006-lightweight-ddd.md](docs/adr/0006-lightweight-ddd.md) | 記事管理への軽量 DDD の適用 |
| [docs/adr/0007-go-api-switching.md](docs/adr/0007-go-api-switching.md) | 画面から PHP と Go の API を切り替える方法 |

## トラブルシューティング

| 症状 | 対処 |
|---|---|
| `port is already allocated` | `.env` のポート番号を変更する |
| `/api-check` で DB がエラー | `docker compose logs backend` で原因を確認する（画面には詳細を表示しない設計） |
| フロントエンドが起動しない（EACCES） | `docker compose up -d --build -V frontend` で匿名ボリュームを作り直す |
| `MYSQL_PASSWORD is required` | ルートに `.env` がない。`cp .env.example .env` を実行する |
| Linux で `Permission denied`（storage、vendor 等） | コンテナは UID 1000 で動作する。ホストのユーザーの UID が異なる場合は書き込み権限を調整する（TODO: UID を設定可能にする） |
