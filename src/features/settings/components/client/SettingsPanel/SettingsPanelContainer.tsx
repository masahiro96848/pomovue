"use client";

import { useState } from "react";
import {
  PiBellDuotone,
  PiLockDuotone,
  PiShieldWarningDuotone,
  PiTimerDuotone,
  PiUserCircleDuotone,
} from "react-icons/pi";

import { AccountContainer } from "../Account";
import { NotificationsContainer } from "../Notifications";
import { PomodoroContainer } from "../Pomodoro";
import { ProfileContainer } from "../Profile";
import { SecurityContainer } from "../Security";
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
    description: "作業時間・休憩時間の設定",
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
    description: "メール・プッシュ通知の管理",
    disabled: true,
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
  pomodoro: <PomodoroContainer />,
  security: <SecurityContainer />,
  notifications: <NotificationsContainer />,
  account: <AccountContainer />,
};

export function SettingsPanelContainer() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");

  return (
    <SettingsPanelPresenter
      tabs={TABS}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      tabContent={TAB_CONTENT[activeTab]}
    />
  );
}
