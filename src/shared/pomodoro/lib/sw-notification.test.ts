import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { showSwNotification } from "./sw-notification";

describe("showSwNotification", () => {
  const originalNavigator = global.navigator;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(global, "navigator", {
      value: originalNavigator,
      writable: true,
      configurable: true,
    });
  });

  it("SW controller が存在する場合 postMessage を呼び true を返す", () => {
    const postMessage = vi.fn();
    Object.defineProperty(global, "navigator", {
      value: {
        serviceWorker: {
          controller: { postMessage },
        },
      },
      writable: true,
      configurable: true,
    });

    const result = showSwNotification("タイトル", "本文");

    expect(result).toBe(true);
    expect(postMessage).toHaveBeenCalledWith({
      type: "SCHEDULE_NOTIFICATION",
      payload: { title: "タイトル", body: "本文" },
    });
  });

  it("SW controller が null の場合 false を返す", () => {
    Object.defineProperty(global, "navigator", {
      value: {
        serviceWorker: {
          controller: null,
        },
      },
      writable: true,
      configurable: true,
    });

    expect(showSwNotification("タイトル", "本文")).toBe(false);
  });

  it("serviceWorker がサポートされていない場合 false を返す", () => {
    Object.defineProperty(global, "navigator", {
      value: {},
      writable: true,
      configurable: true,
    });

    expect(showSwNotification("タイトル", "本文")).toBe(false);
  });

  it("navigator が undefined の場合 false を返す", () => {
    Object.defineProperty(global, "navigator", {
      value: undefined,
      writable: true,
      configurable: true,
    });

    expect(showSwNotification("タイトル", "本文")).toBe(false);
  });
});
