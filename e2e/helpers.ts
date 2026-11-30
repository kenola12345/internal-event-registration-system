import { type Browser, expect, type Page } from "@playwright/test";

/** シード(backend/prisma/seed.ts)の共通パスワード */
const SEED_PASSWORD = "password123";

/** 別のコンテキストで開くので、ユーザーごとに Cookie が混ざらない */
export async function loginAs(browser: Browser, name: string): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/login");
  await page.getByLabel(/メール/).fill(`${name}@example.com`);
  await page.getByLabel(/パスワード/).fill(SEED_PASSWORD);
  await page.getByRole("button", { name: "ログイン" }).click();
  await expect(page).toHaveURL(/\/events$/);
  return page;
}

/** datetime-local 用の JST 文字列(`days` 日後の `hour` 時) */
export function jstLocal(days: number, hour: number): string {
  const t = new Date(Date.now() + days * 86_400_000 + 9 * 3_600_000);
  t.setUTCHours(hour, 0, 0, 0);
  return t.toISOString().slice(0, 16);
}
