export type ApiErrorCode =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "unprocessable_entity"
  | "internal_server_error"
  | "network_error"
  | "unknown";

type ApiErrorBody = {
  error?: {
    code?: ApiErrorCode;
    message?: string;
  };
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;

  constructor(code: ApiErrorCode, message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

export async function toApiError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as ApiErrorBody;
    const code = body?.error?.code ?? "unknown";
    const message = body?.error?.message ?? "エラーが発生しました";
    return new ApiError(code, message, response.status);
  } catch {
    return new ApiError("unknown", "エラーが発生しました", response.status);
  }
}
