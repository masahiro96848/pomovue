import {
  PiCalendarDuotone,
  PiChartBarDuotone,
  PiGearDuotone,
  PiHouseDuotone,
  PiKanbanDuotone,
  PiNotePencilDuotone,
  PiTargetDuotone,
  PiTimerDuotone,
} from "react-icons/pi";

import type { ComponentType } from "react";

export type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

export const sidebarNavGroups: NavGroup[] = [
  {
    label: "メニュー",
    items: [
      { href: "/dashboard", label: "ダッシュボード", icon: PiHouseDuotone },
      { href: "/focus", label: "フォーカス", icon: PiTimerDuotone },
      { href: "/tasks", label: "タスク", icon: PiKanbanDuotone },
      { href: "/goals", label: "ゴール", icon: PiTargetDuotone },
      { href: "/calendar", label: "カレンダー", icon: PiCalendarDuotone },
      { href: "/review", label: "レビュー", icon: PiNotePencilDuotone },
      { href: "/insights", label: "インサイト", icon: PiChartBarDuotone },
    ],
  },
  {
    label: "設定",
    items: [{ href: "/settings", label: "設定", icon: PiGearDuotone }],
  },
];
