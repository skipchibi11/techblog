import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ApiSourceSwitcher } from "./ApiSourceSwitcher";

describe("ApiSourceSwitcher", () => {
  it("機能が無効なら何も表示しない", () => {
    const { container } = render(<ApiSourceSwitcher timing={null} action={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("応答した API と応答時間を表示する", () => {
    render(<ApiSourceSwitcher timing={{ source: "go", durationMs: 3.21 }} action={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Go" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "PHP" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText(/応答した API/)).toHaveTextContent("応答した API: Go（3.2 ミリ秒）");
  });

  it("押したボタンの API の名前を渡す", async () => {
    const action = vi.fn();
    render(<ApiSourceSwitcher timing={{ source: "php", durationMs: 1 }} action={action} />);

    fireEvent.click(screen.getByRole("button", { name: "Go" }));

    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    expect(action.mock.calls[0][0].get("source")).toBe("go");
  });
});
