# backend-go

記事の参照用 API の Go 実装です。Laravel 版（`backend/`）と同じ仕様で、ローカル開発と CI でのみ使います。

- 仕様: [docs/api/overview.md](../docs/api/overview.md)
- 設計: [ADR 0007](../docs/adr/0007-go-api-switching.md)

| ファイル | 内容 | Laravel 版での対応 |
|---|---|---|
| `main.go` | 起動と停止、DB の接続設定 | フレームワークが担当 |
| `handler.go` | ルーティング、入力の検証、JSON への変換 | `routes/api.php`、`PostController`、`ListPostsRequest`、`PostResource`、`bootstrap/app.php` |
| `posts.go` | SQL による記事の取得 | `Post`（Eloquent） |
| `handler_test.go` | DB を使わない単体テスト | `tests/Feature/Api/PostTest.php` |

## 操作

```bash
docker compose restart backend-go                 # コードの変更を反映
docker compose exec backend-go go test ./...      # 単体テスト
docker compose exec backend-go go vet ./...       # 静的解析
docker compose exec backend-go gofmt -l .         # 書式の確認（問題があるファイル名を表示）
```

Laravel 版との一致は `tests/e2e/specs/api-contract.spec.ts` で確認します。

テーブルの変更は Laravel のマイグレーションで行い、この API から DB への書き込みは行いません。
