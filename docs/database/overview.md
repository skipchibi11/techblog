# DB 設計方針

## 1. 基本方針

| 項目 | 方針 |
|---|---|
| DBMS | MySQL 8.4 LTS（ローカル: Docker の `mysql:8.4`、本番: Cloud SQL for MySQL 予定） |
| スキーマ管理 | Laravel Migration のみで管理する。手作業で DDL を実行しない |
| 文字コード | `utf8mb4` / 照合順序 `utf8mb4_0900_ai_ci` |
| タイムゾーン | DB・アプリケーションとも UTC で保存し、表示時に JST へ変換する |
| ORM | Eloquent |

- TODO: Cloud SQL がサポートする MySQL のバージョンを確認し、ローカルと一致させる

## 2. 命名規則

| 対象 | 規則 | 例 |
|---|---|---|
| テーブル | 複数形のスネークケース | `posts`、`post_tag` |
| カラム | スネークケース | `published_at` |
| 主キー | `id`（BIGINT UNSIGNED AUTO_INCREMENT） | |
| 外部キー | `<単数形>_id` | `user_id` |
| 中間テーブル | 単数形をアルファベット順に連結 | `post_tag` |
| 日時 | `*_at`（TIMESTAMP / DATETIME） | `created_at` |
| 真偽値 | `is_*` / `has_*` | `is_published` |

- 公開 URL には ID を出さず、slug を使う（[ADR 0003](../adr/0003-article-pages.md)）

## 3. Migration の運用

- 1 つの Migration には 1 つの目的の変更のみを含める
- 本番適用済みの Migration は編集せず、新しい Migration で変更する
- `down()` を実装し、ロールバックできるようにする（データを失う変更は事前に確認する）
- 大きなテーブルへのカラム追加・インデックス追加は、ロックの影響を事前に確認する
- 本番での実行方法は TODO（Cloud Run Jobs で `php artisan migrate --force` を実行する案）

## 4. 現在のテーブル

| テーブル | 用途 | 備考 |
|---|---|---|
| `posts` | 記事 | `slug` は一意。`status` は `draft` / `published`。`body` は Markdown。執筆者（`user_id`）とカテゴリは、認証・カテゴリの実装時に追加する |
| `users`、`password_reset_tokens`、`sessions` | Laravel 標準 | TODO: 認証方式の確定後に要否を判断（Identity Platform 採用時は `users` の構成を見直す） |
| `cache`、`cache_locks` | キャッシュ（database ドライバ） | 現在は `CACHE_STORE=file` のため未使用 |
| `jobs`、`job_batches`、`failed_jobs` | キュー（database ドライバ） | 現在は `QUEUE_CONNECTION=sync` のため未使用 |

## 5. 今後の論理モデル（案）

```mermaid
erDiagram
  users ||--o{ posts : "執筆する"
  posts }o--o{ tags : "付与される"
  categories ||--o{ posts : "分類する"
  posts ||--o{ post_images : "含む"

  users {
    bigint id PK
    string uid "Identity Platform の UID（TODO）"
    string name
    timestamp created_at
  }
  posts {
    bigint id PK
    bigint user_id FK
    bigint category_id FK
    string slug UK
    string title
    text body
    string status "draft / published"
    timestamp published_at
  }
  categories {
    bigint id PK
    string slug UK
    string name
  }
  tags {
    bigint id PK
    string slug UK
    string name
  }
  post_images {
    bigint id PK
    bigint post_id FK
    string storage_path
  }
```

> `posts` の `slug`・`title`・`body`・`status`・`published_at` は実装済み。それ以外は検討用の案であり、確定していない（TODO: 記事管理フェーズで確定）。

## 6. テスト

- PHPUnit は SQLite インメモリで実行する（`phpunit.xml`）。高速で、外部依存がない
- MySQL 固有の機能（全文検索、JSON 型など）を使う場合は、MySQL を使うテストを別途用意する（TODO）

## 7. バックアップ・データ保護

- TODO: Cloud SQL の自動バックアップ・ポイントインタイムリカバリの設定、保持期間
- 個人情報を保存する場合は、保存項目を最小限にする（TODO: 保存する個人情報の範囲）
