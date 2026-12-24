import Link from "next/link";

export default function Home() {
  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Tech Blog</h1>
      <p className="text-zinc-700">ブログシステムの開発中です。</p>
      <p>
        <Link href="/articles" className="text-blue-700 underline hover:text-blue-900">
          記事一覧を見る
        </Link>
      </p>
      <p>
        <Link href="/api-check" className="text-blue-700 underline hover:text-blue-900">
          API の接続状況を確認する
        </Link>
      </p>
    </section>
  );
}
