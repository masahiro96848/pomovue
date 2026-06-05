import { getApps, initializeApp } from "firebase/app";
import { getMessaging, isSupported } from "firebase/messaging";

import type { FirebaseApp } from "firebase/app";
import type { Messaging } from "firebase/messaging";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? "",
};

let app: FirebaseApp | null = null;
let messaging: Messaging | null = null;

export const getFirebaseApp = (): FirebaseApp => {
  if (app) return app;
  const existingApps = getApps();
  app = existingApps.length > 0 ? existingApps[0]! : initializeApp(firebaseConfig);
  return app;
};

export const getFirebaseMessaging = async (): Promise<Messaging | null> => {
  if (messaging) return messaging;

  const supported = await isSupported();
  if (!supported) return null;

  messaging = getMessaging(getFirebaseApp());
  return messaging;
};
