"use client";

import { useUpdatePassword } from "../../../hooks/mutation/useUpdatePassword";
import { SecurityPresenter } from "./SecurityPresenter";

export const SecurityContainer = () => {
  const { execute: updatePassword } = useUpdatePassword();

  return <SecurityPresenter onUpdatePassword={updatePassword} />;
};
