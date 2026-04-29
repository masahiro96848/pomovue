"use client";

import type { ComponentType } from "react";

import { cn } from "@shared/lib/utils";

import type { FeatureKey } from "@constants/feature-gate";

type SidebarLockedItemProps = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  gatedBy: FeatureKey;
  isCollapsed: boolean;
  isTooltipActive: boolean;
  onShowTooltip: (href: string, gatedBy: FeatureKey, el: HTMLElement) => void;
  onHideTooltip: () => void;
  onClearTooltip: () => void;
};

export const SidebarLockedItem = ({
  href,
  label,
  icon: Icon,
  gatedBy,
  isCollapsed,
  isTooltipActive,
  onShowTooltip,
  onHideTooltip,
  onClearTooltip,
}: SidebarLockedItemProps) => {
  return (
    <span
      aria-disabled="true"
      className={cn(
        "flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-sm opacity-40",
        isCollapsed && "md:justify-center md:gap-0",
      )}
      onMouseEnter={(e) => onShowTooltip(href, gatedBy, e.currentTarget)}
      onMouseLeave={onHideTooltip}
      onClick={(e) => {
        if (isTooltipActive) {
          onClearTooltip();
        } else {
          onShowTooltip(href, gatedBy, e.currentTarget);
        }
      }}
    >
      <Icon className="size-[18px] shrink-0" />
      <span className={cn("flex-1", isCollapsed && "md:hidden")}>{label}</span>
    </span>
  );
};
