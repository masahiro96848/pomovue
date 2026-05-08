"use client";

import { useAuth } from "@shared/hooks/useAuth";

import { useUpdateProfile } from "../../../hooks/mutation/useUpdateProfile";
import { ProfilePresenter } from "./ProfilePresenter";

export const ProfileContainer = () => {
  const { user } = useAuth();
  const { execute: updateProfile } = useUpdateProfile();

  return <ProfilePresenter user={user} onUpdateProfile={updateProfile} />;
};
