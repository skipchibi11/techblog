import Link from "next/link";

const navItems = [
  { href: "/", label: "ホーム" },
  { href: "/articles", label: "記事" },
  { href: "/api-check", label: "API接続確認" },
] as const;

export function SiteHeader() {
  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-lg font-bold text-zinc-900">
          Tech Blog
        </Link>
        <nav aria-label="グローバルナビゲーション">
          <ul className="flex gap-6 text-sm text-zinc-700">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-zinc-950 hover:underline">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
