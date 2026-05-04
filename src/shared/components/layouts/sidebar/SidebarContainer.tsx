"use client";

import { usePathname } from "next/navigation";
import { useCallback, useState, useSyncExternalStore } from "react";

import { useAuth } from "@shared/hooks/useAuth";

import { getUserDisplayName, getUserInitial } from "@lib/auth";

import { SidebarPresenter } from "./SidebarPresenter";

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
  const pathname = usePathname();
  const storedCollapsed = useSyncExternalStore(
    subscribeSidebarStorage,
    getSidebarSnapshot,
    getSidebarServerSnapshot,
  );
  const [isCollapsed, setIsCollapsed] = useState<boolean>(storedCollapsed);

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
      displayName={displayName}
      avatarFallback={avatarFallback}
      email={user?.email ?? ""}
      onMobileClose={onMobileClose}
      onToggleCollapsed={toggleCollapsed}
    />
  );
};
