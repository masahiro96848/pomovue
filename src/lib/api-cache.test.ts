import { describe, expect, it, vi } from "vitest";

import { CACHE_PRESETS, buildCacheControl, withCacheControl } from "./api-cache";

describe("buildCacheControl", () => {
  it("既定で private が先頭に入る", () => {
    expect(buildCacheControl({})).toBe("private");
  });

  it("scope: public を指定できる", () => {
    expect(buildCacheControl({ scope: "public" })).toBe("public");
  });

  it("maxAge を含める", () => {
    expect(buildCacheControl({ maxAge: 0 })).toBe("private, max-age=0");
    expect(buildCacheControl({ maxAge: 60 })).toBe("private, max-age=60");
  });

  it("sMaxAge を含める", () => {
    expect(buildCacheControl({ sMaxAge: 30 })).toBe("private, s-maxage=30");
  });

  it("swr を含める", () => {
    expect(buildCacheControl({ swr: 120 })).toBe("private, stale-while-revalidate=120");
  });

  it("すべての要素を組み合わせる（順序: scope → max-age → s-maxage → swr）", () => {
    expect(buildCacheControl({ scope: "public", maxAge: 0, sMaxAge: 60, swr: 300 })).toBe(
      "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
    );
  });

  it("0 は省略されない（明示的にキャッシュ無効化できる）", () => {
    expect(buildCacheControl({ maxAge: 0 })).toContain("max-age=0");
    expect(buildCacheControl({ sMaxAge: 0 })).toContain("s-maxage=0");
    expect(buildCacheControl({ swr: 0 })).toContain("stale-while-revalidate=0");
  });
});

describe("withCacheControl", () => {
  it("response.headers に Cache-Control を設定する", () => {
    const headers = new Map<string, string>();
    const fakeResponse = {
      headers: {
        set: vi.fn((key: string, value: string) => headers.set(key, value)),
      },
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = withCacheControl(fakeResponse as any, { sMaxAge: 60, swr: 300 });

    expect(fakeResponse.headers.set).toHaveBeenCalledWith(
      "Cache-Control",
      "private, s-maxage=60, stale-while-revalidate=300",
    );
    expect(result).toBe(fakeResponse);
  });
});

describe("CACHE_PRESETS", () => {
  it("COMPLETED_WEEK は 1 分キャッシュ + 5 分 SWR", () => {
    expect(buildCacheControl(CACHE_PRESETS.COMPLETED_WEEK)).toBe(
      "private, s-maxage=60, stale-while-revalidate=300",
    );
  });

  it("INSIGHTS は 30 秒キャッシュ + 2 分 SWR", () => {
    expect(buildCacheControl(CACHE_PRESETS.INSIGHTS)).toBe(
      "private, s-maxage=30, stale-while-revalidate=120",
    );
  });

  it("NO_CACHE は max-age=0", () => {
    expect(buildCacheControl(CACHE_PRESETS.NO_CACHE)).toBe("private, max-age=0");
  });
});
