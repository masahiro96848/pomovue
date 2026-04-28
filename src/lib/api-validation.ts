/** 日付文字列（YYYY-MM-DD）が有効かチェック */
export function isValidDateString(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(value).getTime());
}

/** ISO 8601 日時文字列が有効かチェック */
export function isValidDateTimeString(value: string): boolean {
  return !Number.isNaN(new Date(value).getTime());
}

/** ペイロードサイズ制限（バイト） */
export const MAX_PAYLOAD_SIZE = 100 * 1024; // 100KB

/** リクエストボディのサイズを検証し JSON をパースして返す */
export async function parseJsonBody(req: Request): Promise<unknown> {
  const contentLength = req.headers.get("content-length");
  if (contentLength && Number(contentLength) > MAX_PAYLOAD_SIZE) {
    throw new PayloadTooLargeError();
  }

  const text = await req.text();
  if (text.length > MAX_PAYLOAD_SIZE) {
    throw new PayloadTooLargeError();
  }

  return JSON.parse(text) as unknown;
}

export class PayloadTooLargeError extends Error {
  constructor() {
    super("リクエストボディが大きすぎます");
    this.name = "PayloadTooLargeError";
  }
}
