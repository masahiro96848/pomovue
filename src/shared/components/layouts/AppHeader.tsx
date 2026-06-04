import { Link } from "react-router";

import { BrandLogo } from "@shared/components/shared/BrandLogo";
import { useAuth } from "@shared/hooks/useAuth";
import { getUserInitial } from "@shared/lib/user";
import { PomodoroTimer, TodayPomodoroProgress } from "@shared/pomodoro";

export const AppHeader = () => {
  const { user } = useAuth();
  const avatarFallback = getUserInitial(user);

  return (
    <header className="border-border bg-card flex h-14 shrink-0 items-center border-b px-4">
      <div className="md:hidden">
        <BrandLogo asLink href="/tasks" size="sm" accent="primary" />
      </div>
      <div className="ml-auto flex items-center gap-2">
        <TodayPomodoroProgress />
        <PomodoroTimer />
        <Link
          to="/settings"
          className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-amber-500 text-xs font-bold text-white shadow-md shadow-orange-300/30 transition-opacity hover:opacity-80 md:hidden"
          aria-label="設定"
        >
          {avatarFallback}
        </Link>
      </div>
    </header>
  );
};
