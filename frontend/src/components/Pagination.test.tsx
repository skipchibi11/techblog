import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Pagination } from "./Pagination";

describe("Pagination", () => {
  it("1 ページしかない場合は表示しない", () => {
    const { container } = render(<Pagination currentPage={1} lastPage={1} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("最初のページでは「次のページ」のみ表示する", () => {
    render(<Pagination currentPage={1} lastPage={3} />);
    expect(screen.queryByRole("link", { name: "前のページ" })).toBeNull();
    expect(screen.getByRole("link", { name: "次のページ" })).toHaveAttribute(
      "href",
      "/articles?page=2",
    );
  });

  it("最後のページでは「前のページ」のみ表示する", () => {
    render(<Pagination currentPage={2} lastPage={2} />);
    expect(screen.getByRole("link", { name: "前のページ" })).toHaveAttribute("href", "/articles");
    expect(screen.queryByRole("link", { name: "次のページ" })).toBeNull();
  });
});
