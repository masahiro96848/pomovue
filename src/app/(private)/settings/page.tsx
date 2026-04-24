import { SettingsPage } from "@features/settings/SettingsPage";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "設定",
};

export default function Page() {
  return <SettingsPage />;
}
