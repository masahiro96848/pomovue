"use client";

import { useRouter } from "next/navigation";

import { useAuth } from "@shared/hooks/useAuth";

import { useDeleteAccount } from "../../../hooks/mutation/useDeleteAccount";
import { AccountPresenter } from "./AccountPresenter";

export function AccountContainer() {
  const { signOut } = useAuth();
  const router = useRouter();
  const { execute: deleteAccount } = useDeleteAccount();

  const handleLogout = async () => {
    await signOut();
    router.push("/login");
  };

  const handleDeleteAccount = async () => {
    await deleteAccount();
    router.push("/login");
    router.refresh();
  };

  return <AccountPresenter onLogout={handleLogout} onDeleteAccount={handleDeleteAccount} />;
}
