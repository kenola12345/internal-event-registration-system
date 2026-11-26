import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { id, makeEventSummary, makeUser } from "@/testing/fixtures";
import { renderApp } from "@/testing/render-app";

describe("参加履歴", () => {
  it("出席状態のバッジとフィードバックへのリンクを表示する", async () => {
    const written = makeEventSummary({ id: id("e1"), title: "勉強会 A" });
    const unwritten = makeEventSummary({ id: id("e2"), title: "勉強会 B" });
    renderApp("/me", {
      "GET /api/auth/me": { status: 200, body: { data: makeUser() } },
      "GET /api/me/stats": {
        status: 200,
        body: {
          data: {
            participationCount: 2,
            presentCount: 1,
            absentCount: 1,
            unmarkedCount: 0,
            attendanceRate: 0.5,
            byCategory: [],
          },
        },
      },
      "GET /api/me/events": {
        status: 200,
        body: {
          data: {
            organizing: [],
            organizedPast: [],
            registered: [],
            waitlisted: [makeEventSummary({ myStatus: { kind: "WAITLISTED", rank: 2 } })],
            history: [
              { ...written, attendance: "PRESENT", hasFeedback: true },
              { ...unwritten, attendance: "ABSENT", hasFeedback: false },
            ],
          },
        },
      },
    });

    expect(await screen.findByText("出席")).toBeInTheDocument();
    expect(screen.getByText("欠席")).toBeInTheDocument();
    expect(screen.getByText("キャンセル待ち 2 番目")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "フィードバックを編集する" })).toHaveAttribute(
      "href",
      `/events/${written.id}/feedback`,
    );
    expect(screen.getByRole("link", { name: "フィードバックを書く" })).toHaveAttribute(
      "href",
      `/events/${unwritten.id}/feedback`,
    );
  });

  it("履歴が空のときは空の状態を表示する", async () => {
    renderApp("/me", {
      "GET /api/auth/me": { status: 200, body: { data: makeUser() } },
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
      "GET /api/me/events": {
        status: 200,
        body: {
          data: { organizing: [], organizedPast: [], registered: [], waitlisted: [], history: [] },
        },
      },
    });
    expect(await screen.findByText("参加履歴はまだありません。")).toBeInTheDocument();
  });
});
