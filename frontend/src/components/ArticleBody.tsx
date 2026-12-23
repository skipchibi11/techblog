import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Props = {
  markdown: string;
};

/**
 * 記事本文（Markdown）を表示する。
 * react-markdown は既定で生の HTML を解釈せず、javascript: などの危険な URL も除去する。
 * この安全性を保つため、rehype-raw は追加しない。
 */
export function ArticleBody({ markdown }: Props) {
  return (
    <div className="article-body">
      {/* h1 は記事タイトルに使うため、本文中の # は h2 として表示する */}
      <Markdown remarkPlugins={[remarkGfm]} components={{ h1: "h2" }}>
        {markdown}
      </Markdown>
    </div>
  );
}
