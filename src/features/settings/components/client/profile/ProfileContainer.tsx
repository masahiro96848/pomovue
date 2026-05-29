"use client";

import { useAuth } from "@shared/hooks/useAuth";

import { updateProfile } from "../../../api/settings";
import { ProfilePresenter } from "./ProfilePresenter";

export const ProfileContainer = () => {
  const { user } = useAuth();

  return <ProfilePresenter user={user} onUpdateProfile={updateProfile} />;
};
