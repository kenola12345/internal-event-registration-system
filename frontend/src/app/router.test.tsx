import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { makeUser } from "@/testing/fixtures";
import { renderApp } from "@/testing/render-app";

const unauthenticated = {
  status: 401,
  body: { error: { code: "UNAUTHENTICATED", message: "ログインしてください" } },
};

describe("ルーティングとガード", () => {
  it("未ログインで保護ページを開くとログイン画面へ送る", async () => {
    renderApp("/events", { "GET /api/auth/me": unauthenticated });
    expect(await screen.findByRole("heading", { name: "ログイン" })).toBeInTheDocument();
  });

  it("ログイン済みの MEMBER は / から /events へ、ヘッダーに「カテゴリ管理」は出ない", async () => {
    renderApp("/", { "GET /api/auth/me": { status: 200, body: { data: makeUser() } } });
    expect(await screen.findByRole("heading", { name: "イベント一覧" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "カテゴリ管理" })).not.toBeInTheDocument();
  });

  it("MEMBER が ADMIN 専用ページを開くと権限エラー(P-10)", async () => {
    renderApp("/admin/categories", {
      "GET /api/auth/me": { status: 200, body: { data: makeUser() } },
    });
    expect(await screen.findByRole("heading", { name: "権限がありません" })).toBeInTheDocument();
  });

  it("ADMIN はカテゴリ管理を開けて、ヘッダーにも出る", async () => {
    renderApp("/admin/categories", {
      "GET /api/auth/me": { status: 200, body: { data: makeUser({ role: "ADMIN" }) } },
    });
    expect(await screen.findByRole("heading", { name: "カテゴリ管理" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "カテゴリ管理" })).toBeInTheDocument();
  });

  it("ログアウトするとログイン画面へ戻る(保護ページに留まらない)", async () => {
    renderApp("/events", {
      "GET /api/auth/me": { status: 200, body: { data: makeUser() } },
      "POST /api/auth/logout": { status: 204 },
    });
    await userEvent.click(await screen.findByRole("button", { name: "ログアウト" }));
    expect(await screen.findByRole("heading", { name: "ログイン" })).toBeInTheDocument();
  });

  it("存在しない URL は P-11", async () => {
    renderApp("/nothing", { "GET /api/auth/me": { status: 200, body: { data: makeUser() } } });
    expect(
      await screen.findByRole("heading", { name: "ページが見つかりません" }),
    ).toBeInTheDocument();
  });
});
