import { NextResponse } from "next/server";
import { ZodError } from "zod";

/** Single predictable API envelope for every route handler (PROMPT.md §8.2). */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { message: string; code: string; fields?: Record<string, string> };
}

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "CONFLICT"
  | "NOT_FOUND"
  | "INTERNAL_ERROR";

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly status: number,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json<ApiResponse<T>>({ success: true, data }, { status });
}

export function fail(
  code: ApiErrorCode,
  message: string,
  status: number,
  fields?: Record<string, string>,
) {
  return NextResponse.json<ApiResponse<never>>(
    { success: false, error: { code, message, fields } },
    { status },
  );
}

/** Centralised catch-block handler so error shape and logging stay uniform. */
export function handleApiError(error: unknown, requestId: string) {
  if (error instanceof ApiError) {
    console.warn(
      JSON.stringify({
        level: "warn",
        requestId,
        code: error.code,
        message: error.message,
      }),
    );
    return fail(error.code, error.message, error.status, error.fields);
  }

  if (error instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "form";
      if (!fields[key]) fields[key] = issue.message;
    }
    return fail(
      "VALIDATION_ERROR",
      "Please check the highlighted fields and try again.",
      422,
      fields,
    );
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  ) {
    return fail("CONFLICT", "That value is already in use.", 409);
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2025"
  ) {
    return fail("NOT_FOUND", "The requested record was not found.", 404);
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2003"
  ) {
    return fail("CONFLICT", "This item is still linked to other content. Remove those links first.", 409);
  }

  console.error(
    JSON.stringify({
      level: "error",
      requestId,
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
    }),
  );

  return fail(
    "INTERNAL_ERROR",
    "Something went wrong on our side. Please try again.",
    500,
  );
}
