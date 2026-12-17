import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { applyCorsHeaders } from "@/lib/http/cors";
import { normalizeError } from "@/lib/http/errors";

export function createRequestId(request?: NextRequest): string {
  return request?.headers.get("x-request-id") || randomUUID();
}

export function jsonSuccess<T, M = Record<string, unknown>>(
  data: T,
  options?: {
    status?: number;
    meta?: M;
    request?: NextRequest;
    requestId?: string;
  }
): NextResponse {
  const body =
    options?.meta !== undefined
      ? { success: true, data, meta: options.meta }
      : { success: true, data };

  const response = NextResponse.json(body, { status: options?.status ?? 200 });
  if (options?.requestId) {
    response.headers.set("X-Request-Id", options.requestId);
  }
  return applyCorsHeaders(response, options?.request);
}

export function jsonError(
  err: unknown,
  request?: NextRequest,
  requestId: string = createRequestId(request)
): NextResponse {
  const appErr = normalizeError(err, requestId);

  const response = NextResponse.json(
    {
      success: false,
      error: {
        code: appErr.code,
        message: appErr.message,
        ...(appErr.details ? { details: appErr.details } : {}),
      },
    },
    { status: appErr.status }
  );

  response.headers.set("X-Request-Id", requestId);
  return applyCorsHeaders(response, request);
}

export async function parseJsonBody(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new SyntaxError("Invalid JSON body");
  }
}
