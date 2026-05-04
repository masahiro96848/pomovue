"use client";

import { cn } from "@shared/lib/utils";

import { sidebarNavGroups } from "@constants/navigation";

import { SidebarNavItem } from "./SidebarNavItem";

type SidebarNavProps = {
  isCollapsed: boolean;
  pathname: string;
  onMobileClose: () => void;
};

export const SidebarNav = ({ isCollapsed, pathname, onMobileClose }: SidebarNavProps) => {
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
            const isActive = pathname === href || pathname.startsWith(href + "/");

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
