"use client";

import { useDroppable } from "@dnd-kit/core";

type Props = {
  id: string;
  children?: React.ReactNode;
};

export function CalendarDropZone({ id, children }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`absolute right-0 left-0 transition-colors ${isOver ? "bg-primary/10" : ""}`}
      style={{ height: "30px" }}
    >
      {children}
    </div>
  );
}
