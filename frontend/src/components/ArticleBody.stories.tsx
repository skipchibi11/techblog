import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ArticleBody } from "./ArticleBody";

const meta = {
  title: "Articles/ArticleBody",
  component: ArticleBody,
  args: {
    markdown: [
      "本文です。`インラインコード` と [リンク](https://example.com)。",
      "## 見出し",
      "- 項目 1\n- 項目 2",
      "> 引用",
      "| 種類 | 技術 |\n|---|---|\n| DB | MySQL |",
      '```php\necho "hello";\n```',
    ].join("\n\n"),
  },
} satisfies Meta<typeof ArticleBody>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
