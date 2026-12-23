import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { apiGet, getApiBaseUrl } from "./api";

describe("getApiBaseUrl", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("ブラウザでは NEXT_PUBLIC_API_BASE_URL を使い、末尾のスラッシュを除く", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "http://localhost:8000/");
    expect(getApiBaseUrl()).toBe("http://localhost:8000");
  });

  it("未設定の場合は例外を投げる", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "");
    expect(() => getApiBaseUrl()).toThrow();
  });
});

describe("apiGet", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "http://api.test"));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("成功時は data を返す", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ data: { status: "ok" } }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await apiGet<{ status: string }>("/api/health");

    expect(result).toEqual({ ok: true, status: 200, data: { status: "ok" } });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://api.test/api/health",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("一覧取得時は meta も返す", async () => {
    const meta = { current_page: 1 };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ data: [], meta })));

    const result = await apiGet<unknown[], { current_page: number }>("/api/v1/posts");

    expect(result).toEqual({ ok: true, status: 200, data: [], meta });
  });

  it("エラーレスポンスの code と message を返す", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          Response.json(
            { error: { code: "not_found", message: "リソースが見つかりません。" } },
            { status: 404 },
          ),
        ),
    );

    const result = await apiGet("/api/missing");

    expect(result).toEqual({
      ok: false,
      status: 404,
      code: "not_found",
      message: "リソースが見つかりません。",
    });
  });

  it("ネットワークエラーの詳細は返さない", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("connect ECONNREFUSED 10.0.0.1:8000")),
    );

    const result = await apiGet("/api/health");

    expect(result).toMatchObject({ ok: false, status: null, code: "network_error" });
    expect(JSON.stringify(result)).not.toContain("ECONNREFUSED");
  });
});
