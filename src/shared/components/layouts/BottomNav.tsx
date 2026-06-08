import { Link, useLocation } from "react-router";

import { sidebarNavGroups } from "@shared/components/layouts/navigation";
import { cn } from "@shared/lib/utils";

const bottomNavItems = sidebarNavGroups[0]?.items ?? [];

export const BottomNav = () => {
  const { pathname } = useLocation();

  return (
    <nav
      data-bottom-nav
      className="border-border bg-card fixed inset-x-0 bottom-0 z-30 border-t md:hidden"
    >
      <div className="flex items-center justify-around pb-[env(safe-area-inset-bottom)]">
        {bottomNavItems.map((item) => {
          const isActive =
            pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              to={item.href}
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
