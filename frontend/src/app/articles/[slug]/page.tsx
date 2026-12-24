import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ApiSourceSwitcher } from "@/components/ApiSourceSwitcher";
import { ArticleBody } from "@/components/ArticleBody";
import { PublishedDate } from "@/components/PublishedDate";
import { getPost } from "@/lib/posts-api";

import { switchApiSource } from "../actions";

type Props = PageProps<"/articles/[slug]">;

// getPost は同じリクエスト内の呼び出しを 1 回にまとめるため、本文の取得と重複しない
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { result } = await getPost((await params).slug);
  if (result.ok) return { title: result.data.title };
  return { title: result.status === 404 ? "ページが見つかりません" : "記事" };
}

export default function ArticlePage({ params }: Props) {
  return (
    <div className="space-y-10">
      <Suspense fallback={<p className="text-zinc-600">読み込み中です…</p>}>
        <Article params={params} />
      </Suspense>
      <p>
        <Link href="/articles" className="text-blue-700 underline hover:text-blue-900">
          記事一覧へ戻る
        </Link>
      </p>
    </div>
  );
}

async function Article({ params }: Pick<Props, "params">) {
  const { result, timing } = await getPost((await params).slug);
  const switcher = <ApiSourceSwitcher timing={timing} action={switchApiSource} />;

  if (!result.ok) {
    // Cache Components では応答の開始後に判定するため、HTTP ステータスは 200 のまま
    // 404 画面と noindex が返る（docs/architecture/overview.md 参照）
    if (result.status === 404) notFound();
    return (
      <>
        {switcher}
        <p role="alert">記事を読み込めませんでした。時間をおいて再度お試しください。</p>
      </>
    );
  }

  const post = result.data;
  return (
    <>
      {switcher}
      <article className="space-y-8">
        <header className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight wrap-anywhere">{post.title}</h1>
          <PublishedDate value={post.published_at} />
        </header>
        <ArticleBody markdown={post.body} />
      </article>
    </>
  );
}
