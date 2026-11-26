import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { makeCategory, makeUser } from "@/testing/fixtures";
import { renderApp } from "@/testing/render-app";

const emptyEvents = {
  status: 200,
  body: {
    data: { organizing: [], organizedPast: [], registered: [], waitlisted: [], history: [] },
  },
};

function stats(overrides: Record<string, unknown>) {
  return {
    status: 200,
    body: {
      data: {
        participationCount: 0,
        presentCount: 0,
        absentCount: 0,
        unmarkedCount: 0,
        attendanceRate: null,
        byCategory: [],
        ...overrides,
      },
    },
  };
}

const base = { "GET /api/auth/me": { status: 200, body: { data: makeUser() } } };

describe("マイページの統計", () => {
  it("出席率を % で、カテゴリ別を横棒で表示する", async () => {
    renderApp("/me", {
      ...base,
      "GET /api/me/events": emptyEvents,
      "GET /api/me/stats": stats({
        participationCount: 5,
        attendanceRate: 0.75,
        byCategory: [
          { category: makeCategory({ name: "勉強会" }), count: 4 },
          { category: makeCategory({ id: "cother", name: "懇親会" }), count: 1 },
        ],
      }),
    });
    expect(await screen.findByText("75%")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    const bar = screen.getByRole("meter", { name: "勉強会の参加数" });
    expect(bar).toHaveStyle({ width: "100%" });
    expect(screen.getByRole("meter", { name: "懇親会の参加数" })).toHaveStyle({ width: "25%" });
  });

  it("出席率が null のときは「-」を表示する", async () => {
    renderApp("/me", {
      ...base,
      "GET /api/me/events": emptyEvents,
      "GET /api/me/stats": stats({}),
    });
    expect(await screen.findByText("-")).toBeInTheDocument();
    expect(screen.getByText("参加したイベントはまだありません。")).toBeInTheDocument();
  });
});
