"use client";

import { cn } from "@shared/lib/utils";

import type { SettingsTab, TabItem } from "../client/settings-panel/SettingsPanelPresenter";

type Props = {
  tabs: TabItem[];
  activeTab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
};

export const SettingsTabNav = ({ tabs, activeTab, onTabChange }: Props) => {
  return (
    <nav className="lg:w-56 lg:shrink-0">
      {/* モバイル: 横スクロール・下線タブ */}
      <div className="border-border -mx-4 flex gap-5 overflow-x-auto border-b px-4 lg:hidden">
        {tabs.map(({ value, label, icon: Icon, disabled }) => (
          <button
            key={value}
            onClick={() => !disabled && onTabChange(value)}
            disabled={disabled}
            className={cn(
              "-mb-px inline-flex shrink-0 items-center gap-1.5 border-b-2 px-0.5 pb-2.5 text-sm font-medium transition-colors duration-150",
              disabled
                ? "text-muted-foreground/50 cursor-not-allowed border-transparent"
                : activeTab === value
                  ? "border-foreground text-foreground"
                  : "text-muted-foreground hover:text-foreground border-transparent",
            )}
          >
            <Icon className="size-3.5" />
            {label}
            {disabled && <span className="text-[10px] opacity-60">（準備中）</span>}
          </button>
        ))}
      </div>

      {/* デスクトップ: 縦ナビ */}
      <ul className="hidden flex-col gap-0.5 lg:flex">
        {tabs.map(({ value, label, icon: Icon, description, disabled }) => (
          <li key={value}>
            <button
              onClick={() => !disabled && onTabChange(value)}
              disabled={disabled}
              className={cn(
                "flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-150",
                disabled
                  ? "cursor-not-allowed opacity-50"
                  : activeTab === value
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
              )}
            >
              <Icon
                className={cn(
                  "mt-0.5 size-4 shrink-0",
                  disabled
                    ? "text-muted-foreground"
                    : activeTab === value
                      ? "text-foreground"
                      : "text-muted-foreground",
                )}
              />
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "text-sm leading-snug",
                    activeTab === value && !disabled ? "font-semibold" : "font-medium",
                  )}
                >
                  {label}
                  {disabled && (
                    <span className="text-muted-foreground ml-1.5 text-xs font-normal">
                      （準備中）
                    </span>
                  )}
                </p>
                <p className="text-muted-foreground mt-0.5 truncate text-xs leading-snug">
                  {description}
                </p>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
};
