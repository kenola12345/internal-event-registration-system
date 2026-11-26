import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { id, makeCategory, makeUser } from "@/testing/fixtures";
import { renderApp } from "@/testing/render-app";

const admin = { status: 200, body: { data: makeUser({ role: "ADMIN", name: "Admin" }) } };

const used = { ...makeCategory({ id: id("used"), name: "使用中カテゴリ" }), eventCount: 3 };
const unused = {
  ...makeCategory({ id: id("unused"), name: "未使用カテゴリ", sortOrder: 1 }),
  eventCount: 0,
};
const list = { status: 200, body: { data: [used, unused] } };

describe("カテゴリ管理(P-09)", () => {
  it("使用中のカテゴリには削除ボタンが出ない", async () => {
    renderApp("/admin/categories", { "GET /api/auth/me": admin, "GET /api/categories": list });
    const usedRow = (await screen.findByText("使用中カテゴリ")).closest("tr");
    const unusedRow = screen.getByText("未使用カテゴリ").closest("tr");
    expect(within(usedRow as HTMLElement).queryByRole("button", { name: "削除" })).toBeNull();
    expect(within(unusedRow as HTMLElement).getByRole("button", { name: "削除" })).toBeVisible();
  });

  it("追加で名前が重複したら名前欄の下にエラーを表示する", async () => {
    renderApp("/admin/categories", {
      "GET /api/auth/me": admin,
      "GET /api/categories": list,
      "POST /api/categories": {
        status: 409,
        body: { error: { code: "CATEGORY_NAME_TAKEN", message: "taken" } },
      },
    });
    await userEvent.click(await screen.findByRole("button", { name: "＋カテゴリ追加" }));
    await userEvent.type(screen.getByLabelText(/カテゴリ名/), "使用中カテゴリ");
    await userEvent.click(screen.getByRole("button", { name: "保存" }));
    expect(await screen.findByText("このカテゴリ名はすでに使われています")).toBeInTheDocument();
  });

  it("無効にするボタンで C3(PATCH)が呼ばれる", async () => {
    const { fetchMock } = renderApp("/admin/categories", {
      "GET /api/auth/me": admin,
      "GET /api/categories": list,
      [`PATCH /api/categories/${used.id}`]: {
        status: 200,
        body: { data: { ...used, isActive: false } },
      },
    });
    const row = (await screen.findByText("使用中カテゴリ")).closest("tr") as HTMLElement;
    await userEvent.click(within(row).getByRole("button", { name: "無効にする" }));
    await screen.findByText("カテゴリを無効にしました");
    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === "PATCH");
    expect(patch?.[1]?.body).toBe(JSON.stringify({ isActive: false }));
  });

  it("MEMBER が開くと権限エラー(P-10)を表示する", async () => {
    renderApp("/admin/categories", {
      "GET /api/auth/me": { status: 200, body: { data: makeUser() } },
    });
    expect(await screen.findByRole("heading", { name: "権限がありません" })).toBeInTheDocument();
  });
});
