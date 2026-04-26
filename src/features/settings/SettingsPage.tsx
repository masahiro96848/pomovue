"use client";

import { useState } from "react";
import {
  PiBellDuotone,
  PiLockDuotone,
  PiShieldWarningDuotone,
  PiTimerDuotone,
  PiUserCircleDuotone,
} from "react-icons/pi";

import { PageHeader } from "@shared/components/shared/PageHeader";

import { ChangePasswordForm } from "./components/ChangePasswordForm";
import { DangerZone } from "./components/DangerZone";
import { EditProfileForm } from "./components/EditProfileForm";
import { NotificationSettings } from "./components/NotificationSettings";
import { PomodoroSettings } from "./components/PomodoroSettings";
import { ProfileCard } from "./components/ProfileCard";
import { SettingsTabNav, type SettingsTab } from "./components/SettingsTabNav";

type TabItem = {
  value: SettingsTab;
  label: string;
  icon: React.ElementType;
  description: string;
};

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
  },
  {
    value: "account",
    label: "アカウント",
    icon: PiShieldWarningDuotone,
    description: "ログアウト・アカウント削除",
  },
];

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");

  const currentTab = TABS.find((t) => t.value === activeTab)!;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <PageHeader englishLabel="Settings" title="設定" />

      <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
        <SettingsTabNav tabs={TABS} activeTab={activeTab} onTabChange={setActiveTab} />

        <div className="min-w-0 flex-1">
          <div className="mb-5 hidden lg:block">
            <h2 className="text-lg font-bold">{currentTab.label}</h2>
            <p className="text-muted-foreground text-sm">{currentTab.description}</p>
          </div>

          {activeTab === "profile" && (
            <div className="flex flex-col gap-6">
              <ProfileCard />
              <EditProfileForm />
            </div>
          )}
          {activeTab === "pomodoro" && <PomodoroSettings />}
          {activeTab === "security" && <ChangePasswordForm />}
          {activeTab === "notifications" && <NotificationSettings />}
          {activeTab === "account" && <DangerZone />}
        </div>
      </div>
    </div>
  );
}
