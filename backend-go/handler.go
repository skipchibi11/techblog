package main

import (
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"regexp"
	"strconv"
	"time"
)

const (
	perPage = 20
	maxPage = 100000
)

var slugPattern = regexp.MustCompile(`^[a-z0-9-]+$`)

// レスポンスの JSON の形。`json:"..."` は JSON のキー名を表す。
type (
	dataResponse struct {
		Data any `json:"data"`
	}
	listResponse struct {
		Data []postSummaryJSON `json:"data"`
		Meta paginationMeta    `json:"meta"`
	}
	postSummaryJSON struct {
		Slug        string `json:"slug"`
		Title       string `json:"title"`
		PublishedAt string `json:"published_at"`
	}
	postJSON struct {
		postSummaryJSON
		Body string `json:"body"`
	}
	paginationMeta struct {
		CurrentPage int `json:"current_page"`
		LastPage    int `json:"last_page"`
		PerPage     int `json:"per_page"`
		Total       int `json:"total"`
	}
	errorResponse struct {
		Error errorBody `json:"error"`
	}
	errorBody struct {
		Code    string              `json:"code"`
		Message string              `json:"message"`
		Details map[string][]string `json:"details,omitempty"`
	}
)

type postHandler struct {
	store postStore
}

func newHandler(store postStore) http.Handler {
	posts := &postHandler{store: store}
	mux := http.NewServeMux()

	routes := map[string]http.HandlerFunc{
		"/api/health":          health,
		"/api/v1/posts":        posts.index,
		"/api/v1/posts/{slug}": posts.show,
	}
	for path, handler := range routes {
		// GET の指定は HEAD も受け付ける。それ以外のメソッドは、メソッド指定のない 2 行目に一致する
		mux.HandleFunc("GET "+path, handler)
		mux.HandleFunc(path, methodNotAllowed)
	}
	// 標準の 404 はプレーンテキストのため、JSON で返す
	mux.HandleFunc("/", notFound)

	return mux
}

func health(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, dataResponse{Data: map[string]string{"status": "ok"}})
}

func (h *postHandler) index(w http.ResponseWriter, r *http.Request) {
	page := 1
	if query := r.URL.Query(); query.Has("page") {
		var ok bool
		if page, ok = parsePage(query.Get("page")); !ok {
			writeError(w, http.StatusUnprocessableEntity, errorBody{
				Code:    "validation_failed",
				Message: "入力内容に誤りがあります。",
				Details: map[string][]string{
					"page": {"page は 1 から " + strconv.Itoa(maxPage) + " までの整数で指定してください。"},
				},
			})
			return
		}
	}

	posts, total, err := h.store.list(r.Context(), perPage, (page-1)*perPage)
	if err != nil {
		internalError(w, r, err)
		return
	}

	// nil のスライスは JSON で null になるため、0 件でも空の配列になるように作る
	data := make([]postSummaryJSON, 0, len(posts))
	for _, p := range posts {
		data = append(data, toSummaryJSON(p))
	}

	writeJSON(w, http.StatusOK, listResponse{
		Data: data,
		Meta: paginationMeta{
			CurrentPage: page,
			LastPage:    max(1, (total+perPage-1)/perPage), // 切り上げ。0 件でも 1 とする
			PerPage:     perPage,
			Total:       total,
		},
	})
}

func (h *postHandler) show(w http.ResponseWriter, r *http.Request) {
	slug := r.PathValue("slug")
	// MySQL の照合順序は大文字と小文字を区別しないため、DB に問い合わせる前に形式を確認する
	if !slugPattern.MatchString(slug) {
		notFound(w, r)
		return
	}

	p, err := h.store.find(r.Context(), slug)
	if errors.Is(err, errPostNotFound) {
		notFound(w, r)
		return
	}
	if err != nil {
		internalError(w, r, err)
		return
	}

	writeJSON(w, http.StatusOK, dataResponse{
		Data: postJSON{postSummaryJSON: toSummaryJSON(p.postSummary), Body: p.Body},
	})
}

// parsePage は 1〜maxPage の整数だけを受け付ける。
func parsePage(value string) (int, bool) {
	page, err := strconv.Atoi(value)
	// 数値に変換して戻したときに元と異なる "01" や "+1" は不正とする
	if err != nil || strconv.Itoa(page) != value || page < 1 || page > maxPage {
		return 0, false
	}
	return page, true
}

func toSummaryJSON(p postSummary) postSummaryJSON {
	return postSummaryJSON{
		Slug:        p.Slug,
		Title:       p.Title,
		PublishedAt: p.PublishedAt.UTC().Format(time.RFC3339),
	}
}

func notFound(w http.ResponseWriter, _ *http.Request) {
	writeError(w, http.StatusNotFound, errorBody{Code: "not_found", Message: "リソースが見つかりません。"})
}

func methodNotAllowed(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Allow", "GET, HEAD")
	writeError(w, http.StatusMethodNotAllowed, errorBody{
		Code:    "method_not_allowed",
		Message: "許可されていないメソッドです。",
	})
}

// internalError はエラーの詳細をログにのみ出力し、レスポンスには含めない。
func internalError(w http.ResponseWriter, r *http.Request, err error) {
	slog.ErrorContext(r.Context(), "request failed", "path", r.URL.Path, "error", err)
	writeError(w, http.StatusInternalServerError, errorBody{
		Code:    "internal_error",
		Message: "サーバーエラーが発生しました。",
	})
}

func writeError(w http.ResponseWriter, status int, body errorBody) {
	writeJSON(w, status, errorResponse{Error: body})
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(body); err != nil {
		slog.Error("write response", "error", err)
	}
}
