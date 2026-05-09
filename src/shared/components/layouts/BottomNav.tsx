"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@shared/lib/utils";

import { sidebarNavGroups } from "@constants/navigation";

const bottomNavItems = sidebarNavGroups[0]?.items ?? [];

export const BottomNav = () => {
  const pathname = usePathname();

  return (
    <nav className="border-border bg-card fixed inset-x-0 bottom-0 z-30 border-t md:hidden">
      <div className="flex items-center justify-around pb-[env(safe-area-inset-bottom)]">
        {bottomNavItems.map((item) => {
          const isActive =
            pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium transition-colors",
                isActive ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="size-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
