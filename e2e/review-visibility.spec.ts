import { expect, test } from "@playwright/test";

import { loginAs } from "./helpers";

// シードの開催済みイベント(レビュー: 公開 2 件 + 非公開 1 件)
const EVENT_TITLE = "TypeScript 型パズル勉強会";
const VISIBLE_COMMENT = "とても分かりやすかったです";

// 業務ルール: 管理者だけがレビューを非公開にでき、非公開は一般メンバーに見えない
test("管理者がレビューを非公開にすると bob からは見えなくなり、再公開で戻る", async ({
  browser,
}) => {
  const admin = await loginAs(browser, "admin");
  const bob = await loginAs(browser, "bob");

  // 開催済みイベントは既定の一覧に出ないので「過去を含める」を入れる
  await admin.getByLabel(/過去/).click();
  await admin.getByRole("link", { name: EVENT_TITLE }).first().click();
  const review = admin.getByRole("listitem").filter({ hasText: VISIBLE_COMMENT });
  await review.getByRole("button", { name: "非公開にする" }).click();
  await expect(review.getByText("非公開", { exact: true })).toBeVisible();

  try {
    // bob 本人の投稿でも非公開なら「あなたの投稿」として残るため、erin の投稿で確認する
    const other = "もう少し演習の時間が欲しかった";
    const adminOther = admin.getByRole("listitem").filter({ hasText: other });
    await adminOther.getByRole("button", { name: "非公開にする" }).click();
    await expect(adminOther.getByText("非公開", { exact: true })).toBeVisible();

    await bob.getByLabel(/過去/).click();
    await bob.getByRole("link", { name: EVENT_TITLE }).first().click();
    await expect(bob.getByText(other)).toBeHidden();

    await adminOther.getByRole("button", { name: "再公開する" }).click();
    await expect(adminOther.getByRole("button", { name: "非公開にする" })).toBeVisible();
    await bob.reload();
    await expect(bob.getByText(other)).toBeVisible();
  } finally {
    // 他のテストに影響しないようシードの状態へ戻す
    await review.getByRole("button", { name: "再公開する" }).click();
    await expect(review.getByRole("button", { name: "非公開にする" })).toBeVisible();
  }
});
