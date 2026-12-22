# modules

再利用可能な Terraform モジュールを配置します（未作成）。

想定しているモジュール（TODO: 粒度は構築時に確定）:

| モジュール | 内容 |
|---|---|
| `cloud-run-service` | Cloud Run サービス、サービスアカウント、IAM |
| `cloud-sql` | Cloud SQL インスタンス、データベース、ユーザー |
| `artifact-registry` | コンテナイメージのリポジトリ |
| `load-balancer` | HTTPS ロードバランサ、Cloud Armor ポリシー |
| `workload-identity` | GitHub Actions 用の Workload Identity Federation（OIDC） |

各モジュールには `main.tf`、`variables.tf`、`outputs.tf`、`README.md` を置く。
