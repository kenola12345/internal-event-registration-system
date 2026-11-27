import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { id, makeEventDetail, makeUser } from "@/testing/fixtures";
import { renderApp } from "@/testing/render-app";

const eventId = id("event");
const me = { "GET /api/auth/me": { status: 200, body: { data: makeUser() } } };
const noReviews = {
  [`GET /api/events/${eventId}/feedbacks`]: {
    status: 200,
    body: {
      data: {
        items: [],
        total: 0,
        page: 1,
        limit: 10,
        rating: { average: null, count: 0 },
        myFeedback: null,
      },
    },
  },
};

function detail(status: object, permissions: object) {
  return {
    [`GET /api/events/${eventId}`]: {
      status: 200,
      body: { data: makeEventDetail({ id: eventId, ...status, permissions }) },
    },
  };
}

describe("P-03 イベント詳細", () => {
  it("参加できるイベントには「参加登録」ボタンが出て、編集ボタンは出ない", async () => {
    renderApp(`/events/${eventId}`, {
      ...me,
      ...noReviews,
      ...detail({}, { canRegister: true }),
    });
    expect(await screen.findByRole("button", { name: "参加登録" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "編集" })).not.toBeInTheDocument();
  });

  it("満席なら「キャンセル待ちに登録」が出る", async () => {
    renderApp(`/events/${eventId}`, {
      ...me,
      ...noReviews,
      ...detail({ remainingSeats: 0, registeredCount: 10 }, { canJoinWaitlist: true }),
    });
    expect(await screen.findByRole("button", { name: "キャンセル待ちに登録" })).toBeInTheDocument();
  });

  it("参加登録済みならキャンセル確認(M-01)を経て R2 が呼ばれる", async () => {
    const { fetchMock } = renderApp(`/events/${eventId}`, {
      ...me,
      ...noReviews,
      ...detail({ myStatus: { kind: "REGISTERED" } }, { canCancel: true }),
      [`DELETE /api/events/${eventId}/registration`]: { status: 204 },
    });
    await userEvent.click(await screen.findByRole("button", { name: "キャンセル" }));
    await userEvent.click(await screen.findByRole("button", { name: /キャンセルする|確定/ }));
    expect(
      fetchMock.mock.calls.some(
        ([url, init]) =>
          url.endsWith(`/events/${eventId}/registration`) && init?.method === "DELETE",
      ),
    ).toBe(true);
  });

  it("主催者(canEdit)には編集・出席管理・削除が出る", async () => {
    renderApp(`/events/${eventId}`, {
      ...me,
      ...noReviews,
      ...detail({ myStatus: { kind: "ORGANIZER" } }, { canEdit: true, canManageAttendance: true }),
    });
    expect(await screen.findByRole("link", { name: "編集" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "出席管理" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "削除" })).toBeInTheDocument();
  });

  it("存在しないイベントは P-11", async () => {
    renderApp(`/events/${eventId}`, {
      ...me,
      [`GET /api/events/${eventId}`]: {
        status: 404,
        body: { error: { code: "NOT_FOUND", message: "見つかりません" } },
      },
    });
    expect(
      await screen.findByRole("heading", { name: "ページが見つかりません" }),
    ).toBeInTheDocument();
  });
});
