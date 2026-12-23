<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListPostsRequest;
use App\Http\Resources\PostResource;
use App\Http\Resources\PostSummaryResource;
use App\Models\Post;
use Illuminate\Http\JsonResponse;

/**
 * 読者向けの記事 API。公開済みの記事のみを返す（下書きは存在しないものとして扱う）。
 */
class PostController extends Controller
{
    private const PER_PAGE = 20;

    public function index(ListPostsRequest $request): JsonResponse
    {
        $posts = Post::query()
            ->published()
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE, ['id', 'slug', 'title', 'published_at']);

        return response()->json([
            'data' => PostSummaryResource::collection($posts->items()),
            'meta' => [
                'current_page' => $posts->currentPage(),
                'last_page' => $posts->lastPage(),
                'per_page' => $posts->perPage(),
                'total' => $posts->total(),
            ],
        ]);
    }

    public function show(string $slug): PostResource
    {
        return new PostResource(
            Post::query()->published()->where('slug', $slug)->firstOrFail(),
        );
    }
}
