package main

import (
	"context"
	"database/sql"
	"errors"
	"time"
)

// 公開済みの記事だけに絞り込む条件（Laravel 版の Post::scopePublished と同じ）
const publishedCondition = "status = 'published' AND published_at IS NOT NULL"

var errPostNotFound = errors.New("post not found")

type postSummary struct {
	Slug        string
	Title       string
	PublishedAt time.Time
}

type post struct {
	postSummary
	Body string // Markdown の原文
}

// postStore は記事の取得元。テストで DB を使わない実装に差し替えられるようにする。
type postStore interface {
	// list は公開記事を新しい順に返す。total は公開記事の総数。
	list(ctx context.Context, limit, offset int) (posts []postSummary, total int, err error)
	// find は公開記事を 1 件返す。下書きと存在しない記事は、どちらも errPostNotFound を返す。
	find(ctx context.Context, slug string) (post, error)
}

type mysqlPostStore struct {
	db *sql.DB
}

func (s *mysqlPostStore) list(ctx context.Context, limit, offset int) ([]postSummary, int, error) {
	var total int
	err := s.db.QueryRowContext(ctx, "SELECT COUNT(*) FROM posts WHERE "+publishedCondition).Scan(&total)
	if err != nil {
		return nil, 0, err
	}

	rows, err := s.db.QueryContext(ctx,
		"SELECT slug, title, published_at FROM posts WHERE "+publishedCondition+
			" ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?",
		limit, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var posts []postSummary
	for rows.Next() {
		var p postSummary
		if err := rows.Scan(&p.Slug, &p.Title, &p.PublishedAt); err != nil {
			return nil, 0, err
		}
		posts = append(posts, p)
	}
	return posts, total, rows.Err()
}

func (s *mysqlPostStore) find(ctx context.Context, slug string) (post, error) {
	var p post
	err := s.db.QueryRowContext(ctx,
		"SELECT slug, title, published_at, body FROM posts WHERE slug = ? AND "+publishedCondition,
		slug).Scan(&p.Slug, &p.Title, &p.PublishedAt, &p.Body)
	if errors.Is(err, sql.ErrNoRows) {
		return post{}, errPostNotFound
	}
	return p, err
}
