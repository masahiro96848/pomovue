import { useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@shared/hooks/useAuth";
import { registerPushSubscription } from "@shared/lib/push-subscription";
import { useNotificationSettings } from "@shared/pomodoro";

import { useDeleteAccount } from "./components/account/hooks/useDeleteAccount";
import { useGetProfile } from "./components/profile/hooks/useGetProfile";
import { useUpdateProfile } from "./components/profile/hooks/useUpdateProfile";
import { useUpdateWeeklyGoal } from "./components/weekly-goal/hooks/useUpdateWeeklyGoal";
import { SettingsTemplate } from "./template";

import type { SettingsTab } from "./components/nav/ui/SettingsTabNav";

export const SettingsPage = () => {
  const { signOut } = useAuth();
  const { data: profile, isPending } = useGetProfile();
  const updateProfile = useUpdateProfile();
  const updateWeeklyGoal = useUpdateWeeklyGoal();
  const deleteAccount = useDeleteAccount();
  const notification = useNotificationSettings();

  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);

  const handleTabChange = (tab: SettingsTab): void => setActiveTab(tab);

  const handleToggleNotification = async (enabled: boolean): Promise<void> => {
    notification.setNotificationEnabled(enabled);
    if (!enabled) return;

    const permission = await notification.requestPermission();
    if (permission === "unsupported") {
      toast.error("お使いのブラウザは通知に対応していません");
      return;
    }
    if (permission === "denied") {
      toast.error("ブラウザで通知がブロックされています。ブラウザの設定から許可してください");
      return;
    }

    const id = await registerPushSubscription();
    if (!id) {
      toast.error("通知の登録に失敗しました");
      return;
    }
    toast.success("通知を有効にしました");
  };

  const handleToggleSound = (enabled: boolean): void => {
    notification.setSoundEnabled(enabled);
  };

  const handleUpdateProfile = async (values: { name: string }): Promise<void> => {
    try {
      await updateProfile.mutateAsync({ name: values.name });
      toast.success("プロフィールを更新しました");
    } catch {
      toast.error("プロフィールの更新に失敗しました");
    }
  };

  const handleUpdateWeeklyGoal = async (value: number): Promise<void> => {
    try {
      await updateWeeklyGoal.mutateAsync({ weeklyPomodoroGoal: value, applyFrom: "this_week" });
      toast.success("週間目標を更新しました");
    } catch {
      toast.error("週間目標の更新に失敗しました");
    }
  };

  const handleLogout = async (): Promise<void> => {
    setIsLoggingOut(true);
    try {
      await signOut();
    } catch {
      toast.error("ログアウトに失敗しました");
      setIsLoggingOut(false);
    }
  };

  const handleDeleteAccount = async (): Promise<void> => {
    try {
      await deleteAccount.mutateAsync();
      toast.success("アカウントを削除しました");
      await signOut();
    } catch {
      toast.error("アカウントの削除に失敗しました");
    }
  };

  return (
    <SettingsTemplate
      activeTab={activeTab}
      profile={profile}
      isPending={isPending}
      isSavingWeeklyGoal={updateWeeklyGoal.isPending}
      isLoggingOut={isLoggingOut}
      isDeleting={deleteAccount.isPending}
      notificationEnabled={notification.notificationEnabled}
      soundEnabled={notification.soundEnabled}
      browserPermission={notification.browserPermission}
      onTabChange={handleTabChange}
      onUpdateProfile={handleUpdateProfile}
      onUpdateWeeklyGoal={handleUpdateWeeklyGoal}
      onToggleNotification={handleToggleNotification}
      onToggleSound={handleToggleSound}
      onLogout={handleLogout}
      onDeleteAccount={handleDeleteAccount}
    />
  );
};
