// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { switchApiSource } from "./actions";

const set = vi.hoisted(() => vi.fn());
vi.mock("next/headers", () => ({ cookies: async () => ({ set }) }));

function form(source: string) {
  const data = new FormData();
  data.set("source", source);
  return data;
}

describe("switchApiSource", () => {
  beforeEach(() => vi.stubEnv("API_GO_INTERNAL_BASE_URL", "http://go.test"));
  afterEach(() => {
    vi.unstubAllEnvs();
    set.mockReset();
  });

  it("選んだ API の名前を Cookie に保存する", async () => {
    await switchApiSource(form("go"));
    expect(set).toHaveBeenCalledExactlyOnceWith("api_source", "go", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
  });

  it("php / go 以外の値は保存しない", async () => {
    await switchApiSource(form("http://evil.test"));
    expect(set).not.toHaveBeenCalled();
  });

  it("Go の接続先が未設定なら保存しない", async () => {
    vi.stubEnv("API_GO_INTERNAL_BASE_URL", "");
    await switchApiSource(form("go"));
    expect(set).not.toHaveBeenCalled();
  });
});
