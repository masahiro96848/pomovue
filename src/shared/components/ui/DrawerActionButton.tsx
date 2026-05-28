"use client";

import { PiNotePencilBold, PiTrashBold } from "react-icons/pi";

type Props = {
  variant: "edit" | "delete";
  label?: string;
  onClick: () => void;
};

export const DrawerActionButton = ({ variant, label, onClick }: Props): React.ReactNode => {
  if (variant === "edit") {
    return (
      <button
        type="button"
        onClick={onClick}
        className="text-muted-foreground hover:text-foreground hover:bg-muted flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-colors"
      >
        <PiNotePencilBold className="size-4" />
        {label ?? "編集"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="text-destructive hover:bg-destructive/10 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors"
    >
      <PiTrashBold className="size-3.5" />
      {label}
    </button>
  );
};
