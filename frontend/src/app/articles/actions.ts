"use server";

import { cookies } from "next/headers";

import { API_SOURCE_COOKIE, getGoApiBaseUrl, parseApiSource } from "@/lib/api-source";

/**
 * 記事の取得に使う API を切り替える。Cookie を変更すると、Next.js が表示中の画面を描画し直す。
 * Server Action は画面を通さずに呼び出せるため、値と、機能が有効かどうかをここでも確認する。
 */
export async function switchApiSource(formData: FormData): Promise<void> {
  const source = parseApiSource(formData.get("source"));
  if (source === null || getGoApiBaseUrl() === null) return;

  (await cookies()).set(API_SOURCE_COOKIE, source, { httpOnly: true, sameSite: "lax", path: "/" });
}
