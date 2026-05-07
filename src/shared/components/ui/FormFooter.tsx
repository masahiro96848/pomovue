"use client";

import { Button } from "@shared/components/ui/Button";

type Props = {
  isEdit: boolean;
  isSubmitting: boolean;
  onCancel: () => void;
  onSubmit: () => void;
  extraButtons?: React.ReactNode;
};

export const FormFooter = ({
  isEdit,
  isSubmitting,
  onCancel,
  onSubmit,
  extraButtons,
}: Props): React.ReactNode => {
  const submitLabel = isSubmitting
    ? isEdit
      ? "更新中..."
      : "作成中..."
    : isEdit
      ? "更新"
      : "作成";

  return (
    <>
      <Button variant="outline" onClick={onCancel} disabled={isSubmitting}>
        キャンセル
      </Button>
      {extraButtons}
      <Button type="button" onClick={onSubmit} disabled={isSubmitting}>
        {submitLabel}
      </Button>
    </>
  );
};
