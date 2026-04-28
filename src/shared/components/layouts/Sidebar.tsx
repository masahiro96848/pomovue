"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { PiSidebarSimpleDuotone, PiSignOutBold } from "react-icons/pi";

import { BrandWordmark } from "@shared/components/shared/BrandLogo";
import { useAuth } from "@shared/hooks/useAuth";
import { cn } from "@shared/lib/utils";

import { sidebarNavGroups } from "@constants/navigation";

import { getUserDisplayName, getUserInitial } from "@lib/auth";

const STORAGE_KEY = "sidebar-collapsed";

const getInitialCollapsed = (): boolean => {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(STORAGE_KEY) === "true";
};

type SidebarProps = {
  isMobileOpen: boolean;
  onMobileClose: () => void;
};

export const Sidebar = ({ isMobileOpen, onMobileClose }: SidebarProps) => {
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState<boolean>(getInitialCollapsed);

  const toggleCollapsed = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  };

  const displayName = getUserDisplayName(user);
  const avatarFallback = getUserInitial(user);

  return (
    <aside
      className={cn(
        "border-border/50 flex flex-col border-r bg-white transition-all duration-200",
        "fixed inset-y-0 left-0 z-50 h-full w-60",
        isMobileOpen ? "translate-x-0" : "-translate-x-full",
        "md:relative md:h-dvh md:translate-x-0",
        isCollapsed ? "md:w-16" : "md:w-60",
      )}
    >
      {/* Logo */}
      <div className="flex h-14 items-center px-3">
        {!isCollapsed && (
          <Link href="/dashboard" className="flex items-center px-1" onClick={onMobileClose}>
            <BrandWordmark size="sm" />
          </Link>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-3 py-3">
        {sidebarNavGroups.map((group) => (
          <div key={group.label} className="flex flex-col gap-0.5">
            {!isCollapsed && (
              <p className="text-muted-foreground/70 mb-1.5 px-3 text-xs font-semibold tracking-widest uppercase">
                {group.label}
              </p>
            )}
            {isCollapsed && <div className="bg-border mb-1 h-px" />}

            {group.items.map(({ href, label, icon: Icon }) => {
              const isActive = pathname === href || pathname.startsWith(href + "/");

              return (
                <Link
                  key={href}
                  href={href}
                  title={isCollapsed ? label : undefined}
                  onClick={onMobileClose}
                  className={cn(
                    "relative flex items-center rounded-xl px-3 py-2.5 text-sm transition-all duration-150",
                    isCollapsed ? "justify-center" : "gap-3",
                    isActive
                      ? "from-primary/15 to-primary/5 text-primary bg-gradient-to-r font-semibold shadow-sm"
                      : "text-muted-foreground hover:bg-muted/80 hover:text-foreground font-normal",
                  )}
                >
                  {/* Active indicator bar */}
                  {isActive && (
                    <span className="bg-primary shadow-primary/50 absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full shadow-sm" />
                  )}
                  <Icon className={cn("size-[18px] shrink-0", isActive && "text-primary")} />
                  {!isCollapsed && <span className="flex-1">{label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* User area */}
      <div className="border-border/50 border-t px-3 py-3">
        {isCollapsed ? (
          <div className="flex flex-col items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-amber-500 text-xs font-bold text-white shadow-md shadow-orange-300/30">
              {avatarFallback}
            </div>
            <button
              onClick={signOut}
              className="text-muted-foreground hover:text-destructive transition-colors"
              title="ログアウト"
              aria-label="ログアウト"
            >
              <PiSignOutBold className="size-4" />
            </button>
          </div>
        ) : (
          <div className="bg-muted/40 flex items-center gap-3 rounded-xl px-3 py-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-amber-500 text-xs font-bold text-white shadow-md ring-2 shadow-orange-300/30 ring-white/80">
              {avatarFallback}
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-semibold">{displayName}</span>
              <span className="text-muted-foreground truncate text-xs">{user?.email ?? ""}</span>
            </div>
            <button
              onClick={signOut}
              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0 rounded-lg p-1.5 transition-colors"
              title="ログアウト"
              aria-label="ログアウト"
            >
              <PiSignOutBold className="size-4" />
            </button>
          </div>
        )}
      </div>

      {/* Collapse toggle (desktop only) */}
      <div className="border-border/50 hidden border-t px-3 py-2 md:block">
        <button
          onClick={toggleCollapsed}
          aria-label={isCollapsed ? "サイドバーを展開する" : "サイドバーを折りたたむ"}
          aria-pressed={isCollapsed}
          title={isCollapsed ? "サイドバーを展開する" : "サイドバーを折りたたむ"}
          className={cn(
            "text-muted-foreground hover:bg-muted hover:text-foreground flex w-full items-center rounded-xl py-2 text-xs font-medium transition-colors",
            isCollapsed ? "justify-center" : "gap-2 px-3",
          )}
        >
          <PiSidebarSimpleDuotone className="size-4 shrink-0" />
          {!isCollapsed && <span>サイドバーを折りたたむ</span>}
        </button>
      </div>
    </aside>
  );
};
