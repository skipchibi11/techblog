<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

/**
 * アプリケーションの死活監視用。外部依存（DB 等）には触れない。
 */
class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        return response()->json([
            'data' => ['status' => 'ok'],
        ]);
    }
}
