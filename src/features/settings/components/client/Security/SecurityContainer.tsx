"use client";

import { SecurityPresenter } from "./SecurityPresenter";
import { useUpdatePassword } from "../../../hooks/mutation/useUpdatePassword";

export function SecurityContainer() {
  const { execute: updatePassword } = useUpdatePassword();

  return <SecurityPresenter onUpdatePassword={updatePassword} />;
}
