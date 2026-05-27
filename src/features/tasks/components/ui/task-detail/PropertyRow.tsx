"use client";

import { cn } from "@shared/lib/utils";

type Props = {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
  className?: string;
};

/**
 * Notion 風のプロパティ行。
 * [アイコン] [ラベル(固定幅)] [値/エディタ]
 */
export const PropertyRow = ({ icon, label, children, className }: Props) => {
  return (
    <div
      className={cn(
        "hover:bg-muted/40 group flex items-center gap-2 rounded-md px-1.5 py-1 transition-colors",
        className,
      )}
    >
      <div className="text-muted-foreground flex w-[120px] flex-shrink-0 items-center gap-1.5 text-xs">
        <span className="size-3.5">{icon}</span>
        <span className="font-medium">{label}</span>
      </div>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
};
