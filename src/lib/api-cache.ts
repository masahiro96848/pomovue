import type { NextResponse } from "next/server";

export type CacheOptions = {
  /** ブラウザキャッシュ秒数（既定: 未指定 = max-age なし） */
  maxAge?: number;
  /** CDN（Vercel Edge）キャッシュ秒数。s-maxage */
  sMaxAge?: number;
  /** stale-while-revalidate 秒数 */
  swr?: number;
  /** プライベートか公開か。認証付きリソースは private 推奨（既定: private） */
  scope?: "private" | "public";
};

/**
 * Cache-Control ディレクティブ文字列を生成する。
 * framework 非依存（Hono 移行時にも流用可能）。
 */
export const buildCacheControl = (options: CacheOptions): string => {
  const directives: string[] = [];
  directives.push(options.scope ?? "private");
  if (options.maxAge != null) directives.push(`max-age=${options.maxAge}`);
  if (options.sMaxAge != null) directives.push(`s-maxage=${options.sMaxAge}`);
  if (options.swr != null) directives.push(`stale-while-revalidate=${options.swr}`);
  return directives.join(", ");
};

/**
 * NextResponse に Cache-Control ヘッダーを設定して返す。
 * Next.js 用の薄い wrapper。Hono 移行時はミドルウェアに置き換える。
 */
export const withCacheControl = <T>(
  response: NextResponse<T>,
  options: CacheOptions,
): NextResponse<T> => {
  response.headers.set("Cache-Control", buildCacheControl(options));
  return response;
};

/**
 * 用途別のキャッシュプリセット。
 * 集計系 API の Cache-Control 設定でこれを使うと意図が明確になる。
 */
export const CACHE_PRESETS = {
  /** 完了済の週次レビュー: 1 分 CDN キャッシュ + 5 分 SWR */
  COMPLETED_WEEK: { scope: "private", sMaxAge: 60, swr: 300 },
  /** 集計系 Insights: 30 秒 CDN キャッシュ + 2 分 SWR */
  INSIGHTS: { scope: "private", sMaxAge: 30, swr: 120 },
  /** リアルタイム性が必要: キャッシュなし */
  NO_CACHE: { scope: "private", maxAge: 0 },
} as const satisfies Record<string, CacheOptions>;
