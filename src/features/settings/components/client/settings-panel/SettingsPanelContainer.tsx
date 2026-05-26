"use client";

import { useState } from "react";
import {
  PiBellDuotone,
  PiLockDuotone,
  PiShieldWarningDuotone,
  PiTimerDuotone,
  PiUserCircleDuotone,
} from "react-icons/pi";

import { AccountContainer } from "../account";
import { NotificationsContainer } from "../notifications";
import { PomodoroContainer } from "../pomodoro";
import { ProfileContainer } from "../profile";
import { SecurityContainer } from "../security";
import { WeeklyGoalContainer } from "../weekly-goal";
import { SettingsPanelPresenter } from "./SettingsPanelPresenter";

import type { SettingsTab, TabItem } from "./SettingsPanelPresenter";

const TABS: TabItem[] = [
  {
    value: "profile",
    label: "プロフィール",
    icon: PiUserCircleDuotone,
    description: "名前の変更",
  },
  {
    value: "pomodoro",
    label: "ポモドーロ",
    icon: PiTimerDuotone,
    description: "作業時間・週間目標の設定",
  },
  {
    value: "security",
    label: "セキュリティ",
    icon: PiLockDuotone,
    description: "パスワードの変更",
  },
  {
    value: "notifications",
    label: "通知設定",
    icon: PiBellDuotone,
    description: "デスクトップ通知・通知音の設定",
  },
  {
    value: "account",
    label: "アカウント",
    icon: PiShieldWarningDuotone,
    description: "ログアウト・アカウント削除",
  },
];

const TAB_CONTENT: Record<SettingsTab, React.ReactNode> = {
  profile: <ProfileContainer />,
  pomodoro: (
    <div className="flex flex-col gap-6">
      <PomodoroContainer />
      <WeeklyGoalContainer />
    </div>
  ),
  security: <SecurityContainer />,
  notifications: <NotificationsContainer />,
  account: <AccountContainer />,
};

export const SettingsPanelContainer = () => {
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");

  return (
    <SettingsPanelPresenter
      tabs={TABS}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      tabContent={TAB_CONTENT[activeTab]}
    />
  );
};
