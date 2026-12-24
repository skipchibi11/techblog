<?php

namespace Database\Seeders;

use App\Enums\PostStatus;
use App\Models\Post;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

/**
 * ローカル開発・E2E テスト用のサンプル記事。
 * 何度実行しても重複せず、既存の記事（slug で判定）は変更しない。
 */
class PostSeeder extends Seeder
{
    /** ページ分割（1 ページ 20 件）を確認するための記事数 */
    private const FILLER_COUNT = 20;

    public function run(): void
    {
        $latest = Carbon::parse('2026-12-20 00:00:00', 'UTC');

        $this->seedPost('my-first-post', 'はじめての記事', $latest, <<<'MD'
            このブログで使っている技術を紹介します。

            ## 構成

            - フロントエンド: **Next.js**
            - バックエンド: **Laravel**

            | 種類 | 技術 |
            |---|---|
            | DB | MySQL |

            ## コードの例

            ```php
            Route::get('/health', HealthController::class);
            ```

            詳しくは [Laravel の公式サイト](https://laravel.com) を参照してください。
            MD);

        $this->seedPost('docker-compose-basics', 'Docker Compose で開発環境を作る', $latest->copy()->subDay(), <<<'MD'
            `docker compose up -d --wait` で、ヘルスチェックが終わるまで待ってから起動します。

            1. イメージをビルドする
            2. コンテナを起動する
            3. マイグレーションを実行する
            MD);

        for ($i = 1; $i <= self::FILLER_COUNT; $i++) {
            $this->seedPost(
                "sample-{$i}",
                "サンプル記事 {$i}",
                $latest->copy()->subDays($i + 1),
                "ページ分割を確認するためのサンプル記事 {$i} です。",
            );
        }

        $this->seedPost('draft-post', '下書きの記事', null, '公開されていない記事です。');
    }

    private function seedPost(string $slug, string $title, ?Carbon $publishedAt, string $body): void
    {
        Post::query()->firstOrCreate(['slug' => $slug], [
            'title' => $title,
            'body' => $body,
            'status' => $publishedAt === null ? PostStatus::Draft : PostStatus::Published,
            'published_at' => $publishedAt,
        ]);
    }
}
