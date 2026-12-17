import { NextRequest } from "next/server";
import {
  clearRateLimit,
  enforceRateLimit,
  getClientIp,
} from "@/lib/auth/rate-limit";
import {
  attachSessionCookie,
  revokeSessionByToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";
import { handlePreflight } from "@/lib/http/cors";
import { verifyCsrfOrigin } from "@/lib/http/csrf";
import {
  createRequestId,
  jsonError,
  jsonSuccess,
  parseJsonBody,
} from "@/lib/http/response";
import { loginUser } from "@/lib/services/auth.service";
import { loginSchema } from "@/lib/validators/auth";

export async function OPTIONS(request: NextRequest) {
  return handlePreflight(request);
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId(request);
  try {
    verifyCsrfOrigin(request);
    const ip = getClientIp(request);
    const body = await parseJsonBody(request);
    const input = loginSchema.parse(body);

    const rateKey = `login:${ip}:${input.email}`;
    enforceRateLimit(rateKey, 10, 15 * 60 * 1000);

    const existingToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (existingToken) {
      await revokeSessionByToken(existingToken);
    }

    const result = await loginUser(input);
    clearRateLimit(rateKey);

    const response = jsonSuccess(result.user, {
      status: 200,
      request,
      requestId,
    });
    attachSessionCookie(response, result.rawToken, result.expiresAt);
    return response;
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}
