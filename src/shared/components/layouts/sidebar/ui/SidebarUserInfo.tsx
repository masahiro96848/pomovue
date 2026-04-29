"use client";

import { cn } from "@shared/lib/utils";

type SidebarUserInfoProps = {
  isCollapsed: boolean;
  displayName: string;
  avatarFallback: string;
  email: string;
};

export const SidebarUserInfo = ({
  isCollapsed,
  displayName,
  avatarFallback,
  email,
}: SidebarUserInfoProps) => {
  return (
    <div className="border-border/50 border-t px-3 py-3">
      {isCollapsed && (
        <div className="hidden items-center justify-center md:flex">
          <div className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-amber-500 text-xs font-bold text-white shadow-md shadow-orange-300/30">
            {avatarFallback}
          </div>
        </div>
      )}
      <div
        className={cn(
          "bg-muted/40 flex items-center gap-3 rounded-xl px-3 py-2.5",
          isCollapsed && "md:hidden",
        )}
      >
        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-amber-500 text-xs font-bold text-white shadow-md ring-2 shadow-orange-300/30 ring-white/80">
          {avatarFallback}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold">{displayName}</span>
          <span className="text-muted-foreground truncate text-xs">{email}</span>
        </div>
      </div>
    </div>
  );
};
