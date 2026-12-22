# backend/ 開発ルール

このディレクトリは Laravel 製の REST API です。ルートの [CLAUDE.md](../CLAUDE.md) のルールが優先されます。

- PHP / Composer はホストにインストールせず、`docker compose exec backend ...` で実行する
- 新しい Composer パッケージを追加する前に必要性を説明し、承認を得る
- API のレスポンス形式・エラー形式は [docs/api/overview.md](../docs/api/overview.md) に従う
- 変更後は `php artisan test` と `./vendor/bin/pint --test` を実行する
