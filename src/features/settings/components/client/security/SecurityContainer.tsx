"use client";

import { updatePassword } from "../../../api/settings";
import { SecurityPresenter } from "./SecurityPresenter";

export const SecurityContainer = () => {
  return <SecurityPresenter onUpdatePassword={updatePassword} />;
};
