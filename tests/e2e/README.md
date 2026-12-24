# tests/e2e

Playwright による E2E テストです。

## 実行方法

アプリケーションを起動した状態で実行します。

```bash
docker compose up -d --wait
docker compose --profile e2e run --rm e2e
```

- 記事のテストはサンプル記事（`PostSeeder`）を前提とします。`scripts/setup.sh` で投入されます
- 公式イメージ `mcr.microsoft.com/playwright:v1.66.1-noble` を使うため、ホストへのブラウザのインストールは不要です
- コンテナ内では、ブラウザから見た `localhost:3000` / `localhost:8000` を frontend / backend へ転送しています（[global-setup.ts](global-setup.ts)）。ブラウザ → API の CORS もローカル開発環境と同じ条件で検証できます
- 結果は `results/` に出力されます（Git 管理対象外）

## 環境変数

| 変数 | 既定値 | 説明 |
|---|---|---|
| `E2E_BASE_URL` | `http://localhost:3000` | テスト対象の URL |
| `E2E_PORT_FORWARDS` | なし | `ローカルポート=ホスト:ポート` のカンマ区切り。未設定なら転送しない |
