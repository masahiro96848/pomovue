"use client";

import { useAuth } from "@shared/hooks/useAuth";

import { ProfilePresenter } from "./ProfilePresenter";
import { useUpdateProfile } from "../../../hooks/mutation/useUpdateProfile";

export function ProfileContainer() {
  const { user } = useAuth();
  const { execute: updateProfile } = useUpdateProfile();

  return <ProfilePresenter user={user} onUpdateProfile={updateProfile} />;
}
