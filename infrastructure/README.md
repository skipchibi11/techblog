# infrastructure

Terraform による Google Cloud のインフラ定義を配置するディレクトリです。

> **現在のフェーズではディレクトリ構成のみ作成しています。** リソースの定義・作成は次のフェーズで行います。
> 将来の構成案は [docs/architecture/infrastructure.md](../docs/architecture/infrastructure.md) を参照してください。

## 構成

```text
infrastructure/
├── modules/              再利用可能なモジュール（環境に依存しない）
└── environments/
    ├── dev/              開発環境（modules を組み合わせて定義）
    └── prod/             本番環境
```

## 方針（案）

- 環境ごとに GCP プロジェクトと Terraform の state を分ける
- state は Cloud Storage バケットのリモートバックエンドで管理する（TODO: バケット名、作成方法）
- 環境差分は `environments/<env>/` の変数で表現し、モジュール内で環境名による分岐をしない
- `*.tfvars` は Git 管理対象外とし、必要に応じて `*.tfvars.example` を用意する
- 秘密情報は Terraform の変数で受け渡さず、Secret Manager を参照する

## 運用ルール

- `terraform apply` / `terraform destroy` は AI が実行しない（[CLAUDE.md](../CLAUDE.md) 参照）
- 変更は `terraform plan` の結果をレビューしてから適用する
- TODO: plan / apply を GitHub Actions で実行するか、手動で実行するか（Pull Request で plan を表示する案）
- TODO: Terraform と google プロバイダのバージョン
