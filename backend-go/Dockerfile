# syntax=docker/dockerfile:1
# ローカル開発・CI 専用。本番用イメージは作らない（docs/adr/0007-go-api-switching.md）
FROM golang:1.27-bookworm

RUN useradd --create-home --uid 1000 app
WORKDIR /app
USER app

# 依存をあらかじめ取得・コンパイルし、起動を速くする
COPY go.mod go.sum ./
RUN go mod download && go build net/http database/sql github.com/go-sql-driver/mysql

EXPOSE 8000

# 起動のたびにコンパイルする。コードを変更したら docker compose restart backend-go で反映する
CMD ["sh", "-c", "go build -o /tmp/api . && exec /tmp/api"]
