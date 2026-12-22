# environments/prod

本番環境の Terraform 定義を配置します（未作成）。

- GCP プロジェクト ID: TODO
- リージョン: TODO（候補: asia-northeast1）
- state の保存先: TODO

想定しているファイル:

```text
backend.tf               リモート state の設定
providers.tf             プロバイダとバージョンの固定
main.tf                  modules の呼び出し
variables.tf
terraform.tfvars.example
```
