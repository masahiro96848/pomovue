import { memo } from "react";
import {
  PiBellDuotone,
  PiShieldWarningDuotone,
  PiTargetDuotone,
  PiUserCircleDuotone,
} from "react-icons/pi";

import { PageHeader } from "@shared/components/shared/PageHeader";
import { PageLoading } from "@shared/components/shared/PageLoading";

import { AccountPresenter } from "./components/account/presenter";
import { SettingsTabNav } from "./components/nav/ui/SettingsTabNav";
import { NotificationPresenter } from "./components/notification/presenter";
import { ProfilePresenter } from "./components/profile/presenter";
import { WeeklyGoalPresenter } from "./components/weekly-goal/presenter";

import type { components } from "@external/api-client/generated/types";
import type { SettingsTab, TabItem } from "./components/nav/ui/SettingsTabNav";

type SettingsProfile = components["schemas"]["SettingsProfile"];
type BrowserPermission = NotificationPermission | "unsupported";

const TABS: TabItem[] = [
  {
    value: "profile",
    label: "プロフィール",
    icon: PiUserCircleDuotone,
    description: "名前の変更",
  },
  {
    value: "weekly-goal",
    label: "週間目標",
    icon: PiTargetDuotone,
    description: "週間ポモドーロ目標の設定",
  },
  {
    value: "notification",
    label: "通知",
    icon: PiBellDuotone,
    description: "デスクトップ通知・サウンドの設定",
  },
  {
    value: "account",
    label: "アカウント",
    icon: PiShieldWarningDuotone,
    description: "ログアウト・アカウント削除",
  },
];

type Props = {
  activeTab: SettingsTab;
  profile: SettingsProfile | undefined;
  isPending: boolean;
  isSavingWeeklyGoal: boolean;
  isLoggingOut: boolean;
  isDeleting: boolean;
  notificationEnabled: boolean;
  soundEnabled: boolean;
  browserPermission: BrowserPermission;
  onTabChange: (tab: SettingsTab) => void;
  onUpdateProfile: (values: { name: string }) => Promise<void>;
  onUpdateWeeklyGoal: (value: number) => Promise<void>;
  onToggleNotification: (enabled: boolean) => void;
  onToggleSound: (enabled: boolean) => void;
  onLogout: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
};

export const SettingsTemplate = memo(
  ({
    activeTab,
    profile,
    isPending,
    isSavingWeeklyGoal,
    isLoggingOut,
    isDeleting,
    notificationEnabled,
    soundEnabled,
    browserPermission,
    onTabChange,
    onUpdateProfile,
    onUpdateWeeklyGoal,
    onToggleNotification,
    onToggleSound,
    onLogout,
    onDeleteAccount,
  }: Props) => {
    const currentTab = TABS.find((tab) => tab.value === activeTab);

    const renderContent = () => {
      if (activeTab === "account") {
        return (
          <AccountPresenter
            isLoggingOut={isLoggingOut}
            isDeleting={isDeleting}
            onLogout={onLogout}
            onDeleteAccount={onDeleteAccount}
          />
        );
      }
      if (activeTab === "notification") {
        return (
          <NotificationPresenter
            notificationEnabled={notificationEnabled}
            soundEnabled={soundEnabled}
            browserPermission={browserPermission}
            onToggleNotification={onToggleNotification}
            onToggleSound={onToggleSound}
          />
        );
      }
      if (isPending) return <PageLoading />;
      if (activeTab === "weekly-goal") {
        return (
          <WeeklyGoalPresenter
            currentGoal={profile?.weeklyPomodoroGoal ?? null}
            isSaving={isSavingWeeklyGoal}
            onSave={onUpdateWeeklyGoal}
          />
        );
      }
      return <ProfilePresenter profile={profile} onSubmit={onUpdateProfile} />;
    };

    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <PageHeader englishLabel="Settings" title="設定" />

        <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
          <SettingsTabNav tabs={TABS} activeTab={activeTab} onTabChange={onTabChange} />

          <div className="min-w-0 flex-1">
            {currentTab && (
              <div className="mb-5 hidden lg:block">
                <h2 className="text-lg font-bold">{currentTab.label}</h2>
                <p className="text-muted-foreground text-sm">{currentTab.description}</p>
              </div>
            )}

            {renderContent()}
          </div>
        </div>
      </div>
    );
  },
);

SettingsTemplate.displayName = "SettingsTemplate";
