import { expect, test } from "@playwright/test";

import { loginAs } from "./helpers";

// 回帰: ログアウトしても保護ページに居続けていた(キャッシュ全消去で認証の監視が外れた)
test("ログアウトするとログイン画面へ戻る", async ({ browser }) => {
  const page = await loginAs(browser, "alice");
  await page.goto("/me");
  await expect(page).toHaveURL(/\/me$/);
  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL(/\/login/);
});

test("未ログインで保護ページを開くとログイン画面へ送られる", async ({ page }) => {
  await page.goto("/me");
  await expect(page).toHaveURL(/\/login/);
});
