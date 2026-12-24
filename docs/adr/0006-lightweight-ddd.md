# ADR 0006: 記事管理への軽量 DDD の適用

- ステータス: 承認済み
- 日付: 2026-12-24

## コンテキスト

ドメイン駆動設計（DDD）を、このプロジェクトで実際に書きながら学びたい。

現在の backend は記事の参照のみで、業務ルールは「公開済みの記事だけを返す」の 1 つしかない。今後、記事の作成・編集・削除（F-102）と下書き・公開の切り替え（F-103）を実装すると、公開の条件や slug の形式など、守るべきルールが増える。

現在の規模では、DDD は機能の実装に必須ではない。学習を目的として採用する。

## 決定

記事の更新処理（F-102、F-103）に、Eloquent を使い続ける軽量な DDD を適用する。

| 候補 | 判断 |
|---|---|
| Laravel 標準の構成のまま | 実装は最も少ないが、DDD の学習にならない |
| **軽量 DDD** | 採用。業務ルールをドメインの言葉で表すことに集中でき、追加するクラスも少ない |
| ドメイン層を Laravel から切り離す | Repository と、Eloquent との変換処理が必要になる。最初に学ぶには、業務ルール以外のコードが多い |

### DDD の用語とコードの対応

| 用語 | 意味 | このプロジェクトでの例 |
|---|---|---|
| ユビキタス言語 | 会話・文書・コードで共通して使う言葉 | 「記事を公開する」を `publish()` と書く（`status` の更新とは書かない） |
| エンティティ | ID で区別し、状態が変わるもの | `Post` |
| 値オブジェクト | 値そのもので区別し、不正な値では作れないもの | `Slug` |
| 集約 | まとめて整合性を守る範囲。変更は必ず代表のエンティティを通す | `Post`（現時点では記事 1 件が 1 つの集約） |
| ユースケース | 利用者の操作 1 つ分の手順。ルール自体は持たない | `PublishPost` |

### 構成

```text
backend/app/
├── Models/Post.php               エンティティ。publish() などで業務ルールを守る
├── ValueObjects/Slug.php         値オブジェクト。形式を検証する
├── UseCases/Post/PublishPost.php ユースケース。取得 → publish() → 保存
└── Http/                         入出力の変換のみ
```

記事を公開する処理のイメージ:

```php
// Models/Post.php: 公開に関する業務ルールを守る
public function publish(CarbonImmutable $now): void
{
    if (mb_trim((string) $this->body) === '') {
        throw new DomainException('本文が空の記事は公開できません。');
    }

    $this->status = PostStatus::Published;
    $this->published_at ??= $now; // 再公開では最初の公開日時を保つ
}

// UseCases/Post/PublishPost.php: 手順だけを書く
public function handle(int $postId): void
{
    $post = Post::query()->findOrFail($postId);
    $post->publish(CarbonImmutable::now());
    $post->save();
}
```

### 業務ルール

| ルール | 守る場所 |
|---|---|
| 公開した記事には必ず公開日時がある | `Post::publish()` |
| 公開日時は最初に公開した日時とする。下書きに戻しても残し、再公開しても変えない | `Post::publish()`、`Post::unpublish()` |
| 本文が空（空白のみを含む）の記事は公開できない | `Post::publish()` |
| 一度でも公開した記事の slug は変更できない。下書きに戻しても同じ | `Post::changeSlug()` |
| slug は `a-z`、`0-9`、`-` のみで、255 文字以内 | `Slug` |

slug の重複は記事 1 件だけでは判断できないため、DB の一意制約で防ぐ。

### 守ること

- `status`・`published_at`・`slug` は、`Post` のメソッドを通して変更する。Controller やユースケースから直接代入しない
- 一覧・詳細の表示は業務ルールが少ないため、現在の実装（Controller から Eloquent で取得）を変えない
- Repository、ドメインイベントなどは、必要になるまで導入しない
- 外部ライブラリは追加しない

## 結果

- 業務ルールが `Post` と `Slug` に集まり、DB を使わない単体テストで確認できる
- API の仕様と DB の構成は、この決定だけでは変わらない
- Eloquent のモデルは `$post->status = ...` のような直接の代入を防げない。上記のルールはコードレビューで守る
- ドメイン層が Laravel に依存するため、依存の分離や Repository は学習の対象に含まれない。必要になれば、`Post` だけを切り離す形で別の ADR として検討する

## 実装の状況

- `Post` の業務ルールと `Slug` は実装済み。ユースケースと更新用の API は、F-102、F-103 で実装する
- TODO: F-102 で本文の編集を実装するとき、公開中の記事の本文を空にできないようにする
