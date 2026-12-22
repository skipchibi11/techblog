<?php

/*
| CORS 設定
| 許可するオリジンは環境変数 CORS_ALLOWED_ORIGINS（カンマ区切り）で明示する。
| ワイルドカード（*）は使用しない。認証方式確定前のため Cookie 送信は許可しない。
*/

return [

    'paths' => ['api/*'],

    'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

    'allowed_origins' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env('CORS_ALLOWED_ORIGINS', '')),
    ))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['Accept', 'Content-Type', 'Authorization', 'X-Requested-With'],

    'exposed_headers' => [],

    'max_age' => 600,

    // TODO: 認証方式（Identity Platform のトークン方式 / Cookie 方式）確定後に見直す
    'supports_credentials' => false,

];
