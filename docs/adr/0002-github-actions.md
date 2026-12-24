# ADR 0002: CI/CD を GitLab CI/CD から GitHub Actions に変更

- ステータス: 承認済み
- 日付: 2026-12-23

## コンテキスト

当初はリポジトリのホスティングと CI/CD に GitLab を使う予定だったが、GitHub を使う方針に変更した。基盤構築フェーズで作成した `.gitlab-ci.yml` は GitLab 上で一度も実行していないため、移行に伴う運用上の影響はない。

## 決定

- リポジトリは GitHub でホスティングし、CI/CD は GitHub Actions（[.github/workflows/ci.yml](../../.github/workflows/ci.yml)）で行う
- ジョブ構成は変更前と同じ Lint → Unit Test → Build → E2E Test とし、`needs` で順序を表現する

| ステージ | ジョブ |
|---|---|
| Lint | `frontend-lint`、`backend-lint`、`backend-go-lint` |
| Unit Test | `frontend-test`、`backend-test`、`backend-go-test` |
| Build | `frontend-build`、`images-build` |
| E2E Test | `e2e` |

### 設計上の判断

| 項目 | 判断 | 理由 |
|---|---|---|
| ランナー | GitHub ホストランナー `ubuntu-24.04` | Docker / Compose が標準で入っており、E2E を Docker-in-Docker（privileged）なしで実行できる |
| E2E の手順 | `scripts/setup.sh` → `docker compose --profile e2e run --rm e2e` | README と同じ手順で、開発環境を再現できることも検証する |
| PHP の実行環境 | `backend/Dockerfile` のイメージで実行 | ローカル開発と同一環境にし、`setup-php` などのサードパーティ Action に依存しない |
| Go の実行環境 | `backend-go/Dockerfile` のイメージで実行 | PHP と同じ理由（[ADR 0007](0007-go-api-switching.md)） |
| Node.js | `actions/setup-node`（Node.js 24、npm キャッシュ） | 公式 Action |
| Action の固定 | GitHub 公式の Action のみ使い、コミット SHA で固定する | タグの付け替えによるサプライチェーン攻撃を防ぐ |
| 権限 | `permissions: contents: read`、`persist-credentials: false` | 最小権限 |
| トリガー | `pull_request` と `main` への `push` | `pull_request_target` はフォークのコードに秘密情報を渡す危険があるため使わない |
| パスによるジョブの絞り込み | 行わない（全ジョブを毎回実行） | 現時点ではジョブが短時間で終わり、絞り込みにはサードパーティ Action が必要になるため。TODO: 実行時間が増えたら再検討する |
| GCP 認証（将来） | GitHub の OIDC + Workload Identity Federation | サービスアカウントキーを発行しない |
| 本番デプロイの承認（将来） | GitHub Environments の保護ルール | 手動承認とデプロイ可能ブランチの制限 |

## 結果

- `.gitlab-ci.yml` を削除し、`.github/workflows/ci.yml` を追加した
- ワークフローは actionlint（shellcheck を含む）で構文を検証し、GitHub 上で全ジョブの成功を確認済み（2026-12-23、PR #1）
- E2E ジョブでは、コンテナ内のユーザー（UID 1000）とランナーのユーザー（UID 1001）が異なるため、使い捨てのランナー上でのみワークスペースに書き込み権限を付与している
- Dependabot（[.github/dependabot.yml](../../.github/dependabot.yml)）で、npm / Composer / Go modules / GitHub Actions / `compose.yaml` のイメージの更新 PR を週 1 回作成する。Dockerfile のベースイメージは、タグが系列指定（`node:24`、`php:8.4`、`golang:1.27` 等）のため対象外とし、系列の変更は [ADR 0001](0001-technology-stack.md)（Go は [ADR 0007](0007-go-api-switching.md)）で判断する
- TODO: ブランチ保護ルール、Secret scanning / Push protection、CodeQL の有効化（リポジトリ作成時）
