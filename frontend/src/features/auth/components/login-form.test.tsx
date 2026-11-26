import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { makeUser } from "@/testing/fixtures";
import { renderApp } from "@/testing/render-app";

const unauthenticated = {
  status: 401,
  body: { error: { code: "UNAUTHENTICATED", message: "ログインしてください" } },
};

describe("ログイン(P-01)", () => {
  it("未ログインで保護ページを開くとログイン画面へ送られる", async () => {
    renderApp("/events/new", { "GET /api/auth/me": unauthenticated });
    expect(await screen.findByRole("heading", { name: "ログイン" })).toBeInTheDocument();
  });

  it("ログイン後は元のページへ戻る", async () => {
    renderApp("/me", {
      "GET /api/auth/me": unauthenticated,
      "POST /api/auth/login": { status: 200, body: { data: makeUser() } },
      "GET /api/me/events": {
        status: 200,
        body: {
          data: { organizing: [], organizedPast: [], registered: [], waitlisted: [], history: [] },
        },
      },
      "GET /api/me/stats": {
        status: 200,
        body: {
          data: {
            participationCount: 0,
            presentCount: 0,
            absentCount: 0,
            unmarkedCount: 0,
            attendanceRate: null,
            byCategory: [],
          },
        },
      },
    });
    await userEvent.type(await screen.findByLabelText("メールアドレス"), "bob@example.com");
    await userEvent.type(screen.getByLabelText("パスワード"), "password123");
    await userEvent.click(screen.getByRole("button", { name: "ログイン" }));
    expect(await screen.findByRole("heading", { name: "マイページ" })).toBeInTheDocument();
  });

  it("クライアント検証のエラーを API を呼ばずに表示する", async () => {
    const { fetchMock } = renderApp("/login", { "GET /api/auth/me": unauthenticated });
    await userEvent.click(await screen.findByRole("button", { name: "ログイン" }));
    expect(await screen.findByText("有効なメールアドレスを入力してください")).toBeInTheDocument();
    expect(screen.getByText("パスワードを入力してください")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1); // 最初の /auth/me のみ
  });

  it("認証情報が違うとき、サーバーのエラーをフォーム上部に表示する", async () => {
    renderApp("/login", {
      "GET /api/auth/me": unauthenticated,
      "POST /api/auth/login": {
        status: 401,
        body: {
          error: {
            code: "INVALID_CREDENTIALS",
            message: "メールアドレスまたはパスワードが違います",
          },
        },
      },
    });
    await userEvent.type(await screen.findByLabelText("メールアドレス"), "a@example.com");
    await userEvent.type(screen.getByLabelText("パスワード"), "wrong");
    await userEvent.click(screen.getByRole("button", { name: "ログイン" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "メールアドレスまたはパスワードが違います",
    );
  });

  it("ログイン済みでログイン画面を開くとイベント一覧へ送られる", async () => {
    renderApp("/login", { "GET /api/auth/me": { status: 200, body: { data: makeUser() } } });
    expect(screen.queryByRole("button", { name: "ログイン" })).not.toBeInTheDocument();
    await screen.findByRole("heading", { name: /イベント/ });
  });
});
