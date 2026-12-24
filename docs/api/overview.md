# API 設計方針

## 1. 基本方針

| 項目 | 方針 |
|---|---|
| 形式 | REST / JSON（`Content-Type: application/json`） |
| ベースパス | `/api` |
| 文字コード | UTF-8 |
| 日時 | ISO 8601（UTC、例: `2026-12-22T12:00:00Z`） |
| 命名 | URL はケバブケースの複数形（`/api/v1/posts`）、JSON のキーはスネークケース（`published_at`） |
| 仕様の管理 | OpenAPI 3.1（TODO: 下記参照） |

- バージョニング: パス方式（`/api/v1`）。監視・確認用の `/api/health` と `/api/db-check` は対象外（[ADR 0003](../adr/0003-article-pages.md)）

## 2. レスポンス形式

### 成功時

```json
{
  "data": { "status": "ok" }
}
```

- レスポンスは常に `data` キーで包む。将来 `meta`（ページネーション等）を追加できるようにするため
- 一覧取得時の例（ページ番号方式。`?page=2` で指定する）

```json
{
  "data": [ { "id": 1 } ],
  "meta": { "current_page": 1, "last_page": 5, "per_page": 20, "total": 100 }
}
```

### エラー時

```json
{
  "error": {
    "code": "validation_failed",
    "message": "入力内容に誤りがあります。",
    "details": { "title": ["タイトルは必須です。"] }
  }
}
```

| フィールド | 説明 |
|---|---|
| `code` | 機械判定用のエラーコード（スネークケース）。クライアントはこれで分岐する |
| `message` | 利用者向けの日本語メッセージ。内部情報を含めない |
| `details` | 任意。バリデーションエラー時のフィールド別メッセージ |

## 3. エラーハンドリング

`backend/bootstrap/app.php` で、`/api/*` で発生した例外を上記の形式に変換している。

| HTTP ステータス | code | 発生条件 |
|---|---|---|
| 401 | `unauthenticated` | 未認証 |
| 403 | `forbidden` | 権限なし |
| 404 | `not_found` | ルート・リソースが存在しない |
| 405 | `method_not_allowed` | 許可されていないメソッド |
| 422 | `validation_failed` | バリデーションエラー |
| 429 | `too_many_requests` | レート制限 |
| 500 | `internal_error` | 想定外のエラー |
| 503 | `database_unavailable` 等 | 依存サービスに接続できない |

- 例外の詳細（クラス名、メッセージ、スタックトレース、SQL、接続先）はレスポンスに含めず、ログにのみ出力する
- 例外として、`APP_ENV=local` かつ `APP_DEBUG=true` の場合のみ、500 系エラーに `debug` フィールド（例外クラスとメッセージ）を付与する（開発の利便性のため）

## 4. 実装済みのエンドポイント

`/api/health` と `/api/v1/posts` 以下は、Go でも実装している（ローカル開発・CI 専用。[ADR 0007](../adr/0007-go-api-switching.md)）。これらの仕様を変えるときは、両方の実装と `tests/e2e/specs/api-contract.spec.ts` を更新する。

| メソッド | パス | 説明 | 環境 |
|---|---|---|---|
| GET | `/api/health` | アプリケーションの死活確認。DB には接続しない | 全環境 |
| GET | `/api/db-check` | DB 接続確認 | **local のみ**（それ以外は 404） |
| GET | `/api/v1/posts` | 公開記事の一覧（新しい順） | 全環境 |
| GET | `/api/v1/posts/{slug}` | 公開記事の詳細 | 全環境 |
| GET | `/up` | Laravel 標準のヘルスチェック | 全環境 |

### GET /api/health

```http
HTTP/1.1 200 OK

{"data":{"status":"ok"}}
```

### GET /api/db-check

```http
HTTP/1.1 200 OK

{"data":{"database":"ok"}}
```

```http
HTTP/1.1 503 Service Unavailable

{"error":{"code":"database_unavailable","message":"データベースに接続できません。"}}
```

- `EnsureLocalEnvironment` ミドルウェアにより、`APP_ENV` が `local` 以外では 404 を返す
- 接続情報や例外の内容はレスポンスに含めない（ログには出力する）

### GET /api/v1/posts

| クエリ | 説明 |
|---|---|
| `page` | ページ番号（1〜100000、既定値 1）。不正な値は 422 を返す |

```http
HTTP/1.1 200 OK

{
  "data": [
    { "slug": "my-first-post", "title": "はじめての記事", "published_at": "2026-12-20T00:00:00Z" }
  ],
  "meta": { "current_page": 1, "last_page": 1, "per_page": 20, "total": 1 }
}
```

- 本文は含まない。1 ページの件数は 20 件で固定
- 最終ページより後ろを指定した場合は、空の `data` を返す

### GET /api/v1/posts/{slug}

```http
HTTP/1.1 200 OK

{
  "data": {
    "slug": "my-first-post",
    "title": "はじめての記事",
    "published_at": "2026-12-20T00:00:00Z",
    "body": "## 見出し\n\n本文"
  }
}
```

- `body` は Markdown の原文。表示する側で安全に変換する
- 下書きと存在しない記事は、どちらも同じ 404（`not_found`）を返す

## 5. CORS

`backend/config/cors.php`

| 項目 | 設定 |
|---|---|
| 対象パス | `api/*` |
| 許可オリジン | 環境変数 `CORS_ALLOWED_ORIGINS`（カンマ区切り）。ワイルドカードは使わない |
| 許可メソッド | GET, POST, PUT, PATCH, DELETE, OPTIONS |
| 許可ヘッダー | Accept, Content-Type, Authorization, X-Requested-With |
| 資格情報（Cookie） | 送信しない（`supports_credentials: false`）。TODO: 認証方式の確定後に見直す |

## 6. OpenAPI

- TODO: OpenAPI 定義の管理方法を決める。候補は次の 2 つ
  1. `docs/api/openapi.yaml` を手書きし、正（スキーマファースト）とする
  2. Laravel のコードから生成する（追加ライブラリが必要）
- TODO: OpenAPI 定義からフロントエンドの型を生成するか（例: openapi-typescript）
- エンドポイントが少ない現時点では、本ドキュメントを仕様とする

## 7. 認証・認可（今後）

- 認証: `Authorization: Bearer <Identity Platform の ID トークン>` を検証する（TODO: 確定）
- 認可: Laravel の Policy / Gate で判定する
- 詳細は [セキュリティ設計方針](../security/overview.md) を参照
