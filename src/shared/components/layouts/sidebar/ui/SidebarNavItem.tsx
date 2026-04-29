"use client";

import type { ComponentType } from "react";

import Link from "next/link";

import { cn } from "@shared/lib/utils";

type SidebarNavItemProps = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  isActive: boolean;
  isCollapsed: boolean;
  onMobileClose: () => void;
};

export const SidebarNavItem = ({
  href,
  label,
  icon: Icon,
  isActive,
  isCollapsed,
  onMobileClose,
}: SidebarNavItemProps) => {
  return (
    <Link
      href={href}
      title={isCollapsed ? label : undefined}
      onClick={onMobileClose}
      className={cn(
        "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-150",
        isCollapsed && "md:justify-center md:gap-0",
        isActive
          ? "from-primary/15 to-primary/5 text-primary bg-gradient-to-r font-semibold shadow-sm"
          : "text-muted-foreground hover:bg-muted/80 hover:text-foreground font-normal",
      )}
    >
      {isActive && (
        <span className="bg-primary shadow-primary/50 absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full shadow-sm" />
      )}
      <Icon className={cn("size-[18px] shrink-0", isActive && "text-primary")} />
      <span className={cn("flex-1", isCollapsed && "md:hidden")}>{label}</span>
    </Link>
  );
};
