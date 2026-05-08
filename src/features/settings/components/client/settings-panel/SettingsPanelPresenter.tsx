"use client";

import { PageHeader } from "@shared/components/shared/PageHeader";

import { SettingsTabNav } from "../../ui/SettingsTabNav";

export type SettingsTab = "profile" | "pomodoro" | "security" | "notifications" | "account";

export type TabItem = {
  value: SettingsTab;
  label: string;
  icon: React.ElementType;
  description: string;
  disabled?: boolean;
};

type Props = {
  tabs: TabItem[];
  activeTab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
  tabContent: React.ReactNode;
};

export const SettingsPanelPresenter = ({ tabs, activeTab, onTabChange, tabContent }: Props) => {
  const currentTab = tabs.find((t) => t.value === activeTab)!;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <PageHeader englishLabel="Settings" title="設定" />

      <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
        <SettingsTabNav tabs={tabs} activeTab={activeTab} onTabChange={onTabChange} />

        <div className="min-w-0 flex-1">
          <div className="mb-5 hidden lg:block">
            <h2 className="text-lg font-bold">{currentTab.label}</h2>
            <p className="text-muted-foreground text-sm">{currentTab.description}</p>
          </div>

          {tabContent}
        </div>
      </div>
    </div>
  );
};
