<?php

namespace App\Http\Resources;

use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * 記事一覧の 1 件分（本文を含まない）。
 *
 * @mixin Post
 */
class PostSummaryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'slug' => $this->slug,
            'title' => $this->title,
            'published_at' => $this->published_at->toIso8601ZuluString(),
        ];
    }
}
