"use client";

import { useState } from "react";
import { PiSignOutDuotone, PiTrashDuotone, PiWarningDuotone } from "react-icons/pi";
import { toast } from "sonner";

import { Button } from "@shared/components/ui/Button";
import { Modal } from "@shared/components/ui/Modal";

import { showErrorToast } from "@lib/api-client";

type Props = {
  onLogout: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
};

export const AccountPresenter = ({ onLogout, onDeleteAccount }: Props) => {
  const [showModal, setShowModal] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await onDeleteAccount();
      toast.success("アカウントを削除しました");
    } catch (e: unknown) {
      showErrorToast(e, "アカウントの削除に失敗しました");
      setIsDeleting(false);
      setShowModal(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* ログアウト */}
      <div className="border-border bg-card rounded-xl border">
        <div className="border-border border-b px-6 py-4">
          <h3 className="text-foreground flex items-center gap-2 text-sm font-semibold">
            <PiSignOutDuotone className="text-muted-foreground size-4" />
            ログアウト
          </h3>
          <p className="text-muted-foreground mt-0.5 text-xs">現在のセッションを終了します</p>
        </div>
        <div className="flex items-center justify-between gap-4 px-6 py-5">
          <p className="text-muted-foreground text-sm">
            ログアウトするとすべてのデータは保持されます。次回ログイン時に続きから使えます。
          </p>
          <Button
            variant="outline"
            className="shrink-0"
            isLoading={isLoggingOut}
            onClick={async () => {
              setIsLoggingOut(true);
              await onLogout();
            }}
          >
            ログアウト
          </Button>
        </div>
      </div>

      {/* アカウント削除 */}
      <div className="border-border bg-card rounded-xl border">
        <div className="border-border border-b px-6 py-4">
          <h3 className="text-destructive flex items-center gap-2 text-sm font-semibold">
            <PiTrashDuotone className="text-destructive size-4" />
            アカウント削除
          </h3>
          <p className="text-muted-foreground mt-0.5 text-xs">この操作は取り消せません</p>
        </div>
        <div className="flex flex-col gap-4 px-6 py-5">
          <div className="border-destructive/30 text-destructive flex items-start gap-2.5 rounded-lg border border-dashed px-4 py-3">
            <PiWarningDuotone className="mt-0.5 size-4 shrink-0" />
            <p className="text-xs leading-relaxed">
              アカウントを削除すると、すべてのゴール・タスク・ポモドーロ記録・振り返りデータが完全に削除されます。この操作は取り消すことができません。
            </p>
          </div>
          <div className="flex justify-end">
            <Button variant="destructive" onClick={() => setShowModal(true)}>
              アカウントを削除
            </Button>
          </div>
        </div>
      </div>

      {/* 削除確認モーダル */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="アカウントを削除しますか？"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setShowModal(false)} disabled={isDeleting}>
              キャンセル
            </Button>
            <Button variant="destructive" onClick={handleDeleteAccount} isLoading={isDeleting}>
              削除する
            </Button>
          </>
        }
      >
        <div className="border-destructive/30 text-destructive flex items-start gap-3 rounded-lg border border-dashed px-4 py-3">
          <PiWarningDuotone className="mt-0.5 size-4 shrink-0" />
          <p className="text-sm leading-relaxed">
            すべてのタスク・ゴール・振り返りデータが完全に削除されます。この操作は取り消すことができません。
          </p>
        </div>
      </Modal>
    </div>
  );
};
