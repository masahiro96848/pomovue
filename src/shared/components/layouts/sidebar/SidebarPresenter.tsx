"use client";

import { cn } from "@shared/lib/utils";

import { SidebarBrand } from "./ui/SidebarBrand";
import { SidebarCollapseToggle } from "./ui/SidebarCollapseToggle";
import { SidebarNav } from "./ui/SidebarNav";
import { SidebarUserInfo } from "./ui/SidebarUserInfo";

type SidebarPresenterProps = {
  isMobileOpen: boolean;
  isCollapsed: boolean;
  pathname: string;
  displayName: string;
  avatarFallback: string;
  email: string;
  onMobileClose: () => void;
  onToggleCollapsed: () => void;
};

export const SidebarPresenter = ({
  isMobileOpen,
  isCollapsed,
  pathname,
  displayName,
  avatarFallback,
  email,
  onMobileClose,
  onToggleCollapsed,
}: SidebarPresenterProps) => {
  return (
    <aside
      className={cn(
        "border-border/50 flex flex-col border-l bg-white transition-all duration-200",
        "fixed inset-y-0 right-0 z-50 h-full w-60",
        isMobileOpen ? "translate-x-0" : "translate-x-full",
        "md:relative md:order-first md:h-dvh md:translate-x-0 md:border-r md:border-l-0",
        isCollapsed ? "md:w-16" : "md:w-60",
      )}
    >
      <SidebarBrand isCollapsed={isCollapsed} onMobileClose={onMobileClose} />
      <SidebarNav isCollapsed={isCollapsed} pathname={pathname} onMobileClose={onMobileClose} />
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
