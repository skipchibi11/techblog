import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ApiStatusBadge } from "./ApiStatusBadge";

describe("ApiStatusBadge", () => {
  it("正常時は「正常」と表示する", () => {
    render(<ApiStatusBadge status="ok" />);
    expect(screen.getByRole("status")).toHaveTextContent("正常");
    expect(screen.getByRole("status")).toHaveAttribute("data-status", "ok");
  });

  it("エラー時はメッセージを併記する", () => {
    render(<ApiStatusBadge status="error" message="API に接続できませんでした。" />);
    expect(screen.getByRole("status")).toHaveTextContent("エラー");
    expect(screen.getByText("API に接続できませんでした。")).toBeInTheDocument();
  });
});
