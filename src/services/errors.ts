export type FieldErrors = Record<string, string | string[]>;

const STATUS_MESSAGES: Record<number, string> = {
  400: 'Some of the information sent was not valid.',
  401: 'Your session has expired. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'We could not find what you were looking for.',
  409: 'This record was changed by someone else. Refresh and try again.',
  422: 'Please correct the highlighted fields and try again.',
  429: 'Too many requests. Please wait a moment and try again.',
  500: 'Something went wrong on our side. Please try again shortly.',
  503: 'The service is temporarily unavailable. Please try again in a few minutes.',
};

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors?: FieldErrors;

  constructor(status: number, message?: string, fieldErrors?: FieldErrors) {
    super(message ?? STATUS_MESSAGES[status] ?? 'Unexpected error. Please try again.');
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export class NetworkError extends Error {
  constructor(message = 'Network unavailable. Check your connection and try again.') {
    super(message);
    this.name = 'NetworkError';
  }
}

export function toUserMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const messages = Object.entries(error.fieldErrors ?? {}).flatMap(([field, value]) => {
      const values = Array.isArray(value) ? value : [value];
      return values.filter((message) => typeof message === 'string' && message.trim())
        .map((message) => `${field}: ${message}`);
    });
    return messages.length ? messages.join(' ') : error.message;
  }
  if (error instanceof NetworkError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return 'Something went wrong. Please try again.';
}
