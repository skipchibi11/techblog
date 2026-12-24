# backend

Laravel 13 の REST API です。起動方法はルートの [README.md](../README.md)、API の仕様は [docs/api/overview.md](../docs/api/overview.md) を参照してください。

## 主なファイル

| ファイル | 内容 |
|---|---|
| `routes/api.php` | API のルーティング |
| `app/Http/Controllers/Api/` | API のコントローラ |
| `app/Http/Middleware/EnsureLocalEnvironment.php` | local 環境限定のルートを保護する |
| `bootstrap/app.php` | ルーティングの登録、API エラーレスポンスの形式 |
| `config/cors.php` | CORS 設定 |
| `tests/Feature/Api/` | API テスト |

## コマンド

```bash
docker compose exec backend php artisan test        # テスト
docker compose exec backend ./vendor/bin/pint       # フォーマット
docker compose exec backend ./vendor/bin/pint --test
docker compose exec backend php artisan migrate     # マイグレーション
docker compose exec backend php artisan db:seed --class=PostSeeder  # サンプル記事の投入
```
