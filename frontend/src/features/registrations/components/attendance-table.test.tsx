import type { EventRegistrations } from "@template/shared";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { id, makeEventDetail, makeUser } from "@/testing/fixtures";
import { renderApp } from "@/testing/render-app";

const eventId = id("event");
const regId = id("reg");

const listBody = (attendance: "UNMARKED" | "PRESENT"): { data: EventRegistrations } => ({
  data: {
    registrations: [
      {
        id: regId,
        user: { id: id("bob"), name: "Bob" },
        attendance,
        attendanceMarkedAt: null,
        registeredAt: "2026-11-01T00:00:00.000Z",
      },
    ],
    waitlist: [
      {
        id: id("wl"),
        user: { id: id("carol"), name: "Carol" },
        rank: 1,
        joinedAt: "2026-11-02T00:00:00.000Z",
      },
    ],
    summary: {
      present: attendance === "PRESENT" ? 1 : 0,
      absent: 0,
      unmarked: attendance === "PRESENT" ? 0 : 1,
    },
  },
});

const me = (role: "MEMBER" | "ADMIN") => ({
  status: 200,
  body: { data: makeUser({ role }) },
});
const eventReply = (canMarkAttendance: boolean) => ({
  status: 200,
  body: {
    data: makeEventDetail({ id: eventId, title: "社内勉強会", permissions: { canMarkAttendance } }),
  },
});

describe("AttendancePage", () => {
  it("disables the buttons before the event starts", async () => {
    renderApp(`/events/${eventId}/attendance`, {
      "GET /api/auth/me": me("MEMBER"),
      [`GET /api/events/${eventId}`]: eventReply(false),
      [`GET /api/events/${eventId}/registrations`]: { status: 200, body: listBody("UNMARKED") },
    });
    expect(await screen.findByText("開催開始後にマークできます")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /社内勉強会/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "出席" })).toBeDisabled();
    expect(screen.getByText("Carol")).toBeInTheDocument();
  });

  it("calls R5 and updates the summary", async () => {
    const reg = `/api/events/${eventId}/registrations`;
    const replies = [listBody("UNMARKED"), listBody("PRESENT")];
    // 再取得ごとに別の集計を返す
    const { fetchMock } = renderApp(`/events/${eventId}/attendance`, {
      "GET /api/auth/me": me("MEMBER"),
      [`GET /api/events/${eventId}`]: eventReply(true),
      [`GET ${reg}`]: { status: 200, body: replies[0] },
      [`PUT ${reg}/${regId}/attendance`]: {
        status: 200,
        body: { data: { id: regId, attendance: "PRESENT", attendanceMarkedAt: null } },
      },
    });
    expect(await screen.findByText(/出席 0 名/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "出席" }));
    expect(
      fetchMock.mock.calls.some(
        ([, init]) => init?.method === "PUT" && init.body === '{"status":"PRESENT"}',
      ),
    ).toBe(true);
  });

  it("shows 強制キャンセル only to ADMIN", async () => {
    renderApp(`/events/${eventId}/attendance`, {
      "GET /api/auth/me": me("ADMIN"),
      [`GET /api/events/${eventId}`]: eventReply(true),
      [`GET /api/events/${eventId}/registrations`]: { status: 200, body: listBody("UNMARKED") },
    });
    await userEvent.click(await screen.findByRole("button", { name: "強制キャンセル" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/期限は無視/)).toBeInTheDocument();
  });

  it("hides 強制キャンセル from non-admins", async () => {
    renderApp(`/events/${eventId}/attendance`, {
      "GET /api/auth/me": me("MEMBER"),
      [`GET /api/events/${eventId}`]: eventReply(true),
      [`GET /api/events/${eventId}/registrations`]: { status: 200, body: listBody("UNMARKED") },
    });
    await screen.findByText("Bob");
    expect(screen.queryByRole("button", { name: "強制キャンセル" })).not.toBeInTheDocument();
  });
});
