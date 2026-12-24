/**
 * API クライアント（Laravel / Go 共通）。
 *
 * API の接続先は環境変数で管理する。
 * - サーバーサイド（Server Components）: API_INTERNAL_BASE_URL（例: http://backend:8000）
 * - ブラウザ: NEXT_PUBLIC_API_BASE_URL（例: http://localhost:8000）※ビルド時に埋め込まれる
 *
 * 記事の API の PHP / Go の切り替えは posts-api.ts で行う。
 */

export type ApiSuccess<T, M = undefined> = { ok: true; status: number; data: T; meta: M };
export type ApiFailure = { ok: false; status: number | null; code: string; message: string };
export type ApiResult<T, M = undefined> = ApiSuccess<T, M> | ApiFailure;

type ErrorBody = { error?: { code?: unknown; message?: unknown } };

export function getApiBaseUrl(): string {
  const url =
    typeof window === "undefined"
      ? (process.env.API_INTERNAL_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL)
      : process.env.NEXT_PUBLIC_API_BASE_URL;

  if (!url) {
    throw new Error(
      "API の接続先が設定されていません（API_INTERNAL_BASE_URL / NEXT_PUBLIC_API_BASE_URL）",
    );
  }

  return url.replace(/\/+$/, "");
}

/** M は一覧取得時の meta（ページネーション情報）の型。meta を返さない API では省略する */
export async function apiGet<T, M = undefined>(
  path: string,
  /** baseUrl を指定すると、環境変数の接続先の代わりに使う */
  { baseUrl, ...init }: RequestInit & { baseUrl?: string } = {},
): Promise<ApiResult<T, M>> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl ?? getApiBaseUrl()}${path}`, {
      ...init,
      method: "GET",
      headers: { Accept: "application/json", ...init.headers },
    });
  } catch {
    // ネットワークエラーの詳細は画面に出さない
    return {
      ok: false,
      status: null,
      code: "network_error",
      message: "API に接続できませんでした。",
    };
  }

  const body: unknown = await response.json().catch(() => null);

  if (response.ok && body !== null && typeof body === "object" && "data" in body) {
    const { data, meta } = body as { data: T; meta: M };
    return { ok: true, status: response.status, data, meta };
  }

  const error = (body as ErrorBody | null)?.error;
  return {
    ok: false,
    status: response.status,
    code: typeof error?.code === "string" ? error.code : "unexpected_response",
    message:
      typeof error?.message === "string" ? error.message : "API から予期しない応答がありました。",
  };
}
