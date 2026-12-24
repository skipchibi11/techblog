import { cookies } from "next/headers";
import { cache } from "react";

import { apiGet, type ApiResult } from "./api";
import { API_SOURCE_COOKIE, type ApiSource, getGoApiBaseUrl, parseApiSource } from "./api-source";
import type { PaginationMeta, Post, PostSummary } from "./posts";

/** どの API が何ミリ秒で応答したか */
export type ApiTiming = { source: ApiSource; durationMs: number };

type PostsApiResponse<T, M = undefined> = {
  result: ApiResult<T, M>;
  /** 切り替え機能が無効な環境（本番など）では null */
  timing: ApiTiming | null;
};

/** 記事の API を呼び出す。接続先は Cookie で選ばれた実装にする（サーバー側専用） */
async function postsApiGet<T, M = undefined>(path: string): Promise<PostsApiResponse<T, M>> {
  const cookie = (await cookies()).get(API_SOURCE_COOKIE)?.value;
  const goBaseUrl = getGoApiBaseUrl();
  if (goBaseUrl === null) return { result: await apiGet<T, M>(path), timing: null };

  const source = parseApiSource(cookie) ?? "php";
  const start = performance.now();
  const result = await apiGet<T, M>(path, { baseUrl: source === "go" ? goBaseUrl : undefined });
  return { result, timing: { source, durationMs: performance.now() - start } };
}

export function getPosts(page: number) {
  return postsApiGet<PostSummary[], PaginationMeta>(`/api/v1/posts?page=${page}`);
}

// generateMetadata と本文の両方から呼ばれるため、同じリクエスト内の呼び出しと計測を 1 回にまとめる
export const getPost = cache((slug: string) =>
  postsApiGet<Post>(`/api/v1/posts/${encodeURIComponent(slug)}`),
);
