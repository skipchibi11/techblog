import Link from "next/link";

import { articlesHref } from "@/lib/posts";

type Props = {
  currentPage: number;
  lastPage: number;
};

const linkClass = "text-blue-700 underline hover:text-blue-900";

export function Pagination({ currentPage, lastPage }: Props) {
  if (lastPage <= 1) return null;

  return (
    <nav aria-label="ページ送り" className="flex items-center justify-center gap-6 text-sm">
      {currentPage > 1 && (
        <Link href={articlesHref(currentPage - 1)} rel="prev" className={linkClass}>
          前のページ
        </Link>
      )}
      <span>
        {currentPage} / {lastPage} ページ
      </span>
      {currentPage < lastPage && (
        <Link href={articlesHref(currentPage + 1)} rel="next" className={linkClass}>
          次のページ
        </Link>
      )}
    </nav>
  );
}
