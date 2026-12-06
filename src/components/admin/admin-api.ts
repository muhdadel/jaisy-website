export interface AdminApiBody<T = unknown> {
  success: boolean;
  data?: T;
  error?: { message?: string; fields?: Record<string, string> };
}

/**
 * fetch + JSON for admin screens. Never throws: network failures and non-JSON
 * responses (proxy error pages, body-too-large) come back as a failed body so
 * callers can always clear their busy state and show a toast.
 */
export async function adminRequest<T = unknown>(
  input: string,
  init?: RequestInit,
): Promise<AdminApiBody<T>> {
  let response: Response;
  try {
    response = await fetch(input, init);
  } catch {
    return {
      success: false,
      error: { message: "Network error. Check your connection and try again." },
    };
  }

  try {
    return (await response.json()) as AdminApiBody<T>;
  } catch {
    return {
      success: false,
      error: {
        message:
          response.status === 413
            ? "That file is too large for the server to accept."
            : `The server returned an unexpected response (${response.status}).`,
      },
    };
  }
}
