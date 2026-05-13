import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// モック定義（import 前に宣言）
const mockGetToken = vi.fn();
const mockGetFirebaseMessaging = vi.fn();

vi.mock("firebase/messaging", () => ({
  getToken: (...args: unknown[]) => mockGetToken(...args),
}));

vi.mock("@external/client/firebase/config", () => ({
  getFirebaseMessaging: () => mockGetFirebaseMessaging(),
}));

// VAPID_KEY を制御するために動的 import を使用
const loadModule = async (vapidKey: string) => {
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_VAPID_KEY", vapidKey);
  vi.resetModules();
  const mod = await import("./push-subscription");
  return mod;
};

describe("registerPushSubscription", () => {
  const originalNotification = global.Notification;

  beforeEach(() => {
    vi.restoreAllMocks();
    mockGetToken.mockReset();
    mockGetFirebaseMessaging.mockReset();
    global.fetch = vi.fn();

    // Notification のデフォルトモック
    Object.defineProperty(global, "Notification", {
      value: { permission: "granted" },
      writable: true,
      configurable: true,
    });

    // navigator.serviceWorker のモック
    Object.defineProperty(global.navigator, "serviceWorker", {
      value: {
        getRegistration: vi.fn().mockResolvedValue({ scope: "/" }),
      },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    Object.defineProperty(global, "Notification", {
      value: originalNotification,
      writable: true,
      configurable: true,
    });
  });

  it("正常な登録で FCM トークン ID を返す", async () => {
    const { registerPushSubscription } = await loadModule("test-vapid-key");

    mockGetFirebaseMessaging.mockResolvedValue({});
    mockGetToken.mockResolvedValue("fcm-token-123");
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ data: { id: "db-id-456" } }),
    });

    const result = await registerPushSubscription();

    expect(result).toBe("db-id-456");
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/push-subscriptions"),
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }),
    );
  });

  it("リクエストボディに token と userAgent が含まれる", async () => {
    const { registerPushSubscription } = await loadModule("test-vapid-key");

    mockGetFirebaseMessaging.mockResolvedValue({});
    mockGetToken.mockResolvedValue("fcm-token-123");
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ data: { id: "db-id" } }),
    });

    await registerPushSubscription();

    const fetchCall = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0] as [
      string,
      RequestInit,
    ];
    const body = JSON.parse(fetchCall[1].body as string);
    expect(body).toHaveProperty("token", "fcm-token-123");
    expect(body).toHaveProperty("userAgent");
  });

  it("VAPID_KEY が空の場合 null を返す", async () => {
    const { registerPushSubscription } = await loadModule("");

    const result = await registerPushSubscription();

    expect(result).toBeNull();
    expect(mockGetFirebaseMessaging).not.toHaveBeenCalled();
  });

  it("Notification が undefined の場合 null を返す", async () => {
    Object.defineProperty(global, "Notification", {
      value: undefined,
      writable: true,
      configurable: true,
    });
    const { registerPushSubscription } = await loadModule("test-vapid-key");

    const result = await registerPushSubscription();

    expect(result).toBeNull();
  });

  it("Notification の権限が granted 以外の場合 null を返す", async () => {
    Object.defineProperty(global, "Notification", {
      value: { permission: "denied" },
      writable: true,
      configurable: true,
    });
    const { registerPushSubscription } = await loadModule("test-vapid-key");

    const result = await registerPushSubscription();

    expect(result).toBeNull();
  });

  it("getFirebaseMessaging が null を返した場合 null を返す", async () => {
    const { registerPushSubscription } = await loadModule("test-vapid-key");

    mockGetFirebaseMessaging.mockResolvedValue(null);

    const result = await registerPushSubscription();

    expect(result).toBeNull();
  });

  it("SW の getRegistration が undefined を返した場合 null を返す", async () => {
    const { registerPushSubscription } = await loadModule("test-vapid-key");

    mockGetFirebaseMessaging.mockResolvedValue({});
    Object.defineProperty(global.navigator, "serviceWorker", {
      value: {
        getRegistration: vi.fn().mockResolvedValue(undefined),
      },
      writable: true,
      configurable: true,
    });

    const result = await registerPushSubscription();

    expect(result).toBeNull();
  });

  it("getToken が空文字を返した場合 null を返す", async () => {
    const { registerPushSubscription } = await loadModule("test-vapid-key");

    mockGetFirebaseMessaging.mockResolvedValue({});
    mockGetToken.mockResolvedValue("");

    const result = await registerPushSubscription();

    expect(result).toBeNull();
  });

  it("API が 500 エラーを返した場合 null を返す", async () => {
    const { registerPushSubscription } = await loadModule("test-vapid-key");

    mockGetFirebaseMessaging.mockResolvedValue({});
    mockGetToken.mockResolvedValue("fcm-token-123");
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 500,
    });

    const result = await registerPushSubscription();

    expect(result).toBeNull();
  });

  it("fetch がネットワークエラーの場合 null を返す", async () => {
    const { registerPushSubscription } = await loadModule("test-vapid-key");

    mockGetFirebaseMessaging.mockResolvedValue({});
    mockGetToken.mockResolvedValue("fcm-token-123");
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("Network error"));

    const result = await registerPushSubscription();

    expect(result).toBeNull();
  });
});
