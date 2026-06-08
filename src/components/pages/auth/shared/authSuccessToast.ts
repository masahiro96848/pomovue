const STORAGE_KEY = "growvie:auth-success-toast";

export const queueAuthSuccessToast = (message: string): void => {
  sessionStorage.setItem(STORAGE_KEY, message);
};

export const clearAuthSuccessToast = (): void => {
  sessionStorage.removeItem(STORAGE_KEY);
};

export const consumeAuthSuccessToast = (): string | null => {
  const message = sessionStorage.getItem(STORAGE_KEY);
  if (message) sessionStorage.removeItem(STORAGE_KEY);
  return message;
};
