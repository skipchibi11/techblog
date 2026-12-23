<?php

use App\Http\Controllers\Api\DbCheckController;
use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\PostController;
use App\Http\Middleware\EnsureLocalEnvironment;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class)->name('api.health');

// DB 接続確認はローカル開発環境（APP_ENV=local）限定。それ以外の環境では 404 を返す。
Route::get('/db-check', DbCheckController::class)
    ->middleware(EnsureLocalEnvironment::class)
    ->name('api.db-check');

// 業務 API はバージョンを付ける（health / db-check は監視用のため対象外）
Route::prefix('v1')->name('api.v1.')->group(function (): void {
    Route::get('/posts', [PostController::class, 'index'])->name('posts.index');
    Route::get('/posts/{slug}', [PostController::class, 'show'])
        ->where('slug', '[a-z0-9-]+')
        ->name('posts.show');
});
