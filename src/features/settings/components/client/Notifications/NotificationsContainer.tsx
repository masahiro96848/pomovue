"use client";

import { useState } from "react";
import { toast } from "sonner";

import { NotificationsPresenter } from "./NotificationsPresenter";

export function NotificationsContainer() {
  const [emailToggles, setEmailToggles] = useState<Record<string, boolean>>({
    email_weekly: false,
    email_reminder: true,
    email_streak: true,
  });
  const [pushToggles, setPushToggles] = useState<Record<string, boolean>>({
    push_daily: true,
    push_milestone: true,
  });

  const handleEmailToggle = (id: string, value: boolean) => {
    setEmailToggles((prev) => ({ ...prev, [id]: value }));
  };

  const handlePushToggle = (id: string, value: boolean) => {
    setPushToggles((prev) => ({ ...prev, [id]: value }));
  };

  const handleSave = () => {
    toast.success("通知設定を保存しました");
  };

  return (
    <NotificationsPresenter
      emailToggles={emailToggles}
      pushToggles={pushToggles}
      onEmailToggle={handleEmailToggle}
      onPushToggle={handlePushToggle}
      onSave={handleSave}
    />
  );
}
