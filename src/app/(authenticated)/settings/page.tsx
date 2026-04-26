import { SettingsPageTemplate } from "@features/settings/components/server/SettingsPageTemplate";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "設定",
};

export default function Page() {
  return <SettingsPageTemplate />;
}
