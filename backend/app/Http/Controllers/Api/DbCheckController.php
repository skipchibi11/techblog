<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * DB 接続確認用（ローカル開発環境限定）。
 * 接続情報や例外の詳細はレスポンスに含めず、ログにのみ出力する。
 */
class DbCheckController extends Controller
{
    public function __invoke(): JsonResponse
    {
        try {
            DB::select('select 1');
        } catch (Throwable $e) {
            Log::error('Database connection check failed.', ['exception' => $e]);

            return response()->json([
                'error' => [
                    'code' => 'database_unavailable',
                    'message' => 'データベースに接続できません。',
                ],
            ], 503);
        }

        return response()->json([
            'data' => ['database' => 'ok'],
        ]);
    }
}
