import { expect, test } from "@playwright/test";

test.describe("トップページ", () => {
  test("トップページが表示される", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveTitle(/Tech Blog/);
    await expect(page.getByRole("heading", { level: 1, name: "Tech Blog" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "グローバルナビゲーション" })).toBeVisible();
  });

  test("API接続確認ページへ遷移し、API と DB の接続を確認できる", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "API の接続状況を確認する" }).click();

    await expect(page.getByRole("heading", { level: 1, name: "API接続確認" })).toBeVisible();

    // サーバーサイド（Next.js → Laravel → MySQL）
    await expect(page.getByTestId("server-health").getByRole("status")).toHaveText("正常");
    await expect(page.getByTestId("server-db").getByRole("status")).toHaveText("正常");

    // ブラウザ → Laravel（CORS）
    await page.getByRole("button", { name: "ブラウザから確認" }).click();
    await expect(page.getByTestId("client-health").getByRole("status")).toHaveText("正常");
  });
});
