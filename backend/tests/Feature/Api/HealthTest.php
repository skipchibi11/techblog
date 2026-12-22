<?php

namespace Tests\Feature\Api;

use Tests\TestCase;

class HealthTest extends TestCase
{
    public function test_health_returns_ok(): void
    {
        $this->getJson('/api/health')
            ->assertOk()
            ->assertExactJson(['data' => ['status' => 'ok']]);
    }

    public function test_unknown_endpoint_returns_json_error(): void
    {
        $this->getJson('/api/not-exists')
            ->assertNotFound()
            ->assertExactJson([
                'error' => ['code' => 'not_found', 'message' => 'リソースが見つかりません。'],
            ]);
    }

    public function test_cors_allows_configured_origin(): void
    {
        config(['cors.allowed_origins' => ['http://localhost:3000']]);

        $this->withHeaders([
            'Origin' => 'http://localhost:3000',
            'Access-Control-Request-Method' => 'GET',
        ])->options('/api/health')
            ->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:3000');
    }

    public function test_cors_rejects_unknown_origin(): void
    {
        config(['cors.allowed_origins' => ['http://localhost:3000', 'http://127.0.0.1:3000']]);

        $response = $this->withHeaders(['Origin' => 'https://evil.example.com'])
            ->getJson('/api/health');

        // 許可していないオリジンが Access-Control-Allow-Origin に反映されないこと
        $this->assertNotSame(
            'https://evil.example.com',
            $response->headers->get('Access-Control-Allow-Origin'),
        );
        $response->assertHeaderMissing('Access-Control-Allow-Origin');
    }
}
