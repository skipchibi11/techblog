<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/**
 * 記事の詳細。body は Markdown の原文を返し、HTML への変換は frontend が行う。
 */
class PostResource extends PostSummaryResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'body' => $this->body,
        ];
    }
}
