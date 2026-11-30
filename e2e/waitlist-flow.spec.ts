import { expect, test } from "@playwright/test";

import { jstLocal, loginAs } from "./helpers";

// 業務ルール: 定員超過はキャンセル待ちになり、キャンセルが出ると先頭が自動で繰り上がる
test("定員 1 のイベントで、キャンセル待ちの carol が bob のキャンセルで繰り上がる", async ({
  browser,
}) => {
  const title = `E2E 勉強会 ${Date.now().toString()}`;

  const alice = await loginAs(browser, "alice");
  await alice.getByRole("link", { name: /新規作成/ }).click();
  await alice.getByLabel("タイトル").fill(title);
  await alice.getByLabel("説明").fill("E2E で作成したイベントです");
  await alice.getByLabel("カテゴリ").selectOption({ index: 1 });
  await alice.getByLabel("開始日時(JST)").fill(jstLocal(3, 10));
  await alice.getByLabel("終了日時(JST)").fill(jstLocal(3, 12));
  await alice.getByLabel("定員").fill("1");
  await alice.getByRole("button", { name: /作成|保存/ }).click();
  await expect(alice.getByRole("heading", { name: title })).toBeVisible();
  const eventUrl = alice.url();

  const bob = await loginAs(browser, "bob");
  await bob.goto(eventUrl);
  await bob.getByRole("button", { name: "参加登録" }).click();
  await expect(bob.getByRole("button", { name: "キャンセル" })).toBeVisible();

  const carol = await loginAs(browser, "carol");
  await carol.goto(eventUrl);
  await carol.getByRole("button", { name: "キャンセル待ちに登録" }).click();
  await expect(carol.getByText(/番目で待機中/)).toBeVisible();

  await bob.getByRole("button", { name: "キャンセル" }).click();
  await bob.getByRole("dialog").getByRole("button").last().click();
  // carol が枠を埋めるので、bob から見ると満席(キャンセル待ち登録)に変わる
  await expect(bob.getByRole("button", { name: "キャンセル待ちに登録" })).toBeVisible();

  await carol.reload();
  await expect(carol.getByRole("button", { name: "キャンセル" })).toBeVisible();
  await expect(carol.getByText(/番目で待機中/)).toBeHidden();
});
