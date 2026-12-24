// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getPost, getPosts } from "./posts-api";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "api_source" && cookie.value !== undefined
        ? { name, value: cookie.value }
        : undefined,
  }),
}));

describe("記事の API の接続先", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubEnv("API_INTERNAL_BASE_URL", "http://php.test");
    vi.stubEnv("API_GO_INTERNAL_BASE_URL", "http://go.test/");
    fetchMock.mockReset().mockImplementation(async () => Response.json({ data: [] }));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    cookie.value = undefined;
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each([
    [undefined, "php", "http://php.test"],
    ["php", "php", "http://php.test"],
    ["go", "go", "http://go.test"],
    ["http://evil.test", "php", "http://php.test"],
  ])("Cookie が %j なら %s を使う", async (value, source, baseUrl) => {
    cookie.value = value;

    const { timing } = await getPosts(2);

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([`${baseUrl}/api/v1/posts?page=2`]);
    expect(timing).toEqual({ source, durationMs: expect.any(Number) });
  });

  it("Go の接続先が未設定なら、Cookie が go でも PHP を使い、計測結果を返さない", async () => {
    vi.stubEnv("API_GO_INTERNAL_BASE_URL", "");
    cookie.value = "go";

    const { timing } = await getPost("my-post");

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "http://php.test/api/v1/posts/my-post",
    ]);
    expect(timing).toBeNull();
  });

  it("Go に接続できなくても PHP に切り替えず、エラーを返す", async () => {
    cookie.value = "go";
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    const { result, timing } = await getPosts(1);

    expect(result).toMatchObject({ ok: false, code: "network_error" });
    expect(timing?.source).toBe("go");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
