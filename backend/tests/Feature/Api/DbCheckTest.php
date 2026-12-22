<?php

namespace Tests\Feature\Api;

use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DbCheckTest extends TestCase
{
    public function test_db_check_is_not_available_outside_local(): void
    {
        // phpunit.xml で APP_ENV=testing
        $this->getJson('/api/db-check')->assertNotFound();
    }

    public function test_db_check_returns_ok_in_local(): void
    {
        $this->app['env'] = 'local';

        $this->getJson('/api/db-check')
            ->assertOk()
            ->assertExactJson(['data' => ['database' => 'ok']]);
    }

    public function test_db_check_hides_connection_details_on_failure(): void
    {
        $this->app['env'] = 'local';
        config(['database.connections.sqlite.database' => '/nonexistent/dir/secret-db-name.sqlite']);
        DB::purge('sqlite');

        $response = $this->getJson('/api/db-check')
            ->assertStatus(503)
            ->assertExactJson([
                'error' => [
                    'code' => 'database_unavailable',
                    'message' => 'データベースに接続できません。',
                ],
            ]);

        $this->assertStringNotContainsString('secret-db-name', $response->getContent());
    }
}
