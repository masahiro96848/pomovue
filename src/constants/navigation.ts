import {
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
  gated?: boolean;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

export const sidebarNavGroups: NavGroup[] = [
  {
    label: "メニュー",
    items: [
      { href: "/dashboard", label: "ダッシュボード", icon: PiKanbanDuotone },
      { href: "/goals", label: "ゴール", icon: PiTargetDuotone },
      { href: "/review", label: "振り返り", icon: PiNotePencilDuotone, gated: true },
      { href: "/insights", label: "インサイト", icon: PiChartBarDuotone, gated: true },
    ],
  },
  {
    label: "設定",
    items: [{ href: "/settings", label: "設定", icon: PiGearDuotone }],
  },
];
