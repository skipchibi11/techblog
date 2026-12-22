<?php

use Illuminate\Support\Facades\Route;

// このアプリケーションは API 専用。ルートにはサービス名のみ返す。
Route::get('/', fn () => response()->json([
    'data' => ['service' => config('app.name')],
]));
