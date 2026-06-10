import {
  PiCalendarDotsDuotone,
  PiChartBarDuotone,
  PiGearDuotone,
  PiKanbanDuotone,
  PiNotePencilDuotone,
  PiTargetDuotone,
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
      { href: "/tasks", label: "タスク", icon: PiKanbanDuotone },
      { href: "/calendar", label: "カレンダー", icon: PiCalendarDotsDuotone },
      { href: "/goals", label: "ゴール", icon: PiTargetDuotone },
      { href: "/review", label: "振り返り", icon: PiNotePencilDuotone },
      { href: "/insights", label: "インサイト", icon: PiChartBarDuotone },
    ],
  },
  {
    label: "設定",
    items: [{ href: "/settings", label: "設定", icon: PiGearDuotone }],
  },
];
