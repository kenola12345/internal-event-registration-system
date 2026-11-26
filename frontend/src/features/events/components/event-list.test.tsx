import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { id, makeCategory, makeEventSummary, makeUser } from "@/testing/fixtures";
import { renderApp } from "@/testing/render-app";

const auth = { "GET /api/auth/me": { status: 200, body: { data: makeUser() } } };
const categories = {
  "GET /api/categories": { status: 200, body: { data: [makeCategory()] } },
};

function page(items: ReturnType<typeof makeEventSummary>[], total = items.length) {
  return { status: 200, body: { data: { items, total, page: 1, limit: 20 } } };
}

function requestedUrls(fetchMock: ReturnType<typeof renderApp>["fetchMock"]) {
  return fetchMock.mock.calls.map(([url]) => url);
}

describe("EventList (P-02)", () => {
  it("カードにタイトル・カテゴリ・JST の日時・空き数・自分の状態を表示する", async () => {
    renderApp("/events", {
      ...auth,
      ...categories,
      "GET /api/events": page([
        makeEventSummary({ title: "React 勉強会", myStatus: { kind: "REGISTERED" } }),
      ]),
    });
    const card = (await screen.findByRole("heading", { name: "React 勉強会" })).closest("article");
    expect(card).not.toBeNull();
    const view = within(card as HTMLElement);
    // 2026-12-01T01:00Z は JST で 10:00
    expect(view.getByText("12月1日(火) 10:00")).toBeInTheDocument();
    expect(view.getByText("残り 7 席")).toBeInTheDocument();
    expect(view.getByText("参加登録済み")).toBeInTheDocument();
    expect(view.getByText("Alice")).toBeInTheDocument();
  });

  it("0 件のときは空の状態を表示する", async () => {
    renderApp("/events", { ...auth, ...categories, "GET /api/events": page([]) });
    expect(await screen.findByText("該当するイベントがありません")).toBeInTheDocument();
  });

  it("取得に失敗したときはエラーと再試行を表示する", async () => {
    renderApp("/events", {
      ...auth,
      ...categories,
      "GET /api/events": {
        status: 500,
        body: { error: { code: "INTERNAL_ERROR", message: "サーバーエラー" } },
      },
    });
    expect(await screen.findByText("サーバーエラー")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "再試行" })).toBeInTheDocument();
  });

  it("タグをクリックすると tag で絞り込んだ一覧を取得する", async () => {
    const { fetchMock } = renderApp("/events", {
      ...auth,
      ...categories,
      "GET /api/events": page([makeEventSummary({ tags: ["typescript"] })]),
    });
    await userEvent.click(await screen.findByRole("link", { name: "#typescript" }));
    await waitFor(() => {
      expect(requestedUrls(fetchMock).some((url) => url.includes("tag=typescript"))).toBe(true);
    });
    // 絞り込み中のタグは検索欄に選択中として出る
    expect(
      await screen.findByRole("button", { name: "タグ typescript を外す" }),
    ).toBeInTheDocument();
  });

  it("ページングで次のページを取得する", async () => {
    const items = [makeEventSummary({ id: id("e1") })];
    const { fetchMock } = renderApp("/events", {
      ...auth,
      ...categories,
      "GET /api/events": page(items, 45),
    });
    await userEvent.click(await screen.findByRole("button", { name: "次へ" }));
    await waitFor(() => {
      expect(requestedUrls(fetchMock).some((url) => url.includes("page=2"))).toBe(true);
    });
  });
});
