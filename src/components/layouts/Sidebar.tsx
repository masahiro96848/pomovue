"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { PiSignOutBold, PiSidebarSimpleDuotone } from "react-icons/pi";

import { BrandWordmark } from "@/components/shared/BrandLogo";
import { sidebarNavGroups } from "@/constants/navigation";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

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
  const [isCollapsed, setIsCollapsed] = useState(getInitialCollapsed);

  const toggleCollapsed = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  };

  const avatarFallback = user?.name
    ? user.name.charAt(0).toUpperCase()
    : (user?.email?.charAt(0).toUpperCase() ?? "U");

  return (
    <aside
      className={cn(
        "border-border bg-card flex flex-col border-r transition-all duration-200",
        "fixed inset-y-0 left-0 z-50 h-full w-60",
        isMobileOpen ? "translate-x-0" : "-translate-x-full",
        "md:relative md:h-screen md:translate-x-0",
        isCollapsed ? "md:w-16" : "md:w-60",
      )}
    >
      {/* ロゴ */}
      <div className="flex h-14 items-center px-3">
        {!isCollapsed && (
          <Link href="/dashboard" className="flex items-center px-1" onClick={onMobileClose}>
            <BrandWordmark size="sm" />
          </Link>
        )}
      </div>

      {/* ナビゲーション */}
      <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-3 py-3">
        {sidebarNavGroups.map((group) => (
          <div key={group.label} className="flex flex-col gap-0.5">
            {!isCollapsed && (
              <p className="text-muted-foreground/70 mb-1.5 px-3 text-[10px] font-semibold tracking-widest uppercase">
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
                    "flex items-center rounded-lg px-3 py-2 text-sm transition-colors",
                    isCollapsed ? "justify-center" : "gap-3",
                    isActive
                      ? "bg-muted text-foreground font-medium"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground font-normal",
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  {!isCollapsed && <span className="flex-1">{label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* ユーザーエリア */}
      <div className="border-border border-t px-3 py-3">
        {isCollapsed ? (
          <div className="flex flex-col items-center gap-2">
            <div
              className="bg-muted text-foreground flex size-8 items-center justify-center rounded-full text-xs font-medium"
              title={user?.name ?? user?.email ?? ""}
            >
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
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="bg-muted text-foreground flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-medium">
              {avatarFallback}
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium">
                {user?.name ?? user?.email ?? ""}
              </span>
              <span className="text-muted-foreground truncate text-xs">{user?.email ?? ""}</span>
            </div>
            <button
              onClick={signOut}
              className="text-muted-foreground hover:text-destructive shrink-0 transition-colors"
              title="ログアウト"
              aria-label="ログアウト"
            >
              <PiSignOutBold className="size-4" />
            </button>
          </div>
        )}
      </div>

      {/* 折りたたみトグル（デスクトップのみ） */}
      <div className="border-border hidden border-t px-3 py-2 md:block">
        <button
          onClick={toggleCollapsed}
          aria-label={isCollapsed ? "サイドバーを展開する" : "サイドバーを折りたたむ"}
          aria-pressed={isCollapsed}
          title={isCollapsed ? "サイドバーを展開する" : "サイドバーを折りたたむ"}
          className={cn(
            "text-muted-foreground hover:bg-muted hover:text-foreground flex w-full items-center rounded-lg py-2 text-xs font-medium transition-colors",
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
