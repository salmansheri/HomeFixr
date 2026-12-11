/** Machine-readable codes the backend sends in `code` (see backend ErrorCode), plus client-side ones. */
export type ApiErrorCode =
  | 'VALIDATION_FAILED'
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'INTERNAL_ERROR'
  | 'NETWORK_ERROR'
  | 'TIMEOUT';

export type FieldViolation = { field: string; message: string };

/** Shape of the backend's RFC 9457 problem+json error body. */
export type ProblemDetail = {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  code?: ApiErrorCode;
  errors?: FieldViolation[];
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly fieldErrors: FieldViolation[];

  constructor(status: number, code: ApiErrorCode, message: string, fieldErrors: FieldViolation[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }

  static fromProblem(status: number, body: ProblemDetail | undefined): ApiError {
    return new ApiError(
      status,
      body?.code ?? (status >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST'),
      body?.detail ?? body?.title ?? `Request failed (${status})`,
      body?.errors ?? [],
    );
  }

  /** Errors worth retrying automatically: network trouble and server errors, never 4xx. */
  get isRetryable(): boolean {
    return this.code === 'NETWORK_ERROR' || this.code === 'TIMEOUT' || this.status >= 500;
  }
}

/** A message safe to show to the user for any thrown value. */
export function toUserMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'NETWORK_ERROR':
        return "Can't reach HomeFixr. Check your internet connection and try again.";
      case 'TIMEOUT':
        return 'The server is taking too long to respond. Please try again.';
      case 'UNAUTHORIZED':
        return 'Your session has expired. Please sign in again.';
      case 'INTERNAL_ERROR':
        return 'Something went wrong on our side. Please try again.';
      default:
        return error.message;
    }
  }
  return 'Something went wrong. Please try again.';
}
