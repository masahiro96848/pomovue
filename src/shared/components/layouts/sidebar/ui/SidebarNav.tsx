"use client";

import { cn } from "@shared/lib/utils";

import { sidebarNavGroups } from "@constants/navigation";

import type { FeatureKey } from "@constants/feature-gate";
import type { NavItem } from "@constants/navigation";

import { SidebarLockedItem } from "./SidebarLockedItem";
import { SidebarNavItem } from "./SidebarNavItem";

type TooltipState = {
  href: string;
  gatedBy: FeatureKey;
  top: number;
  left: number;
  position: "right" | "bottom";
} | null;

type SidebarNavProps = {
  isCollapsed: boolean;
  pathname: string;
  tooltip: TooltipState;
  isItemLocked: (item: NavItem) => boolean;
  onMobileClose: () => void;
  onShowTooltip: (href: string, gatedBy: FeatureKey, el: HTMLElement) => void;
  onHideTooltip: () => void;
  onClearTooltip: () => void;
};

export const SidebarNav = ({
  isCollapsed,
  pathname,
  tooltip,
  isItemLocked,
  onMobileClose,
  onShowTooltip,
  onHideTooltip,
  onClearTooltip,
}: SidebarNavProps) => {
  return (
    <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-3 py-3">
      {sidebarNavGroups.map((group) => (
        <div key={group.label} className="flex flex-col gap-0.5">
          <p
            className={cn(
              "text-muted-foreground/70 mb-1.5 px-3 text-xs font-semibold tracking-widest uppercase",
              isCollapsed && "md:hidden",
            )}
          >
            {group.label}
          </p>
          {isCollapsed && <div className="bg-border mb-1 hidden h-px md:block" />}

          {group.items.map((item) => {
            const { href, label, icon } = item;
            const locked = isItemLocked(item);
            const isActive = !locked && (pathname === href || pathname.startsWith(href + "/"));

            if (locked) {
              return (
                <SidebarLockedItem
                  key={href}
                  href={href}
                  label={label}
                  icon={icon}
                  gatedBy={item.gatedBy!}
                  isCollapsed={isCollapsed}
                  isTooltipActive={tooltip?.href === href}
                  onShowTooltip={onShowTooltip}
                  onHideTooltip={onHideTooltip}
                  onClearTooltip={onClearTooltip}
                />
              );
            }

            return (
              <SidebarNavItem
                key={href}
                href={href}
                label={label}
                icon={icon}
                isActive={isActive}
                isCollapsed={isCollapsed}
                onMobileClose={onMobileClose}
              />
            );
          })}
        </div>
      ))}
    </nav>
  );
};
