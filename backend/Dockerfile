# syntax=docker/dockerfile:1
FROM composer:2 AS composer

# ---------- ローカル開発・CI 用 ----------
FROM php:8.4-cli-bookworm AS dev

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
ENV PHP_CLI_SERVER_WORKERS=4
# ルータースクリプトはカレントディレクトリを public として扱うため、public/ で起動する
CMD ["sh", "-c", "cd public && exec php -S 0.0.0.0:8000 ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php"]

# ---------- 本番用の依存パッケージ（dev の Composer を利用する） ----------
FROM dev AS vendor

USER root
ENV COMPOSER_ALLOW_SUPERUSER=1
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --no-interaction --no-progress --prefer-dist
COPY . .
RUN mkdir -p bootstrap/cache storage/logs storage/framework/cache/data storage/framework/sessions storage/framework/views \
    && composer dump-autoload --no-dev --optimize --no-interaction \
    && php artisan route:cache \
    && php artisan event:cache

# ---------- 本番用（Cloud Run 想定。ADR 0005 参照） ----------
FROM php:8.4-apache-bookworm AS production

RUN docker-php-ext-install pdo_mysql opcache \
    && a2enmod rewrite \
    && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
COPY docker/php.ini "$PHP_INI_DIR/conf.d/zz-app.ini"
COPY docker/ports.conf /etc/apache2/ports.conf
COPY docker/vhost.conf /etc/apache2/sites-available/000-default.conf

# 秘密情報（APP_KEY、DB_PASSWORD 等）はイメージに含めず、実行時の環境変数で渡す。
# 設定に環境変数の値が焼き込まれるため、ビルド時に config:cache は実行しない
ENV APP_ENV=production \
    APP_DEBUG=false \
    APP_LOCALE=ja \
    LOG_CHANNEL=stderr \
    LOG_STDERR_FORMATTER="Monolog\\Formatter\\GoogleCloudLoggingFormatter" \
    LOG_LEVEL=info \
    CACHE_STORE=file \
    SESSION_DRIVER=array \
    QUEUE_CONNECTION=sync \
    PORT=8080

WORKDIR /var/www/html
# コードは root 所有のまま読み取り専用とし、storage のみ書き込みを許可する
COPY --from=vendor /var/www/html ./
RUN chown -R www-data:www-data storage

USER www-data
EXPOSE 8080
CMD ["apache2-foreground"]
