# 将来の GCP 構成

> ステータス: 構想段階。リソースの定義・作成は次フェーズで行う。本ドキュメントの内容はすべて変更の可能性がある。

## 1. 構成図（案）

```mermaid
flowchart TB
  User[利用者] -->|HTTPS| FE

  subgraph GCP["Google Cloud プロジェクト（環境ごと）"]
    subgraph Run["Cloud Run"]
      FE["frontend サービス<br/>Next.js"]
      BE["backend サービス<br/>Laravel"]
    end

    FE -->|"API_INTERNAL_BASE_URL"| BE

    SQL[("Cloud SQL<br/>MySQL 8.4")]
    GCS[("Cloud Storage<br/>画像")]
    SM["Secret Manager"]
    IdP["Identity Platform"]
    AR["Artifact Registry"]

    BE --> SQL
    BE --> GCS
    BE -.->|シークレット参照| SM
    BE -.->|トークン検証| IdP
    Run -.->|イメージ取得| AR

    Log["Cloud Logging"]
    Mon["Cloud Monitoring"]
    Run -.-> Log
    Run -.-> Mon

    subgraph AI["将来: AI・データ分析"]
      Vertex["Vertex AI / Gemini"]
      BQ["BigQuery"]
    end
    BE -.-> Vertex
    Log -.->|ログシンク| BQ
  end

  subgraph GitHub
    CI["GitHub Actions"]
  end
  CI -->|"OIDC + Workload Identity Federation<br/>（キーレス認証）"| AR
  CI -->|デプロイ| Run
```

## 2. サービスの用途

| サービス | 用途 | 未確定事項 |
|---|---|---|
| Cloud Run | frontend / backend の実行 | TODO: 最小インスタンス数、CPU 割り当て、同時実行数 |
| Cloud SQL（MySQL） | データベース | TODO: エディション、マシンタイプ、HA の要否、Cloud SQL がサポートする MySQL のバージョンの確認 |
| Cloud Storage | 記事画像の保存 | TODO: 公開方式（署名付き URL / CDN 経由） |
| Artifact Registry | コンテナイメージの保管 | TODO: 保持ポリシー、脆弱性スキャン |
| Identity Platform | 管理者の認証 | TODO: ログイン方式、MFA |
| Secret Manager | DB パスワード、APP_KEY 等 | TODO: ローテーション方針 |
| Cloud Logging / Monitoring | ログ・メトリクス・アラート | TODO: アラート条件、通知先、ログ保持期間 |
| Cloud Load Balancing、Cloud Armor | **当面は使わない**（[ADR 0004](../adr/0004-api-switching-without-load-balancer.md)） | 再検討の条件は ADR を参照 |
| Workload Identity Federation | GitHub Actions（OIDC）から GCP へのキーレス認証 | TODO: 属性条件（リポジトリ・ブランチ・Environment の制限） |

## 3. ネットワーク（案）

- ロードバランサは置かず、frontend の Cloud Run の URL を公開する（[ADR 0004](../adr/0004-api-switching-without-load-balancer.md)）
- TODO: backend を frontend からの呼び出しのみに限定する方法（ingress の制限、または Cloud Run の IAM 認証）
- TODO: ロードバランサなしでの独自ドメインの設定方法
- Cloud SQL はパブリック IP を持たせず、プライベート IP（Private Service Connect / Serverless VPC Access または Direct VPC egress）で接続する
- TODO: VPC の設計、Cloud NAT の要否

## 4. 環境分離

| 環境 | GCP プロジェクト | 備考 |
|---|---|---|
| dev | TODO: プロジェクト ID | 検証用。コストを抑えた構成 |
| prod | TODO: プロジェクト ID | 本番 |

- 環境ごとに GCP プロジェクトを分け、IAM・課金・リソースを分離する（案）
- Terraform の state は環境ごとに Cloud Storage バケットで管理する（TODO: バケット名、ロック方式）

## 5. デプロイフロー（案）

```mermaid
flowchart LR
  PR[Pull Request] --> CI[Lint / Test / Build / E2E]
  CI --> Main[レビュー後 main へマージ]
  Main --> Img[イメージをビルドし Artifact Registry へ push]
  Img --> Dev[dev へ自動デプロイ]
  Dev --> Approve{"手動承認<br/>（GitHub Environments）"}
  Approve --> Prod[prod へデプロイ]
```

- TODO: マイグレーションの実行方法（Cloud Run Jobs 等）とロールバック手順
- TODO: Terraform の plan / apply を CI で実行するか、手動で実行するか
