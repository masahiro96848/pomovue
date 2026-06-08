import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// モック定義（import 前に宣言）
const mockGetToken = vi.fn();
const mockGetFirebaseMessaging = vi.fn();
const mockPost = vi.fn();

vi.mock("firebase/messaging", () => ({
  getToken: (...args: unknown[]) => mockGetToken(...args),
}));

vi.mock("@external/client/firebase/config", () => ({
  getFirebaseMessaging: () => mockGetFirebaseMessaging(),
}));

vi.mock("@external/api-client/client", () => ({
  apiClient: { POST: (...args: unknown[]) => mockPost(...args) },
}));

// VAPID_KEY を制御するために動的 import を使用
const loadModule = async (vapidKey: string) => {
  vi.stubEnv("VITE_FIREBASE_VAPID_KEY", vapidKey);
  vi.resetModules();
  const mod = await import("./push-subscription");
  return mod;
};

describe("registerPushSubscription", () => {
  const originalNotification = globalThis.Notification;

  beforeEach(() => {
    vi.restoreAllMocks();
    mockGetToken.mockReset();
    mockGetFirebaseMessaging.mockReset();
    mockPost.mockReset();

    // Notification のデフォルトモック
    Object.defineProperty(globalThis, "Notification", {
      value: { permission: "granted" },
      writable: true,
      configurable: true,
    });

    // navigator.serviceWorker のモック
    Object.defineProperty(globalThis.navigator, "serviceWorker", {
      value: {
        getRegistration: vi.fn().mockResolvedValue({ scope: "/" }),
      },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    Object.defineProperty(globalThis, "Notification", {
      value: originalNotification,
      writable: true,
      configurable: true,
    });
  });

  it("正常な登録で FCM トークン ID を返す", async () => {
    const { registerPushSubscription } = await loadModule("test-vapid-key");

    mockGetFirebaseMessaging.mockResolvedValue({});
    mockGetToken.mockResolvedValue("fcm-token-123");
    mockPost.mockResolvedValue({ data: { data: { id: "db-id-456" } }, error: undefined });

    const result = await registerPushSubscription();

    expect(result).toBe("db-id-456");
    expect(mockPost).toHaveBeenCalledWith(
      "/api/push-subscriptions",
      expect.objectContaining({ body: expect.objectContaining({ token: "fcm-token-123" }) }),
    );
  });

  it("リクエストボディに token と userAgent が含まれる", async () => {
    const { registerPushSubscription } = await loadModule("test-vapid-key");

    mockGetFirebaseMessaging.mockResolvedValue({});
    mockGetToken.mockResolvedValue("fcm-token-123");
    mockPost.mockResolvedValue({ data: { data: { id: "db-id" } }, error: undefined });

    await registerPushSubscription();

    const call = mockPost.mock.calls[0] as [string, { body: { token: string; userAgent: string } }];
    expect(call[1].body).toHaveProperty("token", "fcm-token-123");
    expect(call[1].body).toHaveProperty("userAgent");
  });

  it("VAPID_KEY が空の場合 null を返す", async () => {
    const { registerPushSubscription } = await loadModule("");

    const result = await registerPushSubscription();

    expect(result).toBeNull();
    expect(mockGetFirebaseMessaging).not.toHaveBeenCalled();
  });

  it("Notification が undefined の場合 null を返す", async () => {
    Object.defineProperty(globalThis, "Notification", {
      value: undefined,
      writable: true,
      configurable: true,
    });
    const { registerPushSubscription } = await loadModule("test-vapid-key");

    const result = await registerPushSubscription();

    expect(result).toBeNull();
  });

  it("Notification の権限が granted 以外の場合 null を返す", async () => {
    Object.defineProperty(globalThis, "Notification", {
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
    Object.defineProperty(globalThis.navigator, "serviceWorker", {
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

  it("API がエラーを返した場合 null を返す", async () => {
    const { registerPushSubscription } = await loadModule("test-vapid-key");

    mockGetFirebaseMessaging.mockResolvedValue({});
    mockGetToken.mockResolvedValue("fcm-token-123");
    mockPost.mockResolvedValue({
      data: undefined,
      error: { error: { code: "INTERNAL", message: "失敗" } },
    });

    const result = await registerPushSubscription();

    expect(result).toBeNull();
  });

  it("POST がネットワークエラーの場合 null を返す", async () => {
    const { registerPushSubscription } = await loadModule("test-vapid-key");

    mockGetFirebaseMessaging.mockResolvedValue({});
    mockGetToken.mockResolvedValue("fcm-token-123");
    mockPost.mockRejectedValue(new Error("Network error"));

    const result = await registerPushSubscription();

    expect(result).toBeNull();
  });
});
