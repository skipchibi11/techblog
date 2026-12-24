<?php

namespace Tests\Unit\Models;

use App\Enums\PostStatus;
use App\Models\Post;
use App\ValueObjects\Slug;
use Carbon\CarbonImmutable;
use DomainException;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * 記事の業務ルール（ADR 0006）。日時の変換に Laravel の起動が必要だが、DB には保存しない。
 */
class PostTest extends TestCase
{
    public function test_publish_sets_status_and_published_at(): void
    {
        $post = $this->draft();

        $post->publish(CarbonImmutable::parse('2026-01-01 00:00:00'));

        $this->assertSame(PostStatus::Published, $post->status);
        $this->assertSame('2026-01-01 00:00:00', $post->published_at->toDateTimeString());
    }

    #[DataProvider('emptyBodies')]
    public function test_publish_rejects_empty_body(?string $body): void
    {
        $post = $this->draft(['body' => $body]);

        try {
            $post->publish(CarbonImmutable::parse('2026-01-01 00:00:00'));
            $this->fail('本文が空の記事を公開できてしまった。');
        } catch (DomainException) {
            $this->assertSame(PostStatus::Draft, $post->status);
            $this->assertNull($post->published_at);
        }
    }

    /**
     * @return array<string, array{?string}>
     */
    public static function emptyBodies(): array
    {
        return [
            '未設定' => [null],
            '空文字' => [''],
            '空白と改行' => [" \n"],
            '全角の空白' => ['　'],
        ];
    }

    public function test_unpublish_and_republish_keep_first_published_at(): void
    {
        $post = $this->draft();
        $post->publish(CarbonImmutable::parse('2026-01-01 00:00:00'));

        $post->unpublish();

        $this->assertSame(PostStatus::Draft, $post->status);
        $this->assertSame('2026-01-01 00:00:00', $post->published_at->toDateTimeString());

        $post->publish(CarbonImmutable::parse('2026-02-01 00:00:00'));

        $this->assertSame(PostStatus::Published, $post->status);
        $this->assertSame('2026-01-01 00:00:00', $post->published_at->toDateTimeString());
    }

    public function test_slug_can_be_changed_before_first_publish(): void
    {
        $post = $this->draft();

        $post->changeSlug(new Slug('new-slug'));

        $this->assertSame('new-slug', $post->slug);
    }

    public function test_slug_cannot_be_changed_after_publish(): void
    {
        $post = $this->draft();
        $post->publish(CarbonImmutable::parse('2026-01-01 00:00:00'));

        $this->expectException(DomainException::class);

        $post->changeSlug(new Slug('new-slug'));
    }

    public function test_slug_cannot_be_changed_after_unpublish(): void
    {
        $post = $this->draft();
        $post->publish(CarbonImmutable::parse('2026-01-01 00:00:00'));
        $post->unpublish();

        $this->expectException(DomainException::class);

        $post->changeSlug(new Slug('new-slug'));
    }

    public function test_same_slug_is_accepted_after_publish(): void
    {
        $post = $this->draft();
        $post->publish(CarbonImmutable::parse('2026-01-01 00:00:00'));

        $post->changeSlug(new Slug('my-post'));

        $this->assertSame('my-post', $post->slug);
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function draft(array $attributes = []): Post
    {
        return new Post([
            'slug' => 'my-post',
            'title' => '記事',
            'body' => '本文',
            'status' => PostStatus::Draft,
            ...$attributes,
        ]);
    }
}
