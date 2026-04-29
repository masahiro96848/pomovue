"use client";

import { usePathname } from "next/navigation";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";

import { useAuth } from "@shared/hooks/useAuth";
import { useFeatureGate } from "@shared/hooks/useFeatureGate";

import { getUserDisplayName, getUserInitial } from "@lib/auth";

import type { NavItem } from "@constants/navigation";

import type { TooltipState } from "./SidebarPresenter";
import { SidebarPresenter } from "./SidebarPresenter";

import type { FeatureKey } from "@constants/feature-gate";

const STORAGE_KEY = "sidebar-collapsed";

const subscribeSidebarStorage = (callback: () => void): (() => void) => {
  const handleStorage = (e: StorageEvent): void => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", handleStorage);
  return () => window.removeEventListener("storage", handleStorage);
};
const getSidebarSnapshot = (): boolean => localStorage.getItem(STORAGE_KEY) === "true";
const getSidebarServerSnapshot = (): boolean => false;

type SidebarContainerProps = {
  isMobileOpen: boolean;
  onMobileClose: () => void;
};

export const SidebarContainer = ({ isMobileOpen, onMobileClose }: SidebarContainerProps) => {
  const { user } = useAuth();
  const { isUnlocked, remainingFor } = useFeatureGate();
  const pathname = usePathname();
  const storedCollapsed = useSyncExternalStore(
    subscribeSidebarStorage,
    getSidebarSnapshot,
    getSidebarServerSnapshot,
  );
  const [isCollapsed, setIsCollapsed] = useState<boolean>(storedCollapsed);
  const [tooltip, setTooltip] = useState<TooltipState>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isItemLocked = (item: NavItem): boolean =>
    item.gatedBy !== undefined && !isUnlocked(item.gatedBy);

  const showTooltip = useCallback((href: string, gatedBy: FeatureKey, el: HTMLElement): void => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    const rect = el.getBoundingClientRect();
    const isMobile = window.innerWidth < 768;
    if (isMobile) {
      setTooltip({ href, gatedBy, top: rect.bottom + 8, left: rect.left, position: "bottom" });
    } else {
      setTooltip({
        href,
        gatedBy,
        top: rect.top + rect.height / 2,
        left: rect.right + 8,
        position: "right",
      });
    }
  }, []);

  const hideTooltip = useCallback((): void => {
    hideTimerRef.current = setTimeout(() => setTooltip(null), 100);
  }, []);

  const cancelHideTooltip = useCallback((): void => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
  }, []);

  const clearTooltip = useCallback((): void => {
    setTooltip(null);
  }, []);

  const toggleCollapsed = useCallback((): void => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  }, []);

  const displayName = getUserDisplayName(user);
  const avatarFallback = getUserInitial(user);

  return (
    <SidebarPresenter
      isMobileOpen={isMobileOpen}
      isCollapsed={isCollapsed}
      pathname={pathname}
      tooltip={tooltip}
      displayName={displayName}
      avatarFallback={avatarFallback}
      email={user?.email ?? ""}
      isItemLocked={isItemLocked}
      remainingFor={remainingFor}
      onMobileClose={onMobileClose}
      onToggleCollapsed={toggleCollapsed}
      onShowTooltip={showTooltip}
      onHideTooltip={hideTooltip}
      onCancelHideTooltip={cancelHideTooltip}
      onClearTooltip={clearTooltip}
    />
  );
};
