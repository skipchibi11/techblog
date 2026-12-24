# ADR 0005: 本番用コンテナイメージの構成

- ステータス: 提案（PR のレビューで確定）
- 日付: 2026-12-24

## コンテキスト

Cloud Run で動かす本番用イメージが必要になった。開発用イメージは、開発サーバー（`next dev`、PHP 組み込みサーバー）と開発用の依存を含むため、本番には使えない。

## 決定

`frontend/Dockerfile` と `backend/Dockerfile` をマルチステージにし、`dev`（ローカル・CI）と `production`（本番）を分ける。

| 項目 | frontend | backend |
|---|---|---|
| ベースイメージ | `node:24-bookworm-slim` | `php:8.4-apache-bookworm` |
| サーバー | Next.js の standalone 出力（`node server.js`） | Apache + mod_php |
| 実行ユーザー | `node` | `www-data`（書き込みは `storage` のみ） |
| 待ち受けポート | 環境変数 `PORT`（既定値 8080） | 同左 |

### backend に Apache を選んだ理由

| 候補 | 判断 |
|---|---|
| **Apache + mod_php** | 採用。開発用と同じ PHP 公式イメージの系列で、1 コンテナ 1 サービスで完結する |
| nginx + php-fpm | 2 つのプロセスの管理が必要になり、構成が複雑になる |
| FrankenPHP | 高速化の余地があるが、PHP 公式ではないベースイメージが必要になる。性能が課題になった時点で再検討する |

### 設定と秘密情報

- 秘密情報と環境ごとに異なる値は、イメージに含めず実行時の環境変数で渡す
- 値がイメージに焼き込まれるのを防ぐため、`php artisan config:cache` はビルド時に実行しない（ルートとイベントのキャッシュは環境に依存しないため作成する）
- ログは標準エラー出力に JSON で出力する。Monolog の `GoogleCloudLoggingFormatter` により、Cloud Logging が重大度を認識できる

| サービス | 実行時に必要な環境変数 |
|---|---|
| frontend | `API_INTERNAL_BASE_URL` |
| backend | `APP_KEY`、`DB_CONNECTION`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME`、`DB_PASSWORD` |

## 結果

- 本番用イメージは、`compose.yaml` の `production` プロファイルでローカルと CI の両方で起動し、E2E テストで検証する
- `NEXT_PUBLIC_API_BASE_URL` はビルド時に渡していないため、本番用イメージの「API接続確認」画面では、ブラウザからの確認が失敗する（この画面の扱いは TODO のまま）
- Cloud Run は x86_64 のイメージを必要とする。Apple Silicon の PC で作ったイメージはデプロイに使わず、CI でビルドする
- マイグレーションは同じ backend イメージで `php artisan migrate --force` を実行できる
- TODO: Cloud Run の同時実行数とメモリ（Apache はリクエストごとに 1 プロセスを使うため、同時実行数に合わせてメモリを決める）
- TODO: Cloud Run の前段を考慮した接続元 IP の扱い（Laravel の TrustProxies）。レート制限の実装時に決める
