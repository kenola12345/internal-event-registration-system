import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import type { EventDetail } from "@template/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api-client";
import { id, makeEventDetail } from "@/testing/fixtures";

import { RegistrationButton } from "./registration-button";

const eventId = id("event");

type Reply = { status: number; body?: unknown };

/** fetch を差し替える。リクエストごとに配列の先頭から順に返す(同じキーの再取得で別の状態を返すため) */
function mockApi(api: Record<string, Reply[]>) {
  const fetchMock = vi.fn((input: string, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${new URL(input, "http://localhost").pathname}`;
    const replies = api[key];
    const reply = replies && replies.length > 1 ? replies.shift() : replies?.[0];
    if (!reply) throw new Error(`Unmocked request: ${key}`);
    return Promise.resolve(
      reply.status === 204
        ? new Response(null, { status: 204 })
        : new Response(JSON.stringify(reply.body), { status: reply.status }),
    );
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/** P-03 の代わりに、詳細を取得してボタンを描画するだけのハーネス */
function Harness() {
  const { data } = useQuery({
    queryKey: ["events", "detail", eventId],
    queryFn: () => apiFetch<EventDetail>(`/events/${eventId}`),
  });
  return data ? <RegistrationButton event={data} /> : null;
}

function renderButton() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <Harness />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

const detail = (overrides: Parameters<typeof makeEventDetail>[0]) =>
  ({ status: 200, body: { data: makeEventDetail({ id: eventId, ...overrides }) } }) satisfies Reply;

describe("RegistrationButton", () => {
  it("shows no button for the organizer", async () => {
    mockApi({ [`GET /api/events/${eventId}`]: [detail({ myStatus: { kind: "ORGANIZER" } })] });
    renderButton();
    await Promise.resolve();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows a disabled 受付終了 button when nothing is allowed", async () => {
    mockApi({ [`GET /api/events/${eventId}`]: [detail({})] });
    renderButton();
    expect(await screen.findByRole("button", { name: "受付終了" })).toBeDisabled();
  });

  it("shows 参加登録 / キャンセル待ちに登録 by permissions", async () => {
    mockApi({ [`GET /api/events/${eventId}`]: [detail({ permissions: { canRegister: true } })] });
    renderButton();
    expect(await screen.findByRole("button", { name: "参加登録" })).toBeEnabled();
  });

  it("shows キャンセル待ちに登録 when full", async () => {
    mockApi({
      [`GET /api/events/${eventId}`]: [detail({ permissions: { canJoinWaitlist: true } })],
    });
    renderButton();
    expect(await screen.findByRole("button", { name: "キャンセル待ちに登録" })).toBeEnabled();
  });

  it("shows disabled キャンセル期限切れ when registered but cannot cancel", async () => {
    mockApi({ [`GET /api/events/${eventId}`]: [detail({ myStatus: { kind: "REGISTERED" } })] });
    renderButton();
    expect(await screen.findByRole("button", { name: "キャンセル期限切れ" })).toBeDisabled();
  });

  it("shows the waitlist rank and a leave button", async () => {
    mockApi({
      [`GET /api/events/${eventId}`]: [
        detail({
          myStatus: { kind: "WAITLISTED", rank: 3 },
          permissions: { canLeaveWaitlist: true },
        }),
      ],
    });
    renderButton();
    expect(await screen.findByText("3 番目で待機中")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "待機を解除" })).toBeEnabled();
  });

  it("switches to キャンセル after R1 succeeds", async () => {
    const registered = makeEventDetail({
      id: eventId,
      myStatus: { kind: "REGISTERED" },
      permissions: { canCancel: true },
    });
    mockApi({
      [`GET /api/events/${eventId}`]: [detail({ permissions: { canRegister: true } })],
      [`POST /api/events/${eventId}/registration`]: [
        { status: 201, body: { data: { registrationId: id("reg"), event: registered } } },
      ],
    });
    renderButton();
    await userEvent.click(await screen.findByRole("button", { name: "参加登録" }));
    expect(await screen.findByRole("button", { name: "キャンセル" })).toBeInTheDocument();
  });

  it("toasts and refetches the detail on 409 EVENT_FULL", async () => {
    const fetchMock = mockApi({
      [`GET /api/events/${eventId}`]: [
        detail({ permissions: { canRegister: true } }),
        detail({ permissions: { canJoinWaitlist: true } }),
      ],
      [`POST /api/events/${eventId}/registration`]: [
        { status: 409, body: { error: { code: "EVENT_FULL", message: "満席になりました" } } },
      ],
    });
    renderButton();
    await userEvent.click(await screen.findByRole("button", { name: "参加登録" }));
    expect(await screen.findByText("満席になりました")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "キャンセル待ちに登録" })).toBeInTheDocument();
    const detailGets = fetchMock.mock.calls.filter(
      ([url, init]) => url.endsWith(`/events/${eventId}`) && !init?.method,
    );
    expect(detailGets).toHaveLength(2);
  });

  it("asks for confirmation before calling R2", async () => {
    const fetchMock = mockApi({
      [`GET /api/events/${eventId}`]: [
        detail({ myStatus: { kind: "REGISTERED" }, permissions: { canCancel: true } }),
        detail({ permissions: { canRegister: true } }),
      ],
      [`DELETE /api/events/${eventId}/registration`]: [{ status: 204 }],
    });
    renderButton();
    await userEvent.click(await screen.findByRole("button", { name: "キャンセル" }));
    expect(screen.getByText(/空きがある場合のみ/)).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "DELETE")).toBe(false);
    await userEvent.click(screen.getByRole("button", { name: "参加をキャンセルする" }));
    expect(await screen.findByRole("button", { name: "参加登録" })).toBeInTheDocument();
  });
});
