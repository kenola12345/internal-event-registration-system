import { useState } from "react";
import { useNavigate } from "react-router";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/hooks/use-toast";
import { ApiError } from "@/lib/api-client";

import { useDeleteEvent } from "../api/event-queries";

type DeleteEventButtonProps = {
  eventId: string;
  title: string;
  registeredCount: number;
  waitlistCount: number;
};

/** M-03 イベント削除。参加確定者・待機者の人数を見せてから E5 を呼び、成功したら P-02 へ戻る */
export function DeleteEventButton({
  eventId,
  title,
  registeredCount,
  waitlistCount,
}: DeleteEventButtonProps) {
  const [open, setOpen] = useState(false);
  const deleteEvent = useDeleteEvent();
  const toast = useToast();
  const navigate = useNavigate();

  function handleConfirm() {
    deleteEvent.mutate(eventId, {
      onSuccess: () => {
        toast.show("success", "イベントを削除しました");
        void navigate("/events");
      },
      onError: (error) => {
        setOpen(false);
        toast.show("error", error instanceof ApiError ? error.message : "削除に失敗しました");
      },
    });
  }

  return (
    <>
      <Button
        variant="danger"
        onClick={() => {
          setOpen(true);
        }}
      >
        削除
      </Button>
      <ConfirmDialog
        open={open}
        title="イベントを削除しますか?"
        confirmLabel="削除する"
        danger
        pending={deleteEvent.isPending}
        onConfirm={handleConfirm}
        onCancel={() => {
          setOpen(false);
        }}
      >
        <p>「{title}」を削除します。この操作は元に戻せません。</p>
        <p className="mt-2">
          参加確定者 {registeredCount} 名・キャンセル待ち {waitlistCount} 名がいます。
        </p>
      </ConfirmDialog>
    </>
  );
}
