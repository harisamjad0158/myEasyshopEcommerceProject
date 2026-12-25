/** The `error` string from an API (axios) error response, or a fallback. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const data = (error as { response?: { data?: { error?: unknown } } }).response?.data;
    if (typeof data?.error === "string" && data.error.trim()) return data.error;
  }
  return fallback;
}
