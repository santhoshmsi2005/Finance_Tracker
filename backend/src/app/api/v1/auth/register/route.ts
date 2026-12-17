import { NextRequest } from "next/server";
import { enforceRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { attachSessionCookie } from "@/lib/auth/session";
import { handlePreflight } from "@/lib/http/cors";
import { verifyCsrfOrigin } from "@/lib/http/csrf";
import {
  createRequestId,
  jsonError,
  jsonSuccess,
  parseJsonBody,
} from "@/lib/http/response";
import { registerUser } from "@/lib/services/auth.service";
import { registerSchema } from "@/lib/validators/auth";

export async function OPTIONS(request: NextRequest) {
  return handlePreflight(request);
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId(request);
  try {
    verifyCsrfOrigin(request);
    const ip = getClientIp(request);
    enforceRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);

    const body = await parseJsonBody(request);
    const input = registerSchema.parse(body);

    const result = await registerUser(input);
    const response = jsonSuccess(result.user, {
      status: 201,
      request,
      requestId,
    });
    attachSessionCookie(response, result.rawToken, result.expiresAt);
    return response;
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}
