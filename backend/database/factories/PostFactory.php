<?php

namespace Database\Factories;

use App\Enums\PostStatus;
use App\Models\Post;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Post>
 */
class PostFactory extends Factory
{
    /**
     * 既定では公開済みの記事を作る。
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'slug' => 'post-'.fake()->unique()->numberBetween(1, 1_000_000),
            'title' => fake()->realText(30),
            'body' => fake()->realText(200),
            'status' => PostStatus::Published,
            'published_at' => fake()->dateTimeBetween('-1 year'),
        ];
    }

    public function draft(): static
    {
        return $this->state(fn () => [
            'status' => PostStatus::Draft,
            'published_at' => null,
        ]);
    }
}
