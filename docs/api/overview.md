# API 設計方針

## 1. 基本方針

| 項目 | 方針 |
|---|---|
| 形式 | REST / JSON（`Content-Type: application/json`） |
| ベースパス | `/api` |
| 文字コード | UTF-8 |
| 日時 | ISO 8601（UTC、例: `2026-12-22T12:00:00Z`） |
| 命名 | URL はケバブケースの複数形（`/api/posts`）、JSON のキーはスネークケース（`published_at`） |
| 仕様の管理 | OpenAPI 3.1（TODO: 下記参照） |

- TODO: バージョニング方式（`/api/v1` のようなパス方式か、当面バージョンなしで運用するか）

## 2. レスポンス形式

### 成功時

```json
{
  "data": { "status": "ok" }
}
```

- レスポンスは常に `data` キーで包む。将来 `meta`（ページネーション等）を追加できるようにするため
- 一覧取得時の例（TODO: ページネーション方式を記事一覧の実装時に確定）

```json
{
  "data": [ { "id": 1 } ],
  "meta": { "current_page": 1, "per_page": 20, "total": 100 }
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

| メソッド | パス | 説明 | 環境 |
|---|---|---|---|
| GET | `/api/health` | アプリケーションの死活確認。DB には接続しない | 全環境 |
| GET | `/api/db-check` | DB 接続確認 | **local のみ**（それ以外は 404） |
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
- エンドポイントが 2 つしかない現時点では、本ドキュメントを仕様とする

## 7. 認証・認可（今後）

- 認証: `Authorization: Bearer <Identity Platform の ID トークン>` を検証する（TODO: 確定）
- 認可: Laravel の Policy / Gate で判定する
- 詳細は [セキュリティ設計方針](../security/overview.md) を参照
