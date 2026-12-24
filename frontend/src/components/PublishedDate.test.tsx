import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { PublishedDate } from "./PublishedDate";

it("UTC の日時を JST の日付で表示する", () => {
  render(<PublishedDate value="2026-01-31T15:00:00Z" />);
  expect(screen.getByText("2026年2月1日")).toHaveAttribute("datetime", "2026-01-31T15:00:00Z");
});
