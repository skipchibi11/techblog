# CLAUDE.md — AI 開発ルール

このリポジトリで AI（Claude Code 等）が作業する際のルールです。人間の開発者も同じ方針に従います。

## プロジェクト概要

- Google Cloud 上で稼働するブログシステム（学習目的を兼ねる）
- モノレポ構成: `frontend/`（Next.js）、`backend/`（Laravel REST API）、`backend-go/`（参照用 API の Go 実装、ローカル開発・CI 専用）、`infrastructure/`（Terraform）、`tests/e2e/`（Playwright）
- 設計方針は [docs/](docs/) を参照。技術選定は [docs/adr/0001-technology-stack.md](docs/adr/0001-technology-stack.md)

## ガードレール（必ず守ること）

1. 作業対象は現在のプロジェクトディレクトリ内に限定する
2. プロジェクト外のファイルを読み取り・変更しない
3. 既存ファイルを無断で削除しない
4. Git の commit、push、merge を実行しない（`gh pr merge` など GitHub CLI 経由の操作も含む）
5. Git の履歴を書き換えない（rebase、reset、amend、filter-branch 等）
6. GCP リソースを作成・変更・削除しない（gcloud、gsutil、bq 等を実行しない）
7. `terraform apply`、`terraform destroy` を実行しない
8. 認証情報や API キーを生成・取得・公開しない
9. 機密情報を Git 管理対象に含めない（`.env`、鍵ファイル、サービスアカウントキー等）
10. 本番環境へのデプロイを行わない
11. セキュリティ機能を無断で無効化しない（CORS の緩和、認証・認可の除外、`APP_DEBUG=true` の本番利用、テストのスキップ等）
12. 破壊的な操作を行う前に必ず確認する（ファイル削除、`docker compose down -v`、DB の初期化等）

例外: ローカル開発用の `APP_KEY` 生成（`scripts/setup.sh` 内の `php artisan key:generate`）は、Git 管理対象外の `backend/.env` にのみ書き込むため許可する。

### 技術的な制限

[.claude/settings.json](.claude/settings.json) で、上記のうち技術的に制限できる操作を `deny`（禁止）/ `ask`（都度確認）に設定している。GitHub CLI（`gh`）も、merge・リポジトリの変更・シークレットの操作・ワークフローの実行・`gh api` を禁止し、Pull Request や Issue の作成・クローズは都度確認としている。ただし以下の限界があるため、**このルール自体を遵守することが前提**である。

- Bash の制限はコマンドの前方一致であり、スクリプト内の実行や変数展開を経由した実行は防げない
- プロジェクト外の読み取りを完全に防ぐには sandbox 機能の併用が必要
- 個人用の上書き設定は `.claude/settings.local.json`（Git 管理対象外）に記載する

## 開発の進め方

- 未確定の仕様は勝手に確定せず、ドキュメントに `TODO` として記載し、確認を求める
- 過度な抽象化や不要なデザインパターンを導入しない
- 外部ライブラリの追加は必要性を説明し、承認を得てから行う
- ライブラリのバージョンを変更する場合は互換性を確認し、ADR を更新する
- コマンドはホストではなく Docker コンテナ内で実行する（ホストの Node.js / PHP のバージョンに依存しないため）

## よく使うコマンド

```bash
docker compose up -d --wait                       # 起動
docker compose exec frontend npm run lint          # フロントエンド Lint
docker compose exec frontend npm run typecheck     # 型チェック
docker compose exec frontend npm test              # フロントエンド単体テスト
docker compose exec backend php artisan test       # バックエンドテスト
docker compose exec backend ./vendor/bin/pint      # PHP フォーマット
docker compose exec backend-go go test ./...       # Go 版 API の単体テスト
docker compose exec backend-go go vet ./...        # Go 版 API の静的解析
docker compose restart backend-go                  # Go のコードの変更を反映
docker compose --profile e2e run --rm e2e          # E2E テスト
```

## 変更時のチェックリスト

- [ ] Lint / 型チェック / テストが成功する
- [ ] API の仕様を変更した場合、[docs/api/overview.md](docs/api/overview.md)（将来は OpenAPI 定義）を更新した
- [ ] 参照用 API（`/api/v1/posts`）を変更した場合、`backend/` と `backend-go/` の両方と `tests/e2e/specs/api-contract.spec.ts` を更新した
- [ ] 環境変数を追加した場合、`.env.example` とドキュメントを更新した
- [ ] 機密情報をコミット対象に含めていない
- [ ] 設計判断を伴う変更は ADR を追加した
