<?php

namespace Tests\Feature;

use Tests\TestCase;

/**
 * テストが開発用・本番用の DB に接続しないことを保証する安全装置。
 * （コンテナの環境変数 DB_CONNECTION=mysql が phpunit.xml より優先される事故を防ぐ）
 */
class TestEnvironmentTest extends TestCase
{
    public function test_tests_use_in_memory_sqlite(): void
    {
        $this->assertSame('testing', app()->environment());
        $this->assertSame('sqlite', config('database.default'));
        $this->assertSame(':memory:', config('database.connections.sqlite.database'));
    }
}
