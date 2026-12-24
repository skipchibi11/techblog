package main

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

// fakeStore は DB を使わない postStore。渡された値も記録する。
type fakeStore struct {
	posts  []postSummary
	total  int
	post   post
	err    error
	limit  int
	offset int
	called bool
}

func (s *fakeStore) list(_ context.Context, limit, offset int) ([]postSummary, int, error) {
	s.called, s.limit, s.offset = true, limit, offset
	return s.posts, s.total, s.err
}

func (s *fakeStore) find(context.Context, string) (post, error) {
	s.called = true
	return s.post, s.err
}

func request(store postStore, method, target string) *httptest.ResponseRecorder {
	rec := httptest.NewRecorder()
	newHandler(store).ServeHTTP(rec, httptest.NewRequest(method, target, nil))
	return rec
}

func assertResponse(t *testing.T, rec *httptest.ResponseRecorder, status int, body string) {
	t.Helper()
	if rec.Code != status {
		t.Errorf("status = %d, want %d", rec.Code, status)
	}
	if got := strings.TrimSpace(rec.Body.String()); got != body {
		t.Errorf("body = %s\nwant   %s", got, body)
	}
	if got := rec.Header().Get("Content-Type"); got != "application/json" {
		t.Errorf("Content-Type = %q", got)
	}
}

const notFoundBody = `{"error":{"code":"not_found","message":"リソースが見つかりません。"}}`

func TestHealth(t *testing.T) {
	rec := request(&fakeStore{}, http.MethodGet, "/api/health")
	assertResponse(t, rec, http.StatusOK, `{"data":{"status":"ok"}}`)
}

func TestIndexReturnsEmptyArrayWhenNoPosts(t *testing.T) {
	rec := request(&fakeStore{}, http.MethodGet, "/api/v1/posts")
	assertResponse(t, rec, http.StatusOK,
		`{"data":[],"meta":{"current_page":1,"last_page":1,"per_page":20,"total":0}}`)
}

func TestIndexPagination(t *testing.T) {
	// 日本時間で渡しても UTC で返す
	jst := time.FixedZone("JST", 9*60*60)
	store := &fakeStore{
		posts: []postSummary{{Slug: "a", Title: "記事", PublishedAt: time.Date(2026, 1, 1, 9, 0, 0, 0, jst)}},
		total: 21,
	}

	rec := request(store, http.MethodGet, "/api/v1/posts?page=2")

	assertResponse(t, rec, http.StatusOK,
		`{"data":[{"slug":"a","title":"記事","published_at":"2026-01-01T00:00:00Z"}],`+
			`"meta":{"current_page":2,"last_page":2,"per_page":20,"total":21}}`)
	if store.limit != 20 || store.offset != 20 {
		t.Errorf("limit, offset = %d, %d, want 20, 20", store.limit, store.offset)
	}
}

func TestLastPage(t *testing.T) {
	for total, want := range map[int]string{20: `"last_page":1,`, 40: `"last_page":2,`, 41: `"last_page":3,`} {
		rec := request(&fakeStore{total: total}, http.MethodGet, "/api/v1/posts")
		if !strings.Contains(rec.Body.String(), want) {
			t.Errorf("total %d: body = %s, want %s", total, rec.Body, want)
		}
	}
}

func TestParsePage(t *testing.T) {
	for value, want := range map[string]int{"1": 1, "100000": 100000} {
		if got, ok := parsePage(value); !ok || got != want {
			t.Errorf("parsePage(%q) = %d, %t", value, got, ok)
		}
	}
	for _, value := range []string{"", "0", "-1", "-0", "01", "1.5", "1e1", "abc", "100001", "9223372036854775808"} {
		if _, ok := parsePage(value); ok {
			t.Errorf("parsePage(%q) は不正な値として扱う必要がある", value)
		}
	}
}

func TestShow(t *testing.T) {
	store := &fakeStore{post: post{
		postSummary: postSummary{Slug: "a", Title: "記事", PublishedAt: time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)},
		Body:        "## 見出し",
	}}
	rec := request(store, http.MethodGet, "/api/v1/posts/a")
	assertResponse(t, rec, http.StatusOK,
		`{"data":{"slug":"a","title":"記事","published_at":"2026-01-01T00:00:00Z","body":"## 見出し"}}`)
}

func TestShowNotFound(t *testing.T) {
	rec := request(&fakeStore{err: errPostNotFound}, http.MethodGet, "/api/v1/posts/missing")
	assertResponse(t, rec, http.StatusNotFound, notFoundBody)
}

func TestShowRejectsInvalidSlugWithoutQuery(t *testing.T) {
	for _, slug := range []string{"UPPER", "a_b", "a%0A", "%E8%A8%98%E4%BA%8B"} {
		store := &fakeStore{}
		rec := request(store, http.MethodGet, "/api/v1/posts/"+slug)
		assertResponse(t, rec, http.StatusNotFound, notFoundBody)
		if store.called {
			t.Errorf("slug %q で DB に問い合わせている", slug)
		}
	}
}

func TestInternalErrorHidesDetails(t *testing.T) {
	for _, path := range []string{"/api/v1/posts", "/api/v1/posts/a"} {
		rec := request(&fakeStore{err: errors.New("dial tcp secret-host:3306")}, http.MethodGet, path)
		assertResponse(t, rec, http.StatusInternalServerError,
			`{"error":{"code":"internal_error","message":"サーバーエラーが発生しました。"}}`)
	}
}

func TestUnknownPath(t *testing.T) {
	assertResponse(t, request(&fakeStore{}, http.MethodGet, "/api/unknown"), http.StatusNotFound, notFoundBody)
}

func TestMethodNotAllowed(t *testing.T) {
	rec := request(&fakeStore{}, http.MethodPost, "/api/v1/posts")
	assertResponse(t, rec, http.StatusMethodNotAllowed,
		`{"error":{"code":"method_not_allowed","message":"許可されていないメソッドです。"}}`)
	if got := rec.Header().Get("Allow"); got != "GET, HEAD" {
		t.Errorf("Allow = %q", got)
	}
}
