"use client";

import { cn } from "@shared/lib/utils";

import type { FeatureKey } from "@constants/feature-gate";
import type { NavItem } from "@constants/navigation";

import { SidebarBrand } from "./ui/SidebarBrand";
import { SidebarCollapseToggle } from "./ui/SidebarCollapseToggle";
import { SidebarGateTooltip } from "./ui/SidebarGateTooltip";
import { SidebarNav } from "./ui/SidebarNav";
import { SidebarUserInfo } from "./ui/SidebarUserInfo";

export type TooltipState = {
  href: string;
  gatedBy: FeatureKey;
  top: number;
  left: number;
  position: "right" | "bottom";
} | null;

type SidebarPresenterProps = {
  isMobileOpen: boolean;
  isCollapsed: boolean;
  pathname: string;
  tooltip: TooltipState;
  displayName: string;
  avatarFallback: string;
  email: string;
  isItemLocked: (item: NavItem) => boolean;
  remainingFor: (key: FeatureKey) => string[];
  onMobileClose: () => void;
  onToggleCollapsed: () => void;
  onShowTooltip: (href: string, gatedBy: FeatureKey, el: HTMLElement) => void;
  onHideTooltip: () => void;
  onCancelHideTooltip: () => void;
  onClearTooltip: () => void;
};

export const SidebarPresenter = ({
  isMobileOpen,
  isCollapsed,
  pathname,
  tooltip,
  displayName,
  avatarFallback,
  email,
  isItemLocked,
  remainingFor,
  onMobileClose,
  onToggleCollapsed,
  onShowTooltip,
  onHideTooltip,
  onCancelHideTooltip,
  onClearTooltip,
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
      <SidebarNav
        isCollapsed={isCollapsed}
        pathname={pathname}
        tooltip={tooltip}
        isItemLocked={isItemLocked}
        onMobileClose={onMobileClose}
        onShowTooltip={onShowTooltip}
        onHideTooltip={onHideTooltip}
        onClearTooltip={onClearTooltip}
      />
      <SidebarUserInfo
        isCollapsed={isCollapsed}
        displayName={displayName}
        avatarFallback={avatarFallback}
        email={email}
      />
      <SidebarCollapseToggle isCollapsed={isCollapsed} onToggle={onToggleCollapsed} />
      {tooltip && (
        <SidebarGateTooltip
          tooltip={tooltip}
          remainingFor={remainingFor}
          onHideTooltip={onHideTooltip}
          onCancelHideTooltip={onCancelHideTooltip}
        />
      )}
    </aside>
  );
};
