import { apiGet } from "./api";

export type PostSummary = {
  slug: string;
  title: string;
  /** ISO 8601（UTC） */
  published_at: string;
};

export type Post = PostSummary & {
  /** Markdown の原文 */
  body: string;
};

export type PaginationMeta = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

export function getPosts(page: number) {
  return apiGet<PostSummary[], PaginationMeta>(`/api/v1/posts?page=${page}`);
}

export function getPost(slug: string) {
  return apiGet<Post>(`/api/v1/posts/${encodeURIComponent(slug)}`);
}

/** URL の ?page= を解釈する。未指定は 1 ページ目、不正な値は null を返す */
export function parsePage(value: string | string[] | undefined): number | null {
  if (value === undefined) return 1;
  if (typeof value !== "string" || !/^[1-9]\d{0,4}$/.test(value)) return null;
  return Number(value);
}

export function articlesHref(page: number): string {
  return page === 1 ? "/articles" : `/articles?page=${page}`;
}
