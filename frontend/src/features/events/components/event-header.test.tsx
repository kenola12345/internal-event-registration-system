import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ui/toast";
import { makeEventDetail } from "@/testing/fixtures";

import { EventHeader } from "./event-header";

type Event = ReturnType<typeof makeEventDetail>;

function renderHeader(event: Event, fetchImpl?: typeof fetch) {
  const fetchMock = vi.fn(
    fetchImpl ?? (() => Promise.resolve(new Response(null, { status: 204 }))),
  );
  vi.stubGlobal("fetch", fetchMock);
  const router = createMemoryRouter(
    [
      { path: "/events/:eventId", element: <EventHeader event={event} /> },
      { path: "/events", element: <h2>イベント一覧</h2> },
    ],
    { initialEntries: [`/events/${event.id}`] },
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>,
  );
  return { fetchMock };
}

describe("EventHeader", () => {
  it("permissions が無ければ編集・出席管理・削除を出さない", () => {
    renderHeader(makeEventDetail());
    expect(screen.queryByRole("link", { name: "編集" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "出席管理" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "削除" })).not.toBeInTheDocument();
  });

  it("canEdit / canManageAttendance に応じてボタンを出す", () => {
    renderHeader(makeEventDetail({ permissions: { canEdit: true, canManageAttendance: true } }));
    expect(screen.getByRole("link", { name: "編集" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "出席管理" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "削除" })).toBeInTheDocument();
  });

  it("出席管理だけの権限なら編集・削除は出さない", () => {
    renderHeader(makeEventDetail({ permissions: { canManageAttendance: true } }));
    expect(screen.getByRole("link", { name: "出席管理" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "削除" })).not.toBeInTheDocument();
  });

  it("M-03 で人数を確認してから E5 を呼び、一覧へ戻る", async () => {
    const event = makeEventDetail({
      registeredCount: 3,
      waitlistCount: 2,
      permissions: { canEdit: true },
    });
    const { fetchMock } = renderHeader(event);

    await userEvent.click(screen.getByRole("button", { name: "削除" }));
    expect(screen.getByText(/参加確定者 3 名・キャンセル待ち 2 名/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled(); // 確認前は呼ばない

    await userEvent.click(screen.getByRole("button", { name: "削除する" }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`/api/events/${event.id}`);
    expect(init.method).toBe("DELETE");
    expect(await screen.findByRole("heading", { name: "イベント一覧" })).toBeInTheDocument();
  });
});
