export type ActionResult<T = undefined> =
  | { success: true; data: T; message?: string }
  | { success: false; error: string };

export function ok<T = undefined>(
  data?: T,
  message?: string
): ActionResult<T> {
  return {
    success: true,
    data: data as T,
    message,
  };
}

export function fail(error: string): ActionResult<never> {
  return { success: false, error };
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
