import { expect, test } from "@playwright/test";

// backend/database/seeders/PostSeeder.php のサンプル記事を前提とする
test.describe("記事", () => {
  test("トップページから一覧、詳細へ遷移して本文を読める", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "記事一覧を見る" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "記事一覧" })).toBeVisible();

    await page.getByRole("link", { name: "はじめての記事" }).click();

    await expect(page).toHaveURL(/\/articles\/my-first-post$/);
    await expect(page).toHaveTitle("はじめての記事 | Tech Blog");
    await expect(page.getByRole("heading", { level: 1, name: "はじめての記事" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "構成" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "MySQL" })).toBeVisible();
  });

  test("一覧をページ送りできる", async ({ page }) => {
    await page.goto("/articles");
    await page.getByRole("link", { name: "次のページ" }).click();

    await expect(page).toHaveURL(/\/articles\?page=2$/);
    await expect(page.getByRole("link", { name: "前のページ" })).toBeVisible();
  });

  for (const path of [
    "/articles/not-exists",
    "/articles/draft-post",
    "/articles?page=9999",
    "/articles?page=abc",
  ]) {
    test(`${path} は 404 画面になり、検索エンジンに登録されない`, async ({ page }) => {
      await page.goto(path);

      await expect(
        page.getByRole("heading", { level: 1, name: "ページが見つかりません" }),
      ).toBeVisible();
      await expect(page.locator('meta[name="robots"][content="noindex"]').first()).toBeAttached();
    });
  }
});
