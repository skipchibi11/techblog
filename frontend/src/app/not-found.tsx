import Link from "next/link";

export default function NotFound() {
  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-bold">ページが見つかりません</h1>
      <p className="text-zinc-700">URL が間違っているか、ページが削除された可能性があります。</p>
      <p>
        <Link href="/articles" className="text-blue-700 underline hover:text-blue-900">
          記事一覧を見る
        </Link>
      </p>
    </section>
  );
}
