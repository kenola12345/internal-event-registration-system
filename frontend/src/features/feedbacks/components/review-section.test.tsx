import { QueryClientProvider } from "@tanstack/react-query";
import type { Feedback, FeedbackList } from "@template/shared";
import { screen } from "@testing-library/react";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ui/toast";
import { createQueryClient } from "@/lib/query-client";
import { id } from "@/testing/fixtures";

import { ReviewSection } from "./review-section";

const eventId = id("event");

function makeFeedback(overrides: Partial<Feedback> = {}): Feedback {
  return {
    id: id("fb1"),
    rating: 4,
    comment: "とても良かったです",
    isAnonymous: false,
    author: { id: id("u1"), name: "Carol" },
    isHidden: false,
    isMine: false,
    createdAt: "2026-12-02T00:00:00.000Z",
    updatedAt: "2026-12-02T00:00:00.000Z",
    ...overrides,
  };
}

function makeList(items: Feedback[], average: number | null): FeedbackList {
  return {
    items,
    total: items.length,
    page: 1,
    limit: 10,
    rating: { average, count: items.length },
    myFeedback: null,
  };
}

/** ReviewSection 単体を描画する(P-03 はまだ別 Phase のため、部品として検証する) */
function renderSection(
  list: FeedbackList,
  isAdmin: boolean,
  patch?: (path: string, init?: RequestInit) => Response | undefined,
) {
  const fetchMock = vi.fn((input: string, init?: RequestInit) => {
    const custom = patch?.(input, init);
    if (custom) return Promise.resolve(custom);
    return Promise.resolve(new Response(JSON.stringify({ data: list }), { status: 200 }));
  });
  vi.stubGlobal("fetch", fetchMock);
  const queryClient = createQueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter>
          <ReviewSection
            eventId={eventId}
            isAdmin={isAdmin}
            canPostFeedback={false}
            canEditFeedback={false}
          />
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
  return { fetchMock };
}

describe("ReviewSection", () => {
  it("平均評価(小数第 1 位)と件数、匿名の表示", async () => {
    renderSection(
      makeList(
        [
          makeFeedback({ rating: 5 }),
          makeFeedback({ id: id("fb2"), rating: 4, isAnonymous: true, author: null }),
        ],
        4.5,
      ),
      false,
    );
    expect(await screen.findByText("4.5")).toBeInTheDocument();
    expect(screen.getByText("(2 件)")).toBeInTheDocument();
    expect(screen.getByText(/Carol/)).toBeInTheDocument();
    expect(screen.getByText(/匿名/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "非公開にする" })).not.toBeInTheDocument();
  });

  it("0 件は「まだ評価はありません」", async () => {
    renderSection(makeList([], null), false);
    expect(await screen.findByText("まだ評価はありません")).toBeInTheDocument();
    expect(screen.getByText("レビューはまだありません")).toBeInTheDocument();
  });

  it("ADMIN は非公開化トグルで F4 が呼ばれる", async () => {
    const hidden = makeFeedback({ isHidden: true });
    const { fetchMock } = renderSection(
      makeList([makeFeedback(), hidden], 4),
      true,
      (url, init) => {
        if (init?.method === "PATCH" && url.includes("/feedbacks/")) {
          return new Response(JSON.stringify({ data: makeFeedback({ isHidden: true }) }), {
            status: 200,
          });
        }
        return undefined;
      },
    );
    expect(await screen.findByText("非公開")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "非公開にする" }));
    const call = fetchMock.mock.calls.find(([, init]) => init?.method === "PATCH");
    expect(call?.[0]).toBe(`/api/feedbacks/${id("fb1")}/visibility`);
    expect(JSON.parse(call?.[1]?.body as string)).toEqual({ isHidden: true });
    expect(screen.getByRole("button", { name: "再公開する" })).toBeInTheDocument();
  });
});
