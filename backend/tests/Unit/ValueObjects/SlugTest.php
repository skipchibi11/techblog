<?php

namespace Tests\Unit\ValueObjects;

use App\ValueObjects\Slug;
use InvalidArgumentException;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class SlugTest extends TestCase
{
    #[DataProvider('validSlugs')]
    public function test_accepts_valid_value(string $value): void
    {
        $this->assertSame($value, (new Slug($value))->value);
    }

    /**
     * @return array<string, array{string}>
     */
    public static function validSlugs(): array
    {
        return [
            '英小文字・数字・ハイフン' => ['my-1st-post'],
            '上限の長さ' => [str_repeat('a', 255)],
        ];
    }

    #[DataProvider('invalidSlugs')]
    public function test_rejects_invalid_value(string $value): void
    {
        $this->expectException(InvalidArgumentException::class);

        new Slug($value);
    }

    /**
     * @return array<string, array{string}>
     */
    public static function invalidSlugs(): array
    {
        return [
            '空文字' => [''],
            '大文字' => ['My-Post'],
            '日本語' => ['記事'],
            '空白' => ['my post'],
            'スラッシュ' => ['my/post'],
            '末尾の改行' => ["my-post\n"],
            '長すぎる値' => [str_repeat('a', 256)],
        ];
    }

    public function test_equals_compares_by_value(): void
    {
        $this->assertTrue((new Slug('a'))->equals(new Slug('a')));
        $this->assertFalse((new Slug('a'))->equals(new Slug('b')));
    }
}
