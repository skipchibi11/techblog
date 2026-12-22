<?php

use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        //
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // API のエラーレスポンスを {"error": {"code", "message"}} 形式に統一する。
        // 例外の詳細はレスポンスに含めない（APP_DEBUG=true のローカル環境のみ debug を付与）。
        $exceptions->render(function (Throwable $e, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            [$status, $code, $message, $details] = match (true) {
                $e instanceof ValidationException => [422, 'validation_failed', '入力内容に誤りがあります。', $e->errors()],
                $e instanceof AuthenticationException => [401, 'unauthenticated', '認証が必要です。', null],
                $e instanceof AuthorizationException => [403, 'forbidden', 'この操作は許可されていません。', null],
                $e instanceof ModelNotFoundException => [404, 'not_found', 'リソースが見つかりません。', null],
                $e instanceof HttpExceptionInterface => [
                    $e->getStatusCode(),
                    match ($e->getStatusCode()) {
                        404 => 'not_found',
                        405 => 'method_not_allowed',
                        429 => 'too_many_requests',
                        default => 'http_error',
                    },
                    match ($e->getStatusCode()) {
                        404 => 'リソースが見つかりません。',
                        405 => '許可されていないメソッドです。',
                        429 => 'リクエストが多すぎます。',
                        default => 'リクエストを処理できませんでした。',
                    },
                    null,
                ],
                default => [500, 'internal_error', 'サーバーエラーが発生しました。', null],
            };

            $error = ['code' => $code, 'message' => $message];
            if ($details !== null) {
                $error['details'] = $details;
            }
            if ($status >= 500 && config('app.debug') && app()->environment('local')) {
                $error['debug'] = ['exception' => $e::class, 'message' => $e->getMessage()];
            }

            $headers = $e instanceof HttpExceptionInterface ? $e->getHeaders() : [];

            return response()->json(['error' => $error], $status, $headers);
        });
    })->create();
