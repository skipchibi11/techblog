import { type APIRequestContext, expect, test } from "@playwright/test";

/**
 * PHP（Laravel）と Go の API が、同じ仕様（docs/api/overview.md）を満たすことを確認する。
 * backend/database/seeders/PostSeeder.php のサンプル記事を前提とする。
 */
const targets = {
  PHP: process.env.E2E_PHP_API_URL ?? "http://localhost:8000",
  Go: process.env.E2E_GO_API_URL ?? "http://localhost:8002",
};

type Summary = { slug: string; title: string; published_at: string };

const notFound = { error: { code: "not_found", message: "リソースが見つかりません。" } };

async function getAllPosts(request: APIRequestContext, baseUrl: string): Promise<Summary[]> {
  const posts: Summary[] = [];
  for (let page = 1, lastPage = 1; page <= lastPage; page++) {
    const response = await request.get(`${baseUrl}/api/v1/posts?page=${page}`);
    expect(response.status()).toBe(200);
    const body = await response.json();
    posts.push(...body.data);
    lastPage = body.meta.last_page;
  }
  return posts;
}

for (const [name, baseUrl] of Object.entries(targets)) {
  test.describe(`API の仕様: ${name}`, () => {
    test("ヘルスチェックに応答する", async ({ request }) => {
      const response = await request.get(`${baseUrl}/api/health`);

      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toBe("application/json");
      expect(await response.json()).toEqual({ data: { status: "ok" } });
    });

    test("一覧は 20 件ずつ返し、本文を含まない", async ({ request }) => {
      const response = await request.get(`${baseUrl}/api/v1/posts`);
      const body = await response.json();

      expect(response.status()).toBe(200);
      expect(body.data).toHaveLength(20);
      expect(body.meta).toEqual({
        current_page: 1,
        last_page: Math.ceil(body.meta.total / 20),
        per_page: 20,
        total: expect.any(Number),
      });
      expect(body.data).toContainEqual({
        slug: "my-first-post",
        title: "はじめての記事",
        published_at: "2026-12-20T00:00:00Z",
      });
    });

    test("新しい順に並び、公開日時が同じなら後から作った記事が先になる", async ({ request }) => {
      const posts = await getAllPosts(request, baseUrl);

      const dates = posts.map((post) => post.published_at);
      expect(dates).toEqual([...dates].sort().reverse());

      const slugs = posts.map((post) => post.slug);
      expect(slugs.indexOf("same-time-post")).toBeGreaterThanOrEqual(0);
      expect(slugs.indexOf("sample-1")).toBe(slugs.indexOf("same-time-post") + 1);
    });

    test("最終ページより後ろは空の一覧を返す", async ({ request }) => {
      const response = await request.get(`${baseUrl}/api/v1/posts?page=100000`);
      const body = await response.json();

      expect(response.status()).toBe(200);
      expect(body.data).toEqual([]);
      expect(body.meta.current_page).toBe(100000);
    });

    for (const page of ["", "0", "-1", "01", "1.5", "1e1", "abc", "100001", "9223372036854775808"]) {
      test(`page="${page}" は 422 を返す`, async ({ request }) => {
        const response = await request.get(`${baseUrl}/api/v1/posts?page=${page}`);

        expect(response.status()).toBe(422);
        // details の文言は比べない（ADR 0007）
        expect(await response.json()).toEqual({
          error: {
            code: "validation_failed",
            message: "入力内容に誤りがあります。",
            details: { page: expect.any(Array) },
          },
        });
      });
    }

    test("詳細は Markdown の原文を返す", async ({ request }) => {
      const response = await request.get(`${baseUrl}/api/v1/posts/my-first-post`);

      expect(response.status()).toBe(200);
      expect(await response.json()).toEqual({
        data: {
          slug: "my-first-post",
          title: "はじめての記事",
          published_at: "2026-12-20T00:00:00Z",
          body: expect.stringContaining("## 構成\n\n- フロントエンド: **Next.js**"),
        },
      });
    });

    for (const [description, slug] of [
      ["存在しない記事", "not-exists"],
      ["下書き", "draft-post"],
      ["公開後に下書きへ戻した記事", "unpublished-post"],
      ["大文字の slug", "MY-FIRST-POST"],
    ]) {
      test(`${description}は同じ 404 を返す`, async ({ request }) => {
        const response = await request.get(`${baseUrl}/api/v1/posts/${slug}`);

        expect(response.status()).toBe(404);
        expect(await response.json()).toEqual(notFound);
      });
    }

    test("非公開の記事は一覧に含まれない", async ({ request }) => {
      const slugs = (await getAllPosts(request, baseUrl)).map((post) => post.slug);

      expect(slugs).not.toContain("draft-post");
      expect(slugs).not.toContain("unpublished-post");
    });

    test("存在しないパスは 404 を返す", async ({ request }) => {
      const response = await request.get(`${baseUrl}/api/unknown`);

      expect(response.status()).toBe(404);
      expect(await response.json()).toEqual(notFound);
    });

    test("GET 以外のメソッドは 405 を返す", async ({ request }) => {
      const response = await request.post(`${baseUrl}/api/v1/posts`);

      expect(response.status()).toBe(405);
      expect(response.headers()["allow"]).toBe("GET, HEAD");
      expect(await response.json()).toEqual({
        error: { code: "method_not_allowed", message: "許可されていないメソッドです。" },
      });
    });
  });
}

test("PHP と Go は、すべての公開記事について同じ内容を返す", async ({ request }) => {
  const posts = await getAllPosts(request, targets.PHP);
  expect(await getAllPosts(request, targets.Go)).toEqual(posts);

  for (const { slug } of posts) {
    const [php, go] = await Promise.all(
      [targets.PHP, targets.Go].map(async (baseUrl) => {
        const response = await request.get(`${baseUrl}/api/v1/posts/${slug}`);
        return { status: response.status(), body: await response.json() };
      }),
    );
    expect(php.status).toBe(200);
    expect(go, slug).toEqual(php);
  }
});
