import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDialog } from "./confirm-dialog";
import { Modal } from "./modal";
import { Pagination } from "./pagination";

describe("Modal", () => {
  it("Esc で閉じる", async () => {
    const onClose = vi.fn();
    render(
      <Modal open title="テスト" onClose={onClose}>
        本文
      </Modal>,
    );
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("閉じているときは何も描画しない", () => {
    render(
      <Modal open={false} title="テスト" onClose={() => undefined}>
        本文
      </Modal>,
    );
    expect(screen.queryByText("本文")).not.toBeInTheDocument();
  });
});

describe("ConfirmDialog", () => {
  it("確定とキャンセルをそれぞれ呼ぶ", async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="削除"
        confirmLabel="削除する"
        onConfirm={onConfirm}
        onCancel={onCancel}
      >
        本当に削除しますか?
      </ConfirmDialog>,
    );
    await userEvent.click(screen.getByRole("button", { name: "削除する" }));
    await userEvent.click(screen.getByRole("button", { name: "キャンセル" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("送信中はボタンが無効になる(二重送信の防止)", () => {
    render(
      <ConfirmDialog
        open
        pending
        title="削除"
        confirmLabel="削除する"
        onConfirm={() => undefined}
        onCancel={() => undefined}
      >
        本文
      </ConfirmDialog>,
    );
    expect(screen.getByRole("button", { name: "削除する" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "キャンセル" })).toBeDisabled();
  });
});

describe("Pagination", () => {
  it("先頭では「前へ」、末尾では「次へ」が無効", () => {
    const { rerender } = render(
      <Pagination page={1} limit={20} total={45} onPageChange={() => undefined} />,
    );
    expect(screen.getByRole("button", { name: "前へ" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "次へ" })).toBeEnabled();
    rerender(<Pagination page={3} limit={20} total={45} onPageChange={() => undefined} />);
    expect(screen.getByRole("button", { name: "次へ" })).toBeDisabled();
    expect(screen.getByText("全 45 件中 41–45 件")).toBeInTheDocument();
  });

  it("1 ページに収まるときは出さない", () => {
    render(<Pagination page={1} limit={20} total={5} onPageChange={() => undefined} />);
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("押した方向のページ番号で通知する", async () => {
    const onPageChange = vi.fn();
    render(<Pagination page={2} limit={20} total={60} onPageChange={onPageChange} />);
    await userEvent.click(screen.getByRole("button", { name: "次へ" }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });
});
