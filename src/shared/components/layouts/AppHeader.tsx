"use client";

import { PiListBold } from "react-icons/pi";

import { BrandLogo } from "@shared/components/shared/BrandLogo";

import { PomodoroTimer } from "@features/pomodoro-timer/components/client/PomodoroTimer";

type AppHeaderProps = {
  onMobileMenuOpen: () => void;
};

export const AppHeader = ({ onMobileMenuOpen }: AppHeaderProps) => {
  return (
    <header className="border-border bg-card flex h-14 shrink-0 items-center border-b px-4">
      <div className="md:hidden">
        <BrandLogo asLink href="/tasks" size="sm" accent="primary" />
      </div>
      <div className="ml-auto flex items-center gap-2">
        <PomodoroTimer />
        <button
          onClick={onMobileMenuOpen}
          className="text-muted-foreground hover:bg-muted flex size-11 items-center justify-center rounded-lg transition-colors md:hidden"
          aria-label="メニューを開く"
        >
          <PiListBold className="size-5" />
        </button>
      </div>
    </header>
  );
};
