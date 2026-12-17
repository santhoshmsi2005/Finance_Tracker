import { NextRequest } from "next/server";
import {
  clearSessionCookie,
  revokeSessionByToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";
import { handlePreflight } from "@/lib/http/cors";
import { verifyCsrfOrigin } from "@/lib/http/csrf";
import { createRequestId, jsonError, jsonSuccess } from "@/lib/http/response";

export async function OPTIONS(request: NextRequest) {
  return handlePreflight(request);
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId(request);
  try {
    verifyCsrfOrigin(request);
    const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (rawToken) {
      await revokeSessionByToken(rawToken);
    }

    const response = jsonSuccess(
      { loggedOut: true },
      { status: 200, request, requestId }
    );
    clearSessionCookie(response);
    return response;
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}
