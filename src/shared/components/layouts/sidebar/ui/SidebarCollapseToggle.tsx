"use client";

import { PiSidebarSimpleDuotone } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

type SidebarCollapseToggleProps = {
  isCollapsed: boolean;
  onToggle: () => void;
};

export const SidebarCollapseToggle = ({ isCollapsed, onToggle }: SidebarCollapseToggleProps) => {
  return (
    <div className="border-border/50 hidden border-t px-3 py-2 md:block">
      <button
        onClick={onToggle}
        aria-label={isCollapsed ? "サイドバーを展開する" : "サイドバーを折りたたむ"}
        aria-pressed={isCollapsed}
        title={isCollapsed ? "サイドバーを展開する" : "サイドバーを折りたたむ"}
        className={cn(
          "text-muted-foreground hover:bg-muted hover:text-foreground flex min-h-[44px] w-full items-center rounded-xl py-2 text-xs font-medium transition-colors",
          isCollapsed ? "justify-center" : "gap-2 px-3",
        )}
      >
        <PiSidebarSimpleDuotone className="size-4 shrink-0" />
        {!isCollapsed && <span>サイドバーを折りたたむ</span>}
      </button>
    </div>
  );
};
