"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { useAuth } from "@shared/hooks/useAuth";

import { getUserDisplayName, getUserInitial } from "@lib/auth";

import { SidebarPresenter } from "./SidebarPresenter";

const STORAGE_KEY = "sidebar-collapsed";
export const SIDEBAR_COLLAPSE_EVENT = "sidebar:collapse";
export const SIDEBAR_RESTORE_EVENT = "sidebar:restore";

const subscribeSidebarStorage = (callback: () => void): (() => void) => {
  const handleStorage = (e: StorageEvent): void => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", handleStorage);
  return () => window.removeEventListener("storage", handleStorage);
};
const getSidebarSnapshot = (): boolean => localStorage.getItem(STORAGE_KEY) === "true";
const getSidebarServerSnapshot = (): boolean => false;

export const SidebarContainer = () => {
  const { user } = useAuth();
  const pathname = usePathname();
  const storedCollapsed = useSyncExternalStore(
    subscribeSidebarStorage,
    getSidebarSnapshot,
    getSidebarServerSnapshot,
  );
  const [isCollapsed, setIsCollapsed] = useState<boolean>(storedCollapsed);
  const userPreferenceRef = useRef<boolean>(storedCollapsed);

  const toggleCollapsed = useCallback((): void => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, String(next));
      userPreferenceRef.current = next;
      return next;
    });
  }, []);

  useEffect(() => {
    const handleCollapse = (): void => {
      setIsCollapsed(true);
    };
    const handleRestore = (): void => {
      setIsCollapsed(userPreferenceRef.current);
    };
    window.addEventListener(SIDEBAR_COLLAPSE_EVENT, handleCollapse);
    window.addEventListener(SIDEBAR_RESTORE_EVENT, handleRestore);
    return () => {
      window.removeEventListener(SIDEBAR_COLLAPSE_EVENT, handleCollapse);
      window.removeEventListener(SIDEBAR_RESTORE_EVENT, handleRestore);
    };
  }, []);

  const displayName = getUserDisplayName(user);
  const avatarFallback = getUserInitial(user);

  return (
    <SidebarPresenter
      isCollapsed={isCollapsed}
      pathname={pathname}
      displayName={displayName}
      avatarFallback={avatarFallback}
      email={user?.email ?? ""}
      onToggleCollapsed={toggleCollapsed}
    />
  );
};
