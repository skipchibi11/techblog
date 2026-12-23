import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ArticleBody } from "./ArticleBody";

describe("ArticleBody", () => {
  it("見出し・表・コードを表示する", () => {
    render(<ArticleBody markdown={"## 見出し\n\n| 列 |\n|---|\n| 値 |\n\n```php\necho 1;\n```"} />);

    expect(screen.getByRole("heading", { level: 2, name: "見出し" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "値" })).toBeInTheDocument();
    expect(screen.getByText("echo 1;").closest("pre")).toBeInTheDocument();
  });

  it("本文中の # は h2 として表示する", () => {
    render(<ArticleBody markdown="# 大見出し" />);
    expect(screen.getByRole("heading", { level: 2, name: "大見出し" })).toBeInTheDocument();
  });

  it("生の HTML を要素として描画しない", () => {
    const { container } = render(
      <ArticleBody markdown={'<script>alert(1)</script>\n\n<img src="x" onerror="alert(1)">'} />,
    );
    expect(container.querySelector("script, img")).toBeNull();
  });

  it("javascript: のリンクを無効にする", () => {
    render(<ArticleBody markdown="[リンク](javascript:alert(1))" />);
    expect(screen.getByText("リンク").getAttribute("href")).not.toContain("javascript");
  });
});
