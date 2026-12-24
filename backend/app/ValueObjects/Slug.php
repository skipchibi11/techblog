<?php

namespace App\ValueObjects;

use InvalidArgumentException;

/**
 * 記事の URL に使う文字列。不正な形式では作れないため、Slug 型の値は常に正しい形式である。
 */
final readonly class Slug
{
    /** posts.slug 列の長さ */
    private const MAX_LENGTH = 255;

    public function __construct(public string $value)
    {
        // 末尾の改行を許さないため、$ ではなく \z を使う
        if (preg_match('/\A[a-z0-9-]+\z/', $value) !== 1) {
            throw new InvalidArgumentException('slug に使用できる文字は a-z、0-9、- のみです。');
        }

        if (strlen($value) > self::MAX_LENGTH) {
            throw new InvalidArgumentException('slug は '.self::MAX_LENGTH.' 文字以内にしてください。');
        }
    }

    public function equals(self $other): bool
    {
        return $this->value === $other->value;
    }
}
