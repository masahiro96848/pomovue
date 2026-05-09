import { NextResponse } from "next/server";

import type { NextRequest } from "next/server";

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

const store = new Map<string, RateLimitEntry>();

const CLEANUP_INTERVAL = 60_000;
let lastCleanup = Date.now();

function cleanup(): void {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  lastCleanup = now;
  for (const [key, entry] of store) {
    if (entry.resetAt <= now) store.delete(key);
  }
}

type RateLimitConfig = {
  limit: number;
  windowMs: number;
};

const AUTH_LIMIT: RateLimitConfig = { limit: 5, windowMs: 60_000 };
const API_LIMIT: RateLimitConfig = { limit: 60, windowMs: 60_000 };

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown"
  );
}

function isRateLimited(key: string, config: RateLimitConfig): boolean {
  cleanup();

  const now = Date.now();
  const entry = store.get(key);

  if (!entry || entry.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + config.windowMs });
    return false;
  }

  entry.count += 1;
  return entry.count > config.limit;
}

export function checkRateLimit(request: NextRequest): NextResponse | null {
  if (process.env.NODE_ENV === "development") return null;

  const pathname = request.nextUrl.pathname;

  if (!pathname.startsWith("/api/")) return null;

  const ip = getClientIp(request);
  const isAuthRoute = pathname.startsWith("/api/auth/");

  const config = isAuthRoute ? AUTH_LIMIT : API_LIMIT;
  const key = isAuthRoute ? `auth:${ip}` : `api:${ip}`;

  if (isRateLimited(key, config)) {
    return NextResponse.json(
      {
        error: {
          code: "rate_limited",
          message: "リクエストが多すぎます。しばらくしてから再試行してください",
        },
      },
      { status: 429 },
    );
  }

  return null;
}
