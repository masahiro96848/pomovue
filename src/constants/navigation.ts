import {
  PiChartBarDuotone,
  PiGearDuotone,
  PiKanbanDuotone,
  PiNotePencilDuotone,
  PiTargetDuotone,
} from "react-icons/pi";

import type { ComponentType } from "react";

import type { FeatureKey } from "@constants/feature-gate";

export type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  gatedBy?: FeatureKey;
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
      { href: "/goals", label: "ゴール", icon: PiTargetDuotone, gatedBy: "goals" },
      { href: "/review", label: "振り返り", icon: PiNotePencilDuotone, gatedBy: "reviews" },
      { href: "/insights", label: "インサイト", icon: PiChartBarDuotone, gatedBy: "insights" },
    ],
  },
  {
    label: "設定",
    items: [{ href: "/settings", label: "設定", icon: PiGearDuotone }],
  },
];
