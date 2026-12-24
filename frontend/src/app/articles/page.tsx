import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ApiSourceSwitcher } from "@/components/ApiSourceSwitcher";
import { Pagination } from "@/components/Pagination";
import { PublishedDate } from "@/components/PublishedDate";
import { parsePage } from "@/lib/posts";
import { getPosts } from "@/lib/posts-api";

import { switchApiSource } from "./actions";

export const metadata: Metadata = { title: "記事一覧" };

export default function ArticlesPage({ searchParams }: PageProps<"/articles">) {
  return (
    <section className="space-y-8">
      <h1 className="text-2xl font-bold">記事一覧</h1>
      <Suspense fallback={<p className="text-zinc-600">読み込み中です…</p>}>
        <ArticleList searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function ArticleList({ searchParams }: Pick<PageProps<"/articles">, "searchParams">) {
  const page = parsePage((await searchParams).page);
  if (page === null) notFound();

  const { result, timing } = await getPosts(page);
  const switcher = <ApiSourceSwitcher timing={timing} action={switchApiSource} />;
  if (!result.ok) {
    return (
      <>
        {switcher}
        <p role="alert">記事を読み込めませんでした。時間をおいて再度お試しください。</p>
      </>
    );
  }

  const { data: posts, meta } = result;
  if (page > meta.last_page) notFound();
  if (posts.length === 0) {
    return (
      <>
        {switcher}
        <p>公開されている記事はまだありません。</p>
      </>
    );
  }

  return (
    <>
      {switcher}
      <ul className="divide-y divide-zinc-200">
        {posts.map((post) => (
          <li key={post.slug} className="py-4">
            <article className="space-y-1">
              <h2 className="text-lg font-semibold">
                <Link href={`/articles/${post.slug}`} className="hover:underline">
                  {post.title}
                </Link>
              </h2>
              <PublishedDate value={post.published_at} />
            </article>
          </li>
        ))}
      </ul>
      <Pagination currentPage={meta.current_page} lastPage={meta.last_page} />
    </>
  );
}
