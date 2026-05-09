"use client";

import { cn } from "@shared/lib/utils";

import { SidebarBrand } from "./ui/SidebarBrand";
import { SidebarCollapseToggle } from "./ui/SidebarCollapseToggle";
import { SidebarNav } from "./ui/SidebarNav";
import { SidebarUserInfo } from "./ui/SidebarUserInfo";

type SidebarPresenterProps = {
  isCollapsed: boolean;
  pathname: string;
  displayName: string;
  avatarFallback: string;
  email: string;
  onToggleCollapsed: () => void;
};

export const SidebarPresenter = ({
  isCollapsed,
  pathname,
  displayName,
  avatarFallback,
  email,
  onToggleCollapsed,
}: SidebarPresenterProps) => {
  return (
    <aside
      className={cn(
        "border-border/50 hidden flex-col border-r bg-white transition-all duration-200 md:flex",
        isCollapsed ? "md:w-16" : "md:w-60",
      )}
    >
      <SidebarBrand isCollapsed={isCollapsed} />
      <SidebarNav isCollapsed={isCollapsed} pathname={pathname} />
      <SidebarUserInfo
        isCollapsed={isCollapsed}
        displayName={displayName}
        avatarFallback={avatarFallback}
        email={email}
      />
      <SidebarCollapseToggle isCollapsed={isCollapsed} onToggle={onToggleCollapsed} />
    </aside>
  );
};
