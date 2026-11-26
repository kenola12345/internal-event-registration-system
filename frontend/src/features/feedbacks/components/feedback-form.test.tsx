import type { Feedback, FeedbackList } from "@template/shared";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { id, makeEventDetail } from "@/testing/fixtures";
import { renderApp } from "@/testing/render-app";

const eventId = id("event");
const me = {
  status: 200,
  body: {
    data: {
      id: id("user"),
      email: "b@example.com",
      name: "Bob",
      role: "MEMBER",
      createdAt: "2026-11-01T00:00:00.000Z",
    },
  },
};

function feedback(overrides: Partial<Feedback> = {}): Feedback {
  return {
    id: id("fb"),
    rating: 3,
    comment: "普通でした",
    isAnonymous: false,
    author: null,
    isHidden: false,
    isMine: true,
    createdAt: "2026-12-02T00:00:00.000Z",
    updatedAt: "2026-12-02T00:00:00.000Z",
    ...overrides,
  };
}

function list(myFeedback: Feedback | null): { status: number; body: { data: FeedbackList } } {
  return {
    status: 200,
    body: {
      data: {
        items: [],
        total: 0,
        page: 1,
        limit: 10,
        rating: { average: null, count: 0 },
        myFeedback,
      },
    },
  };
}

const eventReply = (permissions: Parameters<typeof makeEventDetail>[0] = {}) => ({
  status: 200,
  body: { data: makeEventDetail({ id: eventId, ...permissions }) },
});

describe("FeedbackForm (P-07)", () => {
  it("コメント未入力・星未選択ならクライアント検証で止まり API を呼ばない", async () => {
    const { fetchMock } = renderApp(`/events/${eventId}/feedback`, {
      "GET /api/auth/me": me,
      [`GET /api/events/${eventId}`]: eventReply({ permissions: { canPostFeedback: true } }),
      [`GET /api/events/${eventId}/feedbacks`]: list(null),
    });
    await userEvent.click(await screen.findByRole("button", { name: "投稿する" }));
    expect(await screen.findByText("コメントを入力してください")).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);
  });

  it("残り文字数を表示し、F2 成功で P-03 へ戻る", async () => {
    const { fetchMock } = renderApp(`/events/${eventId}/feedback`, {
      "GET /api/auth/me": me,
      [`GET /api/events/${eventId}`]: eventReply({ permissions: { canPostFeedback: true } }),
      [`GET /api/events/${eventId}/feedbacks`]: list(null),
      [`POST /api/events/${eventId}/feedback`]: { status: 201, body: { data: feedback() } },
    });
    await userEvent.click(await screen.findByLabelText("4 点"));
    await userEvent.type(screen.getByLabelText("コメント"), "良い");
    expect(screen.getByText("残り 198 文字")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "投稿する" }));
    expect(await screen.findByRole("heading", { name: "イベント詳細" })).toBeInTheDocument();
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === "POST");
    expect(JSON.parse(post?.[1]?.body as string)).toEqual({
      rating: 4,
      comment: "良い",
      isAnonymous: false,
    });
  });

  it("投稿済みなら編集モードで F3 を呼び、非公開の注意を表示する", async () => {
    const { fetchMock } = renderApp(`/events/${eventId}/feedback`, {
      "GET /api/auth/me": me,
      [`GET /api/events/${eventId}`]: eventReply({ permissions: { canEditFeedback: true } }),
      [`GET /api/events/${eventId}/feedbacks`]: list(feedback({ isHidden: true })),
      [`PATCH /api/events/${eventId}/feedback`]: {
        status: 200,
        body: { data: feedback({ rating: 5 }) },
      },
    });
    expect(await screen.findByText(/非公開になっています/)).toBeInTheDocument();
    expect(screen.getByLabelText("コメント")).toHaveValue("普通でした");
    await userEvent.click(screen.getByLabelText("5 点"));
    await userEvent.click(screen.getByRole("button", { name: "更新する" }));
    expect(await screen.findByRole("heading", { name: "イベント詳細" })).toBeInTheDocument();
    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === "PATCH");
    expect(JSON.parse(patch?.[1]?.body as string)).toMatchObject({
      rating: 5,
      comment: "普通でした",
    });
  });

  it("権限がなければ P-03 に戻して理由を表示する", async () => {
    renderApp(`/events/${eventId}/feedback`, {
      "GET /api/auth/me": me,
      [`GET /api/events/${eventId}`]: eventReply(),
      [`GET /api/events/${eventId}/feedbacks`]: list(null),
    });
    expect(await screen.findByRole("heading", { name: "イベント詳細" })).toBeInTheDocument();
    expect(await screen.findByText(/投稿できません/)).toBeInTheDocument();
  });
});
