#!/usr/bin/env bash
# ローカル開発環境の初回セットアップ
# - .env ファイルを .env.example から作成（既存ファイルは上書きしない）
# - コンテナのビルド、Composer 依存のインストール、APP_KEY の生成（ローカルのみ）
# - コンテナの起動とマイグレーション
set -euo pipefail

cd "$(dirname "$0")/.."

copy_if_missing() {
  if [[ -f "$2" ]]; then
    echo "skip: $2 は既に存在します"
  else
    cp "$1" "$2"
    echo "created: $2"
  fi
}

copy_if_missing .env.example .env
copy_if_missing backend/.env.example backend/.env

docker compose build
docker compose run --rm --no-deps backend composer install --no-interaction

if ! grep -q '^APP_KEY=base64:' backend/.env; then
  docker compose run --rm --no-deps backend php artisan key:generate --no-interaction
fi

docker compose up -d --wait
docker compose exec backend php artisan migrate --force --no-interaction

echo
echo "セットアップが完了しました。"
echo "  フロントエンド: http://localhost:$(grep '^FRONTEND_PORT=' .env | cut -d= -f2)"
echo "  API:            http://localhost:$(grep '^BACKEND_PORT=' .env | cut -d= -f2)/api/health"
