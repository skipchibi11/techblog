# syntax=docker/dockerfile:1
FROM composer:2 AS composer

FROM php:8.4-cli-bookworm AS base

RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip libzip-dev \
    && docker-php-ext-install pdo_mysql zip \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer /usr/bin/composer /usr/bin/composer

RUN useradd --create-home --uid 1000 app
WORKDIR /var/www/html
USER app

EXPOSE 8000

# ローカル開発用: PHP 組み込みサーバーはリクエストごとにコードを読み込むため、変更が即時反映される。
# php artisan serve は子プロセスへ渡す環境変数を許可リストで絞るため（DB_* 等が渡らない）、
# Laravel のルータースクリプトを指定して組み込みサーバーを直接起動する。
# TODO: 本番用イメージ（php-fpm + nginx / FrankenPHP 等）は次フェーズで検討
ENV PHP_CLI_SERVER_WORKERS=4
# ルータースクリプトはカレントディレクトリを public として扱うため、public/ で起動する
CMD ["sh", "-c", "cd public && exec php -S 0.0.0.0:8000 ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php"]
