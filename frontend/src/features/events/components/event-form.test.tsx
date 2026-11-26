import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { id, makeCategory, makeUser } from "@/testing/fixtures";
import { renderApp } from "@/testing/render-app";

import { EventForm } from "./event-form";

const category = makeCategory();

function renderForm(props: Partial<Parameters<typeof EventForm>[0]> = {}) {
  const onSubmit = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <EventForm
        categories={[category]}
        submitLabel="作成する"
        pending={false}
        onSubmit={onSubmit}
        onCancel={() => undefined}
        {...props}
      />
    </QueryClientProvider>,
  );
  return { onSubmit };
}

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(new RegExp(label)), { target: { value } });
}

function fillRequired() {
  fill("タイトル", "新年会");
  fill("説明", "みんなで集まります");
  fill("カテゴリ", category.id);
  fill("開始日時", "2099-01-01T10:00");
  fill("終了日時", "2099-01-01T12:00");
  fill("定員", "20");
}

describe("EventForm", () => {
  it("終了が開始以前ならクライアントで検証して送信しない", async () => {
    const { onSubmit } = renderForm();
    fillRequired();
    fill("終了日時", "2099-01-01T10:00");
    await userEvent.click(screen.getByRole("button", { name: "作成する" }));
    expect(await screen.findByText("終了日時は開始日時より後にしてください")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("必須の欄が空ならメッセージを出す", async () => {
    const { onSubmit } = renderForm();
    await userEvent.click(screen.getByRole("button", { name: "作成する" }));
    expect(await screen.findByText("タイトルを入力してください")).toBeInTheDocument();
    expect(screen.getByText("開始日時を入力してください")).toBeInTheDocument();
    expect(screen.getByText("カテゴリを選択してください")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("開始が過去ならメッセージを出す", async () => {
    renderForm();
    fillRequired();
    fill("開始日時", "2000-01-01T10:00");
    fill("終了日時", "2000-01-01T12:00");
    await userEvent.click(screen.getByRole("button", { name: "作成する" }));
    expect(await screen.findByText("開始日時は現在より後にしてください")).toBeInTheDocument();
  });

  it("JST で入力した日時を UTC に変換して渡す", async () => {
    const { onSubmit } = renderForm();
    fillRequired();
    fill("登録締切", "2098-12-31T18:30");
    await userEvent.click(screen.getByRole("button", { name: "作成する" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "新年会",
        capacity: 20,
        categoryId: category.id,
        startsAt: "2099-01-01T01:00:00.000Z",
        endsAt: "2099-01-01T03:00:00.000Z",
        registrationDeadline: "2098-12-31T09:30:00.000Z",
        cancelDeadline: null,
        location: null,
      }),
    );
  });

  it("サーバーの details を該当欄の下に表示する", () => {
    renderForm({
      serverErrors: { startsAt: "開始日時は現在より後にしてください" },
      formError: "入力内容を確認してください",
    });
    expect(screen.getByText("開始日時は現在より後にしてください")).toBeInTheDocument();
    expect(screen.getByText("入力内容を確認してください")).toBeInTheDocument();
  });

  it("scheduleLocked では日時・定員・締切・期限が読み取り専用になる", () => {
    renderForm({ scheduleLocked: true });
    for (const label of ["開始日時", "終了日時", "定員", "登録締切", "キャンセル期限"]) {
      expect(screen.getByLabelText(new RegExp(label))).toBeDisabled();
    }
    expect(screen.getByLabelText("タイトル")).toBeEnabled();
  });
});

describe("P-04 イベント作成ページ", () => {
  it("400 の details を各欄に表示する", async () => {
    renderApp("/events/new", {
      "GET /api/auth/me": { status: 200, body: { data: makeUser() } },
      "GET /api/categories": { status: 200, body: { data: [{ ...category, id: id("category") }] } },
      "POST /api/events": {
        status: 400,
        body: {
          error: {
            code: "VALIDATION_ERROR",
            message: "入力内容を確認してください",
            details: [{ field: "title", message: "同名のイベントが既にあります" }],
          },
        },
      },
    });
    await screen.findByLabelText("タイトル");
    fillRequired();
    await userEvent.click(screen.getByRole("button", { name: "作成する" }));
    expect(await screen.findByText("同名のイベントが既にあります")).toBeInTheDocument();
  });
});
