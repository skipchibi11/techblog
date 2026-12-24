# セキュリティ設計方針

## 1. 基本方針

- 最小権限: 人・サービスアカウント・CI に必要最小限の権限のみ付与する
- 多層防御: 単一の対策に依存しない（WAF、アプリケーション、DB それぞれで対策する）
- 秘密情報をコードに含めない: Git、コンテナイメージ、ログ、エラーレスポンスに含めない
- 安全な既定値: デバッグ機能・緩い CORS などは明示的に有効化しない限り無効にする

## 2. 現在のフェーズで実装済みの対策

| 対策 | 内容 | 該当箇所 |
|---|---|---|
| 機密ファイルの除外 | `.env`、鍵、サービスアカウントキー、tfstate、tfvars を Git 管理対象外にする | `.gitignore` |
| エラー詳細の非公開 | API のエラーは汎用的なメッセージのみ返す | `backend/bootstrap/app.php` |
| DB 接続確認 API の制限 | local 環境のみ有効。接続情報・例外を返さない | `backend/app/Http/Middleware/EnsureLocalEnvironment.php` |
| CORS の明示的な許可 | 許可オリジンを環境変数で列挙し、ワイルドカードを使わない | `backend/config/cors.php` |
| ポートの公開範囲 | ホストの 127.0.0.1 にのみ公開し、LAN に公開しない | `compose.yaml` |
| 本番用イメージ | 開発用の依存と秘密情報を含めない。backend のコードは読み取り専用とし、`storage` のみ書き込みを許可する | `*/Dockerfile`、`*/.dockerignore` |
| コンテナの実行ユーザー | frontend は `node`、backend は `app`（UID 1000）で実行し、root を避ける | `*/Dockerfile` |
| フロントエンドのエラー表示 | ネットワークエラーの詳細を画面に表示しない | `frontend/src/lib/api.ts` |
| 記事本文の XSS 対策 | 生の HTML を描画せず、`javascript:` などの URL を除去する | `frontend/src/components/ArticleBody.tsx` |
| 下書きの非公開 | 公開済みの記事のみ返す。下書きは存在しない記事と同じ 404 を返す | `backend/app/Http/Controllers/Api/PostController.php` |
| 依存パッケージの監査 | CI で `composer audit` を実行する | `.github/workflows/ci.yml` |
| CI の権限 | ワークフローの `GITHUB_TOKEN` を `contents: read` に限定し、checkout 時に認証情報を残さない（`persist-credentials: false`）。Action はコミット SHA で固定する | `.github/workflows/ci.yml` |
| npm のインストールスクリプト | npm 11 の既定動作で、未承認パッケージの install スクリプトを実行しない | — |
| AI のガードレール | 破壊的・外部への操作を禁止・確認制にする | `CLAUDE.md`、`.claude/settings.json` |

## 3. 環境変数と秘密情報

| 種類 | ローカル | 本番（予定） |
|---|---|---|
| DB パスワード | `.env` のダミー値（ローカル専用） | Secret Manager |
| `APP_KEY` | `scripts/setup.sh` でローカル生成 | Secret Manager |
| GCP 認証 | 使用しない | Workload Identity Federation（キーレス）。サービスアカウントキーは発行しない |

- `NEXT_PUBLIC_` で始まる環境変数はブラウザに公開される。秘密情報を入れない
- `.env.example` にはダミー値・プレースホルダのみ記載する
- 本番では `APP_ENV=production`、`APP_DEBUG=false` を必須とする

## 4. 脅威と対策（今後のフェーズ）

| 脅威 | 対策 | 状態 |
|---|---|---|
| 認証の突破 | Identity Platform、管理者の MFA | TODO |
| 権限昇格 | backend の Policy で認可。frontend の表示制御に依存しない | TODO |
| XSS | React のエスケープを基本とし、`dangerouslySetInnerHTML` は原則禁止。Markdown は react-markdown で描画し、生の HTML を解釈しない（`rehype-raw` を使わない）。CSP を設定する | TODO: CSP の内容 |
| CSRF | Bearer トークン方式なら影響は限定的。Cookie 方式を採用する場合は SameSite と CSRF トークンで対策 | TODO: 認証方式に依存 |
| SQL インジェクション | Eloquent / クエリビルダのバインドを使う。生 SQL に入力値を連結しない | 方針確定 |
| 不正なファイルアップロード | 形式・サイズの検証、Cloud Storage への直接保存、公開 URL の制御 | TODO |
| 総当たり・DoS | Laravel の Rate Limiting。Cloud Armor は当面使わない（[ADR 0004](../adr/0004-api-switching-without-load-balancer.md)） | TODO: 本番公開前に実装 |
| 依存パッケージの脆弱性 | `composer audit`・`npm audit`、Dependabot による更新 | Dependabot の更新 PR は設定済み（`.github/dependabot.yml`）。TODO: リポジトリ設定で Dependabot alerts / security updates を有効化、CI での `npm audit` |
| コンテナの脆弱性 | Artifact Registry の脆弱性スキャン、ベースイメージの定期更新 | TODO |
| 秘密情報の漏洩 | Secret Manager、GitHub の Environments シークレット、Secret scanning と Push protection | TODO: リポジトリ設定で有効化 |
| ログからの情報漏洩 | パスワード・トークンをログに出力しない。Laravel の `SensitiveParameter` を活用する | 方針確定 |

## 5. HTTP セキュリティヘッダー（今後）

- TODO: `Content-Security-Policy`、`Strict-Transport-Security`、`X-Content-Type-Options`、`Referrer-Policy`、`Permissions-Policy` の値を確定し、Next.js / Laravel のどちらで付与するかを決める

## 6. CI/CD のセキュリティ（今後）

- GitHub Actions から GCP への認証は、GitHub の OIDC トークンと Workload Identity Federation を使う（サービスアカウントキーは発行しない）
  - 属性条件でリポジトリ（`assertion.repository`）とブランチ・環境（`assertion.ref` / `assertion.environment`）を限定する
  - OIDC を使うジョブにのみ `permissions: id-token: write` を付与する
- 本番デプロイは Environments（`prod`）の保護ルール（必須レビュアー、デプロイ可能ブランチの制限）で手動承認にする
- `main` ブランチに保護ルール（Pull Request 必須、CI の成功必須、force push 禁止）を設定する（TODO: リポジトリ作成時に設定）
- `pull_request_target` トリガーは、フォークのコードに秘密情報を渡す危険があるため使わない
- TODO: CodeQL（コードスキャン）の導入

## 7. 既知の注意点

- ローカル開発環境の `APP_DEBUG=true` では、500 系エラーのレスポンスに例外クラスとメッセージが含まれる（local 限定）
- Dockerfile の `dev` ステージは開発用であり、本番には使用しない。本番では `production` ステージを使う（[ADR 0005](../adr/0005-production-images.md)）
- `.claude/settings.json` の制限はコマンドの前方一致であり、完全な防御ではない（[CLAUDE.md](../../CLAUDE.md) 参照）
