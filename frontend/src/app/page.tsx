import Link from "next/link";

export default function Home() {
  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Tech Blog</h1>
      <p className="text-zinc-700">
        ブログシステムの開発中です。記事一覧は今後のフェーズで実装します。
      </p>
      {/* TODO: 記事一覧（記事管理機能の実装後） */}
      <p>
        <Link href="/api-check" className="text-blue-700 underline hover:text-blue-900">
          API の接続状況を確認する
        </Link>
      </p>
    </section>
  );
}
