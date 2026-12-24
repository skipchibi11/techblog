<?php

namespace Tests\Feature\Api;

use App\Models\Post;
use Database\Seeders\PostSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class PostTest extends TestCase
{
    use RefreshDatabase;

    public function test_index_returns_published_posts_in_newest_order(): void
    {
        Post::factory()->create(['slug' => 'old', 'title' => '古い記事', 'published_at' => '2026-01-01 00:00:00']);
        Post::factory()->create(['slug' => 'new', 'title' => '新しい記事', 'published_at' => '2026-02-01 03:04:05']);
        Post::factory()->draft()->create();

        $this->getJson('/api/v1/posts')
            ->assertOk()
            ->assertExactJson([
                'data' => [
                    ['slug' => 'new', 'title' => '新しい記事', 'published_at' => '2026-02-01T03:04:05Z'],
                    ['slug' => 'old', 'title' => '古い記事', 'published_at' => '2026-01-01T00:00:00Z'],
                ],
                'meta' => ['current_page' => 1, 'last_page' => 1, 'per_page' => 20, 'total' => 2],
            ]);
    }

    public function test_index_is_paginated(): void
    {
        Post::factory()->count(21)->create();

        $this->getJson('/api/v1/posts')->assertOk()->assertJsonCount(20, 'data');
        $this->getJson('/api/v1/posts?page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta', ['current_page' => 2, 'last_page' => 2, 'per_page' => 20, 'total' => 21]);
    }

    public function test_index_returns_empty_list_when_no_posts(): void
    {
        $this->getJson('/api/v1/posts')
            ->assertOk()
            ->assertJsonPath('data', [])
            ->assertJsonPath('meta.total', 0);
    }

    #[DataProvider('invalidPages')]
    public function test_index_rejects_invalid_page(string $query): void
    {
        $this->getJson("/api/v1/posts?{$query}")
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonStructure(['error' => ['details' => ['page']]]);
    }

    /**
     * @return array<string, array{string}>
     */
    public static function invalidPages(): array
    {
        return [
            'ゼロ' => ['page=0'],
            '文字列' => ['page=abc'],
            '配列' => ['page[]=1'],
            '大きすぎる値' => ['page=9223372036854775807'],
        ];
    }

    public function test_show_returns_post_with_markdown_body(): void
    {
        Post::factory()->create([
            'slug' => 'my-first-post',
            'title' => 'はじめての記事',
            'body' => '## 見出し',
            'published_at' => '2026-02-01 00:00:00',
        ]);

        $this->getJson('/api/v1/posts/my-first-post')
            ->assertOk()
            ->assertExactJson([
                'data' => [
                    'slug' => 'my-first-post',
                    'title' => 'はじめての記事',
                    'published_at' => '2026-02-01T00:00:00Z',
                    'body' => '## 見出し',
                ],
            ]);
    }

    public function test_draft_is_indistinguishable_from_missing_post(): void
    {
        Post::factory()->draft()->create(['slug' => 'secret-draft']);

        $expected = ['error' => ['code' => 'not_found', 'message' => 'リソースが見つかりません。']];

        $this->getJson('/api/v1/posts/secret-draft')->assertNotFound()->assertExactJson($expected);
        $this->getJson('/api/v1/posts/not-exists')->assertNotFound()->assertExactJson($expected);
    }

    public function test_unpublished_post_is_hidden_even_with_published_at(): void
    {
        $post = Post::factory()->create(['slug' => 'unpublished']);
        $post->unpublish();
        $post->save();

        $this->assertNotNull($post->refresh()->published_at);
        $this->getJson('/api/v1/posts/unpublished')->assertNotFound();
        $this->getJson('/api/v1/posts')->assertOk()->assertJsonPath('data', []);
    }

    public function test_seeder_can_run_repeatedly_without_overwriting(): void
    {
        $this->seed(PostSeeder::class);
        $count = Post::query()->count();
        Post::query()->where('slug', 'my-first-post')->update(['title' => '編集後']);

        $this->seed(PostSeeder::class);

        $this->assertSame($count, Post::query()->count());
        $this->assertDatabaseHas('posts', ['slug' => 'my-first-post', 'title' => '編集後']);
    }
}
