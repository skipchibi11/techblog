/**
 * 記事の取得に使う API の実装（PHP / Go）の切り替え。ローカル開発・CI 専用（ADR 0007）。
 */

export const API_SOURCES = ["php", "go"] as const;
export type ApiSource = (typeof API_SOURCES)[number];

export const API_SOURCE_LABELS: Record<ApiSource, string> = { php: "PHP", go: "Go" };

/** 値には名前（php / go）だけを保存する。URL を保存すると、任意の宛先への接続（SSRF）につながる */
export const API_SOURCE_COOKIE = "api_source";

/** Go の API の接続先。未設定なら切り替え機能は無効 */
export function getGoApiBaseUrl(): string | null {
  return process.env.API_GO_INTERNAL_BASE_URL?.replace(/\/+$/, "") || null;
}

export function parseApiSource(value: unknown): ApiSource | null {
  return API_SOURCES.find((source) => source === value) ?? null;
}
