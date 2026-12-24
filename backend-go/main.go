// 記事の参照用 API の Go 実装（ローカル開発・CI 用）。
// 仕様は docs/api/overview.md、Laravel 版との関係は docs/adr/0007-go-api-switching.md を参照。
package main

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"log/slog"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/go-sql-driver/mysql"
)

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stderr, nil)))

	if err := run(); err != nil {
		slog.Error("server stopped", "error", err)
		os.Exit(1)
	}
}

func run() error {
	db, err := openDB()
	if err != nil {
		return err
	}
	defer db.Close()

	server := &http.Server{
		Addr:              ":8000",
		Handler:           newHandler(&mysqlPostStore{db: db}),
		ReadHeaderTimeout: 5 * time.Second,
		WriteTimeout:      30 * time.Second,
	}

	// docker compose stop などの停止の合図を受けたら、処理中のリクエストを終えてから止まる
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	// ListenAndServe は止まるまで戻らないため、別の goroutine で動かして結果を channel で受け取る
	serverErr := make(chan error, 1)
	go func() { serverErr <- server.ListenAndServe() }()
	slog.Info("server started", "addr", server.Addr)

	select {
	case err := <-serverErr:
		return err
	case <-ctx.Done():
	}

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	return server.Shutdown(shutdownCtx)
}

// openDB は接続の設定のみを行う。実際の接続は最初のクエリのときに行われる。
func openDB() (*sql.DB, error) {
	// 環境変数の名前は Laravel 版と同じ
	env := map[string]string{}
	for _, name := range []string{"DB_HOST", "DB_PORT", "DB_DATABASE", "DB_USERNAME", "DB_PASSWORD"} {
		value := os.Getenv(name)
		if value == "" {
			return nil, errors.New("environment variable is required: " + name)
		}
		env[name] = value
	}

	cfg := mysql.NewConfig()
	cfg.Net = "tcp"
	cfg.Addr = net.JoinHostPort(env["DB_HOST"], env["DB_PORT"])
	cfg.DBName = env["DB_DATABASE"]
	cfg.User = env["DB_USERNAME"]
	cfg.Passwd = env["DB_PASSWORD"]
	// 日時の列を time.Time（UTC）として受け取る
	cfg.ParseTime = true
	cfg.Loc = time.UTC
	cfg.Params = map[string]string{"time_zone": "'+00:00'"}

	connector, err := mysql.NewConnector(cfg)
	if err != nil {
		return nil, fmt.Errorf("configure database: %w", err)
	}

	db := sql.OpenDB(connector)
	db.SetMaxOpenConns(10)
	db.SetMaxIdleConns(10)
	// MySQL 側で切断された古い接続を使い続けないようにする
	db.SetConnMaxLifetime(3 * time.Minute)
	return db, nil
}
