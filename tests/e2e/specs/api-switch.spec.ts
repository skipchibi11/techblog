import { expect, type Page, test } from "@playwright/test";

/**
 * 記事の画面で PHP / Go の API を切り替えられることを確認する（ADR 0007）。
 * API_GO_INTERNAL_BASE_URL を設定した開発環境が対象。
 */
async function expectSource(page: Page, name: "PHP" | "Go") {
  const switcher = page.getByRole("complementary", { name: "API の切り替え" });
  await expect(switcher.getByText(/応答した API/)).toHaveText(
    new RegExp(`応答した API: ${name}（\\d+\\.\\d ミリ秒）`),
  );
  await expect(switcher.getByRole("button", { name, exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
}

test.describe("API の切り替え", () => {
  test("Go に切り替えると、画面を移動しても維持され、PHP に戻せる", async ({ page, context }) => {
    await page.goto("/articles?page=2");
    await expectSource(page, "PHP");
    const titles = await page.getByRole("heading", { level: 2 }).allTextContents();

    await page.getByRole("button", { name: "Go", exact: true }).click();
    await expectSource(page, "Go");
    await expect(page).toHaveURL(/\/articles\?page=2$/);
    expect(await page.getByRole("heading", { level: 2 }).allTextContents()).toEqual(titles);

    const cookie = (await context.cookies()).find(({ name }) => name === "api_source");
    expect(cookie).toMatchObject({ value: "go", httpOnly: true, sameSite: "Lax", path: "/" });

    await page.getByRole("link", { name: "前のページ" }).click();
    await page.getByRole("link", { name: "はじめての記事" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "はじめての記事" })).toBeVisible();
    await expectSource(page, "Go");

    await page.getByRole("button", { name: "PHP", exact: true }).click();
    await expectSource(page, "PHP");
    await page.reload();
    await expectSource(page, "PHP");
  });

  test("Cookie が不正な値なら PHP を使う", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "api_source", value: "http://backend-go:8000", url: baseURL }]);

    await page.goto("/articles");

    await expectSource(page, "PHP");
  });
});
