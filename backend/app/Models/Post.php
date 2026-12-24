<?php

namespace App\Models;

use App\Enums\PostStatus;
use App\ValueObjects\Slug;
use Carbon\CarbonImmutable;
use Database\Factories\PostFactory;
use DomainException;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * 記事。status・published_at・slug は、業務ルールを守るため下記のメソッドを通して変更する（ADR 0006）。
 * どのメソッドも保存は行わない。
 */
#[Fillable(['slug', 'title', 'body', 'status', 'published_at'])]
class Post extends Model
{
    /** @use HasFactory<PostFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => PostStatus::class,
            'published_at' => 'datetime',
        ];
    }

    /**
     * 記事を公開する。公開日時は最初に公開した日時とし、再公開しても変えない。
     *
     * @throws DomainException 本文が空の場合
     */
    public function publish(CarbonImmutable $now): void
    {
        if (mb_trim((string) $this->body) === '') {
            throw new DomainException('本文が空の記事は公開できません。');
        }

        $this->status = PostStatus::Published;
        $this->published_at ??= $now;
    }

    /**
     * 下書きに戻す。再公開に備えて公開日時は残す。
     */
    public function unpublish(): void
    {
        $this->status = PostStatus::Draft;
    }

    /**
     * slug を変更する。一度でも公開した記事は、URL を保つため下書きに戻しても変更できない。
     *
     * @throws DomainException 公開したことがある記事の slug を変える場合
     */
    public function changeSlug(Slug $slug): void
    {
        if ($this->published_at !== null && $this->slug !== $slug->value) {
            throw new DomainException('一度公開した記事の slug は変更できません。');
        }

        $this->slug = $slug->value;
    }

    /**
     * 読者に公開してよい記事のみに絞り込む。
     *
     * @param  Builder<Post>  $query
     */
    public function scopePublished(Builder $query): void
    {
        $query->where('status', PostStatus::Published)->whereNotNull('published_at');
    }
}
