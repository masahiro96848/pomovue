"use client";

import { useRouter } from "next/navigation";

import { useAuth } from "@shared/hooks/useAuth";

import { STORAGE_KEY as POMODORO_STATE_KEY } from "@/features/pomodoro-timer/lib/pomodoro-storage";

import { useDeleteAccount } from "../../../hooks/mutation/useDeleteAccount";
import { AccountPresenter } from "./AccountPresenter";

const POMODORO_SETTINGS_KEY = "pomovue:pomodoro-settings";
const REVIEW_DISMISS_PREFIX = "pomovue:review-banner-dismissed:";

const clearUserLocalStorage = (): void => {
  localStorage.removeItem(POMODORO_STATE_KEY);
  localStorage.removeItem(POMODORO_SETTINGS_KEY);
  Object.keys(localStorage)
    .filter((key) => key.startsWith(REVIEW_DISMISS_PREFIX))
    .forEach((key) => localStorage.removeItem(key));
};

export const AccountContainer = () => {
  const { signOut } = useAuth();
  const router = useRouter();
  const { execute: deleteAccount } = useDeleteAccount();

  const handleLogout = async () => {
    clearUserLocalStorage();
    await signOut();
    router.push("/login");
  };

  const handleDeleteAccount = async () => {
    await deleteAccount();
    router.push("/login");
    router.refresh();
  };

  return <AccountPresenter onLogout={handleLogout} onDeleteAccount={handleDeleteAccount} />;
};
